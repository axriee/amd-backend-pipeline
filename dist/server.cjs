var __create = Object.create;
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __getProtoOf = Object.getPrototypeOf;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, { get: all[name], enumerable: true });
};
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toESM = (mod, isNodeMode, target) => (target = mod != null ? __create(__getProtoOf(mod)) : {}, __copyProps(
  // If the importer is in node compatibility mode or this is not an ESM
  // file that has been converted to a CommonJS file using a Babel-
  // compatible transform (i.e. "__esModule" has not been set), then set
  // "default" to the CommonJS "module.exports" for node compatibility.
  isNodeMode || !mod || !mod.__esModule ? __defProp(target, "default", { value: mod, enumerable: true }) : target,
  mod
));
var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);

// server/index.ts
var index_exports = {};
__export(index_exports, {
  startServer: () => startServer
});
module.exports = __toCommonJS(index_exports);
var import_express = __toESM(require("express"), 1);
var import_multer = __toESM(require("multer"), 1);
var import_fs2 = __toESM(require("fs"), 1);
var import_path2 = __toESM(require("path"), 1);
var import_os = __toESM(require("os"), 1);
var import_vite = require("vite");
var import_openai3 = __toESM(require("openai"), 1);
var import_dotenv = __toESM(require("dotenv"), 1);
var import_helmet = __toESM(require("helmet"), 1);
var import_cors = __toESM(require("cors"), 1);

// server/services/styleGeneration.ts
var import_openai = __toESM(require("openai"), 1);
async function generateStyles(transcript, modelPref = "transcription") {
  if (!process.env.FIREWORKS_API_KEY) {
    throw new Error("Fireworks API key is not configured.");
  }
  const openai = new import_openai.default({
    apiKey: process.env.FIREWORKS_API_KEY,
    baseURL: "https://api.fireworks.ai/inference/v1"
  });
  let prefInstruction = "Focus heavily on precise transcription and spoken meaning.";
  if (modelPref === "vision") {
    prefInstruction = "Focus heavily on the visual actions and physical context.";
  } else if (modelPref === "hybrid") {
    prefInstruction = "Balance both audio transcription and visual context equally.";
  }
  const prompt = `You are a precise video analyzer and creative writer. ${prefInstruction}
The following is a transcript or visual description of a video:
"""
${transcript}
"""

First, summarize it into a concise, 2-3 sentence factual base caption of what happens.
Then, rewrite that base caption into 4 different styles:
1. formal: an official, academic, and highly professional corporate tone.
2. sarcastic: heavy irony, dry wit, and a sarcastic undertone. Act like you are completely unimpressed.
3. humorous_tech: jokes that only programmers, developers, or IT professionals would understand (e.g., merge conflicts, bugs, stack overflows).
4. humorous_non_tech: broad, situational comedy, observational humor, or relatable everyday jokes that anyone can understand.
Return the result as a JSON object with the base_caption and the 4 styles.`;
  const response = await openai.chat.completions.create({
    model: "accounts/fireworks/models/gpt-oss-120b",
    messages: [{ role: "user", content: prompt }],
    response_format: { type: "json_object" }
  });
  const jsonStr = response.choices[0]?.message?.content?.trim() || "{}";
  const result = JSON.parse(jsonStr);
  return result;
}
async function generateStyledCaptions(transcript, modelPref = "transcription") {
  return generateStyles(transcript, modelPref);
}

// server/services/videoAnalysisService.ts
var import_openai2 = __toESM(require("openai"), 1);
var import_ffmpeg_static = __toESM(require("ffmpeg-static"), 1);
var import_child_process = require("child_process");
var import_util = __toESM(require("util"), 1);
var import_path = __toESM(require("path"), 1);
var import_fs = __toESM(require("fs"), 1);
var execAsync = import_util.default.promisify(import_child_process.exec);
async function analyzeVideoContent(videoPath) {
  const apiKey = process.env.FIREWORKS_API_KEY;
  if (!apiKey) {
    throw new Error("FIREWORKS_API_KEY is not configured in .env");
  }
  const openai = new import_openai2.default({
    apiKey,
    baseURL: "https://api.fireworks.ai/inference/v1"
  });
  console.log(`Extracting frames from video using FFmpeg: ${videoPath}`);
  const framesDir = import_path.default.join(import_path.default.dirname(videoPath), "frames-" + Date.now());
  if (!import_fs.default.existsSync(framesDir)) {
    import_fs.default.mkdirSync(framesDir);
  }
  try {
    if (!import_ffmpeg_static.default) {
      throw new Error("ffmpeg-static binary path not found.");
    }
    const ffmpegCmd = `"${import_ffmpeg_static.default}" -i "${videoPath}" -vf "fps=1,scale='min(768,iw)':'min(768,ih)'" "${import_path.default.join(framesDir, "frame-%03d.jpg")}"`;
    await execAsync(ffmpegCmd);
    const files = import_fs.default.readdirSync(framesDir).sort();
    const maxFrames = 12;
    const step = Math.max(1, Math.floor(files.length / maxFrames));
    const selectedFiles = files.filter((_, i) => i % step === 0).slice(0, maxFrames);
    if (selectedFiles.length === 0) {
      throw new Error("No frames could be extracted from the video.");
    }
    const messagesContent = [
      {
        type: "text",
        text: "Please carefully analyze these chronological frames from a video. Provide a highly detailed factual paragraph describing the events, actions, environment, and overall context. Do not add formatting, just the raw text description."
      }
    ];
    for (const file of selectedFiles) {
      const framePath = import_path.default.join(framesDir, file);
      const base64Image = import_fs.default.readFileSync(framePath).toString("base64");
      messagesContent.push({
        type: "image_url",
        image_url: {
          url: `data:image/jpeg;base64,${base64Image}`
        }
      });
    }
    console.log(`Sending ${selectedFiles.length} extracted frames to Fireworks AI (qwen3p7-plus)...`);
    const response = await openai.chat.completions.create({
      model: "accounts/fireworks/models/qwen3p7-plus",
      messages: [
        {
          role: "user",
          content: messagesContent
        }
      ],
      max_tokens: 1e3
    });
    const description = response.choices[0]?.message?.content?.trim() || "";
    if (!description) {
      throw new Error("Fireworks AI returned an empty response for the frames.");
    }
    console.log("Fireworks vision analysis complete.");
    return description;
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unknown error";
    throw new Error(`Failed to process video with Fireworks Vision: ${message}`, { cause: err });
  } finally {
    if (import_fs.default.existsSync(framesDir)) {
      import_fs.default.rmSync(framesDir, { recursive: true, force: true });
    }
  }
}

