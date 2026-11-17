import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Heart,
  Activity,
  Footprints,
  Scale,
  Flame,
  RefreshCw,
  ShieldCheck,
  CheckCircle2,
  X,
  Smartphone,
  Zap,
  Lock,
  Check,
  Watch,
  UserCheck,
  AlertCircle,
  ExternalLink,
  ChevronRight,
  TrendingUp,
  Info,
  Layers,
  ArrowRight,
  Plus
} from 'lucide-react';
import healthManager, {
  HealthSource,
  ComprehensiveHeroHealthData,
  subscribeToHealthUpdates,
  SyncLogEntry
} from '../services/healthKitAndFitService';

interface UnifiedHealthConnectorModalProps {
  isOpen: boolean;
  onClose: () => void;
  language: 'ar' | 'en';
  heroName?: string;
  heroWeight?: number | '';
  onSyncCompleted?: () => void;
}

export const UnifiedHealthConnectorModal: React.FC<UnifiedHealthConnectorModalProps> = ({
  isOpen,
  onClose,
  language,
  heroName = 'Hero',
  heroWeight = 34.5,
  onSyncCompleted
}) => {
  const [activeTab, setActiveTab] = useState<'apple' | 'google' | 'data' | 'guide'>('apple');
  const [healthData, setHealthData] = useState<ComprehensiveHeroHealthData>(() =>
    healthManager.getComprehensiveOverview(heroWeight)
  );
  const [logs, setLogs] = useState<SyncLogEntry[]>(() => healthManager.getLogs());
  const [isSyncing, setIsSyncing] = useState(false);
  const [appleEmailInput, setAppleEmailInput] = useState('mohammedsaid3443@gmail.com');
  const [googleEmailInput, setGoogleEmailInput] = useState('mohammedsaid3443@gmail.com');
  const [showConnectForm, setShowConnectForm] = useState<'apple' | 'google' | null>(null);

  // Manual entry modal states
  const [manualType, setManualType] = useState<'step' | 'weight' | 'activity' | null>(null);
  const [manualVal, setManualVal] = useState('');
  const [manualCalVal, setManualCalVal] = useState('');

  const isRtl = language === 'ar';

  useEffect(() => {
    if (isOpen) {
      setHealthData(healthManager.getComprehensiveOverview(heroWeight));
      setLogs(healthManager.getLogs());
    }
  }, [isOpen, heroWeight]);

  useEffect(() => {
    const unsub = subscribeToHealthUpdates(() => {
      setHealthData(healthManager.getComprehensiveOverview(heroWeight));
      setLogs(healthManager.getLogs());
    });
    return unsub;
  }, [heroWeight]);

  const handleConnectApple = async () => {
    setIsSyncing(true);
    try {
      await healthManager.connectAppleHealth(appleEmailInput);
      setShowConnectForm(null);
      if (onSyncCompleted) onSyncCompleted();
    } finally {
      setIsSyncing(false);
    }
  };

  const handleDisconnectApple = () => {
    healthManager.disconnectAppleHealth();
    if (onSyncCompleted) onSyncCompleted();
  };

  const handleConnectGoogle = async () => {
    setIsSyncing(true);
    try {
      await healthManager.connectGoogleFit(googleEmailInput);
      setShowConnectForm(null);
      if (onSyncCompleted) onSyncCompleted();
    } finally {
      setIsSyncing(false);
    }
  };

  const handleDisconnectGoogle = () => {
    healthManager.disconnectGoogleFit();
    if (onSyncCompleted) onSyncCompleted();
  };

  const handleSyncAll = async () => {
    setIsSyncing(true);
    try {
      await healthManager.syncData('all');
      if (onSyncCompleted) onSyncCompleted();
    } finally {
      setIsSyncing(false);
    }
  };

  const handleAddManualRecord = () => {
    if (!manualVal) return;
    const num = parseFloat(manualVal);
    if (isNaN(num)) return;

    if (manualType === 'step') {
      healthManager.recordManualSteps(Math.round(num));
    } else if (manualType === 'weight') {
      healthManager.recordManualWeight(num);
    } else if (manualType === 'activity') {
      const cal = parseFloat(manualCalVal) || Math.round(num * 7.5);
      healthManager.recordManualActivity(Math.round(num), cal, 'Custom Workout');
    }

    setManualType(null);
    setManualVal('');
    setManualCalVal('');
    if (onSyncCompleted) onSyncCompleted();
  };

  if (!isOpen) return null;

  const appleStatus = healthData.appleHealthStatus;
  const googleStatus = healthData.googleFitStatus;

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-slate-950/80 backdrop-blur-md">
        <motion.div
          initial={{ opacity: 0, scale: 0.95, y: 15 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 15 }}
          className="bg-slate-900 border border-slate-700/60 text-white rounded-3xl w-full max-w-2xl overflow-hidden shadow-2xl flex flex-col relative max-h-[92vh]"
          dir={isRtl ? 'rtl' : 'ltr'}
        >
          {/* Header */}
          <div className="p-4 sm:p-5 bg-slate-950 border-b border-slate-800 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="flex items-center -space-x-2">
                <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-rose-500 to-pink-500 text-white flex items-center justify-center border-2 border-slate-900 shadow-md">
                  <Heart size={20} className="fill-white" />
                </div>
                <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-emerald-500 to-teal-400 text-slate-950 flex items-center justify-center border-2 border-slate-900 shadow-md">
                  <Activity size={20} className="stroke-[2.5]" />
                </div>
              </div>
              <div>
                <div className="flex items-center gap-2 flex-wrap">
                  <h3 className="font-black text-sm sm:text-base text-white tracking-tight">
                    {isRtl ? 'ربط Apple HealthKit و Google Fit' : 'Apple HealthKit & Google Fit Sync'}
                  </h3>
                  <span className="text-[10px] px-2 py-0.5 rounded-full font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                    {isRtl ? 'مزامنة الخطوات والوزن والنشاط' : 'Steps, Weight & Activity'}
                  </span>
                </div>
                <p className="text-[11px] text-slate-400 mt-0.5">
                  {isRtl
                    ? `مزامنة آمنة ومباشرة لصحة البطل (${heroName}) لتكامل السكري واللياقة`
                    : `Secure health synchronization for Hero (${heroName})`}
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

          {/* Quick Status Bar */}
          <div className="px-4 py-2.5 bg-slate-950/60 border-b border-slate-800/80 flex items-center justify-between text-xs flex-wrap gap-2">
            <div className="flex items-center gap-4">
              <div className="flex items-center gap-2">
                <span className={`w-2.5 h-2.5 rounded-full ${appleStatus.isConnected ? 'bg-rose-500 animate-pulse' : 'bg-slate-600'}`} />
                <span className="text-[11px] font-bold text-slate-300">
                  {isRtl ? 'Apple Health:' : 'Apple Health:'}{' '}
                  <span className={appleStatus.isConnected ? 'text-rose-400 font-black' : 'text-slate-500'}>
                    {appleStatus.isConnected ? (isRtl ? 'متصل' : 'Connected') : (isRtl ? 'غير متصل' : 'Offline')}
                  </span>
                </span>
              </div>

              <div className="flex items-center gap-2">
                <span className={`w-2.5 h-2.5 rounded-full ${googleStatus.isConnected ? 'bg-emerald-400 animate-pulse' : 'bg-slate-600'}`} />
                <span className="text-[11px] font-bold text-slate-300">
                  {isRtl ? 'Google Fit:' : 'Google Fit:'}{' '}
                  <span className={googleStatus.isConnected ? 'text-emerald-400 font-black' : 'text-slate-500'}>
                    {googleStatus.isConnected ? (isRtl ? 'متصل' : 'Connected') : (isRtl ? 'غير متصل' : 'Offline')}
                  </span>
                </span>
              </div>
            </div>

            <button
              onClick={handleSyncAll}
              disabled={isSyncing || (!appleStatus.isConnected && !googleStatus.isConnected)}
              className="px-3 py-1 bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold rounded-lg text-xs flex items-center gap-1.5 transition-colors cursor-pointer disabled:opacity-40"
            >
              <RefreshCw size={13} className={isSyncing ? 'animate-spin text-emerald-400' : ''} />
              <span>{isRtl ? 'مزامنة الكل' : 'Sync All'}</span>
            </button>
          </div>

          {/* Tab Navigation */}
          <div className="grid grid-cols-4 border-b border-slate-800 bg-slate-900/90 text-xs font-black">
            <button
              onClick={() => setActiveTab('apple')}
              className={`py-3 px-2 flex items-center justify-center gap-1.5 transition-all cursor-pointer border-b-2 ${
                activeTab === 'apple'
                  ? 'border-rose-500 text-rose-400 bg-rose-500/10'
                  : 'border-transparent text-slate-400 hover:text-slate-200'
              }`}
            >
              <Heart size={15} className="fill-current text-rose-500" />
              <span className="truncate">{isRtl ? 'Apple Health' : 'Apple Health'}</span>
            </button>

            <button
              onClick={() => setActiveTab('google')}
              className={`py-3 px-2 flex items-center justify-center gap-1.5 transition-all cursor-pointer border-b-2 ${
                activeTab === 'google'
                  ? 'border-emerald-500 text-emerald-400 bg-emerald-500/10'
                  : 'border-transparent text-slate-400 hover:text-slate-200'
              }`}
            >
              <Activity size={15} className="text-emerald-400" />
              <span className="truncate">{isRtl ? 'Google Fit' : 'Google Fit'}</span>
            </button>

            <button
              onClick={() => setActiveTab('data')}
              className={`py-3 px-2 flex items-center justify-center gap-1.5 transition-all cursor-pointer border-b-2 ${
                activeTab === 'data'
                  ? 'border-indigo-500 text-indigo-400 bg-indigo-500/10'
                  : 'border-transparent text-slate-400 hover:text-slate-200'
              }`}
            >
              <TrendingUp size={15} className="text-indigo-400" />
              <span className="truncate">{isRtl ? 'البيانات المتزامنة' : 'Synced Data'}</span>
            </button>

            <button
              onClick={() => setActiveTab('guide')}
              className={`py-3 px-2 flex items-center justify-center gap-1.5 transition-all cursor-pointer border-b-2 ${
                activeTab === 'guide'
                  ? 'border-amber-500 text-amber-400 bg-amber-500/10'
                  : 'border-transparent text-slate-400 hover:text-slate-200'
              }`}
            >
              <Flame size={15} className="text-amber-400" />
              <span className="truncate">{isRtl ? 'السكري والرياضة' : 'Diabetes & Exercise'}</span>
            </button>
          </div>

          {/* Modal Content */}
          <div className="p-4 sm:p-6 overflow-y-auto space-y-6 max-h-[70vh]">
            {/* 🍏 APPLE HEALTH TAB */}
            {activeTab === 'apple' && (
              <div className="space-y-5">
                {/* Apple Health Card */}
                <div className="p-5 rounded-2xl bg-gradient-to-br from-slate-950 to-slate-900 border border-rose-500/30 shadow-lg">
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex items-center gap-3">
                      <div className="w-12 h-12 rounded-2xl bg-rose-500/20 text-rose-400 flex items-center justify-center border border-rose-500/40 shrink-0">
                        <Heart size={24} className="fill-rose-500 text-rose-500" />
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <h4 className="text-base font-black text-white">Apple HealthKit</h4>
                          <span className="text-[10px] bg-rose-500/20 text-rose-300 font-bold px-2 py-0.5 rounded-full border border-rose-500/30">
                            iOS & HealthKit API
                          </span>
                        </div>
                        <p className="text-xs text-slate-400 mt-1">
                          {isRtl
                            ? 'مزامنة تلقائية مع تطبيق صحتي (Apple Health) وساعة آبل (Apple Watch)'
                            : 'Syncs with Apple Health app and Apple Watch records'}
                        </p>
                      </div>
                    </div>

                    {appleStatus.isConnected ? (
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => healthManager.syncData('apple_health')}
                          disabled={isSyncing}
                          className="p-2.5 bg-rose-500/20 hover:bg-rose-500/30 text-rose-300 rounded-xl transition-all cursor-pointer"
                          title={isRtl ? 'مزامنة الآن' : 'Sync Now'}
                        >
                          <RefreshCw size={16} className={isSyncing ? 'animate-spin' : ''} />
                        </button>
                        <button
                          onClick={handleDisconnectApple}
                          className="px-3 py-2 bg-red-500/20 hover:bg-red-500/30 text-red-300 font-bold rounded-xl text-xs transition-colors cursor-pointer"
                        >
                          {isRtl ? 'فصل الحساب' : 'Disconnect'}
                        </button>
                      </div>
                    ) : (
                      <button
                        onClick={() => setShowConnectForm('apple')}
                        className="px-4 py-2.5 bg-rose-500 hover:bg-rose-400 text-white font-black rounded-xl text-xs flex items-center gap-2 shadow-lg transition-all cursor-pointer"
                      >
                        <Zap size={15} />
                        <span>{isRtl ? 'توصيل Apple Health' : 'Connect Apple Health'}</span>
                      </button>
                    )}
                  </div>

                  {appleStatus.isConnected && (
                    <div className="mt-4 pt-3 border-t border-slate-800 flex items-center justify-between text-xs text-slate-400">
                      <span>
                        {isRtl ? 'الحساب المربوط:' : 'Account:'}{' '}
                        <strong className="text-white">{appleStatus.accountEmailOrId}</strong>
                      </span>
                      {appleStatus.lastSyncTimestamp && (
                        <span>
                          {isRtl ? 'آخر مزامنة:' : 'Last sync:'}{' '}
                          <strong className="text-rose-300">
                            {new Date(appleStatus.lastSyncTimestamp).toLocaleTimeString(isRtl ? 'ar-EG' : 'en-US')}
                          </strong>
                        </span>
                      )}
                    </div>
                  )}
                </div>

                {/* Connection Form Modal (Apple) */}
                {showConnectForm === 'apple' && (
                  <motion.div
                    initial={{ opacity: 0, y: -10 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="p-4 rounded-2xl bg-slate-950 border border-rose-500/40 space-y-3"
                  >
                    <h5 className="font-black text-sm text-white flex items-center gap-2">
                      <ShieldCheck size={16} className="text-rose-400" />
                      <span>{isRtl ? 'طلب تصريح Apple HealthKit' : 'Apple HealthKit Authorization'}</span>
                    </h5>
                    <p className="text-xs text-slate-300">
                      {isRtl
                        ? 'أدخل معرّف Apple ID أو انقر على تأكيد لمنح تطبيق بطل السكر أذونات قراءة الخطوات، الوزن، والنشاط.'
                        : 'Enter Apple ID or confirm to grant Hero Sugar permissions to read Steps, Weight, and Physical Activity.'}
                    </p>
                    <input
                      type="email"
                      value={appleEmailInput}
                      onChange={(e) => setAppleEmailInput(e.target.value)}
                      placeholder="mohammedsaid3443@gmail.com"
                      className="w-full px-3.5 py-2.5 rounded-xl bg-slate-900 border border-slate-700 text-white text-xs font-mono focus:border-rose-400 outline-none"
                    />
                    <div className="flex justify-end gap-2 pt-1">
                      <button
                        onClick={() => setShowConnectForm(null)}
                        className="px-3 py-2 rounded-xl text-xs font-bold text-slate-400 hover:text-white"
                      >
                        {isRtl ? 'إلغاء' : 'Cancel'}
                      </button>
                      <button
                        onClick={handleConnectApple}
                        disabled={isSyncing}
                        className="px-4 py-2 rounded-xl text-xs font-black bg-rose-500 hover:bg-rose-400 text-white flex items-center gap-1.5 cursor-pointer"
                      >
                        {isSyncing ? <RefreshCw size={14} className="animate-spin" /> : <Check size={14} />}
                        <span>{isRtl ? 'منح الأذونات والاتصال' : 'Grant & Connect'}</span>
                      </button>
                    </div>
                  </motion.div>
                )}

                {/* Apple HealthKit Permissions / Toggles */}
                <div className="space-y-3">
                  <label className="text-[11px] font-black text-slate-400 uppercase tracking-wider block">
                    {isRtl ? 'بيانات المزامنة المصرح بها (Apple HealthKit Metrics)' : 'Authorized HealthKit Metrics'}
                  </label>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {[
                      {
                        key: 'steps' as const,
                        name: isRtl ? 'عدد الخطوات اليومية' : 'Step Count',
                        desc: 'HKQuantityTypeIdentifierStepCount',
                        icon: Footprints,
                        color: 'text-rose-400',
                      },
                      {
                        key: 'weight' as const,
                        name: isRtl ? 'وزن الجسم ومؤشر الكتلة' : 'Body Mass & Weight',
                        desc: 'HKQuantityTypeIdentifierBodyMass',
                        icon: Scale,
                        color: 'text-indigo-400',
                      },
                      {
                        key: 'activity' as const,
                        name: isRtl ? 'السعرات ودقائق التمرين' : 'Active Energy & Exercise',
                        desc: 'HKQuantityTypeIdentifierActiveEnergyBurned',
                        icon: Flame,
                        color: 'text-amber-400',
                      },
                      {
                        key: 'bloodGlucose' as const,
                        name: isRtl ? 'قراءات سكر الدم' : 'Blood Glucose Records',
                        desc: 'HKQuantityTypeIdentifierBloodGlucose',
                        icon: Activity,
                        color: 'text-emerald-400',
                      },
                      {
                        key: 'insulin' as const,
                        name: isRtl ? 'جرعات الأنسولين' : 'Insulin Delivery Records',
                        desc: 'HKQuantityTypeIdentifierInsulinDelivery',
                        icon: Zap,
                        color: 'text-teal-400',
                      },
                    ].map((item) => (
                      <div
                        key={item.key}
                        className="p-3 rounded-2xl bg-slate-950/80 border border-slate-800 flex items-center justify-between"
                      >
                        <div className="flex items-center gap-3">
                          <item.icon size={18} className={item.color} />
                          <div>
                            <p className="text-xs font-bold text-white leading-none">{item.name}</p>
                            <p className="text-[10px] text-slate-500 font-mono mt-1">{item.desc}</p>
                          </div>
                        </div>

                        <input
                          type="checkbox"
                          checked={appleStatus.permissions[item.key]}
                          onChange={(e) => healthManager.setPermission('apple_health', item.key, e.target.checked)}
                          className="w-4 h-4 accent-rose-500 rounded cursor-pointer"
                        />
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* 🟢 GOOGLE FIT TAB */}
            {activeTab === 'google' && (
              <div className="space-y-5">
                {/* Google Fit Card */}
                <div className="p-5 rounded-2xl bg-gradient-to-br from-slate-950 to-slate-900 border border-emerald-500/30 shadow-lg">
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex items-center gap-3">
                      <div className="w-12 h-12 rounded-2xl bg-emerald-500/20 text-emerald-400 flex items-center justify-center border border-emerald-500/40 shrink-0">
                        <Activity size={24} className="text-emerald-400" />
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <h4 className="text-base font-black text-white">Google Fit & Health Connect</h4>
                          <span className="text-[10px] bg-emerald-500/20 text-emerald-300 font-bold px-2 py-0.5 rounded-full border border-emerald-500/30">
                            Google Fitness API
                          </span>
                        </div>
                        <p className="text-xs text-slate-400 mt-1">
                          {isRtl
                            ? 'مزامنة مباشرة مع Google Fit وتطبيق Health Connect في نظام أندرويد'
                            : 'Syncs with Google Fit, Android Health Connect, and Wear OS'}
                        </p>
                      </div>
                    </div>

                    {googleStatus.isConnected ? (
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => healthManager.syncData('google_fit')}
                          disabled={isSyncing}
                          className="p-2.5 bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-300 rounded-xl transition-all cursor-pointer"
                          title={isRtl ? 'مزامنة الآن' : 'Sync Now'}
                        >
                          <RefreshCw size={16} className={isSyncing ? 'animate-spin' : ''} />
                        </button>
                        <button
                          onClick={handleDisconnectGoogle}
                          className="px-3 py-2 bg-red-500/20 hover:bg-red-500/30 text-red-300 font-bold rounded-xl text-xs transition-colors cursor-pointer"
                        >
                          {isRtl ? 'فصل الحساب' : 'Disconnect'}
                        </button>
                      </div>
                    ) : (
                      <button
                        onClick={() => setShowConnectForm('google')}
                        className="px-4 py-2.5 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black rounded-xl text-xs flex items-center gap-2 shadow-lg transition-all cursor-pointer"
                      >
                        <Zap size={15} />
                        <span>{isRtl ? 'توصيل Google Fit' : 'Connect Google Fit'}</span>
                      </button>
                    )}
                  </div>

                  {googleStatus.isConnected && (
                    <div className="mt-4 pt-3 border-t border-slate-800 flex items-center justify-between text-xs text-slate-400">
                      <span>
                        {isRtl ? 'الحساب المربوط:' : 'Account:'}{' '}
                        <strong className="text-white">{googleStatus.accountEmailOrId}</strong>
                      </span>
                      {googleStatus.lastSyncTimestamp && (
                        <span>
                          {isRtl ? 'آخر مزامنة:' : 'Last sync:'}{' '}
                          <strong className="text-emerald-300">
                            {new Date(googleStatus.lastSyncTimestamp).toLocaleTimeString(isRtl ? 'ar-EG' : 'en-US')}
                          </strong>
                        </span>
                      )}
                    </div>
                  )}
                </div>

                {/* Connection Form Modal (Google) */}
                {showConnectForm === 'google' && (
                  <motion.div
                    initial={{ opacity: 0, y: -10 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="p-4 rounded-2xl bg-slate-950 border border-emerald-500/40 space-y-3"
                  >
                    <h5 className="font-black text-sm text-white flex items-center gap-2">
                      <ShieldCheck size={16} className="text-emerald-400" />
                      <span>{isRtl ? 'طلب إذن Google Fit و Health Connect' : 'Google Fit Authorization'}</span>
                    </h5>
                    <p className="text-xs text-slate-300">
                      {isRtl
                        ? 'أدخل بريد حساب جوجل لمزامنة السجلات الحيوية للبطل.'
                        : 'Connect Google account to sync steps, body metrics, and physical activity.'}
                    </p>
                    <input
                      type="email"
                      value={googleEmailInput}
                      onChange={(e) => setGoogleEmailInput(e.target.value)}
                      placeholder="mohammedsaid3443@gmail.com"
                      className="w-full px-3.5 py-2.5 rounded-xl bg-slate-900 border border-slate-700 text-white text-xs font-mono focus:border-emerald-400 outline-none"
                    />
                    <div className="flex justify-end gap-2 pt-1">
                      <button
                        onClick={() => setShowConnectForm(null)}
                        className="px-3 py-2 rounded-xl text-xs font-bold text-slate-400 hover:text-white"
                      >
                        {isRtl ? 'إلغاء' : 'Cancel'}
                      </button>
                      <button
                        onClick={handleConnectGoogle}
                        disabled={isSyncing}
                        className="px-4 py-2 rounded-xl text-xs font-black bg-emerald-500 hover:bg-emerald-400 text-slate-950 flex items-center gap-1.5 cursor-pointer"
                      >
                        {isSyncing ? <RefreshCw size={14} className="animate-spin" /> : <Check size={14} />}
                        <span>{isRtl ? 'تأكيد والاتصال' : 'Authorize & Connect'}</span>
                      </button>
                    </div>
                  </motion.div>
                )}

                {/* Google Fit Permissions / Toggles */}
                <div className="space-y-3">
                  <label className="text-[11px] font-black text-slate-400 uppercase tracking-wider block">
                    {isRtl ? 'بيانات المزامنة المصرح بها (Google Fit Data Types)' : 'Authorized Google Fit Metrics'}
                  </label>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {[
                      {
                        key: 'steps' as const,
                        name: isRtl ? 'الخطوات اليومية' : 'Daily Step Count',
                        desc: 'fitness.activity.read / steps',
                        icon: Footprints,
                        color: 'text-emerald-400',
                      },
                      {
                        key: 'weight' as const,
                        name: isRtl ? 'وزن الجسم' : 'Body Weight',
                        desc: 'fitness.body.read / weight',
                        icon: Scale,
                        color: 'text-indigo-400',
                      },
                      {
                        key: 'activity' as const,
                        name: isRtl ? 'النشاط البدني والسعرات' : 'Physical Activity & Calories',
                        desc: 'fitness.activity.read / active_minutes',
                        icon: Flame,
                        color: 'text-amber-400',
                      },
                      {
                        key: 'bloodGlucose' as const,
                        name: isRtl ? 'قراءات السكر' : 'Blood Glucose',
                        desc: 'fitness.blood_glucose.read',
                        icon: Activity,
                        color: 'text-rose-400',
                      },
                      {
                        key: 'insulin' as const,
                        name: isRtl ? 'جرعات الأنسولين' : 'Insulin Logs',
                        desc: 'fitness.insulin.write',
                        icon: Zap,
                        color: 'text-teal-400',
                      },
                    ].map((item) => (
                      <div
                        key={item.key}
                        className="p-3 rounded-2xl bg-slate-950/80 border border-slate-800 flex items-center justify-between"
                      >
                        <div className="flex items-center gap-3">
                          <item.icon size={18} className={item.color} />
                          <div>
                            <p className="text-xs font-bold text-white leading-none">{item.name}</p>
                            <p className="text-[10px] text-slate-500 font-mono mt-1">{item.desc}</p>
                          </div>
                        </div>

                        <input
                          type="checkbox"
                          checked={googleStatus.permissions[item.key]}
                          onChange={(e) => healthManager.setPermission('google_fit', item.key, e.target.checked)}
                          className="w-4 h-4 accent-emerald-500 rounded cursor-pointer"
                        />
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* 📈 SYNCED DATA TAB */}
            {activeTab === 'data' && (
              <div className="space-y-5">
                {/* Metrics Highlights */}
                <div className="grid grid-cols-3 gap-3">
                  <div className="p-4 rounded-2xl bg-slate-950 border border-slate-800 text-center space-y-1">
                    <Footprints size={20} className="mx-auto text-emerald-400" />
                    <p className="text-[10px] text-slate-400 font-bold uppercase">{isRtl ? 'الخطوات اليوم' : 'Steps Today'}</p>
                    <p className="text-xl font-black text-white">{healthData.todaySteps.toLocaleString()}</p>
                    <p className="text-[10px] text-emerald-400 font-bold">{healthData.distanceKm} km</p>
                  </div>

                  <div className="p-4 rounded-2xl bg-slate-950 border border-slate-800 text-center space-y-1">
                    <Scale size={20} className="mx-auto text-indigo-400" />
                    <p className="text-[10px] text-slate-400 font-bold uppercase">{isRtl ? 'الوزن الحالي' : 'Hero Weight'}</p>
                    <p className="text-xl font-black text-white">{healthData.todayWeight || '--'} kg</p>
                    <p className="text-[10px] text-indigo-400 font-bold">{isRtl ? 'طبيعي للبطل' : 'Healthy Range'}</p>
                  </div>

                  <div className="p-4 rounded-2xl bg-slate-950 border border-slate-800 text-center space-y-1">
                    <Flame size={20} className="mx-auto text-amber-400" />
                    <p className="text-[10px] text-slate-400 font-bold uppercase">{isRtl ? 'النشاط واللعب' : 'Activity'}</p>
                    <p className="text-xl font-black text-white">{healthData.todayActiveMinutes} min</p>
                    <p className="text-[10px] text-amber-400 font-bold">{healthData.todayCaloriesBurned} kcal</p>
                  </div>
                </div>

                {/* Quick Add Manual Record */}
                <div className="p-4 rounded-2xl bg-slate-950 border border-slate-800 space-y-3">
                  <div className="flex items-center justify-between">
                    <h5 className="text-xs font-black text-white flex items-center gap-1.5">
                      <Plus size={15} className="text-emerald-400" />
                      <span>{isRtl ? 'إضافة قياس يدوي (خطوات / وزن / نشاط)' : 'Add Manual Metric Log'}</span>
                    </h5>
                    <div className="flex gap-1.5">
                      {(['step', 'weight', 'activity'] as const).map((t) => (
                        <button
                          key={t}
                          onClick={() => setManualType(t)}
                          className={`px-2.5 py-1 rounded-lg text-[10px] font-bold cursor-pointer transition-colors ${
                            manualType === t ? 'bg-emerald-500 text-slate-950' : 'bg-slate-800 text-slate-300'
                          }`}
                        >
                          {t === 'step' ? (isRtl ? 'خطوات' : 'Steps') : t === 'weight' ? (isRtl ? 'وزن' : 'Weight') : (isRtl ? 'نشاط' : 'Activity')}
                        </button>
                      ))}
                    </div>
                  </div>

                  {manualType && (
                    <div className="pt-2 border-t border-slate-800 flex items-center gap-2 flex-wrap">
                      <input
                        type="number"
                        placeholder={
                          manualType === 'step'
                            ? (isRtl ? 'عدد الخطوات (مثال: 9500)' : 'Steps (e.g. 9500)')
                            : manualType === 'weight'
                            ? (isRtl ? 'الوزن بالكيلوجرام (مثال: 35.2)' : 'Weight in kg (e.g. 35.2)')
                            : (isRtl ? 'دقائق النشاط (مثال: 45)' : 'Active minutes (e.g. 45)')
                        }
                        value={manualVal}
                        onChange={(e) => setManualVal(e.target.value)}
                        className="px-3 py-1.5 bg-slate-900 border border-slate-700 rounded-xl text-xs text-white flex-1 min-w-[140px]"
                      />

                      {manualType === 'activity' && (
                        <input
                          type="number"
                          placeholder={isRtl ? 'سعرات (اختياري)' : 'Calories (optional)'}
                          value={manualCalVal}
                          onChange={(e) => setManualCalVal(e.target.value)}
                          className="px-3 py-1.5 bg-slate-900 border border-slate-700 rounded-xl text-xs text-white w-28"
                        />
                      )}

                      <button
                        onClick={handleAddManualRecord}
                        className="px-3 py-1.5 bg-emerald-400 hover:bg-emerald-300 text-slate-950 font-black rounded-xl text-xs cursor-pointer"
                      >
                        {isRtl ? 'حفظ القياس' : 'Save Record'}
                      </button>
                    </div>
                  )}
                </div>

                {/* Audit & Sync Log Terminal */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <label className="text-[11px] font-black text-slate-400 uppercase tracking-wider block">
                      {isRtl ? 'سجل المزامنة المباشر والتشفير' : 'Real-time Sync & Security Audit'}
                    </label>
                    <span className="text-[10px] text-slate-500 font-mono">
                      {logs.length} {isRtl ? 'سجل' : 'events'}
                    </span>
                  </div>

                  <div className="p-3 rounded-2xl bg-slate-950 border border-slate-800 font-mono text-[11px] space-y-2 max-h-48 overflow-y-auto">
                    {logs.length === 0 ? (
                      <p className="text-slate-500 text-center py-2 text-[10px]">
                        {isRtl ? 'لا توجد سجلات بعد' : 'No sync logs recorded yet'}
                      </p>
                    ) : (
                      logs.map((log) => (
                        <div key={log.id} className="flex items-start gap-2 leading-relaxed">
                          <span className="text-slate-500 text-[10px] shrink-0">{log.timestamp}</span>
                          <span className="text-[9px] px-1.5 py-0.2 rounded font-bold uppercase shrink-0 bg-slate-800 text-slate-300">
                            {log.source === 'apple_health' ? 'Apple' : log.source === 'google_fit' ? 'Google' : 'System'}
                          </span>
                          <span
                            className={
                              log.type === 'success'
                                ? 'text-emerald-400 font-medium'
                                : log.type === 'warn'
                                ? 'text-amber-400 font-medium'
                                : log.type === 'error'
                                ? 'text-red-400 font-medium'
                                : 'text-slate-300'
                            }
                          >
                            {log.message}
                          </span>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* 🩺 DIABETES & EXERCISE GUIDE TAB */}
            {activeTab === 'guide' && (
              <div className="space-y-4">
                {/* Clinical Synergy Notice */}
                <div className="p-4 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-100 space-y-2">
                  <div className="flex items-center gap-2">
                    <Activity size={18} className="text-emerald-400" />
                    <h4 className="font-black text-sm text-white">
                      {isRtl ? 'كيف يؤثر النشاط والخطوات على سكر البطل؟' : 'How Physical Activity Affects Diabetes'}
                    </h4>
                  </div>
                  <p className="text-xs leading-relaxed text-slate-300">
                    {isRtl
                      ? healthData.diabetesInsights.impactSummaryAr
                      : healthData.diabetesInsights.impactSummaryEn}
                  </p>
                </div>

                {/* Precautions Checklist */}
                <div className="p-4 rounded-2xl bg-slate-950 border border-slate-800 space-y-3">
                  <h5 className="font-black text-xs uppercase tracking-wider text-slate-300 flex items-center gap-2">
                    <ShieldCheck size={16} className="text-amber-400" />
                    <span>{isRtl ? 'إرشادات الأمان الطبي أثناء الرياضة للبطل' : 'Clinical Exercise Safety Guidelines'}</span>
                  </h5>

                  <div className="space-y-2">
                    {(isRtl
                      ? healthData.diabetesInsights.exercisePrecautionsAr
                      : healthData.diabetesInsights.exercisePrecautionsEn
                    ).map((tip, idx) => (
                      <div key={idx} className="flex items-start gap-2.5 text-xs text-slate-300">
                        <CheckCircle2 size={15} className="text-emerald-400 shrink-0 mt-0.5" />
                        <span className="leading-relaxed">{tip}</span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Weight Tracking Importance */}
                <div className="p-4 rounded-2xl bg-slate-950 border border-slate-800 space-y-2">
                  <div className="flex items-center gap-2">
                    <Scale size={16} className="text-indigo-400" />
                    <h5 className="font-black text-xs text-white">
                      {isRtl ? 'أهمية مزامنة الوزن لمعاملات الأنسولين' : 'Weight Tracking & Insulin Dosing'}
                    </h5>
                  </div>
                  <p className="text-xs text-slate-300 leading-relaxed">
                    {isRtl
                      ? 'نمو البطل وزيادة الوزن الطبيعية تتطلب تعديل الجرعة اليومية الكلية (TDD) ومعامل الكربوهيدرات (I:C) وحساسية الأنسولين (ISF). مزامنة الوزن من Apple Health أو Google Fit تساعد طبيبك في تحديث الخطة بدقة.'
                      : 'As the Hero grows, weight changes necessitate adjusting Total Daily Dose (TDD), Insulin-to-Carb (I:C) ratios, and Correction Factors (ISF). Continuous weight sync ensures accurate dosage calculations.'}
                  </p>
                </div>
              </div>
            )}
          </div>

          {/* Footer Actions */}
          <div className="p-4 bg-slate-950 border-t border-slate-800 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-slate-400 text-xs">
              <ShieldCheck size={15} className="text-emerald-400" />
              <span className="text-[11px]">
                {isRtl ? 'البيانات مشفرة ومحفوظة بخصوصية تامة' : 'End-to-end encrypted on device'}
              </span>
            </div>

            <button
              onClick={onClose}
              className="px-5 py-2.5 bg-slate-800 hover:bg-slate-700 text-white font-black rounded-xl text-xs transition-all cursor-pointer"
            >
              {isRtl ? 'إغلاق' : 'Close'}
            </button>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
};

export default UnifiedHealthConnectorModal;
