export interface CaptionResults {
  base_caption?: string;
  formal: string;
  sarcastic: string;
  humorous_tech: string;
  humorous_non_tech: string;
  [key: string]: string | undefined;
}

export type UIState = 'IDLE' | 'STAGED' | 'PROCESSING' | 'COMPLETE' | 'ERROR';
export type PipelineStage = 'upload' | 'transcribe' | 'base' | 'styles';
