// Import necessary modules
import fs from "node:fs";
import path from "node:path";
import express from "express";
import multer from "multer";

// Create Express app
const app = express();

// Define paths
const __dirname = path.resolve();
const publicDirectory = path.join(__dirname, "public");
const soundsDirectory = path.join(publicDirectory, "sounds");

// Ensure sounds directory exists
if (!fs.existsSync(soundsDirectory)) {
  fs.mkdirSync(soundsDirectory, { recursive: true });
}

// Serve static files
app.use("/sounds", express.static(soundsDirectory));
app.use(express.static(publicDirectory));

// Configure multer for file uploads with safe filename sanitization
const storage = multer.diskStorage({
  destination: (_req, _file, cb) => {
    cb(null, soundsDirectory);
  },
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    const base = path
      .basename(file.originalname, ext)
      .replace(/[^a-zA-Z0-9_-]/g, "_")
      .replace(/^_+|_+$/g, "") || "sound";
    const safeFilename = `${base}${ext}`;
    cb(null, safeFilename);
  },
});

const upload = multer({
  storage: storage,
  limits: {
    fileSize: 25 * 1024 * 1024, // 25 MB maximum file size
  },
  fileFilter: (_req, file, cb) => {
    const filetypes = /\.(mp3|wav|ogg)$/i;
    const mimetypes = /^audio\/(mpeg|wav|ogg|mp3|x-wav|wave)$/i;
    const extname = filetypes.test(path.extname(file.originalname));
    const mimetype = mimetypes.test(file.mimetype);

    if (extname && (mimetype || file.mimetype === "application/octet-stream")) {
      return cb(null, true);
    } else {
      cb(new Error("Only audio files (.mp3, .wav, .ogg) are allowed!"));
    }
  },
});

// Endpoint to upload audio files with robust error handling
app.post("/upload-audio", (req, res) => {
  upload.single("audioFile")(req, res, (err) => {
    if (err) {
      if (err instanceof multer.MulterError) {
        if (err.code === "LIMIT_FILE_SIZE") {
          return res.status(400).json({ error: "File size exceeds 25MB limit." });
        }
        return res.status(400).json({ error: `Upload error: ${err.message}` });
      }
      return res.status(400).json({ error: err.message || "Upload failed." });
    }
    if (!req.file) {
      return res.status(400).json({ error: "No file uploaded." });
    }
    res.status(200).json({
      message: "File uploaded successfully.",
      filename: req.file.filename,
    });
  });
});

// Endpoint to list sound files
app.get("/sounds-files", (_req, res) => {
  fs.readdir(soundsDirectory, { withFileTypes: true }, (err, entries) => {
    if (err) {
      return res.status(500).json({ error: "Unable to scan directory" });
    }
    const soundsFiles = entries
      .filter((entry) => entry.isFile() && /\.(mp3|wav|ogg)$/i.test(entry.name))
      .map((entry) => entry.name)
      .sort((a, b) => a.localeCompare(b, undefined, { sensitivity: "base" }));
    res.json(soundsFiles);
  });
});

// Helper to sanitize CSS color values from environment variables
function sanitizeCssColor(val, fallback) {
  if (!val || typeof val !== "string") return fallback;
  const trimmed = val.trim();
  if (/^#(?:[0-9a-fA-F]{3,4}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})$/.test(trimmed)) {
    return trimmed;
  }
  if (/^[a-zA-Z]{3,20}$/.test(trimmed)) {
    return trimmed;
  }
  return fallback;
}

