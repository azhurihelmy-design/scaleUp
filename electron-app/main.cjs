/**
 * ScaleUP — Electron wrapper
 * Menjalankan server Next.js (standalone) sebagai proses anak, lalu
 * menampilkannya di jendela aplikasi desktop. Database SQLite tersimpan
 * lokal di folder userData aplikasi (%APPDATA%/ScaleUP di Windows).
 */
const { app, BrowserWindow, dialog } = require("electron");
const { spawn } = require("child_process");
const crypto = require("crypto");
const fs = require("fs");
const net = require("net");
const path = require("path");
const http = require("http");

const BASE_PORT = 34567;
let serverProc = null;
let mainWindow = null;
let serverPort = null;

/** Folder data pengguna (dipakai untuk DB & secret — bertahan antar versi). */
function dataDir() {
  return app.getPath("userData");
}

/** Salin DB template saat pertama kali dijalankan; kembalikan path absolut. */
function ensureDatabase() {
  const dbPath = path.join(dataDir(), "scaleup.db");
  if (!fs.existsSync(dbPath)) {
    const root = app.isPackaged
      ? process.resourcesPath
      : path.join(__dirname);
    const template = path.join(root, "db", "app-template.db");
    if (fs.existsSync(template)) {
      fs.copyFileSync(template, dbPath);
    } else {
      fs.writeFileSync(dbPath, ""); // Prisma membuat skema? Tidak — biarkan error jelas.
      throw new Error("Template database tidak ditemukan: " + template);
    }
  }
  return dbPath.replace(/\\/g, "/");
}

/** Secret NextAuth yang stabil (dibuat sekali, dipakai ulang). */
function ensureAuthSecret() {
  const file = path.join(dataDir(), "auth-secret.txt");
  if (!fs.existsSync(file)) {
    fs.writeFileSync(file, crypto.randomBytes(32).toString("hex"));
  }
  return fs.readFileSync(file, "utf8").trim();
}

/** Cari port kosong mulai dari BASE_PORT. */
function findFreePort(start) {
  return new Promise((resolve) => {
    const tryPort = (port, attempts) => {
      const srv = net.createServer();
      srv.once("error", () => {
        if (attempts > 0) tryPort(port + 1, attempts - 1);
        else resolve(BASE_PORT); // serah ke server untuk gagal jelas
      });
      srv.once("listening", () => srv.close(() => resolve(port)));
      srv.listen(port, "127.0.0.1");
    };
    tryPort(start, 10);
  });
}

/** Jalankan server Next.js standalone memakai runtime Electron (ELECTRON_RUN_AS_NODE). */
function startServer(port, dbUrl) {
  const serverDir = app.isPackaged
    ? path.join(process.resourcesPath, "server")
    : path.join(__dirname, "server");

  const env = {
    ...process.env,
    ELECTRON_RUN_AS_NODE: "1",
    NODE_ENV: "production",
    PORT: String(port),
    HOST: "127.0.0.1",
    HOSTNAME: "127.0.0.1",
    DATABASE_URL: dbUrl,
    NEXTAUTH_SECRET: ensureAuthSecret(),
    NEXTAUTH_URL: `http://127.0.0.1:${port}`,
  };

  serverProc = spawn(process.execPath, [path.join(serverDir, "server.js")], {
    cwd: serverDir,
    env,
    windowsHide: true,
    stdio: "ignore",
  });

  serverProc.on("exit", (code) => {
    serverProc = null;
    if (code !== 0 && mainWindow) {
      dialog.showErrorBox(
        "ScaleUP — server berhenti",
        `Proses server keluar dengan kode ${code}. Coba jalankan ulang aplikasi.`
      );
      if (mainWindow) mainWindow.close();
    }
  });
}

/** Tunggu server siap menerima request. */
function waitForServer(port, retries = 90) {
  const url = `http://127.0.0.1:${port}/`;
  return new Promise((resolve, reject) => {
    const attempt = (left) => {
      const req = http.get(url, (res) => {
        res.resume();
        resolve(res.statusCode < 500);
      });
      req.on("error", () => {
        if (left <= 0) reject(new Error("Server tidak merespons"));
        else setTimeout(() => attempt(left - 1), 500);
      });
    };
    attempt(retries);
  });
}

function createWindow(port) {
  mainWindow = new BrowserWindow({
    width: 1280,
    height: 800,
    minWidth: 900,
    minHeight: 600,
    autoHideMenuBar: true,
    title: "ScaleUP",
    backgroundColor: "#f6faf7",
    webPreferences: {
      contextIsolation: true,
      nodeIntegration: false,
    },
  });

  mainWindow.loadURL(`http://127.0.0.1:${port}/`);
  mainWindow.on("closed", () => {
    mainWindow = null;
  });
}

const gotLock = app.requestSingleInstanceLock();
if (!gotLock) {
  app.quit();
} else {
  app.on("second-instance", () => {
    if (mainWindow) {
      if (mainWindow.isMinimized()) mainWindow.restore();
      mainWindow.focus();
    }
  });

  app.whenReady().then(async () => {
    try {
      const dbUrl = ensureDatabase();
      serverPort = await findFreePort(BASE_PORT);
      startServer(serverPort, dbUrl);
      await waitForServer(serverPort);
      createWindow(serverPort);
    } catch (err) {
      dialog.showErrorBox(
        "ScaleUP — gagal memulai",
        String((err && err.message) || err)
      );
      app.quit();
    }
  });

  app.on("window-all-closed", () => {
    if (serverProc) serverProc.kill();
    app.quit();
  });

  app.on("before-quit", () => {
    if (serverProc) serverProc.kill();
  });
}
