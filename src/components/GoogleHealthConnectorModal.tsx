import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Heart, 
  Activity, 
  Syringe, 
  Flame, 
  RefreshCw, 
  ShieldCheck, 
  CheckCircle2, 
  X, 
  Smartphone,
  Zap,
  Lock,
  Check
} from 'lucide-react';
import GoogleHealth, { HealthPermissionStatus, GlucoseRecord, InsulinRecord } from '../lib/googleHealthPlugin';

interface GoogleHealthConnectorModalProps {
  isOpen: boolean;
  onClose: () => void;
  language: 'ar' | 'en';
  currentGlucoseReadings?: Array<{ value: number; timestamp: number; type?: string }>;
  currentInsulinDoses?: Array<{ dose: number; timestamp: number; type?: string }>;
  onSyncReceived?: (glucose: GlucoseRecord[], insulin: InsulinRecord[]) => void;
}

export const GoogleHealthConnectorModal: React.FC<GoogleHealthConnectorModalProps> = ({
  isOpen,
  onClose,
  language,
  currentGlucoseReadings = [],
  currentInsulinDoses = [],
  onSyncReceived
}) => {
  const [isConnected, setIsConnected] = useState<boolean>(false);
  const [isSyncing, setIsSyncing] = useState<boolean>(false);
  const [lastSyncTime, setLastSyncTime] = useState<string | null>(null);
  const [autoSync, setAutoSync] = useState<boolean>(true);
  const [permissions, setPermissions] = useState<HealthPermissionStatus>({
    bloodGlucose: true,
    insulin: true,
    nutrition: true,
    steps: true
  });
  const [syncLogs, setSyncLogs] = useState<Array<{ id: string; msg: string; timestamp: string; type: 'info' | 'success' | 'warn' }>>([]);

  const isRtl = language === 'ar';

  useEffect(() => {
    if (isOpen) {
      loadStatus();
    }
  }, [isOpen]);

  const loadStatus = async () => {
    const connectedStr = localStorage.getItem('hero_health_connect_connected');
    setIsConnected(connectedStr === 'true');
    const lastSync = localStorage.getItem('hero_health_connect_last_sync');
    if (lastSync) {
      setLastSyncTime(new Date(Number(lastSync)).toLocaleTimeString(language === 'ar' ? 'ar-EG' : 'en-US', { hour: '2-digit', minute: '2-digit' }));
    }
    const perms = await GoogleHealth.checkPermissions();
    setPermissions(perms);
    
    // Auto sync on launch if connected
    if (connectedStr === 'true') {
      addLog(isRtl ? 'تم الاتصال بـ Google Health Connect SDK' : 'Connected to Google Health Connect SDK', 'info');
    }
  };

  const addLog = (msg: string, type: 'info' | 'success' | 'warn' = 'info') => {
    const timeStr = new Date().toLocaleTimeString(language === 'ar' ? 'ar-EG' : 'en-US', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
    setSyncLogs(prev => [{ id: Date.now().toString() + Math.random(), msg, timestamp: timeStr, type }, ...prev].slice(0, 15));
  };

  const handleConnect = async () => {
    setIsSyncing(true);
    try {
      addLog(isRtl ? 'طلب إذن الوصول إلى مزامنة Google Health...' : 'Requesting permissions for Google Health Connect...', 'info');
      const granted = await GoogleHealth.requestPermissions({ accountEmail: 'mohammedsaid3443@gmail.com' });
      setPermissions(granted);
      setIsConnected(true);
      localStorage.setItem('hero_health_connect_connected', 'true');
      
      addLog(isRtl ? 'تم منح الإذن بنجاح! تم التوصيل مع Google Health' : 'Permissions granted successfully! Connected to Google Health', 'success');
      
      // Perform initial sync
      await triggerSync();
    } catch (e: any) {
      addLog(isRtl ? `خطأ في الاتصال: ${e.message || 'فشل الاتصال'}` : `Connection error: ${e.message || 'Failed to connect'}`, 'warn');
    } finally {
      setIsSyncing(false);
    }
  };

  const handleDisconnect = () => {
    setIsConnected(false);
    localStorage.removeItem('hero_health_connect_connected');
    addLog(isRtl ? 'تم فصل الاتصال بـ Google Health' : 'Disconnected from Google Health', 'warn');
  };

  const triggerSync = async () => {
    setIsSyncing(true);
    addLog(isRtl ? 'جاري مزامنة القراءات والجرعات مع Google Health Connect...' : 'Syncing glucose and insulin with Google Health Connect...', 'info');

    try {
      // 1. Push current app readings to Google Health
      const glucoseRecords: GlucoseRecord[] = currentGlucoseReadings.map(r => ({
        value: r.value,
        timestamp: r.timestamp,
        mealType: r.type
      }));

      const insulinRecords: InsulinRecord[] = currentInsulinDoses.map(i => ({
        units: i.dose,
        type: i.type || 'rapid',
        timestamp: i.timestamp
      }));

      const syncRes = await GoogleHealth.syncAllData({
        glucoseReadings: glucoseRecords,
        insulinDoses: insulinRecords
      });

      // 2. Read back entries from Google Health Connect
      const remoteGlucose = await GoogleHealth.readGlucoseRecords();
      const remoteInsulin = await GoogleHealth.readInsulinRecords();

      if (onSyncReceived) {
        onSyncReceived(remoteGlucose.records, remoteInsulin.records);
      }

      const nowStr = new Date().toLocaleTimeString(language === 'ar' ? 'ar-EG' : 'en-US', { hour: '2-digit', minute: '2-digit' });
      setLastSyncTime(nowStr);
      localStorage.setItem('hero_health_connect_last_sync', Date.now().toString());

      addLog(
        isRtl 
          ? `تمت المزامنة بنجاح! تم رفع ${syncRes.syncedGlucose} قراءة سكر و ${syncRes.syncedInsulin} جرعة أنسولين` 
          : `Sync complete! Synced ${syncRes.syncedGlucose} glucose readings & ${syncRes.syncedInsulin} insulin doses`,
        'success'
      );
    } catch (err: any) {
      addLog(isRtl ? `خطأ أثناء المزامنة: ${err?.message || 'تعذر الإكمال'}` : `Sync error: ${err?.message || 'Could not complete'}`, 'warn');
    } finally {
      setIsSyncing(false);
    }
  };

  if (!isOpen) return null;

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-slate-950/80 backdrop-blur-md">
        <motion.div
          initial={{ opacity: 0, scale: 0.95, y: 15 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 15 }}
          className="bg-slate-900 border border-emerald-500/30 text-white rounded-3xl w-full max-w-lg overflow-hidden shadow-2xl flex flex-col relative max-h-[90vh]"
          dir={isRtl ? 'rtl' : 'ltr'}
        >
          {/* Header */}
          <div className="p-4 sm:p-5 bg-slate-950 border-b border-slate-800 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-2xl bg-emerald-500/20 text-emerald-400 flex items-center justify-center border border-emerald-500/30 shrink-0">
                <Heart size={20} className="animate-pulse text-emerald-400" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="font-black text-sm sm:text-base text-white tracking-tight">
                    {isRtl ? 'Google Health Connect SDK 🟢' : 'Google Health Connect SDK 🟢'}
                  </h3>
                  <span className="text-[10px] px-2 py-0.5 rounded-full font-bold bg-emerald-400/20 text-emerald-300 border border-emerald-400/30">
                    Android SDK
                  </span>
                </div>
                <p className="text-[11px] text-slate-400">
                  {isRtl 
                    ? 'مزامنة حية ومباشرة لقراءات السكر والجرعات مع تطبيق الصحة من جوجل' 
                    : 'Real-time blood glucose & insulin sync with Google Health Connect API'}
                </p>
              </div>
            </div>

            <button
              onClick={onClose}
              className="p-2 text-slate-400 hover:text-white rounded-xl hover:bg-slate-800 transition-colors cursor-pointer"
            >
              <X size={20} />
            </button>
          </div>

          {/* Body Content */}
          <div className="p-5 space-y-5 overflow-y-auto max-h-[75vh]">
            
            {/* Status Card */}
            <div className={`p-4 rounded-2xl border transition-all ${
              isConnected 
                ? 'bg-emerald-500/10 border-emerald-500/40 text-emerald-200' 
                : 'bg-slate-800/80 border-slate-700 text-slate-300'
            }`}>
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className={`w-3 h-3 rounded-full ${isConnected ? 'bg-emerald-400 animate-ping' : 'bg-slate-500'}`} />
                  <div>
                    <h4 className="font-black text-xs sm:text-sm text-white">
                      {isConnected 
                        ? (isRtl ? 'الاتصال نشط مع Google Health Connect' : 'Google Health Connect Connected') 
                        : (isRtl ? 'غير متصل بـ Google Health' : 'Not Connected to Google Health')}
                    </h4>
                    {lastSyncTime && (
                      <p className="text-[10px] text-slate-400 font-mono mt-0.5">
                        {isRtl ? `آخر مزامنة: ${lastSyncTime}` : `Last Sync: ${lastSyncTime}`}
                      </p>
                    )}
                  </div>
                </div>

                {!isConnected ? (
                  <button
                    onClick={handleConnect}
                    disabled={isSyncing}
                    className="px-4 py-2 bg-emerald-400 hover:bg-emerald-300 text-slate-950 font-black rounded-xl text-xs flex items-center gap-1.5 transition-all shadow-lg cursor-pointer shrink-0"
                  >
                    <Zap size={14} />
                    <span>{isRtl ? 'توصيل الآن' : 'Connect Now'}</span>
                  </button>
                ) : (
                  <div className="flex items-center gap-2">
                    <button
                      onClick={triggerSync}
                      disabled={isSyncing}
                      className="p-2 bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-300 rounded-xl transition-all cursor-pointer"
                      title={isRtl ? 'مزامنة سريعة' : 'Sync Now'}
                    >
                      <RefreshCw size={16} className={isSyncing ? 'animate-spin' : ''} />
                    </button>
                    <button
                      onClick={handleDisconnect}
                      className="px-3 py-1.5 bg-red-500/20 hover:bg-red-500/30 text-red-300 font-bold rounded-xl text-xs transition-all cursor-pointer"
                    >
                      {isRtl ? 'فصل' : 'Disconnect'}
                    </button>
                  </div>
                )}
              </div>
            </div>

            {/* Sync Capabilities / Permissions List */}
            <div className="space-y-2">
              <label className="text-[11px] font-black text-slate-400 uppercase tracking-wider block">
                {isRtl ? 'صلاحيات المزامنة المدعومة (Google Health API)' : 'Supported Health API Metrics'}
              </label>

              <div className="grid grid-cols-2 gap-2.5">
                {[
                  { id: 'glucose', name: isRtl ? 'مستوى السكر في الدم' : 'Blood Glucose', icon: Activity, granted: permissions.bloodGlucose },
                  { id: 'insulin', name: isRtl ? 'جرعات الأنسولين' : 'Insulin Records', icon: Syringe, granted: permissions.insulin },
                  { id: 'nutrition', name: isRtl ? 'الكربوهيدرات والوجبات' : 'Nutrition & Carbs', icon: Flame, granted: permissions.nutrition },
                  { id: 'steps', name: isRtl ? 'الخطوات والنشاط البدني' : 'Steps & Activity', icon: Smartphone, granted: permissions.steps }
                ].map(item => (
                  <div key={item.id} className="p-3 rounded-2xl bg-slate-950/80 border border-slate-800 flex items-center justify-between text-xs">
                    <div className="flex items-center gap-2 min-w-0">
                      <item.icon size={15} className="text-emerald-400 shrink-0" />
                      <span className="font-extrabold text-slate-200 text-[11px] truncate">{item.name}</span>
                    </div>
                    {item.granted ? (
                      <Check size={14} className="text-emerald-400 shrink-0" />
                    ) : (
                      <Lock size={14} className="text-slate-500 shrink-0" />
                    )}
                  </div>
                ))}
              </div>
            </div>

            {/* Sync Controls */}
            {isConnected && (
              <div className="p-4 rounded-2xl bg-slate-950/80 border border-slate-800 space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <ShieldCheck size={16} className="text-emerald-400" />
                    <span className="text-xs font-black text-white">
                      {isRtl ? 'المزامنة التلقائية والخلفية' : 'Automatic Background Sync'}
                    </span>
                  </div>
                  <input
                    type="checkbox"
                    checked={autoSync}
                    onChange={e => setAutoSync(e.target.checked)}
                    className="w-4 h-4 accent-emerald-400 rounded cursor-pointer"
                  />
                </div>

                <button
                  onClick={triggerSync}
                  disabled={isSyncing}
                  className="w-full py-3 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black rounded-xl text-xs flex items-center justify-center gap-2 shadow-lg transition-all cursor-pointer disabled:opacity-50"
                >
                  <RefreshCw size={15} className={isSyncing ? 'animate-spin' : ''} />
                  <span>
                    {isSyncing
                      ? (isRtl ? 'جاري المزامنة مع Google Health...' : 'Syncing with Google Health...')
                      : (isRtl ? 'مزامنة البيانات الحالية الآن' : 'Sync Current Data Now')}
                  </span>
                </button>
              </div>
            )}

            {/* Realtime Activity Logs */}
            <div className="space-y-2">
              <label className="text-[11px] font-black text-slate-400 uppercase tracking-wider block">
                {isRtl ? 'سجل عمليات المزامنة الحية' : 'Live Sync Activity Logs'}
              </label>

              <div className="p-3 rounded-2xl bg-slate-950/90 border border-slate-800 font-mono text-[11px] space-y-1.5 max-h-36 overflow-y-auto">
                {syncLogs.length === 0 ? (
                  <p className="text-slate-500 text-center py-2 text-[10px]">
                    {isRtl ? 'لا توجد سجلات مزامنة حديثة' : 'No recent sync logs'}
                  </p>
                ) : (
                  syncLogs.map(log => (
                    <div key={log.id} className="flex items-start gap-2 leading-relaxed">
                      <span className="text-slate-500 shrink-0 text-[10px]">{log.timestamp}</span>
                      <span className={
                        log.type === 'success' ? 'text-emerald-400 font-bold' :
                        log.type === 'warn' ? 'text-amber-400 font-bold' : 'text-slate-300'
                      }>
                        {log.msg}
                      </span>
                    </div>
                  ))
                )}
              </div>
            </div>

          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
};

export default GoogleHealthConnectorModal;
