import { PipelineStage, CaptionResults } from '../types';

export async function generateCaptionsFromBackend(
  videoFile: File,
  onStageUpdate: (stage: PipelineStage) => void,
  authToken?: string
): Promise<CaptionResults> {
  onStageUpdate('upload');
  await new Promise((r) => setTimeout(r, 1500));

  onStageUpdate('transcribe');
  const transcribeDelay = new Promise((r) => setTimeout(r, 2000));

  const formData = new FormData();
  formData.append('file', videoFile);
  const modelPref = typeof window !== 'undefined' ? localStorage.getItem('modelPreference') || 'vision' : 'vision';
  formData.append('modelPref', modelPref);

  onStageUpdate('base');
  await transcribeDelay;
  onStageUpdate('styles');

  const response = await fetch('/api/upload-video', {
    method: 'POST',
    headers: authToken ? { Authorization: `Bearer ${authToken}` } : undefined,
    body: formData,
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(errorData.error || 'Failed to generate captions from backend');
  }

  const data = await response.json();
  if (!data.captions) {
    throw new Error('Backend did not return captions');
  }
  return {
    base_caption: data.captions.base_caption,
    formal: data.captions.formal,
    sarcastic: data.captions.sarcastic,
    humorous_tech: data.captions.humorous_tech,
    humorous_non_tech: data.captions.humorous_non_tech,
  };
}

export async function regenerateSingleCaption(
  baseCaption: string,
  style: string,
  authToken?: string
): Promise<string> {
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (authToken) {
    headers['Authorization'] = `Bearer ${authToken}`;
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
