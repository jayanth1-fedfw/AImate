const { spawn } = require("child_process");
const fs = require("fs");
const path = require("path");

function resolvePythonCommand() {
  const appDir = path.join(__dirname, "..");
  const candidates =
    process.platform === "win32"
      ? [
          path.join(appDir, "backend", ".venv", "Scripts", "python.exe"),
          path.join(appDir, "..", ".venv", "Scripts", "python.exe"),
          "python",
          "py"
        ]
      : [
          path.join(appDir, "backend", ".venv", "bin", "python"),
          path.join(appDir, "..", ".venv", "bin", "python"),
          "python3",
          "python"
        ];

  return candidates.find((candidate) => !candidate.includes(path.sep) || fs.existsSync(candidate)) ?? candidates[0];
}

const backendPath = path.join(__dirname, "..", "backend");
const backend = spawn(
  resolvePythonCommand(),
  ["-m", "uvicorn", "main:app", "--host", "127.0.0.1", "--port", "8000", "--reload"],
  {
    cwd: backendPath,
    stdio: "inherit",
    env: { ...process.env, PYTHONUNBUFFERED: "1" }
  }
);

backend.on("exit", (code) => {
  process.exit(code ?? 0);
});
