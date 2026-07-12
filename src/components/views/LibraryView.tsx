import { useLanguage } from "../../contexts/LanguageContext";
import React, { useState, useEffect, useRef } from 'react';
import { Clock, CheckCircle2, XCircle, FileJson, FileText, Trash2, Copy, Loader2 } from 'lucide-react';
import { db } from '../../lib/firebase';
import { collection, query, where, onSnapshot, updateDoc, doc } from 'firebase/firestore';
import { auth } from '../../lib/firebase';
import { User } from 'firebase/auth';
import { getVideoLocal, deleteVideoLocal } from '../../lib/videoStorage';

export interface Project {
  id: string;
  title: string;
  thumbnail: string;
  dateCreated: string;
  duration: string;
  status: 'Processing' | 'Completed' | 'Failed';
  captions?: any;
  createdAtRaw?: number;
}

export function LibraryView({ showToast, user, activeProjectId, onClearActiveProject }: { showToast: (msg: string) => void; user: User | null; activeProjectId?: string | null; onClearActiveProject?: () => void }) {
  const { t } = useLanguage();
  const [selectedProject, setSelectedProject] = useState<Project | null>(null);
  const [projects, setProjects] = useState<Project[]>([]);
  const [videoUrl, setVideoUrl] = useState<string | null>(null);
  const [selectedProjectIds, setSelectedProjectIds] = useState<string[]>([]);
  const [isSelectionMode, setIsSelectionMode] = useState(false);
  const longPressTimer = useRef<NodeJS.Timeout | null>(null);
  const hasJustEnteredSelectionMode = useRef(false);

  const handlePointerDown = (projectId: string) => {
    hasJustEnteredSelectionMode.current = false;
    longPressTimer.current = setTimeout(() => {
      setIsSelectionMode(true);
      hasJustEnteredSelectionMode.current = true;
      setSelectedProjectIds(prev => 
        prev.includes(projectId) ? prev : [...prev, projectId]
      );
    }, 300);
  };

  const handlePointerUp = () => {
    if (longPressTimer.current) {
      clearTimeout(longPressTimer.current);
      longPressTimer.current = null;
    }
  };

  useEffect(() => {
    let currentUrl: string | null = null;
    if (selectedProject) {
      getVideoLocal(selectedProject.id).then(blob => {
        if (blob) {
          currentUrl = URL.createObjectURL(blob);
          setVideoUrl(currentUrl);
        } else {
          setVideoUrl(null);
        }
      }).catch(err => {
        console.error("Failed to load local video", err);
        setVideoUrl(null);
      });
    } else {
      setVideoUrl(null);
    }
    
    return () => {
      if (currentUrl) {
        URL.revokeObjectURL(currentUrl);
      }
    };
  }, [selectedProject]);
  
  useEffect(() => {
    if (activeProjectId && projects.length > 0) {
      const proj = projects.find(p => p.id === activeProjectId);
      if (proj && proj.status === 'Completed') {
        setSelectedProject(proj);
        if (onClearActiveProject) {
          onClearActiveProject();
        }
      }
    }
  }, [activeProjectId, projects, onClearActiveProject]);
  

  useEffect(() => {
    if (!user) return;
    
    const q = query(collection(db, 'projects'), where('userId', '==', user.uid));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const projs: Project[] = [];
      snapshot.forEach((doc) => {
        const data = doc.data();
        if (data.isDeleted) return;
        projs.push({
          id: doc.id,
          title: data.title,
          thumbnail: data.thumbnail || 'https://images.unsplash.com/photo-1550745165-9bc0b252726f?w=400&h=250&fit=crop',
          dateCreated: data.createdAt ? new Date(data.createdAt.toMillis()).toLocaleDateString() : t("app.justNow"),
          createdAtRaw: data.createdAt ? data.createdAt.toMillis() : Date.now(),
          duration: data.duration || '00:00',
          status: data.status,
          captions: data.captions
        });
      });
      // Sort in memory by time (descending)
      projs.sort((a, b) => {
        return (b.createdAtRaw || 0) - (a.createdAtRaw || 0);
      });
      setProjects(projs);
    }, () => {});

    return () => unsubscribe();
  }, [user]);

  const handleCopy = (e: React.MouseEvent, text: string) => {
    e.stopPropagation();
    navigator.clipboard.writeText(text);
    showToast('Text copied to clipboard!');
  };

  const handleDownload = (e: React.MouseEvent, format: string, project: Project | null) => {
    e.stopPropagation();
    if (!project || !project.captions) return;
    const dataStr = JSON.stringify(project.captions, null, 2);
    const blob = new Blob([dataStr], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${project.title.replace(/\s+/g, '_')}.${format.toLowerCase()}`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    showToast(`Downloading ${format}...`);
  };

  const toggleSelect = (e: React.MouseEvent, projectId: string) => {
    e.stopPropagation();
    setSelectedProjectIds(prev => 
      prev.includes(projectId) 
        ? prev.filter(id => id !== projectId)
        : [...prev, projectId]
    );
  };

  const selectAll = () => {
    setSelectedProjectIds(projects.map(p => p.id));
  };

  const deselectAll = () => {
    setSelectedProjectIds([]);
    setIsSelectionMode(false);
  };

  const deleteSelected = async () => {
    if (selectedProjectIds.length === 0) return;
    try {
      const promises = selectedProjectIds.map(async (projectId) => {
        await updateDoc(doc(db, 'projects', projectId), { isDeleted: true });
        try {
          await deleteVideoLocal(projectId);
        } catch(err) {
          console.error("Failed to delete local video", err);
        }
        if (selectedProject?.id === projectId) {
          setSelectedProject(null);
        }
      });
      await Promise.all(promises);
      showToast(`${selectedProjectIds.length} project(s) deleted.`);
      setSelectedProjectIds([]);
      setIsSelectionMode(false);
    } catch (err) {
      showToast('Error deleting projects');
    }
  };

  const handleDelete = async (e: React.MouseEvent, projectId: string) => {
    e.stopPropagation();
    try {
      await updateDoc(doc(db, 'projects', projectId), { isDeleted: true });
      try {
        await deleteVideoLocal(projectId);
      } catch(err) {
        console.error("Failed to delete local video", err);
      }
      showToast('Project deleted.');
      if (selectedProject?.id === projectId) {
        setSelectedProject(null);
      }
    } catch (err) {
      showToast('Error deleting project');
    }
  };

  if (selectedProject) {
    return (
      <div className="space-y-6 animate-in fade-in duration-500">
        <button 
          onClick={() => setSelectedProject(null)}
          className="text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white font-medium text-sm transition-colors"
        >&larr; {t("library.back")}</button>

        <div className="flex items-center justify-between">
          <h2 className="text-2xl font-display font-semibold text-zinc-900 dark:text-white">{selectedProject.title}</h2>
          <div className="flex gap-2">
             <button onClick={(e) => handleDownload(e, 'JSON', selectedProject)} className="flex items-center gap-2 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 hover:bg-zinc-50 dark:hover:bg-zinc-800/50 text-zinc-700 dark:text-zinc-300 px-4 py-2 rounded-lg text-sm font-medium transition-colors shadow-sm">
                <FileJson className="w-4 h-4" /> {t("library.json")}</button>
             <button onClick={(e) => handleDownload(e, 'SRT', selectedProject)} className="flex items-center gap-2 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 hover:bg-zinc-50 dark:hover:bg-zinc-800/50 text-zinc-700 dark:text-zinc-300 px-4 py-2 rounded-lg text-sm font-medium transition-colors shadow-sm">
                <FileText className="w-4 h-4" /> {t("library.srt")}</button>
          </div>
        </div>
        
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          <div className="bg-black dark:bg-zinc-950 rounded-2xl overflow-hidden aspect-video flex items-center justify-center relative shadow-sm border border-zinc-200 dark:border-zinc-800">
             {videoUrl ? (
               <video src={videoUrl} poster={selectedProject.thumbnail} controls className="w-full h-full object-cover" />
             ) : (
               <>
                 <img src={selectedProject.thumbnail} alt="Video preview" loading="lazy" className="w-full h-full object-cover opacity-50" />
                 <div className="absolute inset-0 flex items-center justify-center">
                   <div className="w-16 h-16 bg-white/20 backdrop-blur-md rounded-full flex items-center justify-center">
                      <div className="w-0 h-0 border-t-8 border-t-transparent border-l-[16px] border-l-white border-b-8 border-b-transparent ml-1"></div>
                   </div>
                 </div>
               </>
             )}
          </div>
          
          <div className="space-y-6">
            <h3 className="text-lg font-semibold text-zinc-900 dark:text-white">{t("library.generatedStyles")}</h3>
            <div className="grid grid-cols-1 gap-4">
              {['Formal', 'Sarcastic', 'Humorous-Tech', 'Humorous-Non-Tech'].map(style => {
                const styleKey = style === 'Humorous-Tech' ? 'humorous_tech' : (style === 'Humorous-Non-Tech' ? 'humorous_non_tech' : style.toLowerCase());
                const captionText = selectedProject.captions ? (selectedProject.captions[styleKey] || selectedProject.captions['base_caption']) : "This is a preview of the caption generation for this video clip.";
                
                return (
                  <div key={style} className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 p-4 rounded-xl shadow-sm transition-colors">
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-sm font-semibold text-zinc-900 dark:text-zinc-100 uppercase tracking-widest">{style}</span>
                      <button onClick={(e) => handleCopy(e, captionText)} className="text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-300">
                        <Copy className="w-4 h-4" />
                      </button>
                    </div>
                    <p className="text-sm text-zinc-600 dark:text-zinc-400 font-serif italic">"{captionText}"</p>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="animate-in fade-in duration-500">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between mb-8 gap-4">
        <div>
          <h2 className="text-3xl font-display font-semibold text-zinc-900 dark:text-white mb-2">{t("library.title")}</h2>
          <p className="text-zinc-500 dark:text-zinc-400 font-serif italic">{t("library.subtitle")}</p>
        </div>
        
        {isSelectionMode && projects.length > 0 && (
          <div className="flex items-center gap-2 bg-white dark:bg-zinc-900 p-1.5 rounded-xl border border-zinc-200 dark:border-zinc-800 shadow-sm">
            {selectedProjectIds.length > 0 ? (
              <>
                <span className="px-3 text-sm font-medium text-zinc-600 dark:text-zinc-300">
                  {selectedProjectIds.length} selected
                </span>
                <button 
                  onClick={deselectAll}
                  className="px-3 py-1.5 text-sm font-medium text-zinc-600 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800 rounded-lg transition-colors"
                >
                  Cancel
                </button>
                <button 
                  onClick={deleteSelected}
                  className="px-3 py-1.5 text-sm font-medium text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/30 rounded-lg transition-colors flex items-center gap-1.5"
                >
                  <Trash2 className="w-4 h-4" /> Delete
                </button>
              </>
            ) : (
              <>
                <button 
                  onClick={selectAll}
                  className="px-4 py-1.5 text-sm font-medium text-zinc-600 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800 rounded-lg transition-colors"
                >
                  Select All
                </button>
                <button 
                  onClick={deselectAll}
                  className="px-3 py-1.5 text-sm font-medium text-zinc-600 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800 rounded-lg transition-colors"
                >
                  Cancel
                </button>
              </>
            )}
          </div>
        )}
      </div>
      
      {projects.length === 0 ? (
        <div className="text-zinc-500 dark:text-zinc-400 italic">{t("library.empty")}</div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
          {projects.map(project => (
            <div 
              key={project.id} 
              className={`bg-white dark:bg-zinc-900 border rounded-2xl overflow-hidden shadow-sm hover:shadow-md transition-all group cursor-pointer flex flex-col select-none ${selectedProjectIds.includes(project.id) ? 'border-black dark:border-white ring-1 ring-black dark:ring-white' : 'border-zinc-200 dark:border-zinc-800 hover:border-zinc-300 dark:hover:border-zinc-700'}`}
              onPointerDown={() => handlePointerDown(project.id)}
              onPointerUp={handlePointerUp}
              onPointerLeave={handlePointerUp}
              onClick={(e) => {
                if (hasJustEnteredSelectionMode.current) {
                  hasJustEnteredSelectionMode.current = false;
                  return;
                }
                if (isSelectionMode) {
                  toggleSelect(e, project.id);
                } else if (project.status === 'Completed') {
                  setSelectedProject(project);
                }
              }}
            >
              <div className="aspect-video relative overflow-hidden bg-zinc-100 dark:bg-zinc-950 pointer-events-none">
                <img src={project.thumbnail} alt={project.title} loading="lazy" className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700" />
                
                {/* Selection Checkbox */}
                {isSelectionMode && (
                  <div className="absolute top-3 left-3 z-10">
                    <div className={`w-5 h-5 rounded border flex items-center justify-center transition-colors ${selectedProjectIds.includes(project.id) ? 'bg-black border-black dark:bg-white dark:border-white text-white dark:text-black' : 'bg-white/80 dark:bg-black/80 border-zinc-300 dark:border-zinc-600 backdrop-blur-sm'}`}>
                      {selectedProjectIds.includes(project.id) && <CheckCircle2 className="w-3.5 h-3.5" />}
                    </div>
                  </div>
                )}

                <div className="absolute bottom-3 left-3 flex items-center gap-1.5 bg-white/90 dark:bg-black/70 backdrop-blur-sm px-2.5 py-1 rounded-full text-[10px] font-bold tracking-widest uppercase text-zinc-900 dark:text-white shadow-sm transition-colors">
                  <Clock className="w-3 h-3" /> {project.duration}
                </div>
                <div className="absolute top-3 right-3">
                  {project.status === 'Completed' && <span className="flex items-center gap-1 bg-green-100 dark:bg-green-900/40 text-green-700 dark:text-green-400 px-2 py-1 rounded-full text-[10px] font-bold tracking-widest uppercase shadow-sm border border-green-200 dark:border-green-800/50"><CheckCircle2 className="w-3 h-3" /> {t("library.completed")}</span>}
                  {project.status === 'Processing' && <span className="flex items-center gap-1 bg-blue-100 dark:bg-blue-900/40 text-blue-700 dark:text-blue-400 px-2 py-1 rounded-full text-[10px] font-bold tracking-widest uppercase shadow-sm border border-blue-200 dark:border-blue-800/50"><Loader2 className="w-3 h-3 animate-spin" /> {t("library.processing")}</span>}
                  {project.status === 'Failed' && <span className="flex items-center gap-1 bg-red-100 dark:bg-red-900/40 text-red-700 dark:text-red-400 px-2 py-1 rounded-full text-[10px] font-bold tracking-widest uppercase shadow-sm border border-red-200 dark:border-red-800/50"><XCircle className="w-3 h-3" /> {t("library.failed")}</span>}
                </div>
              </div>
              
              <div className="p-5 flex-1 flex flex-col transition-colors">
                <h3 className="font-medium text-zinc-900 dark:text-zinc-100 truncate" title={project.title}>{project.title}</h3>
                <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1 font-medium">{project.dateCreated}</p>
                
                <div className="mt-auto pt-4 flex items-center justify-between">
                  <div className="flex gap-2">
                    <button onClick={(e) => handleDownload(e, 'JSON', project)} disabled={project.status !== 'Completed'} className="p-1.5 text-zinc-400 hover:text-black dark:hover:text-white hover:bg-zinc-100 dark:hover:bg-zinc-800 rounded-lg transition-colors disabled:opacity-50" title="Download JSON">
                      <FileJson className="w-4 h-4" />
                    </button>
                    <button onClick={(e) => handleDownload(e, 'SRT', project)} disabled={project.status !== 'Completed'} className="p-1.5 text-zinc-400 hover:text-black dark:hover:text-white hover:bg-zinc-100 dark:hover:bg-zinc-800 rounded-lg transition-colors disabled:opacity-50" title="Download SRT">
                      <FileText className="w-4 h-4" />
                    </button>
                  </div>
                  <button onClick={(e) => handleDelete(e, project.id)} className="p-1.5 text-zinc-400 hover:text-red-600 dark:hover:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30 rounded-lg transition-colors" title="Delete">
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
