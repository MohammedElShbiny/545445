/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef } from 'react';
import { 
  Calculator, 
  History as HistoryIcon, 
  Trophy, 
  Search, 
  Settings, 
  Globe, 
  Plus,
  Minus,
  Apple,
  Utensils,
  Moon,
  Camera,
  User,
  CheckCircle2,
  Lightbulb,
  Heart,
  Trash2,
  Save,
  Sparkles,
  Loader2,
  X
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { foodDatabase, FoodItem } from './data/foods';
import { estimateCarbs, CarbEstimation } from './services/geminiService';
import { translations, languages, LanguageCode } from './translations';

type MealType = 'breakfast' | 'lunch' | 'dinner';

interface MealItem {
  id: string;
  name: string;
  carbsPer100g: number;
  weight: number;
  unit: string;
}

interface HistoryEntry {
  id: string;
  date: string;
  meal: MealType;
  carbs: number;
  insulin: number;
  items: MealItem[];
}

const ADVICES = [
  "اشرب الكثير من الماء للمساعدة في تنظيم مستويات السكر.",
  "المشي لمدة 15 دقيقة بعد الوجبات يساعد بشكل كبير.",
  "تأكد من فحص السكر بانتظام يا بطل!",
  "الألياف الموجودة في الخضروات تبطئ امتصاص السكر.",
  "النوم الجيد يساعد جسمك على استخدام الأنسولين بشكل أفضل.",
  "دائماً احمل معك مصدراً سريعاً للسكر لحالات الهبوط.",
];

const ENCOURAGEMENTS = [
  "أنت أقوى من السكري يا بطل!",
  "يوم جديد، قوة جديدة، أنت مذهل!",
  "إدارتك لصحتك هي بطولتك الحقيقية.",
  "فخورون بك وبانضباطك يا بطل الأبطال.",
  "كل خطوة صغيرة هي انتصار كبير.",
];

export default function App() {
  // User State
  const [userName, setUserName] = useState('');
  const [userImage, setUserImage] = useState<string | null>(null);
  const [isOnboarded, setIsOnboarded] = useState(false);
  const [language, setLanguage] = useState<LanguageCode>('ar');
  const [showLangModal, setShowLangModal] = useState(false);
  
  // App State
  const [icRatio, setIcRatio] = useState(10);
  const [activeTab, setActiveTab] = useState('calculator');
  const [meal, setMeal] = useState<MealType>('breakfast');
  const [currentMealItems, setCurrentMealItems] = useState<MealItem[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [history, setHistory] = useState<HistoryEntry[]>([]);
  const [isAiLoading, setIsAiLoading] = useState(false);
  const [isPdfLoading, setIsPdfLoading] = useState(false);

  // Custom Food Form
  const [showCustomForm, setShowCustomForm] = useState(false);
  const [customName, setCustomName] = useState('');
  const [customCarbs, setCustomCarbs] = useState<number>(0);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const pdfInputRef = useRef<HTMLInputElement>(null);
  const t = translations[language];
  const isRtl = language === 'ar' || language === 'ur' || language === 'fa';

  // Load Data
  useEffect(() => {
    const savedName = localStorage.getItem('hero_name');
    const savedImage = localStorage.getItem('hero_image');
    const savedHistory = localStorage.getItem('hero_history');
    const savedIc = localStorage.getItem('hero_ic');
    const savedLang = localStorage.getItem('hero_lang') as LanguageCode;

    if (savedName) {
      setUserName(savedName);
      setIsOnboarded(true);
    }
    if (savedImage) setUserImage(savedImage);
    if (savedHistory) setHistory(JSON.parse(savedHistory));
    if (savedIc) setIcRatio(Number(savedIc));
    if (savedLang) setLanguage(savedLang);
  }, []);

  // Save State
  useEffect(() => {
    localStorage.setItem('hero_ic', icRatio.toString());
    localStorage.setItem('hero_lang', language);
  }, [icRatio, language]);

  // Translate meal items and history when language changes
  useEffect(() => {
    const translateAll = async () => {
      // Translate current meal items
      if (currentMealItems.length > 0) {
        const names = currentMealItems.map(item => item.name);
        const translatedNames = await import('./services/geminiService').then(m => m.translateFoodNames(names, languages[language].name));
        setCurrentMealItems(prev => prev.map((item, i) => ({ ...item, name: translatedNames[i] })));
      }

      // Translate history items
      if (history.length > 0) {
        const allHistoryNames = history.flatMap(entry => entry.items.map(item => item.name));
        if (allHistoryNames.length > 0) {
          const translatedHistoryNames = await import('./services/geminiService').then(m => m.translateFoodNames(allHistoryNames, languages[language].name));
          let nameIdx = 0;
          setHistory(prev => prev.map(entry => ({
            ...entry,
            items: entry.items.map(item => ({ ...item, name: translatedHistoryNames[nameIdx++] }))
          })));
        }
      }
    };
    translateAll();
  }, [language]);

  const totalCarbs = Number(currentMealItems.reduce((acc, item) => acc + (item.carbsPer100g * item.weight) / 100, 0).toFixed(1));
  const insulinDose = Number((totalCarbs / icRatio).toFixed(1));

  const handleOnboarding = () => {
    if (userName.trim()) {
      localStorage.setItem('hero_name', userName);
      if (userImage) localStorage.setItem('hero_image', userImage);
      setIsOnboarded(true);
    }
  };

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setUserImage(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const addFoodToMeal = (name: string, carbsPer100g: number, unit: string = "100g", weight: number = 100) => {
    const newItem: MealItem = {
      id: Date.now().toString(),
      name,
      carbsPer100g,
      weight,
      unit
    };
    setCurrentMealItems([...currentMealItems, newItem]);
    setSearchQuery('');
    setShowCustomForm(false);
    setCustomName('');
    setCustomCarbs(0);
  };

  const updateItemWeight = (id: string, weight: number) => {
    setCurrentMealItems(currentMealItems.map(item => item.id === id ? { ...item, weight } : item));
  };

  const updateItemCarbs = (id: string, carbsPer100g: number) => {
    setCurrentMealItems(currentMealItems.map(item => item.id === id ? { ...item, carbsPer100g } : item));
  };

  const removeFoodFromMeal = (id: string) => {
    setCurrentMealItems(currentMealItems.filter(item => item.id !== id));
  };

  const handleAiSearch = async (query: string = searchQuery) => {
    if (!query.trim()) return;
    setIsAiLoading(true);
    const result = await import('./services/geminiService').then(m => m.estimateCarbs(query));
    setIsAiLoading(false);
    if (result) {
      if (showCustomForm) {
        setCustomName(result.foodName);
        setCustomCarbs(result.carbs);
      } else {
        addFoodToMeal(result.foodName, result.carbs, result.unit);
      }
    } else {
      alert(language === 'ar' ? "عذراً، لم أستطع تقدير الكربوهيدرات. حاول مرة أخرى." : "Sorry, couldn't estimate carbs. Try again.");
    }
  };

  const handlePdfUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setIsPdfLoading(true);
      const reader = new FileReader();
      reader.onloadend = async () => {
        const base64 = (reader.result as string).split(',')[1];
        const foods = await import('./services/geminiService').then(m => m.analyzeFoodPdf(base64));
        foods.forEach(f => addFoodToMeal(f.name, f.carbsPer100g));
        setIsPdfLoading(false);
      };
      reader.readAsDataURL(file);
    }
  };

  const saveToHistory = () => {
    if (totalCarbs === 0) return;
    const newEntry: HistoryEntry = {
      id: Date.now().toString(),
      date: new Date().toLocaleString(language === 'ar' ? 'ar-EG' : 'en-US'),
      meal,
      carbs: totalCarbs,
      insulin: insulinDose,
      items: [...currentMealItems]
    };
    const updatedHistory = [newEntry, ...history];
    setHistory(updatedHistory);
    localStorage.setItem('hero_history', JSON.stringify(updatedHistory));
    setCurrentMealItems([]);
    alert(language === 'ar' ? 'تم حفظ السجل يا بطل!' : 'Saved to history, Hero!');
  };

  const deleteHistoryItem = (id: string) => {
    const updatedHistory = history.filter(item => item.id !== id);
    setHistory(updatedHistory);
    localStorage.setItem('hero_history', JSON.stringify(updatedHistory));
  };

  const filteredFoods = foodDatabase.filter(food => 
    food.name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  if (!isOnboarded) {
    return (
      <div className="min-h-screen bg-[#f0f2f5] flex items-center justify-center p-6 font-sans" dir={isRtl ? "rtl" : "ltr"}>
        <motion.div 
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          className="neumorphic-card w-full max-w-md p-8 text-center space-y-8"
        >
          <div className="space-y-2">
            <h1 className="text-3xl font-black text-emerald-600">{t.onboardingTitle}</h1>
            <p className="text-gray-500">{t.onboardingDesc}</p>
          </div>

          <div className="relative inline-block">
            <div 
              onClick={() => fileInputRef.current?.click()}
              className="w-32 h-32 rounded-full neumorphic-button flex items-center justify-center overflow-hidden cursor-pointer group"
            >
              {userImage ? (
                <img src={userImage} alt="Hero" className="w-full h-full object-cover" />
              ) : (
                <User className="w-12 h-12 text-gray-300 group-hover:text-emerald-500 transition-colors" />
              )}
              <div className="absolute bottom-0 right-0 bg-emerald-500 p-2 rounded-full text-white shadow-lg">
                <Camera className="w-4 h-4" />
              </div>
            </div>
            <input type="file" ref={fileInputRef} onChange={handleImageUpload} className="hidden" accept="image/*" />
          </div>

          <div className="space-y-4">
            <div className={isRtl ? "text-right" : "text-left"}>
              <label className="block text-sm font-bold text-gray-600 mb-2 mx-2">{t.heroNameLabel}</label>
              <input 
                type="text" 
                value={userName}
                onChange={(e) => setUserName(e.target.value)}
                placeholder="..."
                className="w-full py-4 px-6 rounded-2xl neumorphic-inset border-none outline-none text-lg font-medium text-center"
              />
            </div>
            
            <button 
              onClick={handleOnboarding}
              disabled={!userName.trim()}
              className={`w-full py-4 rounded-2xl font-bold text-lg shadow-lg transition-all ${userName.trim() ? 'bg-emerald-500 text-white hover:bg-emerald-600 active:scale-95' : 'bg-gray-200 text-gray-400 cursor-not-allowed'}`}
            >
              {t.startBtn}
            </button>
          </div>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="min-h-screen font-sans pb-44 bg-[#f0f2f5]" dir={isRtl ? "rtl" : "ltr"}>
      {/* Curved Header */}
      <header className="relative bg-emerald-500 text-white pt-12 pb-28 rounded-b-[60px] shadow-xl overflow-hidden">
        <div className="absolute top-0 right-0 w-96 h-96 bg-white/10 rounded-full -mr-48 -mt-48 blur-3xl" />
        <div className="absolute bottom-0 left-0 w-80 h-80 bg-emerald-400/20 rounded-full -ml-32 -mb-32 blur-2xl" />
        
        <div className="container mx-auto px-6 flex justify-between items-center relative z-10">
          <div className="flex items-center gap-4">
            <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-3xl bg-white/20 p-1 border border-white/30 backdrop-blur-md overflow-hidden shadow-inner">
              {userImage ? (
                <img src={userImage} alt={userName} className="w-full h-full object-cover rounded-2xl" />
              ) : (
                <div className="w-full h-full flex items-center justify-center bg-white/10 rounded-2xl">
                  <User className="w-10 h-10" />
                </div>
              )}
            </div>
            <div>
              <h1 className="text-2xl sm:text-3xl font-black tracking-tight">{userName}</h1>
              <div className="flex items-center gap-1 text-emerald-100 text-sm font-medium">
                <Trophy className="w-4 h-4" />
                <span>{t.hero}</span>
              </div>
            </div>
          </div>
          
            <div className="flex items-center gap-3">
              <button 
                onClick={() => pdfInputRef.current?.click()}
                className="w-14 h-14 rounded-2xl bg-white/20 flex items-center justify-center border border-white/30 hover:bg-white/30 transition-all active:scale-90 shadow-lg"
                title={t.uploadPdf}
              >
                {isPdfLoading ? <Loader2 className="w-7 h-7 animate-spin" /> : <Save className="w-7 h-7" />}
              </button>
              <input type="file" ref={pdfInputRef} onChange={handlePdfUpload} className="hidden" accept="application/pdf" />
              
              <button 
                onClick={() => setShowLangModal(true)}
                className="w-14 h-14 rounded-2xl bg-white/20 flex items-center justify-center border border-white/30 hover:bg-white/30 transition-all active:scale-90 shadow-lg"
              >
                <Globe className="w-7 h-7" />
                <span className="absolute -top-1 -right-1 bg-white text-emerald-600 text-[10px] font-black px-1.5 py-0.5 rounded-lg uppercase shadow-sm">
                  {language}
                </span>
              </button>
            </div>
        </div>
      </header>

      {/* Main Navigation */}
      <div className="container mx-auto px-6 -mt-12 relative z-20">
        <div className="neumorphic-card p-2 flex gap-2 max-w-2xl mx-auto">
          {[
            { id: 'calculator', label: t.calculator, icon: Calculator },
            { id: 'log', label: t.log, icon: HistoryIcon },
            { id: 'hero', label: t.heroCorner, icon: Trophy },
          ].map((tab) => (
            <button 
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`flex-1 flex flex-col sm:flex-row items-center justify-center gap-2 py-4 rounded-2xl transition-all ${activeTab === tab.id ? 'neumorphic-button-active text-emerald-600 font-bold' : 'text-gray-500 hover:bg-gray-50'}`}
            >
              <tab.icon className="w-5 h-5" />
              <span className="text-xs sm:text-base font-bold">{tab.label}</span>
            </button>
          ))}
        </div>
      </div>

      <main className="container mx-auto px-6 mt-12 max-w-4xl">
        <AnimatePresence mode="wait">
          {activeTab === 'calculator' && (
            <motion.div 
              key="calc"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="space-y-10"
            >
              {/* I:C Ratio Settings */}
              <section>
                <div className="flex justify-between items-center mb-4 px-2">
                  <h2 className="text-lg font-bold text-gray-700">{t.icRatio}</h2>
                  <Settings className="w-5 h-5 text-gray-400" />
                </div>
                <div className="neumorphic-card p-6 flex flex-col sm:flex-row items-center justify-between gap-6">
                  <div className="flex items-center gap-4 w-full sm:w-auto">
                    <div className="w-14 h-14 rounded-2xl bg-emerald-100 flex items-center justify-center shadow-inner">
                      <span className="text-emerald-600 font-black text-xl">I:C</span>
                    </div>
                    <div>
                      <p className="text-base text-gray-700 font-bold">{t.icRatio}</p>
                      <p className="text-xs text-gray-400 max-w-[200px]">{t.icDesc}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-6">
                    <button 
                      onClick={() => setIcRatio(Math.max(1, icRatio - 1))}
                      className="w-12 h-12 rounded-full neumorphic-button flex items-center justify-center text-emerald-600"
                    >
                      <Minus className="w-6 h-6" />
                    </button>
                    <span className="text-4xl font-black text-gray-800 w-16 text-center">{icRatio}</span>
                    <button 
                      onClick={() => setIcRatio(icRatio + 1)}
                      className="w-12 h-12 rounded-full neumorphic-button flex items-center justify-center text-emerald-600"
                    >
                      <Plus className="w-6 h-6" />
                    </button>
                  </div>
                </div>
              </section>

              {/* Meal Selection */}
              <section>
                <h2 className="text-lg font-bold text-gray-700 mb-4 px-2">{language === 'ar' ? 'اختر الوجبة' : 'Select Meal'}</h2>
                <div className="flex gap-4">
                  {[
                    { id: 'breakfast', label: t.breakfast, icon: Apple },
                    { id: 'lunch', label: t.lunch, icon: Utensils },
                    { id: 'dinner', label: t.dinner, icon: Moon },
                  ].map((item) => (
                    <button
                      key={item.id}
                      onClick={() => setMeal(item.id as MealType)}
                      className={`flex-1 py-5 rounded-[32px] flex flex-col items-center gap-2 transition-all ${meal === item.id ? 'neumorphic-button-active border-2 border-emerald-500/20' : 'neumorphic-card hover:bg-gray-50'}`}
                    >
                      <item.icon className={`w-7 h-7 ${meal === item.id ? 'text-emerald-600' : 'text-gray-400'}`} />
                      <span className={`text-sm font-black ${meal === item.id ? 'text-emerald-700' : 'text-gray-500'}`}>{item.label}</span>
                    </button>
                  ))}
                </div>
              </section>

              {/* Food Search & AI */}
              <section className="space-y-6">
                <div className="relative">
                  <div className="flex justify-between items-center mb-2 mx-2">
                    <label className="block text-sm font-bold text-gray-600">{t.searchPlaceholder}</label>
                    <button 
                      onClick={() => pdfInputRef.current?.click()}
                      className="flex items-center gap-2 text-xs font-bold text-emerald-600 hover:text-emerald-700 transition-colors"
                    >
                      <Save className="w-4 h-4" />
                      {t.uploadPdf}
                    </button>
                    <input type="file" ref={pdfInputRef} onChange={handlePdfUpload} className="hidden" accept="application/pdf" />
                  </div>
                  <div className="flex gap-3">
                    <div className="relative flex-1">
                      <input 
                        type="text" 
                        placeholder={t.searchPlaceholder}
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        className="w-full py-5 pr-12 pl-4 rounded-2xl neumorphic-inset border-none outline-none text-lg font-medium"
                      />
                      <Search className={`absolute ${isRtl ? 'right-4' : 'left-4'} top-1/2 -translate-y-1/2 text-gray-400 w-5 h-5`} />
                    </div>
                    <button 
                      onClick={handleAiSearch}
                      disabled={isAiLoading || !searchQuery.trim()}
                      className="w-16 h-16 rounded-2xl bg-indigo-500 text-white flex items-center justify-center shadow-lg hover:bg-indigo-600 transition-all active:scale-90 disabled:opacity-50 disabled:cursor-not-allowed"
                      title={t.aiSearch}
                    >
                      {isAiLoading ? <Loader2 className="w-7 h-7 animate-spin" /> : <Sparkles className="w-7 h-7" />}
                    </button>
                  </div>
                  
                  {searchQuery && !isAiLoading && (
                    <motion.div 
                      initial={{ opacity: 0, y: -10 }}
                      animate={{ opacity: 1, y: 0 }}
                      className="absolute z-30 w-full mt-2 max-h-72 overflow-y-auto neumorphic-card p-3 space-y-2 shadow-2xl"
                    >
                      {filteredFoods.length > 0 ? (
                        filteredFoods.map((food, idx) => (
                          <button
                            key={idx}
                            onClick={() => addFoodToMeal(food.name, food.carbs, food.unit)}
                            className="w-full text-right px-5 py-4 rounded-2xl hover:bg-emerald-50 transition-colors flex justify-between items-center group"
                          >
                            <div className="flex items-center gap-3">
                              <Plus className="w-5 h-5 text-emerald-500 opacity-0 group-hover:opacity-100 transition-opacity" />
                              <span className="font-bold text-gray-700">{food.name}</span>
                            </div>
                            <span className="text-sm text-emerald-600 font-black bg-emerald-100 px-3 py-1 rounded-full">{food.carbs} {t.grams}</span>
                          </button>
                        ))
                      ) : (
                        <div className="p-6 text-center space-y-4">
                          <p className="text-gray-400 font-medium">
                            {language === 'ar' ? 'لم نجد هذا الطعام.. جرب البحث الذكي!' : 'Not found.. Try AI Search!'}
                          </p>
                          <button 
                            onClick={() => {
                              setCustomName(searchQuery);
                              setShowCustomForm(true);
                            }}
                            className="w-full py-3 rounded-xl bg-emerald-100 text-emerald-700 font-bold hover:bg-emerald-200 transition-colors flex items-center justify-center gap-2"
                          >
                            <Plus className="w-4 h-4" />
                            {t.customFood}
                          </button>
                        </div>
                      )}
                    </motion.div>
                  )}
                </div>

                {/* Custom Food Form Modal */}
                <AnimatePresence>
                  {showCustomForm && (
                    <motion.div 
                      initial={{ opacity: 0, scale: 0.9 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={{ opacity: 0, scale: 0.9 }}
                      className="neumorphic-card p-6 space-y-4 border-2 border-emerald-500/20"
                    >
                      <div className="flex justify-between items-center">
                        <h3 className="font-black text-gray-700">{t.customFood}</h3>
                        <button onClick={() => setShowCustomForm(false)} className="text-gray-400"><X className="w-5 h-5" /></button>
                      </div>
                      <div className="space-y-4">
                        <div className="flex gap-2">
                          <input 
                            type="text" 
                            placeholder={t.foodName}
                            value={customName}
                            onChange={(e) => setCustomName(e.target.value)}
                            className="flex-1 py-3 px-4 rounded-xl neumorphic-inset border-none outline-none"
                          />
                          <button 
                            onClick={() => handleAiSearch(customName)}
                            className="p-3 bg-indigo-500 text-white rounded-xl shadow-lg"
                          >
                            <Sparkles className="w-5 h-5" />
                          </button>
                        </div>
                        <input 
                          type="number" 
                          placeholder={t.carbsPer100}
                          value={customCarbs || ''}
                          onChange={(e) => setCustomCarbs(parseFloat(e.target.value) || 0)}
                          className="w-full py-3 px-4 rounded-xl neumorphic-inset border-none outline-none"
                        />
                        <button 
                          onClick={() => addFoodToMeal(customName, customCarbs)}
                          className="w-full py-3 bg-emerald-500 text-white rounded-xl font-bold shadow-lg"
                        >
                          {t.addFood}
                        </button>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>

                {/* Meal List (Basket) */}
                <div className="space-y-4">
                  <div className="flex justify-between items-center px-2">
                    <h3 className="text-lg font-black text-gray-700">{t.mealList}</h3>
                    <span className="bg-emerald-100 text-emerald-700 px-3 py-1 rounded-full text-xs font-black">{currentMealItems.length} {language === 'ar' ? 'أصناف' : 'items'}</span>
                  </div>
                  
                  <div className="neumorphic-card p-4 min-h-[120px] space-y-4">
                    {currentMealItems.length > 0 ? (
                      currentMealItems.map((item) => (
                        <motion.div 
                          key={item.id}
                          initial={{ opacity: 0, x: -10 }}
                          animate={{ opacity: 1, x: 0 }}
                          className="flex flex-col gap-3 bg-white/50 p-4 rounded-2xl shadow-sm border border-gray-100"
                        >
                          <div className="flex items-center justify-between">
                            <div className="flex items-center gap-3">
                              <div className="w-10 h-10 rounded-xl bg-emerald-50 flex items-center justify-center text-emerald-600 font-black">
                                {((item.carbsPer100g * item.weight) / 100).toFixed(1)}
                              </div>
                              <div>
                                <p className="font-bold text-gray-800 text-sm">{item.name}</p>
                                <p className="text-[10px] text-gray-400">{item.unit}</p>
                              </div>
                            </div>
                            <button 
                              onClick={() => removeFoodFromMeal(item.id)}
                              className="p-2 text-gray-300 hover:text-red-500 transition-colors"
                            >
                              <X className="w-4 h-4" />
                            </button>
                          </div>
                          <div className="flex gap-3">
                            <div className="flex-1">
                              <label className="text-[10px] font-bold text-gray-400 block mb-1">{t.weight}</label>
                              <input 
                                type="number" 
                                value={item.weight}
                                onChange={(e) => updateItemWeight(item.id, parseFloat(e.target.value) || 0)}
                                className="w-full py-2 px-3 rounded-lg neumorphic-inset text-xs font-bold border-none outline-none"
                              />
                            </div>
                            <div className="flex-1">
                              <label className="text-[10px] font-bold text-gray-400 block mb-1">{t.carbsPer100}</label>
                              <input 
                                type="number" 
                                value={item.carbsPer100g}
                                onChange={(e) => updateItemCarbs(item.id, parseFloat(e.target.value) || 0)}
                                className="w-full py-2 px-3 rounded-lg neumorphic-inset text-xs font-bold border-none outline-none"
                              />
                            </div>
                          </div>
                        </motion.div>
                      ))
                    ) : (
                      <div className="h-full flex flex-col items-center justify-center py-8 text-gray-300 space-y-2">
                        <Utensils className="w-10 h-10 opacity-20" />
                        <p className="text-sm font-medium">{language === 'ar' ? 'أضف أطعمة لبدء الحساب' : 'Add foods to start calculating'}</p>
                      </div>
                    )}
                  </div>
                </div>

                <div className="relative">
                  <div className="flex justify-between items-center mb-2 mx-2">
                    <label className="block text-sm font-bold text-gray-600">{t.amountOrWeight}</label>
                    <button 
                      onClick={() => setCurrentMealItems([])}
                      className="text-xs font-bold text-red-500 hover:text-red-600 transition-colors flex items-center gap-1"
                    >
                      <Trash2 className="w-3 h-3" />
                      {language === 'ar' ? 'مسح القائمة' : 'Clear List'}
                    </button>
                  </div>
                  <div className="flex items-center gap-4">
                    <div className="flex-1 py-5 px-6 rounded-3xl neumorphic-inset text-3xl font-black text-emerald-600 text-center shadow-inner">
                      {totalCarbs} <span className="text-sm font-bold text-emerald-400">{t.grams}</span>
                    </div>
                    <button 
                      onClick={saveToHistory}
                      disabled={totalCarbs === 0}
                      className={`w-20 h-20 rounded-3xl flex items-center justify-center shadow-xl transition-all active:scale-90 ${totalCarbs > 0 ? 'bg-emerald-500 text-white hover:bg-emerald-600' : 'bg-gray-200 text-gray-400 cursor-not-allowed'}`}
                    >
                      <Save className="w-8 h-8" />
                    </button>
                  </div>
                </div>
              </section>
            </motion.div>
          )}

          {activeTab === 'log' && (
            <motion.div 
              key="log"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              className="space-y-6"
            >
              <div className="flex justify-between items-center px-2">
                <h2 className="text-2xl font-black text-gray-700">{t.log}</h2>
                <div className="text-sm text-gray-400 font-bold">{history.length} {language === 'ar' ? 'سجلات' : 'entries'}</div>
              </div>

              {history.length > 0 ? (
                <div className="space-y-4">
                  {history.map((entry) => (
                    <div key={entry.id} className="neumorphic-card p-6 flex flex-col sm:flex-row items-center justify-between gap-4 group">
                      <div className="flex items-center gap-5 w-full sm:w-auto">
                        <div className={`w-14 h-14 rounded-2xl flex items-center justify-center shadow-inner ${
                          entry.meal === 'breakfast' ? 'bg-orange-100 text-orange-600' :
                          entry.meal === 'lunch' ? 'bg-emerald-100 text-emerald-600' :
                          'bg-indigo-100 text-indigo-600'
                        }`}>
                          {entry.meal === 'breakfast' ? <Apple className="w-7 h-7" /> :
                           entry.meal === 'lunch' ? <Utensils className="w-7 h-7" /> :
                           <Moon className="w-7 h-7" />}
                        </div>
                        <div className="flex-1">
                          <p className="text-lg font-black text-gray-800">{entry.carbs} {t.grams}</p>
                          <p className="text-xs text-gray-400 font-medium">{entry.date}</p>
                          <div className="flex flex-wrap gap-1 mt-2">
                            {entry.items?.map((item, i) => (
                              <span key={i} className="text-[10px] bg-gray-100 text-gray-500 px-2 py-0.5 rounded-full">{item.name}</span>
                            ))}
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center justify-between w-full sm:w-auto sm:gap-6 border-t sm:border-t-0 pt-4 sm:pt-0">
                        <div className={isRtl ? "text-left" : "text-right"}>
                          <p className="text-2xl font-black text-emerald-600">{entry.insulin} {t.units}</p>
                          <p className="text-[10px] text-gray-400 uppercase font-black tracking-wider">{t.insulinDose}</p>
                        </div>
                        <button 
                          onClick={() => deleteHistoryItem(entry.id)}
                          className="p-3 text-gray-300 hover:text-red-500 transition-colors hover:bg-red-50 rounded-xl"
                        >
                          <Trash2 className="w-6 h-6" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="neumorphic-card p-16 text-center space-y-6">
                  <div className="w-24 h-24 bg-gray-100 rounded-full flex items-center justify-center mx-auto shadow-inner">
                    <HistoryIcon className="w-12 h-12 text-gray-300" />
                  </div>
                  <p className="text-gray-400 font-bold text-lg">{language === 'ar' ? 'لا يوجد سجلات بعد.. ابدأ بحساب وجبتك الأولى!' : 'No entries yet.. Start your first meal!'}</p>
                </div>
              )}
            </motion.div>
          )}

          {activeTab === 'hero' && (
            <motion.div 
              key="hero"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              className="space-y-10"
            >
              {/* Encouragement Card */}
              <div className="bg-gradient-to-br from-emerald-500 to-emerald-700 rounded-[40px] p-10 text-white shadow-2xl relative overflow-hidden">
                <div className="absolute top-0 right-0 w-48 h-48 bg-white/10 rounded-full -mr-24 -mt-24 blur-3xl" />
                <div className="absolute bottom-0 left-0 w-32 h-32 bg-emerald-400/20 rounded-full -ml-16 -mb-16 blur-2xl" />
                <div className="relative z-10 space-y-6">
                  <div className="w-14 h-14 bg-white/20 rounded-2xl flex items-center justify-center backdrop-blur-md shadow-lg">
                    <Heart className="w-7 h-7 fill-white" />
                  </div>
                  <h2 className="text-3xl font-black">{language === 'ar' ? `كلمة لك يا ${userName}` : `A word for you, ${userName}`}</h2>
                  <p className="text-emerald-50 text-xl leading-relaxed italic font-medium">
                    "{ENCOURAGEMENTS[Math.floor(Math.random() * ENCOURAGEMENTS.length)]}"
                  </p>
                </div>
              </div>

              {/* Daily Advices */}
              <section className="space-y-6">
                <h3 className="text-xl font-black text-gray-700 px-2 flex items-center gap-3">
                  <div className="p-2 bg-yellow-100 rounded-xl">
                    <Lightbulb className="w-6 h-6 text-yellow-500" />
                  </div>
                  <span>{language === 'ar' ? 'نصائح البطل اليومية' : 'Daily Hero Advices'}</span>
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {ADVICES.map((advice, idx) => (
                    <div key={idx} className="neumorphic-card p-6 flex items-start gap-4 hover:scale-[1.02] transition-transform">
                      <div className="w-10 h-10 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center flex-shrink-0 mt-1 shadow-sm">
                        <CheckCircle2 className="w-6 h-6" />
                      </div>
                      <p className="text-gray-600 font-bold leading-relaxed text-sm sm:text-base">{advice}</p>
                    </div>
                  ))}
                </div>
              </section>

              {/* Stats Summary */}
              <section className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                <div className="neumorphic-card p-8 text-center space-y-3">
                  <p className="text-xs text-gray-400 font-black uppercase tracking-widest">{t.totalCarbs}</p>
                  <p className="text-5xl font-black text-emerald-600">
                    {history.reduce((acc, curr) => acc + curr.carbs, 0)}
                  </p>
                  <p className="text-xs text-gray-400 font-bold">{t.grams} {language === 'ar' ? 'مسجل' : 'recorded'}</p>
                </div>
                <div className="neumorphic-card p-8 text-center space-y-3">
                  <p className="text-xs text-gray-400 font-black uppercase tracking-widest">{t.insulinDose}</p>
                  <p className="text-5xl font-black text-indigo-600">
                    {history.reduce((acc, curr) => acc + curr.insulin, 0).toFixed(1)}
                  </p>
                  <p className="text-xs text-gray-400 font-bold">{t.units} {language === 'ar' ? 'مسجلة' : 'recorded'}</p>
                </div>
              </section>
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      {/* Language Modal */}
      <AnimatePresence>
        {showLangModal && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-6 backdrop-blur-sm bg-black/20">
            <motion.div 
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 20 }}
              className="neumorphic-card w-full max-w-2xl p-8 max-h-[80vh] overflow-y-auto"
            >
              <div className="flex justify-between items-center mb-8">
                <h2 className="text-2xl font-black text-gray-800">Select Language</h2>
                <button onClick={() => setShowLangModal(false)} className="p-2 hover:bg-gray-100 rounded-full transition-colors">
                  <X className="w-6 h-6 text-gray-400" />
                </button>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
                {(Object.keys(languages) as LanguageCode[]).map((code) => (
                  <button
                    key={code}
                    onClick={() => {
                      setLanguage(code);
                      setShowLangModal(false);
                    }}
                    className={`p-4 rounded-2xl text-center transition-all ${language === code ? 'neumorphic-button-active text-emerald-600 font-black' : 'neumorphic-card hover:bg-gray-50'}`}
                  >
                    <p className="text-lg">{languages[code].nativeName}</p>
                    <p className="text-[10px] text-gray-400 uppercase font-bold">{languages[code].name}</p>
                  </button>
                ))}
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Result Bar */}
      <footer className="fixed bottom-0 left-0 right-0 p-6 z-50">
        <div className="container mx-auto max-w-4xl">
          <motion.div 
            initial={{ y: 100 }}
            animate={{ y: 0 }}
            className="bg-emerald-600 text-white rounded-[40px] p-6 sm:p-8 shadow-2xl flex items-center justify-between relative overflow-hidden border border-white/10"
          >
            <div className="absolute top-0 right-0 w-40 h-40 bg-white/10 rounded-full -mr-20 -mt-20 blur-3xl" />
            
            <div className="flex flex-col gap-1 relative z-10">
              <span className="text-emerald-100 text-xs sm:text-sm font-bold uppercase tracking-wider">{t.totalCarbs}</span>
              <div className="flex items-baseline gap-1">
                <span className="text-3xl sm:text-4xl font-black">{totalCarbs}</span>
                <span className="text-emerald-200 text-sm font-bold">{t.grams}</span>
              </div>
            </div>

            <div className="h-16 w-px bg-white/20 mx-4" />

            <div className="flex flex-col items-end gap-1 relative z-10">
              <span className="text-emerald-100 text-xs sm:text-sm font-bold uppercase tracking-wider">{t.insulinDose}</span>
              <div className="flex items-baseline gap-2">
                <span className="text-4xl sm:text-5xl font-black">{insulinDose}</span>
                <span className="text-emerald-200 text-sm font-black">{t.units}</span>
              </div>
            </div>
          </motion.div>
        </div>
      </footer>
    </div>
  );
}
