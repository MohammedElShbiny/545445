import React, { useEffect, useState, useCallback } from 'react';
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
  CheckCircle2,
  ChevronRight,
  ChevronLeft,
  Compass,
  Lock,
  ArrowUpRight,
  Sparkles,
} from 'lucide-react';
import {
  AppPermissionsReport,
  PermissionKey,
  checkAppPermissionsStatus,
  requestAllAppPermissions,
} from '../permissions';
import { ACHIEVEMENTS_LIST } from '../lib/achievements';
import { secureStorage } from '../lib/storage';

export type TourSectionTarget =
  | 'hero'
  | 'calculator'
  | 'log'
  | 'emergency'
  | 'permissions'
  | 'sync';

interface AppTourGuideProps {
  isOpen: boolean;
  onClose: () => void;
  language: 'ar' | 'en' | string;
  onNavigateTab?: (tabId: 'hero' | 'calculator' | 'log' | 'emergency' | 'sugarStory') => void;
  onGoToSection?: (section: TourSectionTarget) => void;
  showToast?: (msg: string) => void;
}

interface SpotlightRect {
  top: number;
  left: number;
  width: number;
  height: number;
}

const TOUR_STORAGE_KEY = 'hero_tour_completed_v1';

const PERMISSION_KEYS_TO_SHOW: PermissionKey[] = [
  'localNotifications',
  'geolocation',
  'camera',
  'bluetooth',
  'storage',
  'motion',
];

