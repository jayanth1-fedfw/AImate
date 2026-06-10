from __future__ import annotations

from dataclasses import dataclass


@dataclass(frozen=True)
class VisualPlan:
    mood: str
    intent: str
    headline: str
    summary: str
    steps: list[str]
    highlights: list[str]


def build_visual_plan(prompt: str, reply: str) -> dict[str, object]:
    lowered = prompt.lower()
    mood = _detect_mood(lowered)
    intent = _detect_intent(lowered)
    steps = _build_steps(prompt, reply, intent)
    highlights = _extract_highlights(reply)

    plan = VisualPlan(
        mood=mood,
        intent=intent,
        headline=_headline_for(intent, mood),
        summary=_summary_for(prompt, reply),
        steps=steps,
        highlights=highlights,
    )
    return {
        "mood": plan.mood,
        "intent": plan.intent,
        "headline": plan.headline,
        "summary": plan.summary,
        "steps": plan.steps,
        "highlights": plan.highlights,
    }


def _detect_mood(text: str) -> str:
    if any(word in text for word in ("urgent", "asap", "error", "broken", "fix", "failed", "issue")):
        return "focus"
    if any(word in text for word in ("idea", "create", "design", "build", "make", "generate")):
        return "creative"
    if any(word in text for word in ("explain", "teach", "how", "why", "what is")):
        return "explain"
    return "calm"


def _detect_intent(text: str) -> str:
    if any(word in text for word in ("fix", "debug", "error", "broken", "failed")):
        return "debug"
    if any(word in text for word in ("build", "create", "make", "implement", "add")):
        return "build"
    if any(word in text for word in ("plan", "roadmap", "steps", "schedule")):
        return "plan"
    if any(word in text for word in ("explain", "what", "why", "how")):
        return "explain"
    return "answer"


def _headline_for(intent: str, mood: str) -> str:
    labels = {
        "answer": "Direct answer",
        "build": "Build path",
        "debug": "Fix strategy",
        "explain": "Clear explanation",
        "plan": "Action plan",
    }
    mood_label = {
        "calm": "steady",
        "creative": "creative",
        "explain": "guided",
        "focus": "focused",
    }.get(mood, "guided")
    return f"{labels.get(intent, 'Response')} - {mood_label}"


def _summary_for(prompt: str, reply: str) -> str:
    compact_prompt = " ".join(prompt.split())
    compact_reply = " ".join(reply.split())
    if len(compact_reply) > 170:
        compact_reply = compact_reply[:167].rstrip() + "..."
    return f"You asked: {compact_prompt[:120]}. AI mate responds with: {compact_reply}"


def _build_steps(prompt: str, reply: str, intent: str) -> list[str]:
    sentences = [
        sentence.strip(" -")
        for sentence in reply.replace("\n", " ").split(".")
        if len(sentence.strip()) > 12
    ]
    if sentences:
        return [sentence[:120] for sentence in sentences[:4]]

    defaults = {
        "build": ["Understand the goal", "Create the working pieces", "Connect the experience", "Validate the result"],
        "debug": ["Find the failing point", "Isolate the cause", "Apply the smallest fix", "Test the corrected flow"],
        "plan": ["Clarify the outcome", "Break work into steps", "Prioritize the next move", "Check progress"],
        "explain": ["Define the idea", "Show the moving parts", "Connect it to your task", "Give the next action"],
    }
    return defaults.get(intent, ["Read the request", "Form the answer", "Show the result visually", "Wait for your next move"])


def _extract_highlights(reply: str) -> list[str]:
    words = [word.strip(".,:;!?()[]{}\"'") for word in reply.split()]
    meaningful = [
        word
        for word in words
        if len(word) > 5 and word.lower() not in {"because", "should", "desktop", "running", "without"}
    ]
    seen = []
    for word in meaningful:
        title = word[:1].upper() + word[1:].lower()
        if title not in seen:
            seen.append(title)
        if len(seen) == 5:
            break
    return seen or ["Response", "Voice", "Avatar"]
