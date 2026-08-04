import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Mic, 
  MicOff, 
  Volume2, 
  VolumeX, 
  Sparkles, 
  X, 
  Check, 
  RefreshCw, 
  Radio, 
  Utensils, 
  Flame, 
  Syringe, 
  ShieldCheck,
  Send
} from 'lucide-react';
import { parseMealVoiceQuery, VoiceMealAnalysis } from '../services/geminiService';

interface HeroVoiceAssistantProps {
  isOpen: boolean;
  onClose: () => void;
  language: 'ar' | 'en';
  activeMeal: 'breakfast' | 'lunch' | 'dinner' | 'snack';
  mealRatios: {
    breakfast: number;
    lunch: number;
    dinner: number;
    snack: number;
  };
  onLogMealItems: (items: Array<{ name: string; weight: number; carbsPer100g: number }>, mealType: string) => void;
}

export const HeroVoiceAssistant: React.FC<HeroVoiceAssistantProps> = ({
  isOpen,
  onClose,
  language,
  activeMeal,
  mealRatios,
  onLogMealItems
}) => {
  const [isListening, setIsListening] = useState(false);
  const [transcript, setTranscript] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);
  const [analysisResult, setAnalysisResult] = useState<VoiceMealAnalysis | null>(null);
  const [assistantState, setAssistantState] = useState<'idle' | 'greeting' | 'listening' | 'analyzing' | 'result'>('idle');
  const [speechMuted, setSpeechMuted] = useState(false);
  const [selectedMeal, setSelectedMeal] = useState<'breakfast' | 'lunch' | 'dinner' | 'snack'>(activeMeal);
  const [wakeWordEnabled, setWakeWordEnabled] = useState(true);
  const [micPermissionDenied, setMicPermissionDenied] = useState(false);

  const recognitionRef = useRef<any>(null);
  const wakeWordRecognitionRef = useRef<any>(null);

  const currentRatio = mealRatios[selectedMeal] || 15;

  // Request Microphone Permission explicitly via Browser API
  const requestMicPermission = async (): Promise<boolean> => {
    try {
      if (navigator.mediaDevices && navigator.mediaDevices.getUserMedia) {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        // Stop audio tracks after obtaining permission
        stream.getTracks().forEach(track => track.stop());
        setMicPermissionDenied(false);
        return true;
      }
    } catch (err: any) {
      console.warn("Microphone permission requested but was denied or failed:", err);
      setMicPermissionDenied(true);
      return false;
    }
    return true;
  };

  // Text to Speech Helper
  const speakText = (text: string) => {
    if (speechMuted || !('speechSynthesis' in window)) return;
    try {
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = language === 'ar' ? 'ar-SA' : 'en-US';
      utterance.rate = 1.0;
      utterance.pitch = 1.0;
      window.speechSynthesis.speak(utterance);
    } catch (e) {
      console.warn('Speech synthesis error:', e);
    }
  };

  // Initialize Wake Word Listener in background when modal is opened or in app
  useEffect(() => {
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRecognition) return;

    try {
      const wakeRec = new SpeechRecognition();
      wakeRec.continuous = true;
      wakeRec.interimResults = true;
      wakeRec.lang = language === 'ar' ? 'ar-SA' : 'en-US';

      wakeRec.onresult = (event: any) => {
        for (let i = event.resultIndex; i < event.results.length; ++i) {
          const text = event.results[i][0].transcript.toLowerCase();
          if (text.includes('hero') || text.includes('بطل') || text.includes('يا بطل')) {
            if (!isOpen) {
              // Trigger assistant session
              startVoiceSession();
            }
          }
        }
      };

      wakeRec.onerror = () => {};
      if (wakeWordEnabled) {
        try {
          wakeRec.start();
        } catch (e) {}
      }
      wakeWordRecognitionRef.current = wakeRec;
    } catch (e) {}

    return () => {
      if (wakeWordRecognitionRef.current) {
        try {
          wakeWordRecognitionRef.current.stop();
        } catch (e) {}
      }
    };
  }, [language, wakeWordEnabled, isOpen]);

  // Start Voice Assistant Session
  const startVoiceSession = async () => {
    setAssistantState('greeting');
    setAnalysisResult(null);
    setTranscript('');

    const hasPermission = await requestMicPermission();

    const greetingMessage = language === 'ar' 
      ? 'أهلاً يا بطل! ما هي وجبتك اليوم؟' 
      : 'Hello Hero! What is your meal?';
    
    speakText(greetingMessage);

    // After greeting, start listening
    setTimeout(() => {
      startListening(hasPermission);
    }, 1800);
  };

  const startListening = async (alreadyCheckedMic: boolean = false) => {
    if (!alreadyCheckedMic) {
      const ok = await requestMicPermission();
      if (!ok) {
        setMicPermissionDenied(true);
      }
    }

    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRecognition) {
      setAssistantState('listening');
      return;
    }

    try {
      if (recognitionRef.current) {
        try { recognitionRef.current.stop(); } catch (e) {}
      }

      const rec = new SpeechRecognition();
      rec.continuous = false;
      rec.interimResults = true;
      rec.lang = language === 'ar' ? 'ar-SA' : 'en-US';

      rec.onstart = () => {
        setIsListening(true);
        setAssistantState('listening');
        setMicPermissionDenied(false);
      };

      rec.onresult = (event: any) => {
        let currentText = '';
        for (let i = event.resultIndex; i < event.results.length; ++i) {
          currentText += event.results[i][0].transcript;
        }
        setTranscript(currentText);
      };

      rec.onerror = (err: any) => {
        console.warn('Speech recognition error:', err);
        setIsListening(false);
        if (err?.error === 'not-allowed' || err?.error === 'service-not-allowed' || err?.isTrusted) {
          setMicPermissionDenied(true);
        }
      };

      rec.onend = () => {
        setIsListening(false);
      };

      rec.start();
      recognitionRef.current = rec;
    } catch (e) {
      console.warn('Could not start recognition:', e);
      setIsListening(false);
      setMicPermissionDenied(true);
    }
  };

  const stopListening = () => {
    if (recognitionRef.current) {
      try { recognitionRef.current.stop(); } catch (e) {}
    }
    setIsListening(false);
  };

  const handleProcessMealText = async (inputStr?: string) => {
    const textToProcess = (inputStr || transcript).trim();
    if (!textToProcess) return;

    stopListening();
    setAssistantState('analyzing');
    setIsProcessing(true);

    const result = await parseMealVoiceQuery(textToProcess, selectedMeal, currentRatio, language);
    
    setIsProcessing(false);
    setAnalysisResult(result);
    setAssistantState('result');

    // Speak out the calculated result
    speakText(result.spokenSummary);
  };

  const handleConfirmAndLog = () => {
    if (!analysisResult || analysisResult.items.length === 0) return;

    const formattedItems = analysisResult.items.map(item => ({
      name: item.name,
      weight: item.weightGrams || 100,
      carbsPer100g: item.carbsPer100g || (item.itemCarbs / (item.weightGrams || 100)) * 100
    }));

    onLogMealItems(formattedItems, selectedMeal);
    onClose();
  };

  if (!isOpen) return null;

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-[400] bg-gray-950/80 backdrop-blur-md flex items-center justify-center p-4 sm:p-6">
        <motion.div 
          initial={{ opacity: 0, scale: 0.9, y: 20 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.9, y: 20 }}
          className="bg-slate-900 border border-emerald-500/30 text-white rounded-3xl w-full max-w-lg overflow-hidden shadow-2xl flex flex-col relative max-h-[90vh]"
          dir={language === 'ar' ? 'rtl' : 'ltr'}
        >
          {/* Top Bar Header */}
          <div className="p-4 bg-slate-950 border-b border-slate-800 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="p-2.5 bg-emerald-500/20 text-emerald-400 rounded-2xl border border-emerald-500/30 flex items-center justify-center">
                <Sparkles size={20} className="animate-pulse text-emerald-400" />
              </div>
              <div>
                <h3 className="text-base font-black flex items-center gap-2">
                  <span>{language === 'ar' ? 'مساعد الهيرو الصوتي 🎙️' : 'Hero AI Voice Assistant 🎙️'}</span>
                </h3>
                <p className="text-[11px] font-bold text-emerald-400/90">
                  {language === 'ar' ? 'يتعرف على الوجبات ويحسب الأنسولين تلقائياً' : 'Parses meals & calculates insulin automatically'}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setSpeechMuted(!speechMuted)}
                className="p-2 text-slate-400 hover:text-white hover:bg-slate-800 rounded-xl transition-colors cursor-pointer"
                title={speechMuted ? 'Unmute Voice' : 'Mute Voice'}
              >
                {speechMuted ? <VolumeX size={18} /> : <Volume2 size={18} />}
              </button>
              <button
                type="button"
                onClick={onClose}
                className="p-2 text-slate-400 hover:text-white hover:bg-slate-800 rounded-xl transition-colors cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>
          </div>

          {/* Body Content */}
          <div className="p-6 space-y-6 max-h-[75vh] overflow-y-auto">
            
            {/* Microphone Permission Warning / Action Banner */}
            {micPermissionDenied && (
              <div className="p-4 rounded-2xl bg-amber-500/10 border border-amber-500/40 text-amber-200 text-xs space-y-3">
                <div className="flex items-start gap-3">
                  <div className="p-2 bg-amber-500/20 text-amber-300 rounded-xl shrink-0 mt-0.5">
                    <MicOff size={18} />
                  </div>
                  <div className="space-y-1">
                    <h5 className="font-black text-amber-300">
                      {language === 'ar' ? 'إذن الميكروفون مطلـوب 🎙️' : 'Microphone Permission Required 🎙️'}
                    </h5>
                    <p className="text-amber-200/90 leading-relaxed text-[11px]">
                      {language === 'ar' 
                        ? 'يرجى النقر على الزر أدناه للسماح بـإذن الصوت في المتصفح لاستخدام المساعد الصوتي.' 
                        : 'Please click the button below to grant browser microphone access for the voice assistant.'}
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={async () => {
                    const granted = await requestMicPermission();
                    if (granted) {
                      startVoiceSession();
                    }
                  }}
                  className="w-full py-2.5 px-4 bg-amber-400 hover:bg-amber-300 text-slate-950 font-black rounded-xl text-xs flex items-center justify-center gap-2 transition-all cursor-pointer shadow-md"
                >
                  <Mic size={16} />
                  <span>{language === 'ar' ? 'السماح بإذن الميكروفون الان 🎙️' : 'Grant Microphone Access Now 🎙️'}</span>
                </button>
              </div>
            )}

            {/* Meal Type Selection Tabs */}
            <div className="space-y-2">
              <label className="text-[11px] font-black text-slate-400 uppercase tracking-wider block">
                {language === 'ar' ? 'الوجبة المستهدفة والمعامل (I:C)' : 'Target Meal & Ratio (I:C)'}
              </label>
              <div className="grid grid-cols-4 gap-2">
                {[
                  { id: 'breakfast', labelAr: 'إفطار 🌅', labelEn: 'Breakfast 🌅', ratio: mealRatios.breakfast },
                  { id: 'lunch', labelAr: 'غداء ☀️', labelEn: 'Lunch ☀️', ratio: mealRatios.lunch },
                  { id: 'dinner', labelAr: 'عشاء 🌙', labelEn: 'Dinner 🌙', ratio: mealRatios.dinner },
                  { id: 'snack', labelAr: 'سناك 🍎', labelEn: 'Snack 🍎', ratio: mealRatios.snack },
                ].map(m => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setSelectedMeal(m.id as any)}
                    className={`p-2.5 rounded-2xl border text-center transition-all cursor-pointer ${
                      selectedMeal === m.id
                        ? 'bg-emerald-500 text-white border-emerald-400 font-black scale-[1.03]'
                        : 'bg-slate-800/80 text-slate-300 border-slate-700 hover:border-slate-500'
                    }`}
                  >
                    <div className="text-xs font-bold">{language === 'ar' ? m.labelAr : m.labelEn}</div>
                    <div className="text-[10px] opacity-90 font-mono">1:{m.ratio}</div>
                  </button>
                ))}
              </div>
            </div>

            {/* Assistant Status Stage */}
            <div className="flex flex-col items-center justify-center p-6 rounded-3xl bg-slate-950/60 border border-slate-800 space-y-4 text-center relative overflow-hidden">
              
              {/* Wave Animation Circle */}
              <div className="relative">
                {isListening && (
                  <motion.div 
                    animate={{ scale: [1, 1.4, 1], opacity: [0.6, 0.2, 0.6] }}
                    transition={{ repeat: Infinity, duration: 1.5 }}
                    className="absolute -inset-4 rounded-full bg-emerald-500/30 blur-md"
                  />
                )}
                
                <button
                  type="button"
                  onClick={isListening ? stopListening : startVoiceSession}
                  className={`w-20 h-20 rounded-full flex items-center justify-center transition-all cursor-pointer shadow-xl relative z-10 ${
                    isListening 
                      ? 'bg-red-500 text-white animate-pulse shadow-red-500/50' 
                      : 'bg-emerald-500 hover:bg-emerald-400 text-white shadow-emerald-500/40 hover:scale-105'
                  }`}
                >
                  {isListening ? <MicOff size={32} /> : <Mic size={32} />}
                </button>
              </div>

              {/* Status Message */}
              <div>
                <h4 className="text-lg font-black text-white">
                  {assistantState === 'greeting' && (language === 'ar' ? 'أهلاً يا بطل! ما هي وجبتك اليوم؟ 🍎' : 'Hello Hero! What is your meal? 🍎')}
                  {assistantState === 'listening' && (language === 'ar' ? 'تحدث الآن... أنا أستمع إليك 🎙️' : 'Listening... Speak your meal now 🎙️')}
                  {assistantState === 'analyzing' && (language === 'ar' ? 'جاري تحليل الوجبة وحساب الأنسولين... ⚡' : 'Analyzing meal & calculating insulin... ⚡')}
                  {assistantState === 'result' && (language === 'ar' ? 'تم حساب الكربوهيدرات والجرعة بنجاح! 🎯' : 'Carbs & Insulin computed! 🎯')}
                  {assistantState === 'idle' && (language === 'ar' ? 'اضغط على الميكروفون وقل وجبتك' : 'Tap the mic & speak your meal')}
                </h4>
                <p className="text-xs text-slate-400 mt-1 max-w-xs mx-auto">
                  {language === 'ar' 
                    ? 'مثال: "100 جرام تفاح و 46 جرام خبز أبيض"' 
                    : 'Example: "100 grams of apple and 46 grams of white bread"'}
                </p>
              </div>

              {/* Live Transcript / Input Field */}
              <div className="w-full space-y-2 pt-2">
                <div className="relative">
                  <input
                    type="text"
                    value={transcript}
                    onChange={(e) => setTranscript(e.target.value)}
                    placeholder={language === 'ar' ? 'سيظهر نص صوتك هنا أو اكتبه يدويًا...' : 'Your spoken text appears here or type manually...'}
                    className="w-full p-3.5 pr-11 bg-slate-900 border border-slate-700 rounded-2xl text-sm font-bold text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500"
                  />
                  <button
                    type="button"
                    onClick={() => handleProcessMealText()}
                    disabled={!transcript.trim() || isProcessing}
                    className="absolute right-2 top-2 p-2 bg-emerald-500 hover:bg-emerald-400 disabled:opacity-40 text-white rounded-xl transition-all cursor-pointer"
                  >
                    <Send size={16} />
                  </button>
                </div>
              </div>

            </div>

            {/* Analysis Result Display */}
            {analysisResult && (
              <motion.div 
                initial={{ opacity: 0, y: 15 }}
                animate={{ opacity: 1, y: 0 }}
                className="space-y-4 p-5 rounded-3xl bg-slate-950 border border-emerald-500/40 shadow-xl"
              >
                <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                  <span className="text-xs font-black uppercase text-emerald-400 tracking-wide flex items-center gap-1.5">
                    <Utensils size={14} />
                    {language === 'ar' ? 'تفاصيل الوجبة المحلولة' : 'Meal Breakdown'}
                  </span>
                  <span className="text-[11px] font-black px-2.5 py-0.5 rounded-full bg-emerald-950 text-emerald-300 border border-emerald-800">
                    I:C Ratio = 1:{currentRatio}
                  </span>
                </div>

                {/* Parsed Items List */}
                <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
                  {analysisResult.items.map((item, idx) => (
                    <div key={idx} className="flex items-center justify-between gap-2 p-3 rounded-2xl bg-slate-900/90 border border-slate-800 text-xs">
                      <div className="min-w-0 flex-1">
                        <span className="font-black text-white block truncate">{item.name}</span>
                        <span className="text-[10px] text-slate-400 font-mono">{Number(item.weightGrams || 100).toFixed(0)}g</span>
                      </div>
                      <div className="text-end shrink-0">
                        <span className="font-black text-amber-400 block font-mono">{Number(item.itemCarbs || 0).toFixed(1)}g carbs</span>
                        <span className="text-[10px] text-slate-500 font-mono">({Number(item.carbsPer100g || 0).toFixed(1)}g / 100g)</span>
                      </div>
                    </div>
                  ))}
                </div>

                {/* Totals Summary Cards */}
                <div className="grid grid-cols-2 gap-2.5 pt-1">
                  <div className="p-3 rounded-2xl bg-amber-500/10 border border-amber-500/30 text-amber-300 flex items-center gap-2.5 min-w-0 overflow-hidden">
                    <div className="p-2 bg-amber-500/20 rounded-xl text-amber-400 shrink-0 flex items-center justify-center">
                      <Flame size={18} />
                    </div>
                    <div className="min-w-0 flex-1">
                      <span className="text-[10px] font-extrabold block text-amber-400/90 leading-tight truncate">
                        {language === 'ar' ? 'الكربوهيدرات' : 'Total Carbs'}
                      </span>
                      <span className="text-base sm:text-lg font-black text-white font-mono tracking-tight leading-tight block">
                        {Number(analysisResult.totalCarbs || 0).toFixed(1)}g
                      </span>
                    </div>
                  </div>

                  <div className="p-3 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 flex items-center gap-2.5 min-w-0 overflow-hidden">
                    <div className="p-2 bg-emerald-500/20 rounded-xl text-emerald-400 shrink-0 flex items-center justify-center">
                      <Syringe size={18} />
                    </div>
                    <div className="min-w-0 flex-1">
                      <span className="text-[10px] font-extrabold block text-emerald-400/90 leading-tight truncate">
                        {language === 'ar' ? 'جرعة الأنسولين' : 'Insulin Dose'}
                      </span>
                      <span className="text-base sm:text-lg font-black text-white font-mono tracking-tight leading-tight block">
                        {Number(analysisResult.insulinDose || 0).toFixed(1)} U
                      </span>
                    </div>
                  </div>
                </div>

                {/* Log Button */}
                <button
                  type="button"
                  onClick={handleConfirmAndLog}
                  className="w-full py-3.5 px-4 bg-emerald-500 hover:bg-emerald-400 text-white rounded-2xl font-black text-xs sm:text-sm flex items-center justify-center gap-2 shadow-lg shadow-emerald-500/30 transition-all cursor-pointer active:scale-[0.98]"
                >
                  <ShieldCheck size={18} className="shrink-0" />
                  <span className="truncate">
                    {language === 'ar' 
                      ? `إضافة العناصر لحاسبة (${
                          selectedMeal === 'breakfast' ? 'الإفطار' :
                          selectedMeal === 'lunch' ? 'الغداء' :
                          selectedMeal === 'dinner' ? 'العشاء' : 'الوجبة الخفيفة'
                        })` 
                      : `Log Items to ${selectedMeal.toUpperCase()}`}
                  </span>
                </button>
              </motion.div>
            )}

          </div>

          {/* Footer controls */}
          <div className="p-4 bg-slate-950 border-t border-slate-800 flex items-center justify-between text-xs text-slate-400">
            <div className="flex items-center gap-2">
              <Radio size={14} className={wakeWordEnabled ? "text-emerald-400 animate-pulse" : "text-slate-600"} />
              <span>
                {language === 'ar' ? 'التشغيل بالكلمة المفتاحية "هيرو"' : 'Wake Word "Hero" Active'}
              </span>
            </div>

            <button
              type="button"
              onClick={() => setWakeWordEnabled(!wakeWordEnabled)}
              className={`px-3 py-1.5 rounded-xl font-bold transition-colors cursor-pointer ${
                wakeWordEnabled ? 'bg-emerald-950 text-emerald-300 border border-emerald-800' : 'bg-slate-800 text-slate-400'
              }`}
            >
              {wakeWordEnabled ? (language === 'ar' ? 'مفعل' : 'Enabled') : (language === 'ar' ? 'معطل' : 'Disabled')}
            </button>
          </div>

        </motion.div>
      </div>
    </AnimatePresence>
  );
};

export default HeroVoiceAssistant;