export const AppTourGuide: React.FC<AppTourGuideProps> = ({
  isOpen,
  onClose,
  language,
  onNavigateTab,
  onGoToSection,
  showToast,
}) => {
  const isRtl = language === 'ar';
  const [step, setStep] = useState(0);
  const [permReport, setPermReport] = useState<AppPermissionsReport | null>(null);
  const [isRequestingPerms, setIsRequestingPerms] = useState(false);
  const [spotlightRect, setSpotlightRect] = useState<SpotlightRect | null>(null);

  const steps = [
    {
      id: 'hero' as TourSectionTarget,
      menuAr: 'ركن البطل',
      menuEn: 'Hero',
      targetTab: 'hero' as const,
      spotlightId: 'tour-hero-card',
      icon: Trophy,
      titleAr: '1. ركن البطل وحالتك الكاملة',
      titleEn: '1. Hero Corner & Live Profile State',
      descAr:
        'يُحمّل التطبيق بيانات البطل فوراً في هذه البطاقة: الاسم، الوزن، تاريخ الميلاد، الجرعات، والإنجازات مع إمكانية التبديل بين الأبطال.',
      descEn:
        'Your active profile loads right inside this card: name, weight, birth date, achievements, and quick switching across family heroes.',
      howToAr: [
        'اضغط على اسم البطل في الأعلى للتبديل أو إضافة بطل جديد بملف منفصل تماماً',
        `تابع تقدمك عبر ${ACHIEVEMENTS_LIST.length} وساماً من لوحة الأوسمة في هذا القسم`,
        'راجع عدد القراءات والوجبات المسجلة والحد اليومي في لمحة واحدة',
      ],
      howToEn: [
        'Tap the hero avatar/name in the header to switch or add a separate hero',
        `Track your progress across ${ACHIEVEMENTS_LIST.length} badges right below`,
        'Check logged readings, meals, and your daily insulin safety limit at a glance',
      ],
    },
    {
      id: 'calculator' as TourSectionTarget,
      menuAr: 'الحاسبة',
      menuEn: 'Calculator',
      targetTab: 'calculator' as const,
      spotlightId: 'tour-calculator-card',
      icon: Calculator,
      titleAr: '2. حاسبة الأنسولين والوجبات الذكية',
      titleEn: '2. Smart Insulin & Meal Calculator',
      descAr:
        'هنا تحدد نوع الوجبة ومعامل الكربوهيدرات وتبحث عن الأطعمة لحساب الجرعة الدقيقة بأمان.',
      descEn:
        'Choose your meal type and Carb Ratio (I:C), pick foods, and calculate carbs and insulin units accurately.',
      howToAr: [
        'اختر نوع الوجبة (إفطار، غداء، عشاء، أو سناك) من البطاقة المضيئة',
        'ابحث عن الطعام أو أضف طعامك الخاص واختر الوزن بالجرام',
        'اضغط حفظ لتسجيل الوجبة والجرعة تلقائياً في السجل اليومي',
      ],
      howToEn: [
        'Select your meal type (Breakfast, Lunch, Dinner, or Snack) inside the glowing card',
        'Search foods or add your own custom food and enter portion grams',
        'Save the meal to automatically record carbs and insulin units in your log',
      ],
    },
    {
      id: 'log' as TourSectionTarget,
      menuAr: 'السجل',
      menuEn: 'Log',
      targetTab: 'log' as const,
      spotlightId: 'tour-log-card',
      icon: HistoryIcon,
      titleAr: '3. السجل اليومي والرسوم البيانية',
      titleEn: '3. Daily Readings Log & Trends',
      descAr:
        'تُعرض هنا منحنيات السكر وإحصائيات الارتفاع والانخفاض مع جدول القراءات الثمانية اليومي.',
      descEn:
        'View your blood sugar trend chart, high/low counts, and the 8-slot daily readings table.',
      howToAr: [
        'اختر الفترة الزمنية (يوم، أسبوع، شهر، 3 أشهر، الكل) لعرض المنحنى',
        'اضغط "إضافة سجل" لتوثيق قياسات ما قبل الوجبة وبعدها بساعتين وقبل النوم',
        'صدّر تقارير PDF أو Excel جاهزة للطبيب من مركز التصدير',
      ],
      howToEn: [
        'Pick a timeframe (Day, Week, Month, 3 Months, All) to inspect trends',
        'Click Add Record to fill fasting, pre-meal, 2-hour post-meal, and bedtime slots',
        'Export clinic-ready PDF or Excel reports anytime',
      ],
    },
    {
      id: 'emergency' as TourSectionTarget,
      menuAr: 'الطوارئ',
      menuEn: 'SOS',
      targetTab: 'emergency' as const,
      spotlightId: 'tour-emergency-card',
      icon: AlertTriangle,
      titleAr: '4. مركز الطوارئ SOS والخريطة',
      titleEn: '4. Emergency SOS & Location Center',
      descAr:
        'زر الطوارئ السريع لتفعيل بروتوكول الإسعاف وإرسال موقعك لأرقام العائلة المعتمدة فوراً.',
      descEn:
        'Instant SOS trigger for hypo/hyper protocols, doctor plan guidance, and location sharing with family contacts.',
      howToAr: [
        'اضغط الزر الأحمر المضيء عند هبوط أو ارتفاع السكر الطارئ',
        'تواصل مباشرة مع أرقام الطوارئ المحفوظة من بطاقة الاتصال بالأسفل',
        'شارك موقعك الجغرافي الحالي عند الحاجة عبر الخريطة',
      ],
      howToEn: [
        'Press the glowing red SOS button during an urgent low or high blood sugar event',
        'Dial saved family/doctor emergency contacts right below',
        'View and share your current GPS coordinates when needed',
      ],
    },
    {
      id: 'permissions' as TourSectionTarget,
      menuAr: 'الأذونات',
      menuEn: 'Permissions',
      targetTab: 'hero' as const,
      spotlightId: 'tour-settings-btn',
      icon: ShieldCheck,
      titleAr: '5. أذونات التطبيق المطلوبة',
      titleEn: '5. Grant App Permissions',
      descAr:
        'فعّل التنبيهات والموقع والكاميرا وأجهزة القياس والتخزين لضمان عمل كل ميزات البطل بكفاءة.',
      descEn:
        'Enable notifications, GPS location, camera, Bluetooth glucose meters, and storage so every tool works reliably.',
      howToAr: [
        'اضغط زر "طلب وتفعيل جميع الأذونات المطلوبة" بالأسفل لتفعيلها فوراً',
        'راجع حالة كل إذن في القائمة للتأكد من تفعيله',
        'يمكنك تعديل بيانات البطل وإعداداته في أي وقت من زر الإعدادات المضيء',
      ],
      howToEn: [
        'Click "Request All Required Permissions" below to grant permissions in one step',
        'Check each permission status right inside the list',
        'Open the glowing Settings button anytime to customize your hero profile',
      ],
    },
    {
      id: 'sync' as TourSectionTarget,
      menuAr: 'المزامنة',
      menuEn: 'Sync',
      targetTab: 'hero' as const,
      spotlightId: 'tour-sync-button',
      icon: Lock,
      titleAr: '6. المزامنة السحابية المشفرة بأمان',
      titleEn: '6. Encrypted Cloud Backup',
      descAr:
        'زر المزامنة المضيء يحفظ جميع أبطال العائلة وقراءاتهم ووجباتهم مشفرة بأمان (AES-256) على السحابة.',
      descEn:
        'This glowing Encrypted Sync button backs up every hero profile, glucose log, and meal encrypted securely to the cloud.',
      howToAr: [
        'اضغط على زر "المزامنة المشفرة" المضيء لتسجيل الدخول بـ Google أو البريد الإلكتروني',
        'يتم رفع جميع الأبطال وبيانات كل بطل بشكل معزول ومشفر بأمان',
        'عند تسجيل الدخول من أي جهاز آخر يتم استرجاع كل ملفات الأبطال فوراً',
      ],
      howToEn: [
        'Click the glowing Encrypted Sync button to sign in with Google or Email',
        'All heroes and each hero’s isolated data are encrypted securely and synced',
        'Sign in on any new device to restore all hero profiles immediately',
      ],
    },
  ];

  const current = steps[step];
  const IconComp = current.icon;
  const totalSteps = steps.length;
  const isLast = step === totalSteps - 1;

  const measureSpotlight = useCallback(() => {
    if (!isOpen) {
      setSpotlightRect(null);
      return;
    }
    const targetId = steps[step]?.spotlightId;
    if (!targetId) {
      setSpotlightRect(null);
      return;
    }
    const el = document.querySelector(`[data-tour-id="${targetId}"]`) as HTMLElement | null;
    if (!el) {
      setSpotlightRect(null);
      return;
    }
    const rect = el.getBoundingClientRect();
    if (rect.width === 0 && rect.height === 0) {
      setSpotlightRect(null);
      return;
    }
    setSpotlightRect({
      top: rect.top,
      left: rect.left,
      width: rect.width,
      height: rect.height,
    });
  }, [isOpen, step]);

  // Reset step on open & check permissions
  useEffect(() => {
    if (!isOpen) {
      setSpotlightRect(null);
      return;
    }
    setStep(0);
    checkAppPermissionsStatus()
      .then(setPermReport)
      .catch(() => {});
  }, [isOpen]);

  // Switch underlying tab, scroll target into view, and track its live glowing position
  useEffect(() => {
    if (!isOpen) return;
    const activeStep = steps[step];
    if (activeStep?.targetTab && onNavigateTab) {
      onNavigateTab(activeStep.targetTab);
    }

    let cancelled = false;
    const scrollTimer = window.setTimeout(() => {
      if (cancelled) return;
      const el = document.querySelector(`[data-tour-id="${activeStep.spotlightId}"]`) as HTMLElement | null;
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'center', inline: 'nearest' });
      }
      window.setTimeout(() => {
        if (!cancelled) measureSpotlight();
      }, 260);
    }, 120);

    const handleReposition = () => measureSpotlight();
    window.addEventListener('resize', handleReposition);
    window.addEventListener('scroll', handleReposition, true);
    const interval = window.setInterval(measureSpotlight, 450);

    return () => {
      cancelled = true;
      window.clearTimeout(scrollTimer);
      window.clearInterval(interval);
      window.removeEventListener('resize', handleReposition);
      window.removeEventListener('scroll', handleReposition, true);
    };
  }, [isOpen, step, onNavigateTab, measureSpotlight]);

  if (!isOpen) return null;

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
      default:
        return Activity;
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
      const next = await requestAllAppPermissions({ includeMedia: false });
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

  const handleGoToCurrentSection = () => {
    secureStorage.setItem(TOUR_STORAGE_KEY, 'true');
    if (onGoToSection) {
      onGoToSection(current.id);
    } else if (current.targetTab && onNavigateTab) {
      onNavigateTab(current.targetTab);
    }
    onClose();
  };

  const handleFinish = () => {
    secureStorage.setItem(TOUR_STORAGE_KEY, 'true');
    if (onGoToSection) {
      onGoToSection('hero');
    } else {
      onNavigateTab?.('hero');
    }
    onClose();
    showToast?.(
      isRtl
        ? 'تم إكمال الجولة التعريفية! أهلاً بك في ركن البطل.'
        : 'Tour completed! Welcome to Hero Corner.'
    );
  };

  const pad = 8;

  return (
    <AnimatePresence>
      <div
        className="fixed inset-0 z-[140] pointer-events-none"
        dir={isRtl ? 'rtl' : 'ltr'}
        role="dialog"
        aria-modal="false"
        aria-labelledby="tour-guide-title"
      >
        {/* Spotlight Backdrop + Glowing Target Frame */}
        {spotlightRect ? (
          <motion.div
            key={`spot-${current.id}`}
            initial={{ opacity: 0 }}
            animate={{
              opacity: 1,
              top: Math.max(4, spotlightRect.top - pad),
              left: Math.max(4, spotlightRect.left - pad),
              width: spotlightRect.width + pad * 2,
              height: spotlightRect.height + pad * 2,
            }}
            transition={{ type: 'spring', stiffness: 260, damping: 26 }}
            style={{
              position: 'fixed',
              boxShadow: '0 0 0 9999px rgba(2, 6, 23, 0.56), 0 0 32px rgba(16, 185, 129, 0.75)',
            }}
            className="rounded-2xl border-2 border-emerald-400 ring-4 ring-emerald-400/35 pointer-events-none"
          >
            {/* Pulsing outer glow */}
            <motion.div
              animate={{ opacity: [0.45, 0.95, 0.45], scale: [1, 1.015, 1] }}
              transition={{ duration: 1.8, repeat: Infinity, ease: 'easeInOut' }}
              className="absolute -inset-1.5 rounded-2xl border-2 border-emerald-300/80 shadow-[0_0_24px_rgba(52,211,153,0.8)] pointer-events-none"
            />
            {/* Floating label pin pointing at the glowing place */}
            <div
              className={`absolute -top-9 ${
                isRtl ? 'right-1' : 'left-1'
              } inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-600 text-white text-[11px] font-black shadow-lg border border-emerald-300/60 whitespace-nowrap`}
            >
              <Sparkles size={12} />
              <span>{isRtl ? `المكان المشروح: ${current.menuAr}` : `Highlighted: ${current.menuEn}`}</span>
            </div>
          </motion.div>
        ) : (
          <div className="fixed inset-0 bg-slate-950/55 pointer-events-none" />
        )}

        {/* Click-outside safe area blocker only on backdrop click? Keep light dismiss via Close/Skip so user can read highlighted area */}
        {/* Compact Interactive Guide Menu Card docked cleanly at bottom so glowing target above remains visible */}
        <motion.div
          initial={{ opacity: 0, y: 28, scale: 0.96 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 24, scale: 0.96 }}
          transition={{ duration: 0.2 }}
          className="pointer-events-auto fixed bottom-3 sm:bottom-5 left-3 right-3 sm:left-1/2 sm:right-auto sm:-translate-x-1/2 sm:w-[560px] rounded-3xl bg-white/95 dark:bg-slate-900/95 backdrop-blur-xl border-2 border-emerald-500/40 shadow-[0_20px_50px_rgba(2,6,23,0.45)] overflow-hidden text-slate-900 dark:text-slate-100 flex flex-col max-h-[58vh]"
        >
          {/* Header + Step Menu Pills */}
          <div className="px-4 sm:px-5 pt-3.5 pb-2.5 border-b border-slate-200/80 dark:border-slate-800 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <div className="w-8 h-8 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-400 flex items-center justify-center shrink-0">
                  <Compass size={17} />
                </div>
                <div className="min-w-0">
                  <h2 id="tour-guide-title" className="text-sm font-black truncate">
                    {isRtl ? 'القائمة الإرشادية التفاعلية للبطل' : 'Interactive Hero Guide Menu'}
                  </h2>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                    {isRtl ? `القسم ${step + 1} من ${totalSteps} — يضيء المكان المشروح بالأعلى` : `Section ${step + 1} of ${totalSteps} — look at the glowing highlight`}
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
                className="min-h-[36px] min-w-[36px] rounded-xl flex items-center justify-center text-slate-500 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            {/* Interactive Guide Menu Pills */}
            <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 no-scrollbar">
              {steps.map((s, idx) => {
                const MenuIcon = s.icon;
                const active = idx === step;
                return (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => setStep(idx)}
                    className={`px-2.5 py-1.5 rounded-xl text-[11px] font-bold flex items-center gap-1.5 whitespace-nowrap transition-all cursor-pointer shrink-0 border ${
                      active
                        ? 'bg-emerald-600 text-white border-emerald-500 shadow-sm'
                        : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-transparent hover:bg-slate-200 dark:hover:bg-slate-700'
                    }`}
                  >
                    <MenuIcon size={13} />
                    <span>{isRtl ? s.menuAr : s.menuEn}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Scrollable Body: Title + How To Use */}
          <div className="px-4 sm:px-5 py-3.5 space-y-3 overflow-y-auto flex-1">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-xl bg-emerald-600 text-white flex items-center justify-center shrink-0 shadow-sm">
                <IconComp size={20} />
              </div>
              <div className="space-y-1 min-w-0">
                <h3 className="text-sm sm:text-base font-black text-slate-900 dark:text-white leading-snug">
                  {isRtl ? current.titleAr : current.titleEn}
                </h3>
                <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                  {isRtl ? current.descAr : current.descEn}
                </p>
              </div>
            </div>

            {current.id === 'permissions' ? (
              <div className="space-y-2.5">
                <button
                  type="button"
                  onClick={handleRequestAllPerms}
                  disabled={isRequestingPerms}
                  className="w-full min-h-[40px] py-2 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs flex items-center justify-center gap-2 transition-colors disabled:opacity-60 cursor-pointer"
                >
                  <ShieldCheck size={16} />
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

                <div className="grid grid-cols-2 gap-1.5 border border-slate-200 dark:border-slate-800 rounded-2xl p-2 bg-slate-50/80 dark:bg-slate-800/40">
                  {PERMISSION_KEYS_TO_SHOW.map((k) => {
                    const entry = permReport?.[k];
                    const PIcon = permIcon(k);
                    const statusVal = entry?.status || 'prompt';
                    return (
                      <div
                        key={k}
                        className="flex items-center justify-between gap-1.5 px-2.5 py-1.5 rounded-lg bg-white/80 dark:bg-slate-900/60 text-[11px]"
                      >
                        <div className="flex items-center gap-1.5 min-w-0">
                          <PIcon size={13} className="text-slate-500 dark:text-slate-400 shrink-0" />
                          <span className="font-semibold text-slate-800 dark:text-slate-200 truncate">
                            {entry ? (isRtl ? entry.labelAr : entry.labelEn) : k}
                          </span>
                        </div>
                        <span className={`font-bold shrink-0 text-[10px] ${statusTone(statusVal)}`}>
                          {statusText(statusVal)}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            ) : (
              <div className="space-y-1.5 bg-emerald-50/70 dark:bg-emerald-950/25 border border-emerald-200/70 dark:border-emerald-900/50 rounded-2xl p-3">
                <p className="text-[11px] font-black text-emerald-800 dark:text-emerald-300 uppercase tracking-wide">
                  {isRtl ? 'كيفية الاستخدام:' : 'How to use:'}
                </p>
                {(isRtl ? current.howToAr : current.howToEn).map((line, i) => (
                  <div key={i} className="flex items-start gap-2 text-xs text-slate-700 dark:text-slate-200">
                    <CheckCircle2 size={14} className="text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                    <span>{line}</span>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Footer Navigation + Working "Go to this section" Button */}
          <div className="px-4 sm:px-5 py-3 border-t border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2 bg-slate-50/80 dark:bg-slate-900/90">
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setStep((s) => Math.max(0, s - 1))}
                disabled={step === 0}
                className="min-h-[38px] px-3 py-1.5 rounded-xl text-xs font-bold text-slate-600 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-slate-800 disabled:opacity-40 flex items-center gap-1 transition-colors cursor-pointer"
              >
                {isRtl ? <ChevronRight size={15} /> : <ChevronLeft size={15} />}
                <span>{isRtl ? 'السابق' : 'Back'}</span>
              </button>

              <button
                type="button"
                onClick={handleGoToCurrentSection}
                className="min-h-[38px] px-3.5 py-1.5 rounded-xl bg-emerald-100 hover:bg-emerald-200 dark:bg-emerald-900/60 dark:hover:bg-emerald-800/80 text-emerald-800 dark:text-emerald-200 text-xs font-black flex items-center gap-1.5 transition-colors cursor-pointer"
              >
                <span>{isRtl ? 'انتقل إلى هذا القسم الآن' : 'Go to this section'}</span>
                <ArrowUpRight size={14} />
              </button>
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => {
                  secureStorage.setItem(TOUR_STORAGE_KEY, 'true');
                  onClose();
                }}
                className="min-h-[38px] px-2.5 py-1.5 rounded-xl text-xs font-semibold text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 transition-colors cursor-pointer"
              >
                {isRtl ? 'تخطي' : 'Skip'}
              </button>

              {isLast ? (
                <button
                  type="button"
                  onClick={handleFinish}
                  className="min-h-[38px] px-4 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-black flex items-center gap-1.5 shadow-sm transition-colors cursor-pointer"
                >
                  <span>{isRtl ? 'ابدأ في ركن البطل' : 'Finish Tour'}</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => setStep((s) => Math.min(totalSteps - 1, s + 1))}
                  className="min-h-[38px] px-4 py-1.5 rounded-xl bg-slate-900 dark:bg-white text-white dark:text-slate-900 hover:bg-slate-800 dark:hover:bg-slate-100 text-xs font-black flex items-center gap-1 transition-colors cursor-pointer"
                >
                  <span>{isRtl ? 'التالي' : 'Next'}</span>
                  {isRtl ? <ChevronLeft size={15} /> : <ChevronRight size={15} />}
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
