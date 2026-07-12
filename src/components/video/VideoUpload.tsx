import React, { useRef, useState, useEffect } from 'react';
import { CloudUpload, AlertTriangle, Video as VideoIcon, X } from 'lucide-react';
import { cn } from '../../lib/utils';
import { useLanguage } from '../../contexts/LanguageContext';

interface VideoUploadProps {
  onValidFile: (file: File) => void;
  stagedFile: File | null;
  onGenerate: () => void;
  onClearFile?: () => void;
  disabled?: boolean;
  disabledMessage?: string;
}

const MAX_VIDEO_SIZE_BYTES = 50 * 1024 * 1024;

export function VideoUpload({ onValidFile, stagedFile, onGenerate, onClearFile, disabled, disabledMessage }: VideoUploadProps) {
  const { t } = useLanguage();
  const [dragActive, setDragActive] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (stagedFile) {
      const url = URL.createObjectURL(stagedFile);
      setPreviewUrl(url);
      return () => URL.revokeObjectURL(url);
    } else {
      setPreviewUrl(null);
    }
  }, [stagedFile]);

  const validateAndStageFile = (file: File) => {
    setErrorMsg(null);
    if (!file.type.startsWith('video/')) {
      setErrorMsg('Please upload a valid video file.');
      return;
    }

    if (file.size > MAX_VIDEO_SIZE_BYTES) {
      setErrorMsg('File too large. Maximum limit is 50MB.');
      return;
    }

    const video = document.createElement('video');
    video.preload = 'metadata';

    video.onloadedmetadata = () => {
      window.URL.revokeObjectURL(video.src);
      if (video.duration > 120) {
        setErrorMsg('Video length must not exceed 2 minutes.');
      } else {
        onValidFile(file);
      }
    };

    video.onerror = () => {
      setErrorMsg('Failed to load video metadata.');
    }

    video.src = URL.createObjectURL(file);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      validateAndStageFile(e.dataTransfer.files[0]);
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      validateAndStageFile(e.target.files[0]);
    }
  };

  if (stagedFile && previewUrl) {
    return (
      <div className="w-full max-w-4xl flex flex-col gap-6 animate-in fade-in duration-500">
        <div className="w-full h-[60vh] bg-black rounded-2xl overflow-hidden border border-zinc-200 relative group shadow-lg">
          <video src={previewUrl} className="w-full h-full object-contain" controls />
          <div className="absolute top-4 left-4 bg-black/60 backdrop-blur-md text-white text-xs font-medium px-3 py-1.5 rounded-lg flex items-center gap-2">
            <VideoIcon className="w-4 h-4" />
            {stagedFile.name}
          </div>
          {onClearFile && (
            <button
              onClick={onClearFile}
              className="absolute top-4 right-4 bg-black/60 backdrop-blur-md text-white p-1.5 rounded-lg hover:bg-black/80 transition-colors"
              aria-label="Remove video"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
        <div className="flex flex-col items-end gap-2">
          {disabled && disabledMessage && (
            <p className="text-sm text-red-500 font-medium">{disabledMessage}</p>
          )}
          <button
            onClick={onGenerate}
            disabled={disabled}
            className={cn(
              "font-medium px-8 py-3.5 rounded-full transition-colors shadow-lg tracking-wide",
              disabled
                ? "bg-zinc-300 dark:bg-zinc-700 text-zinc-500 cursor-not-allowed shadow-none"
                : "bg-black dark:bg-white hover:bg-zinc-800 dark:hover:bg-zinc-200 text-white dark:text-black shadow-black/10"
            )}
          >
            Start Processing AI Magic
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="w-full max-w-4xl">
      <div
        className={cn(
          "w-full aspect-video flex flex-col items-center justify-center border-2 border-dashed rounded-2xl transition-colors cursor-pointer bg-white dark:bg-zinc-900 hover:bg-zinc-50 dark:hover:bg-zinc-800/50",
          dragActive ? "border-black dark:border-white bg-zinc-100 dark:bg-zinc-800" : "border-zinc-300 dark:border-zinc-700 hover:border-zinc-400 dark:hover:border-zinc-500"
        )}
        onDragEnter={(e) => { e.preventDefault(); e.stopPropagation(); setDragActive(true); }}
        onDragLeave={(e) => { e.preventDefault(); e.stopPropagation(); setDragActive(false); }}
        onDragOver={(e) => { e.preventDefault(); e.stopPropagation(); }}
        onDrop={handleDrop}
        onClick={() => fileInputRef.current?.click()}
      >
        <input
          ref={fileInputRef}
          type="file"
          accept="video/mp4,video/quicktime,video/webm"
          className="hidden"
          onChange={handleChange}
        />
        <div className="w-16 h-16 rounded-full bg-zinc-50 dark:bg-zinc-800 flex items-center justify-center mb-6 shadow-sm border border-zinc-200 dark:border-zinc-700 transition-colors">
          <CloudUpload className="w-8 h-8 text-zinc-900 dark:text-white" />
        </div>
        <p className="text-xl font-display font-semibold text-zinc-900 dark:text-white mb-2">{t('app.dragAndDrop')}</p>
        <p className="text-sm text-zinc-500 dark:text-zinc-400 mb-8 font-serif italic">MP4, MOV, or WEBM (Max 50MB)</p>

        <button className="px-8 py-3 rounded-full bg-black dark:bg-white text-white dark:text-black hover:bg-zinc-800 dark:hover:bg-zinc-200 transition-colors text-sm font-medium shadow-sm" onClick={(e) => { e.stopPropagation(); fileInputRef.current?.click(); }}>
          {t('app.browseFiles')}
        </button>
      </div>

      {errorMsg && (
        <div className="mt-6 p-4 bg-red-50 border border-red-200 flex items-start gap-3 rounded-xl shadow-sm animate-in slide-in-from-top-2">
          <AlertTriangle className="w-5 h-5 text-red-500 shrink-0" />
          <p className="text-sm text-red-600 leading-relaxed">{errorMsg}</p>
        </div>
      )}
    </div>
  );
}
