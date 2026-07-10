import { PipelineStage, CaptionResults } from '../types';

export async function generateCaptionsFromBackend(
  videoFile: File,
  onStageUpdate: (stage: PipelineStage) => void,
  userId?: string
): Promise<CaptionResults> {
  // Simulate multipart upload latency
  onStageUpdate('upload');
  await new Promise((r) => setTimeout(r, 1500));

  // Simulate transcription step
  onStageUpdate('transcribe');
  await new Promise((r) => setTimeout(r, 2000));
  
  // Simulated transcript matching the SDE3 prompt's scenario
  const mockTranscript = "The uploaded multimedia asset shows a developer sitting at their desk, typing quickly. They compile their code, and it runs successfully on the first try. They cheer and raise their hands in victory.";

  // Call real backend for generation
  onStageUpdate('base');
  await new Promise((r) => setTimeout(r, 800));
  onStageUpdate('styles');

  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (userId) {
    headers['Authorization'] = `Bearer ${userId}`;
  }

  const modelPref = typeof window !== 'undefined' ? localStorage.getItem('modelPreference') || 'audio' : 'audio';

  const response = await fetch('/api/generate-captions', {
    method: 'POST',
    headers,
    body: JSON.stringify({ summary: mockTranscript, modelPref }),
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(errorData.error || 'Failed to generate captions from backend');
  }

  const data = await response.json();
  return {
    base_caption: data.base_caption,
    formal: data.formal,
    sarcastic: data.sarcastic,
    humorous_tech: data.humorous_tech,
    humorous_non_tech: data.humorous_non_tech,
  };
}

export async function regenerateSingleCaption(
  baseCaption: string,
  style: string,
  userId?: string
): Promise<string> {
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (userId) {
    headers['Authorization'] = `Bearer ${userId}`;
  }

  const response = await fetch('/api/regenerate-caption', {
    method: 'POST',
    headers,
    body: JSON.stringify({ base_caption: baseCaption, style }),
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(errorData.error || 'Failed to regenerate caption');
  }

  const data = await response.json();
  return data.caption;
}
