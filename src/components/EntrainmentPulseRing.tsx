import React, { useState, useEffect } from 'react';
import { motion } from 'motion/react';
import { Heart, Activity, Wind } from 'lucide-react';

interface EntrainmentPulseRingProps {
  language?: 'ar' | 'en';
  size?: number;
  showBreathGuide?: boolean;
  onBreathComplete?: () => void;
  children?: React.ReactNode;
}

export const EntrainmentPulseRing: React.FC<EntrainmentPulseRingProps> = ({
  language = 'ar',
  size = 140,
  showBreathGuide = true,
  children
}) => {
  // 5.5s cycle: 2.75s inhale, 2.75s exhale
  const [phase, setPhase] = useState<'inhale' | 'exhale'>('inhale');

  useEffect(() => {
    const interval = setInterval(() => {
      setPhase((prev) => (prev === 'inhale' ? 'exhale' : 'inhale'));
    }, 2750);
    return () => clearInterval(interval);
  }, []);

  return (
    <div className="flex flex-col items-center justify-center p-3 text-center">
      <div 
        className="relative flex items-center justify-center"
        style={{ width: size, height: size }}
      >
        {/* Outer Aura Halo - GPU scale and opacity only */}
        <motion.div
          animate={{
            scale: [1.0, 1.38, 1.0],
            opacity: [0.42, 0.12, 0.42]
          }}
          transition={{
            duration: 5.5,
            repeat: Infinity,
            ease: 'easeInOut'
          }}
          className="absolute w-24 h-24 rounded-full bg-emerald-400/35 dark:bg-emerald-500/30 blur-md pointer-events-none"
        />

        {/* Secondary Harmonic Wave */}
        <motion.div
          animate={{
            scale: [1.0, 1.22, 1.0],
            opacity: [0.35, 0.18, 0.35]
          }}
          transition={{
            duration: 5.5,
            repeat: Infinity,
            ease: 'easeInOut',
            delay: 0.3
          }}
          className="absolute w-20 h-20 rounded-full bg-teal-400/30 dark:bg-teal-500/25 pointer-events-none"
        />

        {/* Core Calm Center */}
        <div className="relative z-10 w-16 h-16 rounded-full bg-gradient-to-tr from-emerald-600 to-teal-500 text-white flex items-center justify-center shadow-lg shadow-emerald-600/30 border-2 border-white/40 dark:border-slate-800">
          {children || <Heart className="w-7 h-7 fill-white/90 animate-pulse" />}
        </div>
      </div>

      {showBreathGuide && (
        <div className="mt-2 space-y-0.5">
          <motion.div
            key={phase}
            initial={{ opacity: 0, y: 3 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            className="flex items-center justify-center gap-1.5 text-xs font-black"
          >
            <Wind size={13} className="text-emerald-500 animate-pulse" />
            <span className={phase === 'inhale' ? 'text-emerald-600 dark:text-emerald-400' : 'text-teal-600 dark:text-teal-400'}>
              {phase === 'inhale' 
                ? (language === 'ar' ? 'شهيق عميق (Inhale 🌿)' : 'Deep Inhale 🌿') 
                : (language === 'ar' ? 'زفير هادئ (Exhale 🌊)' : 'Gentle Exhale 🌊')}
            </span>
          </motion.div>
          <p className="text-[10px] text-slate-400 dark:text-slate-500 font-bold">
            {language === 'ar' ? 'تنفس هادئ منتظم 5.5 ثوانٍ لتهدئة السكر والتوتر' : '5.5s Vagus respiration reduces stress'}
          </p>
        </div>
      )}
    </div>
  );
};

export default EntrainmentPulseRing;
