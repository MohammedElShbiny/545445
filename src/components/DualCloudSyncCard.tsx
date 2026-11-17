import React, { useState, useEffect } from 'react';
import {
  ShieldCheck,
  Cloud,
  Database,
  Lock,
  RefreshCw,
  LogIn,
  LogOut,
  Copy,
  Check,
  Activity,
  UserCheck,
} from 'lucide-react';
import {
  auth,
  onAuthStateChanged,
  signInWithFirebaseGoogle,
  signOutFirebase,
  User,
} from '../firebase';
import {
  AllHeroUserData,
  DualSyncStatusReport,
  SUPABASE_VAULT_SQL,
  hashIdentity,
  syncDualEncryptedVault,
} from '../lib/dualCloudSync';
import {
  ConnectionCheckResult,
  TEST_ACCOUNT_EMAIL,
  runAllConnectionChecks,
} from '../lib/connectionTester';
import { getGateFingerprintStatus } from '../lib/secureApi';
import { secureStorage } from '../lib/storage';
import { DailyReading, HistoryEntry } from '../types';

interface DualCloudSyncCardProps {
  language: 'ar' | 'en';
  heroId: string;
  heroName: string;
  heroAge?: string;
  allUserData?: Partial<AllHeroUserData>;
  dailyReadings: DailyReading[];
  history: HistoryEntry[];
  isTestMode?: boolean;
  onSyncCompleted?: () => void;
  onActivateTestAccount?: () => Promise<void> | void;
  onOpenAuthModal?: () => void;
  showToast?: (msg: string) => void;
}

