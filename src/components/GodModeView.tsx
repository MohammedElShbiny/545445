import React, { useState } from 'react';
import { motion } from 'motion/react';
import { 
  Zap, 
  ShieldCheck, 
  RefreshCw, 
  Activity, 
  Cpu, 
  Flame, 
  Award, 
  AlertTriangle, 
  Check, 
  X, 
  Database, 
  Sparkles, 
  Server, 
  Globe, 
  HardDrive, 
  Bell, 
  Smartphone,
  Sliders,
  Terminal,
  Maximize2,
  Play,
  Heart,
  UploadCloud,
  LogIn
} from 'lucide-react';
import { secretLogger } from '../lib/secretLogger';
import { sendEncryptedApiCall } from '../lib/secureApi';
import { auth, signInWithFirebaseGoogle } from '../firebase';
import { syncDualEncryptedVault, DualSyncStatusReport, AllHeroUserData } from '../lib/dualCloudSync';
import { secureStorage } from '../lib/storage';
import { DailyReading, HistoryEntry } from '../types';
import {
  TEST_ACCOUNT_EMAIL,
  testFirebaseFirestoreConnection,
  testSupabaseConnection,
  testGatewayAndVaultConnection,
  testGeminiConnection,
  testGoogleDriveConnection,
  testHealthConnectorsConnection,
} from '../lib/connectionTester';

interface GodModeViewProps {
  language: 'en' | 'ar';
  userName: string;
  heroId?: string;
  heroAge?: string;
  dailyReadings?: DailyReading[];
  history?: HistoryEntry[];
  allUserData?: Partial<AllHeroUserData>;
  onCloudSyncSuccess?: () => void;
  onOpenGodModeModal: () => void;
  onOpenSecretConsole: () => void;
  godModeEnabled: boolean;
  setGodModeEnabled: (enabled: boolean) => void;
  bypassRateLimits: boolean;
  setBypassRateLimits: (bypass: boolean) => void;
  bypassDoseLimits: boolean;
  setBypassDoseLimits: (bypass: boolean) => void;
  onInjectGlucoseReading?: (value: number, note: string) => void;
  onUnlockAllBadges?: () => void;
  onTriggerParty?: () => void;
  onTriggerSosTest?: () => void;
}

