import React, { useState, useEffect } from 'react';
import { Sidebar, ViewState } from './components/layout/Sidebar';
import { TopHeader } from './components/layout/TopHeader';
import { VideoUpload } from './components/video/VideoUpload';
import { PipelineStatus } from './components/pipeline/PipelineStatus';
import { CaptionGrid } from './components/captions/CaptionGrid';
import { usePipeline } from './hooks/usePipeline';
import { FileJson, AlertTriangle, History, Edit2, RefreshCw } from 'lucide-react';
import { AuthScreen } from './components/auth/AuthScreen';
import { db } from './lib/firebase';
import { collection, addDoc, query, where, onSnapshot, serverTimestamp } from 'firebase/firestore';
import { auth } from './lib/firebase';
import { onAuthStateChanged, User, signOut } from 'firebase/auth';

const LibraryView = React.lazy(() => import('./components/views/LibraryView').then(m => ({ default: m.LibraryView })));
const SettingsView = React.lazy(() => import('./components/views/SettingsView').then(m => ({ default: m.SettingsView })));
const ApiKeysView = React.lazy(() => import('./components/views/ApiKeysView').then(m => ({ default: m.ApiKeysView })));
const HelpView = React.lazy(() => import('./components/views/HelpView').then(m => ({ default: m.HelpView })));
const ProfileView = React.lazy(() => import('./components/views/ProfileView').then(m => ({ default: m.ProfileView })));
import { useLanguage } from './contexts/LanguageContext';
import { useCredits } from './hooks/useCredits';


interface ExportItem {
  id: string;
  filename: string;
  style: string;
  userId: string;
  createdAt: any;
}

