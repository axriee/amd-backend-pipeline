import OpenAI from "openai";

export interface CaptionResults {
  base_caption?: string;
  formal: string;
  sarcastic: string;
  humorous_tech: string;
  humorous_non_tech: string;
}

export async function generateStyles(transcript: string, modelPref: string = 'transcription'): Promise<CaptionResults> {
  if (!process.env.FIREWORKS_API_KEY) {
    throw new Error("Fireworks API key is not configured.");
  }

  const openai = new OpenAI({
    apiKey: process.env.FIREWORKS_API_KEY,
    baseURL: "https://api.fireworks.ai/inference/v1",
  });

  let prefInstruction = "Focus heavily on precise transcription and spoken meaning.";
  if (modelPref === 'vision') {
    prefInstruction = "Focus heavily on the visual actions and physical context.";
  } else if (modelPref === 'hybrid') {
    prefInstruction = "Balance both audio transcription and visual context equally.";
  }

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
    model: "accounts/fireworks/models/gpt-oss-120b",
    messages: [{ role: "user", content: prompt }],
    response_format: { type: "json_object" },
  });

  const jsonStr = response.choices[0]?.message?.content?.trim() || "{}";
  const result = JSON.parse(jsonStr);

  return result as CaptionResults;
}

export async function generateStyledCaptions(transcript: string, modelPref: string = 'transcription'): Promise<CaptionResults> {
  return generateStyles(transcript, modelPref);
}
