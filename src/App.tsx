/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef } from 'react';
import { Capacitor } from '@capacitor/core';
import { Filesystem, Directory, Encoding } from '@capacitor/filesystem';
import { Share } from '@capacitor/share';
import { scheduleNotifications } from './services/notificationService';
import { 
  Calculator, 
  History as HistoryIcon, 
  Trophy, 
  Search, 
  Settings, 
  RotateCcw,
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
  X,
  BookOpen,
  Info,
  Bell,
  Download,
  Upload,
  FileUp,
  FileDown,
  FileJson,
  Phone,
  Navigation,
  Activity,
  Edit3,
  AlertTriangle,
  Send,
  LifeBuoy,
  Scale,
  Target,
  UserPlus,
  PlusCircle,
  AlertCircle
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { foodDatabase, FoodItem } from './data/foods';
import { estimateCarbs, CarbEstimation, estimateCarbsWithSearch } from './services/geminiService';
import { searchFood } from './services/serperService';
import { translations, languages, LanguageCode } from './translations';

import { 
  MapContainer, 
  TileLayer, 
  Marker, 
  useMap 
} from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import L from 'leaflet';

// Fix Leaflet marker icon issue
// @ts-ignore
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon-2x.png',
  iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
});

// @ts-ignore
const MAPTILER_KEY = import.meta.env.VITE_MAPTILER_API_KEY;

function MapUpdater({ center }: { center: [number, number] }) {
  const map = useMap();
  useEffect(() => {
    map.setView(center, 15);
  }, [center, map]);
  return null;
}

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

interface DailyReading {
  id: string;
  date: string;
  beforeBreakfast: string;
  afterBreakfast2h: string;
  beforeLunch: string;
  afterLunch2h: string;
  beforeDinner: string;
  afterDinner2h: string;
  beforeBed: string;
  duringSleep: string;
  notes: string;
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
  const [userAge, setUserAge] = useState<number | ''>('');
  const [userWeight, setUserWeight] = useState<number | ''>('');
  const [userImage, setUserImage] = useState<string | null>(null);
  const [isOnboarded, setIsOnboarded] = useState(false);
  const [language, setLanguage] = useState<LanguageCode>('ar');
  const [showLangModal, setShowLangModal] = useState(false);
  const [showSettingsModal, setShowSettingsModal] = useState(false);
  
