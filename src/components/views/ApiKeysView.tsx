import React from 'react';
import { useLanguage } from '../../contexts/LanguageContext';
import { Lock } from 'lucide-react';

export function ApiKeysView({ showToast }: { showToast: (msg: string) => void }) {
  const { t } = useLanguage();

  return (
    <div className="max-w-3xl animate-in fade-in duration-500">
      <h2 className="text-3xl font-display font-semibold text-zinc-900 dark:text-white mb-2">{t('apikeys.title')}</h2>
      <p className="text-zinc-500 dark:text-zinc-400 mb-8 font-serif italic">{t('apikeys.subtitle')}</p>

      <div className="flex flex-col items-center justify-center p-12 bg-zinc-50 dark:bg-zinc-900/50 border border-zinc-200 dark:border-zinc-800 rounded-2xl text-center">
        <div className="w-16 h-16 bg-zinc-200 dark:bg-zinc-800 rounded-full flex items-center justify-center mb-6">
          <Lock className="w-8 h-8 text-zinc-500 dark:text-zinc-400" />
        </div>
        <h3 className="text-xl font-semibold text-zinc-900 dark:text-white mb-2">{t('apikeys.featureLockedTitle') || 'Feature Locked'}</h3>
        <p className="text-zinc-500 dark:text-zinc-400 max-w-md mx-auto">
          {t('apikeys.featureLockedDesc') || 'The ability to add custom API keys for external providers is currently under development. This feature will be available in a future update.'}
        </p>
      </div>
    </div>
  );
}
