import React, { useState, useEffect, useRef, memo } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Utensils, 
  Scale, 
  Plus, 
  Minus, 
  Check, 
  X, 
  Sparkles, 
  Calculator,
  Flame
} from 'lucide-react';
import { triggerImpactLight, triggerImpactMedium, triggerNotificationSuccess } from '../lib/haptics';

export interface FoodPortionTarget {
  name: string;
  carbsPer100g: number;
  unit?: string;
  defaultWeight?: number;
}

interface FoodPortionModalProps {
  isOpen: boolean;
  food: FoodPortionTarget | null;
  language: 'ar' | 'en';
  isRtl: boolean;
  icRatio: number;
  onClose: () => void;
  onConfirm: (weight: number) => void;
}

export const FoodPortionModal: React.FC<FoodPortionModalProps> = memo(({
  isOpen,
  food,
  language,
  isRtl,
  icRatio,
  onClose,
  onConfirm
}) => {
  const [weight, setWeight] = useState<number>(100);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isOpen && food) {
      setWeight(food.defaultWeight && food.defaultWeight > 0 ? food.defaultWeight : 100);
      // Focus input after opening
      setTimeout(() => {
        inputRef.current?.focus();
        inputRef.current?.select();
      }, 50);
    }
  }, [isOpen, food]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (!isOpen) return;
      if (e.key === 'Escape') {
        onClose();
      } else if (e.key === 'Enter') {
        handleConfirm();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, weight, food]);

  if (!isOpen || !food) return null;

  const carbsPer100g = food.carbsPer100g || 0;
  const safeWeight = Math.max(1, isNaN(weight) ? 100 : weight);
  const totalCarbs = parseFloat(((safeWeight * carbsPer100g) / 100).toFixed(1));
  const safeIcRatio = icRatio > 0 ? icRatio : 15;
  const estimatedInsulin = parseFloat((totalCarbs / safeIcRatio).toFixed(1));

  const adjustWeight = (delta: number) => {
    setWeight((prev) => {
      const next = Math.max(5, (prev || 0) + delta);
      triggerImpactLight();
      return next;
    });
  };

  const handleConfirm = () => {
    triggerImpactMedium();
    triggerNotificationSuccess();
    onConfirm(safeWeight);
  };

  const presetPortions = [
    { label: language === 'ar' ? '50 جم (نصف حصة)' : '50g (Half)', value: 50 },
    { label: language === 'ar' ? '100 جم (حصة معيارية)' : '100g (Standard)', value: 100 },
    { label: language === 'ar' ? '150 جم (حصة متوسطة)' : '150g (Medium)', value: 150 },
    { label: language === 'ar' ? '200 جم (حصة كبيرة)' : '200g (Large)', value: 200 },
  ];

  return (
    <AnimatePresence>
      <div 
        className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-md"
        role="dialog"
        aria-modal="true"
        aria-labelledby="portion-modal-title"
      >
        <motion.div
          initial={{ opacity: 0, scale: 0.94, y: 15 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.94, y: 15 }}
          transition={{ type: 'spring', damping: 25, stiffness: 350 }}
          className="relative w-full max-w-md bg-white dark:bg-slate-900 rounded-3xl p-6 sm:p-7 shadow-2xl border border-emerald-500/20 overflow-hidden"
          dir={isRtl ? 'rtl' : 'ltr'}
        >
          {/* Background Ambient Glow */}
          <div className="absolute -top-16 -right-16 w-36 h-36 bg-emerald-500/10 rounded-full blur-3xl pointer-events-none" />
          <div className="absolute -bottom-16 -left-16 w-36 h-36 bg-teal-500/10 rounded-full blur-3xl pointer-events-none" />

          {/* Close Button */}
          <button
            type="button"
            onClick={onClose}
            className="absolute top-4 left-4 sm:top-5 sm:left-5 rtl:left-auto rtl:right-auto rtl:top-4 rtl:left-4 p-2 rounded-2xl text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
            aria-label={language === 'ar' ? 'إغلاق النافذة' : 'Close modal'}
          >
            <X size={20} />
          </button>

          {/* Header */}
          <div className="flex items-center gap-3.5 mb-5">
            <div className="w-12 h-12 rounded-2xl bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0 shadow-sm border border-emerald-500/20">
              <Utensils size={24} className="stroke-[2.2]" />
            </div>
            <div>
              <span className="text-[11px] font-black uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
                {language === 'ar' ? 'تحديد الكمية والحصة' : 'Portion Calculator'}
              </span>
              <h2 id="portion-modal-title" className="text-lg sm:text-xl font-black text-slate-900 dark:text-white leading-tight">
                {language === 'ar' ? 'كم ستأكل من هذا الطعام؟' : 'How much will you eat?'}
              </h2>
            </div>
          </div>

          {/* Food Card Banner */}
          <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700/80 mb-5">
            <div className="flex items-center justify-between gap-3">
              <span className="font-bold text-slate-800 dark:text-slate-100 text-base truncate">
                {food.name}
              </span>
              <span className="text-xs font-black text-emerald-600 dark:text-emerald-400 shrink-0 px-2.5 py-1 rounded-xl bg-emerald-500/10 border border-emerald-500/20">
                {carbsPer100g}g {language === 'ar' ? 'كارب / 100 جم' : 'carb / 100g'}
              </span>
            </div>
          </div>

          {/* Grams Input Section */}
          <div className="space-y-3 mb-5">
            <label htmlFor="food-weight-input" className="block text-xs font-black text-slate-700 dark:text-slate-300">
              {language === 'ar' ? 'الوزن بالجرام (g):' : 'Weight in grams (g):'}
            </label>

            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={() => adjustWeight(-25)}
                className="w-11 h-11 rounded-2xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 flex items-center justify-center font-black transition-all active:scale-95 shadow-sm cursor-pointer"
                title={language === 'ar' ? 'إنقاص 25 جم' : 'Decrease 25g'}
                aria-label="Decrease 25 grams"
              >
                <Minus size={18} />
              </button>

              <div className="relative flex-1">
                <input
                  ref={inputRef}
                  id="food-weight-input"
                  type="number"
                  min="1"
                  max="3000"
                  step="1"
                  value={isNaN(weight) ? '' : weight}
                  onChange={(e) => setWeight(parseFloat(e.target.value) || 0)}
                  className="w-full h-12 text-center text-xl font-black rounded-2xl bg-white dark:bg-slate-900 border-2 border-emerald-500/30 focus:border-emerald-500 outline-none text-slate-900 dark:text-white transition-all shadow-inner"
                />
                <span className="absolute left-3 rtl:left-auto rtl:right-3 top-1/2 -translate-y-1/2 text-xs font-bold text-slate-400 pointer-events-none">
                  {language === 'ar' ? 'جم' : 'g'}
                </span>
              </div>

              <button
                type="button"
                onClick={() => adjustWeight(25)}
                className="w-11 h-11 rounded-2xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 flex items-center justify-center font-black transition-all active:scale-95 shadow-sm cursor-pointer"
                title={language === 'ar' ? 'زيادة 25 جم' : 'Increase 25g'}
                aria-label="Increase 25 grams"
              >
                <Plus size={18} />
              </button>
            </div>

            {/* Quick Preset Buttons */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-1">
              {presetPortions.map((preset) => {
                const isSelected = safeWeight === preset.value;
                return (
                  <button
                    key={preset.value}
                    type="button"
                    onClick={() => {
                      setWeight(preset.value);
                      triggerImpactLight();
                    }}
                    className={`py-2 px-2.5 rounded-xl text-[11px] font-bold transition-all cursor-pointer text-center ${
                      isSelected
                        ? 'bg-emerald-600 text-white shadow-md'
                        : 'bg-slate-100 dark:bg-slate-800/80 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
                    }`}
                  >
                    {preset.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Dynamic Calculated Results Preview */}
          <div className="grid grid-cols-2 gap-3 p-4 rounded-2xl bg-gradient-to-br from-emerald-500/10 via-teal-500/5 to-emerald-500/10 border border-emerald-500/20 mb-6">
            <div className="space-y-0.5">
              <span className="text-[10px] font-black uppercase tracking-wider text-slate-500 dark:text-slate-400 block">
                {language === 'ar' ? 'إجمالي الكربوهيدرات' : 'Total Carbs'}
              </span>
              <div className="flex items-baseline gap-1">
                <span className="text-2xl font-black text-emerald-600 dark:text-emerald-400">
                  {totalCarbs}
                </span>
                <span className="text-xs font-bold text-emerald-700/80 dark:text-emerald-300">
                  {language === 'ar' ? 'جم' : 'g'}
                </span>
              </div>
            </div>

            <div className="space-y-0.5 border-s border-emerald-500/20 ps-3">
              <span className="text-[10px] font-black uppercase tracking-wider text-slate-500 dark:text-slate-400 block">
                {language === 'ar' ? 'جرعة الأنسولين التقديرية' : 'Est. Insulin Dose'}
              </span>
              <div className="flex items-baseline gap-1">
                <span className="text-2xl font-black text-teal-600 dark:text-teal-400">
                  {estimatedInsulin}
                </span>
                <span className="text-xs font-bold text-teal-700/80 dark:text-teal-300">
                  {language === 'ar' ? 'وحدة' : 'units'}
                </span>
              </div>
              <span className="text-[9px] text-slate-400 block">
                1:{safeIcRatio} {language === 'ar' ? 'معامل' : 'ratio'}
              </span>
            </div>
          </div>

          {/* Actions */}
          <div className="flex items-center gap-3">
            <motion.button
              type="button"
              whileTap={{ scale: 0.95 }}
              transition={{ type: 'spring', stiffness: 450, damping: 24, mass: 0.6 }}
              onClick={handleConfirm}
              className="flex-1 py-3.5 px-5 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white font-black text-sm flex items-center justify-center gap-2 shadow-lg shadow-emerald-600/30 transition-colors cursor-pointer"
            >
              <Check size={18} className="stroke-[2.5]" />
              <span>{language === 'ar' ? 'إضافة إلى الوجبة' : 'Add to Meal'}</span>
            </motion.button>

            <motion.button
              type="button"
              whileTap={{ scale: 0.95 }}
              transition={{ type: 'spring', stiffness: 450, damping: 24, mass: 0.6 }}
              onClick={onClose}
              className="py-3.5 px-4 rounded-2xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 font-bold text-sm transition-colors cursor-pointer"
            >
              {language === 'ar' ? 'إلغاء' : 'Cancel'}
            </motion.button>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
});

export default FoodPortionModal;
