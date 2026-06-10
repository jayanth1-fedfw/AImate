import requests
import os

OLLAMA_URL = "http://127.0.0.1:11434/api/generate"
OLLAMA_MODEL = os.getenv("OLLAMA_MODEL", "llama3.2:1b")


def ask_llm(prompt: str) -> str:
    try:
        response = requests.post(
            OLLAMA_URL,
            json={
                "model": OLLAMA_MODEL,
                "prompt": (
                    "You are AI mate, a concise and friendly desktop AI avatar. "
                    "Answer naturally in two short paragraphs or fewer.\n\n"
                    f"User: {prompt}"
                ),
                "stream": False,
            },
            timeout=120,
        )
        response.raise_for_status()
        text = response.json().get("response", "").strip()
        if text:
            return text
    except requests.RequestException:
        pass

    return _local_reply(prompt)


def _local_reply(prompt: str) -> str:
    lowered = prompt.lower()
    if any(word in lowered for word in ("fix", "error", "broken", "resolve", "issue")):
        return (
            "I can help with that. First I will identify the failing part, then apply the smallest working fix, "
            "and finally verify the app so you can see the result clearly."
        )
    if any(word in lowered for word in ("build", "create", "make", "add", "install")):
        return (
            "I will build this step by step: set up the needed files, connect the feature to the app, "
            "and make the visual response clear so you can understand what AI mate is doing."
        )
    if any(word in lowered for word in ("explain", "how", "why", "what")):
        return (
            "Here is the simple version: I break your request into the main idea, the important steps, "
            "and the next action. The visual panel shows that structure while the avatar speaks."
        )
    return (
        "I understood your message. I will respond clearly, speak the answer, and show the key points visually "
        "through the AI mate character."
    )
