const { app, BrowserWindow, Menu, shell } = require("electron");
const path = require("path");
const http = require("http");
const { spawn } = require("child_process");
const fs = require("fs");

const PROJECT_ROOT = path.resolve(__dirname, "..");
const BACKEND_DIR = path.join(PROJECT_ROOT, "backend");
const BUILD_INDEX = path.join(PROJECT_ROOT, "frontend", "build", "index.html");
const BACKEND_PORT = Number(process.env.PORT || 5000);
const DEV_URL = "http://localhost:3000";

let mainWindow = null;
let backendProc = null;
let startedBackend = false;

function checkHttp(url, timeoutMs = 1500) {
  return new Promise((resolve) => {
    const req = http.get(url, { timeout: timeoutMs }, (res) => {
      res.resume();
      resolve(res.statusCode >= 200 && res.statusCode < 500);
    });
    req.on("error", () => resolve(false));
    req.on("timeout", () => {
      req.destroy();
      resolve(false);
    });
  });
}

async function ensureBackendRunning() {
  const healthUrl = `http://127.0.0.1:${BACKEND_PORT}/api/health`;
  if (await checkHttp(healthUrl)) return;

  const entry = path.join(BACKEND_DIR, "index.js");
  if (!fs.existsSync(entry)) return;

  backendProc = spawn(process.execPath, [entry], {
    cwd: BACKEND_DIR,
    stdio: "ignore",
    env: { ...process.env, ELECTRON_RUN_AS_NODE: "1" },
  });
  startedBackend = true;

  // Wait briefly for backend to start accepting requests
  for (let i = 0; i < 15; i++) {
    if (await checkHttp(healthUrl, 800)) break;
    await new Promise((r) => setTimeout(r, 500));
  }
}

async function createWindow() {
  await ensureBackendRunning();

  Menu.setApplicationMenu(null);

  mainWindow = new BrowserWindow({
    width: 1366,
    height: 820,
    minWidth: 1024,
    minHeight: 680,
    title: "Smart Gym Monitoring System",
    backgroundColor: "#F5F6F3",
    show: false,
    webPreferences: {
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
    },
  });

  mainWindow.once("ready-to-show", () => {
    mainWindow.show();
  });

  // Open external links (e.g. GridFS PDFs opened in new tab) in system browser
  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    if (url.startsWith("http://") || url.startsWith("https://") || url.startsWith("blob:")) {
      shell.openExternal(url).catch(() => {});
    }
    return { action: "deny" };
  });

  if (process.env.SGMS_USE_DEV_SERVER === "true" && (await checkHttp(DEV_URL, 1000))) {
    await mainWindow.loadURL(DEV_URL);
  } else if (fs.existsSync(BUILD_INDEX)) {
    await mainWindow.loadFile(BUILD_INDEX);
  } else {
    await mainWindow.loadURL(DEV_URL);
  }

  mainWindow.on("closed", () => {
    mainWindow = null;
  });
}

app.whenReady().then(createWindow);

app.on("window-all-closed", () => {
  if (startedBackend && backendProc && !backendProc.killed) {
    try {
      backendProc.kill();
    } catch (_) {}
  }
  if (process.platform !== "darwin") app.quit();
});

app.on("activate", () => {
  if (BrowserWindow.getAllWindows().length === 0) createWindow();
});
