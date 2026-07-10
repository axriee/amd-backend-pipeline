import React, { useState } from 'react';
import { User as UserIcon, Shield, History as HistoryIcon } from 'lucide-react';
import { User } from 'firebase/auth';
import { ProfileTab } from './ProfileTab';
import { AccountTab } from './AccountTab';
import { HistoryTab } from './HistoryTab';
import { useLanguage } from '../../contexts/LanguageContext';

export function ProfileView({ showToast, user, onProfileUpdate }: { showToast: (msg: string) => void, user?: User | null, onProfileUpdate?: () => void }) {
  const { t } = useLanguage();
  const [activeTab, setActiveTab] = useState<'profile' | 'account' | 'history'>('profile');

  const tabs = [
    { id: 'profile', label: t('profileView.tabProfile'), icon: UserIcon, description: 'Who you are' },
    { id: 'account', label: t('profileView.tabAccount'), icon: Shield, description: 'Security and billing' },
    { id: 'history', label: t('profileView.tabHistory'), icon: HistoryIcon, description: 'What you\'ve done' },
  ] as const;

  return (
    <div className="max-w-4xl mx-auto animate-in fade-in duration-500 pb-12">
      <div className="mb-8">
        <h2 className="text-3xl font-display font-semibold text-zinc-900 dark:text-white mb-2">{t('profileView.title')}</h2>
        <p className="text-zinc-500 dark:text-zinc-400 font-serif italic">{t('profileView.subtitle')}</p>
      </div>

      <div className="flex flex-wrap gap-2 border-b border-zinc-200 dark:border-zinc-800 mb-8 pb-4">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as typeof activeTab)}
              className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-medium transition-all ${
                isActive 
                  ? 'bg-black dark:bg-white text-white dark:text-black shadow-sm' 
                  : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white hover:bg-zinc-100 dark:hover:bg-zinc-800'
              }`}
            >
              <Icon className="w-4 h-4" />
              {tab.label}
            </button>
          );
        })}
      </div>

      <div className="min-h-[400px]">
        {activeTab === 'profile' && <ProfileTab user={user} showToast={showToast} onProfileUpdate={onProfileUpdate} />}
        {activeTab === 'account' && <AccountTab showToast={showToast} user={user} />}
        {activeTab === 'history' && <HistoryTab showToast={showToast} user={user} />}
      </div>
    </div>
  );
}
