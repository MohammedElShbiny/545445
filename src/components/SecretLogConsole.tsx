import React, { useState, useEffect, useRef } from 'react';
import { secretLogger, LogEntry } from '../lib/secretLogger';
import { sendEncryptedApiCall } from '../lib/secureApi';
import { Terminal, Bug, Play, Trash2, Copy, Download, RefreshCw, Check, X, Search, Filter, ShieldAlert, ArrowUpRight, ChevronDown, ChevronUp } from 'lucide-react';

interface SecretLogConsoleProps {
  language: 'en' | 'ar';
  userName: string;
  isOpen: boolean;
  onClose: () => void;
}

export const SecretLogConsole: React.FC<SecretLogConsoleProps> = ({
  language,
  userName,
  isOpen,
  onClose,
}) => {
  const [logs, setLogs] = useState<LogEntry[]>([]);
  const [filterType, setFilterType] = useState<'all' | 'request' | 'error' | 'warn' | 'console' | 'system'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [autoScroll, setAutoScroll] = useState(true);
  const [copiedAll, setCopiedAll] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const logsEndRef = useRef<HTMLDivElement>(null);

  const isRtl = language === 'ar';

  useEffect(() => {
    setLogs(secretLogger.getLogs());

    const unsubLog = secretLogger.subscribe((newLog) => {
      setLogs((prev) => [newLog, ...prev]);
    });

    const unsubClear = secretLogger.subscribeClear(() => {
      setLogs([]);
    });

    return () => {
      unsubLog();
      unsubClear();
    };
  }, []);

  useEffect(() => {
    if (autoScroll && logsEndRef.current && isOpen) {
      logsEndRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [logs.length, autoScroll, isOpen]);

  if (!isOpen) return null;

  const filteredLogs = logs.filter((log) => {
    if (filterType === 'request' && log.category !== 'network') return false;
    if (filterType === 'error' && log.type !== 'error' && log.type !== 'network_error') return false;
    if (filterType === 'warn' && log.type !== 'warn') return false;
    if (filterType === 'console' && log.category !== 'console') return false;
    if (filterType === 'system' && log.category !== 'system') return false;

    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      const matchTitle = log.title?.toLowerCase().includes(q);
      const matchUrl = log.url?.toLowerCase().includes(q);
      const matchDetails = JSON.stringify(log.details || '').toLowerCase().includes(q);
      return matchTitle || matchUrl || matchDetails;
    }

    return true;
  });

  const counts = {
    all: logs.length,
    request: logs.filter((l) => l.category === 'network').length,
    error: logs.filter((l) => l.type === 'error' || l.type === 'network_error').length,
    warn: logs.filter((l) => l.type === 'warn').length,
    console: logs.filter((l) => l.category === 'console').length,
    system: logs.filter((l) => l.category === 'system').length,
  };

  const handleCopyAll = () => {
    const text = JSON.stringify(filteredLogs, null, 2);
    navigator.clipboard.writeText(text);
    setCopiedAll(true);
    setTimeout(() => setCopiedAll(false), 2000);
  };

  const handleCopyLog = (log: LogEntry, e: React.MouseEvent) => {
    e.stopPropagation();
    navigator.clipboard.writeText(JSON.stringify(log, null, 2));
    setCopiedId(log.id);
    setTimeout(() => setCopiedId(null), 1500);
  };

  const handleDownloadLogs = () => {
    const text = JSON.stringify(logs, null, 2);
    const blob = new Blob([text], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `hero_sugar_secret_code_logs_${new Date().toISOString().substring(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const triggerTestFetch = async () => {
    console.log('⚡ [Secret Console Test] Sending sample API request through Encrypted Tunnel...');
    try {
      await sendEncryptedApiCall('HEALTH');
    } catch (err) {
      console.error('⚡ [Secret Console Test] Fetch failed:', err);
    }
  };

  const triggerTestError = () => {
    console.error('❌ [Secret Console Test] Simulated code exception error!', new Error('Developer Test Exception'));
  };

  const triggerTestWarning = () => {
    console.warn('⚠️ [Secret Console Test] High memory / API rate limit warning simulation!');
  };

  const getBadgeStyle = (type: LogEntry['type']) => {
    switch (type) {
      case 'error':
      case 'network_error':
        return 'bg-red-500/20 text-red-400 border-red-500/30';
      case 'warn':
        return 'bg-amber-500/20 text-amber-400 border-amber-500/30';
      case 'request':
        return 'bg-cyan-500/20 text-cyan-400 border-cyan-500/30';
      case 'response':
        return 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30';
      case 'system':
        return 'bg-purple-500/20 text-purple-400 border-purple-500/30';
      default:
        return 'bg-gray-700/50 text-gray-300 border-gray-600/30';
    }
  };

  return (
    <div className="fixed inset-0 z-[100] bg-black/80 backdrop-blur-md flex items-center justify-center p-2 sm:p-4 font-mono text-xs text-gray-100">
      <div className="bg-slate-950 border border-slate-800 rounded-3xl w-full max-w-5xl h-[92vh] flex flex-col shadow-2xl overflow-hidden relative">
        
        {/* Console Header Bar */}
        <div className="bg-slate-900 border-b border-slate-800 px-4 py-3 flex items-center justify-between gap-3 shrink-0 flex-wrap">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-violet-600/30 border border-violet-500/40 text-violet-400 flex items-center justify-center shadow-inner">
              <Terminal size={18} />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="font-bold text-sm text-violet-300 tracking-wide flex items-center gap-1.5">
                  {isRtl ? 'سجل الأكواد والطلبات السري (وضع الاختبار)' : 'Secret Code & Request Log Console'}
                </h2>
                <span className="px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-400 text-[10px] font-semibold border border-emerald-500/30 animate-pulse">
                  LIVE USER: {userName}
                </span>
              </div>
              <p className="text-[11px] text-gray-400 font-sans">
                {isRtl ? 'مراقبة فورية لجميع طلبات الشبكة، أخطاء الأكواد، التحذيرات، ورسائل النظام' : 'Live real-time inspection of HTTP requests, code errors, console logs, & system calls'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={handleCopyAll}
              className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-gray-200 flex items-center gap-1.5 border border-slate-700 transition-all active:scale-95 cursor-pointer"
              title="Copy JSON"
            >
              {copiedAll ? <Check size={14} className="text-emerald-400" /> : <Copy size={14} />}
              <span>{copiedAll ? (isRtl ? 'تم النسخ!' : 'Copied!') : (isRtl ? 'نسخ الكل' : 'Copy All')}</span>
            </button>

            <button
              onClick={handleDownloadLogs}
              className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-gray-200 flex items-center gap-1.5 border border-slate-700 transition-all active:scale-95 cursor-pointer"
              title="Download Logs JSON"
            >
              <Download size={14} />
              <span>{isRtl ? 'تنزيل' : 'Export'}</span>
            </button>

            <button
              onClick={() => secretLogger.clearLogs()}
              className="px-3 py-1.5 rounded-xl bg-red-950/40 hover:bg-red-900/60 text-red-300 flex items-center gap-1.5 border border-red-800/40 transition-all active:scale-95 cursor-pointer"
              title="Clear Console"
            >
              <Trash2 size={14} />
              <span>{isRtl ? 'مسح' : 'Clear'}</span>
            </button>

            <button
              onClick={onClose}
              className="w-8 h-8 rounded-xl bg-slate-800 hover:bg-slate-700 text-gray-300 flex items-center justify-center border border-slate-700 transition-all active:scale-95 cursor-pointer"
            >
              <X size={16} />
            </button>
          </div>
        </div>

        {/* Live Simulation Tools Bar */}
        <div className="bg-slate-900/80 border-b border-slate-800/80 px-4 py-2 flex items-center justify-between gap-2 overflow-x-auto text-[11px] shrink-0">
          <div className="flex items-center gap-2 text-gray-400 shrink-0">
            <Play size={13} className="text-violet-400" />
            <span className="font-semibold text-gray-300">{isRtl ? 'أدوات اختبار الفحص المباشر:' : 'Live Test Triggers:'}</span>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              onClick={triggerTestFetch}
              className="px-2.5 py-1 rounded-lg bg-cyan-950/60 hover:bg-cyan-900/80 text-cyan-300 border border-cyan-800/50 flex items-center gap-1 transition-all cursor-pointer"
            >
              <ArrowUpRight size={12} />
              <span>Test API Fetch</span>
            </button>
            <button
              onClick={triggerTestError}
              className="px-2.5 py-1 rounded-lg bg-red-950/60 hover:bg-red-900/80 text-red-300 border border-red-800/50 flex items-center gap-1 transition-all cursor-pointer"
            >
              <Bug size={12} />
              <span>Test Code Error</span>
            </button>
            <button
              onClick={triggerTestWarning}
              className="px-2.5 py-1 rounded-lg bg-amber-950/60 hover:bg-amber-900/80 text-amber-300 border border-amber-800/50 flex items-center gap-1 transition-all cursor-pointer"
            >
              <ShieldAlert size={12} />
              <span>Test Warning</span>
            </button>
          </div>
        </div>

        {/* Filters & Search Row */}
        <div className="p-3 bg-slate-900/50 border-b border-slate-800 flex items-center justify-between gap-3 flex-wrap shrink-0">
          {/* Category Filter Chips */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0">
            {[
              { id: 'all', label: isRtl ? 'الكل' : 'All', count: counts.all, color: 'hover:bg-slate-800' },
              { id: 'request', label: isRtl ? 'الطلبات Network' : 'Requests', count: counts.request, color: 'text-cyan-400 hover:bg-cyan-950/40' },
              { id: 'error', label: isRtl ? 'الأخطاء Errors' : 'Errors', count: counts.error, color: 'text-red-400 hover:bg-red-950/40' },
              { id: 'warn', label: isRtl ? 'التحذيرات Warns' : 'Warnings', count: counts.warn, color: 'text-amber-400 hover:bg-amber-950/40' },
              { id: 'console', label: isRtl ? 'الأكواد Console' : 'Console', count: counts.console, color: 'text-blue-400 hover:bg-blue-950/40' },
              { id: 'system', label: isRtl ? 'النظام System' : 'System', count: counts.system, color: 'text-purple-400 hover:bg-purple-950/40' },
            ].map((chip) => {
              const active = filterType === chip.id;
              return (
                <button
                  key={chip.id}
                  onClick={() => setFilterType(chip.id as any)}
                  className={`px-2.5 py-1 rounded-lg border text-[11px] font-medium transition-all flex items-center gap-1.5 whitespace-nowrap cursor-pointer ${
                    active
                      ? 'bg-violet-600 text-white border-violet-500 font-bold shadow-sm'
                      : `bg-slate-900 text-gray-400 border-slate-800 ${chip.color}`
                  }`}
                >
                  <span>{chip.label}</span>
                  <span className={`px-1.5 py-0.2 rounded-full text-[10px] ${active ? 'bg-violet-800 text-violet-100' : 'bg-slate-800 text-gray-500'}`}>
                    {chip.count}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Search Input */}
          <div className="relative flex-1 min-w-[200px] max-w-xs">
            <Search size={14} className="absolute left-2.5 top-2.5 text-gray-500" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={isRtl ? 'بحث في الطلبات والأخطاء...' : 'Search logs, URLs, errors...'}
              className="w-full bg-slate-900 border border-slate-800 rounded-xl pl-8 pr-3 py-1.5 text-gray-200 text-xs outline-none focus:border-violet-500 transition-all placeholder:text-gray-600"
            />
          </div>
        </div>

        {/* Log Entries Container */}
        <div className="flex-1 overflow-y-auto p-3 space-y-2 divide-y divide-slate-800/40">
          {filteredLogs.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-gray-600 py-12 space-y-2">
              <Terminal size={32} className="opacity-40" />
              <p className="text-xs">{isRtl ? 'لا توجد سجلات مطابقة حالياً' : 'No logs recorded matching current filters'}</p>
              <p className="text-[10px] text-gray-700">{isRtl ? 'أجرِ طلبات شبكة أو نقرات للبدء في التسجيل الفوري' : 'Perform app interactions or API requests to record logs in real-time'}</p>
            </div>
          ) : (
            filteredLogs.map((log) => {
              const isExpanded = expandedId === log.id;
              return (
                <div
                  key={log.id}
                  onClick={() => setExpandedId(isExpanded ? null : log.id)}
                  className="pt-2 first:pt-0 group cursor-pointer hover:bg-slate-900/40 p-2 rounded-xl transition-all border border-transparent hover:border-slate-800/60"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-start gap-2 flex-1 min-w-0">
                      {/* Timestamp */}
                      <span className="text-gray-500 text-[10px] shrink-0 pt-0.5 font-mono">
                        {log.timestamp}
                      </span>

                      {/* Log Type Badge */}
                      <span className={`px-1.5 py-0.5 rounded border text-[9px] font-bold uppercase tracking-wider shrink-0 ${getBadgeStyle(log.type)}`}>
                        {log.type}
                      </span>

                      {/* Status Code or Duration */}
                      {log.status && (
                        <span className={`px-1.5 py-0.5 rounded text-[9px] font-bold shrink-0 ${log.status >= 200 && log.status < 400 ? 'bg-emerald-950 text-emerald-400 border border-emerald-800/40' : 'bg-red-950 text-red-400 border border-red-800/40'}`}>
                          HTTP {log.status}
                        </span>
                      )}

                      {log.durationMs !== undefined && (
                        <span className="text-[10px] text-gray-500 shrink-0 pt-0.5">
                          {log.durationMs}ms
                        </span>
                      )}

                      {/* Log Title */}
                      <span className="text-gray-200 font-sans text-xs break-all line-clamp-2 leading-tight">
                        {log.title}
                      </span>
                    </div>

                    <div className="flex items-center gap-1 shrink-0 pt-0.5">
                      <button
                        onClick={(e) => handleCopyLog(log, e)}
                        className="p-1 text-gray-500 hover:text-gray-300 hover:bg-slate-800 rounded transition-all"
                        title="Copy entry"
                      >
                        {copiedId === log.id ? <Check size={12} className="text-emerald-400" /> : <Copy size={12} />}
                      </button>
                      {isExpanded ? <ChevronUp size={14} className="text-violet-400" /> : <ChevronDown size={14} className="text-gray-500" />}
                    </div>
                  </div>

                  {/* Expanded JSON details */}
                  {isExpanded && (
                    <div className="mt-2 p-3 bg-slate-900 border border-slate-800 rounded-xl space-y-2 text-[11px] overflow-x-auto text-violet-200" onClick={(e) => e.stopPropagation()}>
                      {log.url && (
                        <div>
                          <span className="text-gray-500 font-bold mr-2">URL:</span>
                          <span className="text-cyan-300 break-all">{log.url}</span>
                        </div>
                      )}

                      {log.stack && (
                        <div>
                          <span className="text-red-400 font-bold block mb-1">Stack Trace:</span>
                          <pre className="p-2 bg-slate-950 rounded border border-red-900/30 text-red-300 text-[10px] whitespace-pre-wrap overflow-x-auto">
                            {log.stack}
                          </pre>
                        </div>
                      )}

                      {log.details && (
                        <div>
                          <span className="text-gray-400 font-bold block mb-1">Payload & Response Details:</span>
                          <pre className="p-2 bg-slate-950 rounded border border-slate-800 text-slate-300 text-[10px] whitespace-pre-wrap overflow-x-auto">
                            {JSON.stringify(log.details, null, 2)}
                          </pre>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              );
            })
          )}
          <div ref={logsEndRef} />
        </div>

        {/* Footer */}
        <div className="p-3 bg-slate-900 border-t border-slate-800 flex items-center justify-between text-[11px] text-gray-500 shrink-0">
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-ping" />
            <span>{isRtl ? 'المراقبة البرمجية نشطة تلقائياً' : 'Automated Code Debug Monitoring Active'}</span>
          </div>

          <div className="flex items-center gap-3">
            <label className="flex items-center gap-1.5 cursor-pointer text-gray-400 hover:text-gray-200">
              <input
                type="checkbox"
                checked={autoScroll}
                onChange={(e) => setAutoScroll(e.target.checked)}
                className="rounded border-slate-700 bg-slate-800 text-violet-600 focus:ring-0"
              />
              <span>{isRtl ? 'التمرير التلقائي' : 'Auto-scroll'}</span>
            </label>
            <span>•</span>
            <span>{filteredLogs.length} / {logs.length} {isRtl ? 'سجل' : 'entries'}</span>
          </div>
        </div>

      </div>
    </div>
  );
};
