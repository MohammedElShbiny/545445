import React, { useState, useCallback, memo } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { triggerImpactHeavy, triggerNotificationSuccess, triggerImpactLight } from '../lib/haptics';
import { SuccessTick } from './AnimationTricks';

interface DopamineCheckInButtonProps {
  isCompleted: boolean;
  onToggle: (completed: boolean) => void;
  label?: string;
  size?: 'md' | 'lg';
  ariaLabel?: string;
}

export const DopamineCheckInButton: React.FC<DopamineCheckInButtonProps> = memo(({
  isCompleted,
  onToggle,
  label,
  size = 'md',
  ariaLabel = 'Confirm and log check-in'
}) => {
  const [particles, setParticles] = useState<Array<{ id: number; x: number; y: number; color: string }>>([]);

  const handleClick = useCallback(() => {
    const next = !isCompleted;

    if (next) {
      triggerImpactHeavy();
      triggerNotificationSuccess();

      const newParticles = Array.from({ length: 8 }, (_, i) => {
        const angle = (i / 8) * (2 * Math.PI);
        const distance = size === 'lg' ? 36 : 28;
        return {
          id: Date.now() + i,
          x: Math.cos(angle) * distance,
          y: Math.sin(angle) * distance,
          color: ['#10B981', '#34D399', '#FBBF24', '#6EE7B7', '#38BDF8'][i % 5]
        };
      });
      setParticles(newParticles);
      setTimeout(() => setParticles([]), 700);
    } else {
      triggerImpactLight();
    }

    onToggle(next);
  }, [isCompleted, onToggle, size]);

  const dim = size === 'lg' ? 'w-14 h-14' : 'w-12 h-12';
  const iconSize = size === 'lg' ? 32 : 26;

  return (
    <div className="inline-flex items-center gap-3 select-none">
      <div className="relative">
        <motion.button
          type="button"
          onClick={handleClick}
          whileTap={{ scale: 0.95 }}
          transition={{ type: 'spring', stiffness: 520, damping: 24 }}
          role="checkbox"
          aria-checked={isCompleted}
          aria-label={ariaLabel}
          className={`${dim} rounded-full flex items-center justify-center cursor-pointer transition-colors shadow-md relative z-10 focus-visible:ring-4 focus-visible:ring-emerald-400 focus-visible:outline-none ${
            isCompleted
              ? 'bg-emerald-500 text-white shadow-emerald-500/40'
              : 'bg-slate-100 dark:bg-slate-800 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 border-2 border-slate-200 dark:border-slate-700'
          }`}
        >
          <AnimatePresence mode="wait">
            {isCompleted ? (
              <SuccessTick key="success-tick" size={iconSize} circleFill="#10b981" strokeColor="#ffffff" />
            ) : (
              <motion.div
                key="empty"
                initial={{ scale: 0.85, opacity: 0.6 }}
                animate={{ scale: 1, opacity: 1 }}
                exit={{ scale: 0.5, opacity: 0 }}
                transition={{ duration: 0.15 }}
              >
                <div className="w-3.5 h-3.5 rounded-full border-2 border-current" />
              </motion.div>
            )}
          </AnimatePresence>
        </motion.button>

        {/* Celebratory Bloom Particles */}
        <AnimatePresence>
          {particles.map((p) => (
            <motion.span
              key={p.id}
              initial={{ x: 0, y: 0, scale: 0.8, opacity: 1 }}
              animate={{ x: p.x, y: p.y, scale: 0, opacity: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.55, ease: 'easeOut' }}
              className="absolute top-1/2 left-1/2 w-2 h-2 rounded-full pointer-events-none -translate-x-1/2 -translate-y-1/2 z-20"
              style={{ backgroundColor: p.color }}
            />
          ))}
        </AnimatePresence>
      </div>

      {label && (
        <span
          onClick={handleClick}
          className={`text-xs sm:text-sm font-black cursor-pointer transition-colors ${
            isCompleted
              ? 'text-emerald-700 dark:text-emerald-300'
              : 'text-slate-600 dark:text-slate-300 hover:text-slate-900'
          }`}
        >
          {label}
        </span>
      )}
    </div>
  );
});

DopamineCheckInButton.displayName = 'DopamineCheckInButton';
export default DopamineCheckInButton;
