import OpenAI from 'openai';
import dotenv from 'dotenv';
import fs from 'fs';

dotenv.config();

async function run() {
  const openai = new OpenAI({
    apiKey: process.env.FIREWORKS_API_KEY,
    baseURL: 'https://audio-prod.fireworks.ai/v1',
  });

  try {
    fs.writeFileSync('dummy.mp3', 'dummy audio content');
    const response = await openai.audio.transcriptions.create({
      file: fs.createReadStream('dummy.mp3'),
      model: 'whisper-v3',
    });
    console.log(response);
  } catch (e: any) {
    console.error("Error:", e.message);
  } finally {
    if (fs.existsSync('dummy.mp3')) fs.unlinkSync('dummy.mp3');
  }
}

run();
