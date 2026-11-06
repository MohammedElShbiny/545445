import React, { useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  PartyPopper, 
  Sparkles, 
  Trophy, 
  Heart, 
  Smile, 
  Star, 
  Cake, 
  Gift, 
  X, 
  Crown,
  Volume2
} from 'lucide-react';

interface BirthdayPartyModalProps {
  isOpen: boolean;
  onClose: () => void;
  heroName: string;
  heroAge: number;
  gender: 'male' | 'female';
  language: 'ar' | 'en';
}

export const BirthdayPartyModal: React.FC<BirthdayPartyModalProps> = ({
  isOpen,
  onClose,
  heroName,
  heroAge,
  gender,
  language
}) => {
  if (!isOpen) return null;

  const isRtl = language === 'ar';

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-slate-950/85 backdrop-blur-md overflow-hidden">
        {/* Floating background party particles */}
        <div className="absolute inset-0 pointer-events-none overflow-hidden">
          {Array.from({ length: 25 }).map((_, i) => {
            const randomX = (i * 1337) % (typeof window !== 'undefined' ? window.innerWidth : 400);
            const randomDuration = 4 + ((i * 7) % 3);
            const randomDelay = (i * 1.5) % 3;
            
            return (
              <motion.div
                key={i}
                initial={{ 
                  y: -50, 
                  x: randomX,
                  opacity: 0,
                  rotate: 0 
                }}
                animate={{ 
                  y: typeof window !== 'undefined' ? window.innerHeight + 100 : 800, 
                  opacity: [0, 1, 1, 0],
                  rotate: 360 
                }}
                transition={{ 
                  duration: randomDuration, 
                  repeat: Infinity, 
                  delay: randomDelay 
                }}
                className="absolute text-2xl"
              >
                {['🎉', '🎈', '⭐', '✨', '🎂', '👑', '🎁', '🏆'][i % 8]}
              </motion.div>
            );
          })}
        </div>

        <motion.div
          initial={{ opacity: 0, scale: 0.8, y: 30 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.8, y: 30 }}
          className="bg-gradient-to-b from-slate-900 via-slate-900 to-indigo-950 border-2 border-amber-400/80 text-white rounded-3xl w-full max-w-lg overflow-hidden shadow-2xl flex flex-col relative z-10 my-auto"
          dir={isRtl ? 'rtl' : 'ltr'}
        >
          {/* Top Banner Accent */}
          <div className="bg-gradient-to-r from-amber-500 via-rose-500 to-purple-600 p-1.5 text-center text-slate-950 font-black text-xs uppercase tracking-widest flex items-center justify-center gap-2">
            <Sparkles size={16} className="animate-spin" />
            <span>{isRtl ? 'حفل عيد ميلاد البطل 🎉' : 'Hero Birthday Celebration 🎉'}</span>
            <Sparkles size={16} className="animate-spin" />
          </div>

          {/* Close button */}
          <button
            onClick={onClose}
            className="absolute top-4 right-4 p-2 text-slate-400 hover:text-white bg-slate-800/80 rounded-full transition-colors z-20 cursor-pointer"
          >
            <X size={20} />
          </button>

          {/* Main Card Body */}
          <div className="p-6 sm:p-8 text-center space-y-6">
            {/* Hero Crown & Avatar */}
            <div className="relative inline-block mx-auto">
              <motion.div
                animate={{ rotate: [-5, 5, -5], scale: [1, 1.05, 1] }}
                transition={{ duration: 2, repeat: Infinity }}
                className="absolute -top-7 left-1/2 -translate-x-1/2 text-amber-300 z-10 filter drop-shadow-lg"
              >
                <Crown size={42} className="fill-amber-400 text-amber-300" />
              </motion.div>

              <div className="w-24 h-24 sm:w-28 sm:h-28 rounded-full bg-gradient-to-tr from-amber-400 via-rose-500 to-purple-500 p-1.5 shadow-2xl flex items-center justify-center mx-auto mt-2">
                <div className="w-full h-full rounded-full bg-slate-950 flex items-center justify-center text-5xl">
                  {gender === 'male' ? '👦' : '👧'}
                </div>
              </div>

              {/* Age Badge */}
              <div className="absolute -bottom-2 left-1/2 -translate-x-1/2 bg-amber-400 text-slate-950 font-black px-4 py-1 rounded-full text-sm shadow-xl flex items-center gap-1 border-2 border-slate-900">
                <Cake size={16} />
                <span>{isRtl ? `${heroAge} سنوات!` : `${heroAge} Years!`}</span>
              </div>
            </div>

            {/* Birthday Title */}
            <div className="space-y-2">
              <h2 className="text-2xl sm:text-3xl font-black text-transparent bg-clip-text bg-gradient-to-r from-amber-300 via-rose-300 to-emerald-300">
                {isRtl ? `كل عام وانت بخير يا ${heroName}! 🎉` : `Happy Birthday, Hero ${heroName}! 🎉`}
              </h2>
              <p className="text-amber-200/90 text-sm font-semibold">
                {isRtl
                  ? `أتممت اليوم ${heroAge} عاماً من الشجاعة والإصرار والتألق 🌟`
                  : `You have completed ${heroAge} years of courage, strength, and triumph 🌟`}
              </p>
            </div>

            {/* Inspiring Card Container */}
            <div className="bg-slate-950/70 border border-amber-500/40 rounded-2xl p-5 text-start space-y-3 relative overflow-hidden shadow-inner">
              <div className="flex items-center gap-2 text-amber-400 font-black text-sm">
                <Trophy size={18} className="text-amber-400" />
                <span>{isRtl ? 'وسام البطل الشجاع' : 'Brave Hero Medal'}</span>
              </div>

              <p className="text-slate-200 text-xs sm:text-sm leading-relaxed font-medium">
                {isRtl
                  ? `بطلنا الغالي ${heroName}، نحتفل معك اليوم بعام جديد ملؤه الصحة والبهجة والقوة! إن اهتمامك بوجباتك وسكرك يجعلك دائماً بطلاً حقيقياً يُقتدى به. نحن فخورون بك جداً ونقف بجانبك دائماً!`
                  : `Dear Hero ${heroName}, we celebrate with you today a brand new year filled with health, joy, and strength! Your diligence in tracking meals and blood sugar makes you a true role model. We are super proud of you!`}
              </p>

              <div className="pt-2 border-t border-slate-800 flex items-center justify-between text-xs font-bold text-emerald-400">
                <span className="flex items-center gap-1">
                  <Heart size={14} className="fill-emerald-400 text-emerald-400" />
                  {isRtl ? 'استمر يا بطلنا!' : 'Keep shining, hero!'}
                </span>
                <span className="text-amber-300">
                  {isRtl ? 'عام جديد وابطال مستمرون 💪' : 'New year, still heroes 💪'}
                </span>
              </div>
            </div>

            {/* Action Button */}
            <button
              onClick={onClose}
              className="w-full py-4 px-6 rounded-2xl bg-gradient-to-r from-amber-400 via-rose-500 to-emerald-400 hover:from-amber-300 hover:to-emerald-300 text-slate-950 font-black text-base shadow-xl transition-all cursor-pointer active:scale-95 flex items-center justify-center gap-2"
            >
              <PartyPopper size={20} />
              <span>{isRtl ? 'شكرًا لكم، لنبدأ الاحتفال! 🎈' : 'Thank you, let\'s celebrate! 🎈'}</span>
            </button>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
};

export default BirthdayPartyModal;
