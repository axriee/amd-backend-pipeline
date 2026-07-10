import React, { useState } from 'react';
import { Check, Copy, RefreshCw, Briefcase, Smile, Terminal, Coffee } from 'lucide-react';
import { cn } from '../../lib/utils';

interface CaptionCardProps {
  key?: React.Key;
  title: string;
  content: string;
  styleKey: string;
  onUpdate: (styleKey: string, newText: string) => void;
  onRegenerate?: (styleKey: string) => void;
  isActive?: boolean;
}

const getMetadata = (key: string) => {
  switch (key) {
    case 'formal': return { icon: Briefcase, label: 'READABILITY: HIGH' };
    case 'sarcastic': return { icon: Smile, label: 'SASS LEVEL: 100' };
    case 'humorous_tech': return { icon: Terminal, label: 'RELATABILITY: 9/10' };
    case 'humorous_non_tech': return { icon: Coffee, label: 'VIBE: WHOLESOME' };
    default: return { icon: Briefcase, label: 'STANDARD' };
  }
};

export function CaptionCard({ title, content, styleKey, onUpdate, onRegenerate, isActive }: CaptionCardProps) {
  const [copied, setCopied] = useState(false);
  const [isRegenerating, setIsRegenerating] = useState(false);
  const [isExpanded, setIsExpanded] = useState(false);

  const meta = getMetadata(styleKey);
  const Icon = meta.icon;

  const handleCopy = () => {
    navigator.clipboard.writeText(content);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleRegenerate = async () => {
    if (onRegenerate) {
      setIsRegenerating(true);
      await onRegenerate(styleKey);
      setIsRegenerating(false);
    }
  };

  return (
    <>
      {isExpanded && (
        <>
          <div className="h-full min-h-[300px] w-full rounded-2xl border border-dashed border-zinc-200 dark:border-zinc-800" />
          <div 
            className="fixed inset-0 z-40 bg-zinc-900/40 backdrop-blur-sm transition-opacity" 
            onClick={() => setIsExpanded(false)} 
          />
        </>
      )}
      <div 
        className={cn(
          "bg-white dark:bg-zinc-900 rounded-2xl overflow-hidden flex flex-col transition-all duration-300 shadow-[0_4px_20px_rgba(0,0,0,0.08)] dark:shadow-[0_4px_20px_rgba(255,255,255,0.08)]",
          isExpanded 
            ? "fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[90vw] max-w-2xl h-[70vh] z-50 border border-black dark:border-white ring-1 ring-black dark:ring-white shadow-2xl" 
            : "relative h-full border border-transparent ring-1 ring-transparent hover:border-black dark:hover:border-white hover:ring-black dark:hover:ring-white hover:scale-[1.03] hover:z-10 cursor-pointer"
        )}
        onClick={(e) => {
          if (!isExpanded) {
            const target = e.target as HTMLElement;
            if (target.tagName !== 'TEXTAREA' && target.tagName !== 'BUTTON' && !target.closest('button')) {
              setIsExpanded(true);
            }
          }
        }}
      >
      <div className="flex items-center justify-between px-6 py-5 border-b border-zinc-100 dark:border-zinc-800 transition-colors">
        <div className="flex items-center gap-3">
          <Icon className="w-5 h-5 transition-colors text-black dark:text-white" />
          <h3 className="text-xs font-bold text-zinc-900 dark:text-zinc-100 uppercase tracking-widest transition-colors">
            {title}
          </h3>
        </div>
        {onRegenerate && (
          <button 
            className="text-zinc-400 hover:text-zinc-900 dark:hover:text-white transition-colors" 
            title="Regenerate"
            onClick={handleRegenerate}
            disabled={isRegenerating}
          >
            <RefreshCw className={cn("w-4 h-4", isRegenerating && "animate-spin")} />
          </button>
        )}
      </div>
      
      <div className="px-6 flex-grow flex flex-col relative group pt-4">
        <textarea
          className="w-full flex-grow min-h-[160px] bg-transparent border-none focus:ring-0 resize-none text-[15px] font-sans leading-relaxed text-zinc-700 dark:text-zinc-300 outline-none placeholder:text-zinc-400 dark:placeholder:text-zinc-600 transition-colors disabled:opacity-50"
          value={content}
          onChange={(e) => onUpdate(styleKey, e.target.value)}
          spellCheck={false}
          disabled={isRegenerating}
        />
        
        {/* Copy button overlay */}
        <button
          onClick={handleCopy}
          className="absolute right-0 bottom-4 bg-white dark:bg-zinc-800 hover:bg-zinc-50 dark:hover:bg-zinc-700 text-zinc-600 dark:text-zinc-400 p-2 rounded-lg opacity-0 group-hover:opacity-100 transition-all border border-zinc-200 dark:border-zinc-700 shadow-sm"
          title="Copy to clipboard"
        >
          {copied ? <Check className="w-4 h-4 text-emerald-600 dark:text-emerald-400" /> : <Copy className="w-4 h-4" />}
        </button>
      </div>
      <div className="px-6 py-4 bg-zinc-50 dark:bg-zinc-950/50 border-t border-zinc-100 dark:border-zinc-800 flex items-center justify-between mt-2 transition-colors">
        <span className="text-[10px] text-zinc-500 dark:text-zinc-400 tracking-wider uppercase font-medium transition-colors">
          {meta.label}
        </span>
      </div>
    </div>
    </>
  );
}
