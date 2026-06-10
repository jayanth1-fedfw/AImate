import json
import subprocess
from pathlib import Path

RHUARB_EXECUTABLES = ("rhubarb.exe", "rhubarb")
VISEMES = ("A", "B", "C", "D", "E", "F", "G", "H", "X")


def generate_lipsync(audio_path: Path, text: str) -> Path:
    json_path = audio_path.with_suffix(".json")

    if _try_rhubarb(audio_path, json_path):
        return json_path

    cues = _fallback_cues(text)
    json_path.write_text(json.dumps({"metadata": {"soundFile": audio_path.name}, "mouthCues": cues}), encoding="utf-8")
    return json_path


def _try_rhubarb(audio_path: Path, json_path: Path) -> bool:
    backend_dir = Path(__file__).resolve().parent

    for executable in RHUARB_EXECUTABLES:
        rhubarb_path = backend_dir / executable
        if not rhubarb_path.exists():
            continue

        result = subprocess.run(
            [str(rhubarb_path), "-f", "json", "-o", str(json_path), str(audio_path)],
            cwd=backend_dir,
            capture_output=True,
            text=True,
            check=False,
        )
        if result.returncode == 0 and json_path.exists():
            return True

    return False


def _fallback_cues(text: str) -> list[dict[str, float | str]]:
    words = [word for word in text.split() if word.strip()]
    if not words:
        return [{"start": 0.0, "end": 0.4, "value": "X"}]

    cue_length = 0.13
    pause = 0.025
    cues = []
    current_time = 0.0

    for word_index, word in enumerate(words):
        letters = [letter for letter in word if letter.isalpha()] or ["x"]
        for letter_index, letter in enumerate(letters[:8]):
            value = _letter_to_viseme(letter, word_index + letter_index)
            cues.append({"start": round(current_time, 3), "end": round(current_time + cue_length, 3), "value": value})
            current_time += cue_length + pause
        current_time += 0.045

    cues.append({"start": round(current_time, 3), "end": round(current_time + 0.25, 3), "value": "X"})
    return cues


def _letter_to_viseme(letter: str, offset: int) -> str:
    lowered = letter.lower()
    if lowered in "bmp":
        return "A"
    if lowered in "fv":
        return "G"
    if lowered in "tdnlsz":
        return "H"
    if lowered in "kgcq":
        return "B"
    if lowered in "ei":
        return "C"
    if lowered in "a":
        return "D"
    if lowered in "o":
        return "E"
    if lowered in "uw":
        return "F"
    return VISEMES[offset % (len(VISEMES) - 1)]
