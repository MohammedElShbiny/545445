import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Terminal, 
  Bug, 
  Trash2, 
  Copy, 
  Download, 
  RefreshCw, 
  Check, 
  Search, 
  Filter, 
  ArrowUpRight, 
  ChevronDown, 
  ChevronUp, 
  Maximize2, 
  Play, 
  ShieldCheck, 
  Activity, 
  Cpu
} from 'lucide-react';
import { secretLogger, LogEntry } from '../lib/secretLogger';
import { sendEncryptedApiCall } from '../lib/secureApi';

interface SecretLogViewProps {
  language: 'en' | 'ar';
  userName: string;
  onOpenConsoleModal: () => void;
}

export const SecretLogView: React.FC<SecretLogViewProps> = ({
  language,
  userName,
  onOpenConsoleModal,
}) => {
  const [logs, setLogs] = useState<LogEntry[]>([]);
  const [filterType, setFilterType] = useState<'all' | 'request' | 'error' | 'warn' | 'console' | 'system'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [copiedAll, setCopiedAll] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [isSendingTest, setIsSendingTest] = useState(false);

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

  const handleCopyAll = () => {
    const text = JSON.stringify(logs, null, 2);
    navigator.clipboard.writeText(text);
    setCopiedAll(true);
    setTimeout(() => setCopiedAll(false), 2000);
  };

  const handleCopySingle = (log: LogEntry, e: React.MouseEvent) => {
    e.stopPropagation();
    navigator.clipboard.writeText(JSON.stringify(log, null, 2));
    setCopiedId(log.id);
    setTimeout(() => setCopiedId(null), 1500);
  };

  const handleDownload = () => {
    const blob = new Blob([JSON.stringify(logs, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `hero-sugar-secret-logs-${new Date().toISOString().slice(0, 19)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleClear = () => {
    if (window.confirm(language === 'ar' ? 'هل أنت متأكد من مسح جميع السجلات؟' : 'Clear all logs?')) {
      secretLogger.clearLogs();
    }
  };

  const handleSendTestRequest = async () => {
    setIsSendingTest(true);
    try {
      await sendEncryptedApiCall('HEALTH', {
        ping: 'secret-log-diagnostic-test',
        user: userName || 'Hero Developer',
        clientTimestamp: Date.now()
      });
    } catch (err: any) {
      secretLogger.addLog({
        type: 'error',
        category: 'network',
        title: 'Diagnostic test error',
        details: { message: err?.message }
      });
    } finally {
      setIsSendingTest(false);
    }
  };

  const filteredLogs = logs.filter((log) => {
    if (filterType === 'request' && log.category !== 'network') return false;
    if (filterType === 'error' && log.type !== 'error' && log.type !== 'network_error') return false;
    if (filterType === 'warn' && log.type !== 'warn') return false;
    if (filterType === 'console' && log.category !== 'console') return false;
    if (filterType === 'system' && log.category !== 'system') return false;

    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      const matchTitle = log.title.toLowerCase().includes(q);
      const matchDetails = JSON.stringify(log.details || '').toLowerCase().includes(q);
      const matchType = log.type.toLowerCase().includes(q);
      return matchTitle || matchDetails || matchType;
    }

    return true;
  });

  const requestCount = logs.filter((l) => l.category === 'network').length;
  const errorCount = logs.filter((l) => l.type === 'error' || l.type === 'network_error').length;
  const warnCount = logs.filter((l) => l.type === 'warn').length;

  return (
    <div className="space-y-6 animate-fadeIn font-sans" dir={isRtl ? 'rtl' : 'ltr'}>
      {/* Top Banner Card */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-slate-950 via-slate-900 to-violet-950 p-6 sm:p-8 text-white shadow-xl border border-violet-500/40">
        <div className="absolute top-0 right-0 w-80 h-80 bg-violet-600/10 rounded-full -mr-28 -mt-28 blur-3xl pointer-events-none" />
        <div className="absolute bottom-0 left-0 w-60 h-60 bg-emerald-500/10 rounded-full -ml-20 -mb-20 blur-2xl pointer-events-none" />

        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-2">
            <div className="flex items-center gap-2.5 flex-wrap">
              <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-violet-600 to-indigo-600 flex items-center justify-center text-white shadow-lg border border-violet-400/40">
                <Terminal size={22} className="animate-pulse text-emerald-300" />
              </div>
              <h2 className="text-xl sm:text-2xl font-black tracking-tight text-white font-mono">
                {language === 'ar' ? 'سجل الأكواد والطلبات السري' : 'Secret Code & Request Log'}
              </h2>
              <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black font-mono bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 animate-pulse">
                LIVE INTERCEPTOR
              </span>
            </div>
            <p className="text-xs sm:text-sm text-slate-300 max-w-xl leading-relaxed">
              {language === 'ar'
                ? 'مراقبة فورية مشفرة لجميع طلبات الشبكة (Fetch / XHR)، أخطاء النظام والكونسول، وفحص مدخلات ومخرجات الـ API.'
                : 'Live encrypted telemetry capturing network calls, console events, and payload debugging in real time.'}
            </p>
          </div>

          <div className="flex items-center gap-2 flex-wrap shrink-0">
            <button
              type="button"
              onClick={onOpenConsoleModal}
              className="px-4 py-2.5 rounded-2xl bg-violet-600 hover:bg-violet-500 text-white font-black text-xs shadow-lg shadow-violet-600/30 transition-all active:scale-95 flex items-center gap-2 cursor-pointer border border-violet-400"
            >
              <Maximize2 size={15} />
              <span>{language === 'ar' ? 'النافذة العائمة 🖥️' : 'Floating Modal 🖥️'}</span>
            </button>
            <button
              type="button"
              disabled={isSendingTest}
              onClick={handleSendTestRequest}
              className="px-3.5 py-2.5 rounded-2xl bg-slate-800 hover:bg-slate-700 text-emerald-400 font-mono text-xs border border-emerald-500/40 shadow transition-all active:scale-95 flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
              title={language === 'ar' ? 'إرسال طلب فحص تجريبي مشفر' : 'Send test encrypted ping'}
            >
              <Play size={13} className={isSendingTest ? 'animate-spin' : ''} />
              <span>{language === 'ar' ? 'اختبار طلب مشفر' : 'Test Encrypted Ping'}</span>
            </button>
          </div>
        </div>

        {/* Real-time Summary Counters */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-6 pt-6 border-t border-slate-800/80">
          <div className="p-3 rounded-2xl bg-slate-900/80 border border-slate-800">
            <span className="text-[10px] font-mono text-slate-400 uppercase block">
              {language === 'ar' ? 'إجمالي السجلات' : 'Total Logs'}
            </span>
            <span className="text-xl font-mono font-black text-white">{logs.length}</span>
          </div>
          <div className="p-3 rounded-2xl bg-slate-900/80 border border-slate-800">
            <span className="text-[10px] font-mono text-slate-400 uppercase block">
              {language === 'ar' ? 'طلبات الشبكة' : 'Network Calls'}
            </span>
            <span className="text-xl font-mono font-black text-emerald-400">{requestCount}</span>
          </div>
          <div className="p-3 rounded-2xl bg-slate-900/80 border border-slate-800">
            <span className="text-[10px] font-mono text-slate-400 uppercase block">
              {language === 'ar' ? 'الأخطاء' : 'Errors'}
            </span>
            <span className="text-xl font-mono font-black text-rose-400">{errorCount}</span>
          </div>
          <div className="p-3 rounded-2xl bg-slate-900/80 border border-slate-800">
            <span className="text-[10px] font-mono text-slate-400 uppercase block">
              {language === 'ar' ? 'التحذيرات' : 'Warnings'}
            </span>
            <span className="text-xl font-mono font-black text-amber-400">{warnCount}</span>
          </div>
        </div>
      </div>

      {/* Control Bar: Filters, Search, Actions */}
      <div className="neumorphic-card p-4 sm:p-5 space-y-4">
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
          {/* Search Input */}
          <div className="relative flex-1">
            <Search className={`w-4 h-4 text-slate-400 absolute top-3.5 ${isRtl ? 'right-3.5' : 'left-3.5'}`} />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={language === 'ar' ? 'بحث في السجلات والطلبات (URL، أخطاء، نصوص)...' : 'Search logs, URLs, errors, payloads...'}
              className={`w-full py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 text-xs text-slate-800 dark:text-slate-100 border border-slate-200 dark:border-slate-800 focus:outline-none focus:ring-2 focus:ring-violet-500 ${
                isRtl ? 'pr-10 pl-3' : 'pl-10 pr-3'
              }`}
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery('')}
                className={`absolute top-2.5 ${isRtl ? 'left-3' : 'right-3'} text-xs text-slate-400 hover:text-slate-600`}
              >
                ✕
              </button>
            )}
          </div>

          {/* Action Buttons */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleCopyAll}
              disabled={logs.length === 0}
              className="p-2.5 sm:px-3 sm:py-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-bold transition-all active:scale-95 flex items-center gap-1.5 cursor-pointer disabled:opacity-40"
              title={language === 'ar' ? 'نسخ الكل' : 'Copy All Logs'}
            >
              {copiedAll ? <Check size={14} className="text-emerald-500" /> : <Copy size={14} />}
              <span className="hidden sm:inline">{copiedAll ? (language === 'ar' ? 'تم النسخ!' : 'Copied!') : (language === 'ar' ? 'نسخ الكل' : 'Copy All')}</span>
            </button>

            <button
              type="button"
              onClick={handleDownload}
              disabled={logs.length === 0}
              className="p-2.5 sm:px-3 sm:py-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-bold transition-all active:scale-95 flex items-center gap-1.5 cursor-pointer disabled:opacity-40"
              title={language === 'ar' ? 'تنزيل JSON' : 'Export JSON'}
            >
              <Download size={14} />
              <span className="hidden sm:inline">{language === 'ar' ? 'تصدير JSON' : 'Export JSON'}</span>
            </button>

            <button
              type="button"
              onClick={handleClear}
              disabled={logs.length === 0}
              className="p-2.5 sm:px-3 sm:py-2.5 rounded-xl bg-rose-50 dark:bg-rose-950/40 hover:bg-rose-100 dark:hover:bg-rose-900/60 text-rose-600 dark:text-rose-400 text-xs font-bold transition-all active:scale-95 flex items-center gap-1.5 cursor-pointer disabled:opacity-40"
              title={language === 'ar' ? 'مسح السجل' : 'Clear Logs'}
            >
              <Trash2 size={14} />
              <span className="hidden sm:inline">{language === 'ar' ? 'مسح' : 'Clear'}</span>
            </button>
          </div>
        </div>

        {/* Category Filter Pills */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none">
          {[
            { id: 'all', label: language === 'ar' ? 'الكل' : 'All', count: logs.length },
            { id: 'request', label: language === 'ar' ? 'طلبات الشبكة' : 'Requests', count: requestCount },
            { id: 'error', label: language === 'ar' ? 'الأخطاء' : 'Errors', count: errorCount },
            { id: 'warn', label: language === 'ar' ? 'التحذيرات' : 'Warnings', count: warnCount },
            { id: 'system', label: language === 'ar' ? 'النظام' : 'System', count: logs.filter((l) => l.category === 'system').length },
            { id: 'console', label: language === 'ar' ? 'الكونسول' : 'Console', count: logs.filter((l) => l.category === 'console').length },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilterType(tab.id as any)}
              className={`px-3 py-1.5 rounded-xl text-xs font-mono font-bold transition-all shrink-0 cursor-pointer flex items-center gap-1.5 ${
                filterType === tab.id
                  ? 'bg-violet-600 text-white shadow-md'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
              }`}
            >
              <span>{tab.label}</span>
              <span className={`text-[10px] px-1.5 py-0.2 rounded-full ${
                filterType === tab.id ? 'bg-white/20 text-white' : 'bg-slate-200 dark:bg-slate-700 text-slate-500'
              }`}>
                {tab.count}
              </span>
            </button>
          ))}
        </div>
      </div>

      {/* Monospace Terminal Logs Stream Container */}
      <div className="rounded-3xl bg-slate-950 border border-slate-800/80 shadow-2xl overflow-hidden font-mono">
        <div className="p-3.5 bg-slate-900 border-b border-slate-800 flex items-center justify-between text-xs text-slate-400">
          <div className="flex items-center gap-2">
            <div className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-rose-500/80 inline-block" />
              <span className="w-2.5 h-2.5 rounded-full bg-amber-500/80 inline-block" />
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-500/80 inline-block" />
            </div>
            <span className="text-[11px] font-bold text-slate-300">hero_sugar_telemetry_stream.log</span>
          </div>
          <span className="text-[10px] text-emerald-400 animate-pulse">● LIVE LOGGING</span>
        </div>

        <div className="p-3 sm:p-4 divide-y divide-slate-900 max-h-[600px] overflow-y-auto">
          {filteredLogs.length === 0 ? (
            <div className="py-16 text-center text-slate-500 space-y-3">
              <Terminal size={32} className="mx-auto text-slate-600 opacity-60" />
              <p className="text-xs">
                {language === 'ar' ? 'لا توجد سجلات مطابقة للفلتر المحدد.' : 'No telemetry entries match the current filter.'}
              </p>
              <button
                type="button"
                onClick={handleSendTestRequest}
                className="px-3 py-1.5 rounded-xl bg-violet-600 hover:bg-violet-500 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Play size={12} />
                <span>{language === 'ar' ? 'إرسال طلب تجريبي لتوليد سجل' : 'Send Test Request'}</span>
              </button>
            </div>
          ) : (
            filteredLogs.map((log) => {
              const isExpanded = expandedId === log.id;
              const isError = log.type === 'error' || log.type === 'network_error';
              const isWarn = log.type === 'warn';
              const isReq = log.category === 'network';

              return (
                <div
                  key={log.id}
                  onClick={() => setExpandedId(isExpanded ? null : log.id)}
                  className={`py-3 px-3 rounded-xl transition-all cursor-pointer group ${
                    isExpanded ? 'bg-slate-900/90 border border-slate-700/60' : 'hover:bg-slate-900/50'
                  }`}
                >
                  <div className="flex items-start justify-between gap-3 text-xs">
                    <div className="flex items-start gap-2.5 min-w-0 flex-1">
                      {/* Badge indicator */}
                      <span
                        className={`px-1.5 py-0.5 rounded text-[10px] uppercase font-bold shrink-0 mt-0.5 ${
                          isError
                            ? 'bg-rose-950 text-rose-300 border border-rose-800'
                            : isWarn
                            ? 'bg-amber-950 text-amber-300 border border-amber-800'
                            : isReq
                            ? 'bg-emerald-950 text-emerald-300 border border-emerald-800'
                            : 'bg-slate-800 text-slate-300'
                        }`}
                      >
                        {log.details?.method || log.category}
                      </span>

                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span
                            className={`font-bold truncate ${
                              isError
                                ? 'text-rose-300'
                                : isWarn
                                ? 'text-amber-300'
                                : isReq
                                ? 'text-emerald-300'
                                : 'text-slate-200'
                            }`}
                          >
                            {log.title}
                          </span>
                          {log.details?.status && (
                            <span
                              className={`text-[10px] px-1 rounded ${
                                log.details.status >= 400
                                  ? 'bg-rose-900 text-rose-200'
                                  : 'bg-emerald-900 text-emerald-200'
                              }`}
                            >
                              {log.details.status}
                            </span>
                          )}
                          {log.details?.durationMs !== undefined && (
                            <span className="text-[10px] text-slate-500">
                              {log.details.durationMs}ms
                            </span>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <span className="text-[10px] text-slate-500">
                        {new Date(log.timestamp).toLocaleTimeString()}
                      </span>
                      <button
                        type="button"
                        onClick={(e) => handleCopySingle(log, e)}
                        className="p-1 rounded text-slate-500 hover:text-slate-300"
                        title="Copy entry"
                      >
                        {copiedId === log.id ? <Check size={12} className="text-emerald-400" /> : <Copy size={12} />}
                      </button>
                      {isExpanded ? <ChevronUp size={14} className="text-slate-400" /> : <ChevronDown size={14} className="text-slate-500" />}
                    </div>
                  </div>

                  {/* Expanded JSON Inspector */}
                  <AnimatePresence>
                    {isExpanded && (
                      <motion.div
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: 'auto' }}
                        exit={{ opacity: 0, height: 0 }}
                        className="mt-3 pt-3 border-t border-slate-800 text-[11px] text-slate-300 space-y-2 overflow-x-auto"
                      >
                        {log.details && (
                          <pre className="p-3 rounded-xl bg-black/70 text-emerald-300 border border-slate-800 text-[10px] leading-relaxed overflow-x-auto">
                            {JSON.stringify(log.details, null, 2)}
                          </pre>
                        )}
                        <div className="flex items-center justify-between text-[10px] text-slate-500 pt-1">
                          <span>Log ID: {log.id}</span>
                          <span>Timestamp: {log.timestamp}</span>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
};
