import React, { useEffect, useMemo } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Trophy,
  Medal,
  Award,
  Sparkles,
  UserCheck,
  BookOpen,
  Calculator,
  Cookie,
  UtensilsCrossed,
  Mic,
  Sunrise,
  Compass,
  Map as MapIcon,
  Moon,
  Flame,
  Clock,
  RotateCcw,
  CalendarCheck,
  Crown,
  Footprints,
  Activity,
  PhoneCall,
  ShieldAlert,
  FileBadge,
  FileText,
  Ruler,
  Stethoscope,
  CloudUpload,
  Cake,
  Gem,
  Sparkle,
  X,
} from 'lucide-react';
import { Achievement } from '../lib/achievements';
import { playAchievementSound } from '../lib/achievementSound';

interface AchievementUnlockCelebrationProps {
  achievement: Achievement | null;
  language: 'ar' | 'en';
  queueCount: number;
  onDismiss: () => void;
  onOpenTrophyBoard?: () => void;
}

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
  Clock,
  RotateCcw,
  CalendarCheck,
  Crown,
  Footprints,
  Activity,
  PhoneCall,
  ShieldAlert,
  FileBadge,
  FileText,
  Ruler,
  Stethoscope,
  CloudUpload,
  Cake,
  Medal,
  Trophy,
  Gem,
  Award,
};

interface TierTheme {
  frameBorder: string;
  outerGlow: string;
  slotBg: string;
  slotBorder: string;
  iconColor: string;
  headerColor: string;
  barColor: string;
  shimmerVia: string;
  badgeBg: string;
  labelEn: string;
  labelAr: string;
  durationMs: number;
}

const TIER_THEMES: Record<Achievement['tier'], TierTheme> = {
  bronze: {
    frameBorder: 'border-amber-500/55',
    outerGlow: 'shadow-[0_14px_34px_-10px_rgba(217,119,6,0.48)]',
    slotBg: 'bg-gradient-to-br from-amber-500 via-amber-600 to-orange-700',
    slotBorder: 'border-amber-300/70',
    iconColor: 'text-amber-50',
    headerColor: 'text-amber-400',
    barColor: 'bg-gradient-to-r from-amber-500 to-orange-400',
    shimmerVia: 'via-amber-300/20',
    badgeBg: 'bg-amber-500/20 text-amber-200 border-amber-400/40',
    labelEn: 'Advancement Made!',
    labelAr: 'تم إكمال الإنجاز!',
    durationMs: 4200,
  },
  silver: {
    frameBorder: 'border-sky-300/60',
    outerGlow: 'shadow-[0_14px_34px_-10px_rgba(56,189,248,0.45)]',
    slotBg: 'bg-gradient-to-br from-slate-200 via-sky-200 to-slate-400',
    slotBorder: 'border-white/80',
    iconColor: 'text-slate-900',
    headerColor: 'text-sky-300',
    barColor: 'bg-gradient-to-r from-sky-300 to-cyan-200',
    shimmerVia: 'via-sky-200/25',
    badgeBg: 'bg-sky-400/20 text-sky-200 border-sky-300/40',
    labelEn: 'Goal Reached!',
    labelAr: 'هدف بطولي محقق!',
    durationMs: 4400,
  },
  gold: {
    frameBorder: 'border-yellow-400/75',
    outerGlow: 'shadow-[0_16px_38px_-10px_rgba(250,204,21,0.55)]',
    slotBg: 'bg-gradient-to-br from-yellow-300 via-amber-400 to-yellow-600',
    slotBorder: 'border-yellow-200/90',
    iconColor: 'text-slate-950',
    headerColor: 'text-yellow-300',
    barColor: 'bg-gradient-to-r from-yellow-300 via-amber-400 to-yellow-200',
    shimmerVia: 'via-yellow-200/25',
    badgeBg: 'bg-yellow-400/20 text-yellow-200 border-yellow-300/50',
    labelEn: 'Challenge Complete!',
    labelAr: 'إنجاز ذهبي رائع!',
    durationMs: 4800,
  },
  diamond: {
    frameBorder: 'border-cyan-400/75',
    outerGlow: 'shadow-[0_16px_40px_-10px_rgba(34,211,238,0.58)]',
    slotBg: 'bg-gradient-to-br from-cyan-300 via-sky-400 to-indigo-500',
    slotBorder: 'border-cyan-100/85',
    iconColor: 'text-slate-950',
    headerColor: 'text-cyan-300',
    barColor: 'bg-gradient-to-r from-cyan-300 via-sky-400 to-indigo-400',
    shimmerVia: 'via-cyan-200/30',
    badgeBg: 'bg-cyan-400/20 text-cyan-200 border-cyan-300/50',
    labelEn: 'Diamond Advancement!',
    labelAr: 'وسام ماسي خارق!',
    durationMs: 5200,
  },
  legendary: {
    frameBorder: 'border-fuchsia-400/80',
    outerGlow: 'shadow-[0_16px_42px_-10px_rgba(217,70,239,0.62)]',
    slotBg: 'bg-gradient-to-br from-fuchsia-500 via-purple-500 to-amber-400',
    slotBorder: 'border-fuchsia-200/90',
    iconColor: 'text-white',
    headerColor: 'text-fuchsia-300',
    barColor: 'bg-gradient-to-r from-fuchsia-400 via-purple-400 to-amber-300',
    shimmerVia: 'via-fuchsia-200/30',
    badgeBg: 'bg-fuchsia-500/25 text-fuchsia-100 border-fuchsia-300/55',
    labelEn: 'Legendary Mastery!',
    labelAr: 'إنجاز أسطوري!',
    durationMs: 5500,
  },
};

