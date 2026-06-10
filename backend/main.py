from pathlib import Path

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse
from pydantic import BaseModel
from dotenv import load_dotenv

from lipsync import generate_lipsync
from llm import ask_llm
from tts import speak
from visuals import build_visual_plan

BASE_DIR = Path(__file__).resolve().parent
OUTPUT_DIR = BASE_DIR / "output"
OUTPUT_DIR.mkdir(exist_ok=True)
load_dotenv(BASE_DIR / ".env")

app = FastAPI(title="AI mate")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"],
)


class Message(BaseModel):
    text: str


@app.get("/health")
def health() -> dict[str, str]:
    return {"status": "ok"}


@app.post("/chat")
async def chat(message: Message) -> dict[str, object]:
    prompt = message.text.strip()
    if not prompt:
        raise HTTPException(status_code=400, detail="Message text is required.")

    reply_text = ask_llm(prompt)
    audio_path = speak(reply_text, OUTPUT_DIR)
    lipsync_path = generate_lipsync(audio_path, reply_text)
    visual_plan = build_visual_plan(prompt, reply_text)

    return {
        "text": reply_text,
        "audio": f"/audio/{audio_path.name}",
        "lipsync": f"/audio/{lipsync_path.name}",
        "visual": visual_plan,
    }


@app.get("/audio/{filename}")
def get_audio(filename: str) -> FileResponse:
    requested_path = (OUTPUT_DIR / filename).resolve()
    if OUTPUT_DIR.resolve() not in requested_path.parents and requested_path != OUTPUT_DIR.resolve():
        raise HTTPException(status_code=400, detail="Invalid audio path.")
    if not requested_path.exists():
        raise HTTPException(status_code=404, detail="File not found.")
    return FileResponse(requested_path)
