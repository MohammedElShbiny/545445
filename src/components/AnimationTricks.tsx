import React, { useState, useRef, useCallback, memo } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { RefreshCw } from 'lucide-react';
import { triggerImpactLight, triggerNotificationSuccess } from '../lib/haptics';

/* ============================================================================
 * TRICK 01: Button Press — Sinks to 95%, then springs back
 * ==========================================================================*/
interface SpringPressButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  children: React.ReactNode;
  className?: string;
}

export const SpringPressButton: React.FC<SpringPressButtonProps> = memo(({
  children,
  className = '',
  onClick,
  disabled,
  type = 'button',
  ...rest
}) => {
  return (
    <motion.button
      type={type}
      disabled={disabled}
      whileTap={disabled ? undefined : { scale: 0.95 }}
      transition={{ type: 'spring', stiffness: 520, damping: 24, mass: 0.8 }}
      onPointerDown={() => {
        if (!disabled) triggerImpactLight();
      }}
      onClick={onClick}
      className={className}
      {...(rest as any)}
    >
      {children}
    </motion.button>
  );
});
SpringPressButton.displayName = 'SpringPressButton';

/* ============================================================================
 * TRICK 02: Pull to Refresh — Finger moves 100%, the list moves only 35%
 * ==========================================================================*/
interface PullToRefreshContainerProps {
  onRefresh: () => Promise<void> | void;
  children: React.ReactNode;
  language?: 'ar' | 'en';
  className?: string;
}

export const PullToRefreshContainer: React.FC<PullToRefreshContainerProps> = memo(({
  onRefresh,
  children,
  language = 'ar',
  className = ''
}) => {
  const [pullY, setPullY] = useState(0);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const startYRef = useRef<number | null>(null);
  const isDraggingRef = useRef(false);

  const THRESHOLD = 60; // Trigger threshold in list displacement px (corresponds to ~171px finger drag at 35%)
  const MAX_LIST_PULL = 84; // Max 35% displaced px

  const handleTouchStart = useCallback((e: React.TouchEvent) => {
    if (isRefreshing) return;
    if (window.scrollY <= 2) {
      startYRef.current = e.touches[0].clientY;
      isDraggingRef.current = true;
    }
  }, [isRefreshing]);

  const handleTouchMove = useCallback((e: React.TouchEvent) => {
    if (!isDraggingRef.current || startYRef.current === null || isRefreshing) return;
    const fingerDelta = e.touches[0].clientY - startYRef.current;
    if (fingerDelta > 0 && window.scrollY <= 2) {
      // Finger moves 100%, list moves strictly 35%
      const listOffset = Math.min(MAX_LIST_PULL, fingerDelta * 0.35);
      setPullY(listOffset);
    } else if (fingerDelta < 0) {
      setPullY(0);
    }
  }, [isRefreshing]);

  const finishPull = useCallback(async () => {
    if (!isDraggingRef.current) return;
    isDraggingRef.current = false;
    startYRef.current = null;

    if (pullY >= THRESHOLD && !isRefreshing) {
      setIsRefreshing(true);
      setPullY(48);
      triggerImpactLight();
      try {
        await onRefresh();
        triggerNotificationSuccess();
      } finally {
        setTimeout(() => {
          setIsRefreshing(false);
          setPullY(0);
        }, 420);
      }
    } else {
      setPullY(0);
    }
  }, [pullY, isRefreshing, onRefresh]);

  const progress = Math.min(1, pullY / THRESHOLD);

  return (
    <div
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      onTouchEnd={finishPull}
      onTouchCancel={finishPull}
      className={`relative ${className}`}
    >
      {/* Pull indicator revealed behind the displaced list */}
      <div
        aria-live="polite"
        className="pointer-events-none flex items-center justify-center overflow-hidden transition-opacity duration-200"
        style={{
          height: pullY > 4 || isRefreshing ? `${Math.max(pullY, isRefreshing ? 48 : 0)}px` : '0px',
          opacity: pullY > 6 || isRefreshing ? 1 : 0,
        }}
      >
        <div className="flex items-center gap-2 px-4 py-1.5 rounded-full bg-white/90 dark:bg-slate-800/90 border border-emerald-500/20 shadow-sm text-xs font-bold text-emerald-700 dark:text-emerald-300">
          <RefreshCw
            className={`w-4 h-4 text-emerald-600 dark:text-emerald-400 ${isRefreshing ? 'animate-spin' : ''}`}
            style={
              isRefreshing
                ? undefined
                : { transform: `rotate(${Math.round(progress * 300)}deg)` }
            }
          />
          <span>
            {isRefreshing
              ? (language === 'ar' ? 'جاري التحديث...' : 'Refreshing...')
              : progress >= 1
              ? (language === 'ar' ? 'أفلت للتحديث' : 'Release to refresh')
              : (language === 'ar' ? 'اسحب للتحديث' : 'Pull to refresh')}
          </span>
        </div>
      </div>

      {/* Displaced list container — moves at 35% of finger movement */}
      <div
        style={{
          transform: pullY > 0 ? `translate3d(0, ${Math.round(pullY * 0.25)}px, 0)` : 'none',
          transition: isDraggingRef.current ? 'none' : 'transform 350ms cubic-bezier(0.16, 1, 0.3, 1)',
        }}
      >
        {children}
      </div>
    </div>
  );
});
PullToRefreshContainer.displayName = 'PullToRefreshContainer';

