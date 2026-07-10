import React from 'react';
import { useLanguage } from '../../contexts/LanguageContext';
import { PlayCircle, Cpu, Download, BookOpen, MessageSquare, AlertCircle } from 'lucide-react';

export function HelpView() {
  const { t } = useLanguage();
  return (
    <div className="max-w-4xl animate-in fade-in duration-500 pb-12">
      <h2 className="text-3xl font-display font-semibold text-zinc-900 dark:text-white mb-2">{t('help.title')}</h2>
      <p className="text-zinc-500 dark:text-zinc-400 mb-10 font-serif italic">{t('help.subtitle')}</p>

      {/* Quick Start Guide */}
      <section className="mb-12">
        <h3 className="text-xl font-semibold text-zinc-900 dark:text-white mb-6 flex items-center gap-2">
          <PlayCircle className="w-6 h-6 text-black dark:text-white" /> {t('help.quickStart')}
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="bg-white dark:bg-zinc-900 p-6 rounded-2xl border border-zinc-200 dark:border-zinc-800 shadow-sm relative overflow-hidden transition-colors">
            <div className="absolute top-0 right-0 w-16 h-16 bg-zinc-50 dark:bg-zinc-950 rounded-bl-3xl flex items-center justify-center font-display font-bold text-3xl text-zinc-300 dark:text-zinc-700">1</div>
            <PlayCircle className="w-8 h-8 text-black dark:text-white mb-4 relative z-10" />
            <h4 className="font-semibold text-zinc-900 dark:text-zinc-100 mb-2 relative z-10">{t('help.step1Title')}</h4>
            <p className="text-sm text-zinc-600 dark:text-zinc-400 relative z-10">{t('help.step1Desc')}</p>
          </div>
          <div className="bg-white dark:bg-zinc-900 p-6 rounded-2xl border border-zinc-200 dark:border-zinc-800 shadow-sm relative overflow-hidden transition-colors">
            <div className="absolute top-0 right-0 w-16 h-16 bg-zinc-50 dark:bg-zinc-950 rounded-bl-3xl flex items-center justify-center font-display font-bold text-3xl text-zinc-300 dark:text-zinc-700">2</div>
            <Cpu className="w-8 h-8 text-black dark:text-white mb-4 relative z-10" />
            <h4 className="font-semibold text-zinc-900 dark:text-zinc-100 mb-2 relative z-10">{t('help.step2Title')}</h4>
            <p className="text-sm text-zinc-600 dark:text-zinc-400 relative z-10">{t('help.step2Desc')}</p>
          </div>
          <div className="bg-white dark:bg-zinc-900 p-6 rounded-2xl border border-zinc-200 dark:border-zinc-800 shadow-sm relative overflow-hidden transition-colors">
            <div className="absolute top-0 right-0 w-16 h-16 bg-zinc-50 dark:bg-zinc-950 rounded-bl-3xl flex items-center justify-center font-display font-bold text-3xl text-zinc-300 dark:text-zinc-700">3</div>
            <Download className="w-8 h-8 text-black dark:text-white mb-4 relative z-10" />
            <h4 className="font-semibold text-zinc-900 dark:text-zinc-100 mb-2 relative z-10">{t('help.step3Title')}</h4>
            <p className="text-sm text-zinc-600 dark:text-zinc-400 relative z-10">{t('help.step3Desc')}</p>
          </div>
        </div>
      </section>

      {/* Style Definitions */}
      <section className="mb-12">
        <h3 className="text-xl font-semibold text-zinc-900 dark:text-white mb-6 flex items-center gap-2">
          <MessageSquare className="w-6 h-6 text-black dark:text-white" /> {t('help.styleDefs')}
        </h3>
        <div className="bg-white dark:bg-zinc-900 rounded-2xl border border-zinc-200 dark:border-zinc-800 shadow-sm overflow-hidden transition-colors">
          <div className="grid grid-cols-1 md:grid-cols-2 divide-y md:divide-y-0 md:divide-x divide-zinc-200 dark:divide-zinc-800">
            <div className="p-6">
              <h4 className="font-semibold text-zinc-900 dark:text-zinc-100 uppercase tracking-widest text-sm mb-3">{t('help.formal')}</h4>
              <p className="text-sm text-zinc-600 dark:text-zinc-400">{t('help.formalDesc')}</p>
            </div>
            <div className="p-6">
              <h4 className="font-semibold text-zinc-900 dark:text-zinc-100 uppercase tracking-widest text-sm mb-3">{t('help.sarcastic')}</h4>
              <p className="text-sm text-zinc-600 dark:text-zinc-400">{t('help.sarcasticDesc')}</p>
            </div>
            <div className="p-6 border-t border-zinc-200 dark:border-zinc-800">
              <h4 className="font-semibold text-zinc-900 dark:text-zinc-100 uppercase tracking-widest text-sm mb-3">{t('help.humorousTech')}</h4>
              <p className="text-sm text-zinc-600 dark:text-zinc-400">{t('help.humorousTechDesc')}</p>
            </div>
            <div className="p-6 border-t border-zinc-200 dark:border-zinc-800">
              <h4 className="font-semibold text-zinc-900 dark:text-zinc-100 uppercase tracking-widest text-sm mb-3">{t('help.humorousNonTech')}</h4>
              <p className="text-sm text-zinc-600 dark:text-zinc-400">{t('help.humorousNonTechDesc')}</p>
            </div>
          </div>
        </div>
      </section>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        {/* Common Errors FAQ */}
        <section>
          <h3 className="text-xl font-semibold text-zinc-900 dark:text-white mb-6 flex items-center gap-2">
            <AlertCircle className="w-6 h-6 text-black dark:text-white" /> {t('help.faq')}
          </h3>
          <div className="space-y-4">
            <div className="bg-white dark:bg-zinc-900 p-5 rounded-xl border border-zinc-200 dark:border-zinc-800 transition-colors">
              <h4 className="font-semibold text-zinc-900 dark:text-zinc-100 text-sm mb-1">{t("help.err1Title")}</h4>
              <p className="text-sm text-zinc-600 dark:text-zinc-400">{t('help.err1Desc')}</p>
            </div>
            <div className="bg-white dark:bg-zinc-900 p-5 rounded-xl border border-zinc-200 dark:border-zinc-800 transition-colors">
              <h4 className="font-semibold text-zinc-900 dark:text-zinc-100 text-sm mb-1">{t("help.err2Title")}</h4>
              <p className="text-sm text-zinc-600 dark:text-zinc-400">{t('help.err2Desc')}</p>
            </div>
            <div className="bg-white dark:bg-zinc-900 p-5 rounded-xl border border-zinc-200 dark:border-zinc-800 transition-colors">
              <h4 className="font-semibold text-zinc-900 dark:text-zinc-100 text-sm mb-1">{t("help.err3Title")}</h4>
              <p className="text-sm text-zinc-600 dark:text-zinc-400">{t('help.err3Desc')}</p>
            </div>
          </div>
        </section>

        {/* Documentation Links */}
        <section>
          <h3 className="text-xl font-semibold text-zinc-900 dark:text-white mb-6 flex items-center gap-2">
            <BookOpen className="w-6 h-6 text-black dark:text-white" /> {t('help.externalRes')}
          </h3>
          <div className="space-y-3">
            <a href="#" className="flex items-center justify-between p-4 bg-zinc-50 dark:bg-zinc-950 hover:bg-zinc-100 dark:hover:bg-zinc-800/80 border border-zinc-200 dark:border-zinc-800 rounded-xl transition-colors group">
              <div>
                <h4 className="font-semibold text-zinc-900 dark:text-zinc-100 text-sm">{t('help.res1Title')}</h4>
                <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">{t('help.res1Desc')}</p>
              </div>
              <span className="text-zinc-400 dark:text-zinc-500 group-hover:text-black dark:group-hover:text-white">&rarr;</span>
            </a>
            <a href="#" className="flex items-center justify-between p-4 bg-zinc-50 dark:bg-zinc-950 hover:bg-zinc-100 dark:hover:bg-zinc-800/80 border border-zinc-200 dark:border-zinc-800 rounded-xl transition-colors group">
              <div>
                <h4 className="font-semibold text-zinc-900 dark:text-zinc-100 text-sm">{t('help.res2Title')}</h4>
                <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">{t('help.res2Desc')}</p>
              </div>
              <span className="text-zinc-400 dark:text-zinc-500 group-hover:text-black dark:group-hover:text-white">&rarr;</span>
            </a>
            <a href="#" className="flex items-center justify-between p-4 bg-zinc-50 dark:bg-zinc-950 hover:bg-zinc-100 dark:hover:bg-zinc-800/80 border border-zinc-200 dark:border-zinc-800 rounded-xl transition-colors group">
              <div>
                <h4 className="font-semibold text-zinc-900 dark:text-zinc-100 text-sm">{t('help.res3Title')}</h4>
                <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">{t('help.res3Desc')}</p>
              </div>
              <span className="text-zinc-400 dark:text-zinc-500 group-hover:text-black dark:group-hover:text-white">&rarr;</span>
            </a>
          </div>
        </section>
      </div>
    </div>
  );
}
