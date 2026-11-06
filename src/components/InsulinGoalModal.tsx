import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Target } from 'lucide-react';

interface InsulinGoalModalProps {
  isOpen: boolean;
  onClose: () => void;
  language: 'en' | 'ar';
  tempMaxDoseInput: number | '';
  setTempMaxDoseInput: (val: number | '') => void;
  onSave: () => void;
}

export const InsulinGoalModal: React.FC<InsulinGoalModalProps> = ({
  isOpen,
  onClose,
  language,
  tempMaxDoseInput,
  setTempMaxDoseInput,
  onSave
}) => {
  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-[250] bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 font-sans">
          <motion.div
            initial={{ opacity: 0, scale: 0.9, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.9, y: 20 }}
            className="bg-white dark:bg-slate-900 border border-emerald-500/20 rounded-3xl p-6 sm:p-8 max-w-md w-full shadow-2xl relative space-y-6"
          >
            <button 
              onClick={onClose}
              className="absolute top-5 right-5 p-2 rounded-full text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 transition-colors cursor-pointer"
            >
              <X size={20} />
            </button>

            <div className="flex items-center gap-3">
              <div className="p-3 bg-emerald-500 text-white rounded-2xl shadow-md">
                <Target className="w-6 h-6" />
              </div>
              <div>
                <h2 className="text-xl font-black text-gray-800 dark:text-gray-100">
                  {language === 'ar' ? 'تخصيص الحد الأقصى للأنسولين' : 'Custom Daily Insulin Limit'}
                </h2>
                <p className="text-xs text-gray-400 font-bold">
                  {language === 'ar' ? 'تحديد حد الجرعة اليومية القصوى للبطل بوحدات الأنسولين' : 'Set custom max daily insulin dose limit in units'}
                </p>
              </div>
            </div>

            <div className="space-y-4">
              <div>
                <label className="text-xs font-black text-gray-700 dark:text-gray-300 block mb-2">
                  {language === 'ar' ? 'الجرعة القصوى اليومية (وحدات أنسولين)' : 'Daily Max Insulin Limit (Units)'}
                </label>
                <input
                  type="number"
                  value={tempMaxDoseInput}
                  onChange={(e) => setTempMaxDoseInput(e.target.value === '' ? '' : Number(e.target.value))}
                  placeholder="40"
                  className="w-full py-4 px-4 rounded-2xl neumorphic-inset dark:bg-slate-800 border-none outline-none text-2xl font-black text-center text-emerald-600 dark:text-emerald-400"
                />
              </div>

              {/* Quick Preset Buttons */}
              <div>
                <label className="text-[11px] font-bold text-gray-400 uppercase tracking-wider block mb-2">
                  {language === 'ar' ? 'وحدات شائعة للجرعات اليومية:' : 'Common Unit Presets:'}
                </label>
                <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
                  {[20, 30, 40, 50, 60, 80].map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => setTempMaxDoseInput(preset)}
                      className={`py-2 px-1 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                        tempMaxDoseInput === preset
                          ? 'bg-emerald-500 text-white border-emerald-500 shadow-md'
                          : 'bg-gray-50 dark:bg-slate-800 text-gray-700 dark:text-gray-200 border-gray-200 dark:border-slate-700 hover:bg-emerald-50'
                      }`}
                    >
                      {preset}U
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="pt-2 flex gap-3">
              <button
                onClick={onSave}
                className="w-full py-4 rounded-2xl bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-600 hover:to-teal-700 text-white font-bold text-sm shadow-lg transition-all active:scale-95 cursor-pointer"
              >
                {language === 'ar' ? 'حفظ الحد الأقصى للجرعة' : 'Save Insulin Limit'}
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};
