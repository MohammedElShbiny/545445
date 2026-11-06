import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Heart, Sparkles } from 'lucide-react';

interface ChildHealthModalProps {
  isOpen: boolean;
  onClose: () => void;
  language: 'en' | 'ar';
  childHeight: number | '';
  setChildHeight: (val: number | '') => void;
  childHeartStatus: 'normal' | 'pending' | 'checked';
  setChildHeartStatus: (val: 'normal' | 'pending' | 'checked') => void;
  childStomachStatus: 'normal' | 'pending' | 'celiac_tested';
  setChildStomachStatus: (val: 'normal' | 'pending' | 'celiac_tested') => void;
  childPhysicalNotes: string;
  setChildPhysicalNotes: (val: string) => void;
  userWeight: number | '';
  onSave: () => void;
}

export const ChildHealthModal: React.FC<ChildHealthModalProps> = ({
  isOpen,
  onClose,
  language,
  childHeight,
  setChildHeight,
  childHeartStatus,
  setChildHeartStatus,
  childStomachStatus,
  setChildStomachStatus,
  childPhysicalNotes,
  setChildPhysicalNotes,
  userWeight,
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
            className="bg-white dark:bg-slate-900 border border-emerald-500/20 rounded-3xl p-6 sm:p-8 max-w-lg w-full max-h-[90vh] overflow-y-auto space-y-6 shadow-2xl relative"
          >
            <button 
              onClick={onClose}
              className="absolute top-5 right-5 p-2 rounded-full text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 transition-colors cursor-pointer"
            >
              <X size={20} />
            </button>

            <div className="flex items-center gap-3">
              <div className="p-3 bg-gradient-to-tr from-amber-500 to-orange-500 text-white rounded-2xl shadow-md">
                <Heart className="w-6 h-6 animate-pulse" />
              </div>
              <div>
                <h2 className="text-xl font-black text-gray-800 dark:text-gray-100">
                  {language === 'ar' ? 'سجل فحوصات نمو وصحة الطفل' : 'Child Growth & Organ Health Check'}
                </h2>
                <p className="text-xs text-amber-600 dark:text-amber-400 font-bold">
                  {language === 'ar' ? 'متابعة شمولية للأطفال تحت سن 15 سنة' : 'Comprehensive tracking for children under 15'}
                </p>
              </div>
            </div>

            <div className="p-4 bg-amber-50 dark:bg-amber-950/40 rounded-2xl border border-amber-200 dark:border-amber-800 text-xs text-amber-900 dark:text-amber-200 space-y-1">
              <p className="font-bold flex items-center gap-1.5">
                <Sparkles size={14} className="text-amber-600 dark:text-amber-400" />
                {language === 'ar' ? 'لماذا هذه الفحوصات هامة للبطل الصغير؟' : 'Why are these checks essential for young heroes?'}
              </p>
              <p className="text-[11px] leading-relaxed text-amber-800 dark:text-amber-300">
                {language === 'ar'
                  ? 'الأطفال المصابون بالسكري يوصى بمتابعة قامة الطول والوزن بانتظام مع طبيب الأطفال، والاطمئنان على سلامة القلب والضغط، وإجراء فحص المعدة والجهاز الهضمي (تحليل السيلياك/حساسية القمح الملازم لمرض السكري النوع الأول).'
                  : 'Children with diabetes need routine height & weight growth tracking, cardiac/blood pressure safety checks, and stomach/GI evaluations (like celiac screening often associated with Type 1 diabetes).'}
              </p>
            </div>

            <div className="space-y-4">
              {/* Height Input */}
              <div>
                <label className="text-xs font-black text-gray-700 dark:text-gray-300 flex items-center gap-2 mb-2">
                  <span>📏</span>
                  <span>{language === 'ar' ? 'قامة الطفل (الطول بالسنتيمتر)' : 'Child Height / Stature (cm)'}</span>
                </label>
                <input
                  type="number"
                  value={childHeight === '' ? '' : childHeight}
                  onChange={(e) => setChildHeight(e.target.value === '' ? '' : Number(e.target.value))}
                  placeholder="e.g. 115"
                  className="w-full py-3.5 px-4 rounded-2xl neumorphic-inset dark:bg-slate-800 border-none outline-none text-base font-bold text-center text-gray-800 dark:text-gray-100"
                />
                {childHeight !== '' && userWeight !== '' && (
                  <p className="text-[11px] text-emerald-600 dark:text-emerald-400 font-bold mt-1 text-center">
                    {language === 'ar' 
                      ? `مؤشر كتلة الطفل (BMI): ${(Number(userWeight) / ((Number(childHeight) / 100) ** 2)).toFixed(1)} (بناءً على الوزن ${userWeight} كجم)`
                      : `Child BMI Index: ${(Number(userWeight) / ((Number(childHeight) / 100) ** 2)).toFixed(1)} (based on ${userWeight} kg)`}
                  </p>
                )}
              </div>

              {/* Heart Status */}
              <div>
                <label className="text-xs font-black text-gray-700 dark:text-gray-300 flex items-center gap-2 mb-2">
                  <span>🫀</span>
                  <span>{language === 'ar' ? 'فحص صحة القلب والضغط' : 'Heart & Cardiovascular Status'}</span>
                </label>
                <div className="grid grid-cols-3 gap-2 text-xs">
                  <button
                    type="button"
                    onClick={() => setChildHeartStatus('normal')}
                    className={`py-2.5 px-2 rounded-xl font-bold border transition-all cursor-pointer ${
                      childHeartStatus === 'normal'
                        ? 'bg-emerald-500 text-white border-emerald-500 shadow-sm'
                        : 'bg-gray-50 dark:bg-slate-800 text-gray-600 dark:text-gray-300 border-gray-200 dark:border-slate-700'
                    }`}
                  >
                    {language === 'ar' ? 'سليم وطبيعي' : 'Normal'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setChildHeartStatus('checked')}
                    className={`py-2.5 px-2 rounded-xl font-bold border transition-all cursor-pointer ${
                      childHeartStatus === 'checked'
                        ? 'bg-blue-500 text-white border-blue-500 shadow-sm'
                        : 'bg-gray-50 dark:bg-slate-800 text-gray-600 dark:text-gray-300 border-gray-200 dark:border-slate-700'
                    }`}
                  >
                    {language === 'ar' ? 'تم الفحص' : 'Checked'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setChildHeartStatus('pending')}
                    className={`py-2.5 px-2 rounded-xl font-bold border transition-all cursor-pointer ${
                      childHeartStatus === 'pending'
                        ? 'bg-amber-500 text-white border-amber-500 shadow-sm'
                        : 'bg-gray-50 dark:bg-slate-800 text-gray-600 dark:text-gray-300 border-gray-200 dark:border-slate-700'
                    }`}
                  >
                    {language === 'ar' ? 'مطلوب فحص' : 'Pending'}
                  </button>
                </div>
              </div>

              {/* Stomach / Celiac Status */}
              <div>
                <label className="text-xs font-black text-gray-700 dark:text-gray-300 flex items-center gap-2 mb-2">
                  <span>🧪</span>
                  <span>{language === 'ar' ? 'فحص المعدة وحساسية القمح (السيلياك)' : 'Stomach & Celiac Screening'}</span>
                </label>
                <div className="grid grid-cols-3 gap-2 text-xs">
                  <button
                    type="button"
                    onClick={() => setChildStomachStatus('celiac_tested')}
                    className={`py-2.5 px-2 rounded-xl font-bold border transition-all cursor-pointer ${
                      childStomachStatus === 'celiac_tested'
                        ? 'bg-emerald-500 text-white border-emerald-500 shadow-sm'
                        : 'bg-gray-50 dark:bg-slate-800 text-gray-600 dark:text-gray-300 border-gray-200 dark:border-slate-700'
                    }`}
                  >
                    {language === 'ar' ? 'تم الفحص (سليم)' : 'Tested (Clear)'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setChildStomachStatus('normal')}
                    className={`py-2.5 px-2 rounded-xl font-bold border transition-all cursor-pointer ${
                      childStomachStatus === 'normal'
                        ? 'bg-blue-500 text-white border-blue-500 shadow-sm'
                        : 'bg-gray-50 dark:bg-slate-800 text-gray-600 dark:text-gray-300 border-gray-200 dark:border-slate-700'
                    }`}
                  >
                    {language === 'ar' ? 'لا توجد أعراض' : 'No Symptoms'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setChildStomachStatus('pending')}
                    className={`py-2.5 px-2 rounded-xl font-bold border transition-all cursor-pointer ${
                      childStomachStatus === 'pending'
                        ? 'bg-amber-500 text-white border-amber-500 shadow-sm'
                        : 'bg-gray-50 dark:bg-slate-800 text-gray-600 dark:text-gray-300 border-gray-200 dark:border-slate-700'
                    }`}
                  >
                    {language === 'ar' ? 'مطلوب تحليل' : 'Pending Test'}
                  </button>
                </div>
              </div>

              {/* Physical Growth & Notes */}
              <div>
                <label className="text-xs font-black text-gray-700 dark:text-gray-300 flex items-center gap-2 mb-2">
                  <span>🧍</span>
                  <span>{language === 'ar' ? 'ملاحظات القامة والنمو الجسدي' : 'Physical Growth & Body Notes'}</span>
                </label>
                <textarea
                  value={childPhysicalNotes}
                  onChange={(e) => setChildPhysicalNotes(e.target.value)}
                  placeholder={language === 'ar' ? 'اكتب أي ملاحظات حول القامة أو النشاط الجسدي والهيكل العظمي...' : 'Notes regarding stature, physical activity, or body posture...'}
                  className="w-full p-3.5 rounded-2xl neumorphic-inset dark:bg-slate-800 border-none outline-none text-xs font-medium text-gray-800 dark:text-gray-100 min-h-[80px]"
                />
              </div>
            </div>

            <div className="pt-2 flex gap-3">
              <button
                onClick={onSave}
                className="w-full py-4 rounded-2xl bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-600 hover:to-teal-700 text-white font-bold text-sm shadow-lg transition-all active:scale-95 cursor-pointer"
              >
                {language === 'ar' ? 'حفظ نتائج فحوصات الطفل' : 'Save Health Assessment'}
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};
