var __create = Object.create;
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __getProtoOf = Object.getPrototypeOf;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __esm = (fn, res) => function __init() {
  return fn && (res = (0, fn[__getOwnPropNames(fn)[0]])(fn = 0)), res;
};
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

// services/styleGeneration.ts
var styleGeneration_exports = {};
__export(styleGeneration_exports, {
  generateStyles: () => generateStyles
});
async function generateStyles(transcript, modelPref = "transcription") {
  if (!process.env.FIREWORKS_API_KEY) {
    throw new Error("Fireworks API key is not configured.");
  }
  const openai = new import_openai.default({
    apiKey: process.env.FIREWORKS_API_KEY,
    baseURL: "https://api.fireworks.ai/inference/v1"
  });
  const prefInstruction = modelPref === "vision" ? "Focus heavily on the visual actions and physical context." : "Focus heavily on precise transcription and spoken meaning.";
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
    model: "accounts/fireworks/models/llama-v3p1-70b-instruct",
    messages: [{ role: "user", content: prompt }],
    response_format: { type: "json_object" }
  });
  const jsonStr = response.choices[0]?.message?.content?.trim() || "{}";
  const result = JSON.parse(jsonStr);
  return result;
}
var import_openai;
var init_styleGeneration = __esm({
  "services/styleGeneration.ts"() {
    import_openai = __toESM(require("openai"), 1);
  }
});

// server.ts
var import_express = __toESM(require("express"), 1);
var import_path = __toESM(require("path"), 1);
var import_vite = require("vite");
var import_openai2 = __toESM(require("openai"), 1);
var import_dotenv = __toESM(require("dotenv"), 1);
import_dotenv.default.config();
async function startServer() {
  const app = (0, import_express.default)();
  const PORT = 3e3;
  app.use(import_express.default.json());
  const globalLimit = { count: 0, resetTime: Date.now() + 24 * 60 * 60 * 1e3 };
  const ipLimits = /* @__PURE__ */ new Map();
  const userLimits = /* @__PURE__ */ new Map();
  const openai = new import_openai2.default({
    apiKey: process.env.FIREWORKS_API_KEY || "",
    baseURL: "https://api.fireworks.ai/inference/v1"
  });
  app.get("/api/credits", (req, res) => {
    const now = Date.now();
    const resetInterval = 24 * 60 * 60 * 1e3;
    const authHeader = req.headers.authorization;
    let userId = null;
    if (authHeader && authHeader.startsWith("Bearer ")) {
      userId = authHeader.split(" ")[1];
    }
    if (userId && userId !== "undefined" && userId !== "null") {
      let userLimit = userLimits.get(userId);
      if (!userLimit || now > userLimit.resetTime) {
        userLimit = { count: 0, resetTime: now + resetInterval };
        userLimits.set(userId, userLimit);
      }
      res.json({ max: 50, used: userLimit.count, resetTime: userLimit.resetTime });
    } else {
      const ip = req.ip || req.socket.remoteAddress || "unknown";
      let ipLimit = ipLimits.get(ip);
      if (!ipLimit || now > ipLimit.resetTime) {
        ipLimit = { count: 0, resetTime: now + resetInterval };
        ipLimits.set(ip, ipLimit);
      }
      res.json({ max: 50, used: ipLimit.count, resetTime: ipLimit.resetTime });
    }
  });
  app.post("/api/generate-captions", async (req, res) => {
    try {
      const { summary, modelPref } = req.body;
      if (!summary) {
        return res.status(400).json({ error: "Missing summary text." });
      }
      if (!process.env.FIREWORKS_API_KEY) {
        return res.status(500).json({ error: "Fireworks API key is not configured." });
      }
      const now = Date.now();
      const resetInterval = 24 * 60 * 60 * 1e3;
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
      let userId = null;
      if (authHeader && authHeader.startsWith("Bearer ")) {
        userId = authHeader.split(" ")[1];
      }
      if (userId && userId !== "undefined" && userId !== "null") {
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
        const ip = req.ip || req.socket.remoteAddress || "unknown";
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
      const { generateStyles: generateStyles2 } = await Promise.resolve().then(() => (init_styleGeneration(), styleGeneration_exports));
      const result = await generateStyles2(summary, modelPref);
      res.json(result);
    } catch (error) {
      console.error("Error generating captions:", error);
      res.status(500).json({ error: error.message || "Failed to generate captions." });
    }
  });
  app.post("/api/regenerate-caption", async (req, res) => {
    try {
      const { base_caption, style } = req.body;
      if (!base_caption || !style) {
        return res.status(400).json({ error: "Missing base_caption or style." });
      }
      if (!process.env.FIREWORKS_API_KEY) {
        return res.status(500).json({ error: "Fireworks API key is not configured." });
      }
      const now = Date.now();
      const resetInterval = 24 * 60 * 60 * 1e3;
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
      let userId = null;
      if (authHeader && authHeader.startsWith("Bearer ")) {
        userId = authHeader.split(" ")[1];
      }
      if (userId && userId !== "undefined" && userId !== "null") {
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
        const ip = req.ip || req.socket.remoteAddress || "unknown";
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
      switch (style) {
        case "formal":
          styleInstruction = "an official, academic, and highly professional corporate tone.";
          break;
        case "sarcastic":
          styleInstruction = "heavy irony, dry wit, and a sarcastic undertone. Act like you are completely unimpressed.";
          break;
        case "humorous_tech":
          styleInstruction = "jokes that only programmers, developers, or IT professionals would understand.";
          break;
        case "humorous_non_tech":
          styleInstruction = "broad, situational comedy, observational humor, or relatable everyday jokes.";
          break;
        default:
          styleInstruction = "a creative and engaging tone.";
          break;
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
        messages: [{ role: "user", content: prompt }]
      });
      const resultText = response.choices[0]?.message?.content?.trim() || "";
      res.json({ caption: resultText });
    } catch (error) {
      console.error("Error regenerating caption:", error);
      res.status(500).json({ error: error.message || "Failed to regenerate caption." });
    }
  });
  if (process.env.NODE_ENV !== "production") {
    const vite = await (0, import_vite.createServer)({
      server: { middlewareMode: true },
      appType: "spa"
    });
    app.use(vite.middlewares);
  } else {
    const distPath = import_path.default.join(process.cwd(), "dist");
    app.use(import_express.default.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(import_path.default.join(distPath, "index.html"));
    });
  }
  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}
startServer();
//# sourceMappingURL=server.cjs.map
