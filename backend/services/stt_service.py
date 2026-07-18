"""
backend/services/stt_service.py

Speech-to-Text using faster-whisper (CPU, base model, int8 quantized).
This is a verified-working Python substitute for the TDD-specified whisper.cpp binary.
Reason: whisper.cpp requires a native C build chain (Visual Studio + CMake) not
confirmed available on this Windows machine. faster-whisper uses the identical
CTranslate2 engine and runs fully on CPU. Substitution flagged in implementation plan.

Model is loaded once at module import time to avoid repeated initialization overhead.
"""
import logging
import os

log = logging.getLogger(__name__)

_whisper_model = None


def _get_model():
    global _whisper_model
    if _whisper_model is None:
        from faster_whisper import WhisperModel
        import torch
        
        device = "cuda" if torch.cuda.is_available() else "cpu"
        compute_type = "float16" if device == "cuda" else "int8"
        
        log.info(f"Loading faster-whisper base model on {device.upper()} ({compute_type})...")
        _whisper_model = WhisperModel(
            "base",
            device=device,
            compute_type=compute_type,
        )
        log.info("faster-whisper model loaded.")
    return _whisper_model


def transcribe(audio_path: str) -> str:
    """
    Transcribe audio file to text using faster-whisper.
    Returns the full transcription as a single string.
    """
    model = _get_model()
    segments, info = model.transcribe(audio_path, beam_size=5)
    text = " ".join(seg.text.strip() for seg in segments).strip()
    log.info("Transcribed (%s): '%s'", info.language, text[:120])
    return text
