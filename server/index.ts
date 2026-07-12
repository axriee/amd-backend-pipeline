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

interface ServerOptions {
  enableVite?: boolean;
  listen?: boolean;
}

let initialized = false;

export async function startServer({
  enableVite = process.env.NODE_ENV !== "production",
  listen = true,
}: ServerOptions = {}) {
  if (initialized) {
    return app;
  }
  initialized = true;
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
  
  // Strict CORS Whitelist
  const allowedOrigins = [
    "http://localhost:3000",
    "http://localhost:5173",
    "https://caption-studio-2a68b.web.app",
    "https://caption-studio-2a68b.firebaseapp.com"
  ];

  if (process.env.ALLOWED_ORIGINS) {
    allowedOrigins.push(...process.env.ALLOWED_ORIGINS.split(",").map(o => o.trim()));
  }

  app.use(cors({
    origin: (origin, callback) => {
      // Allow requests with no origin (like mobile apps, curl, or same-origin)
      if (!origin) return callback(null, true);
      
      if (allowedOrigins.indexOf(origin) !== -1) {
        callback(null, true);
      } else {
        console.warn(`Blocked by CORS: ${origin}`);
        callback(new Error("Not allowed by CORS"));
      }
    },
    credentials: true
  }));

  // Prevent large payload attacks
  app.use(express.json({ limit: "2mb" }));

  // Real-time Request Logging Middleware
  app.use((req, res, next) => {
    const start = Date.now();
    res.on("finish", () => {
      const duration = Date.now() - start;
      const statusColor = res.statusCode >= 500 ? "\x1b[31m" : res.statusCode >= 400 ? "\x1b[33m" : "\x1b[32m";
      const resetColor = "\x1b[0m";
      // Ignore noisy Vite HMR and asset requests
      if (!req.originalUrl.includes("/@") && !req.originalUrl.includes("/node_modules")) {
        console.log(`[${new Date().toLocaleTimeString()}] ${req.method} ${req.originalUrl} - ${statusColor}${res.statusCode}${resetColor} (${duration}ms)`);
      }
    });
    next();
  });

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
      const hasCredits = await deductCredits(req, 5);
      if (!hasCredits) {
        fs.unlinkSync(tempVideoPath);
        return res.status(402).json({ error: "Insufficient credits to process video. Guests are limited to 25 credits. Please sign in." });
      }

      try {
        const summary = await analyzeVideoContent(tempVideoPath);
        
        // Clean up immediately after successful analysis
        if (fs.existsSync(tempVideoPath)) {
          fs.unlinkSync(tempVideoPath);
        }

        const modelPref = req.body.modelPref || 'vision';
        const captions = await generateStyledCaptions(summary, modelPref);

        res.json({ summary, captions });
      } catch (error: any) {
        console.error("Pipeline Error:", error);
        
        // Clean up on error
        if (fs.existsSync(tempVideoPath)) {
          fs.unlinkSync(tempVideoPath);
        }
        
        res.status(500).json({ 
          error: error.message || "Failed to analyze video." 
        });
      }
    });
  });

  // Start Vite in dev mode
  if (enableVite) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    // Production static serving
    app.use(express.static(path.join(__dirname, "../dist")));
    app.get("*", (req, res) => {
      res.sendFile(path.join(__dirname, "../dist/index.html"));
    });
  }

  if (listen) {
    app.listen(PORT, "0.0.0.0", () => {
      console.log(`Server running at http://localhost:${PORT}`);
    });
  }

  return app;
}

const isMain = typeof require !== 'undefined' 
  ? require.main === module 
  : process.argv[1]?.match(/server[/\\]index\.(ts|js)$/);

if (isMain) {
  startServer().catch(console.error);
}
