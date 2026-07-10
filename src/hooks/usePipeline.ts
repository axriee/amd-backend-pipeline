import { useState } from 'react';
import { UIState, PipelineStage, CaptionResults } from '../types';
import { generateCaptionsFromBackend, regenerateSingleCaption } from '../services/api';
import { db } from '../lib/firebase';
import { collection, addDoc, doc, updateDoc, serverTimestamp, getDocs, query, where } from 'firebase/firestore';
import { saveVideoLocal } from '../lib/videoStorage';

const extractVideoMetadata = (file: File): Promise<{ thumbnail: string, duration: string }> => {
  return new Promise((resolve, reject) => {
    const video = document.createElement('video');
    video.src = URL.createObjectURL(file);
    video.crossOrigin = 'anonymous';
    video.currentTime = 1; // get frame at 1 second
    video.onloadeddata = () => {
      if (video.duration < 1) {
        video.currentTime = 0;
      }
    };
    video.onseeked = () => {
      const canvas = document.createElement('canvas');
      canvas.width = 400;
      canvas.height = (400 / video.videoWidth) * video.videoHeight;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
        const dataUrl = canvas.toDataURL('image/jpeg', 0.7);
        
        // Format duration
        const totalSeconds = Math.floor(video.duration);
        const minutes = Math.floor(totalSeconds / 60);
        const seconds = totalSeconds % 60;
        const durationStr = `${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
        
        resolve({ thumbnail: dataUrl, duration: durationStr });
      } else {
        reject('Could not get canvas context');
      }
      URL.revokeObjectURL(video.src);
    };
    video.onerror = (e) => {
      reject(e);
      URL.revokeObjectURL(video.src);
    };
  });
};

export function usePipeline(user: any, projectTitle: string) {
  const [uiState, setUiState] = useState<UIState>('IDLE');
  const [currentStage, setCurrentStage] = useState<PipelineStage | null>(null);
  const [captions, setCaptions] = useState<CaptionResults | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [videoFile, setVideoFile] = useState<File | null>(null);

  const stageVideo = (file: File) => {
    setVideoFile(file);
    setUiState('STAGED');
    setError(null);
  };

  const triggerPipeline = async () => {
    if (!videoFile) return;

    setUiState('PROCESSING');
    setError(null);
    
    let projectId: string | null = null;
    let finalProjectTitle = projectTitle || 'Untitled Project';
    
    if (user && user.uid) {
      try {
        let thumbnail = 'https://images.unsplash.com/photo-1550745165-9bc0b252726f?w=400&h=250&fit=crop';
        let duration = '00:00';
        try {
          const metadata = await extractVideoMetadata(videoFile);
          thumbnail = metadata.thumbnail;
          duration = metadata.duration;
        } catch (e) {
          console.error('Failed to extract video metadata', e);
        }

        finalProjectTitle = finalProjectTitle.trim();
        const q = query(collection(db, 'projects'), where('userId', '==', user.uid));
        const querySnapshot = await getDocs(q);
        const existingTitles = new Set();
        querySnapshot.forEach(doc => {
          existingTitles.add(doc.data().title);
        });

        if (existingTitles.has(finalProjectTitle)) {
          let counter = 1;
          while (existingTitles.has(`${finalProjectTitle} (${counter})`)) {
            counter++;
          }
          finalProjectTitle = `${finalProjectTitle} (${counter})`;
        }

        const docRef = await addDoc(collection(db, 'projects'), {
          title: finalProjectTitle,
          status: 'Processing',
          thumbnail: thumbnail,
          duration: duration,
          userId: user.uid,
          createdAt: serverTimestamp()
        });
        projectId = docRef.id;
        try {
          await saveVideoLocal(projectId, videoFile);
        } catch(e) {
          console.error("Failed to save video to local storage", e);
        }
      } catch(e: any) {
        console.error('Failed to create project record', e);
      }
    }

    try {
      const result = await generateCaptionsFromBackend(videoFile, setCurrentStage, user?.uid);
      setCaptions(result);
      setUiState('COMPLETE');
      
      if (projectId) {
        await updateDoc(doc(db, 'projects', projectId), {
          status: 'Completed',
          captions: result
        });
        
        if (user && user.uid) {
          await addDoc(collection(db, 'notifications'), {
            title: 'Project Completed',
            message: `Your project "${finalProjectTitle}" has been successfully processed.`,
            type: 'PROJECT_COMPLETED',
            projectId: projectId,
            userId: user.uid,
            read: false,
            createdAt: serverTimestamp()
          }).catch(e => console.error("Failed to add notification", e));
        }
      }
    } catch (err: any) {
      setError(err.message || 'An unknown error occurred during processing.');
      setUiState('ERROR');
      
      if (projectId) {
        await updateDoc(doc(db, 'projects', projectId), {
          status: 'Failed'
        });
      }
    }
  };

  const updateSingleCaption = (style: string, newText: string) => {
    setCaptions((prev) => {
      if (!prev) return prev;
      return { ...prev, [style]: newText };
    });
  };

  const regenerateCaption = async (styleKey: string) => {
    if (!captions || !captions.base_caption) return;
    try {
      const newText = await regenerateSingleCaption(captions.base_caption, styleKey, user?.uid);
      setCaptions((prev) => {
        if (!prev) return prev;
        return { ...prev, [styleKey]: newText };
      });
      // Optionally update project in firestore if needed, but we don't have projectId here without storing it in state
    } catch (err: any) {
      console.error("Failed to regenerate caption", err);
      // Optional: show a toast or error
    }
  };

  const resetPipeline = () => {
    setUiState('IDLE');
    setCurrentStage(null);
    setCaptions(null);
    setError(null);
    setVideoFile(null);
  };

  return {
    uiState,
    currentStage,
    captions,
    error,
    videoFile,
    stageVideo,
    triggerPipeline,
    updateSingleCaption,
    regenerateCaption,
    resetPipeline,
  };
}
