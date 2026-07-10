import React from 'react';
import { Check, Video, FileText, Type, Sparkles } from 'lucide-react';
import { PipelineStage, UIState } from '../../types';
import { cn } from '../../lib/utils';

interface PipelineStatusProps {
  currentStage: PipelineStage | null;
  uiState: UIState;
}

const STAGES: { id: PipelineStage; label: string; icon: React.ElementType }[] = [
  { id: 'upload', label: 'Video Input', icon: Video },
  { id: 'transcribe', label: 'Transcription', icon: FileText },
  { id: 'base', label: 'Base Caption', icon: Type },
  { id: 'styles', label: 'Style Multiplier', icon: Sparkles },
];

export function PipelineStatus({ currentStage, uiState }: PipelineStatusProps) {
  let activeIndex = currentStage ? STAGES.findIndex(s => s.id === currentStage) : -1;
  if (uiState === 'COMPLETE') activeIndex = STAGES.length;

  return (
    <div className="w-full bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl p-10 shadow-sm transition-colors duration-300">
      <div className="flex items-center justify-between relative max-w-4xl mx-auto">
        {/* Line container */}
        <div className="absolute left-6 right-6 top-6 h-[2px] bg-zinc-200 dark:bg-zinc-800 -z-0">
          {/* Progress line */}
          <div 
            className="absolute left-0 top-0 bottom-0 bg-black dark:bg-white transition-all duration-700 ease-in-out"
            style={{ width: `${Math.min(100, Math.max(0, (activeIndex / (STAGES.length - 1)) * 100))}%` }}
          ></div>
        </div>

        {STAGES.map((stage, idx) => {
          const isCompleted = activeIndex > idx;
          const isActive = activeIndex === idx;
          const Icon = stage.icon;

          return (
            <div key={stage.id} className="relative z-10 flex flex-col items-center">
              <div className={cn(
                "w-12 h-12 rounded-full flex items-center justify-center transition-all duration-500 border-4 relative",
                isCompleted ? "border-white dark:border-zinc-900 bg-black dark:bg-white text-white dark:text-black" :
                isActive ? "border-zinc-200 dark:border-zinc-700 bg-black dark:bg-white text-white dark:text-black ring-4 ring-black/5 dark:ring-white/10" :
                "border-white dark:border-zinc-900 bg-zinc-100 dark:bg-zinc-800 text-zinc-400 dark:text-zinc-500"
              )}>
                {isCompleted ? <Check className="w-5 h-5" /> :
                 <Icon className={cn("w-5 h-5", isActive && "animate-pulse")} />}
                 
                <span className={cn(
                  "absolute top-14 left-1/2 -translate-x-1/2 text-[11px] font-bold uppercase tracking-widest transition-colors duration-300 whitespace-nowrap",
                  isCompleted || isActive ? "text-zinc-900 dark:text-white" : "text-zinc-400 dark:text-zinc-500"
                )}>
                  {stage.label}
                </span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
