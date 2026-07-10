import re

with open('src/hooks/usePipeline.ts', 'r') as f:
    content = f.read()

imports = """import { useState } from 'react';
import { UIState, PipelineStage, CaptionResults } from '../types';
import { generateCaptionsFromBackend } from '../services/api';
import { db } from '../lib/firebase';
import { collection, addDoc, doc, updateDoc, serverTimestamp } from 'firebase/firestore';
"""
content = re.sub(r"import \{ useState \} from 'react';\nimport \{ UIState, PipelineStage, CaptionResults \} from '\.\./types';\nimport \{ generateCaptionsFromBackend \} from '\.\./services/api';", imports, content)


content = content.replace("export function usePipeline() {", "export function usePipeline(user: any, projectTitle: string) {")


trigger_logic_old = """  const triggerPipeline = async () => {
    if (!videoFile) return;
    setUiState('PROCESSING');
    setError(null);
    try {
      const result = await generateCaptionsFromBackend(videoFile, setCurrentStage);
      setCaptions(result);
      setUiState('COMPLETE');
    } catch (err: any) {
      setError(err.message || 'An unknown error occurred during processing.');
      setUiState('ERROR');
    }
  };"""

trigger_logic_new = """  const triggerPipeline = async () => {
    if (!videoFile) return;
    setUiState('PROCESSING');
    setError(null);
    
    let projectId: string | null = null;
    
    if (user && user.uid) {
      try {
        const docRef = await addDoc(collection(db, 'projects'), {
          title: projectTitle || 'Untitled Project',
          status: 'Processing',
          thumbnail: 'https://images.unsplash.com/photo-1550745165-9bc0b252726f?w=400&h=250&fit=crop',
          duration: '00:00', // We can update this if we have video duration
          userId: user.uid,
          createdAt: serverTimestamp()
        });
        projectId = docRef.id;
      } catch(e) {
        console.error('Failed to create project record', e);
      }
    }

    try {
      const result = await generateCaptionsFromBackend(videoFile, setCurrentStage);
      setCaptions(result);
      setUiState('COMPLETE');
      
      if (projectId) {
        await updateDoc(doc(db, 'projects', projectId), {
          status: 'Completed',
          captions: result
        });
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
  };"""

content = content.replace(trigger_logic_old, trigger_logic_new)

with open('src/hooks/usePipeline.ts', 'w') as f:
    f.write(content)
