# AI mate

AI mate is a free desktop AI avatar scaffold built with Electron, FastAPI, Three.js, optional free-key TTS, Ollama, offline TTS, and Rhubarb-style lip sync data.

The app is usable even before every local AI tool is installed:

- Ollama missing: returns an offline demo response.
- Voice RSS key missing: falls back to local Windows voice or generated demo audio.
- `pyttsx3` missing: creates a simple generated WAV so lip sync can still run.
- Rhubarb missing: generates estimated mouth cues from the response text.
- `frontend/avatar.glb` missing: renders a procedural Three.js avatar.

## Setup

Install Node dependencies:

```bash
cd "AI mate"
npm install
```

Install Python dependencies:

```bash
cd backend
python -m venv .venv
.venv\Scripts\activate
pip install -r requirements.txt
```

Optional local LLM:

```bash
ollama pull llama3.2:1b
ollama serve
```

AI mate defaults to `llama3.2:1b` because it is much lighter than full `llama3`. You can change `OLLAMA_MODEL` in `backend/.env`.

Optional free-key TTS API:

1. Create a free Voice RSS API key at `https://www.voicerss.org/`.
2. Copy `backend/.env.example` to `backend/.env`.
3. Set `VOICERSS_API_KEY=your_key`.

Voice RSS is used first when the key exists. AI mate then falls back to `pyttsx3`, then generated demo audio.

Optional high-quality lip sync:

1. Download Rhubarb Lip Sync from its GitHub releases.
2. Copy `rhubarb.exe` into `AI mate/backend`.

Optional Ready Player Me avatar:

1. Export a GLB avatar with facial morph targets.
2. Save it as `AI mate/frontend/avatar.glb`.

## Run

From `AI mate`:

```bash
npm start
```

The Electron process starts the FastAPI backend automatically on `127.0.0.1:8000`.

For backend-only development:

```bash
npm run backend
```

## API

`POST /chat`

```json
{
  "text": "Tell me something interesting"
}
```

Response:

```json
{
  "text": "AI mate reply",
  "audio": "/audio/example.wav",
  "lipsync": "/audio/example.json",
  "visual": {
    "mood": "creative",
    "intent": "build",
    "headline": "Build path - creative",
    "summary": "A short visual explanation of the request and answer.",
    "steps": ["Understand the goal", "Create the working pieces"],
    "highlights": ["Voice", "Avatar", "Visual"]
  }
}
```
