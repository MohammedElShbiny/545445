import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Users, 
  UserPlus, 
  CheckCircle2, 
  X, 
  Trash2, 
  Sparkles,
  ChevronRight,
  AlertTriangle
} from 'lucide-react';
import { HeroProfile } from '../lib/heroProfiles';

interface HeroSwitcherModalProps {
  isOpen: boolean;
  onClose: () => void;
  heroes: HeroProfile[];
  activeHeroId: string | null;
  onSelectHero: (heroId: string) => void;
  onAddNewHero: () => void;
  onDeleteHero: (heroId: string) => void;
  language: 'ar' | 'en';
}

export const HeroSwitcherModal: React.FC<HeroSwitcherModalProps> = ({
  isOpen,
  onClose,
  heroes,
  activeHeroId,
  onSelectHero,
  onAddNewHero,
  onDeleteHero,
  language
}) => {
  const [confirmDeleteHero, setConfirmDeleteHero] = useState<HeroProfile | null>(null);

  useEffect(() => {
    if (!isOpen) {
      setConfirmDeleteHero(null);
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const isRtl = language === 'ar';
  const isDeletingLastHero = heroes.length <= 1;

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-slate-950/80 backdrop-blur-md">
        <motion.div
          initial={{ opacity: 0, scale: 0.95, y: 15 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 15 }}
          className="bg-slate-900 border border-emerald-500/30 text-white rounded-3xl w-full max-w-md overflow-hidden shadow-2xl flex flex-col relative max-h-[90vh]"
          dir={isRtl ? 'rtl' : 'ltr'}
        >
          {/* Header */}
          <div className="p-5 bg-slate-950 border-b border-slate-800 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-2xl bg-emerald-500/20 text-emerald-400 flex items-center justify-center border border-emerald-500/30 shrink-0">
                <Users size={20} className="text-emerald-400 animate-pulse" />
              </div>
              <div>
                <h3 className="font-black text-base text-white tracking-tight flex items-center gap-2">
                  <span>{isRtl ? 'عائلة أبطال السكري 👨‍👩‍👧‍👦' : 'Family Heroes Profiles 👨‍👩‍👧‍👦'}</span>
                </h3>
                <p className="text-[11px] text-slate-400">
                  {isRtl 
                    ? 'اختر البطل المُراد متابعة وجباته ومعاملاته وحساباته الآن' 
                    : 'Switch active hero to view their meals, ratios, & records'}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={onClose}
              className="p-2 text-slate-400 hover:text-white rounded-xl hover:bg-slate-800 transition-colors cursor-pointer"
              aria-label={isRtl ? 'إغلاق' : 'Close'}
            >
              <X size={20} />
            </button>
          </div>

          {/* Body Content */}
          <div className="p-5 space-y-4 overflow-y-auto max-h-[60vh]">
            <div className="flex items-center justify-between text-xs font-black text-slate-400 uppercase tracking-wider px-1">
              <span>{isRtl ? `الأبطال المسجلون (${heroes.length})` : `Registered Heroes (${heroes.length})`}</span>
              <span className="text-[10px] text-emerald-400">{isRtl ? 'انقر للتبديل الفوري' : 'Click to switch'}</span>
            </div>

            {/* List of Heroes */}
            <div className="space-y-3">
              {heroes.map((hero) => {
                const isActive = hero.id === activeHeroId;
                return (
                  <motion.div
                    key={hero.id}
                    whileHover={{ scale: 1.01 }}
                    whileTap={{ scale: 0.98 }}
                    onClick={() => {
                      if (confirmDeleteHero) return;
                      if (!isActive) {
                        onSelectHero(hero.id);
                      }
                    }}
                    className={`p-4 rounded-2xl border transition-all cursor-pointer relative flex items-center justify-between gap-3 ${
                      isActive
                        ? 'bg-gradient-to-r from-emerald-950/80 to-slate-900 border-emerald-500/80 shadow-lg ring-1 ring-emerald-500/50'
                        : 'bg-slate-950/60 hover:bg-slate-800/80 border-slate-800 hover:border-slate-700'
                    }`}
                  >
                    <div className="flex items-center gap-3.5 min-w-0">
                      {/* Avatar */}
                      <div className={`w-14 h-14 rounded-2xl p-0.5 border flex items-center justify-center shrink-0 overflow-hidden ${
                        isActive ? 'border-emerald-400 bg-emerald-500/20' : 'border-slate-700 bg-slate-900'
                      }`}>
                        {hero.image ? (
                          <img src={hero.image} alt={hero.name} className="w-full h-full object-cover rounded-xl" />
                        ) : (
                          <div className="text-2xl">
                            {hero.gender === 'male' ? '👦' : '👧'}
                          </div>
                        )}
                      </div>

                      {/* Info */}
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <h4 className="font-black text-base text-white truncate">
                            {hero.name}
                          </h4>
                          <span className="text-sm">
                            {hero.gender === 'male' ? '👦' : '👧'}
                          </span>
                        </div>

                        <div className="flex items-center gap-3 text-xs text-slate-400 mt-0.5">
                          {hero.age !== '' && (
                            <span>{isRtl ? `${hero.age} سنة` : `${hero.age} yrs`}</span>
                          )}
                          {hero.weight !== '' && (
                            <span>• {isRtl ? `${hero.weight} كجم` : `${hero.weight} kg`}</span>
                          )}
                          {hero.breakfastIc && (
                            <span className="text-emerald-400 font-mono font-bold">
                              • IC: {hero.breakfastIc}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>

                    {/* Active Badge / Delete */}
                    <div className="flex items-center gap-2 shrink-0">
                      {isActive ? (
                        <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 text-xs font-black">
                          <CheckCircle2 size={14} className="text-emerald-400" />
                          <span>{isRtl ? 'البطل الحالي' : 'Active'}</span>
                        </div>
                      ) : (
                        <div className="flex items-center gap-2">
                          <span className="text-xs text-slate-400 font-bold hidden sm:inline">
                            {isRtl ? 'تبديل' : 'Switch'}
                          </span>
                          <ChevronRight size={18} className={`text-slate-500 ${isRtl ? 'rotate-180' : ''}`} />
                        </div>
                      )}

                      <button
                        type="button"
                        onClick={(e) => {
                          e.preventDefault();
                          e.stopPropagation();
                          setConfirmDeleteHero(hero);
                        }}
                        className="p-2.5 text-slate-400 hover:text-red-400 hover:bg-red-500/15 active:scale-95 rounded-xl transition-all cursor-pointer relative z-10"
                        title={isRtl ? 'حذف هذا الحساب' : 'Delete this account'}
                        aria-label={isRtl ? `حذف حساب ${hero.name}` : `Delete account ${hero.name}`}
                      >
                        <Trash2 size={17} />
                      </button>
                    </div>
                  </motion.div>
                );
              })}
            </div>

            {/* Add New Hero Button */}
            <button
              type="button"
              onClick={() => {
                setConfirmDeleteHero(null);
                onAddNewHero();
                onClose();
              }}
              className="w-full py-4 px-5 rounded-2xl bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 text-slate-950 font-black text-sm flex items-center justify-center gap-2 shadow-xl transition-all cursor-pointer active:scale-95 mt-2"
            >
              <UserPlus size={18} />
              <span>{isRtl ? 'إضافة بطل جديد للعائلة (+)' : 'Add New Hero Profile (+)'}</span>
            </button>
          </div>

          {/* Footer note */}
          <div className="p-4 bg-slate-950 border-t border-slate-800 text-center">
            <p className="text-[11px] text-slate-400 flex items-center justify-center gap-1.5">
              <Sparkles size={13} className="text-amber-400" />
              <span>
                {isRtl 
                  ? 'كل بطل له سجلاته ومعاملاته وحسابات وجباته الخاصة المستقلة تماماً!' 
                  : 'Each hero maintains their own independent ratios, meals, & records!'}
              </span>
            </p>
          </div>

          {/* In-Modal Delete Confirmation Dialog */}
          {confirmDeleteHero && (
            <div
              className="absolute inset-0 z-30 bg-slate-950/90 backdrop-blur-sm flex items-center justify-center p-5"
              onClick={(e) => e.stopPropagation()}
            >
              <motion.div
                initial={{ opacity: 0, scale: 0.92, y: 10 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                className="bg-slate-900 border border-red-500/40 rounded-3xl p-5 w-full max-w-sm shadow-2xl space-y-4 text-center"
              >
                <div className="w-14 h-14 mx-auto rounded-2xl bg-red-500/15 border border-red-500/30 flex items-center justify-center text-red-400">
                  <AlertTriangle size={28} />
                </div>

                <div className="space-y-1.5">
                  <h4 className="font-black text-base text-white">
                    {isRtl ? 'تأكيد حذف الحساب' : 'Confirm Account Deletion'}
                  </h4>
                  <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-slate-800 border border-slate-700 text-xs font-bold text-slate-200">
                    <span>{confirmDeleteHero.gender === 'male' ? '👦' : '👧'}</span>
                    <span className="truncate max-w-[180px]">{confirmDeleteHero.name}</span>
                  </div>
                  <p className="text-xs text-slate-300 leading-relaxed pt-1">
                    {isDeletingLastHero
                      ? (isRtl
                          ? 'هذا هو الحساب الوحيد المسجل حالياً. تأكيد الحذف سيمسح كافة السجلات والوجبات ويعيدك لشاشة البداية كأول مرة.'
                          : 'This is your only saved account. Confirming will erase all records and return the app to the first-time setup screen.')
                      : (isRtl
                          ? `هل أنت متأكد من حذف حساب "${confirmDeleteHero.name}"؟ سيتم مسح جميع قراءات السكر والوجبات والأوسمة الخاصة به نهائياً.`
                          : `Are you sure you want to delete "${confirmDeleteHero.name}"? All glucose logs, meals, ratios, and achievements for this hero will be permanently removed.`)}
                  </p>
                </div>

                <div className="grid grid-cols-2 gap-2.5 pt-1">
                  <button
                    type="button"
                    onClick={() => setConfirmDeleteHero(null)}
                    className="py-3 px-4 rounded-2xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold text-xs transition-colors cursor-pointer"
                  >
                    {isRtl ? 'إلغاء' : 'Cancel'}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const targetId = confirmDeleteHero.id;
                      setConfirmDeleteHero(null);
                      onDeleteHero(targetId);
                    }}
                    className="py-3 px-4 rounded-2xl bg-red-600 hover:bg-red-500 text-white font-black text-xs shadow-lg shadow-red-600/25 flex items-center justify-center gap-1.5 transition-all active:scale-95 cursor-pointer"
                  >
                    <Trash2 size={14} />
                    <span>{isRtl ? 'تأكيد الحذف' : 'Confirm Delete'}</span>
                  </button>
                </div>
              </motion.div>
            </div>
          )}
        </motion.div>
      </div>
    </AnimatePresence>
  );
};

export default HeroSwitcherModal;