app.get("/dynamic-styles.css", (_req, res) => {
  const backgroundColor = sanitizeCssColor(process.env.background_color, "#023e8a");
  const fontColor = sanitizeCssColor(process.env.font_color, "#caf0f8");
  const buttonBackgroundColor = sanitizeCssColor(
    process.env.button_background_color,
    "#0077b6",
  );
  const buttonBorderColor = sanitizeCssColor(
    process.env.button_border_color,
    "#00b4d8",
  );

  res.setHeader("Content-Type", "text/css; charset=utf-8");
  res.send(`
    :root {
      --bg-color: ${backgroundColor};
      --font-color: ${fontColor};
      --btn-bg-color: ${buttonBackgroundColor};
      --btn-border-color: ${buttonBorderColor};
    }

    * {
      box-sizing: border-box;
    }

    body {
      background: var(--bg-color);
      color: var(--font-color);
      font-family: system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
      margin: 0;
      padding: 1rem 1.5rem;
      min-height: 100vh;
    }

    h1, h2 {
      text-align: center;
      margin: 0.5rem 0 1rem;
    }

    .toolbar {
      max-width: 900px;
      margin: 0 auto 1.5rem;
      display: flex;
      flex-wrap: wrap;
      gap: 0.75rem;
      justify-content: center;
      align-items: center;
    }

    .search-input {
      flex: 1 1 250px;
      padding: 0.6rem 1rem;
      font-size: 1rem;
      border-radius: 8px;
      border: 2px solid var(--btn-border-color);
      background: rgba(255, 255, 255, 0.1);
      color: var(--font-color);
      outline: none;
    }

    .search-input::placeholder {
      color: var(--font-color);
      opacity: 0.7;
    }

    .search-input:focus-visible {
      border-color: #fff;
      box-shadow: 0 0 0 3px rgba(255, 255, 255, 0.3);
    }

    .btn-stop-all {
      padding: 0.6rem 1.2rem;
      font-size: 1rem;
      font-weight: 600;
      border-radius: 8px;
      border: 2px solid #ef4444;
      background: #dc2626;
      color: #fff;
      cursor: pointer;
      transition: opacity 0.2s, transform 0.1s;
    }

    .btn-stop-all:hover {
      opacity: 0.9;
    }

    .btn-stop-all:active {
      transform: scale(0.98);
    }

    #sounds-buttons {
      display: grid;
      gap: 1rem;
      grid-template-columns: repeat(auto-fill, minmax(min(100%, 220px), 1fr));
      max-width: 1200px;
      margin: 0 auto 2.5rem;
    }

    .sound-btn {
      background: var(--btn-bg-color);
      color: var(--font-color);
      border: 3px solid var(--btn-border-color);
      border-radius: 12px;
      padding: 1.25rem 1rem;
      font-size: 1.15rem;
      font-weight: 600;
      min-height: 100px;
      display: flex;
      align-items: center;
      justify-content: center;
      text-align: center;
      cursor: pointer;
      word-break: break-word;
      transition: transform 0.15s ease, box-shadow 0.15s ease, background-color 0.2s ease;
      user-select: none;
    }

    .sound-btn:hover {
      transform: translateY(-2px);
      box-shadow: 0 6px 16px rgba(0, 0, 0, 0.25);
    }

    .sound-btn:active {
      transform: translateY(1px);
    }

    .sound-btn.playing {
      border-color: #22c55e;
      box-shadow: 0 0 15px rgba(34, 197, 94, 0.6);
      animation: pulse 1.5s infinite;
    }

    @keyframes pulse {
      0% { box-shadow: 0 0 0 0 rgba(34, 197, 94, 0.7); }
      70% { box-shadow: 0 0 0 10px rgba(34, 197, 94, 0); }
      100% { box-shadow: 0 0 0 0 rgba(34, 197, 94, 0); }
    }

    .upload-card {
      background: var(--btn-bg-color);
      border: 2px solid var(--btn-border-color);
      border-radius: 12px;
      max-width: 600px;
      margin: 0 auto 2rem;
      padding: 1.5rem;
      text-align: center;
    }

    .upload-form {
      display: flex;
      flex-direction: column;
      gap: 1rem;
      align-items: center;
    }

    .file-input {
      font-size: 0.95rem;
      color: var(--font-color);
      cursor: pointer;
      max-width: 100%;
    }

    .upload-btn {
      padding: 0.6rem 1.5rem;
      font-size: 1rem;
      font-weight: 600;
      background: var(--btn-border-color);
      color: var(--bg-color);
      border: none;
      border-radius: 8px;
      cursor: pointer;
      transition: opacity 0.2s, transform 0.1s;
    }

    .upload-btn:hover:not(:disabled) {
      opacity: 0.9;
    }

    .upload-btn:disabled {
      opacity: 0.5;
      cursor: not-allowed;
    }

    .toast-container {
      margin-top: 1rem;
      font-size: 0.95rem;
      font-weight: 500;
      min-height: 1.5rem;
    }

    .toast-success { color: #86efac; }
    .toast-error { color: #fca5a5; }
    .toast-info { color: #93c5fd; }
  `);
});

app.get("/config", (_req, res) => {
  res.json({
    maxAudioDuration: parseInt(process.env.MAX_AUDIO_DURATION || "15", 10),
    maxConcurrentAudio: parseInt(process.env.MAX_CONCURRENT_AUDIO || "1", 10),
  });
});

// Start the server
const PORT = parseInt(process.env.PORT || "8000", 10);
const server = app.listen(PORT, "0.0.0.0", () => {
  console.log(`Server running on http://0.0.0.0:${PORT}`);
});

export { app, server };
