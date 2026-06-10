import { initAvatar, playLipsync, setAvatarMood } from "./avatar.js";

const API_BASE = "http://127.0.0.1:8000";
const canvas = document.getElementById("avatar-canvas");
const form = document.getElementById("chat-form");
const input = document.getElementById("message-input");
const messages = document.getElementById("messages");
const sendButton = document.getElementById("send-button");
const statusText = document.getElementById("status-text");
const statusDot = document.getElementById("status-dot");
const visualIntent = document.getElementById("visual-intent");
const visualMood = document.getElementById("visual-mood");
const visualTitle = document.getElementById("visual-title");
const visualSummary = document.getElementById("visual-summary");
const visualHighlights = document.getElementById("visual-highlights");
const visualSteps = document.getElementById("visual-steps");
const photoCharacter = document.getElementById("photo-character");
const photoMouth = document.getElementById("photo-mouth");
const characterMode = document.getElementById("character-mode");

initAvatar(canvas);
appendMessage("avatar", "Hi, I am AI mate. I am ready to talk from your desktop.");
checkHealth();

form.addEventListener("submit", async (event) => {
  event.preventDefault();

  const text = input.value.trim();
  if (!text) {
    return;
  }

  appendMessage("user", text);
  input.value = "";
  renderVisual({
    mood: "focus",
    intent: "thinking",
    headline: "Reading your request",
    summary: "AI mate is turning your text into an answer, voice, animation, and visual steps.",
    steps: ["Understand the request", "Generate the response", "Prepare voice output", "Animate the explanation"],
    highlights: ["Thinking", "Voice", "Visual"]
  });
  setAvatarMood("focus");
  setBusy(true, "Thinking locally");

  try {
    const data = await sendMessage(text);
    appendMessage("avatar", data.text);
    renderVisual(data.visual);
    setAvatarMood(data.visual?.mood ?? "calm");
    setStatus("Speaking", "busy");

    const [lipsyncJson] = await Promise.all([
      fetch(`${API_BASE}${data.lipsync}`).then((response) => response.json())
    ]);
    const audio = new Audio(`${API_BASE}${data.audio}`);
    audio.addEventListener("play", () => setPhotoSpeaking(true));
    audio.addEventListener("ended", () => {
      setStatus("Ready", "ready");
      setPhotoSpeaking(false);
    });
    playLipsync(lipsyncJson, audio);
  } catch (error) {
    appendMessage("avatar", "The desktop backend is not responding yet. Start the backend, then try again.");
    setStatus("Backend offline", "");
  } finally {
    setBusy(false);
  }
});

async function sendMessage(text) {
  const response = await fetch(`${API_BASE}/chat`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ text })
  });

  if (!response.ok) {
    throw new Error(`Chat failed with status ${response.status}`);
  }

  return response.json();
}

async function checkHealth() {
  try {
    const response = await fetch(`${API_BASE}/health`);
    setStatus(response.ok ? "Ready" : "Backend starting", response.ok ? "ready" : "");
  } catch {
    setStatus("Backend starting", "");
    window.setTimeout(checkHealth, 1000);
  }
}

function appendMessage(role, text) {
  const item = document.createElement("div");
  item.className = `message ${role}`;
  item.textContent = text;
  messages.appendChild(item);
  messages.scrollTop = messages.scrollHeight;
}

function renderVisual(visual) {
  if (!visual) {
    return;
  }

  visualIntent.textContent = titleCase(visual.intent ?? "answer");
  visualMood.textContent = titleCase(visual.mood ?? "calm");
  visualTitle.textContent = visual.headline ?? "Response map";
  visualSummary.textContent = visual.summary ?? "";
  visualHighlights.replaceChildren(...(visual.highlights ?? []).map(createChip));
  visualSteps.replaceChildren(...(visual.steps ?? []).map(createStep));
  setPhotoMood(visual.mood ?? "calm", visual.intent ?? "answer");
}

function createChip(text) {
  const chip = document.createElement("span");
  chip.className = "highlight-chip";
  chip.textContent = text;
  return chip;
}

function createStep(text) {
  const step = document.createElement("li");
  step.textContent = text;
  return step;
}

function titleCase(text) {
  return String(text)
    .replace(/[-_]/g, " ")
    .replace(/\b\w/g, (letter) => letter.toUpperCase());
}

function setBusy(isBusy, text) {
  sendButton.disabled = isBusy;
  input.disabled = isBusy;
  if (text) {
    setStatus(text, isBusy ? "busy" : "ready");
  }
}

function setStatus(text, state) {
  statusText.textContent = text;
  statusDot.className = `status-dot ${state}`.trim();
}

function setPhotoMood(mood, intent) {
  photoCharacter.className = `photo-character ${mood || "calm"}`;
  characterMode.textContent = `${titleCase(intent || "answer")} mode`;
}

function setPhotoSpeaking(isSpeaking) {
  photoCharacter.classList.toggle("speaking", isSpeaking);
  photoMouth.classList.toggle("open", isSpeaking);
}