export const AchievementUnlockCelebration: React.FC<AchievementUnlockCelebrationProps> = ({
  achievement,
  language,
  queueCount,
  onDismiss,
  onOpenTrophyBoard,
}) => {
  const isAr = language === 'ar';

  useEffect(() => {
    if (!achievement) return;

    playAchievementSound(achievement.tier);

    if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
      try {
        if (achievement.tier === 'diamond' || achievement.tier === 'legendary') {
          navigator.vibrate([35, 45, 65, 45, 95]);
        } else if (achievement.tier === 'gold') {
          navigator.vibrate([35, 35, 70]);
        } else {
          navigator.vibrate(30);
        }
      } catch {
        // ignore vibration failure
      }
    }

    const theme = TIER_THEMES[achievement.tier] || TIER_THEMES.bronze;
    const timer = window.setTimeout(onDismiss, theme.durationMs);
    return () => window.clearTimeout(timer);
  }, [achievement, onDismiss]);

  const IconComponent = useMemo(() => {
    if (!achievement) return Trophy;
    return ICON_MAP[achievement.icon] || Trophy;
  }, [achievement]);

  const theme = achievement ? TIER_THEMES[achievement.tier] || TIER_THEMES.bronze : TIER_THEMES.bronze;
  const title = achievement ? (isAr ? achievement.titleAr : achievement.titleEn) : '';
  const desc = achievement ? (isAr ? achievement.descAr : achievement.descEn) : '';

  return (
    <div
      className={`fixed top-3.5 sm:top-5 ${
        isAr ? 'left-3.5 right-3.5 sm:right-auto sm:left-5' : 'left-3.5 right-3.5 sm:left-auto sm:right-5'
      } z-[9999] sm:w-[368px] pointer-events-none flex flex-col`}
      dir={isAr ? 'rtl' : 'ltr'}
      aria-live="polite"
      role="status"
    >
      <AnimatePresence>
        {achievement && (
          <motion.div
            key={achievement.id}
            initial={{ opacity: 0, x: isAr ? -72 : 72, y: -8, scale: 0.92 }}
            animate={{ opacity: 1, x: 0, y: 0, scale: 1 }}
            exit={{ opacity: 0, x: isAr ? -72 : 72, scale: 0.94 }}
            transition={{ type: 'spring', stiffness: 390, damping: 26 }}
            onClick={() => {
              if (onOpenTrophyBoard) {
                onOpenTrophyBoard();
              }
              onDismiss();
            }}
            className={`pointer-events-auto group relative overflow-hidden rounded-2xl bg-slate-900/95 dark:bg-zinc-900/95 text-white border-2 ${theme.frameBorder} ${theme.outerGlow} ring-1 ring-white/15 backdrop-blur-xl px-3.5 py-3 cursor-pointer select-none`}
          >
            {/* Subtle Minecraft-style diagonal sheen sweep on reveal */}
            <motion.div
              initial={{ x: isAr ? '140%' : '-140%' }}
              animate={{ x: isAr ? '-180%' : '220%' }}
              transition={{ duration: 1.05, ease: 'easeOut', delay: 0.1 }}
              className={`absolute inset-y-0 w-1/3 bg-gradient-to-r from-transparent ${theme.shimmerVia} to-transparent skew-x-12 pointer-events-none`}
            />

            <div className="relative z-10 flex items-center gap-3">
              {/* Tactile Framed Badge Icon Slot */}
              <motion.div
                initial={{ scale: 0.45, rotate: -14 }}
                animate={{ scale: 1, rotate: 0 }}
                transition={{ type: 'spring', stiffness: 460, damping: 18, delay: 0.06 }}
                className={`relative w-12 h-12 rounded-xl ${theme.slotBg} border-2 ${theme.slotBorder} flex items-center justify-center shrink-0 shadow-inner`}
              >
                <IconComponent className={`w-6 h-6 ${theme.iconColor} stroke-[2.35] drop-shadow-sm`} />
                <span className="absolute -bottom-1 -right-1 w-4 h-4 rounded-full bg-emerald-500 border-2 border-slate-900 flex items-center justify-center shadow">
                  <Sparkles className="w-2.5 h-2.5 text-white" />
                </span>
              </motion.div>

              {/* Two-line Minecraft Advancement Text + Micro Description */}
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-1.5">
                  <span className={`text-[11px] font-black tracking-wide truncate ${theme.headerColor}`}>
                    {isAr ? theme.labelAr : theme.labelEn}
                  </span>
                  {queueCount > 0 && (
                    <span className={`px-1.5 py-0.5 rounded-md text-[10px] font-black border ${theme.badgeBg} shrink-0`}>
                      +{queueCount}
                    </span>
                  )}
                </div>

                <h4 className="font-black text-sm sm:text-[15px] text-white leading-snug truncate mt-0.5">
                  {title}
                </h4>

                <p className="text-[11px] font-medium text-slate-300/90 truncate mt-0.5">
                  {desc}
                </p>
              </div>

              {/* Compact Dismiss Button */}
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onDismiss();
                }}
                className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 transition-colors cursor-pointer shrink-0 self-start"
                aria-label={isAr ? 'إغلاق' : 'Dismiss'}
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>

            {/* Bottom Auto-Dismiss Progress Timer Bar */}
            <motion.div
              key={`bar-${achievement.id}`}
              initial={{ scaleX: 1 }}
              animate={{ scaleX: 0 }}
              transition={{ duration: theme.durationMs / 1000, ease: 'linear' }}
              style={{ transformOrigin: isAr ? 'right' : 'left' }}
              className={`absolute bottom-0 inset-x-0 h-[3px] ${theme.barColor}`}
            />
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default AchievementUnlockCelebration;
