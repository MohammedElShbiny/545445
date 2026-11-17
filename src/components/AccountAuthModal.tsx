import React, { useState } from 'react';
import {
  X,
  Lock,
  Mail,
  User as UserIcon,
  Eye,
  EyeOff,
  LogOut,
  UploadCloud,
  DownloadCloud,
  ShieldCheck,
  RefreshCw,
} from 'lucide-react';
import {
  AuthAccountSession,
  AuthSyncOutcome,
  SyncPayloadInput,
  signInWithEmailAndSyncAll,
  signInWithGoogleAndSyncAll,
  signOutAllAccounts,
  signUpWithEmailAndSyncAll,
} from '../lib/authSyncService';
import {
  DualSyncStatusReport,
  EncryptedVaultBundle,
  restoreDualEncryptedVault,
  syncDualEncryptedVault,
} from '../lib/dualCloudSync';

interface AccountAuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  language: 'ar' | 'en' | string;
  session: AuthAccountSession | null;
  localData: SyncPayloadInput;
  onAuthComplete: (outcome: AuthSyncOutcome) => void;
  onApplyRestoredBundle: (bundle: EncryptedVaultBundle, source: 'firebase' | 'supabase' | 'gateway' | null) => void;
  onSignedOut: () => void;
  showToast?: (msg: string) => void;
  isTestMode?: boolean;
}

