# Backend

This FastAPI service connects the desktop UI to local AI tools.

## Optional local tools

- Ollama with `llama3` for real local responses.
- `pyttsx3` for offline speech output.
- Rhubarb Lip Sync copied into this folder as `rhubarb.exe` or `rhubarb`.

If one of those tools is missing, the backend keeps running with a deterministic demo fallback.

## Run

```bash
python -m venv .venv
.venv\Scripts\activate
pip install -r requirements.txt
python -m uvicorn main:app --host 127.0.0.1 --port 8000
```
