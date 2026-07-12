import OpenAI from "openai";
import ffmpegPath from "ffmpeg-static";
import { exec } from "child_process";
import util from "util";
import path from "path";
import fs from "fs";

const execAsync = util.promisify(exec);

export async function analyzeVideoContent(videoPath: string): Promise<string> {
  const apiKey = process.env.FIREWORKS_API_KEY;
  if (!apiKey) {
    throw new Error("FIREWORKS_API_KEY is not configured in .env");
  }

  const openai = new OpenAI({
    apiKey: apiKey,
    baseURL: "https://api.fireworks.ai/inference/v1",
  });

  console.log(`Extracting frames from video using FFmpeg: ${videoPath}`);
  
  // Create a temporary directory for frames
  const framesDir = path.join(path.dirname(videoPath), 'frames-' + Date.now());
  if (!fs.existsSync(framesDir)) {
    fs.mkdirSync(framesDir);
  }

  try {
    if (!ffmpegPath) {
      throw new Error("ffmpeg-static binary path not found.");
    }

    // Extract 1 frame per second, scaled down to 768px max to save tokens and speed up upload
    const ffmpegCmd = `"${ffmpegPath}" -i "${videoPath}" -vf "fps=1,scale='min(768,iw)':'min(768,ih)'" "${path.join(framesDir, 'frame-%03d.jpg')}"`;
    await execAsync(ffmpegCmd);

    // Read the generated frames
    const files = fs.readdirSync(framesDir).sort();
    
    // Select evenly spaced frames to avoid exceeding payload limits (max 12 frames)
    const maxFrames = 12;
    const step = Math.max(1, Math.floor(files.length / maxFrames));
    const selectedFiles = files.filter((_, i) => i % step === 0).slice(0, maxFrames);
    
    if (selectedFiles.length === 0) {
      throw new Error("No frames could be extracted from the video.");
    }

    const messagesContent: any[] = [
      {
        type: "text",
        text: "Please carefully analyze these chronological frames from a video. Provide a highly detailed factual paragraph describing the events, actions, environment, and overall context. Do not add formatting, just the raw text description."
      }
    ];

    for (const file of selectedFiles) {
      const framePath = path.join(framesDir, file);
      const base64Image = fs.readFileSync(framePath).toString('base64');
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
          content: messagesContent,
        }
      ],
      max_tokens: 1000,
    });

    const description = response.choices[0]?.message?.content?.trim() || "";
    if (!description) {
      throw new Error("Fireworks AI returned an empty response for the frames.");
    }

    console.log("Fireworks vision analysis complete.");
    return description;

  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Unknown error';
    throw new Error(`Failed to process video with Fireworks Vision: ${message}`, { cause: err });
  } finally {
    // Cleanup the extracted frames directory to save disk space
    if (fs.existsSync(framesDir)) {
      fs.rmSync(framesDir, { recursive: true, force: true });
    }
  }
}
