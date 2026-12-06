import io
import json
import shutil
from contextlib import redirect_stdout
from pathlib import Path
from struct import pack
from tempfile import TemporaryDirectory
from types import SimpleNamespace
import unittest
import wave

from lab import Lab, file_packets
from pipeline import Chunk, PlaybackClock, RollingAudio, Transcript, silent, timing


def pcm(frames, level=0.1):
    return pack("<f", level) * frames


def anchor(time, pos, status="playing", track="song"):
    return dict(qpcMs=time, positionMs=pos, status=status, track=track, connected=True)


class PipelineTests(unittest.TestCase):
    def test_overlap_and_sample_continuity(self):
        audio = RollingAudio(2, 0.5)
        first = list(audio.feed(155, pcm(32_000)))[0]
        self.assertIsNone(audio.finish())
        second = list(audio.feed(157, pcm(24_000, 0.2)))[0]
        self.assertEqual((first.start, first.end, second.start, second.end), (155, 157, 156.5, 158.5))
        self.assertEqual(first.pcm[-32_000:], second.pcm[:32_000])
        self.assertIsNone(audio.finish())

    def test_pause_resume_seek_and_track_change(self):
        clock = PlaybackClock()
        self.assertTrue(clock.update(anchor(10_000, 155_000)))
        self.assertEqual(clock.position(10.5), 155_500)
        self.assertFalse(clock.update(anchor(10_300, 155_300)))
        self.assertTrue(clock.update(anchor(10_600, 155_500, "paused")))
        self.assertIsNone(clock.position(11))
        self.assertTrue(clock.update(anchor(11_100, 155_500)))
        self.assertTrue(clock.update(anchor(11_500, 200_000)))
        self.assertTrue(clock.update(anchor(12_000, 100, track="next")))

    def test_capture_gap_and_disconnect_clear_old_audio(self):
        lab = Lab(SimpleNamespace(window=2, overlap=.5, file=None, gsmtc=False), None)
        with redirect_stdout(io.StringIO()):
            lab.packet(dict(type="audio", qpcMs=1000, pcm=pcm(8000), generation=0))
            lab.packet(dict(type="audio", qpcMs=2000, pcm=pcm(8000), generation=0))
            self.assertEqual(lab.epoch, 1)
            lab.packet(dict(type="endpoint", generation=0, state="reconnecting"))
            self.assertEqual(lab.epoch, 2)
            lab.packet(dict(type="audio", qpcMs=4000, pcm=pcm(8000), generation=1))
        self.assertEqual(lab.audio.finish().start, 4)
        self.assertEqual(len(lab.audio.finish().pcm), 32_000)

    def test_missing_timestamps_and_silence(self):
        chunk = Chunk(155, pcm(16_000))
        self.assertEqual(timing(None, 0.5, chunk), (None, None))
        self.assertEqual(timing(0.5, 3, chunk), (155_500, 156_000))
        self.assertTrue(silent(b""))
        self.assertTrue(silent(pcm(160, 0)))
        self.assertFalse(silent(chunk.pcm))

    def test_overlap_deduplicates_and_preserves_repeated_words(self):
        transcript = Transcript()
        first = dict(text="Go", startMs=500, endMs=900)
        overlap = dict(text="go,", startMs=530, endMs=910)
        repeated = dict(text="go", startMs=1000, endMs=1300)
        transcript.merge([{"words": [first]}], 400)
        confirmed, pending = transcript.merge([{"words": [overlap, repeated]}], 950)
        self.assertEqual(len(confirmed), 1)
        self.assertEqual(pending, [repeated])
        self.assertEqual(len(transcript.finish()), 2)

    def test_recognition_contract_from_middle_with_injected_model(self):
        class TestModel:
            def transcribe(self, chunk, context):
                start, end = timing(.25, .6, chunk)
                details = dict(text="test", startMs=start, endMs=end, confidence=.8,
                               alignment="estimated", status="provisional",
                               source="test-model", language="en")
                return [{**details, "words": [details.copy()], "vocalSource": None}]

        lab = Lab(SimpleNamespace(window=1, overlap=.25, file="fixture.wav", gsmtc=False), TestModel())
        output = io.StringIO()
        with redirect_stdout(output):
            lab.packet(dict(type="audio", qpcMs=155_000, pcm=pcm(16_000), generation=0))
            lab.finish()
        chunk, summary = map(json.loads, output.getvalue().splitlines())
        self.assertEqual(chunk["schema"], "cadennce.live-lyrics/1")
        word = summary["confirmed"][0]
        self.assertEqual((word["startMs"], word["mediaEndMs"]), (155_250, 155_600))
        self.assertEqual((word["status"], word["confidence"]), ("confirmed", .8))

    @unittest.skipUnless(shutil.which("ffmpeg"), "FFmpeg is required")
    def test_streaming_decoder_resamples_stereo_and_starts_mid_file(self):
        with TemporaryDirectory() as temp:
            path = Path(temp) / "fixture.wav"
            with wave.open(str(path), "wb") as fixture:
                fixture.setparams((2, 2, 44_100, 0, "NONE", "not compressed"))
                fixture.writeframes(pack("<hh", 2000, 2000) * (44_100 * 3))
            options = SimpleNamespace(file=path, offset=1, seconds=1, ffmpeg="ffmpeg")
            packets = list(file_packets(options))
            self.assertEqual(packets[0]["qpcMs"], 1000)
            self.assertEqual(sum(len(packet["pcm"]) for packet in packets), 64_000)
            self.assertFalse(silent(packets[0]["pcm"]))


if __name__ == "__main__":
    unittest.main()
