import fs from 'fs';
import path from 'path';
import ffmpeg from 'fluent-ffmpeg';
import OpenAI from 'openai'; // Reusing your existing package!

// Initialize the OpenAI client but point it to Fireworks AI's infrastructure
const fireworks = new OpenAI({
  apiKey: process.env.FIREWORKS_API_KEY || 'MOCK_KEY_UNTIL_EMAIL_ARRIVES',
  baseURL: 'https://api.fireworks.ai/inference/v1', // Redirects requests to Fireworks
});

/**
 * Extracts raw audio stream from a video file and saves it as an MP3.
 */
const extractAudio = (videoPath: string, outputPath: string): Promise<string> => {
  return new Promise((resolve, reject) => {
    ffmpeg(videoPath)
      .output(outputPath)
      .noVideo()
      .audioCodec('libmp3lame')
      .on('end', () => resolve(outputPath))
      .on('error', (err) => reject(err))
      .run();
  });
};

/**
 * Main Service Module orchestration for transcription
 * Input: Temp Video Path -> Output: Transcript String
 */
export const transcribeVideo = async (videoPath: string): Promise<string> => {
  const tempAudioPath = path.join(path.dirname(videoPath), `audio-${Date.now()}.mp3`);

  try {
    if (!fs.existsSync(videoPath)) {
      throw new Error('Video file path does not exist.');
    }

    console.log('Extracting audio track from video...');
    await extractAudio(videoPath, tempAudioPath);

    // Check if running with mock configuration
    if (!process.env.FIREWORKS_API_KEY || process.env.FIREWORKS_API_KEY === 'MOCK_KEY_UNTIL_EMAIL_ARRIVES') {
      console.log('⚠️ Running in Mock Mode: Returning fallback transcript template.');
      return "This is a placeholder transcript. Once your official Fireworks AI validation email arrives, this module will process your raw video file audio tracking natively.";
    }

    console.log('Sending audio track to Fireworks Whisper API...');
    const transcription = await fireworks.audio.transcriptions.create({
      file: fs.createReadStream(tempAudioPath),
      model: 'whisper-v3', // Standard open-source speech-to-text model on Fireworks
    });

    return transcription.text;

  } catch (error: any) {
    console.error('Transcription Service Error:', error);
    throw new Error(`Media processing phase failed: ${error.message}`);
  } finally {
    if (fs.existsSync(tempAudioPath)) {
      fs.unlinkSync(tempAudioPath);
      console.log('Temporary audio tracking cache cleaned up safely.');
    }
  }
};