import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  X,
  Trophy,
  Calculator,
  History as HistoryIcon,
  AlertTriangle,
  ShieldCheck,
  Bell,
  MapPin,
  Camera,
  Bluetooth,
  Database,
  Activity,
  Mic,
  CheckCircle2,
  ChevronRight,
  ChevronLeft,
  Compass,
  Lock,
} from 'lucide-react';
import {
  AppPermissionsReport,
  PermissionKey,
  checkAppPermissionsStatus,
  requestAllAppPermissions,
} from '../permissions';
import { secureStorage } from '../lib/storage';

interface AppTourGuideProps {
  isOpen: boolean;
  onClose: () => void;
  language: 'ar' | 'en' | string;
  onNavigateTab?: (tabId: 'hero' | 'calculator' | 'log' | 'emergency' | 'sugarStory') => void;
  showToast?: (msg: string) => void;
}

const TOUR_STORAGE_KEY = 'hero_tour_completed_v1';

const PERMISSION_KEYS_TO_SHOW: PermissionKey[] = [
  'localNotifications',
  'geolocation',
  'camera',
  'bluetooth',
  'storage',
  'motion',
  'microphone',
];

export const AppTourGuide: React.FC<AppTourGuideProps> = ({
  isOpen,
  onClose,
  language,
  onNavigateTab,
  showToast,
}) => {
  const isRtl = language === 'ar';
  const [step, setStep] = useState(0);
  const [permReport, setPermReport] = useState<AppPermissionsReport | null>(null);
  const [isRequestingPerms, setIsRequestingPerms] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    setStep(0);
    checkAppPermissionsStatus()
      .then(setPermReport)
      .catch(() => {});
  }, [isOpen]);

  if (!isOpen) return null;

  const steps = [
    {
      id: 'hero',
      targetTab: 'hero' as const,
      icon: Trophy,
      titleAr: '1. ركن البطل وحالتك الكاملة',
      titleEn: '1. Hero Corner & Live Profile State',
      descAr:
        'يُحمّل التطبيق بيانات البطل فورياً إلى ركن البطل: الاسم، الوزن، تاريخ الميلاد، الأوسمة، ونقاط الصحة اليومية مع مزامنة مشفرة بأمان.',
      descEn:
        'Your active profile loads right into Hero Corner: name, weight, birth date, achievements, daily overview, and encrypted cloud sync state.',
      bulletsAr: [
        'عرض سريع لحالة الجرعة اليومية والقراءات المسجلة',
        'متابعة الإنجازات والملخص الصحي اليومي',
        'التبديل بسهولة بين أبطال العائلة في أي وقت',
      ],
      bulletsEn: [
        'Instant summary of daily insulin limit and logged glucose records',
        'Track 29 hero achievements and daily activity insights',
        'Switch between family hero profiles anytime',
      ],
    },
    {
      id: 'calculator',
      targetTab: 'calculator' as const,
      icon: Calculator,
      titleAr: '2. حاسبة الأنسولين والوجبات الذكية',
      titleEn: '2. Smart Insulin & Meal Calculator',
      descAr:
        'اختر الوجبة، ابحث عن الأطعمة محلياً أو بالذكاء الاصطناعي، وحدد الوزن المطلوب في نافذة الكمية لحساب الكربوهيدرات وجرعة الأنسولين بدقة.',
      descEn:
        'Pick your meal timing, search thousands of foods offline or with smart estimation, and set exact grams to calculate carbs and insulin safely.',
      bulletsAr: [
        'تخصيص معامل الكربوهيدرات لكل وجبة (إفطار، غداء، عشاء، سناك)',
        'تفعيل حد الجرعة اليومية لحماية البطل',
        'تسجيل الجرعة والقراءة مباشرة في السجل',
      ],
      bulletsEn: [
        'Per-meal Carb Ratio (I:C) customization for Breakfast, Lunch, Dinner & Snack',
        'Automatic daily safety insulin limit alerts',
        'One-tap save directly to meal history & readings log',
      ],
    },
    {
      id: 'log',
      targetTab: 'log' as const,
      icon: HistoryIcon,
      titleAr: '3. السجل اليومي والرسوم البيانية',
      titleEn: '3. Daily Readings Log & Trends',
      descAr:
        'توثيق قراءات السكر على مدار اليوم ومراقبة المنحنيات الزمنية لتسهيل المتابعة مع طبيبك المعالج.',
      descEn:
        'Record fasting, pre-meal, and post-meal blood glucose readings and review interactive trend charts for doctor checkups.',
      bulletsAr: [
        'تصفية حسب التاريخ أو الفترة الزمنية',
        'تصنيف تلقائي للهبوط والارتفاع حسب أهداف الطبيب',
        'تصدير التقارير بصيغ منظمة لسهولة المشاركة',
      ],
      bulletsEn: [
        'Filter readings by date, week, month, or 3 months',
        'Automatic low/high alerts tailored to your target range',
        'Export structured summaries to share with your physician',
      ],
    },
    {
      id: 'emergency',
      targetTab: 'emergency' as const,
      icon: AlertTriangle,
      titleAr: '4. مركز الطوارئ SOS والخريطة',
      titleEn: '4. Emergency SOS & Location Center',
      descAr:
        'تنبيه طوارئ فوري، خطوات إسعاف سريعة حسب خطة الطبيب، وإمكانية إرسال موقعك الحالي لأرقام الطوارئ المعتمدة.',
      descEn:
        'Instant SOS alert, doctor-approved hypo/hyper treatment cards, and quick location sharing with your saved emergency contacts.',
      bulletsAr: [
        'تحديد موقعك عبر GPS عند الحاجة',
        'اتصال مباشر بأرقام العائلة للطوارئ',
        'إرشادات واضحة لحالات الهبوط والأسيتون',
      ],
      bulletsEn: [
        'GPS coordinates captured on demand during emergencies',
        'One-tap dialing to family emergency contacts',
        'Clear step-by-step protocol from your medical plan',
      ],
    },
    {
      id: 'permissions',
      targetTab: null,
      icon: ShieldCheck,
      titleAr: '5. تفعيل أذونات التطبيق المطلوبة',
      titleEn: '5. Grant App Permissions',
      descAr:
        'لكي تعمل التنبيهات، خريطة الطوارئ، الكاميرا، وأجهزة القياس بسلاسة، يمكنك منح جميع الأذونات اللازمة بضغطة واحدة أو اختيارياً.',
      descEn:
        'Enable the permissions needed for timely reminders, emergency GPS, meal/avatar camera, glucose meters, and reliable offline storage.',
      bulletsAr: [],
      bulletsEn: [],
    },
    {
      id: 'sync',
      targetTab: 'hero' as const,
      icon: Lock,
      titleAr: '6. المزامنة السحابية المشفرة بأمان',
      titleEn: '6. Encrypted Cloud Backup',
      descAr:
        'جميع بيانات البطل من قراءات، وجبات، وملف طبي يتم تشفيرها على جهازك قبل المزامنة السحابية — مشفر بأمان طوال الوقت.',
      descEn:
        'Every reading, meal, and medical detail is AES-256 encrypted before syncing to the cloud — encrypted securely at every step.',
      bulletsAr: [
        'تسجيل الدخول أو إنشاء حساب عبر Google أو البريد الإلكتروني',
        'استعادة فورية لبياناتك عند فتح أي جهاز جديد',
        'فصل تام لبيانات كل بطل عند إضافة مستخدمين آخرين',
      ],
      bulletsEn: [
        'Sign in or sign up seamlessly with Google or Email',
        'Automatic encrypted restore when signing in on a new device',
        'Strict profile isolation when adding other heroes',
      ],
    },
  ];

  const current = steps[step];
  const IconComp = current.icon;
  const totalSteps = steps.length;
  const isLast = step === totalSteps - 1;

  const permIcon = (key: PermissionKey) => {
    switch (key) {
      case 'geolocation':
        return MapPin;
      case 'localNotifications':
      case 'pushNotifications':
        return Bell;
      case 'camera':
        return Camera;
      case 'bluetooth':
        return Bluetooth;
      case 'storage':
        return Database;
      case 'motion':
        return Activity;
      case 'microphone':
      default:
        return Mic;
    }
  };

  const statusText = (status: string) => {
    if (status === 'granted') return isRtl ? 'مفعّل' : 'Granted';
    if (status === 'denied') return isRtl ? 'مرفوض' : 'Denied';
    if (status === 'unsupported') return isRtl ? 'غير مدعوم هنا' : 'N/A';
    return isRtl ? 'جاهز للطلب' : 'Prompt';
  };

  const statusTone = (status: string) => {
    if (status === 'granted') return 'text-emerald-700 dark:text-emerald-400';
    if (status === 'denied') return 'text-rose-600 dark:text-rose-400';
    return 'text-slate-500 dark:text-slate-400';
  };

  const handleRequestAllPerms = async () => {
    if (isRequestingPerms) return;
    setIsRequestingPerms(true);
    try {
      const next = await requestAllAppPermissions({ includeMedia: true });
      setPermReport(next);
      showToast?.(
        isRtl
          ? '✓ تم تحديث حالة جميع أذونات التطبيق بنجاح'
          : '✓ App permissions check completed'
      );
    } finally {
      setIsRequestingPerms(false);
    }
  };

  const handleFinish = () => {
    secureStorage.setItem(TOUR_STORAGE_KEY, 'true');
    onNavigateTab?.('hero');
    onClose();
    showToast?.(
      isRtl
        ? 'تم إكمال الجولة التعريفية! أهلاً بك في ركن البطل.'
        : 'Tour completed! Welcome to Hero Corner.'
    );
  };

  return (
    <AnimatePresence>
      <div
        className="fixed inset-0 z-[140] bg-slate-950/65 backdrop-blur-sm flex items-center justify-center p-4"
        dir={isRtl ? 'rtl' : 'ltr'}
        role="dialog"
        aria-modal="true"
        aria-labelledby="tour-guide-title"
      >
        <motion.div
          initial={{ opacity: 0, scale: 0.95, y: 12 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 12 }}
          transition={{ duration: 0.18 }}
          className="w-full max-w-lg rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden text-slate-900 dark:text-slate-100 flex flex-col max-h-[90vh]"
        >
          {/* Header */}
          <div className="flex items-center justify-between gap-3 px-6 py-4 border-b border-slate-200 dark:border-slate-800">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-10 h-10 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-400 flex items-center justify-center shrink-0">
                <Compass size={20} />
              </div>
              <div className="min-w-0">
                <h2 id="tour-guide-title" className="text-base font-bold truncate">
                  {isRtl ? 'الدليل الإرشادي للبطل' : 'Hero App Tour Guide'}
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                  {isRtl ? `الخطوة ${step + 1} من ${totalSteps}` : `Step ${step + 1} of ${totalSteps}`}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => {
                secureStorage.setItem(TOUR_STORAGE_KEY, 'true');
                onClose();
              }}
              aria-label={isRtl ? 'إغلاق الدليل' : 'Close tour'}
              className="min-h-[44px] min-w-[44px] rounded-xl flex items-center justify-center text-slate-500 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
            >
              <X size={20} />
            </button>
          </div>

          {/* Step Progress Bar */}
          <div className="px-6 pt-4">
            <div className="flex items-center gap-1.5">
              {steps.map((s, idx) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => setStep(idx)}
                  aria-label={`${isRtl ? 'خطوة' : 'Step'} ${idx + 1}`}
                  className={`h-2 flex-1 rounded-full transition-colors cursor-pointer ${
                    idx <= step
                      ? 'bg-emerald-600 dark:bg-emerald-500'
                      : 'bg-slate-200 dark:bg-slate-800'
                  }`}
                />
              ))}
            </div>
          </div>

          {/* Body */}
          <div className="p-6 space-y-5 overflow-y-auto flex-1">
            <div className="flex items-start gap-3.5">
              <div className="w-12 h-12 rounded-2xl bg-emerald-600 text-white flex items-center justify-center shrink-0 shadow-sm">
                <IconComp size={24} />
              </div>
              <div className="space-y-1.5 min-w-0">
                <h3 className="text-lg font-bold text-slate-900 dark:text-white leading-snug">
                  {isRtl ? current.titleAr : current.titleEn}
                </h3>
                <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                  {isRtl ? current.descAr : current.descEn}
                </p>
              </div>
            </div>

            {current.id === 'permissions' ? (
              <div className="space-y-3">
                <button
                  type="button"
                  onClick={handleRequestAllPerms}
                  disabled={isRequestingPerms}
                  className="w-full min-h-[48px] py-3 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-sm flex items-center justify-center gap-2 transition-colors disabled:opacity-60 cursor-pointer"
                >
                  <ShieldCheck size={18} />
                  <span>
                    {isRequestingPerms
                      ? isRtl
                        ? 'جاري طلب الأذونات...'
                        : 'Requesting Permissions...'
                      : isRtl
                        ? 'طلب وتفعيل جميع الأذونات المطلوبة'
                        : 'Request All Required Permissions'}
                  </span>
                </button>

                <div className="divide-y divide-slate-100 dark:divide-slate-800 border border-slate-200 dark:border-slate-800 rounded-2xl bg-slate-50/70 dark:bg-slate-800/40">
                  {PERMISSION_KEYS_TO_SHOW.map((k) => {
                    const entry = permReport?.[k];
                    const PIcon = permIcon(k);
                    const statusVal = entry?.status || 'prompt';
                    return (
                      <div
                        key={k}
                        className="flex items-center justify-between gap-3 px-4 py-3 text-xs"
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <PIcon size={16} className="text-slate-500 dark:text-slate-400 shrink-0" />
                          <span className="font-semibold text-slate-800 dark:text-slate-200 truncate">
                            {entry ? (isRtl ? entry.labelAr : entry.labelEn) : k}
                          </span>
                        </div>
                        <span className={`font-semibold shrink-0 flex items-center gap-1 ${statusTone(statusVal)}`}>
                          {statusVal === 'granted' && <CheckCircle2 size={14} />}
                          <span>{statusText(statusVal)}</span>
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            ) : (
              <div className="space-y-2.5 border-t border-slate-100 dark:border-slate-800 pt-4">
                {(isRtl ? current.bulletsAr : current.bulletsEn).map((line, i) => (
                  <div key={i} className="flex items-start gap-2.5 text-sm text-slate-700 dark:text-slate-300">
                    <CheckCircle2 size={17} className="text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                    <span>{line}</span>
                  </div>
                ))}

                {current.targetTab && onNavigateTab && (
                  <div className="pt-2">
                    <button
                      type="button"
                      onClick={() => onNavigateTab(current.targetTab!)}
                      className="min-h-[40px] px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-xs font-semibold text-slate-800 dark:text-slate-200 transition-colors cursor-pointer"
                    >
                      {isRtl ? 'انتقل إلى هذا القسم الآن' : 'Preview this section'}
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Footer Navigation */}
          <div className="px-6 py-4 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3 bg-slate-50/70 dark:bg-slate-900/80">
            <button
              type="button"
              onClick={() => setStep((s) => Math.max(0, s - 1))}
              disabled={step === 0}
              className="min-h-[44px] px-4 py-2 rounded-xl text-sm font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-slate-800 disabled:opacity-40 flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
            >
              {isRtl ? <ChevronRight size={16} /> : <ChevronLeft size={16} />}
              <span>{isRtl ? 'السابق' : 'Back'}</span>
            </button>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  secureStorage.setItem(TOUR_STORAGE_KEY, 'true');
                  onClose();
                }}
                className="min-h-[44px] px-3 py-2 rounded-xl text-xs font-semibold text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 transition-colors cursor-pointer whitespace-nowrap"
              >
                {isRtl ? 'تخطي' : 'Skip'}
              </button>

              {isLast ? (
                <button
                  type="button"
                  onClick={handleFinish}
                  className="min-h-[44px] px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold flex items-center gap-2 shadow-sm transition-colors cursor-pointer whitespace-nowrap"
                >
                  <span>{isRtl ? 'ابدأ في ركن البطل' : 'Finish & Go to Hero Corner'}</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => setStep((s) => Math.min(totalSteps - 1, s + 1))}
                  className="min-h-[44px] px-5 py-2.5 rounded-xl bg-slate-900 dark:bg-white text-white dark:text-slate-900 hover:bg-slate-800 dark:hover:bg-slate-100 text-sm font-semibold flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
                >
                  <span>{isRtl ? 'التالي' : 'Next'}</span>
                  {isRtl ? <ChevronLeft size={16} /> : <ChevronRight size={16} />}
                </button>
              )}
            </div>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
};

export default AppTourGuide;
