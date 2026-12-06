"""Local recognition contract and rolling audio coordinator."""
from collections import deque
from dataclasses import dataclass
from math import isfinite
from struct import iter_unpack

RATE = 16_000
FRAME = 4


@dataclass
class Chunk:
    start: float
    pcm: bytes

    @property
    def end(self):
        return self.start + len(self.pcm) / FRAME / RATE


class RollingAudio:
    def __init__(self, window=8, overlap=2):
        self.size = round(window * RATE) * FRAME
        self.overlap = round(overlap * RATE) * FRAME
        if not 0 <= self.overlap < self.size:
            raise ValueError("Overlap must be shorter than the window")
        self.reset()

    def reset(self):
        self.start = None
        self.byte_offset = 0
        self.buffer = bytearray()
        self.new_audio = False

    def feed(self, start, pcm):
        if len(pcm) % FRAME:
            raise ValueError("Truncated float32 frame")
        if not pcm:
            return
        if self.start is None:
            self.start = start
        while pcm:
            needed = self.size - len(self.buffer)
            self.buffer.extend(pcm[:needed])
            pcm = pcm[needed:]
            self.new_audio = True
            if len(self.buffer) == self.size:
                yield Chunk(self.start + self.byte_offset / FRAME / RATE, bytes(self.buffer))
                step = self.size - self.overlap
                del self.buffer[:step]
                self.byte_offset += step
                self.new_audio = False

    def finish(self):
        if self.new_audio:
            return Chunk(self.start + self.byte_offset / FRAME / RATE, bytes(self.buffer))
        return None


class PlaybackClock:
    """Map endpoint QPC time to the selected session, with no ownership claim."""
    def __init__(self):
        self.anchor = None
        self.rate = 1.0

    def update(self, anchor):
        previous = self.anchor
        self.anchor = anchor
        if not previous:
            return True
        if any(anchor[key] != previous[key] for key in ("track", "status", "connected")):
            self.rate = 1.0
            return True
        elapsed = anchor["qpcMs"] - previous["qpcMs"]
        advance = anchor["positionMs"] - previous["positionMs"]
        if anchor["status"] != "playing" or elapsed <= 0:
            return False
        if abs(advance - elapsed * self.rate) > max(850, elapsed * 1.5):
            self.rate = 1.0
            return True
        rate = advance / elapsed
        if 0.25 <= rate <= 4:
            self.rate = self.rate * 0.75 + rate * 0.25
        return False

    def position(self, qpc_seconds):
        anchor = self.anchor
        if not anchor or not anchor["connected"] or anchor["status"] != "playing":
            return None
        return max(0, round(anchor["positionMs"] + (qpc_seconds * 1000 - anchor["qpcMs"]) * self.rate))


def silent(pcm):
    samples = len(pcm) // FRAME
    return not samples or sum(value * value for (value,) in iter_unpack("<f", pcm)) / samples < 1e-8


def timing(start, end, chunk):
    if start is None or end is None or not isfinite(start) or not isfinite(end):
        return None, None
    if not 0 <= start < end or start >= chunk.end - chunk.start:
        return None, None
    return round((chunk.start + start) * 1000), round(min(chunk.end, chunk.start + end) * 1000)


class Transcript:
    def __init__(self):
        self.confirmed = deque(maxlen=160)
        self.pending = []

    def merge(self, phrases, cutoff_ms):
        words = [word for phrase in phrases for word in phrase["words"] if word["startMs"] is not None]
        cutoff = [word for word in self.pending if word["endMs"] <= cutoff_ms]
        for word in cutoff:
            self.confirm(word)
        new_pending = []
        for word in words:
            if word["endMs"] <= cutoff_ms:
                self.confirm(word)
            else:
                new_pending.append(word)
        self.pending = new_pending
        return list(self.confirmed), self.pending

    def confirm(self, word):
        text = word["text"].strip().casefold().strip(".,!?;:।")
        for old in reversed(self.confirmed):
            if old["text"].strip().casefold().strip(".,!?;:।") == text and (
                min(old["endMs"], word["endMs"]) > max(old["startMs"], word["startMs"])
                or abs(old["startMs"] - word["startMs"]) < 110
            ):
                return
        self.confirmed.append({**word, "status": "confirmed"})

    def finish(self):
        for word in self.pending:
            self.confirm(word)
        self.pending = []
        return list(self.confirmed)
