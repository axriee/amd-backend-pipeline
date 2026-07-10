import React, { useState } from 'react';
import { Download, Copy, Trash2, Clock, CheckCircle2, XCircle, Loader2, FileJson, FileText } from 'lucide-react';

interface Project {
  id: string;
  title: string;
  thumbnail: string;
  dateCreated: string;
  duration: string;
  status: 'Completed' | 'Processing' | 'Failed';
}

const mockProjects: Project[] = [
  {
    id: '1',
    title: 'Vlog_Episode_42_Final.mp4',
    thumbnail: 'https://images.unsplash.com/photo-1550745165-9bc0b252726f?w=400&h=250&fit=crop',
    dateCreated: 'Oct 24, 2023',
    duration: '12:45',
    status: 'Completed'
  },
  {
    id: '2',
    title: 'Q3_Stakeholder_Brief.mov',
    thumbnail: 'https://images.unsplash.com/photo-1516321497487-e288fb19713f?w=400&h=250&fit=crop',
    dateCreated: 'Oct 23, 2023',
    duration: '04:20',
    status: 'Completed'
  },
  {
    id: '3',
    title: 'Product_Launch_Draft.mp4',
    thumbnail: 'https://images.unsplash.com/photo-1460925895917-afdab827c52f?w=400&h=250&fit=crop',
    dateCreated: 'Oct 22, 2023',
    duration: '02:15',
    status: 'Processing'
  },
  {
    id: '4',
    title: 'Broken_File_Test.avi',
    thumbnail: 'https://images.unsplash.com/photo-1618044733300-9472054094ee?w=400&h=250&fit=crop',
    dateCreated: 'Oct 20, 2023',
    duration: '00:45',
    status: 'Failed'
  }
];

