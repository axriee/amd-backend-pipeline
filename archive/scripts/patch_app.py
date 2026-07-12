import re

with open('src/App.tsx', 'r') as f:
    content = f.read()

# Add imports
imports_to_add = """import { db } from './lib/firebase';
import { collection, addDoc, query, where, onSnapshot, serverTimestamp } from 'firebase/firestore';
"""
content = content.replace("import { auth } from './lib/firebase';", imports_to_add + "import { auth } from './lib/firebase';")

# Add ExportItem interface
export_interface = """
interface ExportItem {
  id: string;
  filename: string;
  style: string;
  userId: string;
  createdAt: any;
}
"""
content = content.replace("export default function App() {", export_interface + "\nexport default function App() {")

# Add recentExports state
state_code = """  const [recentExports, setRecentExports] = useState<ExportItem[]>([]);"""
content = content.replace("const [authLoading, setAuthLoading] = useState(true);", "const [authLoading, setAuthLoading] = useState(true);\n" + state_code)

# Add useEffect for listening to exports
use_effect_code = """
  useEffect(() => {
    if (!user || isGuest) return;

    const q = query(
      collection(db, 'exports'),
      where('userId', '==', user.uid)
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const exps: ExportItem[] = [];
      snapshot.forEach((doc) => {
        exps.push({ id: doc.id, ...doc.data() } as ExportItem);
      });
      
      // Sort in memory
      exps.sort((a, b) => {
        const timeA = a.createdAt?.toMillis ? a.createdAt.toMillis() : 0;
        const timeB = b.createdAt?.toMillis ? b.createdAt.toMillis() : 0;
        return timeB - timeA;
      });

      setRecentExports(exps);
    }, (error) => {
      console.error('Firestore Error:', error);
    });

    return () => unsubscribe();
  }, [user, isGuest]);
"""

# Find a good place for useEffect (after other hooks)
content = content.replace("const handleLogout = async () => {", use_effect_code + "\n  const handleLogout = async () => {")

# Replace handleExport
old_handle_export = """  const handleExport = () => {
    if (!captions) return;
    const dataStr = JSON.stringify({ captions }, null, 2);
    const blob = new Blob([dataStr], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'captions_export.json';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    showToast('Export successful!');
  };"""

new_handle_export = """  const handleExport = async () => {
    if (!captions) return;
    const dataStr = JSON.stringify({ captions }, null, 2);
    const blob = new Blob([dataStr], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    
    const exportFilename = `${projectTitle.replace(/\\s+/g, '_')}_export.json`;
    
    link.href = url;
    link.download = exportFilename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    showToast('Export successful!');

    if (user && !isGuest) {
      try {
        await addDoc(collection(db, 'exports'), {
          filename: exportFilename,
          style: 'JSON',
          userId: user.uid,
          createdAt: serverTimestamp()
        });
      } catch (e) {
        console.error('Error saving export to history', e);
      }
    }
  };"""

content = content.replace(old_handle_export, new_handle_export)


# Replace the hardcoded list with recentExports map
old_list = """              <div className="space-y-4">
                <div className="flex items-center gap-4 p-3 hover:bg-zinc-50 dark:hover:bg-zinc-800/50 rounded-xl transition-colors cursor-pointer" onClick={() => showToast('Opening Vlog_Episode_42_Final.mp4')}>
                  <div className="w-12 h-12 bg-zinc-100 dark:bg-zinc-950 rounded-lg overflow-hidden shrink-0 border border-zinc-200 dark:border-zinc-800">
                    <img src="https://images.unsplash.com/photo-1550745165-9bc0b252726f?w=100&h=100&fit=crop" className="w-full h-full object-cover opacity-80" alt="thumb" />
                  </div>
                  <div>
                    <p className="text-sm font-medium text-zinc-900 dark:text-zinc-100">Vlog_Episode_42_Final.mp4</p>
                    <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1">24 mins ago • Style: Sarcastic</p>
                  </div>
                </div>
                <div className="flex items-center gap-4 p-3 hover:bg-zinc-50 dark:hover:bg-zinc-800/50 rounded-xl transition-colors cursor-pointer" onClick={() => showToast('Opening Q3_Stakeholder_Brief.mov')}>
                  <div className="w-12 h-12 bg-zinc-100 dark:bg-zinc-950 rounded-lg overflow-hidden shrink-0 border border-zinc-200 dark:border-zinc-800">
                    <img src="https://images.unsplash.com/photo-1516321497487-e288fb19713f?w=100&h=100&fit=crop" className="w-full h-full object-cover opacity-80" alt="thumb" />
                  </div>
                  <div>
                    <p className="text-sm font-medium text-zinc-900 dark:text-zinc-100">Q3_Stakeholder_Brief.mov</p>
                    <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1">2 hours ago • Style: Formal</p>
                  </div>
                </div>
              </div>"""

new_list = """              <div className="space-y-4">
                {recentExports.length === 0 ? (
                  <p className="text-sm text-zinc-500 dark:text-zinc-400 italic">No recent exports found.</p>
                ) : (
                  recentExports.slice(0, 5).map((exp) => (
                    <div key={exp.id} className="flex items-center gap-4 p-3 hover:bg-zinc-50 dark:hover:bg-zinc-800/50 rounded-xl transition-colors cursor-pointer" onClick={() => showToast(`Opening ${exp.filename}`)}>
                      <div className="w-12 h-12 bg-zinc-100 dark:bg-zinc-950 rounded-lg overflow-hidden shrink-0 border border-zinc-200 dark:border-zinc-800 flex items-center justify-center">
                        <FileJson className="w-5 h-5 text-zinc-400" />
                      </div>
                      <div>
                        <p className="text-sm font-medium text-zinc-900 dark:text-zinc-100">{exp.filename}</p>
                        <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1">
                          {exp.createdAt ? new Date(exp.createdAt.toMillis()).toLocaleString() : 'Just now'} • Style: {exp.style}
                        </p>
                      </div>
                    </div>
                  ))
                )}
              </div>"""

content = content.replace(old_list, new_list)

with open('src/App.tsx', 'w') as f:
    f.write(content)
