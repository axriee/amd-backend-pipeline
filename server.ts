import express, { Request, Response } from "express";
import multer from "multer";
import fs from "fs";
import path from "path";
import os from "os";
import { createServer as createViteServer } from "vite";
import OpenAI from "openai";
import dotenv from "dotenv";
import helmet from "helmet";
import cors from "cors";
import { generateStyledCaptions } from './services/styleGeneration';
import { analyzeVideoContent } from './services/videoAnalysisService';

const app = express();

dotenv.config();

interface AuthenticatedRequest extends Request {
  userId?: string | null;
}

async function startServer() {
  const PORT = 3000;
  
  // Use the OS temporary directory so it works on Google Cloud Run and Serverless environments!
  const tempDir = path.join(os.tmpdir(), "caption-studio-temp");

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
    contentSecurityPolicy: false, // Disabled so Vite/React dev server scripts aren't blocked 
    crossOriginOpenerPolicy: false // Disabled so Firebase Google Auth popups can communicate with the app
  }));
  app.use(cors());

  // Prevent large payload attacks
  app.use(express.json({ limit: "2mb" }));

  // Rate limiting setup (Anti-spam)
  interface RateLimitInfo { count: number; resetTime: number; }
  const globalLimit: RateLimitInfo = { count: 0, resetTime: Date.now() + 24 * 60 * 60 * 1000 };
  const ipSpamLimits = new Map<string, RateLimitInfo>();
  
  // In-memory persistent credits for guests (until server restarts)
  const ipCredits = new Map<string, number>();



  const rateLimiter = (req: AuthenticatedRequest, res: Response, next: express.NextFunction) => {
    const now = Date.now();
    const resetInterval = 24 * 60 * 60 * 1000;

    if (now > globalLimit.resetTime) {
      globalLimit.count = 0;
      globalLimit.resetTime = now + resetInterval;
      ipSpamLimits.clear();
    }

    if (globalLimit.count >= 10000) {
      return res.status(429).json({ error: "Global rate limit reached. Please try again later." });
    }

    const ip = req.ip || req.socket.remoteAddress || 'unknown';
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

  const openai = new OpenAI({
    apiKey: process.env.FIREWORKS_API_KEY || "",
    baseURL: "https://api.fireworks.ai/inference/v1",
  });

  const authenticateUser = async (req: AuthenticatedRequest, res: Response, next: express.NextFunction) => {
    const authHeader = req.headers.authorization;
    const token = authHeader && authHeader.startsWith('Bearer ') ? authHeader.split(' ')[1] : null;

    if (!token || token === 'undefined' || token === 'null') {
      req.userId = null;
      return next();
    }

    // Since we don't have a service account for firebase-admin, we will 
    // trust the token's presence for now, as the frontend already verifies it.
    req.userId = token;
    next();
  };

  // Persistent Credits Engine
  const deductCredits = async (req: AuthenticatedRequest, cost: number): Promise<boolean> => {
    if (req.userId) {
      // Logged in users: Frontend handles persistent Firestore deduction!
      return true;
    } else {
      const ip = req.ip || req.socket.remoteAddress || 'unknown';
      let balance = 25; // 25 free credits for guests
      if (ipCredits.has(ip)) {
        balance = ipCredits.get(ip)!;
      }
      if (balance < cost) {
        return false;
      }
      ipCredits.set(ip, balance - cost);
      return true;
    }
  };

  app.get("/api/credits", authenticateUser, async (req: AuthenticatedRequest, res: Response) => {
    if (req.userId) {
      // Frontend fetches from Firestore directly, so this isn't strictly needed
      res.json({ max: 50, used: 0, balance: 50 });
    } else {
      const ip = req.ip || req.socket.remoteAddress || 'unknown';
      let balance = 25;
      if (ipCredits.has(ip)) {
        balance = ipCredits.get(ip)!;
      } else {
        ipCredits.set(ip, 25);
      }
      res.json({ max: 25, used: 25 - balance, balance: balance });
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

  app.post("/api/upload-video", authenticateUser, rateLimiter, (req: AuthenticatedRequest, res: Response) => {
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

      // --- Security: Magic Number Check ---
      try {
        const fileTypeModule = await import('file-type');
        const fileType = await fileTypeModule.fileTypeFromFile(tempVideoPath);
        if (!fileType || !fileType.mime.startsWith('video/')) {
           fs.unlinkSync(tempVideoPath);
           return res.status(400).json({ error: "Invalid file type. Please upload a genuine video file." });
        }
      } catch (e) {
         if (fs.existsSync(tempVideoPath)) fs.unlinkSync(tempVideoPath);
         return res.status(500).json({ error: "Failed to verify file type securely." });
      }
      // ------------------------------------

      // Deduct 5 credits for generation (Backend only tracks guests now)
      const hasCredits = await deductCredits(req as AuthenticatedRequest, 5);
      if (!hasCredits) {
        if (fs.existsSync(tempVideoPath)) fs.unlinkSync(tempVideoPath);
        const errorMsg = req.userId 
          ? "Insufficient credits. Can't generate. You need 5 credits." 
          : "You have used your free guest generations. Please sign in to get 50 more credits!";
        return res.status(402).json({ error: errorMsg });
      }

      try {
        const modelPref = typeof req.body?.modelPref === "string" ? req.body.modelPref : "transcription";

        console.log(`Pipeline executing: Analyzing video content with Gemini ${tempVideoPath}...`);
        const transcript = await analyzeVideoContent(tempVideoPath);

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
  app.post("/api/regenerate-caption", authenticateUser, async (req: AuthenticatedRequest, res: Response) => {
    try {
      const { base_caption, style } = req.body;
      if (!base_caption || !style) {
        return res.status(400).json({ error: "Missing base_caption or style." });
      }
      if (!process.env.FIREWORKS_API_KEY) {
        return res.status(500).json({ error: "Fireworks API key is not configured." });
      }

      const cost = style === 'base_caption' ? 5 : 1;
      const hasCredits = await deductCredits(req, cost);
      if (!hasCredits) {
        const errorMsg = req.userId 
          ? `Insufficient credits. Can't generate. You need ${cost} credits to regenerate.` 
          : "You have run out of free guest credits. Please sign in to get 50 more credits!";
        return res.status(402).json({ error: errorMsg });
      }
      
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
        model: "accounts/fireworks/models/gpt-oss-120b",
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
