import re

with open('src/components/views/LibraryView.tsx', 'r') as f:
    content = f.read()

imports = """import React, { useState, useEffect } from 'react';
import { Clock, CheckCircle2, XCircle, FileJson, FileText, Trash2, Copy, Loader2 } from 'lucide-react';
import { db } from '../../lib/firebase';
import { collection, query, where, onSnapshot, deleteDoc, doc } from 'firebase/firestore';
import { useAuth } from '../../hooks/useAuth';
"""
content = re.sub(r"import React, { useState } from 'react';\nimport { Clock, CheckCircle2, XCircle, FileJson, FileText, Trash2, Copy, Loader2 } from 'lucide-react';", imports, content)

mock_projects_regex = r"interface Project \{[\s\S]*?\}];"
content = re.sub(mock_projects_regex, """interface Project {
  id: string;
  title: string;
  thumbnail: string;
  dateCreated: string;
  duration: string;
  status: 'Processing' | 'Completed' | 'Failed';
  captions?: any;
}""", content)


component_start = r"export function LibraryView\(\{ showToast \}: \{ showToast: \(msg: string\) => void \}\) \{"
new_component_start = """export function LibraryView({ showToast }: { showToast: (msg: string) => void }) {
  const [selectedProject, setSelectedProject] = useState<Project | null>(null);
  const [projects, setProjects] = useState<Project[]>([]);
  const { user } = useAuth();

  useEffect(() => {
    if (!user) return;
    
    const q = query(collection(db, 'projects'), where('userId', '==', user.uid));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const projs: Project[] = [];
      snapshot.forEach((doc) => {
        const data = doc.data();
        projs.push({
          id: doc.id,
          title: data.title,
          thumbnail: data.thumbnail || 'https://images.unsplash.com/photo-1550745165-9bc0b252726f?w=400&h=250&fit=crop',
          dateCreated: data.createdAt ? new Date(data.createdAt.toMillis()).toLocaleDateString() : 'Just now',
          duration: data.duration || '00:00',
          status: data.status,
          captions: data.captions
        });
      });
      // Sort in memory by time (descending)
      projs.sort((a, b) => {
        // Fallback to title sort if no robust date parsed easily
        return new Date(b.dateCreated).getTime() - new Date(a.dateCreated).getTime();
      });
      setProjects(projs);
    });

    return () => unsubscribe();
  }, [user]);

  const handleCopy = (e: React.MouseEvent, text: string) => {
    e.stopPropagation();
    navigator.clipboard.writeText(text);
    showToast('Text copied to clipboard!');
  };

  const handleDownload = (e: React.MouseEvent, format: string, project: Project) => {
    e.stopPropagation();
    if (!project.captions) return;
    const dataStr = JSON.stringify(project.captions, null, 2);
    const blob = new Blob([dataStr], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${project.title.replace(/\\s+/g, '_')}.${format.toLowerCase()}`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    showToast(`Downloading ${format}...`);
  };

  const handleDelete = async (e: React.MouseEvent, projectId: string) => {
    e.stopPropagation();
    try {
      await deleteDoc(doc(db, 'projects', projectId));
      showToast('Project deleted.');
      if (selectedProject?.id === projectId) {
        setSelectedProject(null);
      }
    } catch (err) {
      showToast('Error deleting project');
    }
  };"""

content = re.sub(r"export function LibraryView\(\{ showToast \}: \{ showToast: \(msg: string\) => void \}\) \{[\s\S]*?const handleDelete = \(e: React\.MouseEvent\) => \{\n    e\.stopPropagation\(\);\n    showToast\('Project deleted\.'\);\n  \};", new_component_start, content)

content = content.replace("mockProjects.map", "projects.map")
content = content.replace("onClick={(e) => handleDownload(e, 'JSON')}", "onClick={(e) => handleDownload(e, 'JSON', project)}")
content = content.replace("onClick={(e) => handleDownload(e, 'SRT')}", "onClick={(e) => handleDownload(e, 'SRT', project)}")
content = content.replace("onClick={handleDelete}", "onClick={(e) => handleDelete(e, project.id)}")

# update the selected project download buttons as well
content = content.replace("<button onClick={(e) => handleDownload(e, 'JSON')} ", "<button onClick={(e) => handleDownload(e, 'JSON', selectedProject)} ")
content = content.replace("<button onClick={(e) => handleDownload(e, 'SRT')} ", "<button onClick={(e) => handleDownload(e, 'SRT', selectedProject)} ")

# and handleCopy
content = content.replace("onClick={handleCopy}", "onClick={(e) => handleCopy(e, selectedProject.captions?.[style] || 'No caption available.')}")


# update the generated styles view in selected project
new_generated_styles = """          <div className="space-y-6">
            <h3 className="text-lg font-semibold text-zinc-900 dark:text-white">Generated Styles</h3>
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
          </div>"""

content = re.sub(r"<div className=\"space-y-6\">\n\s*<h3 className=\"text-lg font-semibold text-zinc-900 dark:text-white\">Generated Styles</h3>\n\s*<div className=\"grid grid-cols-1 gap-4\">\n\s*\{\['Formal', 'Sarcastic', 'Humorous-Tech', 'Humorous-Non-Tech'\]\.map\(style => \([\s\S]*?\}\)\)\n\s*</div>\n\s*</div>", new_generated_styles, content)


with open('src/components/views/LibraryView.tsx', 'w') as f:
    f.write(content)
