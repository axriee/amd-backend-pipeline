import React, { useState, useEffect } from 'react';
import { Activity, Clock, Filter, AlertCircle, CheckCircle2, Search } from 'lucide-react';
import { db } from '../../lib/firebase';
import { collection, query, where, getDocs, orderBy, limit, onSnapshot } from 'firebase/firestore';
import { User } from 'firebase/auth';
import { useCredits } from '../../hooks/useCredits';
import { useLanguage } from '../../contexts/LanguageContext';
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer
} from 'recharts';

interface LogItem {
  id: string;
  dateStr: string;
  timeStr: string;
  timestamp: number;
  action: string;
  status: string;
  type: string;
}

export function HistoryTab({ showToast, user }: { showToast: (msg: string) => void, user?: User | null }) {
  const { t } = useLanguage();
  const [filter, setFilter] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [historyLogs, setHistoryLogs] = useState<LogItem[]>([]);
  const { credits } = useCredits(user);

  useEffect(() => {
    if (!user) {
      setHistoryLogs([]);
      return;
    }

    let currentProjects: LogItem[] = [];
    let currentExports: LogItem[] = [];

    const updateLogs = () => {
      const logs = [...currentProjects, ...currentExports];
      logs.sort((a, b) => b.timestamp - a.timestamp);
      setHistoryLogs(logs);
    };

    // Fetch projects in real-time
    const projectsRef = collection(db, 'projects');
    const projectsQuery = query(projectsRef, where('userId', '==', user.uid));
    const unsubProjects = onSnapshot(projectsQuery, (snapshot) => {
      const logs: LogItem[] = [];
      snapshot.forEach(doc => {
        const data = doc.data();
        if (data.createdAt) {
          const date = data.createdAt.toDate();
          logs.push({
            id: doc.id,
            timestamp: date.getTime(),
            dateStr: date.toLocaleDateString(),
            timeStr: date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
            action: `${t('history.generatedProject')} ${data.title || t('history.untitled')}`,
            status: data.status === 'Error' ? 'error' : 'success',
            type: 'Generate'
          });
        }
      });
      currentProjects = logs;
      updateLogs();
    }, () => {});

    // Fetch exports in real-time
    const exportsRef = collection(db, 'exports');
    const exportsQuery = query(exportsRef, where('userId', '==', user.uid));
    const unsubExports = onSnapshot(exportsQuery, (snapshot) => {
      const logs: LogItem[] = [];
      snapshot.forEach(doc => {
        const data = doc.data();
        if (data.createdAt) {
          const date = data.createdAt.toDate();
          logs.push({
            id: doc.id,
            timestamp: date.getTime(),
            dateStr: date.toLocaleDateString(),
            timeStr: date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
            action: `${t('history.exported')} ${data.style || t('history.captions')} ${t('history.for')} ${data.filename}`,
            status: 'success',
            type: 'Export'
          });
        }
      });
      currentExports = logs;
      updateLogs();
    }, () => {});

    return () => {
      unsubProjects();
      unsubExports();
    };
  }, [user, t]);

  const filteredLogs = historyLogs.filter(log => {
    if (filter !== 'All' && log.type !== filter && log.status !== filter.toLowerCase()) return false;
    if (searchQuery && !log.action.toLowerCase().includes(searchQuery.toLowerCase())) return false;
    return true;
  });

  // Prepare graph data
  const chartDataMap = new Map<string, number>();
  
  // Initialize last 7 days with 0
  for (let i = 6; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    chartDataMap.set(d.toLocaleDateString(), 0);
  }

  historyLogs.forEach(log => {
    if (chartDataMap.has(log.dateStr)) {
      chartDataMap.set(log.dateStr, chartDataMap.get(log.dateStr)! + 1);
    }
  });

  const chartData = Array.from(chartDataMap.entries()).map(([date, count]) => ({
    date: date.split('/').slice(0, 2).join('/'),
    activity: count
  }));

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      {/* Usage Metrics */}
      <div className="bg-white dark:bg-zinc-900 p-6 rounded-2xl border border-zinc-200 dark:border-zinc-800 shadow-sm transition-colors duration-300">
        <h3 className="text-lg font-medium text-zinc-900 dark:text-white mb-6 flex items-center gap-2">
          <Activity className="w-5 h-5 text-zinc-400" />
          {t('history.usageMetrics') || 'Usage Metrics'}
        </h3>
        
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          <div>
            <div className="flex justify-between text-sm mb-2">
              <span className="text-zinc-600 dark:text-zinc-400 font-medium">{t('history.realTimeCredits')}</span>
              <span className="text-zinc-900 dark:text-white font-mono">{credits.max - credits.used} / {credits.max} {t('history.left')}</span>
            </div>
            <div className="h-2 w-full bg-zinc-100 dark:bg-zinc-800 rounded-full overflow-hidden">
              <div className="h-full bg-black dark:bg-white rounded-full transition-all duration-1000" style={{ width: `${Math.max(0, Math.min(100, ((credits.used) / credits.max) * 100))}%` }}></div>
            </div>
          </div>
          
          <div className="h-32 -mt-4">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--chart-grid)" />
                <XAxis dataKey="date" fontSize={10} tickLine={false} axisLine={false} stroke="var(--chart-text)" />
                <YAxis fontSize={10} tickLine={false} axisLine={false} allowDecimals={false} stroke="var(--chart-text)" />
                <Tooltip 
                  contentStyle={{ borderRadius: '8px', border: '1px solid var(--chart-tooltip-border)', fontSize: '12px', backgroundColor: 'var(--chart-tooltip-bg)' }} 
                  labelStyle={{ fontWeight: 'bold', color: 'var(--chart-tooltip-text)' }}
                  itemStyle={{ color: 'var(--chart-tooltip-text)' }}
                />
                <Line type="monotone" dataKey="activity" stroke="var(--chart-line)" strokeWidth={2} dot={{ r: 3, fill: 'var(--chart-line)', stroke: 'var(--chart-line)' }} activeDot={{ r: 5, fill: 'var(--chart-line)', stroke: 'var(--chart-line)' }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Activity Log */}
      <div className="bg-white dark:bg-zinc-900 rounded-2xl border border-zinc-200 dark:border-zinc-800 shadow-sm transition-colors duration-300 overflow-hidden">
        <div className="p-6 border-b border-zinc-200 dark:border-zinc-800 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <h3 className="text-lg font-medium text-zinc-900 dark:text-white flex items-center gap-2">
            <Clock className="w-5 h-5 text-zinc-400" />
            {t('history.activityLog')}
          </h3>
          
          <div className="flex items-center gap-3">
            <div className="relative">
              <Search className="w-4 h-4 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input 
                type="text" 
                placeholder={t("history.searchLogs")} 
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full sm:w-48 pl-9 pr-4 py-2 bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-lg text-sm text-zinc-900 dark:text-white focus:outline-none focus:border-black dark:focus:border-white transition-colors"
              />
            </div>
            <select 
              value={filter}
              onChange={(e) => setFilter(e.target.value)}
              className="px-3 py-2 bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-lg text-sm text-zinc-900 dark:text-white focus:outline-none focus:border-black dark:focus:border-white transition-colors appearance-none pr-8 relative"
              style={{ backgroundImage: 'url("data:image/svg+xml,%3csvg xmlns=\'http://www.w3.org/2000/svg\' fill=\'none\' viewBox=\'0 0 20 20\'%3e%3cpath stroke=\'%236b7280\' stroke-linecap=\'round\' stroke-linejoin=\'round\' stroke-width=\'1.5\' d=\'M6 8l4 4 4-4\'/%3e%3c/svg%3e")', backgroundPosition: 'right 0.5rem center', backgroundRepeat: 'no-repeat', backgroundSize: '1.2em 1.2em' }}
            >
              <option value="All">{t('history.allActivity')}</option>
              <option value="Generate">{t('history.generations')}</option>
              <option value="Upload">{t('history.uploads')}</option>
              <option value="Export">{t('history.exports')}</option>
              <option value="error">{t('history.errors')}</option>
            </select>
          </div>
        </div>
        
        <div className="divide-y divide-zinc-100 dark:divide-zinc-800 max-h-[400px] overflow-y-auto">
          {filteredLogs.map((log) => (
            <div key={log.id} className="p-4 sm:px-6 hover:bg-zinc-50 dark:hover:bg-zinc-800/30 transition-colors flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div className="flex items-start gap-4">
                <div className="mt-0.5">
                  {log.status === 'success' ? (
                    <CheckCircle2 className="w-5 h-5 text-zinc-400 dark:text-zinc-500" />
                  ) : (
                    <AlertCircle className="w-5 h-5 text-red-500" />
                  )}
                </div>
                <div>
                  <p className={`text-sm font-medium ${log.status === 'error' ? 'text-red-600 dark:text-red-400' : 'text-zinc-900 dark:text-zinc-100'}`}>
                    {log.action}
                  </p>
                  <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1 flex items-center gap-2">
                    <span>{log.dateStr} at {log.timeStr}</span>
                    <span className="w-1 h-1 rounded-full bg-zinc-300 dark:bg-zinc-700"></span>
                    <span>{log.type}</span>
                  </p>
                </div>
              </div>
            </div>
          ))}
          {filteredLogs.length === 0 && (
            <div className="p-8 text-center text-zinc-500 dark:text-zinc-400 text-sm">
              {t('history.noLogs')}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
