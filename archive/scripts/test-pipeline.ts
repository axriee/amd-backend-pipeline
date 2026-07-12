import { generateStyledCaptions } from "./services/styleGeneration.js";
import dotenv from "dotenv";

dotenv.config();

async function runTest() {
  try {
    console.log("Testing Fireworks API with gpt-oss-120b...");
    const dummyTranscript = "A cat jumped over a lazy dog while wearing a little hat.";
    const captions = await generateStyledCaptions(dummyTranscript, "transcription");
    console.log("Fireworks Success:", captions);
    
  } catch (err: any) {
    console.error("Fireworks Pipeline Error details:");
    console.error(err);
  }
}

runTest();
