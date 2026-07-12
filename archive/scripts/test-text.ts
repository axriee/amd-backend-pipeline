import OpenAI from 'openai';
import dotenv from 'dotenv';

dotenv.config();

async function run() {
  const openai = new OpenAI({
    apiKey: process.env.FIREWORKS_API_KEY,
    baseURL: 'https://api.fireworks.ai/inference/v1',
  });

  try {
    const response = await openai.chat.completions.create({
      model: 'accounts/fireworks/models/gpt-oss-120b',
      messages: [{ role: 'user', content: 'test' }],
    });
    console.log(response.choices[0]?.message?.content);
  } catch (e: any) {
    console.error("Text Error:", e.message);
  }
}

run();