export const DualCloudSyncCard: React.FC<DualCloudSyncCardProps> = ({
  language,
  heroId,
  heroName,
  heroAge,
  allUserData,
  dailyReadings,
  history,
  isTestMode = false,
  onSyncCompleted,
  onActivateTestAccount,
  onOpenAuthModal,
  showToast,
}) => {
  const isRtl = language === 'ar';
  const [firebaseUser, setFirebaseUser] = useState<User | null>(() => auth.currentUser);
  const [secretEmail, setSecretEmail] = useState<string>(
    () => secureStorage.getItem('hero_secret_email') || auth.currentUser?.email || ''
  );
  const [identityHash, setIdentityHash] = useState<string>('');
  const [gateFingerprint, setGateFingerprint] = useState<string>('');
  const [isSyncing, setIsSyncing] = useState(false);
  const [isTestingAll, setIsTestingAll] = useState(false);
  const [authBusy, setAuthBusy] = useState(false);
  const [copiedSql, setCopiedSql] = useState(false);
  const [showSql, setShowSql] = useState(false);
  const [connectionResults, setConnectionResults] = useState<ConnectionCheckResult[]>([]);
  const [report, setReport] = useState<DualSyncStatusReport | null>(() => {
    try {
      const saved = secureStorage.getItem('hero_last_dual_report');
      return saved ? (typeof saved === 'string' ? JSON.parse(saved) : saved) : null;
    } catch {
      return null;
    }
  });

  useEffect(() => {
    if (!isTestMode) {
      setConnectionResults([]);
      setShowSql(false);
    }
    const storedEmail = secureStorage.getItem('hero_secret_email');
    if (firebaseUser?.email) {
      setSecretEmail(firebaseUser.email);
    } else if (!isTestMode && (!storedEmail || storedEmail === TEST_ACCOUNT_EMAIL)) {
      if (storedEmail === TEST_ACCOUNT_EMAIL) {
        secureStorage.removeItem('hero_secret_email');
      }
      setSecretEmail('');
    } else if (storedEmail) {
      setSecretEmail(storedEmail);
    }
  }, [heroId, isTestMode, firebaseUser]);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (u) => {
      setFirebaseUser(u);
      if (u?.email) {
        setSecretEmail(u.email);
        secureStorage.setItem('hero_secret_email', u.email);
      }
    });
    return () => unsub();
  }, []);

  useEffect(() => {
    let active = true;
    const seed = secretEmail || firebaseUser?.email || firebaseUser?.uid || heroId;
    hashIdentity(seed).then((digest) => {
      if (active) setIdentityHash(digest);
    });
    if (isTestMode) {
      getGateFingerprintStatus()
        .then((st) => {
          if (active) setGateFingerprint(st.fingerprint);
        })
        .catch(() => {});
    }
    return () => {
      active = false;
    };
  }, [secretEmail, firebaseUser, heroId, isTestMode]);

  const handleGoogleLogin = async () => {
    setAuthBusy(true);
    try {
      const user = await signInWithFirebaseGoogle();
      if (user?.email) {
        setSecretEmail(user.email);
        secureStorage.setItem('hero_secret_email', user.email);
      }
      showToast?.(
        isRtl
          ? '✓ تم تسجيل الدخول عبر Google بنجاح'
          : '✓ Signed in with Google Auth'
      );
    } catch (err: any) {
      const msg = err?.message || 'Sign-in failed';
      showToast?.(isRtl ? `تعذر تسجيل الدخول: ${msg}` : `Sign-in failed: ${msg}`);
    } finally {
      setAuthBusy(false);
    }
  };

  const handleGoogleLogout = async () => {
    setAuthBusy(true);
    try {
      await signOutFirebase();
      showToast?.(isRtl ? 'تم تسجيل الخروج من الحساب السحابي' : 'Signed out of cloud account');
    } finally {
      setAuthBusy(false);
    }
  };

  const handleActivateTestProfile = async () => {
    if (!isTestMode) return;
    setSecretEmail(TEST_ACCOUNT_EMAIL);
    secureStorage.setItem('hero_secret_email', TEST_ACCOUNT_EMAIL);
    if (onActivateTestAccount) {
      await onActivateTestAccount();
    }
    showToast?.(
      isRtl
        ? `✓ تم تفعيل حساب الاختبار: ${TEST_ACCOUNT_EMAIL}`
        : `✓ Test account activated: ${TEST_ACCOUNT_EMAIL}`
    );
  };

  const handleTestAllConnections = async () => {
    if (!isTestMode || isTestingAll) return;
    setIsTestingAll(true);
    try {
      const checks = await runAllConnectionChecks({ liveGemini: true });
      setConnectionResults(checks);
      const okCount = checks.filter((c) => c.status === 'ok').length;
      showToast?.(
        isRtl
          ? `✓ اكتمل فحص جميع الاتصالات (${okCount}/${checks.length} جاهز)`
          : `✓ All connections tested (${okCount}/${checks.length} healthy)`
      );
    } finally {
      setIsTestingAll(false);
    }
  };

  const handleDualSyncNow = async () => {
    if (isSyncing) return;
    setIsSyncing(true);
    try {
      if (secretEmail) {
        secureStorage.setItem('hero_secret_email', secretEmail.trim());
      }
      const targetEmail =
        secretEmail.trim() || firebaseUser?.email || (isTestMode ? TEST_ACCOUNT_EMAIL : heroId);
      const res = await syncDualEncryptedVault({
        heroId,
        heroName,
        heroEmail: targetEmail,
        age: heroAge,
        allUserData,
        readings: dailyReadings,
        history,
        hideDirectRequests: true,
      });
      setReport(res);
      secureStorage.setItem('hero_last_dual_report', JSON.stringify(res));
      if (res.anySuccess) {
        onSyncCompleted?.();
        showToast?.(
          isRtl
            ? '✓ تمت المزامنة السحابية وتشفير جميع البيانات بأمان'
            : '✓ All user data encrypted securely & synced to the cloud'
        );
      } else {
        showToast?.(
          isRtl
            ? 'تعذرت المزامنة مع الخادم حالياً؛ بياناتك محفوظة ومشفرة محلياً.'
            : 'Remote sync unavailable right now; your data remains saved and encrypted locally.'
        );
      }
    } finally {
      setIsSyncing(false);
    }
  };

  const handleCopySql = async () => {
    try {
      await navigator.clipboard.writeText(SUPABASE_VAULT_SQL);
      setCopiedSql(true);
      setTimeout(() => setCopiedSql(false), 2000);
    } catch {
      // Fallback ignored
    }
  };

  const badgeClass = (state?: string) => {
    if (state === 'synced' || state === 'ok') return 'bg-emerald-100 text-emerald-700 border-emerald-200';
    if (state === 'setup_needed' || state === 'warning') return 'bg-amber-100 text-amber-800 border-amber-200';
    if (state === 'unauthenticated') return 'bg-slate-100 text-slate-600 border-slate-200';
    if (state === 'failed' || state === 'error') return 'bg-rose-100 text-rose-700 border-rose-200';
    return 'bg-slate-100 text-slate-500 border-slate-200';
  };

  return (
    <div
      className="p-4 rounded-2xl bg-gradient-to-br from-slate-50 to-indigo-50/40 dark:from-slate-800/60 dark:to-indigo-950/30 border border-indigo-100 dark:border-indigo-900/40 space-y-3"
      dir={isRtl ? 'rtl' : 'ltr'}
    >
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <div className="flex items-center gap-2">
          <div className="p-2 rounded-xl bg-indigo-100 dark:bg-indigo-900/50 text-indigo-600 dark:text-indigo-300">
            <ShieldCheck className="w-5 h-5" />
          </div>
          <div>
            <p className="font-black text-sm text-gray-800 dark:text-gray-100">
              {isTestMode
                ? isRtl
                  ? 'المزامنة المشفرة المزدوجة (Firebase + Supabase)'
                  : 'Encrypted Dual-Cloud Vault (Firebase + Supabase)'
                : isRtl
                  ? 'المزامنة السحابية المشفرة بأمان'
                  : 'Encrypted Cloud Backup'}
            </p>
            <p className="text-[11px] text-gray-500 dark:text-gray-400">
              {isRtl
                ? 'تشفير AES-256 لحفظ بيانات البطل والنسخ الاحتياطي بأمان تام'
                : 'AES-256 protected storage — encrypted securely before syncing'}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5 flex-wrap">
          {isTestMode && (
            <button
              type="button"
              onClick={handleActivateTestProfile}
              className="px-3 py-1.5 rounded-xl bg-amber-100 dark:bg-amber-900/40 border border-amber-200 dark:border-amber-800 text-xs font-bold text-amber-800 dark:text-amber-200 flex items-center gap-1.5 hover:bg-amber-200/70 cursor-pointer"
            >
              <UserCheck className="w-3.5 h-3.5" />
              <span>{isRtl ? 'تفعيل حساب الاختبار' : 'Load Test Account'}</span>
            </button>
          )}

          {onOpenAuthModal && (
            <button
              type="button"
              onClick={onOpenAuthModal}
              className="px-3 py-1.5 rounded-xl bg-emerald-600 text-white text-xs font-bold flex items-center gap-1.5 hover:bg-emerald-700 shadow-sm cursor-pointer"
            >
              <LogIn className="w-3.5 h-3.5" />
              <span>{isRtl ? 'الحساب / تسجيل الدخول' : 'Account / Sign In'}</span>
            </button>
          )}

          {firebaseUser ? (
            <button
              type="button"
              onClick={handleGoogleLogout}
              disabled={authBusy}
              className="px-3 py-1.5 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-700 dark:text-slate-200 flex items-center gap-1.5 hover:bg-slate-50 cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>{isRtl ? 'خروج' : 'Sign Out'}</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={handleGoogleLogin}
              disabled={authBusy}
              className="px-3 py-1.5 rounded-xl bg-indigo-600 text-white text-xs font-bold flex items-center gap-1.5 hover:bg-indigo-700 shadow-sm cursor-pointer"
            >
              <LogIn className="w-3.5 h-3.5" />
              <span>{isRtl ? 'تسجيل الدخول بـ Google' : 'Google Sign-In'}</span>
            </button>
          )}
        </div>
      </div>

      {/* Sync Email Input (Only expose raw hash digest in Test Mode) */}
      <div className={`grid grid-cols-1 ${isTestMode ? 'sm:grid-cols-2' : ''} gap-2`}>
        <div>
          <label className="text-[10px] font-black uppercase text-gray-400 block mb-1">
            {isRtl ? 'بريد المزامنة السحابية (مشفر بأمان)' : 'Cloud Sync Email (Encrypted securely)'}
          </label>
          <input
            type="email"
            value={secretEmail}
            onChange={(e) => setSecretEmail(e.target.value)}
            placeholder={isTestMode ? TEST_ACCOUNT_EMAIL : 'name@example.com'}
            className="w-full px-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-700 text-xs font-bold text-gray-700 dark:text-gray-200 outline-none focus:border-indigo-500"
          />
        </div>
        {isTestMode && (
          <div>
            <label className="text-[10px] font-black uppercase text-gray-400 block mb-1">
              {isRtl ? 'المعرف المشفر (SHA-256 Digest)' : 'Hashed Lookup Key (SHA-256)'}
            </label>
            <div className="px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800 text-[11px] font-mono text-slate-600 dark:text-slate-300 flex items-center gap-1.5 truncate">
              <Lock className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
              <span className="truncate">{identityHash ? `${identityHash.slice(0, 20)}…` : '...'}</span>
            </div>
          </div>
        )}
      </div>

      {/* Encryption Status Line (No file names, clean copy) */}
      <div className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-emerald-50/80 dark:bg-emerald-950/30 border border-emerald-200/80 dark:border-emerald-900/50">
        <div className="flex items-center gap-2 text-xs font-bold text-emerald-900 dark:text-emerald-200 min-w-0">
          <Lock className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
          <span className="truncate">
            {isRtl
              ? 'جميع الاتصالات والبيانات مشفرة بأمان (AES-256)'
              : 'All connections and user records are encrypted securely'}
          </span>
        </div>
        {isTestMode && (
          <span className="px-2 py-0.5 rounded-lg bg-emerald-600 text-white text-[10px] font-mono font-black shrink-0">
            {gateFingerprint ? `FP:${gateFingerprint.slice(0, 8)}…` : 'SEALED'}
          </span>
        )}
      </div>

      {/* Action Buttons (+ Test-Mode-only Gate/Supabase/Firebase Badges & Test Connections) */}
      <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
        {isTestMode ? (
          <div className="flex flex-wrap items-center gap-1.5 text-[10px] font-black">
            <span className={`px-2 py-1 rounded-lg border flex items-center gap-1 ${badgeClass(report?.firebase)}`}>
              <Cloud className="w-3 h-3" />
              Firebase: {report?.firebase || (firebaseUser ? 'encrypted securely' : 'sign-in')}
            </span>
            <span className={`px-2 py-1 rounded-lg border flex items-center gap-1 ${badgeClass(report?.supabase)}`}>
              <Database className="w-3 h-3" />
              Supabase: {report?.supabase || 'encrypted securely'}
            </span>
            <span className={`px-2 py-1 rounded-lg border flex items-center gap-1 ${badgeClass(report?.gateway)}`}>
              <Lock className="w-3 h-3" />
              Gate: {report?.gateway || 'sealed'}
            </span>
          </div>
        ) : (
          <span className="text-xs font-semibold text-emerald-700 dark:text-emerald-400">
            {report?.anySuccess
              ? isRtl
                ? '✓ مشفر بأمان ومتزامن'
                : '✓ Encrypted securely'
              : isRtl
                ? 'تشفير محلي وسحابي نشط'
                : 'Encrypted securely'}
          </span>
        )}

        <div className="flex items-center gap-2">
          {isTestMode && (
            <button
              type="button"
              onClick={handleTestAllConnections}
              disabled={isTestingAll}
              className="px-3 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-black flex items-center gap-1.5 shadow-sm disabled:opacity-50 transition-all cursor-pointer"
            >
              <Activity className={`w-3.5 h-3.5 ${isTestingAll ? 'animate-pulse' : ''}`} />
              <span>{isRtl ? 'فحص جميع الاتصالات' : 'Test All Connections'}</span>
            </button>
          )}

          <button
            type="button"
            onClick={handleDualSyncNow}
            disabled={isSyncing}
            className="px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-white text-xs font-black flex items-center gap-2 shadow-sm disabled:opacity-50 transition-all cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isSyncing ? 'animate-spin' : ''}`} />
            <span>{isRtl ? 'مزامنة مشفرة الآن' : 'Sync Encrypted Vault'}</span>
          </button>
        </div>
      </div>

      {isTestMode && connectionResults.length > 0 && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 pt-2 border-t border-indigo-100/70 dark:border-indigo-900/40">
          {connectionResults.map((item) => (
            <div
              key={item.id}
              className="p-2 rounded-xl bg-white/90 dark:bg-slate-900/70 border border-slate-200/80 dark:border-slate-800 flex items-center justify-between gap-2 text-[11px]"
            >
              <div className="min-w-0">
                <p className="font-black text-slate-800 dark:text-slate-100 truncate">
                  {isRtl ? item.labelAr : item.labelEn}
                </p>
                <p className="text-[10px] text-slate-500 dark:text-slate-400 truncate">
                  {isRtl ? item.detailAr : item.detailEn}
                </p>
              </div>
              <span className={`px-1.5 py-0.5 rounded-md border text-[10px] font-black shrink-0 ${badgeClass(item.status)}`}>
                {item.latencyMs}ms
              </span>
            </div>
          ))}
        </div>
      )}

      {isTestMode && report?.supabase === 'setup_needed' && (
        <div className="p-2.5 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/50 text-[11px] space-y-2">
          <div className="flex items-center justify-between gap-2">
            <span className="font-bold text-amber-800 dark:text-amber-200">
              {isRtl
                ? 'النفق يعمل بنجاح. لتفعيل مرآة Supabase أضف الجدول التالي في Supabase SQL:'
                : 'Primary vault synced! Run this SQL once in Supabase SQL Editor to enable remote mirror:'}
            </span>
            <button
              type="button"
              onClick={() => setShowSql((s) => !s)}
              className="px-2 py-0.5 rounded bg-amber-200/70 dark:bg-amber-800/50 font-black text-amber-900 dark:text-amber-100"
            >
              {showSql ? (isRtl ? 'إخفاء' : 'Hide') : 'SQL'}
            </button>
          </div>
          {showSql && (
            <div className="relative">
              <pre className="p-2 rounded-lg bg-slate-900 text-emerald-300 text-[10px] overflow-x-auto font-mono">
                {SUPABASE_VAULT_SQL}
              </pre>
              <button
                type="button"
                onClick={handleCopySql}
                className="mt-1 px-2.5 py-1 rounded-lg bg-slate-800 text-white text-[10px] font-bold flex items-center gap-1"
              >
                {copiedSql ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                <span>{copiedSql ? 'Copied' : 'Copy SQL'}</span>
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
