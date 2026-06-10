const { app, BrowserWindow } = require("electron");
const { spawn } = require("child_process");
const fs = require("fs");
const path = require("path");

let backendProcess;

function resolvePythonCommand() {
  const candidates =
    process.platform === "win32"
      ? [
          path.join(__dirname, "backend", ".venv", "Scripts", "python.exe"),
          path.join(__dirname, "..", ".venv", "Scripts", "python.exe"),
          "python",
          "py"
        ]
      : [
          path.join(__dirname, "backend", ".venv", "bin", "python"),
          path.join(__dirname, "..", ".venv", "bin", "python"),
          "python3",
          "python"
        ];

  return candidates.find((candidate) => !candidate.includes(path.sep) || fs.existsSync(candidate)) ?? candidates[0];
}

function startBackend() {
  const backendPath = path.join(__dirname, "backend");
  const pythonCommand = resolvePythonCommand();

  backendProcess = spawn(
    pythonCommand,
    ["-m", "uvicorn", "main:app", "--host", "127.0.0.1", "--port", "8000"],
    {
      cwd: backendPath,
      stdio: "inherit",
      env: { ...process.env, PYTHONUNBUFFERED: "1" }
    }
  );

  backendProcess.on("exit", (code) => {
    if (code !== null && code !== 0) {
      console.error(`Avatar backend exited with code ${code}`);
    }
  });
}

function createWindow() {
  const win = new BrowserWindow({
    width: 1200,
    height: 820,
    minWidth: 920,
    minHeight: 640,
    backgroundColor: "#101316",
    title: "AI mate",
    webPreferences: {
      contextIsolation: true,
      nodeIntegration: false
    }
  });

  win.loadFile(path.join(__dirname, "frontend", "index.html"));
}

app.whenReady().then(() => {
  startBackend();
  createWindow();

  app.on("activate", () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
    }
  });
});

app.on("window-all-closed", () => {
  if (process.platform !== "darwin") {
    app.quit();
  }
});

app.on("before-quit", () => {
  if (backendProcess && !backendProcess.killed) {
    backendProcess.kill();
  }
});
