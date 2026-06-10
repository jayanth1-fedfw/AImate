import math
import os
import wave
from pathlib import Path
from uuid import uuid4

import requests

SAMPLE_RATE = 22050
VOICERSS_URL = "https://api.voicerss.org/"


def speak(text: str, output_dir: Path) -> Path:
    output_dir.mkdir(exist_ok=True)

    voice_rss_path = _try_voice_rss(text, output_dir)
    if voice_rss_path:
        return voice_rss_path

    audio_path = output_dir / f"{uuid4()}.wav"

    if _try_pyttsx3(text, audio_path):
        return audio_path

    _write_demo_voice(text, audio_path)
    return audio_path


def _try_voice_rss(text: str, output_dir: Path) -> Path | None:
    api_key = os.getenv("VOICERSS_API_KEY", "").strip()
    if not api_key:
        return None

    codec = os.getenv("VOICERSS_CODEC", "MP3").strip() or "MP3"
    audio_path = output_dir / f"{uuid4()}.{codec.lower()}"
    payload = {
        "key": api_key,
        "src": text[:9000],
        "hl": os.getenv("VOICERSS_LANGUAGE", "en-in"),
        "v": os.getenv("VOICERSS_VOICE", "Ajit"),
        "r": os.getenv("VOICERSS_RATE", "0"),
        "c": codec,
        "f": os.getenv("VOICERSS_FORMAT", "44khz_16bit_stereo"),
    }

    try:
        response = requests.post(VOICERSS_URL, data=payload, timeout=45)
        response.raise_for_status()
        content_type = response.headers.get("content-type", "")
        if content_type.startswith("text/") or response.content.startswith(b"ERROR"):
            return None
        audio_path.write_bytes(response.content)
        return audio_path if audio_path.stat().st_size > 1000 else None
    except requests.RequestException:
        return None


def _try_pyttsx3(text: str, audio_path: Path) -> bool:
    try:
        import pyttsx3

        engine = pyttsx3.init()
        engine.setProperty("rate", 172)
        engine.save_to_file(text, str(audio_path))
        engine.runAndWait()
        return audio_path.exists() and audio_path.stat().st_size > 1000
    except Exception:
        return False


def _write_demo_voice(text: str, audio_path: Path) -> None:
    duration = min(max(len(text) * 0.045, 1.2), 8.0)
    total_samples = int(SAMPLE_RATE * duration)

    with wave.open(str(audio_path), "wb") as wav_file:
        wav_file.setnchannels(1)
        wav_file.setsampwidth(2)
        wav_file.setframerate(SAMPLE_RATE)

        for sample_index in range(total_samples):
            t = sample_index / SAMPLE_RATE
            envelope = min(1.0, t * 8) * min(1.0, (duration - t) * 8)
            phrase = 0.5 + 0.5 * math.sin(t * 6.0)
            frequency = 170 + (phrase * 70)
            value = int(12000 * envelope * math.sin(2 * math.pi * frequency * t))
            wav_file.writeframesraw(value.to_bytes(2, byteorder="little", signed=True))