export const AccountAuthModal: React.FC<AccountAuthModalProps> = ({
  isOpen,
  onClose,
  language,
  session,
  localData,
  onAuthComplete,
  onApplyRestoredBundle,
  onSignedOut,
  showToast,
  isTestMode = false,
}) => {
  const isRtl = language === 'ar';
  const [mode, setMode] = useState<'signin' | 'signup'>('signin');
  const [fullName, setFullName] = useState(localData.heroName || '');
  const [email, setEmail] = useState(session?.email || '');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [busyAction, setBusyAction] = useState<null | 'google' | 'email' | 'upload' | 'restore' | 'signout'>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [lastReport, setLastReport] = useState<DualSyncStatusReport | null>(null);

  if (!isOpen) return null;

  const handleGoogleContinue = async () => {
    if (busyAction) return;
    setErrorMsg(null);
    setStatusMsg(null);
    setBusyAction('google');
    try {
      const outcome = await signInWithGoogleAndSyncAll(localData);
      if (outcome.syncReport) {
        setLastReport(outcome.syncReport);
      }
      if (outcome.restoredBundle) {
        onApplyRestoredBundle(outcome.restoredBundle, outcome.restoredSource);
      }
      onAuthComplete(outcome);
      showToast?.(
        isRtl
          ? `تم تسجيل الدخول بـ Google ومزامنة البيانات (${outcome.session.email})`
          : `Signed in with Google and synced (${outcome.session.email})`
      );
      onClose();
    } catch (err: any) {
      setErrorMsg(err?.message || (isRtl ? 'تعذر تسجيل الدخول عبر Google' : 'Google sign-in failed'));
    } finally {
      setBusyAction(null);
    }
  };

  const handleEmailSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (busyAction) return;
    setErrorMsg(null);
    setStatusMsg(null);

    const trimmedEmail = email.trim().toLowerCase();
    if (!trimmedEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setErrorMsg(isRtl ? 'يرجى إدخال بريد إلكتروني صحيح.' : 'Please enter a valid email address.');
      return;
    }
    if (password.length < 6) {
      setErrorMsg(isRtl ? 'يجب أن تكون كلمة المرور 6 أحرف على الأقل.' : 'Password must be at least 6 characters.');
      return;
    }

    setBusyAction('email');
    try {
      const outcome =
        mode === 'signup'
          ? await signUpWithEmailAndSyncAll({
              name: fullName.trim() || localData.heroName || 'Hero',
              email: trimmedEmail,
              password,
              localData,
            })
          : await signInWithEmailAndSyncAll({
              email: trimmedEmail,
              password,
              localData,
            });

      if (outcome.syncReport) {
        setLastReport(outcome.syncReport);
      }
      if (outcome.restoredBundle) {
        onApplyRestoredBundle(outcome.restoredBundle, outcome.restoredSource);
      }
      onAuthComplete(outcome);
      setPassword('');
      showToast?.(
        mode === 'signup'
          ? isRtl
            ? 'تم إنشاء الحساب وتشفير جميع البيانات (AES-256) ومزامنتها!'
            : 'Account created and all user data encrypted (AES-256) & synced!'
          : isRtl
            ? 'تم تسجيل الدخول واستعادة بياناتك المشفرة!'
            : 'Signed in and restored your encrypted account data!'
      );
      onClose();
    } catch (err: any) {
      setErrorMsg(err?.message || (isRtl ? 'فشل التحقق من الحساب' : 'Authentication failed'));
    } finally {
      setBusyAction(null);
    }
  };

  const handleUploadAllData = async () => {
    if (busyAction || !session) return;
    setErrorMsg(null);
    setStatusMsg(null);
    setBusyAction('upload');
    try {
      const report = await syncDualEncryptedVault({
        ...localData,
        heroEmail: session.email,
      });
      setLastReport(report);
      setStatusMsg(
        isTestMode
          ? isRtl
            ? `تم تشفير (AES-256) ورفع جميع البيانات — Firebase: ${report.firebase} · Supabase: ${report.supabase}`
            : `All data AES-256 encrypted & uploaded — Firebase: ${report.firebase} · Supabase: ${report.supabase}`
          : isRtl
            ? 'تم تشفير جميع البيانات ورفعها بأمان (AES-256)'
            : 'All user data encrypted securely (AES-256) & synced'
      );
      showToast?.(
        isRtl ? 'تم رفع جميع بيانات المستخدم مشفرة بـ AES-256!' : 'Uploaded all user data encrypted with AES-256!'
      );
    } catch (err: any) {
      setErrorMsg(err?.message || (isRtl ? 'تعذر رفع البيانات' : 'Failed to upload user data'));
    } finally {
      setBusyAction(null);
    }
  };

  const handleRestoreAllData = async () => {
    if (busyAction || !session) return;
    setErrorMsg(null);
    setStatusMsg(null);
    setBusyAction('restore');
    try {
      const res = await restoreDualEncryptedVault({
        heroId: localData.heroId,
        heroEmail: session.email,
      });
      if (!res.bundle) {
        setStatusMsg(isRtl ? 'لا توجد نسخة سحابية محفوظة لهذا الحساب بعد.' : 'No cloud backup found for this account yet.');
        return;
      }
      onApplyRestoredBundle(res.bundle, res.source);
      setStatusMsg(
        isTestMode
          ? isRtl
            ? `تمت استعادة جميع البيانات وفك تشفيرها من ${res.source}`
            : `Restored and decrypted all user data from ${res.source}`
          : isRtl
            ? 'تمت استعادة جميع بياناتك المشفرة بأمان'
            : 'Restored all encrypted user data securely'
      );
      showToast?.(
        isRtl ? 'تمت استعادة جميع البيانات المشفرة بنجاح!' : 'All encrypted user data restored successfully!'
      );
    } catch (err: any) {
      setErrorMsg(err?.message || (isRtl ? 'تعذرت استعادة البيانات' : 'Failed to restore user data'));
    } finally {
      setBusyAction(null);
    }
  };

  const handleSignOut = async () => {
    if (busyAction) return;
    setBusyAction('signout');
    try {
      await signOutAllAccounts();
      onSignedOut();
      showToast?.(isRtl ? 'تم تسجيل الخروج من الحساب' : 'Signed out of account');
      onClose();
    } finally {
      setBusyAction(null);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[130] bg-slate-950/60 backdrop-blur-sm flex items-center justify-center p-4"
      dir={isRtl ? 'rtl' : 'ltr'}
      role="dialog"
      aria-modal="true"
      aria-labelledby="account-auth-title"
    >
      <div className="w-full max-w-md rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden text-slate-900 dark:text-slate-100">
        {/* Header */}
        <div className="flex items-center justify-between gap-3 px-6 py-4 border-b border-slate-200 dark:border-slate-800">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-400 flex items-center justify-center shrink-0">
              <ShieldCheck size={20} />
            </div>
            <div className="min-w-0">
              <h2 id="account-auth-title" className="text-base font-bold truncate">
                {session
                  ? isRtl
                    ? 'حسابك والمزامنة المشفرة'
                    : 'Account & Encrypted Sync'
                  : isRtl
                    ? 'تسجيل الدخول أو إنشاء حساب'
                    : 'Sign In or Sign Up'}
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                {isTestMode
                  ? isRtl
                    ? 'AES-256-GCM · Firebase و Supabase'
                    : 'AES-256-GCM · Firebase & Supabase'
                  : isRtl
                    ? 'مشفر بأمان (AES-256-GCM)'
                    : 'Encrypted securely (AES-256-GCM)'}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label={isRtl ? 'إغلاق' : 'Close'}
            className="min-h-[44px] min-w-[44px] rounded-xl flex items-center justify-center text-slate-500 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <X size={20} />
          </button>
        </div>

        {/* Body */}
        <div className="p-6 space-y-5 max-h-[82vh] overflow-y-auto">
          {errorMsg && (
            <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-xs font-semibold text-rose-700 dark:text-rose-300">
              {errorMsg}
            </div>
          )}

          {statusMsg && (
            <div className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-xs font-semibold text-emerald-800 dark:text-emerald-300">
              {statusMsg}
            </div>
          )}

          {session ? (
            <div className="space-y-5">
              {/* Signed-In User Summary */}
              <div className="flex items-center gap-3.5 p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-800">
                {session.photoUrl ? (
                  <img
                    src={session.photoUrl}
                    alt={session.name}
                    referrerPolicy="no-referrer"
                    className="w-12 h-12 rounded-full object-cover shrink-0 border border-slate-200 dark:border-slate-700"
                  />
                ) : (
                  <div className="w-12 h-12 rounded-full bg-emerald-600 text-white font-bold text-base flex items-center justify-center shrink-0">
                    {(session.name || session.email || 'H').slice(0, 2).toUpperCase()}
                  </div>
                )}
                <div className="min-w-0 flex-1">
                  <p className="font-bold text-sm truncate">{session.name}</p>
                  <p className="text-xs text-slate-500 dark:text-slate-400 truncate">{session.email}</p>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1 tabular-nums truncate">
                    {session.provider === 'google' ? 'Google Auth' : 'Email Auth'} · SHA-256 {session.identityHash.slice(0, 12)}…
                  </p>
                </div>
              </div>

              {/* Clean Text Metadata on Encryption & Cloud State */}
              <div className="space-y-2 text-xs text-slate-600 dark:text-slate-300 border-t border-b border-slate-200 dark:border-slate-800 py-3">
                <div className="flex items-center justify-between gap-2">
                  <span>{isRtl ? 'التشفير:' : 'Encryption:'}</span>
                  <span className="font-semibold text-emerald-700 dark:text-emerald-400">AES-256-GCM (PBKDF2-SHA256)</span>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span>{isRtl ? 'السجل المشمول:' : 'Included Data:'}</span>
                  <span className="font-semibold tabular-nums">
                    {localData.readings.length} {isRtl ? 'قراءة' : 'readings'} · {localData.history?.length || 0}{' '}
                    {isRtl ? 'وجبة' : 'meals'}
                  </span>
                </div>
                {lastReport && (
                  <div className="flex items-center justify-between gap-2">
                    <span>{isRtl ? 'آخر مزامنة:' : 'Last Sync:'}</span>
                    <span className="font-medium">
                      {isTestMode
                        ? `Firebase (${lastReport.firebase}) · Supabase (${lastReport.supabase})`
                        : isRtl
                          ? 'مشفر بأمان'
                          : 'Encrypted securely'}
                    </span>
                  </div>
                )}
              </div>

              {/* Action Buttons */}
              <div className="space-y-2.5">
                <button
                  type="button"
                  disabled={busyAction !== null}
                  onClick={handleUploadAllData}
                  className="w-full min-h-[44px] py-3 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-sm flex items-center justify-center gap-2 transition-colors disabled:opacity-50 cursor-pointer"
                >
                  {busyAction === 'upload' ? (
                    <RefreshCw size={16} className="animate-spin" />
                  ) : (
                    <UploadCloud size={16} />
                  )}
                  <span>
                    {isRtl
                      ? 'تشفير (AES-256) ورفع جميع البيانات الآن'
                      : 'Encrypt (AES-256) & Upload All Data'}
                  </span>
                </button>

                <button
                  type="button"
                  disabled={busyAction !== null}
                  onClick={handleRestoreAllData}
                  className="w-full min-h-[44px] py-3 px-4 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-900 dark:text-slate-100 font-semibold text-sm flex items-center justify-center gap-2 transition-colors disabled:opacity-50 cursor-pointer"
                >
                  {busyAction === 'restore' ? (
                    <RefreshCw size={16} className="animate-spin" />
                  ) : (
                    <DownloadCloud size={16} />
                  )}
                  <span>{isRtl ? 'استعادة البيانات من السحابة' : 'Restore All Data from Cloud'}</span>
                </button>

                {session.provider !== 'google' && (
                  <button
                    type="button"
                    disabled={busyAction !== null}
                    onClick={handleGoogleContinue}
                    className="w-full min-h-[44px] py-3 px-4 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-800 dark:text-slate-200 font-semibold text-sm flex items-center justify-center gap-2 transition-colors disabled:opacity-50 cursor-pointer"
                  >
                    <span>{isRtl ? 'ربط حساب Google للمزامنة الآمنة' : 'Link Google for Encrypted Sync'}</span>
                  </button>
                )}

                <button
                  type="button"
                  disabled={busyAction !== null}
                  onClick={handleSignOut}
                  className="w-full min-h-[44px] py-2.5 px-4 rounded-xl text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/30 font-semibold text-sm flex items-center justify-center gap-2 transition-colors cursor-pointer"
                >
                  <LogOut size={16} />
                  <span>{isRtl ? 'تسجيل الخروج' : 'Sign Out'}</span>
                </button>
              </div>
            </div>
          ) : (
            <div className="space-y-5">
              {/* Primary Google Sign-In CTA */}
              <button
                type="button"
                disabled={busyAction !== null}
                onClick={handleGoogleContinue}
                className="w-full min-h-[48px] py-3 px-4 rounded-xl bg-slate-900 dark:bg-white text-white dark:text-slate-900 hover:bg-slate-800 dark:hover:bg-slate-100 font-semibold text-sm flex items-center justify-center gap-2.5 shadow-sm transition-colors disabled:opacity-50 cursor-pointer"
              >
                {busyAction === 'google' ? (
                  <RefreshCw size={18} className="animate-spin" />
                ) : (
                  <svg className="w-5 h-5 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                    <path
                      fill="#EA4335"
                      d="M12 10.2v3.9h5.4c-.2 1.3-1.5 3.8-5.4 3.8-3.3 0-6-2.7-6-6s2.7-6 6-6c1.9 0 3.1.8 3.8 1.5l2.6-2.5C16.7 3.3 14.6 2.4 12 2.4 6.7 2.4 2.4 6.7 2.4 12S6.7 21.6 12 21.6c6.9 0 9.2-4.8 9.2-7.3 0-.5-.1-.9-.1-1.3H12z"
                    />
                  </svg>
                )}
                <span>
                  {isTestMode
                    ? isRtl
                      ? 'المتابعة باستخدام Google (Firebase + Supabase)'
                      : 'Continue with Google (Firebase & Supabase)'
                    : isRtl
                      ? 'المتابعة باستخدام Google'
                      : 'Continue with Google'}
                </span>
              </button>

              {/* Divider */}
              <div className="flex items-center gap-3 text-xs text-slate-400">
                <div className="h-px flex-1 bg-slate-200 dark:bg-slate-800" />
                <span>{isRtl ? 'أو بالبريد الإلكتروني وكلمة المرور' : 'or with Email & Password'}</span>
                <div className="h-px flex-1 bg-slate-200 dark:bg-slate-800" />
              </div>

              {/* Segmented Sign In / Sign Up Switch */}
              <div className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-slate-100 dark:bg-slate-800">
                <button
                  type="button"
                  onClick={() => {
                    setMode('signin');
                    setErrorMsg(null);
                  }}
                  className={`min-h-[40px] rounded-lg text-sm font-semibold transition-colors cursor-pointer ${
                    mode === 'signin'
                      ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  {isRtl ? 'تسجيل الدخول' : 'Sign In'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMode('signup');
                    setErrorMsg(null);
                  }}
                  className={`min-h-[40px] rounded-lg text-sm font-semibold transition-colors cursor-pointer ${
                    mode === 'signup'
                      ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  {isRtl ? 'إنشاء حساب' : 'Sign Up'}
                </button>
              </div>

              {/* Email & Password Form */}
              <form onSubmit={handleEmailSubmit} className="space-y-3.5">
                {mode === 'signup' && (
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
                      {isRtl ? 'الاسم الكامل' : 'Full Name'}
                    </label>
                    <div className="relative">
                      <UserIcon
                        size={16}
                        className={`absolute top-1/2 -translate-y-1/2 text-slate-400 ${isRtl ? 'right-3.5' : 'left-3.5'}`}
                      />
                      <input
                        type="text"
                        required
                        value={fullName}
                        onChange={(e) => setFullName(e.target.value)}
                        placeholder={isRtl ? 'اسم البطل أو ولي الأمر' : 'Hero or parent name'}
                        className={`w-full min-h-[44px] py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm outline-none focus:border-emerald-500 ${
                          isRtl ? 'pr-10 pl-3' : 'pl-10 pr-3'
                        }`}
                      />
                    </div>
                  </div>
                )}

                <div>
                  <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
                    {isRtl ? 'البريد الإلكتروني' : 'Email Address'}
                  </label>
                  <div className="relative">
                    <Mail
                      size={16}
                      className={`absolute top-1/2 -translate-y-1/2 text-slate-400 ${isRtl ? 'right-3.5' : 'left-3.5'}`}
                    />
                    <input
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="name@example.com"
                      className={`w-full min-h-[44px] py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm outline-none focus:border-emerald-500 ${
                        isRtl ? 'pr-10 pl-3' : 'pl-10 pr-3'
                      }`}
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
                    {isRtl ? 'كلمة المرور' : 'Password'}
                  </label>
                  <div className="relative">
                    <Lock
                      size={16}
                      className={`absolute top-1/2 -translate-y-1/2 text-slate-400 ${isRtl ? 'right-3.5' : 'left-3.5'}`}
                    />
                    <input
                      type={showPassword ? 'text' : 'password'}
                      required
                      minLength={6}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="••••••"
                      className={`w-full min-h-[44px] py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm outline-none focus:border-emerald-500 ${
                        isRtl ? 'pr-10 pl-10' : 'pl-10 pr-10'
                      }`}
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((v) => !v)}
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                      className={`absolute top-1/2 -translate-y-1/2 min-h-[36px] min-w-[36px] flex items-center justify-center text-slate-400 hover:text-slate-600 cursor-pointer ${
                        isRtl ? 'left-1.5' : 'right-1.5'
                      }`}
                    >
                      {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                    </button>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={busyAction !== null}
                  className="w-full min-h-[48px] py-3 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-sm flex items-center justify-center gap-2 transition-colors disabled:opacity-50 cursor-pointer"
                >
                  {busyAction === 'email' && <RefreshCw size={16} className="animate-spin" />}
                  <span>
                    {mode === 'signup'
                      ? isRtl
                        ? 'إنشاء حساب وحفظ البيانات المشفرة'
                        : 'Create Account & Sync Encrypted Data'
                      : isRtl
                        ? 'تسجيل الدخول واستعادة البيانات'
                        : 'Sign In & Restore Encrypted Data'}
                  </span>
                </button>
              </form>

              <p className="text-[11px] text-center text-slate-500 dark:text-slate-400 leading-relaxed">
                {isTestMode
                  ? isRtl
                    ? 'يتم تشفير جميع بياناتك محلياً بخوارزمية AES-256-GCM قبل المزامنة مع Firebase و Supabase.'
                    : 'All user records are encrypted client-side with AES-256-GCM before syncing to Firebase and Supabase.'
                  : isRtl
                    ? 'جميع بياناتك وحساباتك مشفرة بأمان بخوارزمية AES-256-GCM.'
                    : 'All user data and records are encrypted securely with AES-256-GCM.'}
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
