import fs from 'fs';
import OpenAI from 'openai';

function createTranscriptionClient() {
  const apiKey = process.env.TRANSCRIPTION_API_KEY || process.env.OPENAI_API_KEY;

  if (!apiKey) {
    throw new Error('Transcription API key is not configured. Set TRANSCRIPTION_API_KEY or OPENAI_API_KEY for audio transcription.');
  }

  return new OpenAI({
    apiKey,
  });
}

export async function transcribeVideo(videoPath: string): Promise<string> {
  const client = createTranscriptionClient();
  const model = process.env.TRANSCRIPTION_MODEL || 'whisper-1';

  const response = await client.audio.transcriptions.create({
    file: fs.createReadStream(videoPath),
    model,
  });

  return response.text?.trim() || '';
}