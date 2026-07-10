import OpenAI from "openai";
import * as fs from 'fs';
import * as path from 'path';
import { execSync } from 'child_process';

const openai = new OpenAI({
  apiKey: process.env.FIREWORKS_API_KEY || "dummy",
  baseURL: process.env.FIREWORKS_BASE_URL || "https://api.fireworks.ai/inference/v1",
});

let FIREWORKS_MODEL = "accounts/fireworks/models/llama-v3p2-11b-vision-instruct";
if (process.env.ALLOWED_MODELS) {
  const allowed = process.env.ALLOWED_MODELS.split(",").map(m => m.trim());
  if (allowed.length > 0) FIREWORKS_MODEL = allowed[0];
} else if (process.env.FIREWORKS_MODEL) {
  FIREWORKS_MODEL = process.env.FIREWORKS_MODEL;
}

async function processTask(task: any) {
  const { task_id, video_url, styles } = task;
  console.log(`Processing task ${task_id}...`);

  const videoPath = `/tmp/${task_id}.mp4`;
  const framesDir = `/tmp/${task_id}_frames`;
  
  // Rule: Output must include a caption for every requested style, missing scores zero.
  const fallback: Record<string, string> = {};
  for (const s of styles) fallback[s] = 'Failed to generate caption for this style.';

  try {
    console.log(`[${task_id}] Downloading video...`);
    execSync(`curl -sL "${video_url}" -o ${videoPath}`);

    console.log(`[${task_id}] Extracting frames...`);
    if (!fs.existsSync(framesDir)) fs.mkdirSync(framesDir);
    
    // Extract 1 frame every 10 seconds to keep payload reasonable for 2 min video
    // (A 120s video will yield ~12 frames)
    execSync(`ffmpeg -i ${videoPath} -vf "fps=1/10" ${framesDir}/frame_%03d.jpg -y`, { stdio: 'ignore' });
    
    const frameFiles = fs.readdirSync(framesDir).sort();
    console.log(`[${task_id}] Extracted ${frameFiles.length} frames.`);

    if (frameFiles.length === 0) {
      throw new Error("No frames extracted.");
    }

    const content: any[] = [
      {
        type: "text",
        text: `You are an expert video captioner. I am providing you with frames extracted every 10 seconds from a video.
Please generate a caption for this video in each of the following styles: ${styles.join(', ')}.
Return the output strictly as a valid JSON object where keys are the exact requested styles, and values are the generated captions for that style. Do not include markdown formatting like \`\`\`json. Example:
{
  "${styles[0]}": "Caption in style 1"
}`
      }
    ];

    for (const file of frameFiles) {
      const filePath = path.join(framesDir, file);
      const base64 = fs.readFileSync(filePath, { encoding: 'base64' });
      content.push({
        type: "image_url",
        image_url: { url: `data:image/jpeg;base64,${base64}` }
      });
    }

    console.log(`[${task_id}] Calling Fireworks API with model ${FIREWORKS_MODEL}...`);
    const response = await openai.chat.completions.create({
      model: FIREWORKS_MODEL,
      messages: [{ role: "user", content }],
      response_format: { type: "json_object" }
    });

    let jsonStr = response.choices[0]?.message?.content || "{}";
    jsonStr = jsonStr.replace(/```json/g, '').replace(/```/g, '').trim();
    
    let parsed: Record<string, string> = {};
    try {
      parsed = JSON.parse(jsonStr);
    } catch (e) {
      console.error(`[${task_id}] Failed to parse JSON, falling back. Raw response:`, jsonStr);
    }

    const finalCaptions = { ...fallback };
    for (const s of styles) {
      if (parsed[s] && typeof parsed[s] === 'string') {
        finalCaptions[s] = parsed[s];
      }
    }

    console.log(`[${task_id}] Completed successfully.`);
    return { task_id, captions: finalCaptions };

  } catch (err) {
    console.error(`[${task_id}] Error processing task:`, err);
    return { task_id, captions: fallback };
  } finally {
    if (fs.existsSync(videoPath)) fs.unlinkSync(videoPath);
    if (fs.existsSync(framesDir)) {
      for (const file of fs.readdirSync(framesDir)) {
        fs.unlinkSync(path.join(framesDir, file));
      }
      fs.rmdirSync(framesDir);
    }
  }
}

async function main() {
  const inputPath = '/input/tasks.json';
  const outputPath = '/output/results.json';

  const actualInputPath = fs.existsSync(inputPath) ? inputPath : path.join(__dirname, '..', 'tasks.json');
  const actualOutputPath = fs.existsSync('/output') ? outputPath : path.join(__dirname, '..', 'results.json');

  let tasksStr = '';
  try {
    tasksStr = fs.readFileSync(actualInputPath, 'utf8');
  } catch (e) {
    console.error('Failed to read input tasks:', e);
    process.exit(1);
  }

  const tasks = JSON.parse(tasksStr);
  
  // Fireworks API might rate limit if we do all 12 tasks concurrently.
  // We'll process them in smaller batches (e.g. 2 at a time).
  const results = [];
  const CONCURRENCY = 2;
  
  for (let i = 0; i < tasks.length; i += CONCURRENCY) {
    const batch = tasks.slice(i, i + CONCURRENCY);
    const batchResults = await Promise.all(batch.map(processTask));
    results.push(...batchResults);
  }

  const outDir = path.dirname(actualOutputPath);
  if (!fs.existsSync(outDir)) {
    fs.mkdirSync(outDir, { recursive: true });
  }

  fs.writeFileSync(actualOutputPath, JSON.stringify(results, null, 2));
  console.log(`Wrote ${results.length} results to ${actualOutputPath}`);
  
  process.exit(0);
}

main().catch(err => {
  console.error(err);
  process.exit(1);
});
