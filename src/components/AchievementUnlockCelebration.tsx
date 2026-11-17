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
  Rocket,
  X,
  Volume2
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

const STAR_DATA = Array.from({ length: 48 }, (_, i) => {
  const angle = (i / 48) * Math.PI * 2 + (i % 3) * 0.14;
  const dist = 160 + (i % 5) * 95;
  return {
    id: i,
    tx: Math.round(Math.cos(angle) * dist),
    ty: Math.round(Math.sin(angle) * dist),
    delay: (i % 10) * 0.12,
    duration: 1.4 + (i % 4) * 0.35,
    size: i % 4 === 0 ? 3 : 2,
    hue: i % 3 === 0 ? '#38bdf8' : i % 3 === 1 ? '#c084fc' : '#ffffff',
  };
});

const CONFETTI_DATA = Array.from({ length: 28 }, (_, i) => {
  const angle = (i / 28) * Math.PI * 2;
  const dist = 95 + (i % 4) * 45;
  return {
    id: i,
    tx: Math.round(Math.cos(angle) * dist),
    ty: Math.round(Math.sin(angle) * dist),
    delay: (i % 6) * 0.05,
    color: i % 3 === 0 ? '#fbbf24' : i % 3 === 1 ? '#34d399' : '#fde047',
  };
});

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

    // Subtle haptic feedback on native / supported mobile browsers
    if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
      try {
        if (achievement.tier === 'diamond' || achievement.tier === 'legendary') {
          navigator.vibrate([40, 50, 70, 50, 120]);
        } else if (achievement.tier === 'gold') {
          navigator.vibrate([40, 40, 80]);
        } else {
          navigator.vibrate(35);
        }
      } catch {
        // ignore vibration error
      }
    }

    const timeoutMs =
      achievement.tier === 'bronze'
        ? 4200
        : achievement.tier === 'silver'
        ? 5000
        : achievement.tier === 'gold'
        ? 6200
        : 9000;

    const timer = setTimeout(onDismiss, timeoutMs);
    return () => clearTimeout(timer);
  }, [achievement, onDismiss]);

  const IconComponent = useMemo(() => {
    if (!achievement) return Trophy;
    return ICON_MAP[achievement.icon] || Trophy;
  }, [achievement]);

  if (!achievement) return null;

  const title = isAr ? achievement.titleAr : achievement.titleEn;
  const subtitle = isAr ? achievement.titleEn : achievement.titleAr;
  const desc = isAr ? achievement.descAr : achievement.descEn;

  // 1. BRONZE TIER: Tasteful, lightweight warm floating banner ("make it a little")
  if (achievement.tier === 'bronze') {
    return (
      <AnimatePresence>
        <div
          className="fixed top-4 left-1/2 -translate-x-1/2 z-[400] w-[92vw] max-w-md pointer-events-auto"
          role="status"
          aria-live="polite"
          dir={isAr ? 'rtl' : 'ltr'}
        >
          <motion.div
            key={achievement.id}
            initial={{ opacity: 0, y: -28, scale: 0.92 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -20, scale: 0.94 }}
            transition={{ type: 'spring', stiffness: 360, damping: 24 }}
            className="relative overflow-hidden rounded-2xl bg-slate-900/95 text-white border border-amber-600/50 shadow-2xl shadow-amber-900/30 p-3.5 sm:p-4 flex items-center gap-3.5 backdrop-blur-md"
          >
            {/* Subtle bronze shimmer sweep */}
            <motion.div
              initial={{ x: '-100%' }}
              animate={{ x: '220%' }}
              transition={{ duration: 1.1, ease: 'easeOut' }}
              className="absolute inset-y-0 w-1/3 bg-gradient-to-r from-transparent via-amber-400/15 to-transparent pointer-events-none"
            />

            <motion.div
              initial={{ scale: 0.5, rotate: -15 }}
              animate={{ scale: 1, rotate: 0 }}
              transition={{ type: 'spring', stiffness: 400, damping: 16 }}
              className="w-12 h-12 rounded-xl bg-gradient-to-br from-amber-600 to-amber-800 border border-amber-400/50 flex items-center justify-center shrink-0 shadow-lg"
            >
              <IconComponent className="w-6 h-6 text-amber-100 stroke-[2.2]" />
            </motion.div>

            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2">
                <span className="text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded-full bg-amber-700/80 text-amber-100 border border-amber-500/40">
                  {isAr ? 'وسام برونزي جديد' : 'Bronze Unlocked'}
                </span>
                {queueCount > 0 && (
                  <span className="text-[10px] font-mono text-amber-300">+{queueCount}</span>
                )}
              </div>
              <h4 className="font-black text-sm sm:text-base text-white truncate mt-0.5">{title}</h4>
              <p className="text-[11px] text-amber-100/80 truncate">{desc}</p>
            </div>

            <button
              type="button"
              onClick={onDismiss}
              className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 transition-colors cursor-pointer shrink-0"
              aria-label="Close"
            >
              <X className="w-4 h-4" />
            </button>
          </motion.div>
        </div>
      </AnimatePresence>
    );
  }

  // 2. SILVER TIER: Sleek frosted metallic pop-up
  if (achievement.tier === 'silver') {
    return (
      <AnimatePresence>
        <div
          className="fixed top-6 left-1/2 -translate-x-1/2 z-[400] w-[92vw] max-w-md pointer-events-auto"
          role="status"
          aria-live="polite"
          dir={isAr ? 'rtl' : 'ltr'}
        >
          <motion.div
            key={achievement.id}
            initial={{ opacity: 0, y: -36, scale: 0.88 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -24, scale: 0.9 }}
            transition={{ type: 'spring', stiffness: 320, damping: 20 }}
            className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 text-white border-2 border-slate-300/50 shadow-2xl shadow-slate-400/25 p-5 backdrop-blur-xl"
          >
            <motion.div
              initial={{ x: '-120%' }}
              animate={{ x: '240%' }}
              transition={{ duration: 1.3, repeat: 1, repeatDelay: 1.2 }}
              className="absolute inset-y-0 w-1/3 bg-gradient-to-r from-transparent via-white/20 to-transparent pointer-events-none skew-x-12"
            />

            <div className="flex items-start gap-4 relative z-10">
              <div className="relative shrink-0">
                <motion.div
                  animate={{ scale: [1, 1.15, 1], opacity: [0.4, 0.8, 0.4] }}
                  transition={{ duration: 2, repeat: Infinity }}
                  className="absolute -inset-2 rounded-2xl bg-sky-300/25 blur-md"
                />
                <motion.div
                  initial={{ scale: 0.4, rotate: -25 }}
                  animate={{ scale: 1, rotate: 0 }}
                  transition={{ type: 'spring', stiffness: 350, damping: 14 }}
                  className="relative w-14 h-14 rounded-2xl bg-gradient-to-tr from-slate-400 via-slate-100 to-slate-300 text-slate-950 flex items-center justify-center shadow-lg border border-white/80"
                >
                  <IconComponent className="w-7 h-7 stroke-[2.3]" />
                </motion.div>
              </div>

              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[10px] font-black uppercase tracking-widest px-2.5 py-0.5 rounded-full bg-gradient-to-r from-slate-200 to-sky-200 text-slate-950">
                    ✨ {isAr ? 'إنجاز فضي متألق!' : 'Silver Achievement!'}
                  </span>
                  <button
                    type="button"
                    onClick={onDismiss}
                    className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 cursor-pointer"
                    aria-label="Close"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                <h3 className="font-black text-lg text-white mt-1.5 leading-tight">{title}</h3>
                <p className="text-xs text-slate-300 mt-1 leading-relaxed">{desc}</p>

                {onOpenTrophyBoard && (
                  <button
                    type="button"
                    onClick={() => {
                      onOpenTrophyBoard();
                      onDismiss();
                    }}
                    className="mt-3 text-[11px] font-black text-sky-300 hover:text-sky-200 underline cursor-pointer"
                  >
                    {isAr ? 'عرض لوحة الأوسمة →' : 'View Trophy Board →'}
                  </button>
                )}
              </div>
            </div>
          </motion.div>
        </div>
      </AnimatePresence>
    );
  }

  // 3. GOLD TIER: Radiant golden spotlight card + sunburst & confetti
  if (achievement.tier === 'gold') {
    return (
      <AnimatePresence>
        <div
          className="fixed inset-0 z-[400] flex items-center justify-center p-4 bg-slate-950/65 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          dir={isAr ? 'rtl' : 'ltr'}
        >
          <motion.div
            key={achievement.id}
            initial={{ opacity: 0, scale: 0.72, y: 24 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.85, y: -16 }}
            transition={{ type: 'spring', stiffness: 280, damping: 18 }}
            className="relative w-full max-w-md overflow-hidden rounded-[32px] bg-gradient-to-b from-slate-900 via-amber-950/50 to-slate-950 border-2 border-yellow-400/70 shadow-2xl shadow-yellow-500/30 p-7 text-center text-white"
          >
            {/* Radial confetti particles */}
            <div className="absolute inset-0 flex items-center justify-center pointer-events-none overflow-hidden">
              {CONFETTI_DATA.map((c) => (
                <motion.span
                  key={c.id}
                  initial={{ x: 0, y: 0, scale: 0, opacity: 1 }}
                  animate={{ x: c.tx, y: c.ty, scale: [0, 1.2, 0.8], opacity: [1, 1, 0] }}
                  transition={{ duration: 1.5, delay: c.delay, ease: 'easeOut' }}
                  style={{ backgroundColor: c.color }}
                  className="absolute w-2.5 h-2.5 rounded-full"
                />
              ))}
            </div>

            <button
              type="button"
              onClick={onDismiss}
              className="absolute top-4 right-4 p-2 rounded-xl bg-white/10 hover:bg-white/20 text-amber-200 cursor-pointer z-20"
              aria-label="Close"
            >
              <X className="w-4 h-4" />
            </button>

            <div className="relative z-10 flex flex-col items-center">
              <div className="relative mb-5">
                <motion.div
                  animate={{ rotate: 360 }}
                  transition={{ duration: 14, repeat: Infinity, ease: 'linear' }}
                  className="absolute -inset-6 rounded-full border-2 border-dashed border-yellow-400/40"
                />
                <motion.div
                  initial={{ scale: 0, rotate: -45 }}
                  animate={{ scale: 1, rotate: 0 }}
                  transition={{ type: 'spring', stiffness: 300, damping: 14, delay: 0.1 }}
                  className="relative w-24 h-24 rounded-3xl bg-gradient-to-tr from-amber-500 via-yellow-400 to-amber-300 text-slate-950 flex items-center justify-center shadow-2xl shadow-yellow-400/50 ring-4 ring-yellow-300/40"
                >
                  <IconComponent className="w-12 h-12 stroke-[2.3]" />
                </motion.div>
              </div>

              <span className="px-3.5 py-1 rounded-full text-xs font-black uppercase tracking-widest bg-gradient-to-r from-amber-400 to-yellow-300 text-slate-950 shadow-md">
                🏆 {isAr ? 'وسام ذهبي أسطوري!' : 'Gold Hero Achievement!'}
              </span>

              <h3 className="text-2xl sm:text-3xl font-black text-white mt-3 tracking-tight">{title}</h3>
              <p className="text-xs font-bold text-amber-300/80 mt-0.5">{subtitle}</p>
              <p className="text-sm text-slate-200 mt-3 leading-relaxed max-w-xs">{desc}</p>

              <div className="mt-6 flex items-center gap-2.5 w-full">
                <button
                  type="button"
                  onClick={() => playAchievementSound('gold')}
                  className="p-3 rounded-2xl bg-amber-500/20 hover:bg-amber-500/30 border border-amber-400/40 text-amber-300 cursor-pointer"
                  title={isAr ? 'إعادة الصوت' : 'Replay sound'}
                >
                  <Volume2 className="w-5 h-5" />
                </button>
                <button
                  type="button"
                  onClick={onDismiss}
                  className="flex-1 py-3 px-5 rounded-2xl bg-gradient-to-r from-amber-400 to-yellow-400 hover:from-amber-300 hover:to-yellow-300 text-slate-950 font-black text-sm shadow-lg cursor-pointer"
                >
                  {isAr ? 'عاش البطل! ✨' : 'Awesome! ✨'}
                </button>
              </div>
            </div>
          </motion.div>
        </div>
      </AnimatePresence>
    );
  }

  // 4. DIAMOND & LEGENDARY TIER: Full-Screen Cosmic Space-Travel Experience!
  const isLegendary = achievement.tier === 'legendary';
  return (
    <AnimatePresence>
      <motion.div
        key={`space-${achievement.id}`}
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.4 }}
        className="fixed inset-0 z-[500] flex items-center justify-center p-4 overflow-hidden bg-[#02030d]"
        role="dialog"
        aria-modal="true"
        dir={isAr ? 'rtl' : 'ltr'}
      >
        {/* Deep Space Nebula Aurora Backdrop */}
        <motion.div
          animate={{ scale: [1, 1.15, 1], rotate: [0, 8, 0] }}
          transition={{ duration: 10, repeat: Infinity, ease: 'easeInOut' }}
          className={`absolute inset-0 pointer-events-none ${
            isLegendary
              ? 'bg-[radial-gradient(circle_at_center,rgba(192,38,211,0.34)_0%,rgba(79,70,229,0.25)_35%,rgba(2,4,16,0.98)_75%)]'
              : 'bg-[radial-gradient(circle_at_center,rgba(6,182,212,0.34)_0%,rgba(59,130,246,0.22)_35%,rgba(2,4,16,0.98)_75%)]'
          }`}
        />

        {/* Hyperspace Radial Starfield Streaks (GPU transform + opacity only) */}
        <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
          {STAR_DATA.map((star) => (
            <motion.span
              key={star.id}
              initial={{ x: 0, y: 0, scale: 0.2, opacity: 0 }}
              animate={{
                x: [0, star.tx * 1.45],
                y: [0, star.ty * 1.45],
                scale: [0.3, 1.9, 0.6],
                opacity: [0, 1, 0],
              }}
              transition={{
                duration: star.duration,
                delay: star.delay,
                repeat: Infinity,
                ease: 'easeIn',
              }}
              style={{
                width: `${star.size}px`,
                height: `${star.size}px`,
                backgroundColor: star.hue,
                boxShadow: `0 0 10px ${star.hue}`,
              }}
              className="absolute rounded-full"
            />
          ))}
        </div>

        {/* Shooting Comets */}
        <motion.div
          initial={{ x: '-30vw', y: '-35vh', opacity: 0 }}
          animate={{ x: '45vw', y: '35vh', opacity: [0, 1, 0] }}
          transition={{ duration: 1.8, repeat: Infinity, repeatDelay: 2.2, ease: 'easeOut' }}
          className="absolute w-32 h-0.5 bg-gradient-to-r from-transparent via-cyan-300 to-white rotate-45 pointer-events-none blur-[0.5px]"
        />

        {/* Central Cosmic Showcase Card */}
        <motion.div
          initial={{ opacity: 0, scale: 0.45, y: 40 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.8 }}
          transition={{ type: 'spring', stiffness: 210, damping: 18, delay: 0.12 }}
          className={`relative z-10 w-full max-w-lg rounded-[36px] p-7 sm:p-9 text-center text-white backdrop-blur-2xl border-2 shadow-2xl ${
            isLegendary
              ? 'bg-slate-950/75 border-fuchsia-400/60 shadow-fuchsia-500/30'
              : 'bg-slate-950/75 border-cyan-400/60 shadow-cyan-500/30'
          }`}
        >
          <button
            type="button"
            onClick={onDismiss}
            className="absolute top-5 right-5 p-2 rounded-xl bg-white/10 hover:bg-white/20 text-cyan-200 cursor-pointer"
            aria-label="Close"
          >
            <X className="w-5 h-5" />
          </button>

          {/* Cosmic Orbital Rings & Emblem */}
          <div className="relative mx-auto w-36 h-36 flex items-center justify-center mb-5">
            {/* Outer Planetary Orbit Ring */}
            <motion.div
              animate={{ rotate: 360 }}
              transition={{ duration: 9, repeat: Infinity, ease: 'linear' }}
              className={`absolute inset-0 rounded-full border-2 ${
                isLegendary ? 'border-fuchsia-400/50' : 'border-cyan-400/50'
              }`}
              style={{ transform: 'rotateX(65deg)' }}
            >
              <span className="absolute -top-1.5 left-1/2 w-3 h-3 rounded-full bg-white shadow-[0_0_12px_#38bdf8]" />
            </motion.div>

            {/* Counter-Rotating Inner Cosmic Ring */}
            <motion.div
              animate={{ rotate: -360 }}
              transition={{ duration: 6.5, repeat: Infinity, ease: 'linear' }}
              className={`absolute inset-3 rounded-full border border-dashed ${
                isLegendary ? 'border-amber-300/60' : 'border-sky-300/60'
              }`}
            />

            {/* Halo Glow */}
            <motion.div
              animate={{ scale: [1, 1.22, 1], opacity: [0.45, 0.85, 0.45] }}
              transition={{ duration: 2.2, repeat: Infinity }}
              className={`absolute inset-4 rounded-full blur-2xl ${
                isLegendary ? 'bg-fuchsia-500/50' : 'bg-cyan-400/50'
              }`}
            />

            {/* Main Faceted Emblem */}
            <motion.div
              initial={{ scale: 0, rotate: -90 }}
              animate={{ scale: 1, rotate: 0 }}
              transition={{ type: 'spring', stiffness: 260, damping: 14, delay: 0.22 }}
              className={`relative w-24 h-24 rounded-3xl flex items-center justify-center shadow-2xl ring-4 ring-white/40 ${
                isLegendary
                  ? 'bg-gradient-to-tr from-fuchsia-600 via-purple-500 to-amber-400 text-white'
                  : 'bg-gradient-to-tr from-cyan-400 via-sky-300 to-indigo-500 text-slate-950'
              }`}
            >
              <IconComponent className="w-12 h-12 stroke-[2.2]" />
            </motion.div>
          </div>

          {/* Space Mission Badge Pill */}
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full text-xs font-black tracking-widest uppercase bg-white/10 border border-cyan-300/40 text-cyan-200 shadow-lg">
            <Rocket className="w-4 h-4 text-cyan-300 animate-bounce" />
            <span>
              {isLegendary
                ? isAr
                  ? '🌌 إنجاز أسطوري عابر للمجرات!'
                  : '🌌 LEGENDARY COSMIC UNLOCK!'
                : isAr
                ? '🚀 رحلة إلى الفضاء — وسام ماسي!'
                : '🚀 SPACE ODYSSEY — DIAMOND UNLOCKED!'}
            </span>
          </div>

          <h2 className="text-3xl sm:text-4xl font-black mt-4 bg-gradient-to-r from-white via-cyan-200 to-sky-300 bg-clip-text text-transparent leading-tight">
            {title}
          </h2>
          <p className="text-xs font-bold text-cyan-300/80 mt-1">{subtitle}</p>

          <p className="text-sm sm:text-base text-slate-200 mt-4 leading-relaxed max-w-md mx-auto">
            {desc}
          </p>

          <div className="mt-7 flex flex-col sm:flex-row items-center gap-3">
            <button
              type="button"
              onClick={() => playAchievementSound(achievement.tier)}
              className="w-full sm:w-auto px-4 py-3.5 rounded-2xl bg-white/10 hover:bg-white/20 border border-white/20 text-cyan-200 font-bold text-xs flex items-center justify-center gap-2 cursor-pointer"
            >
              <Volume2 className="w-4 h-4" />
              <span>{isAr ? 'إعادة صوت الفضاء' : 'Replay Space Sound'}</span>
            </button>

            {onOpenTrophyBoard && (
              <button
                type="button"
                onClick={() => {
                  onOpenTrophyBoard();
                  onDismiss();
                }}
                className="w-full sm:flex-1 py-3.5 px-5 rounded-2xl bg-white/10 hover:bg-white/20 border border-cyan-300/40 text-white font-black text-sm cursor-pointer"
              >
                {isAr ? 'لوحة الأوسمة 🌠' : 'Trophy Board 🌠'}
              </button>
            )}

            <button
              type="button"
              onClick={onDismiss}
              className={`w-full sm:flex-1 py-3.5 px-6 rounded-2xl font-black text-sm shadow-xl cursor-pointer ${
                isLegendary
                  ? 'bg-gradient-to-r from-fuchsia-500 via-purple-500 to-amber-400 text-white'
                  : 'bg-gradient-to-r from-cyan-400 to-sky-400 hover:from-cyan-300 hover:to-sky-300 text-slate-950'
              }`}
            >
              {isAr ? 'متابعة الرحلة الفضائية 🚀' : 'Continue Mission 🚀'}
            </button>
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
};

export default AchievementUnlockCelebration;
