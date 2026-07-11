import express, { Request, Response } from "express";
import multer from "multer";
import fs from "fs";
import path from "path";
import { createServer as createViteServer } from "vite";
import OpenAI from "openai";
import dotenv from "dotenv";
import helmet from "helmet";
import cors from "cors";
import { generateStyledCaptions } from './services/styleGeneration';
import { transcribeVideo } from './transcriptionService';

const app = express();

dotenv.config();

interface AuthenticatedRequest extends Request {
  userId?: string | null;
}

async function startServer() {
  const PORT = 3000;
  const tempDir = path.join(process.cwd(), "temp");

  const storage = multer.diskStorage({
    destination: (req, file, cb) => {
      if (!fs.existsSync(tempDir)) {
        fs.mkdirSync(tempDir, { recursive: true });
      }
      cb(null, tempDir);
    },
    filename: (req, file, cb) => {
      const uniqueSuffix = Date.now() + "-" + Math.round(Math.random() * 1e9);
      cb(null, file.fieldname + "-" + uniqueSuffix + path.extname(file.originalname));
    }
  });

  const upload = multer({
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

  // Safety middleware
  app.use(helmet({ 
    contentSecurityPolicy: false // Disabled so Vite/React dev server scripts aren't blocked 
  }));
  app.use(cors());

  // Prevent large payload attacks
  app.use(express.json({ limit: "2mb" }));

  // Rate limiting setup
  interface RateLimitInfo { count: number; resetTime: number; }
  const globalLimit: RateLimitInfo = { count: 0, resetTime: Date.now() + 24 * 60 * 60 * 1000 };
  const ipLimits = new Map<string, RateLimitInfo>();
  const userLimits = new Map<string, RateLimitInfo>();

  const authenticateUser = (req: AuthenticatedRequest, res: Response, next: express.NextFunction) => {
    const authHeader = req.headers.authorization;
    const userId = authHeader && authHeader.startsWith('Bearer ') ? authHeader.split(' ')[1] : null;
    req.userId = userId && userId !== 'undefined' && userId !== 'null' ? userId : null;
    next();
  };

  const rateLimiter = (req: AuthenticatedRequest, res: Response, next: express.NextFunction) => {
    const now = Date.now();
    const resetInterval = 24 * 60 * 60 * 1000;

    if (now > globalLimit.resetTime) {
      globalLimit.count = 0;
      globalLimit.resetTime = now + resetInterval;
      ipLimits.clear();
      userLimits.clear();
    }

    if (globalLimit.count >= 500) {
      return res.status(429).json({ error: "Global rate limit reached. Please try again later." });
    }

    if (req.userId) {
      let userLimit = userLimits.get(req.userId);
      if (!userLimit || now > userLimit.resetTime) {
        userLimit = { count: 0, resetTime: now + resetInterval };
        userLimits.set(req.userId, userLimit);
      }

      if (userLimit.count >= 50) {
        return res.status(429).json({ error: "Logged-in tier limit reached (50 requests/24h). Please try again tomorrow." });
      }

      userLimit.count++;
    } else {
      const ip = req.ip || req.socket.remoteAddress || 'unknown';
      let ipLimit = ipLimits.get(ip);
      if (!ipLimit || now > ipLimit.resetTime) {
        ipLimit = { count: 0, resetTime: now + resetInterval };
        ipLimits.set(ip, ipLimit);
      }

      if (ipLimit.count >= 50) {
        return res.status(429).json({ error: "Free tier limit reached (50 requests/24h). Log in for more." });
      }

      ipLimit.count++;
    }

    globalLimit.count++;
    next();
  };

  app.get("/api/credits", (req, res) => {
    const now = Date.now();
    const resetInterval = 24 * 60 * 60 * 1000;
    const authHeader = req.headers.authorization;
    let userId: string | null = null;
    if (authHeader && authHeader.startsWith('Bearer ')) {
      userId = authHeader.split(' ')[1];
    }

    if (userId && userId !== 'undefined' && userId !== 'null') {
      let userLimit = userLimits.get(userId);
      if (!userLimit || now > userLimit.resetTime) {
        userLimit = { count: 0, resetTime: now + resetInterval };
        userLimits.set(userId, userLimit);
      }
      res.json({ max: 50, used: userLimit.count, resetTime: userLimit.resetTime });
    } else {
      const ip = req.ip || req.socket.remoteAddress || 'unknown';
      let ipLimit = ipLimits.get(ip);
      if (!ipLimit || now > ipLimit.resetTime) {
        ipLimit = { count: 0, resetTime: now + resetInterval };
        ipLimits.set(ip, ipLimit);
      }
      res.json({ max: 50, used: ipLimit.count, resetTime: ipLimit.resetTime });
    }
  });

  // API Route to generate styled captions
  app.post("/api/generate-captions", async (req, res) => {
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
    } catch (error: any) {
      console.error("Error generating captions:", error);
      res.status(500).json({ error: error.message || "Failed to generate captions." });
    }
  });

  app.post("/api/upload-video", authenticateUser, rateLimiter, (req: Request, res: Response) => {
    upload.single("file")(req, res, async (err) => {
      if (err instanceof multer.MulterError) {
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
        const modelPref = typeof req.body?.modelPref === "string" ? req.body.modelPref : "transcription";

        console.log(`Pipeline executing: Transcribing ${tempVideoPath}...`);
        const transcript = await transcribeVideo(tempVideoPath);

        console.log("Pipeline executing: Generating multi-tone captions via AI...");
        const captions = await generateStyledCaptions(transcript, modelPref);

        return res.status(200).json({
          status: "success",
          captions,
        });
      } catch (pipelineError: any) {
        console.error("Pipeline processing failure:", pipelineError);

        return res.status(500).json({
          error: "Failed to process video captions processing matrix.",
          details: pipelineError.message || "Internal engine failure"
        });
      } finally {
        if (fs.existsSync(tempVideoPath)) {
          fs.unlinkSync(tempVideoPath);
          console.log(`Disk Cleaned: Deleted temporary video file at ${tempVideoPath}`);
        }
      }
    });
  });

  // API Route to regenerate a single styled caption
  app.post("/api/regenerate-caption", async (req, res) => {
    try {
      const { base_caption, style } = req.body;
      if (!base_caption || !style) {
        return res.status(400).json({ error: "Missing base_caption or style." });
      }
      if (!process.env.FIREWORKS_API_KEY) {
        return res.status(500).json({ error: "Fireworks API key is not configured." });
      }

      const openai = new OpenAI({
        apiKey: process.env.FIREWORKS_API_KEY,
        baseURL: "https://api.fireworks.ai/inference/v1",
      });
      
      let styleInstruction = "";
      switch(style) {
        case 'formal': styleInstruction = "an official, academic, and highly professional corporate tone."; break;
        case 'sarcastic': styleInstruction = "heavy irony, dry wit, and a sarcastic undertone. Act like you are completely unimpressed."; break;
        case 'humorous_tech': styleInstruction = "jokes that only programmers, developers, or IT professionals would understand."; break;
        case 'humorous_non_tech': styleInstruction = "broad, situational comedy, observational humor, or relatable everyday jokes."; break;
        default: styleInstruction = "a creative and engaging tone."; break;
      }

      const prompt = `You are a precise video analyzer and creative writer.
Rewrite the following base caption into this specific style: ${styleInstruction}

Base caption:
"""
${base_caption}
"""

Return ONLY the rewritten text, without quotes or JSON formatting.`;

      const response = await openai.chat.completions.create({
        model: "accounts/fireworks/models/llama-v3p1-70b-instruct",
        messages: [{ role: "user", content: prompt }],
      });

      const resultText = response.choices[0]?.message?.content?.trim() || "";
      res.json({ caption: resultText });
    } catch (error: any) {
      console.error("Error regenerating caption:", error);
      res.status(500).json({ error: error.message || "Failed to regenerate caption." });
    }
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
export default app;
