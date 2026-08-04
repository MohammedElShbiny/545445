import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Database, 
  Cpu, 
  Smartphone, 
  CheckCircle2, 
  Activity, 
  HardDrive, 
  Share2,
  WifiOff,
  Search,
  ShieldCheck,
  Sparkles
} from 'lucide-react';

interface FlowMapProps {
  darkMode: boolean;
  language: 'ar' | 'en';
}

export default function FlowMap({ darkMode, language }: FlowMapProps) {
  const [activeTab, setActiveTab] = useState<'app' | 'ai'>('app');
  const [hoveredStep, setHoveredStep] = useState<string | null>(null);

  const isRtl = language === 'ar';

  const appSteps = [
    {
      id: 'step-1',
      icon: Cpu,
      title: language === 'ar' ? '1. إعداد الملف الطبي للمريض' : '1. Patient Profile Setup',
      desc: language === 'ar' ? 'تهيئة المتغيرات الطبية الأساسية (معامل الكربوهيدرات IC، معامل حساسية الأنسولين ISF، أرقام الطوارئ، التنبيهات ونظام القياس).' : 'Initialize core medical factors (Insulin-to-Carb Ratio, ISF sensitivity factor, emergency contacts, reminders, and target glucose).',
      details: language === 'ar' 
        ? 'يقوم الطبيب أو البطل بإدخال الوزن، العمر، الحساسية، والجرعة اليومية القصوى لتأمين حسابات ذكية خالية من الأخطاء.' 
        : 'The user defines body weight, age, allergies, and max daily limit which safeguards the engine against accidental overdoses.',
      color: 'from-blue-500 to-cyan-500'
    },
    {
      id: 'step-2',
      icon: Activity,
      title: language === 'ar' ? '2. إدخال السكر والكربوهيدرات' : '2. Glucose & Carb Input',
      desc: language === 'ar' ? 'إدخال قراءة السكر الحالية (يدوياً أو عبر الحساس) مع كمية الكربوهيدرات (إدخال يدوي أو بحث ذكي).' : 'Enter active blood sugar (manual or CGM sync) along with carb weight (manual gram input or AI meal search).',
      details: language === 'ar'
        ? 'يقوم المحلل بفحص الأطعمة بشكل فوري وتحديد كميات الكربوهيدرات لكل وجبة.'
        : 'Processes the food through search indexes to retrieve precise nutritional metrics and carbohydrate tallies.',
      color: 'from-amber-500 to-orange-500'
    },
    {
      id: 'step-3',
      icon: Cpu,
      title: language === 'ar' ? '3. معالجة الجرعة والذكاء السريري' : '3. Dose Processing & Engine',
      desc: language === 'ar' ? 'حساب جرعة الكربوهيدرات وجرعة التصحيح بناءً على الصيغ الطبية المعتمدة ومراقبة الحدود القصوى والتحذيرات.' : 'Calculate meal dose and correction bolus using clinical formulas while actively checking active safety buffers & max dose caps.',
      details: language === 'ar'
        ? 'المعادلة الطبية: الجرعة = (الكربوهيدرات ÷ معامل الكربوهيدرات) + ((السكر الحالي - السكر المستهدف) ÷ معامل الحساسية). ويتم تقريبها لأقرب نصف وحدة مع إطلاق تحذيرات الحماض الكيتوني أو الهبوط.'
        : 'Clinical Logic: Dose = (Carbs ÷ IC) + ((Current Blood Sugar - Target) ÷ ISF). Rounded to nearest 0.5 units with active safety caps, active insulin checks, and ketones warning alerts.',
      color: 'from-emerald-500 to-teal-500'
    },
    {
      id: 'step-4',
      icon: HardDrive,
      title: language === 'ar' ? '4. الحفظ الآمن في الذاكرة المحلية' : '4. Secure Local Database Storage',
      desc: language === 'ar' ? 'تخزين بيانات الفحص والجرعات والوجبات بشكل فوري ومشفر في ذاكرة المتصفح المحلية لتوفير استجابة فورية.' : 'Saves the complete record (glucose, carbs, calculated insulin, meal list, and current metadata) locally with high security.',
      details: language === 'ar'
        ? 'يتم تحديث قائمة السجلات اليومية فوراً لتمكين المستخدم من تتبع البيانات في أي وقت وبأقصى سرعة.'
        : 'Ensures instantaneous access and seamless offline utility by persisting all values locally. Zero database lags or cloud latency.',
      color: 'from-indigo-500 to-purple-500'
    },
    {
      id: 'step-5',
      icon: Database,
      title: language === 'ar' ? '5. النسخ الاحتياطي التلقائي (الخلفية)' : '5. Automatic Background Backup',
      desc: language === 'ar' ? 'إنشاء نسخة احتياطية محلية آمنة وملف JSON تلقائياً في الخلفية عند كل إضافة سجل جديد لضمان عدم فقدان أي بيانات.' : 'Automatically generates a secure JSON backup index in the background on every new entry, fully protecting user histories.',
      details: language === 'ar'
        ? 'يحافظ على آخر 10 نسخ احتياطية مع إمكانية استعادتها بكبسة زر واحدة في حال مسح المتصفح أو الرغبة في التراجع.'
        : 'Saves up to 10 localized background indexes with immediate restoration, offering complete immunity against cache clearing or unintended edits.',
      color: 'from-violet-500 to-fuchsia-500'
    },
    {
      id: 'step-6',
      icon: Share2,
      title: language === 'ar' ? '6. تصدير التقارير الطبية والمزامنة' : '6. Medical Reports & Syncing',
      desc: language === 'ar' ? 'تصدير التقارير كملفات Excel، أو ملفات PDF، أو صور عالية الدقة، مع مزامنة سحابية آمنة على Google Drive.' : 'Generate beautiful PDF summaries, Excel spreadsheets, report infographics, or synchronize with Google Drive securely.',
      details: language === 'ar'
        ? 'يسمح بمشاركة السجلات المنسقة بسهولة مع الطبيب المعالج عبر الواتساب أو البريد الإلكتروني.'
        : 'Formated perfectly for immediate transmission to medical providers, endocrinologists, or caregivers via PDF/Excel sharing.',
      color: 'from-pink-500 to-rose-500'
    }
  ];

  const aiStages = [
    {
      id: 'ai-1',
      icon: Search,
      type: 'input',
      title: language === 'ar' ? 'المدخلات: نص أو اختيار وجبة' : 'Input: Text Query or Food Selection',
      desc: language === 'ar' ? 'يقوم المستخدم بكتابة اسم الطعام أو اختيار الوجبة مباشرة.' : 'User queries a meal via typed Arabic/English or selects a food item.',
      badge: language === 'ar' ? 'بداية التدفق' : 'Flow Entry',
      badgeColor: 'bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-200'
    },
    {
      id: 'ai-2',
      icon: Database,
      type: 'cascade-1',
      title: language === 'ar' ? '1. استعلام قاعدة بيانات أطعمة البطل' : '1. Curated Hero Food Database Match',
      desc: language === 'ar' ? 'فحص السجلات والأطعمة الخاصة بالمستخدم المخزنة والبحث عن مطابقة مباشرة.' : 'Scans the custom-vetted local databases and user-added offline food repositories for instant exact hits.',
      badge: language === 'ar' ? 'الأولوية الأولى' : 'Priority 1',
      badgeColor: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-200'
    },
    {
      id: 'ai-3',
      icon: ShieldCheck,
      type: 'cascade-2',
      title: language === 'ar' ? '2. البحث الدلالي الذكي (Gemini Semantic Search)' : '2. Smart Semantic DB Search (Gemini)',
      desc: language === 'ar' ? 'مطابقة ذكية باستخدام الذكاء الاصطناعي مع قاعدة البيانات المحلية للتعرف على المترادفات والأخطاء الإملائية.' : 'Uses Gemini semantic understanding to match food queries against offline database items with synonyms and typos.',
      badge: language === 'ar' ? 'الأولوية الثانية' : 'Priority 2',
      badgeColor: 'bg-teal-100 text-teal-800 dark:bg-teal-950 dark:text-teal-200'
    },
    {
      id: 'ai-4',
      icon: Sparkles,
      type: 'cascade-3',
      title: language === 'ar' ? '3. تقدير ذكاء Gemini الاصطناعي المباشر' : '3. Reasoning AI Model (Gemini)',
      desc: language === 'ar' ? 'تحليل الوجبات المركبة أو الأطعمة المنزلية لتقدير الكربوهيدرات استناداً لقدرة النموذج التحليلية.' : 'Executes deep reasoning over compound meals or local traditional dishes using advanced structured JSON schemas.',
      badge: language === 'ar' ? 'الأولوية الثالثة' : 'Priority 3',
      badgeColor: 'bg-purple-100 text-purple-800 dark:bg-purple-950 dark:text-purple-200'
    },
    {
      id: 'ai-5',
      icon: WifiOff,
      type: 'fallback',
      title: language === 'ar' ? 'المرحلة المقاومة: نظام الصمود بدون إنترنت' : 'Tier 2: Ultimate Offline Resilient Fallback',
      desc: language === 'ar' ? 'في حال غياب الإنترنت، يتم تشغيل محرك البحث والقاموس المحلي بالكامل في المتصفح.' : 'If off-grid or offline, falls back instantly to on-device catalog & direct browser local database.',
      badge: language === 'ar' ? 'صمود تام وحماية' : 'Infinite Resilience',
      badgeColor: 'bg-red-100 text-red-800 dark:bg-red-950 dark:text-red-200'
    }
  ];

  return (
    <div className="w-full text-start" dir={isRtl ? 'rtl' : 'ltr'}>
      {/* Tab Switcher */}
      <div className="flex p-1 bg-gray-100 dark:bg-slate-800 rounded-2xl mb-6 max-w-md mx-auto">
        <button
          onClick={() => setActiveTab('app')}
          className={`flex-1 py-2.5 rounded-xl text-xs font-black uppercase tracking-wider transition-all duration-300 flex items-center justify-center gap-2 ${
            activeTab === 'app'
              ? 'bg-white dark:bg-slate-700 text-emerald-600 dark:text-emerald-400 shadow-sm'
              : 'text-gray-500 dark:text-gray-400 hover:text-gray-800 dark:hover:text-gray-100'
          }`}
        >
          <Smartphone className="w-4 h-4" />
          {language === 'ar' ? 'خارطة تدفق التطبيق الرئيسي' : 'App Core Journey'}
        </button>
        <button
          onClick={() => setActiveTab('ai')}
          className={`flex-1 py-2.5 rounded-xl text-xs font-black uppercase tracking-wider transition-all duration-300 flex items-center justify-center gap-2 ${
            activeTab === 'ai'
              ? 'bg-white dark:bg-slate-700 text-emerald-600 dark:text-emerald-400 shadow-sm'
              : 'text-gray-500 dark:text-gray-400 hover:text-gray-800 dark:hover:text-gray-100'
          }`}
        >
          <Cpu className="w-4 h-4" />
          {language === 'ar' ? 'مراحل ومحركات الذكاء الاصطناعي' : 'AI Cascade Engine'}
        </button>
      </div>

      <AnimatePresence mode="wait">
        {activeTab === 'app' ? (
          <motion.div
            key="app-flow"
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -15 }}
            transition={{ duration: 0.3 }}
            className="space-y-6"
          >
            {/* Legend / Info */}
            <div className="p-4 bg-emerald-50/50 dark:bg-emerald-950/20 border border-emerald-100 dark:border-emerald-900/30 rounded-2xl text-xs text-gray-600 dark:text-gray-300 leading-relaxed flex items-start gap-3">
              <CheckCircle2 className="w-5 h-5 text-emerald-500 shrink-0 mt-0.5" />
              <div>
                <p className="font-bold text-gray-800 dark:text-gray-100 mb-0.5">
                  {language === 'ar' ? 'تدفق عمليات معالجة السكري الآمن' : 'Highly Secure Clinical Diabetes Flowchart'}
                </p>
                <p>
                  {language === 'ar' 
                    ? 'مرر مؤشر الماوس أو انقر على أي مرحلة لعرض تفاصيل العمليات والمعادلات الرياضية والصيغ المطبقة خلف الكواليس.' 
                    : 'Hover or tap on any block to expand technical insights, equations, and active background routines.'}
                </p>
              </div>
            </div>

            {/* Vertical/Horizontal Responsive Timeline */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 relative">
              {appSteps.map((step, idx) => {
                const IconComp = step.icon;
                const isHovered = hoveredStep === step.id;
                
                return (
                  <div
                    key={step.id}
                    className="relative group"
                    onMouseEnter={() => setHoveredStep(step.id)}
                    onMouseLeave={() => setHoveredStep(null)}
                  >
                    <div 
                      className={`p-5 rounded-2xl border transition-all duration-300 h-full flex flex-col justify-between cursor-pointer ${
                        isHovered 
                          ? 'border-emerald-500 shadow-lg dark:bg-slate-800/80 bg-white' 
                          : 'border-gray-100 dark:border-slate-800 bg-gray-50/30 dark:bg-slate-900/30'
                      }`}
                    >
                      <div className="space-y-3">
                        <div className="flex items-center justify-between">
                          <div className={`p-2.5 rounded-xl bg-gradient-to-br ${step.color} text-white`}>
                            <IconComp className="w-5 h-5" />
                          </div>
                          <span className="text-[10px] font-black text-gray-300 dark:text-slate-700 font-mono">0{idx + 1}</span>
                        </div>
                        <div>
                          <h4 className="text-sm font-black text-gray-800 dark:text-gray-100">{step.title}</h4>
                          <p className="text-xs text-gray-400 dark:text-gray-500 mt-1 leading-relaxed">{step.desc}</p>
                        </div>
                      </div>

                      {/* Detail Drawer inside the card */}
                      <div className={`overflow-hidden transition-all duration-300 ${isHovered ? 'max-h-[140px] mt-4 pt-4 border-t border-gray-100 dark:border-slate-800' : 'max-h-0'}`}>
                        <p className="text-xs font-bold text-emerald-600 dark:text-emerald-400 leading-relaxed bg-emerald-50/50 dark:bg-emerald-950/10 p-2.5 rounded-xl border border-emerald-100/30">
                          {step.details}
                        </p>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </motion.div>
        ) : (
          <motion.div
            key="ai-flow"
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -15 }}
            transition={{ duration: 0.3 }}
            className="space-y-6"
          >
            {/* Intro Alert for AI Cascades */}
            <div className="p-4 bg-purple-50/50 dark:bg-purple-950/20 border border-purple-100 dark:border-purple-900/30 rounded-2xl text-xs text-gray-600 dark:text-gray-300 leading-relaxed flex items-start gap-3">
              <Cpu className="w-5 h-5 text-purple-500 shrink-0 mt-0.5" />
              <div>
                <p className="font-bold text-gray-800 dark:text-gray-100 mb-0.5">
                  {language === 'ar' ? 'هيكل الشلال المتكامل للبحث المباشر والذكاء الاصطناعي' : 'Multi-Tier AI Search Cascade'}
                </p>
                <p>
                  {language === 'ar' 
                    ? 'يستمر التطبيق في حماية المريض بشكل كامل وبدون الحاجة لخوادم خارجية خافية. يمرر البحث في مستويات متتالية مع صمود تام بدون اتصال بالإنترنت.' 
                    : 'The search stack operates seamlessly client-side. If offline, on-device inference and local database parsing handles searches instantly.'}
                </p>
              </div>
            </div>

            {/* Vertical Flow Diagram with interactive steps */}
            <div className="max-w-xl mx-auto space-y-4 relative">
              {aiStages.map((stage, idx) => {
                const IconComp = stage.icon;
                const isHovered = hoveredStep === stage.id;
                
                // Styles based on stage type
                let cardStyle = 'border-gray-100 dark:border-slate-800 bg-gray-50/30 dark:bg-slate-900/30';
                let iconBg = 'bg-gray-100 text-gray-600 dark:bg-slate-800 dark:text-gray-400';
                
                if (stage.type === 'input') {
                  cardStyle = 'border-blue-100 dark:border-blue-950/40 bg-blue-50/20 dark:bg-blue-950/10';
                  iconBg = 'bg-blue-500 text-white';
                } else if (stage.type.startsWith('cascade')) {
                  cardStyle = 'border-emerald-100 dark:border-emerald-950/40 bg-emerald-50/10 dark:bg-emerald-950/5';
                  iconBg = 'bg-emerald-500 text-white';
                } else if (stage.type === 'fallback') {
                  cardStyle = 'border-red-100 dark:border-red-950/40 bg-red-50/20 dark:bg-red-950/10';
                  iconBg = 'bg-red-500 text-white';
                }

                return (
                  <div key={stage.id} className="relative">
                    {/* Flow connector line */}
                    {idx < aiStages.length - 1 && (
                      <div className={`absolute left-7 top-14 bottom-[-16px] w-0.5 ${
                        stage.type === 'fallback' ? 'bg-dashed border-l border-red-300 dark:border-red-800' : 'bg-gray-200 dark:bg-slate-800'
                      } -z-10`} style={{ left: isRtl ? 'auto' : '1.75rem', right: isRtl ? '1.75rem' : 'auto' }} />
                    )}

                    <div
                      className={`p-4 rounded-2xl border transition-all duration-300 flex gap-4 cursor-pointer hover:shadow-md ${cardStyle} ${
                        isHovered ? 'scale-[1.01] border-emerald-500' : ''
                      }`}
                      onMouseEnter={() => setHoveredStep(stage.id)}
                      onMouseLeave={() => setHoveredStep(null)}
                    >
                      <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${iconBg}`}>
                        <IconComp className="w-5 h-5" />
                      </div>
                      
                      <div className="flex-1 space-y-1">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <h4 className="text-xs font-black text-gray-800 dark:text-gray-100">{stage.title}</h4>
                          <span className={`px-2 py-0.5 text-[9px] font-black rounded-lg ${stage.badgeColor}`}>
                            {stage.badge}
                          </span>
                        </div>
                        <p className="text-[11px] text-gray-400 dark:text-gray-500 leading-relaxed">{stage.desc}</p>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
