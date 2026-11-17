import React, { memo } from 'react';
import { motion } from 'motion/react';
import { triggerImpactLight } from '../lib/haptics';

interface BiophilicHapticCardProps {
  onClick: () => void;
  className?: string;
  selected?: boolean;
  children: React.ReactNode;
  ariaLabel?: string;
  role?: string;
}

export const BiophilicHapticCard: React.FC<BiophilicHapticCardProps> = memo(({
  onClick,
  className = '',
  selected = false,
  children,
  ariaLabel,
  role = 'button'
}) => {
  return (
    <motion.div
      role={role}
      tabIndex={0}
      aria-label={ariaLabel}
      aria-pressed={selected}
      whileTap={{ scale: 0.95 }}
      whileHover={{ scale: 1.02 }}
      transition={{ type: 'spring', stiffness: 500, damping: 24, mass: 0.8 }}
      onPointerDown={() => triggerImpactLight()}
      onClick={onClick}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onClick();
        }
      }}
      className={`cursor-pointer select-none outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:ring-offset-2 transition-shadow ${className}`}
      style={{ willChange: 'transform' }}
    >
      {children}
    </motion.div>
  );
});

BiophilicHapticCard.displayName = 'BiophilicHapticCard';
export default BiophilicHapticCard;
