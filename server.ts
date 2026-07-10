import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI, Type } from "@google/genai";
import dotenv from "dotenv";

dotenv.config();

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json());

  // Rate limiting setup
  interface RateLimitInfo { count: number; resetTime: number; }
  const globalLimit: RateLimitInfo = { count: 0, resetTime: Date.now() + 24 * 60 * 60 * 1000 };
  const ipLimits = new Map<string, RateLimitInfo>();
  const userLimits = new Map<string, RateLimitInfo>();

  const ai = new GoogleGenAI({
    apiKey: process.env.GEMINI_API_KEY || "",
    httpOptions: {
      headers: {
        "User-Agent": "aistudio-build",
      },
    },
  });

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

      if (!process.env.GEMINI_API_KEY) {
        return res.status(500).json({ error: "Gemini API key is not configured." });
      }
      
      // Enforce rate limiting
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

      const prefInstruction = modelPref === 'vision' 
        ? "Focus heavily on the visual actions and physical context." 
        : "Focus heavily on precise transcription and spoken meaning.";

      const prompt = `You are a precise video analyzer and creative writer. ${prefInstruction}
The following is a transcript or visual description of a video:
"""
${summary}
"""

First, summarize it into a concise, 2-3 sentence factual base caption of what happens.
Then, rewrite that base caption into 4 different styles:
1. formal: an official, academic, and highly professional corporate tone.
2. sarcastic: heavy irony, dry wit, and a sarcastic undertone. Act like you are completely unimpressed.
3. humorous_tech: jokes that only programmers, developers, or IT professionals would understand (e.g., merge conflicts, bugs, stack overflows).
4. humorous_non_tech: broad, situational comedy, observational humor, or relatable everyday jokes that anyone can understand.
Return the result as a JSON object with the base_caption and the 4 styles.`;


      const response = await ai.models.generateContent({
        model: "gemini-3.1-flash-lite",
        contents: prompt,
        config: {
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              base_caption: {
                type: Type.STRING,
                description: "The concise, 2-3 sentence factual summary.",
              },
              formal: {
                type: Type.STRING,
              },
              sarcastic: {
                type: Type.STRING,
              },
              humorous_tech: {
                type: Type.STRING,
              },
              humorous_non_tech: {
                type: Type.STRING,
              },
            },
            required: ["base_caption", "formal", "sarcastic", "humorous_tech", "humorous_non_tech"],
          },
        },
      });

      const jsonStr = response.text?.trim() || "{}";
      const result = JSON.parse(jsonStr);

      res.json(result);
    } catch (error: any) {
      console.error("Error generating captions:", error);
      res.status(500).json({ error: error.message || "Failed to generate captions." });
    }
  });

  // API Route to regenerate a single styled caption
  app.post("/api/regenerate-caption", async (req, res) => {
    try {
      const { base_caption, style } = req.body;
      if (!base_caption || !style) {
        return res.status(400).json({ error: "Missing base_caption or style." });
      }
      if (!process.env.GEMINI_API_KEY) {
        return res.status(500).json({ error: "Gemini API key is not configured." });
      }
      
      const now = Date.now();
      const resetInterval = 24 * 60 * 60 * 1000;
      if (now > globalLimit.resetTime) {
        globalLimit.count = 0;
        globalLimit.resetTime = now + resetInterval;
        ipLimits.clear();
        userLimits.clear();
      }
      
      if (globalLimit.count >= 500) {
        return res.status(429).json({ error: "Global rate limit reached." });
      }
      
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
        if (userLimit.count >= 50) {
          return res.status(429).json({ error: "Limit reached." });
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
          return res.status(429).json({ error: "Limit reached." });
        }
        ipLimit.count++;
      }
      globalLimit.count++;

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

      const response = await ai.models.generateContent({
        model: "gemini-3.1-flash-lite",
        contents: prompt,
      });

      const resultText = response.text?.trim() || "";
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