export default function App() {
  

  const [currentView, setCurrentView] = useState<ViewState>('dashboard');
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [, setUserUpdateCounter] = useState(0);
  const [recentExports, setRecentExports] = useState<ExportItem[]>([]);
  const [isGuest, setIsGuest] = useState(false);
  const [projectTitle, setProjectTitle] = useState("");
  const [isEditingTitle, setIsEditingTitle] = useState(false);
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [authModalMessage, setAuthModalMessage] = useState<string | undefined>();
  const [activeProjectId, setActiveProjectId] = useState<string | null>(null);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const { credits, fetchCredits } = useCredits(user);
  const { t } = useLanguage();

  const {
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
  } = usePipeline(user, projectTitle || t("app.newProject"));

  const handleGenerate = () => {
    triggerPipeline();
  };

  useEffect(() => {
    if (uiState === 'ERROR' && error && error.includes('Free tier limit reached')) {
      setAuthModalMessage('You have reached your free tier limit. Please log in or sign up to get more credits!');
      setShowAuthModal(true);
    }
  }, [uiState, error]);

  useEffect(() => {
    if (uiState === 'COMPLETE' || uiState === 'ERROR' || uiState === 'IDLE') {
      fetchCredits();
    }
  }, [uiState]);


  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
      setUser(currentUser);
      setAuthLoading(false);
      if (currentUser && currentUser.emailVerified) {
        setShowAuthModal(false); 
        setIsGuest(false);
        setAuthModalMessage(undefined);
      }
    });
    return () => unsubscribe();
  }, []);

  useEffect(() => {
    let interval: NodeJS.Timeout;
    if (user && !user.emailVerified && user.providerData[0]?.providerId === 'password') {
      interval = setInterval(async () => {
        if (auth.currentUser) {
          await auth.currentUser.reload();
          if (auth.currentUser.emailVerified) {
             setUser({ ...auth.currentUser } as User);
             setShowAuthModal(false);
             setIsGuest(false);
             setAuthModalMessage(undefined);
          }
        }
      }, 3000);
    }
    return () => {
      if (interval) clearInterval(interval);
    };
  }, [user]);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3000);
  };

  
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
    }, () => {});

    return () => unsubscribe();
  }, [user, isGuest]);

  const handleLogout = async () => {
    try {
      if (isGuest) {
        setIsGuest(false);
        setAuthModalMessage(undefined);
        resetPipeline();
        setProjectTitle("");
        setCurrentView('dashboard');
        showToast('Logged out successfully');
        return;
      }
      await signOut(auth);
      
      // Destroying the Session
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      setUser(null);
      
      setAuthModalMessage(undefined);
      resetPipeline();
      setProjectTitle("");
      setCurrentView('dashboard');
      showToast('Logged out successfully');
    } catch (error) {
      showToast('Failed to log out');
    }
  };

  const handleLoginSuccess = (apiResponse: any) => {
    if (apiResponse && apiResponse.user) {
      // Caching the Session
      const token = (apiResponse.user as any).accessToken || 'firebase-token';
      const userObj = {
        uid: apiResponse.user.uid,
        email: apiResponse.user.email,
        displayName: apiResponse.user.displayName,
      };
      localStorage.setItem('token', token);
      localStorage.setItem('user', JSON.stringify(userObj));
      setUser(apiResponse.user);
    }
    setShowAuthModal(false);
    showToast('Successfully logged in!');
  };




  if (authLoading) {
    return (
      <div className="min-h-screen bg-zinc-50 flex items-center justify-center">
        <div className="w-8 h-8 border-4 border-zinc-200 border-t-black rounded-full animate-spin"></div>
      </div>
    );
  }

  if (!user && !isGuest) {
    return <AuthScreen message={authModalMessage} onAuthSuccess={handleLoginSuccess} onGuestLogin={() => { setIsGuest(true); showToast('Continuing as guest'); }} />;
  }

  if (user && !user.emailVerified && user.providerData[0]?.providerId === 'password') {
    return (
      <div className="min-h-screen bg-zinc-50 flex items-center justify-center p-4">
        <div className="w-full max-w-md bg-white p-8 rounded-3xl shadow-sm border border-zinc-200 text-center">
          <div className="w-16 h-16 bg-zinc-100 rounded-full flex items-center justify-center mx-auto mb-6">
            <div className="w-8 h-8 border-4 border-zinc-200 border-t-black rounded-full animate-spin"></div>
          </div>
          <h2 className="text-2xl font-display font-semibold mb-4 text-zinc-900">Verify your email</h2>
          <p className="text-zinc-600 mb-8 font-serif italic text-sm">
            We sent a verification link to <strong className="text-black not-italic font-sans">{user.email}</strong>.<br />
            Please check your inbox. This page will automatically update when you verify.
          </p>
          <button 
            onClick={() => auth.signOut()} 
            className="text-sm font-medium text-zinc-500 hover:text-black transition-colors"
          >
            Sign out
          </button>
        </div>
      </div>
    );
  }

  const handleExport = async () => {
    if (!captions) return;
    const outputPref = localStorage.getItem('defaultOutput') || 'JSON';
    
    let exportData: { content: string; mimeType: string; extension: string };
    
    if (outputPref === 'TXT') {
      exportData = {
        content: `Base Caption:\n${captions.base_caption}\n\nFormal:\n${captions.formal}\n\nSarcastic:\n${captions.sarcastic}\n\nTech Humor:\n${captions.humorous_tech}\n\nCasual Humor:\n${captions.humorous_non_tech}`,
        mimeType: 'text/plain',
        extension: 'txt',
      };
    } else if (outputPref === 'SRT') {
      exportData = {
        content: `1\n00:00:00,000 --> 00:00:05,000\n${captions.base_caption}\n\n` +
          `2\n00:00:05,000 --> 00:00:10,000\n${captions.formal}\n\n` +
          `3\n00:00:10,000 --> 00:00:15,000\n${captions.sarcastic}\n\n` +
          `4\n00:00:15,000 --> 00:00:20,000\n${captions.humorous_tech}\n\n` +
          `5\n00:00:20,000 --> 00:00:25,000\n${captions.humorous_non_tech}\n`,
        mimeType: 'text/plain',
        extension: 'srt',
      };
    } else {
      exportData = {
        content: JSON.stringify({ captions }, null, 2),
        mimeType: 'application/json',
        extension: 'json',
      };
    }
    
    const blob = new Blob([exportData.content], { type: exportData.mimeType });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    
    const exportFilename = `${(projectTitle || t("app.newProject")).replace(/\s+/g, '_')}_export.${exportData.extension}`;
    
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
          style: outputPref,
          userId: user.uid,
          createdAt: serverTimestamp()
        });
      } catch (e) {
        console.error('Error saving export to history', e);
      }
    }
  };

  const renderContent = () => {
    if (currentView === 'library') return <LibraryView showToast={showToast} user={user} activeProjectId={activeProjectId} onClearActiveProject={() => setActiveProjectId(null)} />;
    if (currentView === 'settings') return <SettingsView showToast={showToast} />;
    if (currentView === 'apikeys') return <ApiKeysView showToast={showToast} />;
    if (currentView === 'help') return <HelpView />;
    if (currentView === 'profile' && !isGuest) return <ProfileView showToast={showToast} user={user} onProfileUpdate={() => setUserUpdateCounter(c => c + 1)} />;

    return (
      <div className="max-w-7xl mx-auto space-y-10 pb-20">
        {(uiState === 'IDLE' || uiState === 'STAGED') && (
          <div className="animate-in fade-in duration-500">
            <div className="flex items-center gap-3 mb-2 group">
              {isEditingTitle ? (
                <input
                  type="text"
                  value={projectTitle}
                  placeholder={t("app.newProject")}
                  onChange={(e) => setProjectTitle(e.target.value)}
                  onBlur={() => setIsEditingTitle(false)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') setIsEditingTitle(false);
                  }}
                  autoFocus
                  className="text-3xl font-display font-semibold bg-transparent border-b-2 border-black dark:border-white focus:outline-none text-zinc-900 dark:text-white px-0 py-0"
                />
              ) : (
                <>
                  <h2 
                    className="text-3xl font-display font-semibold text-zinc-900 dark:text-white cursor-pointer hover:text-black dark:hover:text-zinc-200 transition-colors"
                    onClick={() => setIsEditingTitle(true)}
                  >
                    {projectTitle || t("app.newProject")}
                  </h2>
                  <button 
                    onClick={() => setIsEditingTitle(true)}
                    className="text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-300 opacity-0 group-hover:opacity-100 transition-all"
                  >
                    <Edit2 className="w-5 h-5" />
                  </button>
                </>
              )}
            </div>
            <p className="text-zinc-500 dark:text-zinc-400 mb-8 font-serif italic">{t("app.uploadVideo")}</p>
            <VideoUpload 
              onValidFile={stageVideo} 
              stagedFile={videoFile} 
              onGenerate={handleGenerate} 
              onClearFile={resetPipeline} 
              disabled={credits ? credits.max - credits.used <= 0 : false}
              disabledMessage=""
            />
          </div>
        )}

        {(uiState === 'PROCESSING' || uiState === 'COMPLETE') && (
          <PipelineStatus currentStage={currentStage} uiState={uiState} />
        )}

        {uiState === 'COMPLETE' && captions && (
          <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-700">
            <div className="flex items-center justify-between">
              <h3 className="text-2xl font-display font-semibold text-zinc-900 dark:text-white">{t("app.styleSamples")}</h3>
              <button 
                className="flex items-center gap-2 bg-zinc-100 dark:bg-zinc-800 hover:bg-zinc-200 dark:hover:bg-zinc-700 text-zinc-900 dark:text-zinc-100 px-4 py-2 rounded-lg text-sm font-medium transition-colors shadow-sm"
                onClick={handleGenerate}
              >
                <RefreshCw className="w-4 h-4" /> {t("app.regenerate")}</button>
            </div>
            <CaptionGrid captions={captions} onUpdateCaption={updateSingleCaption} onRegenerateCaption={regenerateCaption} />
          </div>
        )}

        {uiState === 'ERROR' && (
          <div className="w-full max-w-2xl mx-auto p-8 bg-red-50 border border-red-200 flex flex-col items-center text-center gap-4 rounded-xl mt-16 shadow-sm">
            <AlertTriangle className="w-8 h-8 text-red-500" />
            <div>
              <h3 className="text-sm font-semibold text-red-600 uppercase tracking-widest mb-2">{t("app.pipelineError")}</h3>
              <p className="text-sm text-red-500 font-sans">{error}</p>
            </div>
            <button
              onClick={resetPipeline}
              className="mt-4 text-xs font-mono uppercase tracking-widest text-red-600 hover:text-red-700 underline underline-offset-4"
            >{t("app.tryAgain")}</button>
          </div>
        )}

        {/* Bottom Export Area */}
        {uiState === 'COMPLETE' && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 pt-8 mt-12 border-t border-zinc-200 dark:border-zinc-800 transition-colors">
            <div className="col-span-2 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl p-6 shadow-sm transition-colors">
              <div className="flex items-center justify-between mb-6">
                <h4 className="text-zinc-900 dark:text-zinc-100 font-display font-semibold text-lg flex items-center gap-2">
                  <History className="w-5 h-5 text-zinc-500 dark:text-zinc-400" /> {t("app.recentExports")}</h4>
                <button 
                  onClick={handleExport}
                  className="flex items-center gap-2 bg-black dark:bg-white hover:bg-zinc-800 dark:hover:bg-zinc-200 text-white dark:text-black px-5 py-2.5 rounded-lg text-xs font-medium transition-colors shadow-sm"
                >
                  <FileJson className="w-4 h-4" /> {t("app.exportJson")}</button>
              </div>
              <div className="space-y-4">
                {recentExports.length === 0 ? (
                  <p className="text-sm text-zinc-500 dark:text-zinc-400 italic">{t("app.noExports")}</p>
                ) : (
                  recentExports.slice(0, 5).map((exp) => (
                    <div key={exp.id} className="flex items-center gap-4 p-3 hover:bg-zinc-50 dark:hover:bg-zinc-800/50 rounded-xl transition-colors cursor-pointer" onClick={() => showToast(`Opening ${exp.filename}`)}>
                      <div className="w-12 h-12 bg-zinc-100 dark:bg-zinc-950 rounded-lg overflow-hidden shrink-0 border border-zinc-200 dark:border-zinc-800 flex items-center justify-center">
                        <FileJson className="w-5 h-5 text-zinc-400" />
                      </div>
                      <div>
                        <p className="text-sm font-medium text-zinc-900 dark:text-zinc-100">{exp.filename}</p>
                        <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1">
                          {exp.createdAt ? new Date(exp.createdAt.toMillis()).toLocaleString() : t("app.justNow")} • Style: {exp.style}
                        </p>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>

            <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl p-6 flex flex-col shadow-sm transition-colors">
              <h4 className="text-zinc-900 dark:text-zinc-100 font-display font-semibold text-lg mb-1">{t("app.usageLimits")}</h4>
              <p className="text-xs text-zinc-500 dark:text-zinc-400 mb-6 font-serif italic">{t("app.dailyCredits")}</p>
              
              <div className="space-y-5 flex-1">
                <div>
                  <div className="flex justify-between text-xs mb-2">
                    <span className="text-zinc-600 dark:text-zinc-400 font-medium">{t("app.aiCredits")}</span>
                    <span className="text-zinc-500 dark:text-zinc-500 font-mono">{credits?.max - (credits?.used || 0)} / {credits?.max || 50}</span>
                  </div>
                  <div className="h-1.5 w-full bg-zinc-100 dark:bg-zinc-800 rounded-full overflow-hidden">
                    <div className="h-full bg-black dark:bg-white rounded-full transition-all duration-500" style={{ width: `${Math.max(0, Math.min(100, ((credits?.used || 0) / (credits?.max || 50)) * 100))}%` }}></div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}
        
      </div>
    );
  };

  return (
    <div className="flex h-screen bg-zinc-50 dark:bg-zinc-950 text-zinc-600 dark:text-zinc-400 font-sans overflow-hidden transition-colors duration-300">
      <Sidebar isGuest={isGuest} 
        currentView={currentView}
        onNavigate={(view) => {
          setCurrentView(view);
          setIsMobileMenuOpen(false); // Auto close menu on navigation
        }}
        onNewProject={() => {
          setCurrentView('dashboard');
          resetPipeline();
          setProjectTitle("");
          setIsEditingTitle(false);
          setIsMobileMenuOpen(false);
        }}
        onLogout={handleLogout} onLoginClick={(msg) => { setAuthModalMessage(msg); setShowAuthModal(true); setIsMobileMenuOpen(false); }}
        isMobileMenuOpen={isMobileMenuOpen}
        onCloseMenu={() => setIsMobileMenuOpen(false)}
      />
      
      <div className="flex-1 flex flex-col overflow-hidden relative">
        <TopHeader 
          showToast={showToast} 
          user={user} 
          isGuest={isGuest} 
          onProfileClick={() => setCurrentView("profile")} 
          onLoginClick={(msg) => { setAuthModalMessage(msg); setShowAuthModal(true); }} 
          credits={credits} 
          onNotificationClick={(projectId) => {
            if (projectId) {
              setCurrentView('library');
              setActiveProjectId(projectId);
            }
          }}
          onOpenMenu={() => setIsMobileMenuOpen(true)}
        />
        
        <main className="flex-1 overflow-y-auto p-8 lg:p-12 custom-scrollbar relative">
          <React.Suspense fallback={<div className="flex-1 flex items-center justify-center p-12 w-full h-full"><div className="w-8 h-8 border-4 border-zinc-900 dark:border-white border-t-transparent rounded-full animate-spin"></div></div>}>
            {renderContent()}
          </React.Suspense>
        </main>

        {/* Toast Notification */}
        {toastMessage && (
          <div className="absolute bottom-6 right-6 bg-black dark:bg-white text-white dark:text-black px-6 py-3 rounded-xl shadow-lg border border-zinc-800 dark:border-zinc-200 animate-in slide-in-from-bottom-5 fade-in duration-300">
            <p className="text-sm font-medium">{toastMessage}</p>
          </div>
        )}
      </div>
      {showAuthModal && (
        <AuthScreen message={authModalMessage} 
          onAuthSuccess={handleLoginSuccess} 
          onGuestLogin={() => setShowAuthModal(false)}
          isModal={true}
          onClose={() => { setShowAuthModal(false); setAuthModalMessage(undefined); }}
        />
      )}
    </div>
  );
}