// server/index.ts
var app = (0, import_express.default)();
import_dotenv.default.config();
var initialized = false;
async function startServer({
  enableVite = process.env.NODE_ENV !== "production",
  listen = true
} = {}) {
  if (initialized) {
    return app;
  }
  initialized = true;
  const PORT = 3e3;
  const tempDir = import_path2.default.join(import_os.default.tmpdir(), "caption-studio-temp");
  const storage = import_multer.default.diskStorage({
    destination: (req, file, cb) => {
      if (!import_fs2.default.existsSync(tempDir)) {
        import_fs2.default.mkdirSync(tempDir, { recursive: true });
      }
      cb(null, tempDir);
    },
    filename: (req, file, cb) => {
      const uniqueSuffix = Date.now() + "-" + Math.round(Math.random() * 1e9);
      cb(null, file.fieldname + "-" + uniqueSuffix + import_path2.default.extname(file.originalname));
    }
  });
  const upload = (0, import_multer.default)({
    storage,
    limits: { fileSize: 50 * 1024 * 1024 },
    fileFilter: (req, file, cb) => {
      if (file.mimetype.startsWith("video/")) {
        cb(null, true);
      } else {
        cb(new Error("INVALID_FILE_TYPE"));
      }
    }
  });
  app.use((0, import_helmet.default)({
    contentSecurityPolicy: false,
    // Disabled so Vite/React dev server scripts aren't blocked 
    crossOriginOpenerPolicy: false
    // Disabled so Firebase Google Auth popups can communicate with the app
  }));
  app.use((0, import_cors.default)());
  app.use(import_express.default.json({ limit: "2mb" }));
  app.use((req, res, next) => {
    const start = Date.now();
    res.on("finish", () => {
      const duration = Date.now() - start;
      const statusColor = res.statusCode >= 500 ? "\x1B[31m" : res.statusCode >= 400 ? "\x1B[33m" : "\x1B[32m";
      const resetColor = "\x1B[0m";
      if (!req.originalUrl.includes("/@") && !req.originalUrl.includes("/node_modules")) {
        console.log(`[${(/* @__PURE__ */ new Date()).toLocaleTimeString()}] ${req.method} ${req.originalUrl} - ${statusColor}${res.statusCode}${resetColor} (${duration}ms)`);
      }
    });
    next();
  });
  const globalLimit = { count: 0, resetTime: Date.now() + 24 * 60 * 60 * 1e3 };
  const ipSpamLimits = /* @__PURE__ */ new Map();
  const ipCredits = /* @__PURE__ */ new Map();
  const rateLimiter = (req, res, next) => {
    const now = Date.now();
    const resetInterval = 24 * 60 * 60 * 1e3;
    if (now > globalLimit.resetTime) {
      globalLimit.count = 0;
      globalLimit.resetTime = now + resetInterval;
      ipSpamLimits.clear();
    }
    if (globalLimit.count >= 1e4) {
      return res.status(429).json({ error: "Global rate limit reached. Please try again later." });
    }
    const ip = req.ip || req.socket.remoteAddress || "unknown";
    let ipLimit = ipSpamLimits.get(ip);
    if (!ipLimit || now > ipLimit.resetTime) {
      ipLimit = { count: 0, resetTime: now + resetInterval };
      ipSpamLimits.set(ip, ipLimit);
    }
    if (ipLimit.count >= 500) {
      return res.status(429).json({ error: "Too many requests from this IP." });
    }
    ipLimit.count++;
    globalLimit.count++;
    next();
  };
  const openai = new import_openai3.default({
    apiKey: process.env.FIREWORKS_API_KEY || "",
    baseURL: "https://api.fireworks.ai/inference/v1"
  });
  const authenticateUser = async (req, res, next) => {
    const authHeader = req.headers.authorization;
    const token = authHeader && authHeader.startsWith("Bearer ") ? authHeader.split(" ")[1] : null;
    if (!token || token === "undefined" || token === "null") {
      req.userId = null;
      return next();
    }
    req.userId = token;
    next();
  };
  const deductCredits = async (req, cost) => {
    if (req.userId) {
      return true;
    } else {
      const ip = req.ip || req.socket.remoteAddress || "unknown";
      let balance = 25;
      if (ipCredits.has(ip)) {
        balance = ipCredits.get(ip);
      }
      if (balance < cost) {
        return false;
      }
      ipCredits.set(ip, balance - cost);
      return true;
    }
  };
  app.get("/api/credits", authenticateUser, async (req, res) => {
    if (req.userId) {
      res.json({ max: 50, used: 0, balance: 50 });
    } else {
      const ip = req.ip || req.socket.remoteAddress || "unknown";
      let balance = 25;
      if (ipCredits.has(ip)) {
        balance = ipCredits.get(ip);
      } else {
        ipCredits.set(ip, 25);
      }
      res.json({ max: 25, used: 25 - balance, balance });
    }
  });
  app.post("/api/generate-captions", authenticateUser, rateLimiter, async (req, res) => {
    try {
      const { summary, modelPref } = req.body;
      if (!summary) {
        return res.status(400).json({ error: "Missing summary text." });
      }
      if (!process.env.FIREWORKS_API_KEY) {
        return res.status(500).json({ error: "Fireworks API key is not configured." });
      }
      const result = await generateStyledCaptions(summary, modelPref);
      res.json(result);
    } catch (error) {
      console.error("Error generating captions:", error);
      res.status(500).json({ error: error.message || "Failed to generate captions." });
    }
  });
  app.post("/api/upload-video", authenticateUser, rateLimiter, (req, res) => {
    upload.single("file")(req, res, async (err) => {
      if (err instanceof import_multer.default.MulterError) {
        if (err.code === "LIMIT_FILE_SIZE") {
          return res.status(413).json({ error: "File too large. Maximum limit is 50MB." });
        }
        return res.status(400).json({ error: err.message });
      }
      if (err) {
        if (err.message === "INVALID_FILE_TYPE") {
          return res.status(400).json({ error: "Invalid file type. Please upload a valid video file." });
        }
        return res.status(500).json({ error: "An unexpected upload routing failure occurred." });
      }
      if (!req.file) {
        return res.status(400).json({ error: "No video file provided." });
      }
      const tempVideoPath = req.file.path;
      try {
        const fileTypeModule = await import("file-type");
        const fileType = await fileTypeModule.fileTypeFromFile(tempVideoPath);
        if (!fileType || !fileType.mime.startsWith("video/")) {
          import_fs2.default.unlinkSync(tempVideoPath);
          return res.status(400).json({ error: "Invalid file type. Please upload a genuine video file." });
        }
      } catch (e) {
        if (import_fs2.default.existsSync(tempVideoPath)) import_fs2.default.unlinkSync(tempVideoPath);
        return res.status(500).json({ error: "Failed to verify file type securely." });
      }
      const hasCredits = await deductCredits(req, 5);
      if (!hasCredits) {
        import_fs2.default.unlinkSync(tempVideoPath);
        return res.status(402).json({ error: "Insufficient credits to process video. Guests are limited to 25 credits. Please sign in." });
      }
      try {
        const result = await analyzeVideoContent(tempVideoPath);
        if (import_fs2.default.existsSync(tempVideoPath)) {
          import_fs2.default.unlinkSync(tempVideoPath);
        }
        res.json(result);
      } catch (error) {
        console.error("Pipeline Error:", error);
        if (import_fs2.default.existsSync(tempVideoPath)) {
          import_fs2.default.unlinkSync(tempVideoPath);
        }
        res.status(500).json({
          error: error.message || "Failed to analyze video."
        });
      }
    });
  });
  if (enableVite) {
    const vite = await (0, import_vite.createServer)({
      server: { middlewareMode: true },
      appType: "spa"
    });
    app.use(vite.middlewares);
  } else {
    app.use(import_express.default.static(import_path2.default.join(__dirname, "../dist")));
    app.get("*", (req, res) => {
      res.sendFile(import_path2.default.join(__dirname, "../dist/index.html"));
    });
  }
  if (listen) {
    app.listen(PORT, "0.0.0.0", () => {
      console.log(`Server running at http://localhost:${PORT}`);
    });
  }
  return app;
}
if (require.main === module) {
  startServer().catch(console.error);
}
// Annotate the CommonJS export names for ESM import in node:
0 && (module.exports = {
  startServer
});
//# sourceMappingURL=server.cjs.map