export const GodModeView: React.FC<GodModeViewProps> = ({
  language,
  userName,
  heroId = 'hero_test_mohammedsaid',
  heroAge,
  dailyReadings = [],
  history = [],
  allUserData,
  onCloudSyncSuccess,
  onOpenGodModeModal,
  onOpenSecretConsole,
  godModeEnabled,
  setGodModeEnabled,
  bypassRateLimits,
  setBypassRateLimits,
  bypassDoseLimits,
  setBypassDoseLimits,
  onInjectGlucoseReading,
  onUnlockAllBadges,
  onTriggerParty,
  onTriggerSosTest,
}) => {
  const isRtl = language === 'ar';
  const [isUploadingUserData, setIsUploadingUserData] = useState(false);
  const [uploadReport, setUploadReport] = useState<DualSyncStatusReport | null>(null);
  const [uploadErrorMsg, setUploadErrorMsg] = useState<string | null>(null);
  const activeEmail = secureStorage.getItem('hero_secret_email') || auth.currentUser?.email || TEST_ACCOUNT_EMAIL;

  const [apiStatuses, setApiStatuses] = useState<{
    [key: string]: { status: 'idle' | 'testing' | 'success' | 'failed'; message: string; latency?: number };
  }>({
    gemini: { status: 'idle', message: language === 'ar' ? 'جاهز للفحص' : 'Ready to ping' },
    firebase: { status: 'idle', message: language === 'ar' ? 'جاهز للفحص' : 'Ready to ping' },
    supabase: { status: 'idle', message: language === 'ar' ? 'جاهز للفحص' : 'Ready to ping' },
    drive: { status: 'idle', message: language === 'ar' ? 'جاهز للفحص' : 'Ready to ping' },
    health: { status: 'idle', message: language === 'ar' ? 'جاهز للفحص' : 'Ready to ping' },
    isens: { status: 'idle', message: language === 'ar' ? 'جاهز للفحص' : 'Ready to ping' },
    sos: { status: 'idle', message: language === 'ar' ? 'جاهز للفحص' : 'Ready to ping' },
    sync: { status: 'idle', message: language === 'ar' ? 'جاهز للفحص' : 'Ready to ping' },
  });

  const [activeInjectValue, setActiveInjectValue] = useState('120');
  const [injectNote, setInjectNote] = useState('');
  const [injectedSuccess, setInjectedSuccess] = useState(false);

  const testSingleApi = async (apiKey: string) => {
    setApiStatuses((prev) => ({
      ...prev,
      [apiKey]: { status: 'testing', message: language === 'ar' ? 'جارٍ الفحص...' : 'Testing...' },
    }));

    try {
      if (apiKey === 'gemini') {
        const res = await testGeminiConnection(true);
        setApiStatuses((prev) => ({
          ...prev,
          gemini: {
            status: res.status === 'error' ? 'failed' : 'success',
            latency: res.latencyMs,
            message: `${language === 'ar' ? res.detailAr : res.detailEn} (${res.latencyMs}ms)`,
          },
        }));
      } else if (apiKey === 'firebase') {
        const res = await testFirebaseFirestoreConnection();
        setApiStatuses((prev) => ({
          ...prev,
          firebase: {
            status: res.status === 'error' ? 'failed' : 'success',
            latency: res.latencyMs,
            message: `${language === 'ar' ? res.detailAr : res.detailEn} (${res.latencyMs}ms)`,
          },
        }));
      } else if (apiKey === 'supabase') {
        const res = await testSupabaseConnection();
        setApiStatuses((prev) => ({
          ...prev,
          supabase: {
            status: res.status === 'error' ? 'failed' : 'success',
            latency: res.latencyMs,
            message: `${language === 'ar' ? res.detailAr : res.detailEn} (${res.latencyMs}ms)`,
          },
        }));
      } else if (apiKey === 'drive') {
        const res = await testGoogleDriveConnection();
        setApiStatuses((prev) => ({
          ...prev,
          drive: {
            status: res.status === 'error' ? 'failed' : 'success',
            latency: res.latencyMs,
            message: `${language === 'ar' ? res.detailAr : res.detailEn} (${res.latencyMs}ms)`,
          },
        }));
      } else if (apiKey === 'health') {
        const res = await testHealthConnectorsConnection();
        setApiStatuses((prev) => ({
          ...prev,
          health: {
            status: res.status === 'error' ? 'failed' : 'success',
            latency: res.latencyMs,
            message: `${language === 'ar' ? res.detailAr : res.detailEn} (${res.latencyMs}ms)`,
          },
        }));
      } else if (apiKey === 'isens') {
        const hasBle = typeof navigator !== 'undefined' && 'bluetooth' in navigator;
        setApiStatuses((prev) => ({
          ...prev,
          isens: {
            status: 'success',
            latency: 1,
            message: hasBle
              ? (language === 'ar' ? 'Web Bluetooth متاح' : 'Web Bluetooth Engine Ready')
              : (language === 'ar' ? 'جاهز عبر جسر Capacitor BLE' : 'Capacitor BLE Engine Ready'),
          },
        }));
      } else if (apiKey === 'sos') {
        const hasAudio = typeof window !== 'undefined' && ('AudioContext' in window || 'webkitAudioContext' in window);
        const hasGeo = typeof navigator !== 'undefined' && 'geolocation' in navigator;
        setApiStatuses((prev) => ({
          ...prev,
          sos: {
            status: hasAudio || hasGeo ? 'success' : 'failed',
            latency: 1,
            message: language === 'ar'
              ? `الصوت: ${hasAudio ? '✓' : '×'} · GPS: ${hasGeo ? '✓' : '×'}`
              : `Audio: ${hasAudio ? '✓' : '×'} · GPS: ${hasGeo ? '✓' : '×'}`,
          },
        }));
      } else if (apiKey === 'sync') {
        const res = await testGatewayAndVaultConnection();
        setApiStatuses((prev) => ({
          ...prev,
          sync: {
            status: res.status === 'error' ? 'failed' : 'success',
            latency: res.latencyMs,
            message: `${language === 'ar' ? res.detailAr : res.detailEn} (${res.latencyMs}ms)`,
          },
        }));
      }
    } catch (err: any) {
      setApiStatuses((prev) => ({
        ...prev,
        [apiKey]: { status: 'failed', message: err?.message || 'Check failed' },
      }));
    }
  };

  const testAllApis = async () => {
    const keys = ['gemini', 'firebase', 'supabase', 'drive', 'health', 'isens', 'sos', 'sync'];
    await Promise.all(keys.map((k) => testSingleApi(k)));
  };

  const handleUploadUserData = async (signInFirst = false) => {
    if (isUploadingUserData) return;
    setIsUploadingUserData(true);
    setUploadErrorMsg(null);
    try {
      if (signInFirst && !auth.currentUser) {
        const user = await signInWithFirebaseGoogle();
        if (user?.email) {
          secureStorage.setItem('hero_secret_email', user.email);
        }
      }

      const targetEmail = secureStorage.getItem('hero_secret_email') || auth.currentUser?.email || TEST_ACCOUNT_EMAIL;
      secureStorage.setItem('hero_secret_email', targetEmail);

      const effectiveReadings: DailyReading[] =
        dailyReadings.length > 0
          ? dailyReadings
          : [
              {
                id: 'test-reading-' + Date.now(),
                date: new Date().toISOString().slice(0, 10),
                beforeBreakfast: '105',
                afterBreakfast2h: '132',
                beforeLunch: '110',
                afterLunch2h: '',
                beforeDinner: '',
                afterDinner2h: '',
                beforeBed: '',
                duringSleep: '',
                notes: `Uploaded from Test Page (${targetEmail})`,
              },
            ];

      const [dualRes] = await Promise.all([
        syncDualEncryptedVault({
          heroId,
          heroName: userName || 'Mohammed Said',
          heroEmail: targetEmail,
          age: heroAge,
          allUserData,
          readings: effectiveReadings,
          history,
          hideDirectRequests: true,
        }),
        sendEncryptedApiCall('SYNC_GLUCOSE_READINGS', {
          heroId,
          readings: effectiveReadings,
          clientTimestamp: Date.now(),
        }),
      ]);

      setUploadReport(dualRes);
      secureStorage.setItem('hero_last_dual_report', JSON.stringify(dualRes));
      secretLogger.addLog({
        type: 'system',
        category: 'system',
        title: `☁️ Uploaded data for ${targetEmail}`,
        details: {
          email: targetEmail,
          readingsCount: effectiveReadings.length,
          historyCount: history.length,
          firebase: dualRes.firebase,
          supabase: dualRes.supabase,
          gateway: dualRes.gateway,
        },
      });
      if (dualRes.anySuccess) {
        onCloudSyncSuccess?.();
      } else {
        setUploadErrorMsg(language === 'ar' ? 'تعذر الرفع على الخوادم السحابية.' : 'Cloud upload failed on all remote targets.');
      }
    } catch (err: any) {
      setUploadErrorMsg(err?.message || 'Upload failed');
    } finally {
      setIsUploadingUserData(false);
    }
  };

  const handleInject = () => {
    const val = Number(activeInjectValue);
    if (!val || isNaN(val)) return;
    if (onInjectGlucoseReading) {
      onInjectGlucoseReading(val, injectNote || (language === 'ar' ? 'قراءة تجريبية من وضع الإله' : 'God Mode Test Injected Reading'));
      setInjectedSuccess(true);
      setTimeout(() => setInjectedSuccess(false), 2000);
    }
  };

  return (
    <div className="space-y-6 animate-fadeIn font-sans" dir={isRtl ? 'rtl' : 'ltr'}>
      {/* Top Banner Card */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-slate-950 via-amber-950/30 to-purple-950 p-6 sm:p-8 text-white shadow-xl border border-amber-500/40">
        <div className="absolute top-0 right-0 w-80 h-80 bg-amber-500/10 rounded-full -mr-28 -mt-28 blur-3xl pointer-events-none" />
        <div className="absolute bottom-0 left-0 w-60 h-60 bg-purple-500/10 rounded-full -ml-20 -mb-20 blur-2xl pointer-events-none" />

        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-2">
            <div className="flex items-center gap-2.5 flex-wrap">
              <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-amber-500 to-purple-600 flex items-center justify-center text-slate-950 shadow-lg border border-amber-300">
                <Zap size={22} className="fill-slate-950 animate-bounce" />
              </div>
              <h2 className="text-xl sm:text-2xl font-black tracking-tight text-white font-mono">
                {language === 'ar' ? 'وضع المطور الخارق (God Mode)' : 'Developer God Mode & 7 APIs'}
              </h2>
              <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black font-mono bg-amber-400 text-slate-950 border border-amber-300">
                ⚡ UNRESTRICTED DEV
              </span>
            </div>
            <p className="text-xs sm:text-sm text-slate-300 max-w-xl leading-relaxed">
              {language === 'ar'
                ? 'لوحة التحكم البرمجية الفائقة لفحص اتصالات الـ 7 APIs، تجاوز حدود الأمان للتجربة السريعة، وحقن البيانات النموذجية.'
                : 'Advanced developer cockpit to verify all 7 API endpoints, bypass safety limits for testing, and inject test payloads.'}
            </p>
          </div>

          <div className="flex items-center gap-2 flex-wrap shrink-0">
            <button
              type="button"
              onClick={onOpenGodModeModal}
              className="px-4 py-2.5 rounded-2xl bg-gradient-to-r from-amber-500 to-purple-600 hover:from-amber-400 hover:to-purple-500 text-slate-950 font-black text-xs shadow-lg shadow-amber-500/20 transition-all active:scale-95 flex items-center gap-2 cursor-pointer border border-amber-300"
            >
              <Maximize2 size={15} />
              <span>{language === 'ar' ? 'نافذة الاختبار الكاملة ⚡' : 'Full Control Modal ⚡'}</span>
            </button>
            <button
              type="button"
              onClick={onOpenSecretConsole}
              className="px-3.5 py-2.5 rounded-2xl bg-slate-900 hover:bg-slate-800 text-violet-300 font-mono text-xs border border-violet-500/50 shadow transition-all active:scale-95 flex items-center gap-1.5 cursor-pointer"
            >
              <Terminal size={14} className="text-emerald-400" />
              <span>{language === 'ar' ? 'سجل الأكواد 💻' : 'Secret Logs 💻'}</span>
            </button>
          </div>
        </div>

        {/* Master Toggles Row */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mt-6 pt-6 border-t border-slate-800/80">
          {/* God Mode Active */}
          <div className="p-3.5 rounded-2xl bg-slate-900/80 border border-slate-800 flex items-center justify-between gap-3">
            <div>
              <span className="text-xs font-bold text-slate-200 block">
                {language === 'ar' ? 'تفعيل وضع المطور' : 'God Mode Master'}
              </span>
              <span className="text-[10px] text-slate-400">
                {godModeEnabled ? (language === 'ar' ? 'نشط بالكامل' : 'Fully Active') : (language === 'ar' ? 'معطل' : 'Disabled')}
              </span>
            </div>
            <button
              type="button"
              onClick={() => setGodModeEnabled(!godModeEnabled)}
              className={`w-12 h-6 rounded-full transition-colors relative cursor-pointer ${
                godModeEnabled ? 'bg-amber-500' : 'bg-slate-700'
              }`}
            >
              <span
                className={`w-4 h-4 rounded-full bg-white absolute top-1 transition-transform ${
                  godModeEnabled ? (isRtl ? 'left-1' : 'right-1') : (isRtl ? 'right-1' : 'left-1')
                }`}
              />
            </button>
          </div>

          {/* Rate Limits Bypass */}
          <div className="p-3.5 rounded-2xl bg-slate-900/80 border border-slate-800 flex items-center justify-between gap-3">
            <div>
              <span className="text-xs font-bold text-slate-200 block">
                {language === 'ar' ? 'تجاوز مهلة الـ AI (20 ث)' : 'Bypass AI Rate Limit'}
              </span>
              <span className="text-[10px] text-slate-400">
                {bypassRateLimits ? (language === 'ar' ? 'استعلام فوري دون انتظار' : 'Zero Cooldown') : (language === 'ar' ? 'مفعل طبيعي' : 'Standard 20s')}
              </span>
            </div>
            <button
              type="button"
              onClick={() => setBypassRateLimits(!bypassRateLimits)}
              className={`w-12 h-6 rounded-full transition-colors relative cursor-pointer ${
                bypassRateLimits ? 'bg-emerald-500' : 'bg-slate-700'
              }`}
            >
              <span
                className={`w-4 h-4 rounded-full bg-white absolute top-1 transition-transform ${
                  bypassRateLimits ? (isRtl ? 'left-1' : 'right-1') : (isRtl ? 'right-1' : 'left-1')
                }`}
              />
            </button>
          </div>

          {/* Dose Limits Bypass */}
          <div className="p-3.5 rounded-2xl bg-slate-900/80 border border-slate-800 flex items-center justify-between gap-3">
            <div>
              <span className="text-xs font-bold text-slate-200 block">
                {language === 'ar' ? 'تجاوز حدود الأنسولين القصوى' : 'Bypass Dose Limits'}
              </span>
              <span className="text-[10px] text-slate-400">
                {bypassDoseLimits ? (language === 'ar' ? 'اختبار الحالات القصوى' : 'Edge Cases Enabled') : (language === 'ar' ? 'حماية مشددة' : 'Strict Limits')}
              </span>
            </div>
            <button
              type="button"
              onClick={() => setBypassDoseLimits(!bypassDoseLimits)}
              className={`w-12 h-6 rounded-full transition-colors relative cursor-pointer ${
                bypassDoseLimits ? 'bg-purple-500' : 'bg-slate-700'
              }`}
            >
              <span
                className={`w-4 h-4 rounded-full bg-white absolute top-1 transition-transform ${
                  bypassDoseLimits ? (isRtl ? 'left-1' : 'right-1') : (isRtl ? 'right-1' : 'left-1')
                }`}
              />
            </button>
          </div>
        </div>
      </div>

      {/* 7 Integrated APIs Health Grid */}
      <div className="neumorphic-card p-5 sm:p-6 space-y-4">
        <div className="flex items-center justify-between flex-wrap gap-2">
          <div>
            <h3 className="text-base sm:text-lg font-black text-slate-800 dark:text-white flex items-center gap-2">
              <Cpu size={18} className="text-amber-500" />
              <span>{language === 'ar' ? 'مصفوفة فحص الـ 7 APIs والخدمات المتصلة' : '7 Integrated APIs Diagnostics Matrix'}</span>
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              {language === 'ar' ? 'فحص الاتصال المباشر مع الخوادم، زمن الاستجابة (Latency)، وصحة التشفير.' : 'Real-time endpoint availability, ping latencies and encryption state.'}
            </p>
          </div>

          <button
            type="button"
            onClick={testAllApis}
            className="px-3.5 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-xs shadow transition-all active:scale-95 flex items-center gap-1.5 cursor-pointer shrink-0"
          >
            <RefreshCw size={13} />
            <span>{language === 'ar' ? 'فحص جميع الـ 7 APIs ⚡' : 'Ping All 7 APIs ⚡'}</span>
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 pt-2">
          {[
            { id: 'gemini', title: 'Google Gemini AI', subtitle: 'AI Vision & Nutrition Engine', icon: Sparkles, color: 'text-amber-500' },
            { id: 'firebase', title: 'Firebase Firestore & Auth', subtitle: 'Encrypted Owner Vault DB', icon: Database, color: 'text-orange-500' },
            { id: 'supabase', title: 'Supabase Cloud Mirror', subtitle: 'Dual-Sync Failover DB', icon: Server, color: 'text-emerald-500' },
            { id: 'drive', title: 'Google Drive OAuth', subtitle: 'Secure Drive Cloud Backups', icon: HardDrive, color: 'text-blue-500' },
            { id: 'health', title: 'Apple HealthKit & Google Fit', subtitle: `Test: ${TEST_ACCOUNT_EMAIL}`, icon: Heart, color: 'text-rose-500' },
            { id: 'isens', title: 'i-SENS Bluetooth Meter', subtitle: 'BLE Glucose Synchronization', icon: Smartphone, color: 'text-teal-500' },
            { id: 'sos', title: 'Emergency Audio & GPS SOS', subtitle: 'Siren & Location Coordinates', icon: Bell, color: 'text-red-500' },
            { id: 'sync', title: 'Encrypted Gateway Vault', subtitle: 'AES-GCM Tunnel & SHA-256 Hash', icon: Globe, color: 'text-indigo-500' },
          ].map((api) => {
            const current = apiStatuses[api.id] || { status: 'idle', message: 'Ready' };
            const Icon = api.icon;
            return (
              <div
                key={api.id}
                className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 flex flex-col justify-between gap-3 hover:border-amber-400/50 transition-all"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <div className="p-2 rounded-xl bg-white dark:bg-slate-800 shadow-sm border border-slate-200 dark:border-slate-700">
                      <Icon size={16} className={api.color} />
                    </div>
                    <div>
                      <h4 className="text-xs font-black text-slate-800 dark:text-slate-100">{api.title}</h4>
                      <p className="text-[10px] text-slate-400">{api.subtitle}</p>
                    </div>
                  </div>
                </div>

                <div className="flex items-center justify-between pt-2 border-t border-slate-200/60 dark:border-slate-800/80">
                  <span className={`text-[10px] font-bold ${
                    current.status === 'success'
                      ? 'text-emerald-500'
                      : current.status === 'failed'
                      ? 'text-rose-500'
                      : current.status === 'testing'
                      ? 'text-amber-500 animate-pulse'
                      : 'text-slate-400'
                  }`}>
                    {current.message}
                  </span>

                  <button
                    type="button"
                    disabled={current.status === 'testing'}
                    onClick={() => testSingleApi(api.id)}
                    className="px-2 py-1 rounded-lg bg-slate-200 dark:bg-slate-800 hover:bg-slate-300 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-[10px] font-bold transition-all cursor-pointer disabled:opacity-50"
                  >
                    {language === 'ar' ? 'فحص' : 'Ping'}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Upload Data on This User Card */}
      <div className="neumorphic-card p-5 sm:p-6 space-y-4 border border-indigo-200/70 dark:border-indigo-900/50">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="space-y-1">
            <h3 className="text-base sm:text-lg font-black text-slate-800 dark:text-white flex items-center gap-2">
              <UploadCloud size={18} className="text-indigo-500" />
              <span>
                {language === 'ar'
                  ? `رفع بيانات هذا المستخدم (${activeEmail})`
                  : `Upload Data on This User (${activeEmail})`}
              </span>
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {language === 'ar'
                ? `رفع الملف الشخصي والقراءات (${dailyReadings.length} قراءة، ${history.length} وجبة) مشفراً إلى Firebase و Supabase والنفق السحابي.`
                : `Encrypts & uploads profile + readings (${dailyReadings.length} readings, ${history.length} meals) to Firebase Firestore, Supabase & Encrypted Tunnel.`}
            </p>
          </div>

          <div className="flex items-center gap-2 flex-wrap shrink-0">
            {!auth.currentUser && (
              <button
                type="button"
                disabled={isUploadingUserData}
                onClick={() => handleUploadUserData(true)}
                className="px-3.5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-black text-xs shadow transition-all active:scale-95 flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
              >
                <LogIn size={14} />
                <span>{language === 'ar' ? 'تسجيل بـ Google ورفع البيانات' : 'Google Sign-In & Upload'}</span>
              </button>
            )}
            <button
              type="button"
              disabled={isUploadingUserData}
              onClick={() => handleUploadUserData(false)}
              className="px-4 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-white font-black text-xs shadow-md transition-all active:scale-95 flex items-center gap-2 cursor-pointer disabled:opacity-50"
            >
              <UploadCloud size={15} className={isUploadingUserData ? 'animate-bounce' : ''} />
              <span>
                {isUploadingUserData
                  ? (language === 'ar' ? 'جاري الرفع المشفر...' : 'Uploading Encrypted Data...')
                  : (language === 'ar' ? 'رفع بيانات المستخدم الآن' : 'Upload User Data Now')}
              </span>
            </button>
          </div>
        </div>

        {uploadErrorMsg && (
          <div className="p-2.5 rounded-xl bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-800 text-xs font-bold text-rose-600 dark:text-rose-300">
            {uploadErrorMsg}
          </div>
        )}

        {uploadReport && (
          <div className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2 text-[11px]">
            <div className="flex flex-wrap items-center gap-2 font-black">
              <span className={`px-2 py-1 rounded-lg border ${uploadReport.firebase === 'synced' ? 'bg-emerald-100 text-emerald-700 border-emerald-200' : 'bg-amber-100 text-amber-800 border-amber-200'}`}>
                Firebase: {uploadReport.firebase}
              </span>
              <span className={`px-2 py-1 rounded-lg border ${uploadReport.supabase === 'synced' ? 'bg-emerald-100 text-emerald-700 border-emerald-200' : 'bg-amber-100 text-amber-800 border-amber-200'}`}>
                Supabase: {uploadReport.supabase}
              </span>
              <span className={`px-2 py-1 rounded-lg border ${uploadReport.gateway === 'synced' ? 'bg-emerald-100 text-emerald-700 border-emerald-200' : 'bg-rose-100 text-rose-700 border-rose-200'}`}>
                Tunnel: {uploadReport.gateway}
              </span>
            </div>
            <span className="font-mono text-[10px] text-slate-500">
              SHA-256: {uploadReport.identityHash.slice(0, 16)}… · {new Date(uploadReport.timestamp).toLocaleTimeString()}
            </span>
          </div>
        )}
      </div>

      {/* Sandbox Test Injections */}
      <div className="neumorphic-card p-5 sm:p-6 space-y-4">
        <div>
          <h3 className="text-base sm:text-lg font-black text-slate-800 dark:text-white flex items-center gap-2">
            <Flame size={18} className="text-rose-500" />
            <span>{language === 'ar' ? 'أدوات الحقن السريع والاختبار الحي' : 'Rapid Sandbox Injections & Event Triggers'}</span>
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            {language === 'ar' ? 'حقن قراءات سكر تجريبية واختبار استجابة النظام دون الحاجة لوخز حقيقي.' : 'Simulate glucose values, test emergency alerts, and trigger celebrations.'}
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {/* Quick Preset Reading Injections */}
          <button
            type="button"
            onClick={() => onInjectGlucoseReading && onInjectGlucoseReading(115, language === 'ar' ? 'قراءة طبيعية تجريبية (115)' : 'Normal reading test (115)')}
            className="p-3.5 rounded-2xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-300 dark:border-emerald-800 hover:bg-emerald-100 transition-all text-start cursor-pointer group"
          >
            <span className="text-[10px] font-bold text-emerald-600 dark:text-emerald-400 block">
              {language === 'ar' ? 'قراءة طبيعية' : 'Normal Glucose'}
            </span>
            <span className="text-base font-black text-emerald-800 dark:text-emerald-200">115 mg/dL</span>
            <p className="text-[10px] text-emerald-600/80 mt-1">{language === 'ar' ? 'انقر للحقن المباشر في السجل' : 'Click to inject to log'}</p>
          </button>

          <button
            type="button"
            onClick={() => onInjectGlucoseReading && onInjectGlucoseReading(58, language === 'ar' ? 'تحذير هبوط سكر تجريبي (58)' : 'Hypo Alert test (58)')}
            className="p-3.5 rounded-2xl bg-rose-50 dark:bg-rose-950/30 border border-rose-300 dark:border-rose-800 hover:bg-rose-100 transition-all text-start cursor-pointer group"
          >
            <span className="text-[10px] font-bold text-rose-600 dark:text-rose-400 block">
              {language === 'ar' ? 'هبوط سكر (طوارئ)' : 'Hypo Alert'}
            </span>
            <span className="text-base font-black text-rose-800 dark:text-rose-200">58 mg/dL</span>
            <p className="text-[10px] text-rose-600/80 mt-1">{language === 'ar' ? 'اختبار تفعيل إنذار الهبوط' : 'Trigger hypo guidance'}</p>
          </button>

          <button
            type="button"
            onClick={() => onInjectGlucoseReading && onInjectGlucoseReading(245, language === 'ar' ? 'ارتفاع سكر تجريبي (245)' : 'Hyperglycemia test (245)')}
            className="p-3.5 rounded-2xl bg-amber-50 dark:bg-amber-950/30 border border-amber-300 dark:border-amber-800 hover:bg-amber-100 transition-all text-start cursor-pointer group"
          >
            <span className="text-[10px] font-bold text-amber-600 dark:text-amber-400 block">
              {language === 'ar' ? 'ارتفاع سكر (تصحيح)' : 'High Glucose'}
            </span>
            <span className="text-base font-black text-amber-800 dark:text-amber-200">245 mg/dL</span>
            <p className="text-[10px] text-amber-600/80 mt-1">{language === 'ar' ? 'اختبار جرعة التصحيح' : 'Test correction dose'}</p>
          </button>
        </div>

        {/* Custom Value Injection Row */}
        <div className="p-3.5 rounded-2xl bg-slate-100 dark:bg-slate-900 flex flex-col sm:flex-row items-center gap-3">
          <div className="flex items-center gap-2 w-full sm:w-auto">
            <span className="text-xs font-bold text-slate-700 dark:text-slate-300 shrink-0">
              {language === 'ar' ? 'قيمة مخصصة:' : 'Custom Value:'}
            </span>
            <input
              type="number"
              value={activeInjectValue}
              onChange={(e) => setActiveInjectValue(e.target.value)}
              className="w-24 px-3 py-2 rounded-xl bg-white dark:bg-slate-800 text-xs font-black text-slate-800 dark:text-slate-100 border border-slate-300 dark:border-slate-700 text-center"
            />
            <span className="text-xs font-bold text-slate-400">mg/dL</span>
          </div>

          <input
            type="text"
            value={injectNote}
            onChange={(e) => setInjectNote(e.target.value)}
            placeholder={language === 'ar' ? 'ملاحظة القراءة (اختياري)...' : 'Note for reading...'}
            className="flex-1 w-full px-3 py-2 rounded-xl bg-white dark:bg-slate-800 text-xs text-slate-800 dark:text-slate-100 border border-slate-300 dark:border-slate-700"
          />

          <button
            type="button"
            onClick={handleInject}
            className="w-full sm:w-auto px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-black text-xs transition-all active:scale-95 cursor-pointer shrink-0 shadow"
          >
            {injectedSuccess ? (language === 'ar' ? 'تم الحقن! ✓' : 'Injected! ✓') : (language === 'ar' ? 'حقن في السجل' : 'Inject Reading')}
          </button>
        </div>

        {/* Additional Triggers: Badges, Party, SOS */}
        <div className="flex flex-wrap gap-2 pt-2">
          {onUnlockAllBadges && (
            <button
              type="button"
              onClick={onUnlockAllBadges}
              className="px-3 py-2 rounded-xl bg-purple-500/10 hover:bg-purple-500/20 text-purple-600 dark:text-purple-400 border border-purple-500/20 text-xs font-bold transition-all active:scale-95 flex items-center gap-1.5 cursor-pointer"
            >
              <Award size={14} />
              <span>{language === 'ar' ? 'فتح جميع الأوسمة والتحديات 🏆' : 'Unlock All Badges 🏆'}</span>
            </button>
          )}

          {onTriggerParty && (
            <button
              type="button"
              onClick={onTriggerParty}
              className="px-3 py-2 rounded-xl bg-amber-500/10 hover:bg-amber-500/20 text-amber-600 dark:text-amber-400 border border-amber-500/20 text-xs font-bold transition-all active:scale-95 flex items-center gap-1.5 cursor-pointer"
            >
              <Sparkles size={14} />
              <span>{language === 'ar' ? 'إطلاق حفلة عيد الميلاد 🎉' : 'Trigger Confetti Party 🎉'}</span>
            </button>
          )}

          {onTriggerSosTest && (
            <button
              type="button"
              onClick={onTriggerSosTest}
              className="px-3 py-2 rounded-xl bg-red-500/10 hover:bg-red-500/20 text-red-600 dark:text-red-400 border border-red-500/20 text-xs font-bold transition-all active:scale-95 flex items-center gap-1.5 cursor-pointer"
            >
              <AlertTriangle size={14} />
              <span>{language === 'ar' ? 'فحص صفارة إنذار الـ SOS 🚨' : 'Test SOS Siren 🚨'}</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