export function LibraryView({ showToast }: { showToast: (msg: string) => void }) {
  const [selectedProject, setSelectedProject] = useState<Project | null>(null);

  const handleCopy = (e: React.MouseEvent) => {
    e.stopPropagation();
    showToast('Text copied to clipboard!');
  };

  const handleDownload = (e: React.MouseEvent, format: string) => {
    e.stopPropagation();
    showToast(`Downloading ${format}...`);
  };

  const handleDelete = (e: React.MouseEvent) => {
    e.stopPropagation();
    showToast('Project deleted.');
  };

  if (selectedProject) {
    return (
      <div className="space-y-6 animate-in fade-in duration-500">
        <button 
          onClick={() => setSelectedProject(null)}
          className="text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white font-medium text-sm transition-colors"
        >
          &larr; Back to Library
        </button>
        <div className="flex items-center justify-between">
          <h2 className="text-2xl font-display font-semibold text-zinc-900 dark:text-white">{selectedProject.title}</h2>
          <div className="flex gap-2">
             <button onClick={(e) => handleDownload(e, 'JSON')} className="flex items-center gap-2 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 hover:bg-zinc-50 dark:hover:bg-zinc-800/50 text-zinc-700 dark:text-zinc-300 px-4 py-2 rounded-lg text-sm font-medium transition-colors shadow-sm">
                <FileJson className="w-4 h-4" /> JSON
             </button>
             <button onClick={(e) => handleDownload(e, 'SRT')} className="flex items-center gap-2 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 hover:bg-zinc-50 dark:hover:bg-zinc-800/50 text-zinc-700 dark:text-zinc-300 px-4 py-2 rounded-lg text-sm font-medium transition-colors shadow-sm">
                <FileText className="w-4 h-4" /> SRT
             </button>
          </div>
        </div>
        
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          <div className="bg-black dark:bg-zinc-950 rounded-2xl overflow-hidden aspect-video flex items-center justify-center relative shadow-sm border border-zinc-200 dark:border-zinc-800">
             <img src={selectedProject.thumbnail} alt="Video preview" className="w-full h-full object-cover opacity-50" />
             <div className="absolute inset-0 flex items-center justify-center">
               <button className="w-16 h-16 bg-white/20 hover:bg-white/30 backdrop-blur-md rounded-full flex items-center justify-center transition-colors">
                  <div className="w-0 h-0 border-t-8 border-t-transparent border-l-[16px] border-l-white border-b-8 border-b-transparent ml-1"></div>
               </button>
             </div>
          </div>
          
          <div className="space-y-6">
            <h3 className="text-lg font-semibold text-zinc-900 dark:text-white">Generated Styles</h3>
            <div className="grid grid-cols-1 gap-4">
              {['Formal', 'Sarcastic', 'Humorous-Tech', 'Humorous-Non-Tech'].map(style => (
                <div key={style} className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 p-4 rounded-xl shadow-sm transition-colors">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-sm font-semibold text-zinc-900 dark:text-zinc-100 uppercase tracking-widest">{style}</span>
                    <button onClick={handleCopy} className="text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-300">
                      <Copy className="w-4 h-4" />
                    </button>
                  </div>
                  <p className="text-sm text-zinc-600 dark:text-zinc-400 font-serif italic">"This is a preview of the {style.toLowerCase()} caption generation for this video clip."</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="animate-in fade-in duration-500">
      <h2 className="text-3xl font-display font-semibold text-zinc-900 dark:text-white mb-2">Library</h2>
      <p className="text-zinc-500 dark:text-zinc-400 mb-8 font-serif italic">Your previously processed content and exports.</p>
      
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
        {mockProjects.map(project => (
          <div 
            key={project.id} 
            className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl overflow-hidden shadow-sm hover:shadow-md dark:hover:border-zinc-700 transition-all group cursor-pointer flex flex-col"
            onClick={() => project.status === 'Completed' && setSelectedProject(project)}
          >
            <div className="aspect-video relative overflow-hidden bg-zinc-100 dark:bg-zinc-950">
              <img src={project.thumbnail} alt={project.title} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700" />
              <div className="absolute top-3 left-3 flex items-center gap-1.5 bg-white/90 dark:bg-black/70 backdrop-blur-sm px-2.5 py-1 rounded-full text-[10px] font-bold tracking-widest uppercase text-zinc-900 dark:text-white shadow-sm transition-colors">
                <Clock className="w-3 h-3" /> {project.duration}
              </div>
              <div className="absolute top-3 right-3">
                {project.status === 'Completed' && <span className="flex items-center gap-1 bg-green-100 dark:bg-green-900/40 text-green-700 dark:text-green-400 px-2 py-1 rounded-full text-[10px] font-bold tracking-widest uppercase shadow-sm border border-green-200 dark:border-green-800/50"><CheckCircle2 className="w-3 h-3" /> Completed</span>}
                {project.status === 'Processing' && <span className="flex items-center gap-1 bg-blue-100 dark:bg-blue-900/40 text-blue-700 dark:text-blue-400 px-2 py-1 rounded-full text-[10px] font-bold tracking-widest uppercase shadow-sm border border-blue-200 dark:border-blue-800/50"><Loader2 className="w-3 h-3 animate-spin" /> Processing</span>}
                {project.status === 'Failed' && <span className="flex items-center gap-1 bg-red-100 dark:bg-red-900/40 text-red-700 dark:text-red-400 px-2 py-1 rounded-full text-[10px] font-bold tracking-widest uppercase shadow-sm border border-red-200 dark:border-red-800/50"><XCircle className="w-3 h-3" /> Failed</span>}
              </div>
            </div>
            
            <div className="p-5 flex-1 flex flex-col transition-colors">
              <h3 className="font-medium text-zinc-900 dark:text-zinc-100 truncate" title={project.title}>{project.title}</h3>
              <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1 font-medium">{project.dateCreated}</p>
              
              <div className="mt-auto pt-4 flex items-center justify-between">
                <div className="flex gap-2">
                  <button onClick={(e) => handleDownload(e, 'JSON')} disabled={project.status !== 'Completed'} className="p-1.5 text-zinc-400 hover:text-black dark:hover:text-white hover:bg-zinc-100 dark:hover:bg-zinc-800 rounded-lg transition-colors disabled:opacity-50" title="Download JSON">
                    <FileJson className="w-4 h-4" />
                  </button>
                  <button onClick={(e) => handleDownload(e, 'SRT')} disabled={project.status !== 'Completed'} className="p-1.5 text-zinc-400 hover:text-black dark:hover:text-white hover:bg-zinc-100 dark:hover:bg-zinc-800 rounded-lg transition-colors disabled:opacity-50" title="Download SRT">
                    <FileText className="w-4 h-4" />
                  </button>
                </div>
                <button onClick={handleDelete} className="p-1.5 text-zinc-400 hover:text-red-600 dark:hover:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30 rounded-lg transition-colors" title="Delete">
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