  // App State
  const [icRatio, setIcRatio] = useState(10);
  const [maxDailyDose, setMaxDailyDose] = useState<number | ''>('');
  const [emergencyPhones, setEmergencyPhones] = useState<string[]>([]);
  const [allergies, setAllergies] = useState('');
  const [isEmergency, setIsEmergency] = useState(false);
  const [coords, setCoords] = useState<[number, number] | null>(null);
  const [location, setLocation] = useState<string | null>(null);
  const [mapError, setMapError] = useState(false);
  const [isDoseWarning, setIsDoseWarning] = useState(false);
  const [totalInsulinToday, setTotalInsulinToday] = useState(0);
  const [activeTab, setActiveTab] = useState('sugarStory');
  const [meal, setMeal] = useState<MealType>('breakfast');
  const [currentMealItems, setCurrentMealItems] = useState<MealItem[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [history, setHistory] = useState<HistoryEntry[]>([]);
  const [isAiLoading, setIsAiLoading] = useState(false);
  const [isSerperLoading, setIsSerperLoading] = useState(false);
  const [isPdfLoading, setIsPdfLoading] = useState(false);

  // Custom Food Form
  const [showCustomForm, setShowCustomForm] = useState(false);
  const [customName, setCustomName] = useState('');
  const [customCarbs, setCustomCarbs] = useState<number>(0);
  const [userFoods, setUserFoods] = useState<FoodItem[]>([]);

  // Daily Readings State
  const [dailyReadings, setDailyReadings] = useState<DailyReading[]>([]);
  const [logDateFilter, setLogDateFilter] = useState(new Date().toISOString().split('T')[0]);

  // Notification State
  const [mgDl, setMgDl] = useState<number | ''>('');
  const [trend, setTrend] = useState<'flat' | 'down' | 'doubleDown' | 'up' | 'doubleUp'>('flat');
  const [degludecTime, setDegludecTime] = useState('22:00');
  const [advice, setAdvice] = useState('');
  const [isNotificationEnabled, setIsNotificationEnabled] = useState(false);
  const [showMealSelection, setShowMealSelection] = useState(false);

  useEffect(() => {
    // Automatic emergency detection disabled as per user request to be manual on check
  }, [mgDl, trend, userAge]);

  useEffect(() => {
    if (isEmergency) {
      getMyLocation();
      const timer = setTimeout(() => {
        // Auto escalation logic
        playAnnoyingSound();
      }, 15 * 60 * 1000);
      return () => clearTimeout(timer);
    }
  }, [isEmergency]);

  const getMyLocation = () => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition((position) => {
        const { latitude, longitude } = position.coords;
        setCoords([latitude, longitude]);
        setLocation(`https://www.google.com/maps?q=${latitude},${longitude}`);
      }, (error) => {
        console.error("Error getting location", error);
      }, { enableHighAccuracy: true });
    }
  };

  const pickContact = async () => {
    try {
      // @ts-ignore
      const props = ['name', 'tel'];
      // @ts-ignore
      if (navigator.contacts && navigator.contacts.select) {
        // @ts-ignore
        const selection = await navigator.contacts.select(props, { multiple: false });
        if (selection && selection.length > 0) {
          const contact = selection[0];
          if (contact.tel && contact.tel.length > 0) {
            const phone = contact.tel[0];
            setEmergencyPhones(prev => [...prev, phone]);
            const saved = localStorage.getItem('hero_emergency_phone');
            const phones = saved ? JSON.parse(saved) : [];
            localStorage.setItem('hero_emergency_phone', JSON.stringify([...phones, phone]));
          }
        }
      } else {
        alert(language === 'ar' ? 'متصفحك لا يدعم اختيار جهات الاتصال مباشرة. يرجى إدخال الرقم يدوياً.' : 'Your browser does not support picking contacts directly. Please enter the number manually.');
      }
    } catch (err) {
      console.error("Error picking contact:", err);
    }
  };

  useEffect(() => {
    if ("Notification" in window) {
      setIsNotificationEnabled(Notification.permission === "granted");
    }
  }, []);

  useEffect(() => {
    scheduleNotifications(degludecTime);
  }, [degludecTime]);

  const playAnnoyingSound = () => {
    try {
      const audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
      const oscillator = audioCtx.createOscillator();
      const gainNode = audioCtx.createGain();

      oscillator.type = 'sawtooth';
      oscillator.frequency.setValueAtTime(440, audioCtx.currentTime);
      oscillator.frequency.exponentialRampToValueAtTime(880, audioCtx.currentTime + 0.5);
      
      gainNode.gain.setValueAtTime(0.5, audioCtx.currentTime);

      oscillator.connect(gainNode);
      gainNode.connect(audioCtx.destination);

      oscillator.start();
      
      const interval = setInterval(() => {
        oscillator.frequency.setValueAtTime(440, audioCtx.currentTime);
        oscillator.frequency.exponentialRampToValueAtTime(880, audioCtx.currentTime + 0.2);
        gainNode.gain.value = gainNode.gain.value === 0 ? 0.7 : 0;
      }, 300);

      setTimeout(() => {
        clearInterval(interval);
        oscillator.stop();
        audioCtx.close();
      }, 5000);
    } catch (e) {
      console.error("Audio context failed", e);
    }
  };

  const requestNotificationPermission = async () => {
    try {
      // Try Capacitor first
      const { LocalNotifications } = await import('@capacitor/local-notifications');
      const perm = await LocalNotifications.requestPermissions();
      if (perm.display === 'granted') {
        setIsNotificationEnabled(true);
        alert(language === 'ar' ? 'تم تفعيل التنبيهات بنجاح!' : 'Notifications enabled successfully!');
        return;
      }
    } catch (e) {
      console.log("Capacitor notifications not available, falling back to web");
    }

    // Fallback to Web API
    if ("Notification" in window) {
      const permission = await Notification.requestPermission();
      if (permission === "granted") {
        setIsNotificationEnabled(true);
        new Notification(language === 'ar' ? 'تم تفعيل التنبيهات!' : 'Notifications Enabled!', {
          body: language === 'ar' ? 'سأذكرك دائماً يا بطل!' : 'I will always remind you, Hero!',
          icon: '/favicon.ico'
        });
      } else {
        setIsNotificationEnabled(false);
      }
    }
  };

  const testNotification = async () => {
    try {
      const { LocalNotifications } = await import('@capacitor/local-notifications');
      const perm = await LocalNotifications.checkPermissions();
      
      if (perm.display === 'granted') {
        await LocalNotifications.createChannel({
          id: 'hero-alerts',
          name: 'Hero Alerts',
          importance: 5,
          visibility: 1,
          sound: 'loud.wav',
        });

        await LocalNotifications.schedule({
          notifications: [
            {
              title: language === 'ar' ? 'اختبار الإشعار' : 'Test Notification',
              body: language === 'ar' ? 'هذا إشعار تجريبي من بطل السكر!' : 'This is a test notification from Hero Sugar!',
              id: Date.now(),
              schedule: { at: new Date(Date.now() + 1000) },
              channelId: 'hero-alerts',
            }
          ]
        });
      } else {
        alert(language === 'ar' ? 'يرجى تفعيل الإشعارات أولاً' : 'Please enable notifications first');
        requestNotificationPermission();
      }
    } catch (e) {
      console.error("Capacitor test notification failed", e);
      // Fallback to Web
      if ("Notification" in window && Notification.permission === "granted") {
        new Notification(language === 'ar' ? 'اختبار الإشعار' : 'Test Notification', {
          body: language === 'ar' ? 'هذا إشعار تجريبي من بطل السكر!' : 'This is a test notification from Hero Sugar!',
          icon: '/favicon.ico'
        });
      } else {
        alert(language === 'ar' ? 'يرجى تفعيل الإشعارات أولاً' : 'Please enable notifications first');
      }
    }
  };

  const checkMissingReadings = () => {
    const today = new Date().toLocaleDateString(language === 'ar' ? 'ar-EG' : 'en-US');
    const todayReading = dailyReadings.find(r => r.date === today);
    
    if (!todayReading) return false;

    const now = new Date();
    const hour = now.getHours();

    // If they recorded "before" but not "after" and it's been enough time
    if (todayReading.beforeBreakfast && !todayReading.afterBreakfast2h && hour >= 10) return true;
    if (todayReading.beforeLunch && !todayReading.afterLunch2h && hour >= 15) return true;
    if (todayReading.beforeDinner && !todayReading.afterDinner2h && hour >= 21) return true;

    return false;
  };

  useEffect(() => {
    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      if (!checkMissingReadings()) return;

      const message = language === 'ar' ? 'سجل سكرك يا بطل! لم تقم بتسجيل القراءة البعدية.' : 'Record your blood sugar, Hero! You missed a post-meal reading.';
      
      playAnnoyingSound();
      
      if ("Notification" in window && Notification.permission === "granted") {
        new Notification(language === 'ar' ? 'تذكير هام!' : 'Important Reminder!', {
          body: message,
          icon: '/favicon.ico'
        });
      }

      e.preventDefault();
      e.returnValue = message;
      return message;
    };

    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [language, dailyReadings]);

  const handleExportLocal = async () => {
    const data = {
      userName,
      userImage,
      history,
      icRatio,
      userFoods,
      dailyReadings,
      allergies,
      emergencyPhones,
      userAge,
      userWeight,
      maxDailyDose,
      degludecTime,
      language
    };
    const fileName = `hero_sugar_backup_${new Date().toISOString().split('T')[0]}.json`;
    const jsonString = JSON.stringify(data, null, 2);

    if (Capacitor.isNativePlatform()) {
      try {
        const writeResult = await Filesystem.writeFile({
          path: fileName,
          data: jsonString,
          directory: Directory.Cache,
          encoding: Encoding.UTF8,
        });
        
        await Share.share({
          title: 'Hero Diabetes Backup',
          text: 'My Hero Diabetes data backup',
          url: writeResult.uri,
          dialogTitle: 'Save or Share Backup',
        });
      } catch (error) {
        console.error('Error during native backup:', error);
        alert(language === 'ar' ? 'حدث خطأ أثناء التصدير.' : 'Error during backup.');
      }
    } else {
      const blob = new Blob([jsonString], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = fileName;
      a.click();
      URL.revokeObjectURL(url);
    }
  };

  const handleImportLocal = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const data = JSON.parse(event.target?.result as string);
        if (data.userName) {
            setUserName(data.userName);
            localStorage.setItem('hero_name', data.userName);
        }
        if (data.userImage) {
            setUserImage(data.userImage);
            localStorage.setItem('hero_image', data.userImage);
        }
        if (data.history) {
            setHistory(data.history);
            localStorage.setItem('hero_history', JSON.stringify(data.history));
        }
        if (data.icRatio) {
            setIcRatio(data.icRatio);
            localStorage.setItem('hero_ic', data.icRatio.toString());
        }
        if (data.userFoods) {
            setUserFoods(data.userFoods);
            localStorage.setItem('hero_user_foods', JSON.stringify(data.userFoods));
        }
        if (data.dailyReadings) {
            setDailyReadings(data.dailyReadings);
            localStorage.setItem('hero_readings', JSON.stringify(data.dailyReadings));
        }
        if (data.allergies) {
            setAllergies(data.allergies);
            localStorage.setItem('hero_allergies', data.allergies);
        }
        if (data.emergencyPhones) {
            setEmergencyPhones(data.emergencyPhones);
            localStorage.setItem('hero_emergency_phone', JSON.stringify(data.emergencyPhones));
        }
        if (data.userAge) {
            setUserAge(data.userAge);
            localStorage.setItem('hero_age', data.userAge.toString());
        }
        if (data.userWeight) {
            setUserWeight(data.userWeight);
            localStorage.setItem('hero_weight', data.userWeight.toString());
        }
        if (data.maxDailyDose) {
            setMaxDailyDose(data.maxDailyDose);
            localStorage.setItem('hero_max_dose', data.maxDailyDose.toString());
        }
        if (data.degludecTime) {
            setDegludecTime(data.degludecTime);
            localStorage.setItem('hero_degludec_time', data.degludecTime);
        }
        if (data.language) {
            setLanguage(data.language);
            localStorage.setItem('hero_lang', data.language);
        }
        
        alert(language === 'ar' ? 'تم استيراد البيانات بنجاح! قد تحتاج لإعادة تشغيل التطبيق لتطبيق كافة التغييرات.' : 'Data imported successfully! You may need to restart the app to see all changes.');
        window.location.reload();
      } catch (e) {
        console.error('Import error:', e);
        alert(language === 'ar' ? 'ملف غير صالح' : 'Invalid file');
      }
    };
    reader.readAsText(file);
  };

  const importInputRef = useRef<HTMLInputElement>(null);

  const handleMgDlCheck = () => {
    if (typeof mgDl !== 'number') return;
    
    // New Glucose Logic
    // Severe Low: <= 50 -> SOS
    // Low: 51 - 70 -> SOS
    // Mid Low: 71 - 90
    // Good: 91 - 140
    // Mid High: 141 - 230
    // High: >= 231 -> SOS

    const isSOS = mgDl <= 70 || mgDl >= 231;

    if (isSOS) {
      setIsEmergency(true);
      if (mgDl <= 50) {
        setAdvice(`${t.severeLow} ${language === 'ar' ? 'تم تفعيل وضع الطوارئ.' : 'Emergency mode activated.'}`);
      } else if (mgDl <= 70) {
        setAdvice(`${t.low}! ${language === 'ar' ? 'تم تفعيل وضع الطوارئ.' : 'Emergency mode activated.'}`);
      } else {
        const insulin = (mgDl - 160) / icRatio;
        setAdvice(`${t.high}! ${language === 'ar' 
          ? `تم تفعيل وضع الطوارئ. تحتاج إلى جرعة تصحيحية: ${insulin.toFixed(1)} وحدة.` 
          : `Emergency mode activated. You need a corrective dose: ${insulin.toFixed(1)} units.`}`);
      }
    } else {
      setIsEmergency(false);
      if (mgDl <= 90) {
        setAdvice(`${t.midLow}. ${language === 'ar' ? 'انتبه لمستوى السكر.' : 'Watch your glucose level.'}`);
      } else if (mgDl <= 140) {
        setAdvice(`${t.good}! ${language === 'ar' ? 'استمر هكذا يا بطل.' : 'Keep it up, Hero.'}`);
      } else if (mgDl <= 230) {
        setAdvice(`${t.midHigh}. ${language === 'ar' ? 'يفضل النشاط البدني.' : 'Physical activity is recommended.'}`);
      }
    }

    // Trigger meal selection modal for automatic logging
    setShowMealSelection(true);
  };

  const addReadingToLog = (mealKey: keyof DailyReading) => {
    if (typeof mgDl !== 'number') return;
    
    const today = new Date().toISOString().split('T')[0];
    const existingIndex = dailyReadings.findIndex(r => r.date === today);
    
    let updatedReadings = [...dailyReadings];
    
    if (existingIndex >= 0) {
      updatedReadings[existingIndex] = {
        ...updatedReadings[existingIndex],
        [mealKey]: mgDl.toString()
      };
    } else {
      const newReading: DailyReading = {
        id: Math.random().toString(36).substr(2, 9),
        date: today,
        beforeBreakfast: '',
        afterBreakfast2h: '',
        beforeLunch: '',
        afterLunch2h: '',
        beforeDinner: '',
        afterDinner2h: '',
        beforeBed: '',
        duringSleep: '',
        notes: '',
        [mealKey]: mgDl.toString()
      };
      updatedReadings = [newReading, ...updatedReadings];
    }
    
    setDailyReadings(updatedReadings);
    setShowMealSelection(false);
  };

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
    const savedUserFoods = localStorage.getItem('hero_user_foods');
    const savedReadings = localStorage.getItem('hero_readings');

    if (savedName) {
      setUserName(savedName);
      setIsOnboarded(true);
    }
    if (savedImage) setUserImage(savedImage);
    if (savedHistory) setHistory(JSON.parse(savedHistory));
    if (savedIc) setIcRatio(Number(savedIc));
    if (savedLang) setLanguage(savedLang);
    if (savedUserFoods) setUserFoods(JSON.parse(savedUserFoods));
    if (savedReadings) setDailyReadings(JSON.parse(savedReadings));
  }, []);

  // Save State
  useEffect(() => {
    localStorage.setItem('hero_ic', icRatio.toString());
    localStorage.setItem('hero_lang', language);
    localStorage.setItem('hero_user_foods', JSON.stringify(userFoods));
    localStorage.setItem('hero_readings', JSON.stringify(dailyReadings));
  }, [icRatio, language, userFoods, dailyReadings]);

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

  const [showResetModal, setShowResetModal] = useState(false);

  const handleResetApp = () => {
    localStorage.clear();
    window.location.reload();
  };

  /**
   * CORE CALCULATION LOGIC
   * totalCarbs: Weighted sum of all meal items.
   * insulinDose: totalCarbs divided by the user's I:C (Insulin to Carb) ratio.
   * Standard medical formula for bolus calculation.
   */
  const totalCarbs = Number(currentMealItems.reduce((acc, item) => acc + (item.carbsPer100g * item.weight) / 100, 0).toFixed(1));
  const insulinDose = Number((totalCarbs / icRatio).toFixed(1));

  /**
   * DATA HYDRATION (PERSISTENCE)
   * On component mount, we attempt to load all user data from LocalStorage.
   * This ensures the PWA feel where data persists across sessions.
   */
  useEffect(() => {
    const savedName = localStorage.getItem('hero_name');
    const savedImage = localStorage.getItem('hero_image');
    const savedAge = localStorage.getItem('hero_age');
    const savedWeight = localStorage.getItem('hero_weight');
    const savedMaxDose = localStorage.getItem('hero_max_dose');
    const savedPhone = localStorage.getItem('hero_emergency_phone');
    const savedAllergies = localStorage.getItem('hero_allergies');
    const savedIc = localStorage.getItem('hero_ic_ratio');

    if (savedName) setUserName(savedName);
    if (savedImage) setUserImage(savedImage);
    if (savedAge) setUserAge(Number(savedAge));
    if (savedWeight) setUserWeight(Number(savedWeight));
    if (savedMaxDose) setMaxDailyDose(Number(savedMaxDose));
    if (savedPhone) {
      try {
        const parsed = JSON.parse(savedPhone);
        setEmergencyPhones(Array.isArray(parsed) ? parsed : [savedPhone]);
      } catch (e) {
        setEmergencyPhones([savedPhone]); 
      }
    }
    if (savedAllergies) setAllergies(savedAllergies);
    if (savedIc) setIcRatio(Number(savedIc));
    
    if (savedName && savedAge) setIsOnboarded(true);
  }, []);

  useEffect(() => {
    // Calculate total insulin today
    const today = new Date().toISOString().split('T')[0];
    const todayInsulin = history
      .filter(entry => entry.date.startsWith(today))
      .reduce((acc, entry) => acc + entry.insulin, 0);
    setTotalInsulinToday(todayInsulin);
  }, [history]);

  const handleOnboarding = () => {
    if (userName.trim() && userAge !== '') {
      localStorage.setItem('hero_name', userName);
      localStorage.setItem('hero_age', userAge.toString());
      if (userWeight !== '') localStorage.setItem('hero_weight', userWeight.toString());
      if (userImage) localStorage.setItem('hero_image', userImage);
      if (maxDailyDose !== '') localStorage.setItem('hero_max_dose', maxDailyDose.toString());
      if (emergencyPhones.length > 0) localStorage.setItem('hero_emergency_phone', JSON.stringify(emergencyPhones));
      if (allergies) localStorage.setItem('hero_allergies', allergies);
      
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

  const addFoodToUserDb = (name: string, carbs: number, unit: string = "100g") => {
    const exists = [...foodDatabase, ...userFoods].some(
      f => f.name.toLowerCase() === name.toLowerCase()
    );
    if (!exists) {
      setUserFoods(prev => [...prev, { name, carbs, unit }]);
    }
  };

  const handleAiSearch = async (query?: string) => {
    const searchStr = typeof query === 'string' ? query : searchQuery;
    if (!searchStr.trim()) return;
    setIsAiLoading(true);
    const result = await import('./services/geminiService').then(m => m.estimateCarbs(searchStr));
    setIsAiLoading(false);
    if (result) {
      if (showCustomForm) {
        setCustomName(result.foodName);
        setCustomCarbs(result.carbs);
      } else {
        addFoodToUserDb(result.foodName, result.carbs, result.unit);
        addFoodToMeal(result.foodName, result.carbs, result.unit);
      }
    } else {
      alert(language === 'ar' ? "عذراً، لم أستطع تقدير الكربوهيدرات. حاول مرة أخرى." : "Sorry, couldn't estimate carbs. Try again.");
    }
  };

  /**
   * AI POWERED SEARCH & ANALYSIS
   * handleSerperSearch: Searches the web via Serper API, then passes results to Gemini for carb estimation.
   * handlePdfUpload: Extracts food data from PDFs using Gemini's multi-modal capabilities.
   */
  const handleSerperSearch = async () => {
    if (!searchQuery.trim()) return;
    setIsSerperLoading(true);
    
    try {
      const searchResults = await searchFood(searchQuery, language);
      if (searchResults.length > 0) {
        const result = await estimateCarbsWithSearch(searchQuery, searchResults, languages[language].name);
        if (result) {
          if (showCustomForm) {
            setCustomName(result.foodName);
            setCustomCarbs(result.carbs);
          } else {
            addFoodToUserDb(result.foodName, result.carbs, result.unit);
            addFoodToMeal(result.foodName, result.carbs, result.unit);
          }
        } else {
          alert(language === 'ar' ? "عذراً، لم أستطع تقدير الكربوهيدرات من نتائج البحث." : "Sorry, couldn't estimate carbs from search results.");
        }
      } else {
        alert(language === 'ar' ? "لم يتم العثور على نتائج بحث." : "No search results found.");
      }
    } catch (error) {
      console.error("Serper Search Error:", error);
    } finally {
      setIsSerperLoading(false);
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
        foods.forEach(f => {
          addFoodToUserDb(f.name, f.carbsPer100g);
          addFoodToMeal(f.name, f.carbsPer100g);
        });
        setIsPdfLoading(false);
      };
      reader.readAsDataURL(file);
    }
  };

  const saveToHistory = () => {
    if (totalCarbs === 0) return;

    // Dose limit check
    const effectiveMaxDose = maxDailyDose !== '' 
      ? Number(maxDailyDose) 
      : (userWeight !== '' ? Number(userWeight) * 0.5 : (userAge !== '' && Number(userAge) < 12 ? 20 : 40));

    if ((totalInsulinToday + insulinDose) > effectiveMaxDose) {
      if (!isDoseWarning) {
        setIsDoseWarning(true);
        return;
      }
    }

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
    setIsDoseWarning(false);
    alert(language === 'ar' ? 'تم حفظ السجل يا بطل!' : 'Saved to history, Hero!');
  };

  const deleteHistoryItem = (id: string) => {
    const updatedHistory = history.filter(item => item.id !== id);
    setHistory(updatedHistory);
    localStorage.setItem('hero_history', JSON.stringify(updatedHistory));
  };

  const addCustomFood = (name: string, carbs: number, unit: string = "100g") => {
    const newFood: FoodItem = { name, carbs, unit };
    setUserFoods([...userFoods, newFood]);
    addFoodToMeal(name, carbs, unit);
  };

  const addDailyReading = () => {
    const newReading: DailyReading = {
      id: Date.now().toString(),
      date: new Date().toLocaleDateString(language === 'ar' ? 'ar-EG' : 'en-US'),
      beforeBreakfast: '',
      afterBreakfast2h: '',
      beforeLunch: '',
      afterLunch2h: '',
      beforeDinner: '',
      afterDinner2h: '',
      beforeBed: '',
      duringSleep: '',
      notes: ''
    };
    setDailyReadings([newReading, ...dailyReadings]);
  };

  const updateDailyReading = (id: string, field: keyof DailyReading, value: string) => {
    setDailyReadings(dailyReadings.map(r => r.id === id ? { ...r, [field]: value } : r));
  };

  const deleteDailyReading = (id: string) => {
    setDailyReadings(dailyReadings.filter(r => r.id !== id));
  };

  const filteredFoods = [...foodDatabase, ...userFoods].filter(food => 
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

          <div className="space-y-6">
            <div className={isRtl ? "text-right" : "text-left"}>
              <label className="text-[11px] font-black text-gray-500 uppercase flex items-center gap-2 px-2 mb-2">
                <User size={12} className="text-emerald-500" />
                {t.heroNameLabel}
              </label>
              <input 
                type="text" 
                value={userName}
                onChange={(e) => setUserName(e.target.value)}
                placeholder="..."
                className="w-full py-4 px-6 rounded-2xl neumorphic-inset border-none outline-none text-lg font-medium text-center text-gray-700"
              />
            </div>

                    <div className="grid grid-cols-2 gap-4">
              <div className={isRtl ? "text-right" : "text-left"}>
                <label className="text-[11px] font-black text-gray-500 uppercase flex items-center gap-2 px-2 mb-2">
                  <Activity size={12} className="text-emerald-500" />
                  {t.age}
                </label>
                <input 
                  type="number" 
                  value={userAge === '' ? '' : userAge}
                  onChange={(e) => {
                    const val = e.target.value === '' ? '' : Number(e.target.value);
                    setUserAge(val);
                  }}
                  placeholder="--"
                  className="w-full py-4 px-6 rounded-2xl neumorphic-inset border-none outline-none text-lg font-medium text-center text-gray-700"
                />
              </div>

              <div className={isRtl ? "text-right" : "text-left"}>
                <label className="text-[11px] font-black text-gray-500 uppercase flex items-center gap-2 px-2 mb-2">
                  <Scale size={12} className="text-emerald-500" />
                  {language === 'ar' ? 'الوزن (كجم)' : 'Weight (kg)'}
                </label>
                <input 
                  type="number" 
                  value={userWeight === '' ? '' : userWeight}
                  onChange={(e) => {
                    const val = e.target.value === '' ? '' : Number(e.target.value);
                    setUserWeight(val);
                  }}
                  placeholder="--"
                  className="w-full py-4 px-6 rounded-2xl neumorphic-inset border-none outline-none text-lg font-medium text-center text-gray-700"
                />
              </div>
            </div>

            <div className={isRtl ? "text-right" : "text-left"}>
              <label className="text-[11px] font-black text-gray-500 uppercase flex items-center gap-2 px-2 mb-2">
                <Target size={12} className="text-emerald-500" />
                {t.maxDoseLabel}
              </label>
              <input 
                type="number" 
                value={maxDailyDose === '' ? '' : maxDailyDose}
                onChange={(e) => {
                  const val = e.target.value === '' ? '' : Number(e.target.value);
                  setMaxDailyDose(val);
                }}
                placeholder="--"
                className="w-full py-4 px-6 rounded-2xl neumorphic-inset border-none outline-none text-lg font-medium text-center text-gray-700"
              />
            </div>

            <div className={isRtl ? "text-right" : "text-left"}>
              <div className="flex justify-between items-center mb-2 px-2">
                <label className="text-[11px] font-black text-gray-500 uppercase flex items-center gap-2">
                  <Phone size={12} className="text-emerald-500" />
                  {t.emergencyContacts}
                </label>
                <button 
                  onClick={pickContact}
                  className="p-2 bg-emerald-50 text-emerald-600 rounded-xl hover:bg-emerald-100 transition-all"
                  title={t.importFromContacts}
                >
                  <UserPlus size={18} />
                </button>
              </div>
              <div className="space-y-3">
                {emergencyPhones.map((phone, idx) => (
                  <div key={idx} className="relative group">
                    <input 
                      type="tel" 
                      value={phone}
                      onChange={(e) => {
                        const newPhones = [...emergencyPhones];
                        newPhones[idx] = e.target.value;
                        setEmergencyPhones(newPhones);
                      }}
                      className="w-full py-4 px-6 rounded-2xl neumorphic-inset border-none outline-none text-lg font-medium text-center text-gray-700"
                      placeholder="000 000 000"
                    />
                    <button 
                      onClick={() => setEmergencyPhones(emergencyPhones.filter((_, i) => i !== idx))}
                      className="absolute right-3 top-1/2 -translate-y-1/2 p-2 text-red-400 hover:text-red-500 transition-colors"
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                ))}
                <button 
                  onClick={() => setEmergencyPhones([...emergencyPhones, ''])}
                  className="w-full py-3 rounded-2xl neumorphic-flat text-emerald-600 text-sm font-bold flex items-center justify-center gap-2 hover:bg-emerald-50 transition-all border border-emerald-100/50"
                >
                  <PlusCircle size={18} />
                  {language === 'ar' ? 'إضافة رقم آخر' : 'Add another number'}
                </button>
              </div>
            </div>

            <div className={isRtl ? "text-right" : "text-left"}>
              <label className="text-[11px] font-black text-gray-500 uppercase flex items-center gap-2 px-2 mb-2">
                <AlertCircle size={12} className="text-red-500" />
                {t.allergies}
              </label>
              <textarea 
                value={allergies}
                onChange={(e) => setAllergies(e.target.value)}
                placeholder={language === 'ar' ? 'اكتب أي حساسيات هنا...' : 'List any allergies here...'}
                className="w-full py-4 px-6 rounded-2xl neumorphic-inset border-none outline-none text-lg font-medium text-gray-700 min-h-[100px]"
              />
            </div>
            
            <button 
              onClick={handleOnboarding}
              disabled={!userName.trim() || userAge === ''}
              className={`w-full py-4 rounded-2xl font-bold text-lg shadow-lg transition-all ${userName.trim() && userAge !== '' ? 'bg-emerald-500 text-white hover:bg-emerald-600 active:scale-95' : 'bg-gray-200 text-gray-400 cursor-not-allowed'}`}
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
      <header className="relative bg-emerald-500 text-white pt-8 pb-20 rounded-b-[40px] shadow-xl overflow-hidden">
        <div className="absolute top-0 right-0 w-96 h-96 bg-white/10 rounded-full -mr-48 -mt-48 blur-3xl" />
        <div className="absolute bottom-0 left-0 w-80 h-80 bg-emerald-400/20 rounded-full -ml-32 -mb-32 blur-2xl" />
        
        <div className="container mx-auto px-6 flex justify-between items-center relative z-10">
          <div className="flex items-center gap-4">
            <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-3xl bg-white/20 p-1 border border-white/30 backdrop-blur-md overflow-hidden shadow-inner">
              {userImage ? (
                <img src={userImage} alt="Hero" className="w-full h-full object-cover rounded-2xl" />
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
              onClick={() => setShowSettingsModal(true)}
              className="w-14 h-14 rounded-2xl bg-white/20 flex items-center justify-center border border-white/30 hover:bg-white/30 transition-all active:scale-90 shadow-lg relative"
              title={t.settings}
            >
              <Settings className="w-7 h-7" />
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
            { id: 'sugarStory', label: t.sugarStory, icon: BookOpen },
            { id: 'calculator', label: t.calculator, icon: Calculator },
            { id: 'log', label: t.log, icon: HistoryIcon },
            { id: 'emergency', label: t.emergencyTab, icon: AlertTriangle },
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

      <main className="container mx-auto px-6 mt-12 max-w-xl">
        <AnimatePresence mode="wait">
          {activeTab === 'sugarStory' && (
            <motion.div
              key="sugar"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="space-y-6"
            >
              <div className="bg-white rounded-3xl p-6 shadow-sm border border-emerald-100">
                <div className="flex items-center gap-3 mb-6">
                  <div className="p-3 bg-emerald-100 rounded-2xl text-emerald-600">
                    <BookOpen size={24} />
                  </div>
                  <h2 className="text-xl font-bold text-slate-800">{t.sugarStoryContent.title}</h2>
                </div>

                <div className="space-y-8">
                  {t.sugarStoryContent.sections.map((section, idx) => (
                    <div key={idx} className="relative pl-6 border-l-2 border-emerald-100">
                      <div className="absolute -left-[9px] top-0 w-4 h-4 rounded-full bg-emerald-500 border-4 border-white shadow-sm" />
                      <h3 className="text-lg font-bold text-emerald-700 mb-2">{section.title}</h3>
                      <p className="text-slate-600 leading-relaxed">{section.content}</p>
                    </div>
                  ))}
                </div>

                <div className="mt-8 p-4 bg-amber-50 rounded-2xl border border-amber-100 flex gap-3">
                  <div className="text-amber-500">
                    <Info size={20} />
                  </div>
                  <p className="text-sm text-amber-800 italic">
                    {language === 'ar' ? 'هذا المحتوى للأغراض التثقيفية فقط. استشر طبيبك دائماً.' : 'This content is for educational purposes only. Always consult your doctor.'}
                  </p>
                </div>
              </div>
            </motion.div>
          )}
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

              {/* Notification Settings */}
              <section className="neumorphic-card p-6 space-y-6">
                <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                  <div className="flex items-center gap-2 text-emerald-700 font-black">
                    <Bell className="w-5 h-5" />
                    <h3>{language === 'ar' ? 'إعدادات التنبيهات' : 'Notification Settings'}</h3>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <button 
                      onClick={requestNotificationPermission}
                      className={`text-[10px] font-black uppercase tracking-tighter px-4 py-2 rounded-full transition-all shadow-sm ${
                        isNotificationEnabled 
                        ? 'bg-emerald-500 text-white' 
                        : 'bg-emerald-100 text-emerald-700 hover:bg-emerald-200'
                      }`}
                    >
                      {isNotificationEnabled 
                        ? (language === 'ar' ? 'التنبيهات مفعلة ✓' : 'Notifications Active ✓') 
                        : (language === 'ar' ? 'تفعيل التنبيهات' : 'Enable Notifications')}
                    </button>
                    <button 
                      onClick={testNotification}
                      className="text-[10px] font-black uppercase tracking-tighter bg-indigo-100 text-indigo-700 px-4 py-2 rounded-full hover:bg-indigo-200 transition-colors shadow-sm"
                    >
                      {language === 'ar' ? 'اختبار الإشعار' : 'Test Notification'}
                    </button>
                    <button 
                      onClick={playAnnoyingSound}
                      className="text-[10px] font-black uppercase tracking-tighter bg-red-100 text-red-700 px-4 py-2 rounded-full hover:bg-red-200 transition-colors shadow-sm"
                    >
                      {language === 'ar' ? 'تجربة المنبه' : 'Test Alarm'}
                    </button>
                  </div>
                </div>
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                  <div className="space-y-3">
                    <label className="text-sm font-bold text-gray-600 block">{language === 'ar' ? 'مستوى السكر الحالي (mg/dL)' : 'Current mg/dL'}</label>
                    <div className="flex items-stretch gap-3 h-16">
                      <div className="flex-1 relative">
                        <input 
                          type="number" 
                          value={mgDl}
                          onChange={(e) => setMgDl(e.target.value === '' ? '' : Number(e.target.value))}
                          className="w-full h-full px-5 rounded-2xl neumorphic-inset border-none outline-none font-black text-emerald-600 text-xl"
                          placeholder="120"
                        />
                      </div>
                      <button 
                        onClick={handleMgDlCheck} 
                        className="px-8 h-full rounded-2xl bg-emerald-500 text-white font-black shadow-lg hover:bg-emerald-600 active:scale-95 transition-all whitespace-nowrap flex items-center justify-center"
                      >
                        {language === 'ar' ? 'فحص' : 'Check'}
                      </button>
                    </div>

                    <div className="flex gap-2 mt-4 overflow-x-auto pb-2">
                      <button 
                        onClick={() => setTrend('doubleDown')}
                        className={`p-3 rounded-2xl flex-1 min-w-[60px] border-2 transition-all ${trend === 'doubleDown' ? 'border-red-500 bg-red-50 text-red-600' : 'border-gray-50 bg-gray-50 text-gray-400'}`}
                        title="Falling Fast"
                      >
                        <span className="font-black text-xl">↓↓</span>
                      </button>
                      <button 
                        onClick={() => setTrend('down')}
                        className={`p-3 rounded-2xl flex-1 min-w-[60px] border-2 transition-all ${trend === 'down' ? 'border-amber-400 bg-amber-50 text-amber-500' : 'border-gray-50 bg-gray-50 text-gray-400'}`}
                        title="Trending Down"
                      >
                        <span className="font-black text-xl">↓</span>
                      </button>
                      <button 
                        onClick={() => setTrend('flat')}
                        className={`p-3 rounded-2xl flex-1 min-w-[60px] border-2 transition-all ${trend === 'flat' ? 'border-emerald-500 bg-emerald-50 text-emerald-600' : 'border-gray-50 bg-gray-50 text-gray-400'}`}
                        title="Stable"
                      >
                        <span className="font-black text-xl">→</span>
                      </button>
                      <button 
                        onClick={() => setTrend('up')}
                        className={`p-3 rounded-2xl flex-1 min-w-[60px] border-2 transition-all ${trend === 'up' ? 'border-amber-400 bg-amber-50 text-amber-500' : 'border-gray-50 bg-gray-50 text-gray-400'}`}
                        title="Trending Up"
                      >
                        <span className="font-black text-xl">↑</span>
                      </button>
                      <button 
                        onClick={() => setTrend('doubleUp')}
                        className={`p-3 rounded-2xl flex-1 min-w-[60px] border-2 transition-all ${trend === 'doubleUp' ? 'border-red-500 bg-red-50 text-red-600' : 'border-gray-50 bg-gray-50 text-gray-400'}`}
                        title="Rising Fast"
                      >
                        <span className="font-black text-xl">↑↑</span>
                      </button>
                    </div>
                    {advice && (
                      <motion.div 
                        initial={{ opacity: 0, y: -10 }}
                        animate={{ opacity: 1, y: 0 }}
                        className="text-emerald-700 font-bold p-4 bg-emerald-50 rounded-2xl border border-emerald-100 text-sm shadow-inner mt-2"
                      >
                        {advice}
                      </motion.div>
                    )}
                  </div>
                  <div className="space-y-3">
                    <label className="text-sm font-bold text-gray-600 block">{language === 'ar' ? 'وقت جرعة لانتوس/ديجلوديك' : 'Insulin Degludec Time'}</label>
                    <div className="relative">
                      <input 
                        type="time" 
                        value={degludecTime}
                        onChange={(e) => setDegludecTime(e.target.value)}
                        className="w-full py-4 px-5 rounded-2xl neumorphic-inset border-none outline-none font-black text-gray-700 text-xl"
                      />
                    </div>
                  </div>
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
                  <div className="space-y-4">
                    <div className="relative">
                      <input 
                        type="text" 
                        placeholder={t.searchPlaceholder}
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        className="w-full py-5 pr-12 pl-4 rounded-2xl neumorphic-inset border-none outline-none text-lg font-medium"
                      />
                      <Search className={`absolute ${isRtl ? 'right-4' : 'left-4'} top-1/2 -translate-y-1/2 text-gray-400 w-5 h-5`} />
                    </div>
                    <div className="flex gap-3">
                      <button 
                        onClick={() => handleAiSearch()}
                        disabled={isAiLoading || !searchQuery.trim()}
                        className="flex-1 h-16 rounded-2xl bg-indigo-500 text-white flex items-center justify-center gap-2 shadow-lg hover:bg-indigo-600 transition-all active:scale-90 disabled:opacity-50 disabled:cursor-not-allowed font-bold"
                        title={t.aiSearch}
                      >
                        {isAiLoading ? <Loader2 className="w-6 h-6 animate-spin" /> : <Sparkles className="w-6 h-6" />}
                        <span className="hidden sm:inline">{t.aiSearch}</span>
                      </button>
                      <button 
                        onClick={() => handleSerperSearch()}
                        disabled={isSerperLoading || !searchQuery.trim()}
                        className="flex-1 h-16 rounded-2xl bg-sky-500 text-white flex items-center justify-center gap-2 shadow-lg hover:bg-sky-600 transition-all active:scale-90 disabled:opacity-50 disabled:cursor-not-allowed font-bold"
                        title={t.webSearch}
                      >
                        {isSerperLoading ? <Loader2 className="w-6 h-6 animate-spin" /> : <Search className="w-6 h-6" />}
                        <span className="hidden sm:inline">{t.webSearch}</span>
                      </button>
                      <button 
                        onClick={() => {
                          setCustomName(searchQuery);
                          setShowCustomForm(true);
                        }}
                        className="w-16 h-16 rounded-2xl bg-emerald-500 text-white flex items-center justify-center shadow-lg hover:bg-emerald-600 transition-all active:scale-90"
                        title={language === 'ar' ? 'إضافة طعام جديد' : 'Add New Food'}
                      >
                        <Plus className="w-7 h-7" />
                      </button>
                    </div>
                  </div>
                  
                  {searchQuery && !isAiLoading && (
                    <motion.div 
                      initial={{ opacity: 0, y: -10 }}
                      animate={{ opacity: 1, y: 0 }}
                      className="absolute z-30 w-full mt-2 max-h-80 overflow-y-auto neumorphic-card p-4 space-y-3 shadow-2xl border border-emerald-100"
                    >
                      <div className="flex items-center justify-between px-2 mb-2">
                        <span className="text-[10px] font-black text-gray-400 uppercase tracking-widest">
                          {language === 'ar' ? 'نتائج البحث' : 'Search Results'}
                        </span>
                        <span className="text-[10px] font-bold text-emerald-500 bg-emerald-50 px-2 py-0.5 rounded-full">
                          {filteredFoods.length} {language === 'ar' ? 'صنف' : 'items'}
                        </span>
                      </div>
                      {filteredFoods.length > 0 ? (
                        <div className="grid grid-cols-1 gap-2">
                          {filteredFoods.map((food, idx) => (
                            <button
                              key={idx}
                              onClick={() => addFoodToMeal(food.name, food.carbs, food.unit)}
                              className="w-full text-right px-5 py-4 rounded-2xl hover:bg-emerald-50 transition-all flex justify-between items-center group border border-transparent hover:border-emerald-100"
                            >
                              <div className="flex items-center gap-4">
                                <div className="w-8 h-8 rounded-full bg-emerald-100 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                                  <Plus className="w-4 h-4 text-emerald-600" />
                                </div>
                                <span className="font-bold text-gray-700">{food.name}</span>
                              </div>
                              <div className="flex items-center gap-2">
                                <span className="text-sm text-emerald-600 font-black">{food.carbs}</span>
                                <span className="text-[10px] text-gray-400 font-bold">{t.grams}</span>
                              </div>
                            </button>
                          ))}
                        </div>
                      ) : !showCustomForm ? (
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
                      ) : null}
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
                            className="flex-1 py-3 px-4 rounded-xl neumorphic-inset border-none outline-none font-bold text-gray-700"
                          />
                          <button 
                            onClick={(e) => { e.preventDefault(); handleAiSearch(customName); }}
                            className="p-3 bg-indigo-500 text-white rounded-xl shadow-lg hover:bg-indigo-600 transition-all active:scale-90"
                          >
                            <Sparkles className="w-5 h-5" />
                          </button>
                        </div>
                        <div className="relative">
                          <label className="text-[10px] font-black text-gray-400 uppercase mb-1 block px-1">{t.carbsPer100}</label>
                          <input 
                            type="number" 
                            placeholder="0"
                            value={customCarbs === 0 ? '' : customCarbs}
                            onChange={(e) => {
                              const val = e.target.value === '' ? 0 : parseFloat(e.target.value);
                              setCustomCarbs(isNaN(val) ? 0 : val);
                            }}
                            className="w-full py-3 px-4 rounded-xl neumorphic-inset border-none outline-none font-black text-emerald-600"
                          />
                        </div>
                        <button 
                          onClick={(e) => { e.preventDefault(); addCustomFood(customName, customCarbs); }}
                          disabled={!customName.trim()}
                          className="w-full py-4 bg-emerald-500 text-white rounded-xl font-black shadow-lg hover:bg-emerald-600 transition-all active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed"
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
                          className="flex flex-col gap-3 bg-white/60 p-3 rounded-2xl shadow-sm border border-emerald-50"
                        >
                          <div className="flex items-center justify-between">
                            <div className="flex items-center gap-3">
                              <div className="w-9 h-9 rounded-xl bg-emerald-500 text-white flex items-center justify-center text-xs font-black shadow-sm">
                                {((item.carbsPer100g * item.weight) / 100).toFixed(1)}
                              </div>
                              <div>
                                <p className="font-black text-gray-800 text-xs">{item.name}</p>
                                <p className="text-[9px] text-gray-400 font-bold uppercase tracking-wider">{item.unit}</p>
                              </div>
                            </div>
                            <div className="flex items-center gap-1">
                              <button 
                                onClick={() => removeFoodFromMeal(item.id)}
                                className="p-2 text-gray-300 hover:text-red-500 transition-colors"
                              >
                                <X className="w-4 h-4" />
                              </button>
                            </div>
                          </div>
                          <div className="grid grid-cols-2 gap-2">
                            <div className="relative">
                              <label className="text-[9px] font-black text-gray-400 uppercase mb-1 block px-1 flex items-center gap-1">
                                <Edit3 size={8} className="text-emerald-500" />
                                {t.weight} (جم)
                              </label>
                              <input 
                                type="number" 
                                value={item.weight === 0 ? '' : item.weight}
                                onChange={(e) => updateItemWeight(item.id, parseFloat(e.target.value) || 0)}
                                className="w-full py-2 px-3 rounded-xl neumorphic-inset text-xs font-black text-emerald-600 outline-none border-none"
                              />
                            </div>
                            <div className="relative">
                              <label className="text-[9px] font-black text-gray-400 uppercase mb-1 block px-1 flex items-center gap-1">
                                <Edit3 size={8} className="text-indigo-500" />
                                {t.carbsPer100}
                              </label>
                              <input 
                                type="number" 
                                value={item.carbsPer100g === 0 ? '' : item.carbsPer100g}
                                onChange={(e) => updateItemCarbs(item.id, parseFloat(e.target.value) || 0)}
                                className="w-full py-2 px-3 rounded-xl neumorphic-inset text-xs font-black text-indigo-600 outline-none border-none"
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
              className="space-y-10"
            >
              {/* Daily Readings Table */}
              <section className="space-y-6">
                <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 px-2">
                  <h2 className="text-2xl font-black text-gray-700">{t.dailyReadings}</h2>
                  <div className="flex items-center gap-3 w-full sm:w-auto">
                    <div className="relative flex-1 sm:flex-none">
                      <input 
                        type="date" 
                        value={logDateFilter}
                        onChange={(e) => setLogDateFilter(e.target.value)}
                        className="w-full sm:w-auto py-2 px-4 rounded-xl neumorphic-inset border-none outline-none text-sm font-bold text-gray-600"
                      />
                      {logDateFilter && (
                        <button 
                          onClick={() => setLogDateFilter('')}
                          className="absolute right-2 top-1/2 -translate-y-1/2 text-gray-400 hover:text-red-500"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                    <button 
                      onClick={addDailyReading}
                      className="flex items-center gap-2 bg-emerald-500 text-white px-4 py-2 rounded-xl font-bold shadow-lg hover:bg-emerald-600 transition-all active:scale-95 whitespace-nowrap"
                    >
                      <Plus className="w-4 h-4" />
                      {t.addRecord}
                    </button>
                  </div>
                </div>

                <div className="overflow-x-auto pb-4">
                  <div className="min-w-[1200px] neumorphic-card overflow-hidden">
                    <table className="w-full text-sm text-center border-collapse">
                      <thead>
                        <tr className="bg-emerald-50 text-emerald-700 font-black border-b border-emerald-100">
                          <th className="p-4 border-r border-emerald-100">{t.date}</th>
                          <th className="p-4 border-r border-emerald-100">{t.beforeBreakfast}</th>
                          <th className="p-4 border-r border-emerald-100">{t.afterBreakfast2h}</th>
                          <th className="p-4 border-r border-emerald-100">{t.beforeLunch}</th>
                          <th className="p-4 border-r border-emerald-100">{t.afterLunch2h}</th>
                          <th className="p-4 border-r border-emerald-100">{t.beforeDinner}</th>
                          <th className="p-4 border-r border-emerald-100">{t.afterDinner2h}</th>
                          <th className="p-4 border-r border-emerald-100">{t.beforeBed}</th>
                          <th className="p-4 border-r border-emerald-100">{t.duringSleep}</th>
                          <th className="p-4 border-r border-emerald-100">{t.notes}</th>
                          <th className="p-4"></th>
                        </tr>
                      </thead>
                      <tbody>
                        {dailyReadings
                          .filter(r => {
                            if (!logDateFilter) return true;
                            // Basic date string matching for simplicity, 
                            // assuming reading.date is in a format that can be compared or partially matched
                            return r.date.includes(logDateFilter.split('-').reverse().join('/')) || 
                                   r.date.includes(logDateFilter);
                          })
                          .map((reading) => (
                          <tr key={reading.id} className="border-b border-gray-100 hover:bg-gray-50 transition-colors">
                            <td className="p-2 border-r border-gray-100 font-bold text-gray-600">
                              <input 
                                type="text" 
                                value={reading.date}
                                onChange={(e) => updateDailyReading(reading.id, 'date', e.target.value)}
                                className="w-full bg-transparent text-center outline-none focus:bg-white focus:shadow-inner rounded py-1"
                              />
                            </td>
                            {[
                              'beforeBreakfast', 'afterBreakfast2h', 'beforeLunch', 'afterLunch2h',
                              'beforeDinner', 'afterDinner2h', 'beforeBed', 'duringSleep'
                            ].map((field) => (
                              <td key={field} className="p-2 border-r border-gray-100">
                                <input 
                                  type="text" 
                                  value={reading[field as keyof DailyReading]}
                                  onChange={(e) => updateDailyReading(reading.id, field as keyof DailyReading, e.target.value)}
                                  className="w-full bg-transparent text-center outline-none focus:bg-white focus:shadow-inner rounded py-1"
                                  placeholder="-"
                                />
                              </td>
                            ))}
                            <td className="p-2 border-r border-gray-100">
                              <input 
                                type="text" 
                                value={reading.notes}
                                onChange={(e) => updateDailyReading(reading.id, 'notes', e.target.value)}
                                className="w-full bg-transparent text-center outline-none focus:bg-white focus:shadow-inner rounded py-1"
                                placeholder="..."
                              />
                            </td>
                            <td className="p-2">
                              <button 
                                onClick={() => deleteDailyReading(reading.id)}
                                className="p-2 text-gray-300 hover:text-red-500 transition-colors"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                    {dailyReadings.length === 0 && (
                      <div className="p-12 text-center text-gray-400 font-medium italic">
                        {language === 'ar' ? 'لا توجد قراءات مسجلة بعد' : 'No readings recorded yet'}
                      </div>
                    )}
                  </div>
                </div>
              </section>

              <div className="flex justify-between items-center px-2">
                <h2 className="text-2xl font-black text-gray-700">{language === 'ar' ? 'سجل الوجبات' : 'Meal History'}</h2>
                <div className="text-sm text-gray-400 font-bold">{history.length} {language === 'ar' ? 'سجلات' : 'entries'}</div>
              </div>

              {history.length > 0 ? (
                <div className="space-y-4">
                  {history
                    .filter(entry => {
                      if (!logDateFilter) return true;
                      return entry.date.includes(logDateFilter.split('-').reverse().join('/')) || 
                             entry.date.includes(logDateFilter);
                    })
                    .map((entry) => (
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
          
          {/* Emergency Tab Content */}
          {activeTab === 'emergency' && (
            <motion.div 
              key="emergency"
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              className="space-y-8"
            >
              <div className="text-center space-y-4">
                <div className="w-24 h-24 bg-red-100 text-red-600 rounded-full flex items-center justify-center mx-auto shadow-xl ring-4 ring-red-50 animate-pulse">
                  <AlertTriangle className="w-12 h-12" />
                </div>
                <h2 className="text-3xl font-black text-gray-800">{t.emergencyTab}</h2>
                <p className="text-gray-500 font-medium">{t.emergencyHelp}</p>
              </div>

              {/* SOS Main Trigger */}
              <button 
                onClick={() => setIsEmergency(true)}
                className="w-full py-10 bg-red-600 text-white rounded-[40px] shadow-2xl shadow-red-200 flex flex-col items-center justify-center gap-4 active:scale-95 transition-all border-b-8 border-red-800 group"
              >
                <div className="p-4 bg-white/20 rounded-full group-hover:bg-white/30 transition-colors">
                  <Activity size={48} className="animate-pulse" />
                </div>
                <span className="text-3xl font-black uppercase tracking-tighter">{t.activeEmergency}</span>
              </button>

              {/* Quick Contact & Info Grid */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                 {/* Contact Card */}
                  <div className="neumorphic-card p-6 space-y-4 flex flex-col">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <div className="p-3 bg-indigo-100 rounded-2xl text-indigo-600">
                          <Phone size={24} />
                        </div>
                        <h3 className="text-lg font-black text-gray-800">{language === 'ar' ? 'جهات اتصال الطوارئ' : 'Emergency Contacts'}</h3>
                      </div>
                      <button 
                        onClick={pickContact}
                        className="p-2 bg-emerald-50 text-emerald-600 rounded-xl hover:bg-emerald-100 transition-all active:scale-90"
                        title={t.importFromContacts}
                      >
                        <UserPlus size={18} />
                      </button>
                    </div>

                    <div className="p-4 neumorphic-inset rounded-2xl flex flex-col gap-2 items-center justify-center bg-gray-50/50 flex-grow">
                      <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest">{t.emergencyPhone}</p>
                      <div className="flex flex-wrap justify-center gap-2">
                        {emergencyPhones.length > 0 ? emergencyPhones.map((p, i) => (
                          <span key={i} className="px-3 py-1 bg-white rounded-lg shadow-sm text-indigo-600 font-black text-sm">
                            {p}
                          </span>
                        )) : <p className="text-2xl font-black text-gray-300">---</p>}
                      </div>
                    </div>
                  </div>

                 {/* Medical Info Card */}
                 <div className="neumorphic-card p-6 space-y-4">
                   <div className="flex items-center gap-3">
                     <div className="p-3 bg-red-100 rounded-2xl text-red-600">
                       <LifeBuoy size={24} />
                     </div>
                     <h3 className="text-xl font-black text-gray-800">{t.allergies}</h3>
                   </div>
                   <textarea 
                     value={allergies}
                     onChange={(e) => {
                       setAllergies(e.target.value);
                       localStorage.setItem('hero_allergies', e.target.value);
                     }}
                     className="w-full p-4 neumorphic-inset rounded-2xl text-sm font-bold min-h-[100px] outline-none border-none bg-gray-50/50"
                     placeholder="..."
                   />
                 </div>
              </div>

              {/* Safety Parameters */}
              <section className="neumorphic-card p-8 space-y-6">
                <div className="flex items-center gap-3 border-b border-gray-100 pb-2">
                  <Settings size={20} className="text-emerald-500" />
                  <h3 className="text-lg font-black text-gray-800">
                    {language === 'ar' ? 'إعدادات الأمان والحماية' : 'Safety & Security Parameters'}
                  </h3>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-6">
                    <div className="space-y-2">
                      <label className="text-[11px] font-black text-gray-500 uppercase flex items-center gap-1">
                        <User size={12} className="text-emerald-500" />
                        {t.age}
                      </label>
                      <input 
                        type="number" 
                        value={userAge}
                        onChange={(e) => {
                          const v = e.target.value ? Number(e.target.value) : '';
                          setUserAge(v);
                          localStorage.setItem('hero_age', v.toString());
                        }}
                        className="w-full p-4 neumorphic-inset rounded-2xl text-lg font-black text-center text-emerald-600 outline-none bg-gray-50/50"
                        placeholder="--"
                      />
                    </div>
                    <div className="space-y-2">
                      <label className="text-[11px] font-black text-gray-500 uppercase flex items-center gap-1">
                        <Scale size={12} className="text-emerald-500" />
                        {language === 'ar' ? 'الوزن (كجم)' : 'Weight (kg)'}
                      </label>
                      <input 
                        type="number" 
                        value={userWeight}
                        onChange={(e) => {
                          const v = e.target.value ? Number(e.target.value) : '';
                          setUserWeight(v);
                          localStorage.setItem('hero_weight', v.toString());
                        }}
                        className="w-full p-4 neumorphic-inset rounded-2xl text-lg font-black text-center text-emerald-600 outline-none bg-gray-50/50"
                        placeholder="--"
                      />
                    </div>
                    <div className="space-y-2 col-span-2 sm:col-span-1">
                      <label className="text-[11px] font-black text-gray-500 uppercase flex items-center gap-1">
                        <Target size={12} className="text-emerald-500" />
                        {t.maxDoseLabel}
                      </label>
                      <input 
                        type="number" 
                        value={maxDailyDose}
                        onChange={(e) => {
                          const v = e.target.value ? Number(e.target.value) : '';
                          setMaxDailyDose(v);
                          localStorage.setItem('hero_max_dose', v.toString());
                        }}
                        className="w-full p-4 neumorphic-inset rounded-2xl text-lg font-black text-center text-emerald-600 outline-none bg-gray-50/50"
                        placeholder="--"
                      />
                    </div>
                </div>
              </section>

              {/* Emergency Guide */}
              <section className="bg-emerald-50 rounded-[40px] p-8 border-2 border-emerald-100 space-y-6 shadow-sm">
                <div className="flex items-center gap-3">
                  <div className="p-3 bg-emerald-500 text-white rounded-2xl shadow-lg">
                    <BookOpen size={24} />
                  </div>
                  <div>
                    <h3 className="text-xl font-black text-emerald-900">{t.emergencyGuide}</h3>
                    <p className="text-emerald-700 text-sm font-medium">{t.emergencyGuideTitle}</p>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {[
                    { t: language === 'ar' ? 'القاعدة 15-15' : '15-15 Rule', d: language === 'ar' ? 'تناول 15جم كربوهيدرات سريعة وانتظر 15 دقيقة.' : 'Take 15g fast carbs, wait 15 min.' },
                    { t: language === 'ar' ? 'اتصل للإسعاف' : 'Call Ambulance', d: language === 'ar' ? 'إذا لم تتحسن الحالة بعد مرتين أو فقدان وعي.' : 'If no improvement or loss of consciousness.' },
                    { t: language === 'ar' ? 'السكر السريع' : 'Fast Sugar', d: language === 'ar' ? 'عسل، عصير، أقراص جلوكوز، أو ملعقة سكر.' : 'Honey, juice, glucose tabs, or sugar spoon.' },
                    { t: language === 'ar' ? 'لا تأكل حلويات دهنية' : 'No Fat Sweets', d: language === 'ar' ? 'الشوكولاتة تبطئ امتصاص السكر، كن حذراً.' : 'Chocolate slows sugar absorption, be careful.' }
                  ].map((step, idx) => (
                    <div key={idx} className="bg-white p-5 rounded-3xl border border-emerald-200 shadow-sm hover:shadow-md transition-shadow">
                       <h4 className="text-emerald-600 font-black mb-1">{step.t}</h4>
                       <p className="text-gray-500 text-xs font-bold leading-relaxed">{step.d}</p>
                    </div>
                  ))}
                </div>
              </section>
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

      {/* Settings Modal */}
      <AnimatePresence>
        {showSettingsModal && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-6 backdrop-blur-md bg-black/40">
            <motion.div 
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 20 }}
              className="neumorphic-card w-full max-w-2xl p-8 max-h-[90vh] overflow-y-auto space-y-8"
            >
              <div className="flex justify-between items-center">
                <h2 className="text-2xl font-black text-gray-800 flex items-center gap-3">
                  <Settings className="w-7 h-7 text-emerald-600" />
                  {language === 'ar' ? 'الإعدادات' : 'Settings'}
                </h2>
                <button onClick={() => setShowSettingsModal(false)} className="p-2 hover:bg-gray-100 rounded-full transition-colors">
                  <X className="w-6 h-6 text-gray-400" />
                </button>
              </div>

              {/* Emergency Profile Section */}
              <section className="space-y-6">
                <div className="flex items-center justify-between border-b border-gray-100 pb-2">
                  <h3 className="text-sm font-black text-gray-400 uppercase tracking-widest flex items-center gap-2">
                    <LifeBuoy className="w-4 h-4 text-red-500" />
                    {language === 'ar' ? 'ملف الطوارئ والأمان' : 'Emergency & Safety Profile'}
                  </h3>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                  <div className="space-y-2">
                    <label className="text-[11px] font-black text-gray-500 uppercase flex items-center gap-2 px-2">
                      <User size={12} className="text-emerald-500" />
                      {t.age}
                    </label>
                    <input 
                      type="number" 
                      value={userAge}
                      onChange={(e) => {
                        const val = e.target.value ? Number(e.target.value) : '';
                        setUserAge(val);
                        localStorage.setItem('hero_age', val.toString());
                      }}
                      className="w-full p-4 rounded-2xl neumorphic-inset border-none outline-none text-lg font-bold text-center text-gray-700"
                      placeholder="--"
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-[11px] font-black text-gray-500 uppercase flex items-center gap-2 px-2">
                      <Scale size={12} className="text-emerald-500" />
                      {language === 'ar' ? 'الوزن (كجم)' : 'Weight (kg)'}
                    </label>
                    <input 
                      type="number" 
                      value={userWeight}
                      onChange={(e) => {
                        const val = e.target.value ? Number(e.target.value) : '';
                        setUserWeight(val);
                        localStorage.setItem('hero_weight', val.toString());
                      }}
                      className="w-full p-4 rounded-2xl neumorphic-inset border-none outline-none text-lg font-bold text-center text-gray-700"
                      placeholder="--"
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-[11px] font-black text-gray-500 uppercase flex items-center gap-2 px-2">
                      <Target size={12} className="text-emerald-500" />
                      {language === 'ar' ? 'الحد اليومي' : 'Daily Limit'}
                    </label>
                    <input 
                      type="number" 
                      value={maxDailyDose}
                      onChange={(e) => {
                        const val = e.target.value ? Number(e.target.value) : '';
                        setMaxDailyDose(val);
                        localStorage.setItem('hero_max_dose', val.toString());
                      }}
                      className="w-full p-4 rounded-2xl neumorphic-inset border-none outline-none text-lg font-bold text-center text-gray-700"
                      placeholder="--"
                    />
                  </div>
                  
                  <div className="space-y-3 col-span-1 sm:col-span-2">
                    <div className="flex justify-between items-center px-2">
                      <label className="text-[11px] font-black text-gray-500 uppercase flex items-center gap-2">
                        <Phone size={12} className="text-emerald-500" />
                        {t.emergencyContacts}
                      </label>
                      <button 
                        onClick={pickContact}
                        className="p-2 bg-emerald-50 text-emerald-600 rounded-xl hover:bg-emerald-100 transition-all active:scale-90"
                        title={t.importFromContacts}
                      >
                        <UserPlus size={18} />
                      </button>
                    </div>
                    
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {emergencyPhones.map((phone, idx) => (
                        <div key={idx} className="relative group">
                          <input 
                            type="tel" 
                            value={phone}
                            onChange={(e) => {
                              const newPhones = [...emergencyPhones];
                              newPhones[idx] = e.target.value;
                              setEmergencyPhones(newPhones);
                              localStorage.setItem('hero_emergency_phone', JSON.stringify(newPhones));
                            }}
                            className="w-full p-4 rounded-2xl neumorphic-inset border-none outline-none text-base font-bold pr-12 text-center text-gray-700"
                            placeholder="000 000 000"
                          />
                          <button 
                            onClick={() => {
                              const newPhones = emergencyPhones.filter((_, i) => i !== idx);
                              setEmergencyPhones(newPhones);
                              localStorage.setItem('hero_emergency_phone', JSON.stringify(newPhones));
                            }}
                            className="absolute right-3 top-1/2 -translate-y-1/2 p-2 text-red-400 hover:text-red-500 transition-colors bg-white/50 rounded-lg backdrop-blur-sm"
                          >
                            <Trash2 size={16} />
                          </button>
                        </div>
                      ))}
                      
                      <button 
                        onClick={() => setEmergencyPhones([...emergencyPhones, ''])}
                        className="w-full py-4 rounded-2xl neumorphic-flat text-emerald-600 text-sm font-bold flex items-center justify-center gap-2 hover:bg-emerald-50 transition-all border border-emerald-100/50"
                      >
                        <PlusCircle size={18} />
                        {language === 'ar' ? 'إضافة رقم' : 'Add Number'}
                      </button>
                    </div>
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="text-[11px] font-black text-gray-500 uppercase flex items-center gap-2 px-2">
                    <AlertCircle size={12} className="text-red-500" />
                    {t.allergies}
                  </label>
                  <textarea 
                    value={allergies}
                    onChange={(e) => {
                      setAllergies(e.target.value);
                      localStorage.setItem('hero_allergies', e.target.value);
                    }}
                    placeholder={language === 'ar' ? 'اكتب أي حساسيات هنا...' : 'List any allergies here...'}
                    className="w-full p-5 rounded-3xl neumorphic-inset border-none outline-none text-base font-medium min-h-[120px] text-gray-700 leading-relaxed"
                  />
                </div>
                
                <div className="flex gap-4 p-4 bg-amber-50 rounded-2xl border border-amber-100/50">
                  <Info size={18} className="text-amber-500 shrink-0" />
                  <p className="text-[11px] font-medium text-amber-800 leading-snug">
                    {t.medicalInfoNote}
                  </p>
                </div>
              </section>

              {/* Language Section */}
              <section className="space-y-4">
                <h3 className="text-sm font-black text-gray-400 uppercase tracking-widest flex items-center gap-2">
                  <Globe className="w-4 h-4" />
                  {language === 'ar' ? 'اللغة' : 'Language'}
                </h3>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                  {(Object.keys(languages) as LanguageCode[]).map((code) => (
                    <button
                      key={code}
                      onClick={() => setLanguage(code)}
                      className={`p-3 rounded-xl text-center transition-all ${language === code ? 'bg-emerald-100 text-emerald-600 font-black border-2 border-emerald-500' : 'bg-gray-50 border-2 border-transparent hover:bg-gray-100'}`}
                    >
                      <p className="text-sm">{languages[code].nativeName}</p>
                    </button>
                  ))}
                </div>
              </section>

              {/* Notifications Section */}
              <section className="space-y-4">
                <h3 className="text-sm font-black text-gray-400 uppercase tracking-widest flex items-center gap-2">
                  <Bell className="w-4 h-4" />
                  {language === 'ar' ? 'الإشعارات' : 'Notifications'}
                </h3>
                <div className="flex flex-col sm:flex-row gap-4">
                  <button 
                    onClick={requestNotificationPermission}
                    className={`flex-1 py-4 rounded-2xl font-bold flex items-center justify-center gap-3 transition-all ${isNotificationEnabled ? 'bg-emerald-100 text-emerald-600' : 'bg-emerald-500 text-white shadow-lg'}`}
                  >
                    <Bell className="w-5 h-5" />
                    {isNotificationEnabled ? (language === 'ar' ? 'مفعلة' : 'Enabled') : (language === 'ar' ? 'تفعيل الإشعارات' : 'Enable Notifications')}
                  </button>
                  <button 
                    onClick={testNotification}
                    className="flex-1 py-4 rounded-2xl font-bold bg-white border-2 border-gray-100 text-gray-600 hover:bg-gray-50 transition-all flex items-center justify-center gap-3"
                  >
                    <Sparkles className="w-5 h-5" />
                    {language === 'ar' ? 'اختبار إشعار' : 'Test Notification'}
                  </button>
                </div>
              </section>

              {/* Data Section */}
              <section className="space-y-4">
                <h3 className="text-sm font-black text-gray-400 uppercase tracking-widest flex items-center gap-2">
                  <Save className="w-4 h-4" />
                  {language === 'ar' ? 'البيانات والملفات' : 'Data & Files'}
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <button 
                    onClick={handleExportLocal}
                    className="p-4 rounded-2xl bg-white border-2 border-gray-100 hover:border-emerald-500 transition-all flex items-center gap-4"
                  >
                    <div className="p-3 bg-emerald-100 rounded-xl text-emerald-600">
                      <FileDown className="w-6 h-6" />
                    </div>
                    <div className="text-left">
                      <p className="font-bold text-gray-800">{language === 'ar' ? 'تصدير البيانات' : 'Export Data'}</p>
                      <p className="text-[10px] text-gray-400 uppercase font-black">JSON Backup</p>
                    </div>
                  </button>
                  <button 
                    onClick={() => importInputRef.current?.click()}
                    className="p-4 rounded-2xl bg-white border-2 border-gray-100 hover:border-emerald-500 transition-all flex items-center gap-4"
                  >
                    <div className="p-3 bg-indigo-100 rounded-xl text-indigo-600">
                      <FileJson className="w-6 h-6" />
                    </div>
                    <div className="text-left">
                      <p className="font-bold text-gray-800">{language === 'ar' ? 'استيراد البيانات' : 'Import Data'}</p>
                      <p className="text-[10px] text-gray-400 uppercase font-black">JSON Restore</p>
                    </div>
                  </button>

                  <input type="file" ref={importInputRef} onChange={handleImportLocal} className="hidden" accept="application/json" />
                  
                  <button 
                    onClick={() => pdfInputRef.current?.click()}
                    className="p-4 rounded-2xl bg-white border-2 border-gray-100 hover:border-emerald-500 transition-all flex items-center gap-4"
                  >
                    <div className="p-3 bg-amber-100 rounded-xl text-amber-600">
                      {isPdfLoading ? <Loader2 className="w-6 h-6 animate-spin" /> : <FileUp className="w-6 h-6" />}
                    </div>
                    <div className="text-left">
                      <p className="font-bold text-gray-800">{language === 'ar' ? 'تحميل PDF' : 'Upload PDF'}</p>
                      <p className="text-[10px] text-gray-400 uppercase font-black">Food List</p>
                    </div>
                  </button>
                  <input type="file" ref={pdfInputRef} onChange={handlePdfUpload} className="hidden" accept="application/pdf" />

                  <button 
                    onClick={() => {
                      setShowSettingsModal(false);
                      setShowResetModal(true);
                    }}
                    className="p-4 rounded-2xl bg-red-50 border-2 border-transparent hover:border-red-500 transition-all flex items-center gap-4"
                  >
                    <div className="p-3 bg-red-100 rounded-xl text-red-600">
                      <RotateCcw className="w-6 h-6" />
                    </div>
                    <div className="text-left">
                      <p className="font-bold text-red-600">{language === 'ar' ? 'البدء من جديد' : 'Start Fresh'}</p>
                      <p className="text-[10px] text-red-400 uppercase font-black">Clear All Data</p>
                    </div>
                  </button>
                </div>
              </section>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Reset Confirmation Modal */}
      <AnimatePresence>
        {showResetModal && (
          <div className="fixed inset-0 z-[110] flex items-center justify-center p-6 backdrop-blur-md bg-black/40">
            <motion.div 
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.9 }}
              className="neumorphic-card w-full max-w-md p-8 text-center space-y-6"
            >
              <div className="w-20 h-20 bg-red-100 text-red-600 rounded-full flex items-center justify-center mx-auto shadow-inner">
                <RotateCcw className="w-10 h-10" />
              </div>
              <div className="space-y-2">
                <h2 className="text-2xl font-black text-gray-800">
                  {language === 'ar' ? 'البدء من جديد؟' : 'Start Fresh?'}
                </h2>
                <p className="text-gray-500 font-medium">
                  {language === 'ar' 
                    ? 'سيتم مسح جميع البيانات المسجلة والإعدادات والعودة لشاشة الترحيب.' 
                    : 'All recorded data and settings will be cleared, and you will return to the onboarding screen.'}
                </p>
              </div>
              <div className="flex gap-4">
                <button 
                  onClick={() => setShowResetModal(false)}
                  className="flex-1 py-4 rounded-2xl font-bold text-gray-500 hover:bg-gray-100 transition-all font-black text-xs uppercase tracking-widest"
                >
                  {language === 'ar' ? 'إلغاء' : 'Cancel'}
                </button>
                <button 
                  onClick={handleResetApp}
                  className="flex-1 py-4 rounded-2xl font-bold bg-red-500 text-white shadow-lg hover:bg-red-600 transition-all active:scale-95 font-black text-xs uppercase tracking-widest border-b-4 border-red-700"
                >
                  {language === 'ar' ? 'تأكيد المسح' : 'Confirm Reset'}
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Meal Selection Modal */}
      <AnimatePresence>
        {showMealSelection && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-black/60 backdrop-blur-md"
          >
            <motion.div 
              initial={{ scale: 0.9, y: 20 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.9, y: 20 }}
              className="w-full max-w-md bg-white rounded-[40px] p-8 space-y-6 shadow-2xl overflow-hidden"
            >
              <div className="text-center space-y-2">
                <h3 className="text-2xl font-black text-gray-800">{t.selectTime}</h3>
                <p className="text-gray-500 font-bold">{mgDl} mg/dL</p>
              </div>

              <div className="grid grid-cols-1 gap-3 max-h-[60vh] overflow-y-auto px-2 py-1">
                {[
                  { key: 'beforeBreakfast', label: t.mealContexts.beforeBreakfast },
                  { key: 'afterBreakfast2h', label: t.mealContexts.afterBreakfast },
                  { key: 'beforeLunch', label: t.mealContexts.beforeLunch },
                  { key: 'afterLunch2h', label: t.mealContexts.afterLunch },
                  { key: 'beforeDinner', label: t.mealContexts.beforeDinner },
                  { key: 'afterDinner2h', label: t.mealContexts.afterDinner },
                  { key: 'beforeBed', label: t.mealContexts.beforeBed },
                  { key: 'duringSleep', label: t.mealContexts.duringSleep }
                ].map((item) => (
                  <button
                    key={item.key}
                    onClick={() => addReadingToLog(item.key as keyof DailyReading)}
                    className="w-full py-4 px-6 rounded-2xl neumorphic-flat text-gray-700 font-bold hover:bg-emerald-50 hover:text-emerald-600 transition-all border border-transparent hover:border-emerald-200 active:scale-[0.98]"
                  >
                    {item.label}
                  </button>
                ))}
              </div>

              <button 
                onClick={() => setShowMealSelection(false)}
                className="w-full py-4 text-gray-400 font-black uppercase text-sm tracking-widest hover:text-gray-600 transition-colors"
              >
                {t.cancel}
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Emergency Overlay */}
      <AnimatePresence>
        {isEmergency && (
          <div className="fixed inset-0 z-[200] bg-red-600 flex flex-col p-6 text-white overflow-hidden overflow-y-auto">
            <motion.div 
              initial={{ scale: 0.8, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              className="container mx-auto max-w-lg flex-1 flex flex-col items-center justify-center text-center space-y-8 py-10"
            >
              <div className="animate-pulse bg-white/20 p-8 rounded-full border-4 border-white shadow-2xl">
                <AlertTriangle size={80} className="text-white" />
              </div>
              
              <div className="space-y-2">
                <h1 className="text-4xl font-black uppercase tracking-tighter shadow-sm">{t.emergencyTitle}</h1>
                <p className="text-xl font-medium opacity-90">{t.emergencyDesc}</p>
                <div className="text-6xl font-black bg-white/20 py-4 px-8 rounded-[40px] inline-block mt-4 border-2 border-white/30 backdrop-blur-md shadow-inner">
                  {mgDl} <span className="text-2xl opacity-70 italic font-medium">mg/dL</span>
                </div>

                {/* Live Map with Fallback */}
                {coords && (
                  <div className="w-full h-48 mt-6 rounded-[32px] overflow-hidden border-2 border-white/30 shadow-2xl relative">
                    <MapContainer 
                      center={coords} 
                      zoom={15} 
                      style={{ height: '100%', width: '100%' }}
                      scrollWheelZoom={false}
                      zoomControl={false}
                    >
                      {!mapError && MAPTILER_KEY ? (
                        <TileLayer
                          url={`https://api.maptiler.com/maps/streets-v2/{z}/{x}/{y}.png?key=${MAPTILER_KEY}`}
                          // @ts-ignore
                          onError={() => setMapError(true)}
                        />
                      ) : (
                        <TileLayer
                          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                        />
                      )}
                      <Marker position={coords} />
                      <MapUpdater center={coords} />
                    </MapContainer>
                  </div>
                )}
              </div>

              <div className="w-full space-y-4">
                <a 
                  href="tel:123"
                  className="w-full h-20 bg-white text-red-600 rounded-[32px] flex items-center justify-center gap-4 text-2xl font-black shadow-2xl active:scale-95 transition-all"
                >
                  <Phone size={32} />
                  {t.callAmbulance}
                </a>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {emergencyPhones.map((phone, idx) => (
                    <a 
                      key={idx}
                      href={`tel:${phone}`}
                      className="h-20 bg-red-500 border-2 border-white/40 rounded-[32px] flex items-center justify-center gap-2 text-lg font-black active:scale-95 transition-all shadow-xl"
                    >
                      <Phone size={24} />
                      {emergencyPhones.length > 1 ? `${language === 'ar' ? 'اتصال بـ' : 'Call'} ${idx + 1}` : (language === 'ar' ? 'اتصال بالطوارئ' : 'Call Contact')}
                    </a>
                  ))}
                  {/* Action: Search for nearby help on Google Maps. 
                      User provided specific clinical/hospital link for default definition. */}
                  <button 
                    onClick={() => {
                        window.open(`https://maps.app.goo.gl/g6kLVZUgDFz6CL8q6`, '_blank');
                    }}
                    className="h-20 bg-red-500 border-2 border-white/40 rounded-[32px] flex items-center justify-center gap-2 text-lg font-black active:scale-95 transition-all shadow-xl"
                  >
                    <Navigation size={24} />
                    {t.nearestHospital}
                  </button>
                </div>

                <div className="p-6 bg-white/10 rounded-[32px] border border-white/20 space-y-3 text-left">
                   <div className="flex items-center gap-3 text-red-100 font-bold uppercase text-[10px] tracking-widest opacity-70">
                     <LifeBuoy size={16} />
                     {t.allergies}
                   </div>
                   <p className="font-bold text-lg leading-snug">{allergies || 'N/A'}</p>
                </div>

                <button 
                  onClick={() => {
                    const msg = t.distressMessage
                      .replace('{name}', userName)
                      .replace('{reading}', mgDl.toString())
                      .replace('{location}', location || 'Unknown');
                    
                    emergencyPhones.forEach((phone, idx) => {
                      setTimeout(() => {
                        window.open(`sms:${phone}?body=${encodeURIComponent(msg)}`);
                      }, idx * 500);
                    });
                  }}
                  className="w-full h-16 bg-white/10 border border-white/30 rounded-[32px] flex items-center justify-center gap-3 font-bold hover:bg-white/30 transition-all text-sm uppercase tracking-wider"
                >
                  <Send size={20} />
                  {language === 'ar' ? 'إرسال رسائل استغاثة للكل' : 'Send SOS Messages to All'}
                </button>

                <button 
                  onClick={() => setIsEmergency(false)}
                  className="w-full h-20 bg-emerald-500 rounded-[32px] flex items-center justify-center gap-3 font-black text-xl shadow-lg active:scale-95 transition-all border-b-8 border-emerald-700 mt-6"
                >
                  <CheckCircle2 size={32} />
                  {t.tookSugar}
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Dose Warning Modal */}
      <AnimatePresence>
        {isDoseWarning && (
          <div className="fixed inset-0 z-[120] flex items-center justify-center p-6 backdrop-blur-md bg-black/40">
            <motion.div 
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.9 }}
              className="neumorphic-card w-full max-w-md p-8 text-center space-y-6 border-4 border-amber-400"
            >
              <div className="w-20 h-20 bg-amber-100 text-amber-600 rounded-full flex items-center justify-center mx-auto shadow-inner">
                <AlertTriangle className="w-10 h-10" />
              </div>
              <div className="space-y-2">
                <h2 className="text-2xl font-black text-gray-800">
                  {language === 'ar' ? 'تنبيه أمان الجرعة' : 'Dose Safety Warning'}
                </h2>
                <p className="text-gray-500 font-medium leading-relaxed">
                  {t.doseLimitWarning}
                </p>
                <div className="p-4 bg-gray-50 rounded-2xl flex justify-between items-center text-sm font-bold mt-4 shadow-inner">
                   <span className="text-gray-400 uppercase tracking-widest">{language === 'ar' ? 'الحد اليومي المعتاد' : 'Max Daily Limit'}</span>
                   <span className="text-gray-800 bg-white px-3 py-1 rounded-lg border border-gray-200">{maxDailyDose} {t.units}</span>
                </div>
              </div>
              <div className="flex gap-4">
                <button 
                  onClick={() => setIsDoseWarning(false)}
                  className="flex-1 py-4 rounded-2xl font-bold text-gray-500 hover:bg-gray-100 transition-all neumorphic-card active:scale-95"
                >
                  {language === 'ar' ? 'إلغاء' : 'Cancel'}
                </button>
                <button 
                  onClick={() => {
                    setIsDoseWarning(false);
                    // Manually trigger save with bypass
                    const bypassEntry: HistoryEntry = {
                      id: Date.now().toString(),
                      date: new Date().toLocaleString(language === 'ar' ? 'ar-EG' : 'en-US'),
                      meal,
                      carbs: totalCarbs,
                      insulin: insulinDose,
                      items: [...currentMealItems]
                    };
                    const updatedHistory = [bypassEntry, ...history];
                    setHistory(updatedHistory);
                    localStorage.setItem('hero_history', JSON.stringify(updatedHistory));
                    setCurrentMealItems([]);
                    alert(language === 'ar' ? 'تم الحفظ رغم تخطي الحد!' : 'Saved despite exceeding limit!');
                  }}
                  className="flex-1 py-4 rounded-2xl font-bold bg-amber-500 text-white shadow-lg hover:bg-amber-600 transition-all active:scale-95 border-b-4 border-amber-700"
                >
                  {t.confirmDose}
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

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
      <footer className="fixed bottom-0 left-0 right-0 p-4 z-50">
        <div className="container mx-auto max-w-2xl px-2">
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
