import React from 'react';
import { motion } from 'motion/react';
import { 
  X, 
  Heart, 
  Facebook, 
  Phone, 
  Sparkles, 
  User, 
  Calendar, 
  Activity, 
  ShieldCheck, 
  Mail 
} from 'lucide-react';

interface AboutDeveloperModalProps {
  isOpen: boolean;
  onClose: () => void;
  language: 'ar' | 'en';
}

export default function AboutDeveloperModal({ isOpen, onClose, language }: AboutDeveloperModalProps) {
  if (!isOpen) return null;

  const isRtl = language === 'ar';

  const handleCopyPhone = () => {
    navigator.clipboard.writeText('01220199294');
    alert(language === 'ar' ? 'تم نسخ رقم الهاتف!' : 'Phone number copied to clipboard!');
  };

  return (
    <div className="fixed inset-0 z-[300] flex items-center justify-center p-4 sm:p-6 overflow-hidden" dir={isRtl ? 'rtl' : 'ltr'}>
      {/* Backdrop */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        onClick={onClose}
        className="absolute inset-0 bg-slate-950/60 backdrop-blur-sm"
      />

      {/* Modal Card */}
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 20 }}
        className="relative w-full max-w-2xl bg-white dark:bg-slate-900 rounded-3xl shadow-2xl border border-gray-100 dark:border-slate-800 flex flex-col max-h-[90vh] overflow-hidden"
      >
        {/* Top Accent Gradient Line */}
        <div className="h-2 w-full bg-gradient-to-r from-rose-500 via-emerald-500 to-blue-500 shrink-0" />

        {/* Modal Header */}
        <div className="p-6 border-b border-gray-100 dark:border-slate-800 flex justify-between items-center shrink-0 bg-gray-50/50 dark:bg-slate-900/50">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-rose-50 dark:bg-rose-950/30 rounded-xl text-rose-500">
              <Heart className="w-5 h-5 fill-current animate-pulse" />
            </div>
            <div>
              <h2 className="text-lg font-black text-gray-800 dark:text-gray-100">
                {language === 'ar' ? 'عن المطور والبرنامج' : 'About the Developer & App'}
              </h2>
              <p className="text-[10px] text-gray-400 font-bold uppercase tracking-widest">
                {language === 'ar' ? 'قصة وراء الكود' : 'The Story Behind the Code'}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 hover:bg-gray-100 dark:hover:bg-slate-800 rounded-xl transition-colors text-gray-400 hover:text-gray-600 dark:hover:text-gray-200"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body (Scrollable) */}
        <div className="flex-1 overflow-y-auto p-6 sm:p-8 space-y-6">
          {/* Quote Section */}
          <div className="p-5 rounded-2xl bg-gradient-to-br from-emerald-50/50 to-teal-50/30 dark:from-emerald-950/20 dark:to-teal-950/10 border border-emerald-100/30 dark:border-emerald-900/20 text-center relative overflow-hidden">
            <div className="absolute top-0 right-0 p-4 opacity-5 text-emerald-600 dark:text-emerald-400 pointer-events-none">
              <Sparkles className="w-20 h-20" />
            </div>
            <p className="text-base sm:text-lg font-black text-emerald-800 dark:text-emerald-400 italic leading-relaxed">
              {language === 'ar' 
                ? '“ من رحم المعاناة يولد الابتكار، ومن أجل من نحب نصنع التغيير. ”'
                : '“ Out of suffering, innovation is born. And for the sake of those we love, we make change. ”'}
            </p>
          </div>

          {/* Developer Mini Info Card */}
          <div className="flex flex-col sm:flex-row items-center gap-4 p-4 rounded-2xl bg-gray-50/50 dark:bg-slate-800/20 border border-gray-100 dark:border-slate-800">
            <div className="w-16 h-16 rounded-full bg-gradient-to-tr from-emerald-500 to-teal-600 flex items-center justify-center text-white font-black text-xl shadow-md border-2 border-white dark:border-slate-800">
              M
            </div>
            <div className="space-y-1 text-center sm:text-start flex-1">
              <div className="flex flex-col sm:flex-row sm:items-center gap-1 sm:gap-2 justify-center sm:justify-start">
                <h3 className="text-base font-black text-gray-800 dark:text-gray-100">
                  {language === 'ar' ? 'محمد سعيد' : 'Mohammed Said'}
                </h3>
                <span className="inline-block px-2 py-0.5 text-[10px] font-black bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300 rounded-lg mx-auto sm:mx-0">
                  {language === 'ar' ? '15 عاماً • مطور برمجيات' : '15 Years Old • Software Developer'}
                </span>
              </div>
              <div className="flex items-center gap-4 justify-center sm:justify-start text-xs text-gray-400 font-bold">
                <span className="flex items-center gap-1">
                  <Calendar className="w-3.5 h-3.5" />
                  {language === 'ar' ? 'يوليو 2025 - 2026' : 'July 2025 - 2026'}
                </span>
                <span className="flex items-center gap-1">
                  <Activity className="w-3.5 h-3.5 text-emerald-500" />
                  {language === 'ar' ? 'سكري النوع الأول' : 'T1D Companion'}
                </span>
              </div>
            </div>
          </div>

          {/* Narrative Paragraphs */}
          <div className="space-y-4 text-xs sm:text-sm text-gray-600 dark:text-gray-300 leading-relaxed text-justify font-medium">
            {language === 'ar' ? (
              <>
                <p>
                  مرحباً بك، أنا <strong>محمد سعيد</strong>، مطور برمجيات في الخامسة عشرة من عمري. لم يكن هذا البرنامج مجرد أسطر من الكود، بل ولد من قلب تجربة شخصية غيرت حياتي وحياة عائلتي، عندما أُصيب أخي بمرض السكري من النوع الأول.
                </p>
                <p>
                  منذ تلك اللحظة، عشت تفاصيل معاناته اليومية مع حساب جرعات الإنسولين، تذكر المواعيد، وتسجيل القراءات. ومن هنا جاءت الفكرة: لماذا لا أبتكر برنامجاً يسهل هذه الحياة ويساند كل عائلة تواجه هذا التحدي؟
                </p>
                <p>
                  بدأت رحلة التطوير بمفردي في يوليو 2025، واستمرت لعام كامل من العمل المتواصل. لم تكن الرحلة سهلة إطلاقاً؛ واجهت الكثير من الأخطاء البرمجية، الإحباطات، ولحظات الفشل التي كانت كفيلة بإيقافي، لكن الاستسلام لم يكن خياراً. عافرت، وأصلحت، وابتدعت الحلول حتى وصلت بالبرنامج إلى هذه النتيجة المثالية بفضل الله.
                </p>
                <p>
                  هذا العمل توفيق من الله أولاً، ثم بدعم عظيم من أبي وأمي، وبإلهام من أخي، ومساندة أعز أصدقائي. شكراً لثقتكم واستخدامكم للبرنامج، وأتمنى أن يصنع فارقاً حقيقياً في حياتكم.
                </p>
              </>
            ) : (
              <>
                <p>
                  Welcome! I am <strong>Mohammed Said</strong>, a 15-year-old software developer. This program is not just lines of code; it was born from the heart of a deeply personal experience that transformed my life and my family's life when my brother was diagnosed with Type 1 Diabetes.
                </p>
                <p>
                  Since that moment, I lived through his daily struggles with manual insulin calculations, tracking appointment times, and recording readings. That’s where the idea clicked: Why not build a smart tool to simplify this routine and support every family fighting the same challenge?
                </p>
                <p>
                  I began this development journey completely solo in July 2025, spending an entire year of non-stop work and dedication. The journey was far from easy; I encountered endless coding errors, deep frustrations, and moments of exhaustion that almost stopped me, but giving up was never an option. I pushed forward, resolved bugs, and invented new solutions until reaching this final, perfect release by God's grace.
                </p>
                <p>
                  This work is first and foremost a blessing from God, backed by the immense love and support of my parents, inspired by my brother, and helped by my dearest friends. Thank you for your trust and for choosing this companion—I truly hope it makes a positive difference in your life.
                </p>
              </>
            )}
          </div>

          {/* Contact Section */}
          <div className="pt-6 border-t border-gray-100 dark:border-slate-800 space-y-3">
            <h4 className="text-xs font-black text-gray-400 dark:text-gray-500 uppercase tracking-wider">
              {language === 'ar' ? 'تواصل معي' : 'Get in Touch'}
            </h4>
            <p className="text-xs text-gray-400 leading-relaxed">
              {language === 'ar'
                ? 'يسعدني جداً استقبال آرائكم واستفساراتكم لتطوير البرنامج بشكل مستمر:'
                : 'I would be absolutely thrilled to receive your feedback, suggestions, or words of support:'}
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
              <a
                href="https://www.facebook.com/profile.php?id=61564663755817"
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-3 p-3 bg-blue-50 hover:bg-blue-100 dark:bg-blue-950/20 dark:hover:bg-blue-950/40 border border-blue-100/50 dark:border-blue-900/30 rounded-2xl transition-colors text-blue-700 dark:text-blue-400 text-xs font-bold"
              >
                <Facebook className="w-5 h-5 shrink-0" />
                <div className="text-left flex-1">
                  <span className="block text-[10px] opacity-75 font-black uppercase tracking-wider">Facebook Page</span>
                  <span className="block truncate">Mohammed Said</span>
                </div>
              </a>

              <button
                onClick={handleCopyPhone}
                className="flex items-center gap-3 p-3 bg-emerald-50 hover:bg-emerald-100 dark:bg-emerald-950/20 dark:hover:bg-emerald-950/40 border border-emerald-100/50 dark:border-emerald-900/30 rounded-2xl transition-colors text-emerald-700 dark:text-emerald-400 text-xs font-bold text-start"
              >
                <Phone className="w-5 h-5 shrink-0" />
                <div className="text-left flex-1">
                  <span className="block text-[10px] opacity-75 font-black uppercase tracking-wider">
                    {language === 'ar' ? 'انقر لنسخ الرقم' : 'Click to copy number'}
                  </span>
                  <span className="block font-mono">01220199294</span>
                </div>
              </button>
            </div>
          </div>
        </div>

        {/* Modal Footer */}
        <div className="p-5 border-t border-gray-100 dark:border-slate-800 bg-gray-50/50 dark:bg-slate-900/50 text-center shrink-0">
          <p className="text-[10px] text-gray-400 dark:text-gray-500 font-bold tracking-wider">
            {language === 'ar' 
              ? '© 2026 جميع الحقوق محفوظة للمطور محمد سعيد' 
              : '© 2026 All Rights Reserved to Developer Mohammed Said'}
          </p>
        </div>
      </motion.div>
    </div>
  );
}
