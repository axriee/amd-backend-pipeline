import { GoogleGenAI } from '@google/genai';
import * as fs from 'fs';
import * as path from 'path';
import * as os from 'os';
import { Readable } from 'stream';
import { finished } from 'stream/promises';
import dotenv from 'dotenv';
import { fileURLToPath } from 'url';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const apiKey = process.env.GEMINI_API_KEY;
if (!apiKey) {
  console.warn("Warning: GEMINI_API_KEY environment variable is not defined.");
}

const ai = new GoogleGenAI({ apiKey });
const GEMINI_MODEL = process.env.GEMINI_MODEL || 'gemini-flash-latest';

async function processTask(task: any) {
  const { task_id, video_url, styles } = task;
  console.log(`Processing task ${task_id}...`);

  const tempDir = os.tmpdir();
  const videoPath = path.join(tempDir, `temp_${task_id}_${Date.now()}.mp4`);
  
  const fallback: Record<string, string> = {};
  for (const s of styles) {
    fallback[s] = `Failed to generate caption in "${s}" style.`;
  }

  let uploadedFile: any = null;

  try {
    if (video_url.startsWith('http://') || video_url.startsWith('https://')) {
      console.log(`[${task_id}] Downloading video...`);
      const downloadResponse = await fetch(video_url);
      if (!downloadResponse.ok) {
        throw new Error(`Failed to fetch video: ${downloadResponse.statusText}`);
      }
      if (!downloadResponse.body) {
        throw new Error("Response body is null");
      }
      const fileStream = fs.createWriteStream(videoPath);
      const readable = Readable.fromWeb(downloadResponse.body as any);
      await finished(readable.pipe(fileStream));
      console.log(`[${task_id}] Download completed. Size: ${fs.statSync(videoPath).size} bytes`);
    } else {
      console.log(`[${task_id}] Using local video file: ${video_url}`);
      if (!fs.existsSync(video_url)) {
        throw new Error(`Local file not found: ${video_url}`);
      }
      fs.copyFileSync(video_url, videoPath);
      console.log(`[${task_id}] Copied local video file. Size: ${fs.statSync(videoPath).size} bytes`);
    }

    console.log(`[${task_id}] Uploading to Gemini File API...`);
    uploadedFile = await ai.files.upload({
      file: videoPath,
      config: {
        mimeType: 'video/mp4',
      }
    });
    console.log(`[${task_id}] Uploaded successfully. Name: ${uploadedFile.name}, URI: ${uploadedFile.uri}`);

    let checked = uploadedFile;
    while (checked.state === 'PROCESSING') {
      console.log(`[${task_id}] Video is processing, waiting 5 seconds...`);
      await new Promise(resolve => setTimeout(resolve, 5000));
      checked = await ai.files.get({ name: uploadedFile.name });
    }

    if (checked.state !== 'ACTIVE') {
      throw new Error(`Gemini File API processing failed: ${checked.state}`);
    }
    console.log(`[${task_id}] Video is ACTIVE and ready for generation.`);

    const properties: Record<string, any> = {};
    const required: string[] = [];
    const styleDescriptions: Record<string, string> = {
      formal: "Professional, objective, factual tone. Focus on describing what is happening in the video accurately and neutrally without any conversational filler, first-person commentary, or emotional bias.",
      sarcastic: "Dry, ironic, and lightly mocking tone. Point out obvious things with sarcasm, use irony, and be slightly cynical or dryly witty about the scene, subjects, or actions.",
      humorous_tech: "Funny, incorporating clever technology, computing, or programming references/metaphors. Relate the actions or elements in the video to concepts like bugs, algorithms, servers, compiler errors, code reviews, stack overflows, git merges, or other geeky programming jokes.",
      humorous_non_tech: "Funny, using relatable everyday humor, dad jokes, or observational comedy, but with absolutely NO technical jargon, programming, or computer references."
    };

    for (const style of styles) {
      properties[style] = {
        type: 'STRING',
        description: `A caption of the video in the "${style}" style.`
      };
      required.push(style);
    }

    const responseSchema = {
      type: 'OBJECT',
      properties: {
        captions: {
          type: 'OBJECT',
          properties,
          required
        }
      },
      required: ['captions']
    };

    const styleInstructions = styles
      .map((s: string) => `- **${s}**: ${styleDescriptions[s] || "Provide a caption in this style."}`)
      .join('\n');

    const prompt = `You are an expert video analyst and caption writer.
Analyze the provided video clip and generate a distinct caption for each of the requested styles:
${styleInstructions}

For each requested style, write a high-quality caption (1 to 3 sentences) that accurately reflects the visual content, subjects, settings, actions, and sequence of events in the video, while matching the specified style description perfectly. Do not make up facts that are not visible or implied in the video.`;

    console.log(`[${task_id}] Generating captions using model ${GEMINI_MODEL}...`);
    const generationResult = await ai.models.generateContent({
      model: GEMINI_MODEL,
      contents: [
        {
          role: 'user',
          parts: [
            { text: prompt },
            {
              fileData: {
                fileUri: checked.uri,
                mimeType: checked.mimeType,
              },
            },
          ],
        },
      ],
      config: {
        responseMimeType: 'application/json',
        responseSchema: responseSchema as any,
      },
    });

    const responseText = generationResult.text;
    if (!responseText) {
      throw new Error("Received empty response from Gemini model");
    }

    console.log(`[${task_id}] Generation completed raw response:`, responseText);
    const parsed = JSON.parse(responseText);
    const resultCaptions = parsed.captions || {};

    const finalCaptions = { ...fallback };
    for (const s of styles) {
      if (resultCaptions[s] && typeof resultCaptions[s] === 'string') {
        finalCaptions[s] = resultCaptions[s];
      }
    }

    return { task_id, captions: finalCaptions };

  } catch (err) {
    console.error(`[${task_id}] Error during processing:`, err);
    return { task_id, captions: fallback };
  } finally {
    if (fs.existsSync(videoPath)) {
      try {
        fs.unlinkSync(videoPath);
        console.log(`[${task_id}] Cleaned up local video file.`);
      } catch (e) {
        console.error(`[${task_id}] Error cleaning up local video:`, e);
      }
    }

    if (uploadedFile) {
      try {
        console.log(`[${task_id}] Cleaning up Gemini File API file: ${uploadedFile.name}`);
        await ai.files.delete({ name: uploadedFile.name });
        console.log(`[${task_id}] Cleaned up Gemini File API successfully.`);
      } catch (e) {
        console.error(`[${task_id}] Error cleaning up Gemini File:`, e);
      }
    }
  }
}

async function main() {
  const inputPath = '/input/tasks.json';
  const outputPath = '/output/results.json';

  const actualInputPath = fs.existsSync(inputPath) 
    ? inputPath 
    : (fs.existsSync(path.join(__dirname, 'tasks.json')) 
        ? path.join(__dirname, 'tasks.json') 
        : (fs.existsSync(path.join(__dirname, '..', 'tasks.json'))
            ? path.join(__dirname, '..', 'tasks.json')
            : path.join(__dirname, 'agent', 'tasks.json')));

  const actualOutputPath = fs.existsSync('/output') 
    ? outputPath 
    : path.join(path.dirname(actualInputPath), 'results.json');

  let tasksStr = '';
  try {
    tasksStr = fs.readFileSync(actualInputPath, 'utf8');
  } catch (e) {
    console.error('Failed to read input tasks:', e);
    process.exit(1);
  }

  const tasks = JSON.parse(tasksStr);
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