/* ============================================================================
 * TRICK 03: Rolling Number — Digits roll into place, 100 ms apart
 * ==========================================================================*/
interface RollingNumberProps {
  value: number | string;
  decimals?: number;
  className?: string;
}

export const RollingNumber: React.FC<RollingNumberProps> = memo(({
  value,
  decimals,
  className = ''
}) => {
  const formatted =
    typeof value === 'number' && typeof decimals === 'number'
      ? value.toFixed(decimals)
      : String(value);

  const chars = formatted.split('');

  return (
    <span className={`inline-flex items-baseline tabular-nums overflow-hidden ${className}`} dir="ltr">
      {chars.map((char, idx) => (
        <span
          key={`${idx}-${chars.length}`}
          className="inline-block overflow-hidden relative leading-none"
        >
          <AnimatePresence mode="popLayout" initial={false}>
            <motion.span
              key={`${idx}-${char}`}
              initial={{ y: '75%', opacity: 0 }}
              animate={{ y: '0%', opacity: 1 }}
              exit={{ y: '-75%', opacity: 0 }}
              transition={{
                duration: 0.28,
                delay: idx * 0.1, // 100 ms apart per digit
                ease: [0.16, 1, 0.3, 1]
              }}
              className="inline-block"
            >
              {char}
            </motion.span>
          </AnimatePresence>
        </span>
      ))}
    </span>
  );
});
RollingNumber.displayName = 'RollingNumber';

/* ============================================================================
 * TRICK 05: Card Expand — Ease-out: fast first, then slow, 350 ms
 * ==========================================================================*/
interface ExpandableCardProps {
  isOpen: boolean;
  children: React.ReactNode;
  className?: string;
}

export const ExpandableCard: React.FC<ExpandableCardProps> = memo(({
  isOpen,
  children,
  className = ''
}) => {
  return (
    <AnimatePresence initial={false}>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0, height: 0, scale: 0.98 }}
          animate={{ opacity: 1, height: 'auto', scale: 1 }}
          exit={{ opacity: 0, height: 0, scale: 0.98 }}
          transition={{
            duration: 0.35, // 350 ms
            ease: [0.16, 1, 0.3, 1] // Fast first, then smooth ease-out slow settle
          }}
          className={`overflow-hidden ${className}`}
        >
          {children}
        </motion.div>
      )}
    </AnimatePresence>
  );
});
ExpandableCard.displayName = 'ExpandableCard';

/* ============================================================================
 * TRICK 06: Success Tick — Circle first, then the tick, 470 ms
 * ==========================================================================*/
interface SuccessTickProps {
  size?: number;
  className?: string;
  strokeColor?: string;
  circleFill?: string;
}

export const SuccessTick: React.FC<SuccessTickProps> = memo(({
  size = 28,
  className = '',
  strokeColor = '#ffffff',
  circleFill = '#10b981'
}) => {
  return (
    <motion.svg
      width={size}
      height={size}
      viewBox="0 0 36 36"
      fill="none"
      className={`shrink-0 ${className}`}
      aria-hidden="true"
    >
      {/* Phase 1: Outer Circle draws/pops first (0 ms -> 220 ms) */}
      <motion.circle
        cx="18"
        cy="18"
        r="16"
        fill={circleFill}
        stroke={circleFill}
        strokeWidth="2"
        initial={{ scale: 0.4, opacity: 0, pathLength: 0 }}
        animate={{ scale: 1, opacity: 1, pathLength: 1 }}
        transition={{
          duration: 0.22,
          ease: [0.16, 1, 0.3, 1]
        }}
        style={{ transformOrigin: '18px 18px' }}
      />
      {/* Phase 2: Checkmark stroke draws sequentially (210 ms -> 470 ms) */}
      <motion.path
        d="M11 18.5L15.8 23.2L25.5 13.5"
        stroke={strokeColor}
        strokeWidth="3.2"
        strokeLinecap="round"
        strokeLinejoin="round"
        fill="none"
        initial={{ pathLength: 0, opacity: 0 }}
        animate={{ pathLength: 1, opacity: 1 }}
        transition={{
          delay: 0.21,
          duration: 0.26, // 210ms + 260ms = 470ms total
          ease: [0.16, 1, 0.3, 1]
        }}
      />
    </motion.svg>
  );
});
SuccessTick.displayName = 'SuccessTick';
