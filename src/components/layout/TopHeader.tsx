import React, { useState, useEffect, useRef } from 'react';
import { useLanguage } from '../../contexts/LanguageContext';
import { Search, Bell, User as UserIcon, X, Menu } from 'lucide-react';
import { User } from 'firebase/auth';
import { doc, onSnapshot, collection, query, where, orderBy, deleteDoc, updateDoc } from 'firebase/firestore';
import { db } from '../../lib/firebase';

interface Notification {
  id: string;
  title: string;
  message: string;
  type: string;
  projectId?: string;
  read: boolean;
  createdAtRaw?: number;
}

export function TopHeader({ showToast, user, isGuest, onProfileClick, onLoginClick, credits, onNotificationClick, onOpenMenu }: { showToast: (msg: string) => void, user?: User | null, isGuest?: boolean, onProfileClick?: () => void, onLoginClick?: (msg?: string) => void, credits?: any, onNotificationClick?: (projectId?: string) => void, onOpenMenu?: () => void }) {
  const { t } = useLanguage();
  const [photoURL, setPhotoURL] = useState<string | null>(user?.photoURL || null);
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [showNotifications, setShowNotifications] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState<any[]>([]);
  const [showSearchResults, setShowSearchResults] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const searchDropdownRef = useRef<HTMLDivElement>(null);
  const [selectedNotifs, setSelectedNotifs] = useState<Set<string>>(new Set());
  const longPressTimer = useRef<NodeJS.Timeout | null>(null);
  const longPressFired = useRef<boolean>(false);

  useEffect(() => {
    if (user && !isGuest && searchQuery.trim().length > 0) {
      const q = query(collection(db, 'projects'), where('userId', '==', user.uid));
      const unsubscribeSearch = onSnapshot(q, (snapshot) => {
        const results: any[] = [];
        const lowerQuery = searchQuery.toLowerCase();
        snapshot.forEach((doc) => {
          const data = doc.data();
          if (data.title && data.title.toLowerCase().includes(lowerQuery) && data.status === 'Completed' && !data.isDeleted) {
            results.push({ id: doc.id, ...data });
          }
        });
        setSearchResults(results);
        setShowSearchResults(true);
      }, () => {});
      return () => unsubscribeSearch();
    } else {
      setSearchResults([]);
      setShowSearchResults(false);
    }
  }, [searchQuery, user, isGuest]);

  useEffect(() => {
    if (user && !isGuest) {
      const unsubscribeUser = onSnapshot(doc(db, 'users', user.uid), (doc) => {
        if (doc.exists() && doc.data().photoURL) {
          setPhotoURL(doc.data().photoURL);
        } else {
          setPhotoURL(user.photoURL || null);
        }
      }, () => {});
      
      const q = query(collection(db, 'notifications'), where('userId', '==', user.uid));
      const unsubscribeNotifs = onSnapshot(q, (snapshot) => {
        const notifs: Notification[] = [];
        snapshot.forEach((doc) => {
          const data = doc.data();
          notifs.push({
            id: doc.id,
            title: data.title,
            message: data.message,
            type: data.type,
            projectId: data.projectId,
            read: data.read,
            createdAtRaw: data.createdAt ? data.createdAt.toMillis() : Date.now()
          });
        });
        
        notifs.sort((a, b) => (b.createdAtRaw || 0) - (a.createdAtRaw || 0));
        
        if (notifs.length > 10) {
          const toDelete = notifs.slice(10);
          toDelete.forEach(n => {
            deleteDoc(doc(collection(db, 'notifications'), n.id)).catch(e => console.error(e));
          });
          setNotifications(notifs.slice(0, 10));
        } else {
          setNotifications(notifs);
        }
      }, () => {});
      
      return () => {
        unsubscribeUser();
        unsubscribeNotifs();
      };
    }
  }, [user, isGuest]);
  
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setShowNotifications(false);
      }
      if (searchDropdownRef.current && !searchDropdownRef.current.contains(event.target as Node)) {
        setShowSearchResults(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const unreadCount = notifications.filter(n => !n.read).length;

  return (
    <header className="h-20 border-b border-zinc-200 dark:border-zinc-800 flex items-center justify-between px-4 md:px-8 bg-zinc-50 dark:bg-zinc-950 shrink-0 transition-colors duration-300 gap-4">
      <div className="flex items-center gap-2 md:gap-4 flex-1">
        <button 
          onClick={onOpenMenu}
          className="md:hidden p-2 -ml-2 text-zinc-600 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-800 rounded-lg transition-colors shrink-0"
          aria-label="Open menu"
        >
          <Menu className="w-6 h-6" />
        </button>

        <div className="relative w-full max-w-sm" ref={searchDropdownRef}>
        <Search className="w-4 h-4 absolute left-4 top-1/2 -translate-y-1/2 text-zinc-400 dark:text-zinc-500" />
        <input 
          type="text" 
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder={t("header.search")} 
          className="w-full bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-full py-2.5 pl-11 pr-4 text-sm text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-400 dark:placeholder:text-zinc-500 focus:outline-none focus:border-black dark:focus:border-white focus:ring-1 focus:ring-black dark:focus:ring-white transition-colors shadow-sm"
          onFocus={() => { if (searchQuery.trim().length > 0) setShowSearchResults(true); }}
        />
        {showSearchResults && (
          <div className="absolute top-full left-0 mt-2 w-full bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl shadow-lg z-50 overflow-hidden">
            <div className="max-h-80 overflow-y-auto">
              {searchResults.length === 0 ? (
                <div className="p-4 text-center text-sm text-zinc-500 dark:text-zinc-400">No projects found.</div>
              ) : (
                searchResults.map(project => (
                  <div 
                    key={project.id}
                    className="p-3 border-b border-zinc-100 dark:border-zinc-800/50 hover:bg-zinc-50 dark:hover:bg-zinc-800 cursor-pointer flex items-center gap-3 transition-colors"
                    onClick={() => {
                      setShowSearchResults(false);
                      setSearchQuery("");
                      if (onNotificationClick) {
                        onNotificationClick(project.id);
                      }
                    }}
                  >
                    <div className="w-10 h-10 rounded overflow-hidden bg-zinc-100 dark:bg-zinc-800 flex-shrink-0">
                       <img src={project.thumbnail || 'https://images.unsplash.com/photo-1550745165-9bc0b252726f?w=100&h=100&fit=crop'} alt={project.title} loading="lazy" className="w-full h-full object-cover" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-zinc-900 dark:text-white truncate">{project.title}</p>
                      <p className="text-xs text-zinc-500 dark:text-zinc-400 truncate">
                        {project.createdAt ? new Date(project.createdAt.toMillis()).toLocaleDateString() : ''}
                      </p>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        )}
      </div>
      </div>
      
      <div className="flex items-center gap-6">
        {!isGuest && (
          <div className="relative" ref={dropdownRef}>
            <button className="text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white relative transition-colors cursor-pointer" onClick={() => setShowNotifications(!showNotifications)}>
              <Bell className="w-5 h-5" />
              {unreadCount > 0 && (
                <span className="absolute top-0 right-0 w-2 h-2 bg-black dark:bg-white rounded-full border-2 border-zinc-50 dark:border-zinc-950 transition-colors duration-300"></span>
              )}
            </button>
            
            {showNotifications && (
              <div className="absolute top-full right-0 mt-4 w-80 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl shadow-lg z-50 overflow-hidden flex flex-col">
                <div className="p-4 border-b border-zinc-200 dark:border-zinc-800 flex items-center justify-between">
                  <h3 className="font-semibold text-zinc-900 dark:text-white">{t('notif.title')}</h3>
                  {notifications.length > 0 && (
                    <div className="flex gap-2">
                      {selectedNotifs.size > 0 ? (
                        <button 
                          className="text-xs text-red-600 hover:text-red-700 font-medium"
                          onClick={async () => {
                            const toDelete = Array.from(selectedNotifs);
                            for (const id of toDelete) {
                              await deleteDoc(doc(collection(db, 'notifications'), id)).catch(e => console.error(e));
                            }
                            setSelectedNotifs(new Set());
                          }}
                        >
                          {t('notif.deleteSelected')}
                        </button>
                      ) : (
                        <button 
                          className="text-xs text-zinc-500 hover:text-zinc-700 dark:hover:text-zinc-300 font-medium"
                          onClick={async () => {
                            for (const n of notifications) {
                              await deleteDoc(doc(collection(db, 'notifications'), n.id)).catch(e => console.error(e));
                            }
                          }}
                        >
                          {t('notif.clearAll')}
                        </button>
                      )}
                    </div>
                  )}
                </div>
                <div className="max-h-96 overflow-y-auto">
                  {notifications.length === 0 ? (
                    <div className="p-4 text-center text-zinc-500 dark:text-zinc-400 text-sm">{t('notif.empty')}</div>
                  ) : (
                    notifications.map(notif => {
                      const isSelectionMode = selectedNotifs.size > 0;
                      return (
                      <div 
                        key={notif.id} 
                        className={`p-4 border-b border-zinc-100 dark:border-zinc-800/50 hover:bg-zinc-50 dark:hover:bg-zinc-800 transition-colors flex items-start gap-3 select-none cursor-pointer ${!notif.read ? 'bg-zinc-50/50 dark:bg-zinc-800/20' : ''} ${selectedNotifs.has(notif.id) ? 'bg-zinc-100 dark:bg-zinc-800' : ''}`}
                        onPointerDown={() => {
                          longPressFired.current = false;
                          if (!isSelectionMode) {
                            longPressTimer.current = setTimeout(() => {
                              longPressFired.current = true;
                              setSelectedNotifs(new Set([notif.id]));
                            }, 300);
                          }
                        }}
                        onPointerUp={() => {
                          if (longPressTimer.current) clearTimeout(longPressTimer.current);
                        }}
                        onPointerLeave={() => {
                          if (longPressTimer.current) clearTimeout(longPressTimer.current);
                        }}
                        onContextMenu={(e) => {
                          if (longPressTimer.current) {
                            clearTimeout(longPressTimer.current);
                          }
                          if (window.matchMedia('(pointer: coarse)').matches) {
                            e.preventDefault();
                          }
                        }}
                        onClick={async () => {
                          if (longPressFired.current) {
                            longPressFired.current = false;
                            return;
                          }
                          if (isSelectionMode) {
                            const newSet = new Set(selectedNotifs);
                            if (newSet.has(notif.id)) newSet.delete(notif.id);
                            else newSet.add(notif.id);
                            setSelectedNotifs(newSet);
                            return;
                          }
                          
                          setShowNotifications(false);
                          if (!notif.read) {
                            await updateDoc(doc(db, 'notifications', notif.id), { read: true }).catch(err => console.error(err));
                          }
                          if (notif.projectId && onNotificationClick) {
                            onNotificationClick(notif.projectId);
                          }
                        }}
                      >
                        {isSelectionMode && (
                          <input 
                            type="checkbox" 
                            className="mt-1 shrink-0 pointer-events-none"
                            checked={selectedNotifs.has(notif.id)}
                            readOnly
                          />
                        )}
                        <div className="flex-grow">
                          <h4 className="font-medium text-sm text-zinc-900 dark:text-white mb-1">
                            {notif.type === 'WELCOME' ? t('notif.welcomeTitle') : 
                             notif.type === 'SECURITY' ? t('notif.securityTitle') : 
                             notif.type === 'PROJECT_COMPLETED' ? t('notif.projectCompletedTitle') : 
                             notif.title}
                          </h4>
                          <p className="text-xs text-zinc-600 dark:text-zinc-400">
                            {notif.type === 'WELCOME' ? t('notif.welcomeMessage') : 
                             notif.type === 'SECURITY' ? t('notif.securityMessage') : 
                             notif.type === 'PROJECT_COMPLETED' ? (() => {
                               const match = notif.message.match(/Your project "([^"]+)"/);
                               if (match && match[1]) {
                                 return t('notif.projectCompletedMessage').replace('{project}', match[1]);
                               }
                               return t('notif.projectCompletedMessageGeneric');
                             })() : 
                             notif.message}
                          </p>
                        </div>
                      </div>
                    )})
                  )}
                </div>
              </div>
            )}
          </div>
        )}
        <div className="flex items-center gap-2 px-3 py-1.5 bg-zinc-100 dark:bg-zinc-900 rounded-full border border-zinc-200 dark:border-zinc-800 text-sm font-medium text-zinc-700 dark:text-zinc-300">
          <span className="w-2 h-2 rounded-full bg-black dark:bg-white animate-pulse"></span>
          {credits ? Math.max(0, credits.max - credits.used) : (isGuest ? 50 : 50)} {t("header.credits")}
        </div>
        <button className="w-8 h-8 rounded-full bg-zinc-200 dark:bg-zinc-800 overflow-hidden ml-2 border border-zinc-300 dark:border-zinc-700 hover:opacity-80 transition-opacity cursor-pointer" onClick={() => {          if (isGuest) {            if (onLoginClick) onLoginClick('To access this feature you must log in and sign up first.'); else showToast('Please sign in to access your profile.');          } else if (onProfileClick) {            onProfileClick();          }        }}>
          {isGuest ? <div className="w-full h-full flex items-center justify-center bg-zinc-200 dark:bg-zinc-800 text-zinc-500 dark:text-zinc-400"><UserIcon className="w-4 h-4" /></div> : <img src={photoURL || `https://ui-avatars.com/api/?name=${user?.email || 'User'}&background=random`} alt="Profile" loading="lazy" className="w-full h-full object-cover" />}
        </button>
      </div>
    </header>
  );
}
