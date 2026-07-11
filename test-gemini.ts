import { analyzeVideoContent } from "./services/videoAnalysisService.js";
import dotenv from "dotenv";
import fs from "fs";

dotenv.config();

async function runTest() {
  try {
    console.log("Testing Gemini API connection...");
    
    // We will just try to instantiate the client to see if it fails auth
    const { GoogleGenerativeAI } = await import("@google/generative-ai");
    const { GoogleAIFileManager } = await import("@google/generative-ai/server");
    
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      console.error("No Gemini API key found in .env");
      return;
    }
    
    const fileManager = new GoogleAIFileManager(apiKey);
    
    // Just list files to test auth
    const files = await fileManager.listFiles();
    console.log("Successfully connected! Found files:", files.files ? files.files.length : 0);
    
  } catch (err: any) {
    console.error("API Error details:");
    console.error(err);
  }
}

runTest();
