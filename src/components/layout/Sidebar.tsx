import React, { useState } from 'react';
import { useLanguage } from '../../contexts/LanguageContext';
import { Command, Plus, LayoutDashboard, FolderOpen, Settings, Key, HelpCircle, LogOut, LogIn, Lock } from 'lucide-react';

export type ViewState = 'dashboard' | 'library' | 'settings' | 'apikeys' | 'help' | 'profile';

interface SidebarProps {
  currentView: ViewState;
  onNavigate: (view: ViewState) => void;
  onNewProject: () => void;
  onLogout: () => void;
  onLoginClick?: (msg?: string) => void;
  isGuest?: boolean;
  isMobileMenuOpen?: boolean;
  onCloseMenu?: () => void;
}

export function Sidebar({ currentView, onNavigate, onNewProject, onLogout, onLoginClick, isGuest, isMobileMenuOpen, onCloseMenu }: SidebarProps) {
  const [showLogoutModal, setShowLogoutModal] = useState(false);
  const { t } = useLanguage();

  const getNavClass = (view: ViewState) => {
    if (currentView === view) {
      return "flex items-center gap-3 px-3 py-2.5 bg-white dark:bg-zinc-800 text-zinc-900 dark:text-white rounded-lg text-sm font-medium border border-zinc-200 dark:border-zinc-700 shadow-sm transition-colors";
    }
    return "flex items-center gap-3 px-3 py-2.5 text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white hover:bg-white dark:hover:bg-zinc-800 hover:shadow-sm hover:border hover:border-zinc-200 dark:hover:border-zinc-700 rounded-lg text-sm font-medium transition-all border border-transparent";
  };

  return (
    <>
      {/* Mobile Overlay */}
      {isMobileMenuOpen && (
        <div 
          className="fixed inset-0 bg-black/50 backdrop-blur-sm z-40 md:hidden transition-opacity duration-300"
          onClick={onCloseMenu}
        />
      )}
      
      <aside className={`fixed md:static inset-y-0 left-0 z-50 w-64 bg-zinc-50 dark:bg-zinc-950 border-r border-zinc-200 dark:border-zinc-800 flex flex-col h-full shrink-0 transition-transform duration-300 ${isMobileMenuOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0'}`}>
      <div className="p-6 flex items-center gap-3">
        <div className="bg-black dark:bg-white p-2 rounded-xl text-white dark:text-black transition-colors">
          <Command className="w-6 h-6" />
        </div>
        <div className="flex flex-col items-center justify-center">
          <h1 className="font-display font-semibold text-zinc-900 dark:text-white text-lg leading-tight tracking-tight transition-colors">Caption Studio</h1>
          <p className="text-zinc-500 dark:text-zinc-400 text-[11px] uppercase tracking-widest font-mono mt-0.5 transition-colors text-center w-full">{t("sidebar.workspace")}</p>
        </div>
      </div>

      <div className="px-4 mb-6 mt-2">
        <button 
          onClick={onNewProject}
          className="w-full bg-black dark:bg-white hover:bg-zinc-800 dark:hover:bg-zinc-200 text-white dark:text-black rounded-xl py-2.5 flex items-center justify-center gap-2 text-sm font-medium transition-colors shadow-sm"
        >
          <Plus className="w-4 h-4" />{t("sidebar.newProject")}</button>
      </div>

      <nav className="flex-1 px-4 space-y-1">
        <button onClick={() => onNavigate('dashboard')} className={getNavClass('dashboard') + " w-full text-left"}>
          <LayoutDashboard className={`w-4 h-4 ${currentView === 'dashboard' ? 'text-black dark:text-white' : ''}`} />{t("sidebar.dashboard")}</button>
        <button onClick={() => {          if (isGuest && onLoginClick) {            onLoginClick('To access this feature you must log in and sign up first.');          } else {            onNavigate('library');          }        }} className={getNavClass('library') + " w-full text-left"}>
          <FolderOpen className={`w-4 h-4 ${currentView === 'library' ? 'text-black dark:text-white' : ''}`} />{t("sidebar.library")}</button>
        <button onClick={() => onNavigate('settings')} className={getNavClass('settings') + " w-full text-left"}>
          <Settings className={`w-4 h-4 ${currentView === 'settings' ? 'text-black dark:text-white' : ''}`} />{t("sidebar.settings")}</button>
        <button onClick={() => {          if (isGuest && onLoginClick) {            onLoginClick('To access this feature you must log in and sign up first.');          } else {            onNavigate('apikeys');          }        }} className={getNavClass('apikeys') + " w-full text-left flex items-center justify-between"}>
          <div className="flex items-center gap-3"><Key className={`w-4 h-4 ${currentView === 'apikeys' ? 'text-black dark:text-white' : ''}`} />{t("sidebar.apikeys")}</div>
          <Lock className="w-3.5 h-3.5 text-zinc-400" />
        </button>
      </nav>

      <div className="p-4 border-t border-zinc-200 dark:border-zinc-800 space-y-1 transition-colors">
        <button onClick={() => onNavigate('help')} className={getNavClass('help') + " w-full text-left"}>
          <HelpCircle className={`w-4 h-4 ${currentView === 'help' ? 'text-black dark:text-white' : ''}`} />{t("sidebar.help")}</button>
        <button onClick={() => isGuest ? (onLoginClick && onLoginClick()) : setShowLogoutModal(true)} className="w-full text-left flex items-center gap-3 px-3 py-2.5 text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white hover:bg-zinc-100 dark:hover:bg-zinc-800 rounded-lg text-sm font-medium transition-colors border border-transparent">
          {isGuest ? <><LogIn className="w-4 h-4" />{t("sidebar.signIn")}</> : <><LogOut className="w-4 h-4" />{t("sidebar.logout")}</>}
        </button>
      </div>

    </aside>

      {showLogoutModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-[100] animate-in fade-in duration-200">
          <div className="bg-white dark:bg-zinc-900 p-6 rounded-2xl shadow-xl w-full max-w-sm border border-zinc-200 dark:border-zinc-800 m-4">
            <h3 className="text-lg font-semibold text-zinc-900 dark:text-white mb-2">{isGuest ? t("sidebar.signIn") + " / Sign Up" : t("sidebar.confirmLogout")}</h3>
            <p className="text-zinc-500 dark:text-zinc-400 mb-6 text-sm">{isGuest ? t("sidebar.signInMsg") : t("sidebar.logoutMsg")}</p>
            <div className="flex justify-end gap-3">
              <button 
                onClick={() => {
                  setShowLogoutModal(false);
                  onLogout();
                }}
                className="px-4 py-2 text-sm font-medium bg-black dark:bg-white text-white dark:text-black hover:bg-zinc-800 dark:hover:bg-zinc-200 rounded-lg transition-colors"
              >{t("sidebar.confirm")}</button>
              <button 
                onClick={() => setShowLogoutModal(false)}
                className="px-4 py-2 text-sm font-medium text-zinc-600 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800 rounded-lg transition-colors"
              >{t("sidebar.cancel")}</button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
