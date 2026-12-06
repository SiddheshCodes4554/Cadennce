"""Cadennce Lyrics Lab. Run with --help for input and model options."""
import argparse
import base64
from contextlib import closing, contextmanager
import json
import math
import os
from pathlib import Path
from queue import Empty, Full, Queue
import subprocess
import threading
import time

from model import FasterWhisper
from pipeline import FRAME, RATE, PlaybackClock, RollingAudio, Transcript, silent

ROOT = Path(__file__).resolve().parents[2]
SCHEMA = "cadennce.live-lyrics/1"


def emit(kind, **data):
    print(json.dumps({"schema": SCHEMA, "type": kind, **data}, ensure_ascii=True), flush=True)


@contextmanager
def process(command, stop_with_stdin=False):
    stdin = subprocess.PIPE if stop_with_stdin else subprocess.DEVNULL
    child = subprocess.Popen(command, stdout=subprocess.PIPE, stdin=stdin)
    try:
        yield child
    finally:
        if child.stdin:
            child.stdin.close()
        elif child.poll() is None:
            child.terminate()
        try:
            child.wait(timeout=3)
        except subprocess.TimeoutExpired:
            child.kill()
            child.wait()
        child.stdout.close()


def file_packets(options):
    path = Path(options.file).resolve(strict=True)
    if not path.is_file():
        raise ValueError("Input must be a local audio file")
    command = [options.ffmpeg, "-nostdin", "-v", "error", "-protocol_whitelist", "file,pipe",
               "-ss", str(options.offset), "-i", str(path), "-map", "0:a:0"]
    if options.seconds:
        command += ["-t", str(options.seconds)]
    command += ["-vn", "-ac", "1", "-ar", str(RATE), "-f", "f32le", "pipe:1"]
    with process(command) as child:
        position = options.offset
        while pcm := child.stdout.read(RATE * FRAME // 4):
            yield {"type": "audio", "qpcMs": position * 1000, "pcm": pcm, "generation": 0}
            position += len(pcm) / FRAME / RATE
        if child.wait():
            raise RuntimeError("FFmpeg could not decode the file")


def live_packets(options):
    command = [options.capture, "--stdin-stop"] + (["--gsmtc"] if options.gsmtc else [])
    with process(command, stop_with_stdin=True) as child:
        packets = Queue(maxsize=128)

        def read():
            for line in child.stdout:
                received = (time.perf_counter(), line)
                try:
                    packets.put_nowait(received)
                except Full:
                    try:
                        packets.get_nowait()
                    except Empty:
                        pass
                    packets.put_nowait(received)

        reader = threading.Thread(target=read, daemon=True)
        reader.start()
        deadline = time.monotonic() + options.seconds if options.seconds else math.inf
        try:
            while time.monotonic() < deadline:
                try:
                    received_at, line = packets.get(timeout=0.2)
                except Empty:
                    if not reader.is_alive():
                        raise RuntimeError(f"WASAPI helper exited ({child.poll()})")
                    continue
                packet = json.loads(line)
                if packet["type"] == "audio":
                    packet["pcm"] = base64.b64decode(packet["pcm"], validate=True)
                    packet["receivedAt"] = received_at
                yield packet
        finally:
            child.stdin.close()
            reader.join(timeout=3)


class Lab:
    def __init__(self, options, model):
        self.options = options
        self.model = model
        self.audio = RollingAudio(options.window, options.overlap)
        self.clock = PlaybackClock()
        self.transcript = Transcript()
        self.origin = "file" if options.file else "windows-mix"
        self.generation = None
        self.packet_end = None
        self.epoch = 0
        self.received_at = None
        self.packet_count = self.chunk_count = self.frames = self.dropped = self.resets = 0

    def reset(self, reason):
        self.audio.reset()
        self.transcript = Transcript()
        self.packet_end = self.received_at = None
        self.epoch += 1
        self.resets += 1
        emit("reset", reason=reason, epoch=self.epoch)

    def packet(self, packet):
        kind = packet["type"]
        if kind == "anchor":
            if self.clock.update(packet):
                self.reset("GSMTC track or playback discontinuity")
            return
        if kind == "endpoint":
            emit("endpoint", **{key: val for key, val in packet.items() if key != "type"})
            if packet["state"] == "reconnecting":
                self.reset("endpoint reconnecting")
            return
        if kind == "fatal":
            raise RuntimeError(packet["message"])
        start = packet["qpcMs"] / 1000
        pcm = packet["pcm"]
        flags = packet.get("flags", 0)
        generation = packet["generation"]
        self.dropped += packet.get("dropped", 0)
        if flags & 4:
            self.reset("invalid capture timestamp")
            return
        if self.packet_end is not None and (
            flags & 1 or generation != self.generation or packet.get("dropped", 0)
            or abs(start - self.packet_end) > 0.035
        ):
            self.reset("capture gap or endpoint change")
        self.generation = generation
        self.packet_end = start + len(pcm) / FRAME / RATE
        self.received_at = packet.get("receivedAt")
        self.packet_count += 1
        self.frames += len(pcm) // FRAME
        if self.options.gsmtc and self.clock.anchor and self.clock.anchor["connected"]:
            if self.clock.anchor["status"] != "playing":
                return
        for chunk in self.audio.feed(start, pcm):
            self.chunk(chunk)

    def chunk(self, chunk, final=False):
        started = time.perf_counter()
        context = " ".join(word["text"] for word in list(self.transcript.confirmed)[-24:])
        quiet = silent(chunk.pcm)
        phrases = list(self.model.transcribe(chunk, context)) if self.model and not quiet else []
        inference_ms = round((time.perf_counter() - started) * 1000, 2) if self.model and not quiet else None
        for phrase in phrases:
            for item in [phrase, *phrase["words"]]:
                for endpoint in ("start", "end"):
                    source_ms = item[f"{endpoint}Ms"]
                    item[f"media{endpoint.title()}Ms"] = (
                        None if source_ms is None else source_ms if self.options.file
                        else self.clock.position(source_ms / 1000)
                    )
        overlap = 0 if final else self.options.overlap
        if quiet:
            confirmed, pending = self.transcript.finish(), []
        else:
            confirmed, pending = self.transcript.merge(phrases, round((chunk.end - overlap) * 1000))
        self.chunk_count += 1
        emit("chunk", epoch=self.epoch, source=self.origin,
             timebase="file-ms" if self.options.file else "windows-qpc-ms",
             association="local-file" if self.options.file else "unverified-system-mix",
             startMs=round(chunk.start * 1000), endMs=round(chunk.end * 1000),
             packetArrivalToResultMs=round((time.perf_counter() - self.received_at) * 1000, 2)
             if self.received_at is not None else None,
             inferenceMs=inference_ms, processingMs=round((time.perf_counter() - started) * 1000, 2),
             silent=quiet, phrases=phrases, confirmed=confirmed, provisional=pending)

    def finish(self):
        tail = self.audio.finish()
        if tail:
            self.chunk(tail, final=True)
        emit("summary", packets=self.packet_count, chunks=self.chunk_count, resets=self.resets,
             audioSeconds=self.frames / RATE, captureQueueDrops=self.dropped,
             confirmed=self.transcript.finish())


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    source = parser.add_mutually_exclusive_group(required=True)
    source.add_argument("--file")
    source.add_argument("--system", action="store_true", help="Capture all audio on the default render endpoint")
    parser.add_argument("--model", help="Local faster-whisper model directory")
    parser.add_argument("--probe", action="store_true", help="Capture and measure without running a model")
    parser.add_argument("--capture", default=str(ROOT / "src-tauri/target/debug/cadennce-capture.exe"))
    parser.add_argument("--ffmpeg", default="ffmpeg")
    parser.add_argument("--device", choices=("cpu", "cuda"), default="cpu")
    parser.add_argument("--language", choices=("en", "hi", "mr"))
    parser.add_argument("--gsmtc", action="store_true", help="Estimate selected media position in system mode")
    parser.add_argument("--offset", type=float, default=0, help="Input file start position in seconds")
    parser.add_argument("--seconds", type=float, default=0, help="Stop after this many seconds")
    parser.add_argument("--window", type=float, default=8)
    parser.add_argument("--overlap", type=float, default=2)
    options = parser.parse_args()
    if (not all(math.isfinite(v) for v in (options.window, options.overlap, options.seconds, options.offset))
            or not 0 <= options.overlap < options.window <= 30 or options.window < 1
            or min(options.offset, options.seconds) < 0):
        parser.error("Use a 1–30 second window, a shorter nonnegative overlap, and nonnegative durations")
    if bool(options.model) == options.probe:
        parser.error("Provide either --model or --probe")
    if options.gsmtc and not options.system or options.offset and not options.file:
        parser.error("--gsmtc requires --system and --offset requires --file")
    os.environ["HF_HUB_OFFLINE"] = "1"
    os.environ["TRANSFORMERS_OFFLINE"] = "1"
    try:
        started = time.perf_counter()
        model = None if options.probe else FasterWhisper(options.model, options.device, options.language)
        emit("ready", device=options.device if model else None,
             modelLoadMs=round((time.perf_counter() - started) * 1000, 2) if model else None)
        lab = Lab(options, model)
        packets = file_packets(options) if options.file else live_packets(options)
        with closing(packets):
            for packet in packets:
                lab.packet(packet)
        lab.finish()
    except KeyboardInterrupt:
        return 130
    except (OSError, ValueError, RuntimeError, ImportError) as error:
        emit("error", message=str(error))
        return 1
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
