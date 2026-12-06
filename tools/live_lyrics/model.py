"""Faster-whisper backend. Loading and inference use only local model files."""
from pathlib import Path

from pipeline import timing


class TimestampAlignment:
    def align(self, start, end, chunk):
        first, last = timing(start, end, chunk)
        return {
            "startMs": first, "endMs": last,
            "alignment": "estimated" if first is not None else "missing",
        }


class FasterWhisper:
    def __init__(self, model, device, language):
        required = ("model.bin", "config.json", "tokenizer.json")
        if not all((Path(model) / name).is_file() for name in required):
            raise ValueError("The local model directory must contain model.bin, config.json and tokenizer.json")
        from faster_whisper import WhisperModel
        self.model = WhisperModel(
            model, device=device, local_files_only=True,
            compute_type="int8_float16" if device == "cuda" else "int8",
        )
        self.language = language
        self.aligner = TimestampAlignment()

    def transcribe(self, chunk, context):
        import numpy as np
        audio = np.frombuffer(chunk.pcm, dtype="<f4")
        segments, info = self.model.transcribe(
            audio, language=self.language, word_timestamps=True, beam_size=3,
            condition_on_previous_text=False, initial_prompt=context or None,
            no_speech_threshold=0.6, hallucination_silence_threshold=1.5,
        )
        common = {"source": "faster-whisper", "language": info.language, "status": "provisional"}
        for segment in segments:
            words = [
                {**common, **self.aligner.align(word.start, word.end, chunk),
                 "text": word.word.strip(), "confidence": word.probability}
                for word in segment.words or []
            ]
            yield {
                **common, **self.aligner.align(segment.start, segment.end, chunk),
                "text": segment.text.strip(), "words": words, "vocalSource": None,
                "confidence": sum(w["confidence"] for w in words) / len(words) if words else None,
            }
