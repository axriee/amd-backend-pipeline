import React, { useState } from 'react';
import { useLanguage } from '../../contexts/LanguageContext';
import { Save, Trash2, Moon, Sun } from 'lucide-react';

export function SettingsView({ showToast }: { showToast: (msg: string) => void }) {
  const { t } = useLanguage();
  const [defaultOutput, setDefaultOutput] = useState(() => {
    if (typeof window !== 'undefined') {
      return localStorage.getItem('defaultOutput') || 'JSON';
    }
    return 'JSON';
  });
  const [modelPreference, setModelPreference] = useState(() => {
    if (typeof window !== 'undefined') {
      return localStorage.getItem('modelPreference') || 'vision';
    }
    return 'vision';
  });
  const [isDarkMode, setIsDarkMode] = useState(() => {
    if (typeof window !== 'undefined') {
      return document.documentElement.classList.contains('dark');
    }
    return false;
  });

  const handleDarkModeToggle = () => {
    setIsDarkMode(!isDarkMode);
    if (!isDarkMode) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  };

  const handleSave = () => {
    localStorage.setItem('defaultOutput', defaultOutput);
    localStorage.setItem('modelPreference', modelPreference);
    showToast(t('settings.savedMsg'));
  };

  const handleClearCache = async () => {
    try {
      const keepKeys = ['defaultOutput', 'modelPreference', 'token', 'user', 'theme'];
      for (let i = localStorage.length - 1; i >= 0; i--) {
        const key = localStorage.key(i);
        if (key && !keepKeys.includes(key)) {
          localStorage.removeItem(key);
        }
      }
      
      sessionStorage.clear();
      
      if ('caches' in window) {
        const cacheNames = await caches.keys();
        await Promise.all(cacheNames.map(name => caches.delete(name)));
      }
      
      showToast(t('settings.cacheCleared'));
    } catch (error) {
      console.error('Failed to clear cache:', error);
      showToast('Error clearing cache');
    }
  };

  return (
    <div className="max-w-3xl animate-in fade-in duration-500">
      <h2 className="text-3xl font-display font-semibold text-zinc-900 dark:text-white mb-2">{t('settings.title')}</h2>
      <p className="text-zinc-500 dark:text-zinc-400 mb-8 font-serif italic">{t('settings.subtitle')}</p>

      <div className="space-y-8">
        {/* Default Output Format */}
        <div className="bg-white dark:bg-zinc-900 p-6 rounded-2xl border border-zinc-200 dark:border-zinc-800 shadow-sm transition-colors duration-300">
          <h3 className="text-lg font-semibold text-zinc-900 dark:text-white mb-4">{t('settings.defaultOutput')}</h3>
          <div className="flex flex-col sm:flex-row gap-4">
            {['JSON', 'TXT', 'SRT'].map((format) => (
              <label key={format} className="flex-1 cursor-pointer">
                <input 
                  type="radio" 
                  name="outputFormat" 
                  value={format} 
                  checked={defaultOutput === format}
                  onChange={(e) => setDefaultOutput(e.target.value)}
                  className="peer sr-only"
                />
                <div className="p-4 border border-zinc-200 dark:border-zinc-700 rounded-xl text-center peer-checked:border-black peer-checked:bg-black dark:peer-checked:bg-white dark:peer-checked:border-white peer-checked:text-white dark:peer-checked:text-black transition-all text-sm font-medium dark:text-zinc-300">
                  {format}
                </div>
              </label>
            ))}
          </div>
        </div>

        {/* Model Preferences */}
        <div className="bg-white dark:bg-zinc-900 p-6 rounded-2xl border border-zinc-200 dark:border-zinc-800 shadow-sm transition-colors duration-300">
          <h3 className="text-lg font-semibold text-zinc-900 dark:text-white mb-4">{t('settings.modelPref')}</h3>
          <div className="space-y-4">
            <label className="flex items-center justify-between p-4 border border-zinc-200 dark:border-zinc-700 rounded-xl cursor-pointer hover:bg-zinc-50 dark:hover:bg-zinc-800/50 transition-colors">
              <div>
                <p className="font-medium text-zinc-900 dark:text-zinc-100">{t('settings.audioPref')}</p>
                <p className="text-sm text-zinc-500 dark:text-zinc-400 mt-1">{t('settings.audioDesc')}</p>
              </div>
              <input 
                type="radio" 
                name="modelPref" 
                value="audio" 
                checked={modelPreference === 'audio'}
                onChange={(e) => setModelPreference(e.target.value)}
                className="w-5 h-5 accent-black dark:accent-white"
              />
            </label>
            <label className="flex items-center justify-between p-4 border border-zinc-200 dark:border-zinc-700 rounded-xl cursor-pointer hover:bg-zinc-50 dark:hover:bg-zinc-800/50 transition-colors">
              <div>
                <p className="font-medium text-zinc-900 dark:text-zinc-100">{t('settings.visionPref')}</p>
                <p className="text-sm text-zinc-500 dark:text-zinc-400 mt-1">{t('settings.visionDesc')}</p>
              </div>
              <input 
                type="radio" 
                name="modelPref" 
                value="vision" 
                checked={modelPreference === 'vision'}
                onChange={(e) => setModelPreference(e.target.value)}
                className="w-5 h-5 accent-black dark:accent-white"
              />
            </label>
            <label className="flex items-center justify-between p-4 border border-zinc-200 dark:border-zinc-700 rounded-xl cursor-pointer hover:bg-zinc-50 dark:hover:bg-zinc-800/50 transition-colors">
              <div>
                <p className="font-medium text-zinc-900 dark:text-zinc-100">{t('settings.hybridPref')}</p>
                <p className="text-sm text-zinc-500 dark:text-zinc-400 mt-1">{t('settings.hybridDesc')}</p>
              </div>
              <input 
                type="radio" 
                name="modelPref" 
                value="hybrid" 
                checked={modelPreference === 'hybrid'}
                onChange={(e) => setModelPreference(e.target.value)}
                className="w-5 h-5 accent-black dark:accent-white"
              />
            </label>
          </div>
        </div>

        {/* Appearance */}
        <div className="bg-white dark:bg-zinc-900 p-6 rounded-2xl border border-zinc-200 dark:border-zinc-800 shadow-sm flex items-center justify-between transition-colors duration-300">
          <div>
            <h3 className="text-lg font-semibold text-zinc-900 dark:text-white">{t('settings.appearance')}</h3>
            <p className="text-sm text-zinc-500 dark:text-zinc-400 mt-1">{t('settings.appearanceDesc')}</p>
          </div>
          <button 
            onClick={handleDarkModeToggle}
            className="w-14 h-8 bg-zinc-200 dark:bg-zinc-700 rounded-full relative transition-colors focus:outline-none"
            style={{ backgroundColor: isDarkMode ? '#3f3f46' : '#e4e4e7' }}
          >
            <div className={`absolute top-1 w-6 h-6 rounded-full bg-white flex items-center justify-center transition-all ${isDarkMode ? 'left-7' : 'left-1'}`}>
              {isDarkMode ? <Moon className="w-3.5 h-3.5 text-zinc-900" /> : <Sun className="w-3.5 h-3.5 text-zinc-400" />}
            </div>
          </button>
        </div>

        {/* Storage Management */}
        <div className="bg-white dark:bg-zinc-900 p-6 rounded-2xl border border-zinc-200 dark:border-zinc-800 shadow-sm transition-colors duration-300">
          <h3 className="text-lg font-semibold text-zinc-900 dark:text-white mb-1">{t('settings.storage')}</h3>
          <p className="text-sm text-zinc-500 dark:text-zinc-400 mb-4">{t('settings.storageDesc')}</p>
          <button 
            onClick={handleClearCache}
            className="flex items-center gap-2 bg-red-50 dark:bg-red-950/30 text-red-600 dark:text-red-400 border border-red-200 dark:border-red-900/50 hover:bg-red-100 dark:hover:bg-red-900/50 px-4 py-2.5 rounded-lg text-sm font-medium transition-colors"
          >
            <Trash2 className="w-4 h-4" /> {t('settings.clearCache')}
          </button>
        </div>

        <div className="pt-4 flex justify-end">
          <button 
            onClick={handleSave}
            className="flex items-center gap-2 bg-black dark:bg-white hover:bg-zinc-800 dark:hover:bg-zinc-200 text-white dark:text-black px-6 py-3 rounded-xl text-sm font-bold tracking-widest uppercase transition-colors shadow-sm"
          >
            <Save className="w-4 h-4" /> {t('settings.savePref')}
          </button>
        </div>
      </div>
    </div>
  );
}
