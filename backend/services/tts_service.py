"""
backend/services/tts_service.py

Text-to-Speech using piper-tts (CPU, ONNX-based).
English: en_US-lessac-medium.onnx
Arabic: ar_JO-kareem-medium.onnx (falls back to English if unavailable)

Both models run on CPU — no GPU VRAM consumed, consistent with the established
CPU-inference pattern for non-core-LLM services (Phase 3: CLIP on CPU).

Voice models are loaded lazily and cached at module level.
"""
import logging
import os
import wave
from pathlib import Path
from typing import Optional

log = logging.getLogger(__name__)

# Resolve the voice_models directory relative to this file
_VOICE_MODELS_DIR = Path(__file__).parent.parent / "voice_models"

VOICE_MODEL_BY_LANGUAGE = {
    "en": "en_US-lessac-medium.onnx",
    "ar": "ar_JO-kareem-medium.onnx",
}

_loaded_voices: dict = {}


def _get_voice(language: str):
    """Lazy-load and cache PiperVoice by language."""
    if language not in _loaded_voices:
        from piper.voice import PiperVoice
        model_name = VOICE_MODEL_BY_LANGUAGE.get(language, VOICE_MODEL_BY_LANGUAGE["en"])
        model_path = _VOICE_MODELS_DIR / model_name
        config_path = _VOICE_MODELS_DIR / (model_name + ".json")

        if not model_path.exists():
            if language == "ar":
                log.warning(
                    "Arabic voice model '%s' not found — falling back to English TTS. "
                    "Arabic TTS quality caveat: see PRD §6.2.",
                    model_path,
                )
                return _get_voice("en")
            raise FileNotFoundError(
                f"Voice model not found: {model_path}. "
                f"Download with: python -m piper.download --model {model_name} "
                f"--output-dir {_VOICE_MODELS_DIR}"
            )

        log.info("Loading Piper voice: %s", model_name)
        voice = PiperVoice.load(str(model_path), config_path=str(config_path) if config_path.exists() else None)
        _loaded_voices[language] = voice
        log.info("Piper voice loaded: %s", model_name)

    return _loaded_voices[language]


def synthesize(text: str, language: str, output_path: str) -> str:
    """
    Synthesize text to a WAV file using Piper TTS.
    Returns the output_path on success.
    """
    voice = _get_voice(language)

    with wave.open(output_path, "wb") as wav_file:
        voice.synthesize_wav(text, wav_file)

    size = os.path.getsize(output_path)
    log.info("TTS synthesized %d bytes -> %s", size, output_path)
    return output_path
