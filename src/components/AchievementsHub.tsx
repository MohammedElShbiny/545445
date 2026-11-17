import React, { useState, useMemo, memo } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Trophy,
  Medal,
  Award,
  Sparkles,
  CheckCircle2,
  Lock,
  ChevronRight,
  UserCheck,
  BookOpen,
  Calculator,
  Cookie,
  UtensilsCrossed,
  Mic,
  Sunrise,
  Compass,
  Moon,
  Flame,
  ArrowLeftRight,
  ShieldCheck,
  TrendingUp,
  CalendarDays,
  Crown,
  Footprints,
  Activity,
  PhoneCall,
  ShieldAlert,
  FileSpreadsheet,
  Ruler,
  Stethoscope,
  CloudUpload,
  Cake,
  Star,
  Gem,
  Info,
  X,
  Volume2,
  Map as MapIcon,
  Clock,
  RotateCcw,
  CalendarCheck,
  FileBadge,
  FileText,
  Sparkle
} from 'lucide-react';
import { 
  Achievement, 
  ACHIEVEMENTS_LIST, 
  AchievementEvaluationResult 
} from '../lib/achievements';
import { playAchievementSound } from '../lib/achievementSound';

interface AchievementsHubProps {
  language: 'ar' | 'en';
  userName: string;
  evalResult: AchievementEvaluationResult;
  onRefresh?: () => void;
  onPreviewCelebration?: (badge: Achievement) => void;
}

// Map string icon names to Lucide icons
const ICON_MAP: Record<string, React.ElementType> = {
  UserCheck,
  BookOpen,
  Calculator,
  Cookie,
  UtensilsCrossed,
  Sparkles,
  Sparkle,
  Mic,
  Sunrise,
  Compass,
  Map: MapIcon,
  Moon,
  Flame,
  ArrowLeftRight,
  Clock,
  RotateCcw,
  CalendarCheck,
  ShieldCheck,
  TrendingUp,
  CalendarDays,
  Crown,
  Footprints,
  Activity,
  PhoneCall,
  ShieldAlert,
  FileBadge,
  FileText,
  FileSpreadsheet,
  Ruler,
  Stethoscope,
  CloudUpload,
  Cake,
  Medal,
  Trophy,
  Gem,
  Award,
  Star
};

// Tier styling metadata
const TIER_CONFIG = {
  bronze: {
    bg: 'from-amber-700/20 via-amber-600/10 to-transparent',
    border: 'border-amber-600/30 dark:border-amber-600/40',
    badgeBg: 'bg-amber-700 text-amber-100',
    accentText: 'text-amber-700 dark:text-amber-400',
    glow: 'shadow-amber-900/10',
    labelAr: 'برونزي',
    labelEn: 'Bronze'
  },
  silver: {
    bg: 'from-slate-400/20 via-slate-300/10 to-transparent',
    border: 'border-slate-400/30 dark:border-slate-400/40',
    badgeBg: 'bg-slate-500 text-slate-100',
    accentText: 'text-slate-600 dark:text-slate-300',
    glow: 'shadow-slate-500/10',
    labelAr: 'فضي',
    labelEn: 'Silver'
  },
  gold: {
    bg: 'from-yellow-500/25 via-amber-400/10 to-transparent',
    border: 'border-yellow-400/50 dark:border-yellow-400/60',
    badgeBg: 'bg-gradient-to-r from-amber-500 to-yellow-500 text-slate-950 font-black',
    accentText: 'text-yellow-600 dark:text-yellow-400',
    glow: 'shadow-yellow-500/20',
    labelAr: 'ذهبي',
    labelEn: 'Gold'
  },
  diamond: {
    bg: 'from-cyan-500/25 via-sky-400/10 to-transparent',
    border: 'border-cyan-400/50 dark:border-cyan-400/60',
    badgeBg: 'bg-gradient-to-r from-cyan-500 to-sky-500 text-slate-950 font-black',
    accentText: 'text-cyan-600 dark:text-cyan-400',
    glow: 'shadow-cyan-500/25',
    labelAr: 'ماسي',
    labelEn: 'Diamond'
  },
  legendary: {
    bg: 'from-purple-600/25 via-pink-500/15 to-amber-500/10',
    border: 'border-purple-400/60 dark:border-pink-400/60',
    badgeBg: 'bg-gradient-to-r from-purple-600 via-pink-600 to-amber-500 text-white font-black',
    accentText: 'text-purple-600 dark:text-pink-400',
    glow: 'shadow-purple-500/30',
    labelAr: 'أسطوري',
    labelEn: 'Legendary'
  }
};

const CATEGORIES = [
  { id: 'all', labelAr: 'جميع الأوسمة', labelEn: 'All Badges' },
  { id: 'unlocked', labelAr: 'المكتملة ✨', labelEn: 'Unlocked ✨' },
  { id: 'starter', labelAr: 'البداية', labelEn: 'Starter' },
  { id: 'meals', labelAr: 'حساب الوجبات', labelEn: 'Meals' },
  { id: 'habits', labelAr: 'العادات اليومية', labelEn: 'Daily Habits' },
  { id: 'safety', labelAr: 'الأمان والـ SOS', labelEn: 'Safety & SOS' },
  { id: 'health', labelAr: 'الصحة والنمو', labelEn: 'Health & Growth' },
  { id: 'mastery', labelAr: 'البطولة والالتزام', labelEn: 'Mastery' }
];

export const AchievementsHub: React.FC<AchievementsHubProps> = memo(({
  language,
  userName,
  evalResult,
  onPreviewCelebration
}) => {
  const isAr = language === 'ar';
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [activeModalBadge, setActiveModalBadge] = useState<Achievement | null>(null);

  const { unlocked, progress, totalUnlocked, totalCount } = evalResult;
  const progressPercent = Math.round((totalUnlocked / (totalCount || 29)) * 100);

  // Filtered achievements
  const filteredList = useMemo(() => {
    return ACHIEVEMENTS_LIST.filter(item => {
      if (selectedCategory === 'all') return true;
      if (selectedCategory === 'unlocked') return unlocked[item.id];
      return item.category === selectedCategory;
    });
  }, [selectedCategory, unlocked]);

  const handleOpenBadge = (badge: Achievement) => {
    setActiveModalBadge(badge);
    if (unlocked[badge.id]) {
      playAchievementSound(badge.tier);
    }
  };

  return (
    <div className="space-y-8" dir={isAr ? 'rtl' : 'ltr'}>
      {/* Hero Achievement Header Banner */}
      <div className="relative overflow-hidden rounded-[32px] bg-gradient-to-br from-slate-900 via-indigo-950 to-slate-900 p-6 sm:p-8 text-white shadow-xl border border-indigo-800/40">
        <div className="absolute -right-16 -top-16 w-56 h-56 bg-amber-500/15 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute -left-16 -bottom-16 w-56 h-56 bg-emerald-500/15 rounded-full blur-3xl pointer-events-none" />

        <div className="relative z-10 flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="flex items-center gap-5 w-full md:w-auto">
            <div className="relative shrink-0">
              <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl bg-gradient-to-tr from-amber-500 to-yellow-400 flex items-center justify-center shadow-lg shadow-amber-500/30 ring-4 ring-white/10">
                <Trophy className="w-9 h-9 sm:w-11 sm:h-11 text-slate-950 stroke-[2.2]" />
              </div>
              <span className="absolute -bottom-2 -right-2 px-2.5 py-0.5 bg-emerald-500 text-white text-[11px] font-black rounded-full shadow-md border-2 border-slate-900">
                {progressPercent}%
              </span>
            </div>

            <div className="space-y-1.5 flex-1">
              <div className="flex items-center gap-2">
                <span className="px-2.5 py-0.5 rounded-full text-[11px] font-black bg-indigo-500/30 text-indigo-200 border border-indigo-400/30">
                  {isAr ? `منظومة بطولات هيرو (${ACHIEVEMENTS_LIST.length} وساماً)` : `Hero Badges System (${ACHIEVEMENTS_LIST.length} Badges)`}
                </span>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-400/20 text-amber-300">
                  {totalUnlocked === totalCount ? (isAr ? '👑 بطل متوج' : '👑 Master Hero') : (isAr ? '⭐ رحلة البطولة' : '⭐ Hero Journey')}
                </span>
              </div>
              <h2 className="text-2xl sm:text-3xl font-black text-white tracking-tight">
                {isAr ? `لوحة أوسمة ${userName || 'البطل'}` : `${userName || 'Hero'}'s Trophy Board`}
              </h2>
              <p className="text-slate-300 text-xs sm:text-sm font-medium leading-relaxed max-w-xl">
                {isAr
                  ? 'كل وسام يمثل عادة صحية وإنجازاً حقيقياً ينمي ثقتك بنفسك ويزيد من أمانك وضبطك للسكر.'
                  : 'Every badge marks a genuine health milestone boosting your confidence, safety, and daily diabetes mastery.'}
              </p>
            </div>
          </div>

          {/* Quick Counter Box */}
          <div className="w-full md:w-auto bg-white/5 border border-white/10 rounded-2xl p-4 sm:p-5 flex items-center justify-around sm:justify-center gap-6 shrink-0 backdrop-blur-md">
            <div className="text-center">
              <p className="text-[10px] sm:text-xs font-bold text-slate-400 uppercase tracking-wider">
                {isAr ? 'المكتملة' : 'Unlocked'}
              </p>
              <p className="text-2xl sm:text-3xl font-black text-emerald-400">
                {totalUnlocked}
              </p>
            </div>
            <div className="h-9 w-px bg-white/15" />
            <div className="text-center">
              <p className="text-[10px] sm:text-xs font-bold text-slate-400 uppercase tracking-wider">
                {isAr ? 'المتبقية' : 'Remaining'}
              </p>
              <p className="text-2xl sm:text-3xl font-black text-amber-400">
                {Math.max(0, totalCount - totalUnlocked)}
              </p>
            </div>
            <div className="h-9 w-px bg-white/15" />
            <div className="text-center">
              <p className="text-[10px] sm:text-xs font-bold text-slate-400 uppercase tracking-wider">
                {isAr ? 'المجموع' : 'Total'}
              </p>
              <p className="text-2xl sm:text-3xl font-black text-indigo-300">
                {totalCount}
              </p>
            </div>
          </div>
        </div>

        {/* Global Progress Line */}
        <div className="mt-6 pt-5 border-t border-white/10">
          <div className="flex items-center justify-between text-xs font-bold mb-2">
            <span className="text-slate-300 flex items-center gap-1.5">
              <Sparkles className="w-4 h-4 text-amber-400" />
              {isAr ? 'التقدم الإجمالي نحو لقب "بطل السكر الأسطوري":' : 'Overall Progress towards "Legendary Sugar Hero":'}
            </span>
            <span className="text-amber-300 font-mono text-sm font-black">
              {totalUnlocked} / {totalCount}
            </span>
          </div>
          <div className="h-3.5 w-full bg-slate-800 rounded-full overflow-hidden p-0.5 border border-white/10 shadow-inner">
            <motion.div
              initial={{ width: 0 }}
              animate={{ width: `${progressPercent}%` }}
              transition={{ duration: 0.8, ease: 'easeOut' }}
              className="h-full bg-gradient-to-r from-emerald-500 via-amber-400 to-yellow-400 rounded-full shadow-md"
            />
          </div>
        </div>
      </div>

      {/* Categories Filter Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto pb-2 scrollbar-none text-xs font-black">
        {CATEGORIES.map(cat => {
          const isActive = selectedCategory === cat.id;
          return (
            <button
              key={cat.id}
              onClick={() => setSelectedCategory(cat.id)}
              className={`px-4 py-2.5 rounded-2xl whitespace-nowrap transition-all duration-200 cursor-pointer ${
                isActive
                  ? 'bg-emerald-600 text-white shadow-md shadow-emerald-600/30 ring-2 ring-emerald-500'
                  : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700/60 border border-slate-200/80 dark:border-slate-700'
              }`}
            >
              {isAr ? cat.labelAr : cat.labelEn}
            </button>
          );
        })}
      </div>

      {/* Grid of Achievements */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
        {filteredList.map((badge) => {
          const isUnlocked = Boolean(unlocked[badge.id]);
          const currProgress = progress[badge.id] || 0;
          const tier = TIER_CONFIG[badge.tier];
          const IconComponent = ICON_MAP[badge.icon] || Trophy;

          return (
            <motion.div
              key={badge.id}
              layout
              whileHover={{ y: -3, transition: { duration: 0.15 } }}
              onClick={() => handleOpenBadge(badge)}
              className={`relative overflow-hidden rounded-3xl p-5 border cursor-pointer transition-all ${tier.border} ${
                isUnlocked
                  ? 'bg-gradient-to-br ' + tier.bg + ' bg-white dark:bg-slate-800 shadow-md ' + tier.glow
                  : 'bg-slate-50/80 dark:bg-slate-800/40 opacity-75 hover:opacity-100'
              }`}
            >
              {/* Number and Tier header */}
              <div className="flex items-center justify-between mb-3.5">
                <div className="flex items-center gap-2">
                  <span className="w-7 h-7 rounded-full bg-slate-200/80 dark:bg-slate-700 text-slate-700 dark:text-slate-300 font-black text-xs flex items-center justify-center font-mono">
                    #{badge.num}
                  </span>
                  <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-black ${tier.badgeBg}`}>
                    {isAr ? tier.labelAr : tier.labelEn}
                  </span>
                </div>

                {isUnlocked ? (
                  <span className="flex items-center gap-1 text-[11px] font-black text-emerald-600 dark:text-emerald-400 bg-emerald-100/80 dark:bg-emerald-950/60 px-2.5 py-0.5 rounded-full border border-emerald-300/40">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    {isAr ? 'مكتمل' : 'Unlocked'}
                  </span>
                ) : (
                  <span className="flex items-center gap-1 text-[11px] font-bold text-slate-400 dark:text-slate-500 bg-slate-100 dark:bg-slate-800 px-2 py-0.5 rounded-full">
                    <Lock className="w-3 h-3" />
                    {isAr ? 'مقفل' : 'Locked'}
                  </span>
                )}
              </div>

              {/* Icon & Title */}
              <div className="flex items-start gap-3.5">
                <div
                  className={`w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 shadow-sm transition-transform ${
                    isUnlocked
                      ? 'bg-gradient-to-tr from-emerald-500 to-teal-400 text-white shadow-emerald-500/20'
                      : 'bg-slate-200 dark:bg-slate-700 text-slate-400 dark:text-slate-500'
                  }`}
                >
                  <IconComponent className="w-6 h-6 stroke-[2.2]" />
                </div>

                <div className="space-y-1 flex-1 min-w-0">
                  <h4 className="font-black text-slate-900 dark:text-white text-base truncate">
                    {isAr ? badge.titleAr : badge.titleEn}
                  </h4>
                  <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 leading-snug line-clamp-2">
                    {isAr ? badge.descAr : badge.descEn}
                  </p>
                </div>
              </div>

              {/* Progress Bar */}
              <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-700/60 space-y-1.5">
                <div className="flex items-center justify-between text-[11px] font-bold text-slate-500 dark:text-slate-400">
                  <span>{isAr ? 'نسبة الإنجاز' : 'Progress'}</span>
                  <span className="font-mono font-black text-slate-700 dark:text-slate-300">
                    {currProgress} / {badge.maxProgress}
                  </span>
                </div>
                <div className="h-2 w-full bg-slate-200 dark:bg-slate-700 rounded-full overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-500 ${
                      isUnlocked
                        ? 'bg-emerald-500'
                        : 'bg-gradient-to-r from-amber-400 to-amber-500'
                    }`}
                    style={{
                      width: `${Math.min(100, Math.round((currProgress / badge.maxProgress) * 100))}%`
                    }}
                  />
                </div>
              </div>

              {/* Psychological / Medical Rationale footer */}
              <div className="mt-3 text-[11px] font-medium text-slate-400 dark:text-slate-400/80 flex items-center justify-between pt-1">
                <span className="truncate max-w-[85%]">
                  💡 {isAr ? badge.whyItMattersAr : badge.whyItMattersEn}
                </span>
                <ChevronRight className={`w-4 h-4 shrink-0 text-slate-400 ${isAr ? 'rotate-180' : ''}`} />
              </div>
            </motion.div>
          );
        })}
      </div>

      {/* Detailed Modal for clicked badge */}
      <AnimatePresence>
        {activeModalBadge && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-sm animate-in fade-in">
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="relative w-full max-w-md bg-white dark:bg-slate-900 rounded-[32px] p-6 sm:p-7 shadow-2xl border border-slate-200 dark:border-slate-800 space-y-5"
            >
              <button
                type="button"
                onClick={() => setActiveModalBadge(null)}
                className="absolute top-5 left-5 p-2 rounded-xl text-slate-400 hover:text-slate-700 dark:hover:text-white bg-slate-100 dark:bg-slate-800 cursor-pointer"
                aria-label="Close"
              >
                <X className="w-5 h-5" />
              </button>

              <div className="text-center pt-2 space-y-3">
                <div className="relative inline-block">
                  <div className="w-20 h-20 rounded-3xl bg-gradient-to-tr from-amber-400 to-yellow-500 flex items-center justify-center mx-auto shadow-xl shadow-amber-400/30 text-slate-950">
                    {React.createElement(ICON_MAP[activeModalBadge.icon] || Trophy, {
                      className: 'w-10 h-10 stroke-[2.2]'
                    })}
                  </div>
                  <span className="absolute -top-2 -right-2 px-2.5 py-0.5 rounded-full bg-slate-900 text-white text-xs font-black border border-white/20">
                    #{activeModalBadge.num}
                  </span>
                </div>

                <div className="space-y-1">
                  <span className={`inline-block px-3 py-1 rounded-full text-xs font-black ${TIER_CONFIG[activeModalBadge.tier].badgeBg}`}>
                    {isAr ? TIER_CONFIG[activeModalBadge.tier].labelAr : TIER_CONFIG[activeModalBadge.tier].labelEn}
                  </span>
                  <h3 className="text-2xl font-black text-slate-900 dark:text-white">
                    {isAr ? activeModalBadge.titleAr : activeModalBadge.titleEn}
                  </h3>
                  <p className="text-xs font-bold text-slate-400">
                    {isAr ? activeModalBadge.titleEn : activeModalBadge.titleAr}
                  </p>
                </div>
              </div>

              <div className="space-y-3 bg-slate-50 dark:bg-slate-800/60 p-4 rounded-2xl border border-slate-100 dark:border-slate-700/50">
                <div className="space-y-1">
                  <p className="text-xs font-black text-slate-700 dark:text-slate-300">
                    {isAr ? 'شروط الوسام:' : 'Requirement:'}
                  </p>
                  <p className="text-sm font-semibold text-slate-600 dark:text-slate-300 leading-relaxed">
                    {isAr ? activeModalBadge.descAr : activeModalBadge.descEn}
                  </p>
                </div>

                <div className="h-px bg-slate-200 dark:bg-slate-700/60" />

                <div className="space-y-1">
                  <p className="text-xs font-black text-indigo-600 dark:text-indigo-400 flex items-center gap-1.5">
                    <Info className="w-3.5 h-3.5" />
                    {isAr ? 'لماذا هذا الإنجاز مهم للبطل؟' : 'Why this matters for the Hero:'}
                  </p>
                  <p className="text-xs font-medium text-slate-600 dark:text-slate-400 leading-relaxed">
                    {isAr ? activeModalBadge.whyItMattersAr : activeModalBadge.whyItMattersEn}
                  </p>
                </div>
              </div>

              {/* Progress and status */}
              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs font-bold">
                  <span className="text-slate-500">{isAr ? 'الحالة الحالية:' : 'Current Status:'}</span>
                  {unlocked[activeModalBadge.id] ? (
                    <span className="text-emerald-600 dark:text-emerald-400 font-black flex items-center gap-1">
                      <CheckCircle2 className="w-4 h-4" />
                      {isAr ? 'تم فتح الوسام بنجاح 🎉' : 'Unlocked Successfully 🎉'}
                    </span>
                  ) : (
                    <span className="text-amber-600 dark:text-amber-400 font-black flex items-center gap-1">
                      <Lock className="w-4 h-4" />
                      {isAr ? 'قيد الإنجاز' : 'In Progress'}
                    </span>
                  )}
                </div>
                <div className="h-3 w-full bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden border border-slate-200 dark:border-slate-700">
                  <div
                    className={`h-full rounded-full transition-all duration-500 ${
                      unlocked[activeModalBadge.id] ? 'bg-emerald-500' : 'bg-amber-400'
                    }`}
                    style={{
                      width: `${Math.min(100, Math.round(((progress[activeModalBadge.id] || 0) / activeModalBadge.maxProgress) * 100))}%`
                    }}
                  />
                </div>
                <p className="text-center text-xs font-mono font-bold text-slate-500">
                  {progress[activeModalBadge.id] || 0} / {activeModalBadge.maxProgress}
                </p>
              </div>

              {unlocked[activeModalBadge.id] && (
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => playAchievementSound(activeModalBadge.tier)}
                    className="flex-1 py-3 rounded-2xl bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-600 dark:text-emerald-400 font-bold text-xs flex items-center justify-center gap-2 border border-emerald-500/20 cursor-pointer"
                  >
                    <Volume2 className="w-4 h-4" />
                    <span>{isAr ? 'تشغيل النغمة' : 'Play Sound'}</span>
                  </button>
                  {onPreviewCelebration && (
                    <button
                      type="button"
                      onClick={() => {
                        const target = activeModalBadge;
                        setActiveModalBadge(null);
                        onPreviewCelebration(target);
                      }}
                      className="flex-1 py-3 rounded-2xl bg-indigo-500/15 hover:bg-indigo-500/25 text-indigo-600 dark:text-indigo-300 font-bold text-xs flex items-center justify-center gap-2 border border-indigo-500/25 cursor-pointer"
                    >
                      <Sparkles className="w-4 h-4" />
                      <span>{isAr ? 'إعادة الاحتفال' : 'Replay Effect'}</span>
                    </button>
                  )}
                </div>
              )}

              <button
                type="button"
                onClick={() => setActiveModalBadge(null)}
                className="w-full py-3.5 rounded-2xl bg-slate-900 dark:bg-white text-white dark:text-slate-900 font-black text-sm shadow-md cursor-pointer hover:opacity-90"
              >
                {isAr ? 'إغلاق' : 'Close'}
              </button>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
});
