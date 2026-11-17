/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef, useMemo, useCallback, Suspense, lazy } from 'react';
import { secureStorage } from './lib/storage';
import { Capacitor } from '@capacitor/core';
import { Filesystem, Directory, Encoding } from '@capacitor/filesystem';
import { Share } from '@capacitor/share';
import { scheduleNotifications, get15MinBefore } from './services/notificationService';
import { 
  HeroProfile, 
  HeroAchievementFlags,
  normalizeDigits,
  getStoredHeroes, 
  saveStoredHeroes, 
  getActiveHeroId, 
  setActiveHeroId 
} from './lib/heroProfiles';
import { calculateHeroAgeDetails } from './lib/ageCalculator';
import { 
  triggerImpactLight, 
  triggerImpactMedium, 
  triggerImpactHeavy, 
  triggerNotificationSuccess, 
  triggerSelectionChanged 
} from './lib/haptics';
import { 
  Calculator, 
  History as HistoryIcon, 
  Trophy, 
  Search, 
  Settings, 
  Menu,
  ChevronRight,
  ChevronDown,
  Users,
  Calendar,
  Cake,
  Gift,
  Sparkles,
  PartyPopper,
  RotateCcw,
  Globe, 
  Plus,
  Minus,
  Apple,
  Utensils,
  Moon,
  Sun,
  Cookie,
  Clock,
  Mic,
  Image as ImageIcon,
  User,
  CheckCircle2,
  ShieldCheck,
  Lightbulb,
  Heart,
  Wind,
  Trash2,
  Save,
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
  PieChart,
  UserPlus,
  PlusCircle,
  AlertCircle,
  RefreshCw,
  Key,
  FileSpreadsheet,
  Cloud,
  CloudOff,
  Lock,
  Unlock,
  Flame,
  Database,
  Cpu,
  Terminal,
  Bug,
  Zap,
  ExternalLink,
  Link2,
  HelpCircle,
  GripVertical,
  Compass
} from 'lucide-react';
import { syncDailyReadingsWithRemote, getLastRemoteSyncTimestamp } from './services/cloudSyncService';
import { secretLogger } from './lib/secretLogger';
import { sendEncryptedApiCall } from './lib/secureApi';
import { backupToDrive, restoreFromDrive } from './lib/driveSync';
import { auth, onAuthStateChanged } from './firebase';
import { DualCloudSyncCard } from './components/DualCloudSyncCard';
import { AccountAuthModal } from './components/AccountAuthModal';
import AppTourGuide from './components/AppTourGuide';
import {
  AuthAccountSession,
  AuthSyncOutcome,
  getSavedAuthSession,
  saveAuthSession,
  SyncPayloadInput,
} from './lib/authSyncService';
import { AllHeroUserData, EncryptedVaultBundle, restoreDualEncryptedVault } from './lib/dualCloudSync';
import { ensureTestAccountSeeded, TEST_ACCOUNT_EMAIL, TEST_HERO_ID } from './lib/connectionTester';
import { motion, AnimatePresence, Reorder } from 'motion/react';

const SecretLogConsole = lazy(() => import('./components/SecretLogConsole').then(m => ({ default: m.SecretLogConsole })));
const GodModeTestModal = lazy(() => import('./components/GodModeTestModal').then(m => ({ default: m.GodModeTestModal })));
const SecretLogView = lazy(() => import('./components/SecretLogView').then(m => ({ default: m.SecretLogView })));
const GodModeView = lazy(() => import('./components/GodModeView').then(m => ({ default: m.GodModeView })));
const ChildHealthModal = lazy(() => import('./components/ChildHealthModal').then(m => ({ default: m.ChildHealthModal })));
const InsulinGoalModal = lazy(() => import('./components/InsulinGoalModal').then(m => ({ default: m.InsulinGoalModal })));
const AboutDeveloperModal = lazy(() => import('./components/AboutDeveloperModal'));
const GoogleHealthConnectorModal = lazy(() => import('./components/GoogleHealthConnectorModal'));
const UnifiedHealthConnectorModal = lazy(() => import('./components/UnifiedHealthConnectorModal').then(m => ({ default: m.UnifiedHealthConnectorModal })));
const HeroHealthOverview = lazy(() => import('./components/HeroHealthOverview').then(m => ({ default: m.HeroHealthOverview })));
const HeroSwitcherModal = lazy(() => import('./components/HeroSwitcherModal'));
const BirthdayPartyModal = lazy(() => import('./components/BirthdayPartyModal'));
const PlaywrightAuditScanner = lazy(() => import('./components/PlaywrightAuditScanner'));
const SugarTrendChart = lazy(() => import('./components/SugarTrendChart'));
const EmergencyMap = lazy(() => import('./components/EmergencyMap'));
import {
  SpringPressButton,
  PullToRefreshContainer,
  RollingNumber,
  ExpandableCard,
  SuccessTick
} from './components/AnimationTricks';
import FoodPortionModal, { FoodPortionTarget } from './components/FoodPortionModal';
import LazyFallbackScreen from './components/LazyFallbackScreen';
import DopamineCheckInButton from './components/DopamineCheckInButton';
import EntrainmentPulseRing from './components/EntrainmentPulseRing';
import BiophilicHapticCard from './components/BiophilicHapticCard';
import { AchievementsHub } from './components/AchievementsHub';
import AchievementUnlockCelebration from './components/AchievementUnlockCelebration';
import {
  Achievement,
  ACHIEVEMENTS_LIST,
  evaluateAchievements,
  unlockAllAchievementsInStorage,
  resetAchievementsInStorage
} from './lib/achievements';
import { healthManager, subscribeToHealthUpdates } from './services/healthKitAndFitService';
import { foodDatabase, FoodItem } from './data/foods';
import { estimateCarbs, CarbEstimation, translateFoodNames } from './services/geminiService';
import { saveReadingsToAndroidDataFolder, loadReadingsFromAndroidDataFolder } from './lib/androidDataStorage';
import { translations, languages, LanguageCode } from './translations';
import { requestAllAppPermissions } from './permissions';
import { setupSosNotificationChannel } from './lib/sosNotifications';
import { searchOfflineDb } from './offline-db-food';
import { LocalNotifications } from '@capacitor/local-notifications';
import { unifiedAiSearch } from './services/unifiedAiService';
// @ts-ignore
import reshaper from 'arabic-persian-reshaper';
import { safeJsonParse, generateId, cn } from './lib/utils';

// @ts-ignore
const MAPTILER_KEY = import.meta.env.VITE_MAPTILER_API_KEY;

const QUICK_SNACKS = [
  { id: 'apple', nameAr: 'تفاحة خضراء', nameEn: 'Green Apple', carbs: 15, unit: '1 piece', icon: '🍏', bg: 'bg-emerald-50/80 dark:bg-emerald-950/40 border-emerald-200/80 dark:border-emerald-800/60' },
  { id: 'yogurt', nameAr: 'زبادي يوناني', nameEn: 'Greek Yogurt', carbs: 6, unit: '1 pack', icon: '🥛', bg: 'bg-blue-50/80 dark:bg-blue-950/40 border-blue-200/80 dark:border-blue-800/60' },
  { id: 'almonds', nameAr: 'حفنة لوز', nameEn: 'Almonds Handful', carbs: 4, unit: '30g', icon: '🥜', bg: 'bg-amber-50/80 dark:bg-amber-950/40 border-amber-200/80 dark:border-amber-800/60' },
  { id: 'egg', nameAr: 'بيضة مسلوقة', nameEn: 'Boiled Egg', carbs: 0.6, unit: '1 piece', icon: '🥚', bg: 'bg-yellow-50/80 dark:bg-yellow-950/40 border-yellow-200/80 dark:border-yellow-800/60' },
  { id: 'cucumber', nameAr: 'خيار وحمص', nameEn: 'Cucumber & Hummus', carbs: 8, unit: '1 bowl', icon: '🥒', bg: 'bg-teal-50/80 dark:bg-teal-950/40 border-teal-200/80 dark:border-teal-800/60' },
  { id: 'strawberry', nameAr: 'طبق فراولة', nameEn: 'Strawberries', carbs: 11, unit: '100g', icon: '🍓', bg: 'bg-rose-50/80 dark:bg-rose-950/40 border-rose-200/80 dark:border-rose-800/60' },
  { id: 'darkchoc', nameAr: 'شوكولاتة داكنة 85%', nameEn: 'Dark Chocolate 85%', carbs: 7, unit: '2 squares', icon: '🍫', bg: 'bg-amber-100/60 dark:bg-amber-950/50 border-amber-300/80 dark:border-amber-700/60' },
  { id: 'ricecake', nameAr: 'كعك أرز بالجبن', nameEn: 'Rice Cake & Cheese', carbs: 9, unit: '1 piece', icon: '🍘', bg: 'bg-orange-50/80 dark:bg-orange-950/40 border-orange-200/80 dark:border-orange-800/60' },
  { id: 'avocado', nameAr: 'نصف أفوكادو', nameEn: 'Half Avocado', carbs: 3, unit: '1/2 pc', icon: '🥑', bg: 'bg-lime-50/80 dark:bg-lime-950/40 border-lime-200/80 dark:border-lime-800/60' },
  { id: 'popcorn', nameAr: 'فشار طازج', nameEn: 'Air Popcorn', carbs: 12, unit: '1 cup', icon: '🍿', bg: 'bg-yellow-100/60 dark:bg-yellow-950/50 border-yellow-300/80 dark:border-yellow-700/60' }
];

const reshapeArabic = (text: string): string => {
  if (!text) return text;
  try {
    if (/[\u0600-\u06FF]/.test(text)) {
      // @ts-ignore
      return reshaper.ArabicShaper.convertArabic(text);
    }
  } catch (err) {
    console.error('Error shaping Arabic:', err);
  }
  return text;
};

type MealType = 'breakfast' | 'lunch' | 'dinner' | 'snack';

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
  mealTiming?: 'before' | 'after';
  icRatioUsed?: number;
  carbs: number;
  insulin: number;
  items: MealItem[];
}

export interface ExtraReading {
  id: string;
  time: string;
  label: string;
  mgdl: string;
}

export type DailyMealField =
  | 'beforeBreakfast'
  | 'afterBreakfast2h'
  | 'beforeLunch'
  | 'afterLunch2h'
  | 'beforeDinner'
  | 'afterDinner2h'
  | 'beforeBed'
  | 'duringSleep';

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
  extraReadings?: ExtraReading[];
}

interface AutoBackup {
  id: string;
  timestamp: number;
  dateStr: string;
  dailyReadingsCount: number;
  reason: string;
  data: string;
}

const HERO_CONTENT = {
  encouragements: {
    en: [
      "You are stronger than diabetes, Hero!",
      "New day, new strength. You are amazing!",
      "Managing your health is your true superpower.",
      "We're proud of your discipline, Champion.",
      "Every small step is a massive victory."
    ],
    ar: [
      "أنت أقوى من السكري يا بطل!",
      "يوم جديد، قوة جديدة، أنت مذهل!",
      "إدارتك لصحتك هي بطولتك الحقيقية.",
      "فخورون بك وبانضباطك يا بطل الأبطال.",
      "كل خطوة صغيرة هي انتصار كبير."
    ]
  },
  advices: [
    {
      en: {
        title: "Carb Counting Mastery",
        text: "Hero, mastering carb counting is your secret weapon! Focus on net carbs by subtracting fiber. It helps you precisely match your insulin for perfectly balanced energy levels."
      },
      ar: {
        title: "احتراف حساب الكربوهيدرات",
        text: "يا بطل، إتقان حساب الكربوهيدرات هو سلاحك السري! ركز على الكربوهيدرات الصافية بخصم الألياف. هذا يساعدك على مطابقة الأنسولين بدقة للحصول على طاقة متوازنة."
      }
    },
    {
      en: {
        title: "The Power of Movement",
        text: "Every step counts! Regular exercise acts like invisible insulin for your body, making your cells more receptive and keeping your glucose levels steady. Stay active, stay strong!"
      },
      ar: {
        title: "قوة الحركة والنشاط",
        text: "كل خطوة محسوبة! التمرين المنتظم يعمل كأنسولين خفي لجسمك، مما يجعل خلاياك أكثر استجابة ويحافظ على استقرار مستويات السكر. ابق نشطاً وقوياً!"
      }
    },
    {
      en: {
        title: "Meal Prep Like a Pro",
        text: "A prepared Hero is an unbeatable Hero. Prepping healthy meals in advance reduces impulsive eating, controls portions, and ensures you always have diabetes-friendly fuel ready."
      },
      ar: {
        title: "تجهيز الوجبات باحترافية",
        text: "البطل المستعد لا يُهزم. تجهيز وجبات صحية مسبقاً يقلل من الأكل الاندفاعي، ويتحكم في الحصص، ويضمن لك دائماً وقوداً مناسباً للسكري جاهزاً لك."
      }
    },
    {
      en: {
        title: "Smart Snacks",
        text: "Arm yourself with smart snacks! Nuts, seeds, and Greek yogurt provide protein and healthy fats that stabilize your blood sugar without the sudden spikes. True Hero fuel."
      },
      ar: {
        title: "وجبات خفيفة ذكية",
        text: "سلح نفسك بالوجبات الخفيفة الذكية! المكسرات، البذور، والزبادي اليوناني توفر بروتيناً ودهوناً صحية تستقر بها مستويات السكر دون ارتفاعات مفاجئة. وقود الأبطال الحقيقي."
      }
    },
    {
      en: {
        title: "Hydration Station",
        text: "Never underestimate water, Hero. Staying hydrated helps your kidneys flush out excess glucose. Keep that water bottle handy and keep your body running at peak performance!"
      },
      ar: {
        title: "محطة الترطيب",
        text: "لا تستهن بالماء أبداً يا بطل. البقاء رطباً يساعد كليتيك على طرد السكر الزائد. أبقِ زجاجة الماء في متناول يدك وحافظ على عمل جسمك بأعلى أداء!"
      }
    }
  ]
};




const getLocalYMD = (date: Date = new Date()) => {
  return `${date.getFullYear()}-${String(date.getMonth()+1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
};

export default function App() {
  // Unified Brain Search State
  const [isUnifiedLoading, setIsUnifiedLoading] = useState(false);
  const [unifiedStatusMessage, setUnifiedStatusMessage] = useState<{ system: string; source: string; cached?: boolean } | null>(null);

  // Multi-Hero / Family Heroes State
  const [heroesList, setHeroesList] = useState<HeroProfile[]>([]);
  const [activeHeroId, setActiveHeroIdState] = useState<string | null>(null);
  const [showHeroSwitcherModal, setShowHeroSwitcherModal] = useState(false);
  const returnToHeroIdRef = useRef<string | null>(null);

  // User State
  const [userName, setUserName] = useState('');
  const [userAge, setUserAge] = useState<number | ''>('');
  const [userGender, setUserGender] = useState<'male' | 'female'>('male');
  const [userWeight, setUserWeight] = useState<number | ''>('');
  const [userImage, setUserImage] = useState<string | null>(null);
  const [isOnboarded, setIsOnboarded] = useState(false);

  // Birth Date & Birthday Party State
  const [birthYear, setBirthYear] = useState<number | ''>('');
  const [birthMonth, setBirthMonth] = useState<number | ''>('');
  const [birthDay, setBirthDay] = useState<number | ''>('');
  const [lastCelebratedYear, setLastCelebratedYear] = useState<number | undefined>(undefined);
  const [showBirthdayPartyModal, setShowBirthdayPartyModal] = useState(false);

  const heroAgeDetails = useMemo(() => {
    return calculateHeroAgeDetails(birthYear, birthMonth, birthDay);
  }, [birthYear, birthMonth, birthDay]);

  // Child Health & Growth Assessment State (For age < 15)
  const [showChildHealthModal, setShowChildHealthModal] = useState(false);
  const [childHeight, setChildHeight] = useState<number | ''>('');
  const [childHeartStatus, setChildHeartStatus] = useState<'normal' | 'pending' | 'checked'>('pending');
  const [childStomachStatus, setChildStomachStatus] = useState<'normal' | 'pending' | 'celiac_tested'>('pending');
  const [childPhysicalNotes, setChildPhysicalNotes] = useState('');

  // Daily Insulin Goal / Max Dose Modal State
  const [showInsulinGoalModal, setShowInsulinGoalModal] = useState(false);
  const [tempMaxDoseInput, setTempMaxDoseInput] = useState<number | ''>(40);
  const [language, setLanguage] = useState<LanguageCode>('ar');
  const [showLangModal, setShowLangModal] = useState(false);
  const [showSettingsModal, setShowSettingsModal] = useState(false);
  const [showAboutDeveloperModal, setShowAboutDeveloperModal] = useState(false);
  const [showTourGuide, setShowTourGuide] = useState(false);
  const [showGoogleHealthModal, setShowGoogleHealthModal] = useState(false);
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [pendingMealTimestamp, setPendingMealTimestamp] = useState<string | null>(null);
  const [authSession, setAuthSession] = useState<AuthAccountSession | null>(() => getSavedAuthSession());
  const [showAuthModal, setShowAuthModal] = useState(false);

  const handleGoogleHealthSync = (remoteGlucose: any[], remoteInsulin: any[]) => {
    if (remoteGlucose && remoteGlucose.length > 0) {
      const newHistoryEntries: HistoryEntry[] = remoteGlucose.map(rg => ({
        id: `gh-${rg.timestamp}`,
        date: new Date(rg.timestamp).toLocaleString(),
        meal: (rg.mealType as MealType) || 'breakfast',
        mealTiming: 'before',
        carbs: 0,
        insulin: 0,
        items: [{ id: `gh-item-${rg.timestamp}`, name: `Google Health Glucose: ${rg.value} mg/dL`, carbsPer100g: 0, weight: 1, unit: 'g' }]
      }));

      setHistory(prev => [...newHistoryEntries, ...prev].slice(0, 500));
    }

    showToast(
      language === 'ar' 
        ? '🟢 تمت مزامنة القراءات والبيانات مع Google Health Connect SDK!' 
        : '🟢 Synced readings & data with Google Health Connect SDK!'
    );
  };

  // Secret Code & Request Log History Console State
  const [isSecretConsoleOpen, setIsSecretConsoleOpen] = useState(false);
  const [isGodModeModalOpen, setIsGodModeModalOpen] = useState(false);
  const [godModeEnabled, setGodModeEnabled] = useState(false);
  const [bypassRateLimits, setBypassRateLimits] = useState(false);
  const [bypassDoseLimits, setBypassDoseLimits] = useState(false);

  // Strict Secret Test / God Mode Unlock Condition:
  // ONLY unlocks when active profile matches Name = meleshbinydemo2011814, Birth Date = 14/8/2011, Weight = 60
  const isSecretTestMode = useMemo(() => {
    const nameMatch = normalizeDigits(userName).toLowerCase() === 'meleshbinydemo2011814';
    const dayMatch = Number(normalizeDigits(birthDay)) === 14;
    const monthMatch = Number(normalizeDigits(birthMonth)) === 8;
    const yearMatch = Number(normalizeDigits(birthYear)) === 2011;
    const weightMatch = Number(normalizeDigits(userWeight)) === 60;
    return nameMatch && dayMatch && monthMatch && yearMatch && weightMatch;
  }, [userName, birthDay, birthMonth, birthYear, userWeight]);

  const prevSecretTestModeRef = useRef<boolean>(false);

  useEffect(() => {
    if (!isSecretTestMode) {
      prevSecretTestModeRef.current = false;
      setGodModeEnabled(false);
      setBypassRateLimits(false);
      setBypassDoseLimits(false);
      setIsGodModeModalOpen(false);
      setIsSecretConsoleOpen(false);
      setSettingsTab((prev) =>
        prev === 'api' || prev === 'scanner' || prev === 'logs' || prev === 'godMode'
          ? 'general'
          : prev
      );
      setActiveTab((prev) =>
        prev === 'secretConsole' || prev === 'godMode' ? 'hero' : prev
      );
    } else if (!prevSecretTestModeRef.current) {
      prevSecretTestModeRef.current = true;
      secretLogger.init();
      secretLogger.addLog({
        type: 'system',
        category: 'system',
        title: `🔓 Secret Developer & God Mode Unlocked for "${userName || 'meleshbinydemo2011814'}"`,
        details: {
          userName,
          birthDate: `${birthDay}/${birthMonth}/${birthYear}`,
          weight: userWeight,
          unlockedAt: new Date().toISOString(),
        }
      });
      if (isOnboarded) {
        setToastMessage(
          language === 'ar'
            ? '🔓 تم تفعيل وضع المطور الخارق والاختبار السري بنجاح!'
            : '🔓 Secret Developer & God Mode unlocked!'
        );
      }
    }
  }, [isSecretTestMode, isOnboarded, language, userName, birthDay, birthMonth, birthYear, userWeight]);

  useEffect(() => {
    if (isSecretTestMode && godModeEnabled) {
      secretLogger.init();
      secretLogger.addLog({
        type: 'system',
        category: 'system',
        title: `🔓 Secret Code Log & God Mode Activated for Hero "${userName || 'Hero'}"`,
        details: {
          userName: userName || 'Hero',
          unlockedAt: new Date().toISOString(),
          status: 'Logging enabled.'
        }
      });
    }
  }, [isSecretTestMode, godModeEnabled, userName]);
  
  // Dark Mode State
  const [darkMode, setDarkMode] = useState<boolean>(() => {
    return secureStorage.getItem('hero_dark_mode') === 'true';
  });

  useEffect(() => {
    if (darkMode) {
      document.documentElement.classList.add('dark');
      secureStorage.setItem('hero_dark_mode', 'true');
    } else {
      document.documentElement.classList.remove('dark');
      secureStorage.setItem('hero_dark_mode', 'false');
    }
  }, [darkMode]);
  
  // Settings Tab States
  const [settingsTab, setSettingsTab] = useState<'general' | 'hotSettings' | 'doctorSettings' | 'api' | 'scanner' | 'logs' | 'godMode'>('general');
  
  // Food Portion Selection Modal State ("كم ستأكل؟")
  const [portionModalFood, setPortionModalFood] = useState<FoodPortionTarget | null>(null);
  const [isPortionModalOpen, setIsPortionModalOpen] = useState(false);

  // Psychological Micro-Interaction States
  const [isDoseChecked, setIsDoseChecked] = useState(false);
  const [showBreathingPulse, setShowBreathingPulse] = useState(false);
  
  // App State
  const isMounted = useRef(true);
  useEffect(() => {
    isMounted.current = true;
    return () => {
      isMounted.current = false;
    };
  }, []);

  const [breakfastIc, setBreakfastIc] = useState<number>(() => {
    const saved = secureStorage.getItem('hero_ic_breakfast');
    if (saved) return Number(saved);
    const legacy = secureStorage.getItem('hero_ic') || secureStorage.getItem('hero_ic_ratio');
    return legacy ? Number(legacy) : 15;
  });

  const [lunchIc, setLunchIc] = useState<number>(() => {
    const saved = secureStorage.getItem('hero_ic_lunch');
    if (saved) return Number(saved);
    const legacy = secureStorage.getItem('hero_ic') || secureStorage.getItem('hero_ic_ratio');
    return legacy ? Number(legacy) : 18;
  });

  const [dinnerIc, setDinnerIc] = useState<number>(() => {
    const saved = secureStorage.getItem('hero_ic_dinner');
    if (saved) return Number(saved);
    const legacy = secureStorage.getItem('hero_ic') || secureStorage.getItem('hero_ic_ratio');
    return legacy ? Number(legacy) : 12;
  });

  const [snackIc, setSnackIc] = useState<number>(() => {
    const saved = secureStorage.getItem('hero_ic_snack');
    if (saved) return Number(saved);
    const legacy = secureStorage.getItem('hero_ic') || secureStorage.getItem('hero_ic_ratio');
    return legacy ? Number(legacy) : 20;
  });

  const [mealTiming, setMealTiming] = useState<'before' | 'after'>('before');

  const updateMealIc = (targetMeal: MealType, val: number) => {
    const clamped = Math.max(1, Math.round(val));
    if (targetMeal === 'breakfast') {
      setBreakfastIc(clamped);
      secureStorage.setItem('hero_ic_breakfast', clamped.toString());
    } else if (targetMeal === 'lunch') {
      setLunchIc(clamped);
      secureStorage.setItem('hero_ic_lunch', clamped.toString());
    } else if (targetMeal === 'dinner') {
      setDinnerIc(clamped);
      secureStorage.setItem('hero_ic_dinner', clamped.toString());
    } else if (targetMeal === 'snack') {
      setSnackIc(clamped);
      secureStorage.setItem('hero_ic_snack', clamped.toString());
    }
  };

  const [icRatio, setIcRatio] = useState(() => {
    const saved = secureStorage.getItem('hero_ic') || secureStorage.getItem('hero_ic_ratio');
    return saved ? Number(saved) : 10;
  });
  const [maxDailyDose, setMaxDailyDose] = useState<number | ''>('');
  const [emergencyPhones, setEmergencyPhones] = useState<string[]>([]);
  const [allergies, setAllergies] = useState('');
  const [isEmergency, setIsEmergency] = useState(false);
  const [coords, setCoords] = useState<[number, number] | null>(null);
  const [location, setLocation] = useState<string | null>(null);
  const [mapError, setMapError] = useState(false);
  const [isDoseWarning, setIsDoseWarning] = useState(false);
  const [totalInsulinToday, setTotalInsulinToday] = useState(0);
  const [activeTab, setActiveTab] = useState('hero');

  // State cleanup on tab transition (navigating between Dashboard and Search pages)
  useEffect(() => {
    setSearchQuery('');
    setIsAiLoading(false);
    if (isOnboarded && activeTab === 'sugarStory') {
      setHeroAchievementFlags((prev) => (prev.visitedStory ? prev : { ...prev, visitedStory: true }));
      setAchievementRefreshNonce(prev => prev + 1);
    }
  }, [activeTab, isOnboarded]);
  const [meal, setMeal] = useState<MealType>('breakfast');
  const [currentMealItems, setCurrentMealItems] = useState<MealItem[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [isSearchMicListening, setIsSearchMicListening] = useState(false);
  const searchMicRef = useRef<any>(null);
  const [history, setHistory] = useState<HistoryEntry[]>([]);
  const [isAiLoading, setIsAiLoading] = useState(false);

  // Custom Food Form
  const [showCustomForm, setShowCustomForm] = useState(false);
  const [customName, setCustomName] = useState('');
  const [customCarbs, setCustomCarbs] = useState<number>(0);
  const [userFoods, setUserFoods] = useState<FoodItem[]>([]);

  // Daily Readings State
  const [dailyReadings, setDailyReadings] = useState<DailyReading[]>([]);
  const [highlightedReadingId, setHighlightedReadingId] = useState<string | null>(null);
  const [logDateFilter, setLogDateFilter] = useState(getLocalYMD());
  const [graphFilter, setGraphFilter] = useState<'day'|'week'|'month'|'3months'|'all'>('all');

  // Notification State
  const [mgDl, setMgDl] = useState<number | ''>('');
  const [showMonthlyCheck, setShowMonthlyCheck] = useState<boolean>(false);
  const [isOnline, setIsOnline] = useState<boolean>(navigator.onLine);

  // Hot Settings
  const [lowSugarThreshold, setLowSugarThreshold] = useState<number>(() => {
    const saved = secureStorage.getItem('hero_low_threshold');
    return saved ? Number(saved) : 70;
  });
  const [highSugarThreshold, setHighSugarThreshold] = useState<number>(() => {
    const saved = secureStorage.getItem('hero_high_threshold');
    return saved ? Number(saved) : 230;
  });
  const [isfFactor, setIsfFactor] = useState<number>(() => {
    const saved = secureStorage.getItem('hero_isf_factor');
    return saved ? Number(saved) : 50;
  });
  const [notificationGapMinutes, setNotificationGapMinutes] = useState<number>(() => {
    const saved = secureStorage.getItem('hero_notification_gap');
    return saved ? Number(saved) : 120; // 2 hours
  });
  const [hba1cReminderMonths, setHba1cReminderMonths] = useState<number>(() => {
    const saved = secureStorage.getItem('hero_hba1c_reminder_months');
    return saved ? Number(saved) : 3; // 3 months
  });

  // Grouped Readings for Date Filter
  const logDates = useMemo(() => {
    return Array.from(new Set(dailyReadings.map(r => r.date)))
      .sort((a: any, b: any) => new Date(b).getTime() - new Date(a).getTime());
  }, [dailyReadings]);

  // Daily Quotes memoized to avoid Math.random in render
  const currentQuote = useMemo(() => {
    const list = HERO_CONTENT.encouragements[language === 'ar' ? 'ar' : 'en'];
    // Use a stable value like date to select
    const index = (new Date().getDate()) % list.length;
    return list[index];
  }, [language]);

  // Doctor Emergency Settings (from the provided medical instructions sheet)
  const [emergencyHighThreshold, setEmergencyHighThreshold] = useState<number>(() => {
    const saved = secureStorage.getItem('hero_em_high_threshold');
    return saved ? Number(saved) : 250;
  });
  const [emergencyHighDose, setEmergencyHighDose] = useState<number>(() => {
    const saved = secureStorage.getItem('hero_em_high_dose');
    return saved ? Number(saved) : 2;
  });
  const [emergencyAcetoneDose, setEmergencyAcetoneDose] = useState<number>(() => {
    const saved = secureStorage.getItem('hero_em_acetone_dose');
    return saved ? Number(saved) : 3;
  });
  const [emergencyHoneySpoons, setEmergencyHoneySpoons] = useState<number>(() => {
    const saved = secureStorage.getItem('hero_em_honey_spoons');
    return saved ? Number(saved) : 1;
  });
  const [emergencyJuiceMl, setEmergencyJuiceMl] = useState<number>(() => {
    const saved = secureStorage.getItem('hero_em_juice_ml');
    return saved ? Number(saved) : 150;
  });
  const [emergencyGlucagonAmpoule, setEmergencyGlucagonAmpoule] = useState<number>(() => {
    const saved = secureStorage.getItem('hero_em_glucagon_ampoule');
    return saved ? Number(saved) : 0.5;
  });
  const [emergencyDoctorGlucoseCc, setEmergencyDoctorGlucoseCc] = useState<number>(() => {
    const saved = secureStorage.getItem('hero_em_glucose_cc');
    return saved ? Number(saved) : 20;
  });

  const [isDoctorUnlocked, setIsDoctorUnlocked] = useState(false);

  // Cloud Database Sync State
  const [cloudSyncStatus, setCloudSyncStatus] = useState<'idle' | 'syncing' | 'synced' | 'offline' | 'error'>(
    navigator.onLine ? 'idle' : 'offline'
  );
  const [lastCloudSyncTime, setLastCloudSyncTime] = useState<number | null>(() => getLastRemoteSyncTimestamp());
  const isCloudSyncingRef = useRef<boolean>(false);

  useEffect(() => {
    if (dailyReadings.length >= 30) {
      const lastCheck = secureStorage.getItem('hero_last_hba1c_check');
      const now = Date.now();
      const intervalMs = hba1cReminderMonths * 30 * 24 * 60 * 60 * 1000;
      if (!lastCheck || (now - parseInt(lastCheck)) > intervalMs) {
        setShowMonthlyCheck(true);
      }
    }
  }, [dailyReadings.length, hba1cReminderMonths]);

  const [trend, setTrend] = useState<'flat' | 'down' | 'doubleDown' | 'up' | 'doubleUp'>('flat');
  const [degludecTime, setDegludecTime] = useState(() => {
    return secureStorage.getItem('hero_degludec_time') || '22:00';
  });

  const [diabetesStartDate, setDiabetesStartDate] = useState<string>(() => {
    return secureStorage.getItem('hero_diabetes_start_date') || '';
  });
  const [heroAchievementFlags, setHeroAchievementFlags] = useState<HeroAchievementFlags>({});

  const markHeroAchievementFlag = useCallback((flag: keyof HeroAchievementFlags, value: any = true) => {
    setHeroAchievementFlags((prev) => (prev[flag] === value ? prev : { ...prev, [flag]: value }));
    setAchievementRefreshNonce((prev) => prev + 1);
  }, []);

  const clearLegacyFlatHeroKeys = useCallback(() => {
    const keysToClear = [
      'hero_readings',
      'hero_history',
      'hero_user_foods',
      'hero_auto_backups',
      'hero_god_mode_unlocked_all',
      'hero_achievements_unlocked_map',
      'hero_unlocked_achievements',
      'hero_visited_story',
      'hero_used_ask_hero',
      'hero_exported_report',
      'hero_has_drive_backup',
      'hero_birthday_celebrated',
      'hero_is_subscriber',
      'hero_checkup_star',
      'hero_hit_steps',
      'hero_activity_streak',
      'hero_child_health_check',
      'hero_emergency_phone',
      'hero_allergies',
      'hero_max_dose',
      'hero_degludec_time',
      'hero_diabetes_start_date',
      'hero_last_dual_report',
    ];
    keysToClear.forEach((k) => secureStorage.removeItem(k));
  }, []);

  // Hero Achievements calculation & evaluation hook (29 badges)
  const [achievementRefreshNonce, setAchievementRefreshNonce] = useState(0);
  const [healthSnapshot, setHealthSnapshot] = useState(() => {
    const overview = healthManager.getComprehensiveOverview();
    const activeGoalDays = overview.activityHistory7Days.filter(
      (d) => d.activeMinutes >= overview.activeMinutesGoal
    ).length;
    return {
      todaySteps: overview.todaySteps,
      stepGoal: overview.stepGoal,
      activeMinutesStreak: activeGoalDays,
    };
  });

  useEffect(() => {
    const syncHealth = () => {
      const overview = healthManager.getComprehensiveOverview(userWeight || 34.5);
      const activeGoalDays = overview.activityHistory7Days.filter(
        (d) => d.activeMinutes >= overview.activeMinutesGoal
      ).length;
      setHealthSnapshot({
        todaySteps: overview.todaySteps,
        stepGoal: overview.stepGoal,
        activeMinutesStreak: activeGoalDays,
      });
      setAchievementRefreshNonce((prev) => prev + 1);
    };
    return subscribeToHealthUpdates(syncHealth);
  }, [userWeight]);

  const activeHero = useMemo(() => {
    return heroesList.find(h => h.id === activeHeroId);
  }, [heroesList, activeHeroId]);

  const activeHeroCreatedAt = activeHero?.createdAt;

  const achievementStats = useMemo(() => {
    return evaluateAchievements({
      userName,
      userAge,
      userImage,
      history,
      dailyReadings,
      emergencyPhones,
      allergies,
      childHeight,
      childHeartStatus,
      childStomachStatus,
      userFoods,
      createdAt: activeHeroCreatedAt,
      todaySteps: healthSnapshot.todaySteps,
      targetSteps: healthSnapshot.stepGoal,
      activeMinutesStreak: healthSnapshot.activeMinutesStreak,
      visitedStoryTime: (isOnboarded && activeTab === 'sugarStory') || Boolean(heroAchievementFlags.visitedStory),
      hasExportedReport: Boolean(heroAchievementFlags.hasExportedReport),
      hasDriveBackup: Boolean(heroAchievementFlags.hasDriveBackup),
      birthdayPartyOpened: showBirthdayPartyModal || Boolean(heroAchievementFlags.birthdayCelebrated),
      isSubscriber: Boolean(heroAchievementFlags.isSubscriber),
      checkupStar: Boolean(heroAchievementFlags.checkupStar),
      hitSteps: Boolean(heroAchievementFlags.hitSteps),
      godModeUnlockedAll: Boolean(heroAchievementFlags.godModeUnlockedAll),
      manualOverrides: heroAchievementFlags.manualUnlockedMap || {},
      strictIsolation: true,
    });
  }, [
    userName,
    userAge,
    userImage,
    history,
    dailyReadings,
    emergencyPhones,
    allergies,
    childHeight,
    childHeartStatus,
    childStomachStatus,
    userFoods,
    activeHeroCreatedAt,
    activeTab,
    isOnboarded,
    healthSnapshot,
    showBirthdayPartyModal,
    heroAchievementFlags,
    achievementRefreshNonce
  ]);

  // Live Achievement Unlock Celebration Queue & Detection
  const [celebrationQueue, setCelebrationQueue] = useState<Achievement[]>([]);
  const bootBaselinedHeroRef = useRef<Set<string>>(new Set());
  const prevUnlockedByHeroRef = useRef<Record<string, Record<string, boolean>>>({});
  const wasInitiallyOnboardedRef = useRef<boolean>(
    Boolean(secureStorage.getItem('hero_name') && secureStorage.getItem('hero_age'))
  );
  const [isCelebrationBaselineReady, setIsCelebrationBaselineReady] = useState<boolean>(
    () => !Boolean(secureStorage.getItem('hero_name') && secureStorage.getItem('hero_age'))
  );

  useEffect(() => {
    if (isCelebrationBaselineReady) return;
    const timer = window.setTimeout(() => setIsCelebrationBaselineReady(true), 80);
    return () => window.clearTimeout(timer);
  }, [isCelebrationBaselineReady]);

  useEffect(() => {
    if (!isCelebrationBaselineReady) return;
    if (!isOnboarded || !activeHeroId) return;

    const storageKey = `hero_achievements_celebrated_ids_v2_${activeHeroId}`;
    const rawStored = secureStorage.getItem(storageKey);
    const prevSnapshot = prevUnlockedByHeroRef.current[activeHeroId];
    const currentlyUnlockedIds = ACHIEVEMENTS_LIST
      .filter((a) => achievementStats.unlocked[a.id])
      .map((a) => a.id);

    // Seed pre-existing hero's historical badges ONLY once on boot if no v2 tracking key existed
    if (rawStored === null) {
      if (wasInitiallyOnboardedRef.current && !bootBaselinedHeroRef.current.has(activeHeroId) && !prevSnapshot) {
        bootBaselinedHeroRef.current.add(activeHeroId);
        secureStorage.setItem(storageKey, currentlyUnlockedIds);
        prevUnlockedByHeroRef.current[activeHeroId] = { ...achievementStats.unlocked };
        return;
      } else {
        bootBaselinedHeroRef.current.add(activeHeroId);
        secureStorage.setItem(storageKey, []);
      }
    } else {
      bootBaselinedHeroRef.current.add(activeHeroId);
    }

    const parsedStored = secureStorage.getJson(storageKey, []);
    const storedCelebrated = new Set<string>(
      Array.isArray(parsedStored)
        ? (parsedStored as string[]).filter((id) => Boolean(achievementStats.unlocked[id]))
        : []
    );

    // Prune any badges that are no longer unlocked so re-earning them always triggers a pop-up
    if (Array.isArray(parsedStored) && storedCelebrated.size !== parsedStored.length) {
      secureStorage.setItem(storageKey, Array.from(storedCelebrated));
    }

    const newlyUnlocked = ACHIEVEMENTS_LIST.filter(
      (a) =>
        achievementStats.unlocked[a.id] &&
        (!storedCelebrated.has(a.id) || (prevSnapshot !== undefined && prevSnapshot[a.id] === false))
    );

    prevUnlockedByHeroRef.current[activeHeroId] = { ...achievementStats.unlocked };

    if (newlyUnlocked.length > 0) {
      newlyUnlocked.forEach((a) => storedCelebrated.add(a.id));
      secureStorage.setItem(storageKey, Array.from(storedCelebrated));

      // If many unlock simultaneously (e.g., God Mode Unlock All), showcase the top 3 highest tier badges cleanly
      if (newlyUnlocked.length > 5) {
        const tierRank: Record<Achievement['tier'], number> = {
          legendary: 5,
          diamond: 4,
          gold: 3,
          silver: 2,
          bronze: 1,
        };
        const topBadges = [...newlyUnlocked]
          .sort((a, b) => tierRank[b.tier] - tierRank[a.tier])
          .slice(0, 3);
        if (topBadges.length > 0) {
          setCelebrationQueue((prev) => {
            const existing = new Set(prev.map((p) => p.id));
            const toAdd = topBadges.filter((b) => !existing.has(b.id));
            return toAdd.length > 0 ? [...prev, ...toAdd] : prev;
          });
        }
      } else {
        setCelebrationQueue((prev) => {
          const existing = new Set(prev.map((p) => p.id));
          const toAdd = newlyUnlocked.filter((a) => !existing.has(a.id));
          return toAdd.length > 0 ? [...prev, ...toAdd] : prev;
        });
      }
    }
  }, [achievementStats, activeHeroId, isCelebrationBaselineReady, isOnboarded]);

  useEffect(() => {
    if (showBirthdayPartyModal) {
      markHeroAchievementFlag('birthdayCelebrated', true);
    }
  }, [showBirthdayPartyModal, markHeroAchievementFlag]);

  const handleDismissAchievementCelebration = useCallback(() => {
    setCelebrationQueue((prev) => prev.slice(1));
  }, []);

  const handleOpenTrophyBoardFromCelebration = useCallback(() => {
    setActiveTab('hero');
  }, []);

  const handlePreviewAchievementCelebration = useCallback((badge: Achievement) => {
    setCelebrationQueue((prev) => [...prev, badge]);
  }, []);

  // ==========================================
  // DEVELOPER HELP: SENSITIVITY STATE COORDINATOR
  // ==========================================
  // To simplify patient planning, the user requested that "معامل الكربوهيدرات" (icRatio / Carb Ratio) 
  // and "معامل حساسية الأنسولين" (isfFactor / Insulin Sensitivity Factor) remain in sync. 
  // Modifying either parameter automatically triggers a state change in the other.
  //
  // 1. Carb Ratio (icRatio) updates trigger an update to Insulin Sensitivity Factor (isfFactor)
  useEffect(() => {
    if (isfFactor !== icRatio) {
      setIsfFactor(icRatio);
      secureStorage.setItem('hero_isf_factor', icRatio.toString());
    }
  }, [icRatio]);

  // 2. Insulin Sensitivity Factor (isfFactor) updates trigger an update to Carb Ratio (icRatio)
  useEffect(() => {
    if (icRatio !== isfFactor) {
      setIcRatio(isfFactor);
      secureStorage.setItem('hero_ic', isfFactor.toString());
      secureStorage.setItem('hero_ic_ratio', isfFactor.toString());
    }
  }, [isfFactor]);

  const [advice, setAdvice] = useState('');
  const [isNotificationEnabled, setIsNotificationEnabled] = useState(false);
  const [showMealSelection, setShowMealSelection] = useState(false);
  const [showCustomTimeInput, setShowCustomTimeInput] = useState(false);
  const [customTimeVal, setCustomTimeVal] = useState('');
  const [customLabelVal, setCustomLabelVal] = useState('');
  const [excelExport, setExcelExport] = useState<{show: boolean, path: string}>({show: false, path: ''});
  const [isExporting, setIsExporting] = useState<boolean>(false);
  const [exportSuccessMessage, setExportSuccessMessage] = useState<string>('');

  const exportLogsToExcelManual = async () => {
    try {
      setIsExporting(true);
      setExportSuccessMessage('');
      const XLSX = await import('xlsx');
      
      const filteredReadings = logDateFilter 
        ? dailyReadings.filter(r => r.date === logDateFilter)
        : dailyReadings;

      const exportData = filteredReadings.map(r => {
        if (language === 'ar') {
          return {
            'التاريخ': r.date,
            'قبل الفطور': r.beforeBreakfast || '-',
            'بعد الفطور بساعتين': r.afterBreakfast2h || '-',
            'قبل الغداء': r.beforeLunch || '-',
            'بعد الغداء بساعتين': r.afterLunch2h || '-',
            'قبل العشاء': r.beforeDinner || '-',
            'بعد العشاء بساعتين': r.afterDinner2h || '-',
            'قبل النوم': r.beforeBed || '-',
            'أثناء النوم': r.duringSleep || '-',
            'الملاحظات': r.notes || '-'
          };
        } else {
          return {
            'Date': r.date,
            'Before Breakfast': r.beforeBreakfast || '-',
            'After Breakfast 2h': r.afterBreakfast2h || '-',
            'Before Lunch': r.beforeLunch || '-',
            'After Lunch 2h': r.afterLunch2h || '-',
            'Before Dinner': r.beforeDinner || '-',
            'After Dinner 2h': r.afterDinner2h || '-',
            'Before Bed': r.beforeBed || '-',
            'During Sleep': r.duringSleep || '-',
            'Notes': r.notes || '-'
          };
        }
      });
      
      const ws = XLSX.utils.json_to_sheet(exportData);
      const wb = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb, ws, "Sugar Logs");
      
      const fileName = `blood_sugar_logs_${getLocalYMD()}.xlsx`;

      if (Capacitor.isNativePlatform()) {
        const base64Data = XLSX.write(wb, { type: 'base64', bookType: 'xlsx' });
        const result = await Filesystem.writeFile({
          path: fileName,
          data: base64Data,
          directory: Directory.Documents,
        });
        setExcelExport({ show: true, path: result.uri });
        setExportSuccessMessage(language === 'ar' ? 'تم تصدير ملف Excel بنجاح!' : 'Excel export successful!');
      } else {
        XLSX.writeFile(wb, fileName);
        setExcelExport({ show: true, path: 'Downloads' });
        setExportSuccessMessage(language === 'ar' ? 'تم تصدير ملف Excel وتحميله بنجاح!' : 'Excel file exported and downloaded successfully!');
      }
      markHeroAchievementFlag('hasExportedReport', true);
    } catch (e) {
      console.error('Error exporting to Excel manual', e);
      alert(language === 'ar' ? 'خطأ في تصدير Excel' : 'Error exporting Excel');
    } finally {
      setIsExporting(false);
      setTimeout(() => setExportSuccessMessage(''), 5000);
    }
  };

  const exportLogsToPhotoManual = async () => {
    try {
      setIsExporting(true);
      setExportSuccessMessage('');
      const element = document.getElementById('sugar-report-capture-element');
      if (!element) {
        throw new Error('Capture element not found');
      }

      const html2canvas = (await import('html2canvas')).default;
      const canvas = await html2canvas(element, {
        scale: 1.25,
        useCORS: true,
        allowTaint: true,
        backgroundColor: darkMode ? '#0f172a' : '#f8fafc'
      });

      const imageURI = canvas.toDataURL('image/jpeg', 0.85);
      const fileName = `blood_sugar_report_${getLocalYMD()}.png`;

      if (Capacitor.isNativePlatform()) {
        const base64Data = imageURI.replace(/^data:image\/(png|jpg|jpeg);base64,/, '');
        const result = await Filesystem.writeFile({
          path: fileName,
          data: base64Data,
          directory: Directory.Documents,
        });
        setExportSuccessMessage(language === 'ar' ? `تم حفظ الصورة في المستندات: ${fileName}` : `Photo saved to Documents: ${fileName}`);
        
        try {
          await Share.share({
            title: language === 'ar' ? 'تقرير سجلات السكري' : 'Blood Sugar Log Report',
            text: language === 'ar' ? 'تقرير قياسات السكر اليومي' : 'Daily Sugar readings report',
            url: result.uri,
            dialogTitle: language === 'ar' ? 'مشاركة التقرير' : 'Share Report'
          });
        } catch (shareErr) {
          console.log('Share canceled or not supported', shareErr);
        }
      } else {
        const link = document.createElement('a');
        link.download = fileName;
        link.href = imageURI;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        setExportSuccessMessage(language === 'ar' ? 'تم تحميل صورة التقرير بنجاح!' : 'Report image downloaded successfully!');
      }
      markHeroAchievementFlag('hasExportedReport', true);
    } catch (e) {
      console.error('Error exporting image', e);
      alert(language === 'ar' ? 'خطأ في تصدير الصورة' : 'Error exporting photo');
    } finally {
      setIsExporting(false);
      setTimeout(() => setExportSuccessMessage(''), 5000);
    }
  };

  const exportLogsToPDFManual = async () => {
    try {
      setIsExporting(true);
      setExportSuccessMessage('');
      const element = document.getElementById('sugar-report-capture-element');
      if (!element) {
        throw new Error('Capture element not found');
      }

      const html2canvas = (await import('html2canvas')).default;
      const { jsPDF } = await import('jspdf');

      const canvas = await html2canvas(element, {
        scale: 1.25,
        useCORS: true,
        allowTaint: true,
        backgroundColor: darkMode ? '#0f172a' : '#f8fafc'
      });

      const imgWidth = 297; // A4 landscape width in mm
      const pageHeight = 210; // A4 landscape height in mm
      const imgHeight = (canvas.height * imgWidth) / canvas.width;
      
      const doc = new jsPDF({
        orientation: 'landscape',
        unit: 'mm',
        format: 'a4'
      });

      const imgData = canvas.toDataURL('image/jpeg', 0.85);
      doc.addImage(imgData, 'JPEG', 0, 0, imgWidth, imgHeight);
      
      const fileName = `blood_sugar_report_${getLocalYMD()}.pdf`;

      if (Capacitor.isNativePlatform()) {
        const base64Data = doc.output('datauristring').replace(/^data:application\/pdf;filename=.*?;base64,/, '').replace(/^data:application\/pdf;base64,/, '');
        const result = await Filesystem.writeFile({
          path: fileName,
          data: base64Data,
          directory: Directory.Documents,
        });
        setExportSuccessMessage(language === 'ar' ? `تم حفظ ملف PDF: ${fileName}` : `PDF saved: ${fileName}`);
        
        try {
          await Share.share({
            title: language === 'ar' ? 'تقرير السكري PDF' : 'Sugar Report PDF',
            text: language === 'ar' ? 'تقرير سجل السكري اليومي' : 'Daily Blood Sugar Log PDF Report',
            url: result.uri,
            dialogTitle: language === 'ar' ? 'مشاركة التقرير' : 'Share Report'
          });
        } catch (shareErr) {
          console.log('Share canceled or not supported', shareErr);
        }
      } else {
        doc.save(fileName);
        setExportSuccessMessage(language === 'ar' ? 'تم تحميل ملف PDF بنجاح!' : 'PDF report downloaded successfully!');
      }
      markHeroAchievementFlag('hasExportedReport', true);
    } catch (e) {
      console.error('Error exporting PDF', e);
      alert(language === 'ar' ? 'خطأ في تصدير PDF' : 'Error exporting PDF');
    } finally {
      setIsExporting(false);
      setTimeout(() => setExportSuccessMessage(''), 5000);
    }
  };

  const exportLogsToExcel = async () => {
    try {
      const XLSX = await import('xlsx');
      
      const exportData = dailyReadings.map(r => ({
        Date: r.date,
        'Before Breakfast': r.beforeBreakfast,
        'After Breakfast 2h': r.afterBreakfast2h,
        'Before Lunch': r.beforeLunch,
        'After Lunch 2h': r.afterLunch2h,
        'Before Dinner': r.beforeDinner,
        'After Dinner 2h': r.afterDinner2h,
        'Before Bed': r.beforeBed,
        'During Sleep': r.duringSleep,
        'Notes': r.notes
      }));
      
      const ws = XLSX.utils.json_to_sheet(exportData);
      const wb = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb, ws, "Sugar Logs");
      
      const fileName = `blood_sugar_logs_${getLocalYMD()}.xlsx`;

      if (Capacitor.isNativePlatform()) {
        const base64Data = XLSX.write(wb, { type: 'base64', bookType: 'xlsx' });
        const result = await Filesystem.writeFile({
          path: fileName,
          data: base64Data,
          directory: Directory.Documents,
        });
        setExcelExport({ show: true, path: result.uri });
        secureStorage.setItem('hero_last_excel_export', Date.now().toString());
      } else {
        XLSX.writeFile(wb, fileName);
        setExcelExport({ show: true, path: 'Downloads Folder' });
        secureStorage.setItem('hero_last_excel_export', Date.now().toString());
      }
    } catch (e) {
      console.error('Error exporting to Excel', e);
    }
  };

  useEffect(() => {
    if (dailyReadings.length >= 90) {
      const lastExport = secureStorage.getItem('hero_last_excel_export');
      const now = Date.now();
      const threeMonthsMs = 90 * 24 * 60 * 60 * 1000;
      if (!lastExport || (now - parseInt(lastExport)) > threeMonthsMs) {
        exportLogsToExcel();
      }
    }
  }, [dailyReadings.length]);

  // App Accessibility Scale State
  const [appScale, setAppScale] = useState<'compact' | 'normal' | 'cozy' | 'large'>(() => {
    return (secureStorage.getItem('hero_app_scale') as any) || 'normal';
  });

  useEffect(() => {
    const root = document.documentElement;
    switch (appScale) {
      case 'compact':
        root.style.fontSize = '14px';
        break;
      case 'normal':
        root.style.fontSize = '16px';
        break;
      case 'cozy':
        root.style.fontSize = '18px';
        break;
      case 'large':
        root.style.fontSize = '20px';
        break;
      default:
        root.style.fontSize = '16px';
    }
    secureStorage.setItem('hero_app_scale', appScale);
  }, [appScale]);

  // Toast Notification state
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
  }, []);

  useEffect(() => {
    if (!toastMessage) return;
    const timer = setTimeout(() => {
      setToastMessage(null);
    }, 3800);
    return () => clearTimeout(timer);
  }, [toastMessage]);

  // Auto Backup State & Handlers
  const [autoBackups, setAutoBackups] = useState<AutoBackup[]>([]);
  const prevReadingsLengthRef = useRef<number>(-1);

  const triggerAutoBackup = (reason: 'new_record' | 'manual' = 'new_record') => {
    try {
      const data = getExportData();
      const jsonString = JSON.stringify(data);
      const backupKey = `hero_auto_backups_${activeHeroId || 'default'}`;
      const saved = secureStorage.getItem(backupKey);
      let currentBackups: AutoBackup[] = [];
      if (saved) {
        try {
          currentBackups = JSON.parse(saved);
        } catch (e) {
          console.error('Error parsing auto backups:', e);
        }
      } else {
        currentBackups = Array.isArray(autoBackups) ? [...autoBackups] : [];
      }

      const now = Date.now();
      const dateStr = new Date(now).toLocaleString(language === 'ar' ? 'ar-EG' : 'en-US', {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit'
      });

      const newBackup: AutoBackup = {
        id: now.toString(),
        timestamp: now,
        dateStr: reshapeArabic(dateStr),
        dailyReadingsCount: data.dailyReadings ? data.dailyReadings.length : 0,
        reason: reason === 'new_record'
          ? (language === 'ar' ? 'سجل تلقائي (سجل جديد مضاف)' : 'Auto Backup (New record added)')
          : (language === 'ar' ? 'نسخة احتياطية يدوية خلفية' : 'Manual Background Backup'),
        data: jsonString
      };

      const updatedBackups = [newBackup, ...currentBackups].slice(0, 10);
      secureStorage.setItem(backupKey, JSON.stringify(updatedBackups));
      setAutoBackups(updatedBackups);

      showToast(
        language === 'ar'
          ? '✓ تم إنشاء نسخة احتياطية في الخلفية بنجاح!'
          : '✓ Background local backup saved successfully!'
      );
    } catch (err) {
      console.error('Failed to trigger auto backup:', err);
    }
  };

  const restoreAutoBackup = (backup: AutoBackup) => {
    const confirmed = window.confirm(
      language === 'ar'
        ? 'هل أنت متأكد من رغبتك في استعادة هذه النسخة الاحتياطية؟ سيؤدي هذا إلى استبدال بياناتك الحالية وإعادة تشغيل التطبيق.'
        : 'Are you sure you want to restore this backup? This will replace your current data and reload the app.'
    );
    if (!confirmed) return;

    try {
      const data = safeJsonParse(backup.data, null);
      if (!data) {
        showToast(language === 'ar' ? '❌ فشل في قراءة بيانات النسخة الاحتياطية' : '❌ Failed to read backup data');
        return;
      }
      applyImportData(data);
    } catch (err) {
      console.error('Failed to restore auto backup:', err);
      alert(language === 'ar' ? 'فشل استيراد البيانات الاحتياطية.' : 'Failed to import backup data.');
    }
  };

  const deleteAutoBackup = (id: string) => {
    const backupKey = `hero_auto_backups_${activeHeroId || 'default'}`;
    const updatedBackups = autoBackups.filter(b => b.id !== id);
    secureStorage.setItem(backupKey, JSON.stringify(updatedBackups));
    setAutoBackups(updatedBackups);
    showToast(
      language === 'ar'
        ? '✓ تم حذف النسخة الاحتياطية!'
        : '✓ Backup deleted successfully!'
    );
  };

  const clearAllAutoBackups = () => {
    const confirmed = window.confirm(
      language === 'ar'
         ? 'هل أنت متأكد من حذف جميع النسخ الاحتياطية التلقائية؟'
         : 'Are you sure you want to delete all automatic backups?'
    );
    if (!confirmed) return;

    const backupKey = `hero_auto_backups_${activeHeroId || 'default'}`;
    secureStorage.removeItem(backupKey);
    setAutoBackups([]);
    showToast(
      language === 'ar'
        ? '✓ تم حذف كافة النسخ الاحتياطية!'
        : '✓ All backups deleted successfully!'
    );
  };

  const buildMergedHeroesListForSync = useCallback((): HeroProfile[] => {
    const baseHeroes = heroesList.length > 0 ? heroesList : getStoredHeroes();
    const activeUnlockedIds = ACHIEVEMENTS_LIST
      .filter((a) => achievementStats.unlocked[a.id])
      .map((a) => a.id);

    const resolvedId = activeHeroId || baseHeroes[0]?.id || 'default_hero';
    const liveActiveHeroFields: HeroProfile = {
      id: resolvedId,
      name: userName || authSession?.name || 'Hero',
      age: userAge,
      gender: userGender,
      weight: userWeight,
      image: userImage,
      birthYear,
      birthMonth,
      birthDay,
      lastCelebratedYear,
      breakfastIc,
      lunchIc,
      dinnerIc,
      snackIc,
      icRatio,
      isfFactor,
      maxDailyDose,
      degludecTime,
      diabetesStartDate,
      emergencyPhones,
      allergies,
      childHeight,
      childHeartStatus,
      childStomachStatus,
      childPhysicalNotes,
      history,
      dailyReadings,
      userFoods,
      autoBackups,
      achievementFlags: heroAchievementFlags,
      unlockedAchievements: activeUnlockedIds,
      createdAt: activeHeroCreatedAt || Date.now(),
    };

    if (baseHeroes.length === 0) {
      return isOnboarded ? [liveActiveHeroFields] : [];
    }

    let foundActive = false;
    const merged = baseHeroes.map((h) => {
      if (h.id === resolvedId) {
        foundActive = true;
        return { ...h, ...liveActiveHeroFields, createdAt: h.createdAt || liveActiveHeroFields.createdAt };
      }
      const evalOther = evaluateAchievements({
        userName: h.name,
        userAge: h.age,
        userImage: h.image,
        history: h.history || [],
        dailyReadings: h.dailyReadings || [],
        emergencyPhones: h.emergencyPhones || [],
        allergies: h.allergies || '',
        childHeight: h.childHeight,
        childHeartStatus: h.childHeartStatus,
        childStomachStatus: h.childStomachStatus,
        userFoods: h.userFoods || [],
        createdAt: h.createdAt,
        visitedStoryTime: Boolean(h.achievementFlags?.visitedStory),
        hasExportedReport: Boolean(h.achievementFlags?.hasExportedReport),
        hasDriveBackup: Boolean(h.achievementFlags?.hasDriveBackup),
        birthdayPartyOpened: Boolean(h.achievementFlags?.birthdayCelebrated),
        isSubscriber: Boolean(h.achievementFlags?.isSubscriber),
        checkupStar: Boolean(h.achievementFlags?.checkupStar),
        hitSteps: Boolean(h.achievementFlags?.hitSteps),
        activeMinutesStreak: h.achievementFlags?.activityStreak || 0,
        godModeUnlockedAll: Boolean(h.achievementFlags?.godModeUnlockedAll),
        manualOverrides: h.achievementFlags?.manualUnlockedMap || {},
        strictIsolation: true,
      });
      const otherUnlocked = ACHIEVEMENTS_LIST.filter((a) => evalOther.unlocked[a.id]).map((a) => a.id);
      return {
        ...h,
        unlockedAchievements: otherUnlocked,
      };
    });

    if (!foundActive && isOnboarded && userName.trim()) {
      merged.push(liveActiveHeroFields);
    }

    return merged;
  }, [
    heroesList,
    achievementStats,
    activeHeroId,
    activeHeroCreatedAt,
    isOnboarded,
    userName,
    authSession,
    userAge,
    userGender,
    userWeight,
    userImage,
    birthYear,
    birthMonth,
    birthDay,
    lastCelebratedYear,
    breakfastIc,
    lunchIc,
    dinnerIc,
    snackIc,
    icRatio,
    isfFactor,
    maxDailyDose,
    degludecTime,
    diabetesStartDate,
    emergencyPhones,
    allergies,
    childHeight,
    childHeartStatus,
    childStomachStatus,
    childPhysicalNotes,
    history,
    dailyReadings,
    userFoods,
    autoBackups,
    heroAchievementFlags,
  ]);

  const buildFullLocalSyncInput = useCallback((): SyncPayloadInput => {
    const mergedHeroes = buildMergedHeroesListForSync();
    const activeHeroObj = mergedHeroes.find(h => h.id === activeHeroId) || mergedHeroes[0];
    const resolvedHeroId = activeHeroObj ? activeHeroObj.id : (activeHeroId || secureStorage.getItem('hero_active_id') || 'default_hero');
    const resolvedEmail =
      authSession?.email ||
      auth.currentUser?.email ||
      secureStorage.getItem('hero_secret_email') ||
      '';
    const activeUnlockedIds = ACHIEVEMENTS_LIST
      .filter((a) => achievementStats.unlocked[a.id])
      .map((a) => a.id);

    const allUserData: Partial<AllHeroUserData> = {
      userName: userName || activeHeroObj?.name || authSession?.name || 'Hero',
      userEmail: resolvedEmail || undefined,
      userAge,
      userGender,
      userWeight,
      userImage,
      birthYear,
      birthMonth,
      birthDay,
      lastCelebratedYear,
      icRatio,
      isfFactor,
      breakfastIc,
      lunchIc,
      dinnerIc,
      snackIc,
      maxDailyDose,
      degludecTime,
      emergencyPhones,
      allergies,
      childHeight,
      childHeartStatus,
      childStomachStatus,
      childPhysicalNotes,
      userFoods,
      heroesList: mergedHeroes,
      activeHeroId: resolvedHeroId,
      unlockedAchievements: activeUnlockedIds,
      diabetesStartDate: diabetesStartDate || undefined,
      language,
      darkMode,
    };

    return {
      heroId: resolvedHeroId,
      heroName: userName || activeHeroObj?.name || authSession?.name || 'Hero',
      age: userAge !== '' ? String(userAge) : undefined,
      allUserData,
      readings: dailyReadings,
      history,
      hideDirectRequests: true,
    };
  }, [
    buildMergedHeroesListForSync,
    activeHeroId,
    authSession,
    achievementStats,
    userName,
    userAge,
    userGender,
    userWeight,
    userImage,
    birthYear,
    birthMonth,
    birthDay,
    lastCelebratedYear,
    icRatio,
    isfFactor,
    breakfastIc,
    lunchIc,
    dinnerIc,
    snackIc,
    maxDailyDose,
    degludecTime,
    diabetesStartDate,
    emergencyPhones,
    allergies,
    childHeight,
    childHeartStatus,
    childStomachStatus,
    childPhysicalNotes,
    userFoods,
    language,
    darkMode,
    dailyReadings,
    history,
  ]);

  const applyRestoredVaultBundle = useCallback(
    (bundle: EncryptedVaultBundle, source: 'firebase' | 'supabase' | 'gateway' | null) => {
      const data = bundle.allUserData || {};
      const restoredHeroes = Array.isArray(data.heroesList) ? (data.heroesList as HeroProfile[]) : [];
      const nextHeroId = data.activeHeroId || bundle.profile?.heroId || restoredHeroes[0]?.id || null;
      const matchedTargetHero =
        restoredHeroes.find((h) => h.id === nextHeroId) || restoredHeroes[0] || null;

      clearLegacyFlatHeroKeys();

      const profileName = matchedTargetHero?.name || data.userName || bundle.profile?.name;
      if (profileName) {
        setUserName(profileName);
        secureStorage.setItem('hero_name', profileName);
        secureStorage.setItem('hero_child_name', profileName);
      }

      const profileEmail = data.userEmail || bundle.profile?.email;
      if (profileEmail) {
        secureStorage.setItem('hero_secret_email', profileEmail);
      }

      const resolvedAge =
        matchedTargetHero?.age !== undefined && matchedTargetHero?.age !== ''
          ? Number(matchedTargetHero.age)
          : data.userAge !== undefined && data.userAge !== ''
            ? Number(data.userAge)
            : bundle.profile?.age
              ? Number(bundle.profile.age)
              : '';
      if (resolvedAge !== '' && Number.isFinite(resolvedAge)) {
        setUserAge(resolvedAge);
        secureStorage.setItem('hero_age', String(resolvedAge));
      }

      const resolvedGender = matchedTargetHero?.gender || data.userGender || bundle.profile?.gender;
      if (resolvedGender === 'male' || resolvedGender === 'female') {
        setUserGender(resolvedGender);
        secureStorage.setItem('hero_gender', resolvedGender);
      }

      const resolvedWeight =
        matchedTargetHero?.weight !== undefined && matchedTargetHero?.weight !== ''
          ? matchedTargetHero.weight
          : data.userWeight !== undefined
            ? data.userWeight
            : bundle.profile?.weight;
      if (resolvedWeight !== undefined && resolvedWeight !== '') {
        setUserWeight(Number(resolvedWeight));
        secureStorage.setItem('hero_weight', String(resolvedWeight));
      }

      const resolvedImage = matchedTargetHero?.image !== undefined ? matchedTargetHero.image : data.userImage;
      if (resolvedImage !== undefined) {
        setUserImage(resolvedImage || null);
        if (resolvedImage) secureStorage.setItem('hero_image', resolvedImage);
      }

      const resolvedBirthYear = matchedTargetHero?.birthYear ?? data.birthYear;
      if (resolvedBirthYear !== undefined && resolvedBirthYear !== '') {
        setBirthYear(Number(resolvedBirthYear));
        secureStorage.setItem('hero_birth_year', String(resolvedBirthYear));
      }
      const resolvedBirthMonth = matchedTargetHero?.birthMonth ?? data.birthMonth;
      if (resolvedBirthMonth !== undefined && resolvedBirthMonth !== '') {
        setBirthMonth(Number(resolvedBirthMonth));
        secureStorage.setItem('hero_birth_month', String(resolvedBirthMonth));
      }
      const resolvedBirthDay = matchedTargetHero?.birthDay ?? data.birthDay;
      if (resolvedBirthDay !== undefined && resolvedBirthDay !== '') {
        setBirthDay(Number(resolvedBirthDay));
        secureStorage.setItem('hero_birth_day', String(resolvedBirthDay));
      }
      if ((matchedTargetHero?.lastCelebratedYear ?? data.lastCelebratedYear) !== undefined) {
        setLastCelebratedYear(matchedTargetHero?.lastCelebratedYear ?? data.lastCelebratedYear);
      }

      const resolvedIc = matchedTargetHero?.icRatio ?? data.icRatio;
      if (typeof resolvedIc === 'number') setIcRatio(resolvedIc);
      const resolvedIsf = matchedTargetHero?.isfFactor ?? data.isfFactor;
      if (typeof resolvedIsf === 'number') setIsfFactor(resolvedIsf);
      const resolvedBreakfastIc = matchedTargetHero?.breakfastIc ?? data.breakfastIc;
      if (typeof resolvedBreakfastIc === 'number') setBreakfastIc(resolvedBreakfastIc);
      const resolvedLunchIc = matchedTargetHero?.lunchIc ?? data.lunchIc;
      if (typeof resolvedLunchIc === 'number') setLunchIc(resolvedLunchIc);
      const resolvedDinnerIc = matchedTargetHero?.dinnerIc ?? data.dinnerIc;
      if (typeof resolvedDinnerIc === 'number') setDinnerIc(resolvedDinnerIc);
      const resolvedSnackIc = matchedTargetHero?.snackIc ?? data.snackIc;
      if (typeof resolvedSnackIc === 'number') setSnackIc(resolvedSnackIc);

      const resolvedMaxDose = matchedTargetHero?.maxDailyDose ?? data.maxDailyDose;
      if (resolvedMaxDose !== undefined && resolvedMaxDose !== '') {
        setMaxDailyDose(Number(resolvedMaxDose));
      }
      const resolvedDegludec = matchedTargetHero?.degludecTime || data.degludecTime;
      if (resolvedDegludec) {
        setDegludecTime(resolvedDegludec);
      }
      const resolvedStartDate = matchedTargetHero?.diabetesStartDate || data.diabetesStartDate;
      if (resolvedStartDate) {
        setDiabetesStartDate(resolvedStartDate);
      }

      const resolvedPhones = matchedTargetHero?.emergencyPhones || data.emergencyPhones;
      if (Array.isArray(resolvedPhones)) setEmergencyPhones(resolvedPhones);
      const resolvedAllergies = matchedTargetHero?.allergies ?? data.allergies;
      if (typeof resolvedAllergies === 'string') setAllergies(resolvedAllergies);

      const cHeight = matchedTargetHero?.childHeight ?? data.childHeight;
      const cHeart = matchedTargetHero?.childHeartStatus ?? data.childHeartStatus;
      const cStomach = matchedTargetHero?.childStomachStatus ?? data.childStomachStatus;
      const cNotes = matchedTargetHero?.childPhysicalNotes ?? data.childPhysicalNotes;
      if (cHeight !== undefined) setChildHeight(cHeight);
      if (cHeart) setChildHeartStatus(cHeart);
      if (cStomach) setChildStomachStatus(cStomach);
      if (cNotes !== undefined) setChildPhysicalNotes(cNotes);

      const resolvedFoods = matchedTargetHero?.userFoods || data.userFoods;
      if (Array.isArray(resolvedFoods)) setUserFoods(resolvedFoods);

      const resolvedReadings = matchedTargetHero?.dailyReadings || bundle.readings || [];
      prevReadingsLengthRef.current = resolvedReadings.length;
      setDailyReadings(resolvedReadings);

      const resolvedHistory = matchedTargetHero?.history || bundle.history || [];
      setHistory(resolvedHistory);

      const resolvedBackups = matchedTargetHero?.autoBackups || [];
      setAutoBackups(resolvedBackups);

      setHeroAchievementFlags(matchedTargetHero?.achievementFlags || {});

      if (data.language && (data.language === 'ar' || data.language === 'en')) {
        setLanguage(data.language as LanguageCode);
        secureStorage.setItem('hero_lang', data.language);
      }
      if (typeof data.darkMode === 'boolean') {
        setDarkMode(data.darkMode);
        secureStorage.setItem('hero_dark_mode', data.darkMode ? 'true' : 'false');
      }

      if (restoredHeroes.length > 0) {
        setHeroesList(restoredHeroes);
        saveStoredHeroes(restoredHeroes);
        restoredHeroes.forEach((h) => {
          if (h?.id && Array.isArray(h.dailyReadings)) {
            saveReadingsToAndroidDataFolder(h.dailyReadings, h.id);
          }
          if (h?.id && Array.isArray(h.autoBackups)) {
            secureStorage.setItem(`hero_auto_backups_${h.id}`, JSON.stringify(h.autoBackups));
          }
        });
      }

      if (nextHeroId) {
        setActiveHeroIdState(nextHeroId);
        setActiveHeroId(nextHeroId);
      }

      if (profileName || resolvedReadings.length > 0) {
        setIsOnboarded(true);
        secureStorage.setItem('hero_onboarded', 'true');
      }

      setAchievementRefreshNonce((prev) => prev + 1);
      setCloudSyncStatus('synced');
      setLastCloudSyncTime(Date.now());
      if (source) {
        secureStorage.setItem('hero_last_remote_sync_time', String(Date.now()));
      }
    },
    [clearLegacyFlatHeroKeys]
  );

  const handleAuthComplete = useCallback(
    (outcome: AuthSyncOutcome) => {
      setAuthSession(outcome.session);
      if (outcome.session.name && !userName.trim()) {
        setUserName(outcome.session.name);
        secureStorage.setItem('hero_name', outcome.session.name);
        secureStorage.setItem('hero_child_name', outcome.session.name);
      }
      if (outcome.session.photoUrl && !userImage) {
        setUserImage(outcome.session.photoUrl);
        secureStorage.setItem('hero_image', outcome.session.photoUrl);
      }
      if (outcome.syncReport?.anySuccess) {
        setCloudSyncStatus('synced');
        setLastCloudSyncTime(outcome.syncReport.timestamp || Date.now());
      }
    },
    [userName, userImage]
  );

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (fbUser) => {
      if (!fbUser) return;
      const existing = getSavedAuthSession();
      if (!existing && fbUser.email) {
        const nextSession: AuthAccountSession = {
          identityHash: '',
          name: fbUser.displayName || userName || 'Hero',
          email: fbUser.email,
          photoUrl: fbUser.photoURL || undefined,
          provider: fbUser.providerData.some((p) => p.providerId === 'google.com') ? 'google' : 'email',
          firebaseUid: fbUser.uid,
          supabaseBacked: true,
          lastSignedInAt: Date.now(),
        };
        const restored = await restoreDualEncryptedVault({
          heroId: activeHeroId || 'default_hero',
          heroEmail: fbUser.email,
        }).catch(() => null);
        if (restored?.identityHash) {
          nextSession.identityHash = restored.identityHash;
        }
        saveAuthSession(nextSession);
        setAuthSession(nextSession);
        if (restored?.bundle) {
          applyRestoredVaultBundle(restored.bundle, restored.source);
        }
      } else if (existing && existing.firebaseUid !== fbUser.uid) {
        const updated = { ...existing, firebaseUid: fbUser.uid };
        saveAuthSession(updated);
        setAuthSession(updated);
      }
    });
    return () => unsub();
  }, [activeHeroId, applyRestoredVaultBundle, userName]);

  // Cloud Database Synchronization Engine
  const performCloudSync = async (force: boolean = false, isAutoReconnect: boolean = false) => {
    if (!navigator.onLine) {
      setCloudSyncStatus('offline');
      return;
    }

    const syncInput = buildFullLocalSyncInput();
    if ((!dailyReadings || dailyReadings.length === 0) && !authSession && !force) {
      setCloudSyncStatus('synced');
      return;
    }

    if (isCloudSyncingRef.current) return;
    isCloudSyncingRef.current = true;
    setCloudSyncStatus('syncing');

    try {
      const result = await syncDailyReadingsWithRemote(dailyReadings, {
        heroId: syncInput.heroId,
        heroName: syncInput.heroName,
        heroEmail: authSession?.email || auth.currentUser?.email || secureStorage.getItem('hero_secret_email') || '',
        age: syncInput.age,
        allUserData: syncInput.allUserData,
        history: syncInput.history,
        hideDirectRequests: syncInput.hideDirectRequests,
        force
      });

      if (result.success) {
        setCloudSyncStatus('synced');
        if (result.lastSyncTime) {
          setLastCloudSyncTime(result.lastSyncTime);
        }
        if (isAutoReconnect) {
          showToast(
            language === 'ar'
              ? `✓ عاد الاتصال بالإنترنت: تمت مزامنة ${result.syncedCount} قراءة سكر مع قاعدة البيانات السحابية!`
              : `✓ Internet restored: Synced ${result.syncedCount} daily glucose records with remote database!`
          );
        }
      } else {
        setCloudSyncStatus('error');
      }
    } catch (err) {
      console.warn('[CloudSync] Remote sync failed:', err);
      setCloudSyncStatus('error');
    } finally {
      isCloudSyncingRef.current = false;
    }
  };

  // Reconnection and online/offline event listeners (Auto-syncs daily readings on reconnection)
  useEffect(() => {
    const handleOnline = () => {
      setIsOnline(true);
      setCloudSyncStatus('syncing');
      // When internet connection is restored, immediately trigger synchronization of daily glucose readings
      performCloudSync(true, true);
    };

    const handleOffline = () => {
      setIsOnline(false);
      setCloudSyncStatus('offline');
    };

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, [dailyReadings, language, activeHeroId, heroesList]);

  // Periodic Synchronization: syncs local daily readings every 5 minutes while online
  useEffect(() => {
    if (!isOnline || !dailyReadings || dailyReadings.length === 0) return;

    const SYNC_INTERVAL_MS = 5 * 60 * 1000; // 5 minutes periodic sync
    const intervalId = setInterval(() => {
      if (navigator.onLine) {
        performCloudSync(false, false);
      }
    }, SYNC_INTERVAL_MS);

    return () => clearInterval(intervalId);
  }, [isOnline, dailyReadings, activeHeroId, heroesList]);

  // Verify Firebase Firestore connection via server.ts encrypted gate on mount
  useEffect(() => {
    sendEncryptedApiCall('TEST_FIRESTORE_SERVER', {}).catch(() => {});
  }, []);

  // Initial startup sync if online
  useEffect(() => {
    if (navigator.onLine && dailyReadings && dailyReadings.length > 0) {
      const timer = setTimeout(() => {
        performCloudSync(false, false);
      }, 3500);
      return () => clearTimeout(timer);
    }
  }, [isOnboarded]);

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
      if (typeof navigator !== 'undefined' && navigator.contacts && navigator.contacts.select) {
        // @ts-ignore
        const selection = await navigator.contacts.select(['name', 'tel'], { multiple: false });
        if (selection && selection.length > 0) {
          const contact = selection[0];
          if (contact.tel && contact.tel.length > 0) {
            const phone = contact.tel[0];
            const updated = [...emergencyPhones.filter(p => p && p.trim() !== ''), phone];
            setEmergencyPhones(updated);
            secureStorage.setItem('hero_emergency_phone', JSON.stringify(updated));
            updateActiveHeroInList({ emergencyPhones: updated });
            return;
          }
        }
      }
    } catch (err) {
      console.warn("Contact picker not available or cancelled:", err);
    }

    const entered = window.prompt(
      language === 'ar' ? 'أدخل رقم هاتف جهة اتصال الطوارئ:' : 'Enter emergency contact phone number:',
      ''
    );
    if (entered && entered.trim() !== '') {
      const cleanPhone = entered.trim();
      const updated = [...emergencyPhones.filter(p => p && p.trim() !== ''), cleanPhone];
      setEmergencyPhones(updated);
      secureStorage.setItem('hero_emergency_phone', JSON.stringify(updated));
      updateActiveHeroInList({ emergencyPhones: updated });
    } else if (emergencyPhones.length === 0) {
      setEmergencyPhones(['']);
    }
  };

  useEffect(() => {
    if ("Notification" in window) {
      setIsNotificationEnabled(Notification.permission === "granted");
    }
  }, []);

  useEffect(() => {
    secureStorage.setItem('hero_degludec_time', degludecTime);
    const runSchedule = () => {
      try {
        scheduleNotifications(degludecTime);
      } catch (e) {
        console.warn("Failed to schedule notifications:", e);
      }
    };
    const w = window as any;
    if (typeof w.requestIdleCallback === 'function') {
      const id = w.requestIdleCallback(runSchedule, { timeout: 1500 });
      return () => w.cancelIdleCallback(id);
    }
    const timer = setTimeout(runSchedule, 400);
    return () => clearTimeout(timer);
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
      if (Capacitor.getPlatform() === 'web') {
        // Fallback to Web API
        if ("Notification" in window) {
          const permission = await Notification.requestPermission();
          if (permission === "granted") {
            setIsNotificationEnabled(true);
            new Notification(language === 'ar' ? 'تم تفعيل التنبيهات!' : 'Notifications Enabled!', {
              body: language === 'ar' ? 'سأذكرك دائماً يا بطل!' : 'I will always remind you, Hero!',
              icon: '/favicon.ico'
            });
            return;
          }
        }
        // If we reach here, it means web notifications are denied or unsupported. 
        // We will just enable "in-app" notifications.
        setIsNotificationEnabled(true);
        alert(language === 'ar' ? 'تم تفعيل إشعارات التطبيق الداخلية بنجاح!' : 'In-app notifications enabled successfully!');
        return;
      }

      const perm = await LocalNotifications.requestPermissions();
      if (perm.display === 'granted') {
        setIsNotificationEnabled(true);
        alert(language === 'ar' ? 'تم تفعيل التنبيهات بنجاح!' : 'Notifications enabled successfully!');
      } else {
        setIsNotificationEnabled(false);
      }
    } catch (e) {
      console.log("Capacitor/Web notifications not available, falling back to in-app", e);
      setIsNotificationEnabled(true);
      alert(language === 'ar' ? 'تم تفعيل إشعارات التطبيق الداخلية بنجاح!' : 'In-app notifications enabled successfully!');
    }
  };

  const testNotification = async () => {
    if (!isNotificationEnabled) {
      alert(language === 'ar' ? 'يرجى تفعيل الإشعارات أولاً' : 'Please enable notifications first');
      requestNotificationPermission();
      return;
    }

    if (Capacitor.getPlatform() === 'web') {
      if ("Notification" in window && Notification.permission === "granted") {
        new Notification(language === 'ar' ? 'اختبار الإشعار' : 'Test Notification', {
          body: language === 'ar' ? 'هذا إشعار تجريبي من بطل السكر!' : 'This is a test notification from Hero Sugar!',
          icon: '/favicon.ico'
        });
      } else {
        // In-app fallback
        playAnnoyingSound();
        alert(language === 'ar' ? 'هذا إشعار تجريبي من بطل السكر! (إشعار داخلي)' : 'This is a test notification from Hero Sugar! (In-app notification)');
      }
      return;
    }

    try {
      const perm = await LocalNotifications.checkPermissions();
      
      if (perm.display === 'granted') {
        await LocalNotifications.createChannel({
          id: 'hero-alerts',
          name: 'Hero Alerts & Insulin Alarms',
          description: 'High-priority insulin dose alarms and critical glucose check reminders',
          importance: 5,
          visibility: 1,
          sound: 'loud.wav',
          vibration: true,
          lights: true,
          lightColor: '#FF0000',
        });

        await LocalNotifications.schedule({
          notifications: [
            {
              title: language === 'ar' ? 'اختبار الإشعار 💉' : 'Test Notification 💉',
              body: language === 'ar' ? 'هذا إشعار تجريبي عالي الأولوية لجرعات الأنسولين من بطل السكر!' : 'This is a high-priority test insulin alarm notification from Hero Sugar!',
              id: Math.floor(Date.now() % 100000),
              schedule: { at: new Date(Date.now() + 1000), allowWhileIdle: true },
              channelId: 'hero-alerts',
              extra: { fullScreen: true, urgent: true }
            }
          ]
        });
      } else {
        alert(language === 'ar' ? 'يرجى تفعيل الإشعارات أولاً' : 'Please enable notifications first');
        requestNotificationPermission();
      }
    } catch (e) {
      console.error("Capacitor test notification failed", e);
      // Fallback to Web/In-app
      if ("Notification" in window && Notification.permission === "granted") {
        new Notification(language === 'ar' ? 'اختبار الإشعار' : 'Test Notification', {
          body: language === 'ar' ? 'هذا إشعار تجريبي من بطل السكر!' : 'This is a test notification from Hero Sugar!',
          icon: '/favicon.ico'
        });
      } else {
        playAnnoyingSound();
        alert(language === 'ar' ? 'هذا إشعار تجريبي من بطل السكر! (إشعار داخلي)' : 'This is a test notification from Hero Sugar! (In-app notification)');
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


  const [isDriveSyncing, setIsDriveSyncing] = useState(false);

  const getExportData = () => {
    const mergedHeroes = buildMergedHeroesListForSync();
    return {
      userName,
      userImage,
      history,
      icRatio,
      userFoods,
      dailyReadings,
      allergies,
      emergencyPhones,
      userAge,
      userGender,
      userWeight,
      maxDailyDose,
      degludecTime,
      diabetesStartDate,
      language,
      activeHeroId,
      heroesList: mergedHeroes,
      childHealthData: {
        height: childHeight,
        heartStatus: childHeartStatus,
        stomachStatus: childStomachStatus,
        physicalNotes: childPhysicalNotes
      }
    };
  };

  const applyImportData = (data: any) => {
    clearLegacyFlatHeroKeys();
    if (Array.isArray(data.heroesList) && data.heroesList.length > 0) {
      setHeroesList(data.heroesList);
      saveStoredHeroes(data.heroesList);
      const nextId = data.activeHeroId || data.heroesList[0]?.id;
      if (nextId) {
        setActiveHeroIdState(nextId);
        setActiveHeroId(nextId);
      }
      data.heroesList.forEach((h: any) => {
        if (h?.id && Array.isArray(h.dailyReadings)) {
          saveReadingsToAndroidDataFolder(h.dailyReadings, h.id);
        }
      });
    }
    if (data.userName) {
        setUserName(data.userName);
        secureStorage.setItem('hero_name', data.userName);
    }
    if (data.userImage) {
        setUserImage(data.userImage);
        secureStorage.setItem('hero_image', data.userImage);
    }
    if (data.history) {
        setHistory(data.history);
    }
    if (data.icRatio) {
        setIcRatio(data.icRatio);
        secureStorage.setItem('hero_ic', data.icRatio.toString());
    }
    if (data.userFoods) {
        setUserFoods(data.userFoods);
    }
    if (data.dailyReadings) {
        prevReadingsLengthRef.current = data.dailyReadings.length;
        setDailyReadings(data.dailyReadings);
        if (data.activeHeroId || activeHeroId) {
          saveReadingsToAndroidDataFolder(data.dailyReadings, data.activeHeroId || activeHeroId || 'default');
        }
    }
    if (data.allergies) {
        setAllergies(data.allergies);
    }
    if (data.emergencyPhones) {
        setEmergencyPhones(data.emergencyPhones);
    }
    if (data.userAge) {
        setUserAge(data.userAge);
        secureStorage.setItem('hero_age', data.userAge.toString());
    }
    if (data.userGender) {
        setUserGender(data.userGender);
        secureStorage.setItem('hero_gender', data.userGender);
    }
    if (data.childHealthData) {
        const cData = data.childHealthData;
        if (cData.height) setChildHeight(cData.height);
        if (cData.heartStatus) setChildHeartStatus(cData.heartStatus);
        if (cData.stomachStatus) setChildStomachStatus(cData.stomachStatus);
        if (cData.physicalNotes) setChildPhysicalNotes(cData.physicalNotes);
    }
    if (data.userWeight) {
        setUserWeight(data.userWeight);
        secureStorage.setItem('hero_weight', data.userWeight.toString());
    }
    if (data.maxDailyDose) {
        setMaxDailyDose(data.maxDailyDose);
    }
    if (data.degludecTime) {
        setDegludecTime(data.degludecTime);
    }
    if (data.diabetesStartDate) {
        setDiabetesStartDate(data.diabetesStartDate);
    }
    if (data.language) {
        setLanguage(data.language);
        secureStorage.setItem('hero_lang', data.language);
    }
    setIsOnboarded(true);
    secureStorage.setItem('hero_onboarded', 'true');
    alert(language === 'ar' ? 'تم استيراد البيانات بنجاح! قد تحتاج لإعادة تشغيل التطبيق لتطبيق كافة التغييرات.' : 'Data imported successfully! You may need to restart the app to see all changes.');
    window.location.reload();
  };

  const handleDriveBackup = async () => {
    try {
      setIsDriveSyncing(true);
      await backupToDrive(getExportData());
      markHeroAchievementFlag('hasDriveBackup', true);
      showToast(language === 'ar' ? 'تم حفظ النسخة الاحتياطية على جوجل درايف بنجاح! ☁️' : 'Backup saved to Google Drive successfully! ☁️');
    } catch (e: any) {
      console.error(e);
      if (e?.message?.includes('unauthorized-domain') || e?.code === 'auth/unauthorized-domain') {
        // Smooth local export fallback
        await handleExportLocal();
        showToast(
          language === 'ar'
            ? '📁 تم تنزيل النسخة الاحتياطية كملف JSON محلياً بنجاح (نظراً لقيود نطاق معاينة فيربيز).'
            : '📁 Firebase domain notice: Saved local JSON backup file successfully instead!'
        );
      } else {
        showToast((language === 'ar' ? 'فشل الحفظ: ' : 'Backup failed: ') + (e?.message || 'Error'));
      }
    } finally {
      setIsDriveSyncing(false);
    }
  };

  const handleDriveRestore = async () => {
    if (isOnboarded) {
      const confirmed = window.confirm(
        language === 'ar' 
          ? 'هل أنت متأكد من استعادة البيانات؟ سيؤدي ذلك إلى استبدال بياناتك الحالية.' 
          : 'Are you sure you want to restore data? This will overwrite your current data.'
      );
      if (!confirmed) return;
    }

    try {
      setIsDriveSyncing(true);
      const data = await restoreFromDrive();
      applyImportData(data);
      showToast(language === 'ar' ? 'تمت استعادة البيانات بنجاح! ☁️' : 'Data restored successfully! ☁️');
    } catch (e: any) {
      console.error(e);
      if (e?.message?.includes('unauthorized-domain') || e?.code === 'auth/unauthorized-domain') {
        // Smooth local import fallback
        if (importInputRef.current) {
          importInputRef.current.click();
        }
        showToast(
          language === 'ar'
            ? '📁 يرجى اختيار ملف النسخة الاحتياطية JSON من جهازك لاستعادة بياناتك.'
            : '📁 Please select your local JSON backup file to restore.'
        );
      } else {
        showToast((language === 'ar' ? 'فشل الاسترجاع: ' : 'Restore failed: ') + (e?.message || 'Error'));
      }
    } finally {
      setIsDriveSyncing(false);
    }
  };

  const handleExportLocal = async () => {
    const data = getExportData();
    const fileName = `hero_sugar_backup_${getLocalYMD()}.json`;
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
        const data = safeJsonParse(event.target?.result as string, null);
        if (!data) {
          showToast(language === 'ar' ? '❌ ملف غير صالح' : '❌ Invalid file format');
          return;
        }
        applyImportData(data);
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
    
    // User Rules:
    // sever low < 60 | low 61 : 90
    // Ideal ratio 91 : 140 | good 160 : 180 (assume 141-159 is also good or ideal, will just use <=180 as good)
    // mid high 181 : 230 | sever high > 230
    
    // Emergency: sever low or sever high

    const isSOS = mgDl < 60 || mgDl > 230;

    if (isSOS) {
      setIsEmergency(true);
      if (mgDl < 60) {
        setAdvice(language === 'ar' ? 'حالة انخفاض في سكر الدم، قد يحدث هبوط أو إغماء.' : 'A state of low blood sugar a drop in levels or fainting may occur.');
      } else {
        setAdvice(language === 'ar' ? 'حالة ارتفاع نسبة السكر في الدم، من المحتمل حدوث إغماء.' : 'A state of high blood sugar fainting is possible.');
      }
    } else {
      setIsEmergency(false);
      if (mgDl <= 90) {
        setAdvice(language === 'ar' ? 'تناول قطعة حلوى أو شيء يرفع مستوى السكر في الدم قليلاً.' : 'Have a sweet treat or something that slightly raises blood sugar levels.');
      } else if (mgDl <= 140) {
        setAdvice(language === 'ar' ? 'نسبة مثالية. استمر هكذا!' : 'Ideal ratio. Keep it up!');
      } else if (mgDl <= 180) {
        setAdvice(language === 'ar' ? 'جيد.' : 'Good.');
      } else if (mgDl <= 230) {
        setAdvice(language === 'ar' ? 'تناول شيئاً يرفع سكر الدم الآن وخذ الأنسولين.' : 'Consume something that raises your blood sugar now, and take the insulin.');
      }
    }

    // Trigger meal selection modal for automatic logging
    setShowMealSelection(true);
  };

  const addReadingToLog = (mealKey: DailyMealField) => {
    if (typeof mgDl !== 'number') return;
    
    const today = getLocalYMD();
    const existingIndex = dailyReadings.findIndex(r => r.date === today);
    
    let updatedReadings = [...dailyReadings];
    
    let targetId = '';
    if (existingIndex >= 0) {
      targetId = updatedReadings[existingIndex].id;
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
      targetId = newReading.id;
      updatedReadings = [newReading, ...updatedReadings];
    }
    
    setDailyReadings(updatedReadings);
    setLogDateFilter(today);
    setShowMealSelection(false);
    setHighlightedReadingId(targetId);
    setTimeout(() => setHighlightedReadingId(null), 3000);
  };

  const addCustomReadingToLog = () => {
    if (typeof mgDl !== 'number' || !customTimeVal) return;
    
    const today = getLocalYMD();
    const existingIndex = dailyReadings.findIndex(r => r.date === today);
    
    let updatedReadings = [...dailyReadings];
    
    const newExtra: ExtraReading = {
      id: Math.random().toString(36).substr(2, 9),
      time: customTimeVal,
      label: customLabelVal || (language === 'ar' ? 'إضافي' : 'Extra'),
      mgdl: mgDl.toString()
    };

    let targetId = '';
    if (existingIndex >= 0) {
      targetId = updatedReadings[existingIndex].id;
      updatedReadings[existingIndex] = {
        ...updatedReadings[existingIndex],
        extraReadings: [...(updatedReadings[existingIndex].extraReadings || []), newExtra]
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
        extraReadings: [newExtra]
      };
      targetId = newReading.id;
      updatedReadings = [newReading, ...updatedReadings];
    }
    
    setDailyReadings(updatedReadings);
    setLogDateFilter(today);
    setShowCustomTimeInput(false);
    setShowMealSelection(false);
    setCustomTimeVal('');
    setCustomLabelVal('');
    setHighlightedReadingId(targetId);
    setTimeout(() => setHighlightedReadingId(null), 3000);
  };

  const fileInputRef = useRef<HTMLInputElement>(null);

  const t = translations[language];
  const isRtl = language === 'ar';

  // Load Data
  useEffect(() => {
    // Defer non-critical native permission/channel setup until idle
    if (Capacitor.isNativePlatform()) {
      const initNative = () => {
        requestAllAppPermissions();
        setupSosNotificationChannel();
      };
      const w = window as any;
      if (typeof w.requestIdleCallback === 'function') {
        w.requestIdleCallback(initNative, { timeout: 2000 });
      } else {
        setTimeout(initNative, 800);
      }
    }

    const savedLang = secureStorage.getItem('hero_lang') as LanguageCode;
    if (savedLang) setLanguage(savedLang);

    // Multi-Hero Profiles Hydration & Migration
    const storedHeroes = getStoredHeroes();
    const savedActiveId = getActiveHeroId();

    if (storedHeroes && storedHeroes.length > 0) {
      setHeroesList(storedHeroes);
      const targetId = savedActiveId && storedHeroes.some(h => h.id === savedActiveId)
        ? savedActiveId
        : storedHeroes[0].id;

      setActiveHeroIdState(targetId);
      setActiveHeroId(targetId);

      const activeHero = storedHeroes.find(h => h.id === targetId) || storedHeroes[0];
      if (activeHero.name) setUserName(activeHero.name);
      if (activeHero.age !== undefined && activeHero.age !== '') setUserAge(activeHero.age);
      if (activeHero.gender) setUserGender(activeHero.gender);
      if (activeHero.weight !== undefined && activeHero.weight !== '') setUserWeight(activeHero.weight);
      if (activeHero.image) setUserImage(activeHero.image);
      if (activeHero.birthYear !== undefined && activeHero.birthYear !== '') setBirthYear(activeHero.birthYear);
      if (activeHero.birthMonth !== undefined && activeHero.birthMonth !== '') setBirthMonth(activeHero.birthMonth);
      if (activeHero.birthDay !== undefined && activeHero.birthDay !== '') setBirthDay(activeHero.birthDay);
      if (activeHero.lastCelebratedYear) setLastCelebratedYear(activeHero.lastCelebratedYear);

      if (activeHero.breakfastIc) setBreakfastIc(activeHero.breakfastIc);
      if (activeHero.lunchIc) setLunchIc(activeHero.lunchIc);
      if (activeHero.dinnerIc) setDinnerIc(activeHero.dinnerIc);
      if (activeHero.snackIc) setSnackIc(activeHero.snackIc);
      if (activeHero.icRatio) setIcRatio(activeHero.icRatio);
      if (activeHero.isfFactor) setIsfFactor(activeHero.isfFactor);
      if (activeHero.maxDailyDose !== undefined && activeHero.maxDailyDose !== '') setMaxDailyDose(activeHero.maxDailyDose);
      if (activeHero.degludecTime) setDegludecTime(activeHero.degludecTime);
      if (activeHero.diabetesStartDate) setDiabetesStartDate(activeHero.diabetesStartDate);
      if (activeHero.emergencyPhones && Array.isArray(activeHero.emergencyPhones)) {
        setEmergencyPhones(activeHero.emergencyPhones);
      }
      if (activeHero.allergies !== undefined) setAllergies(activeHero.allergies);
      if (activeHero.childHeight !== undefined && activeHero.childHeight !== '') setChildHeight(activeHero.childHeight);
      if (activeHero.childHeartStatus) setChildHeartStatus(activeHero.childHeartStatus);
      if (activeHero.childStomachStatus) setChildStomachStatus(activeHero.childStomachStatus);
      if (activeHero.childPhysicalNotes !== undefined) setChildPhysicalNotes(activeHero.childPhysicalNotes);

      const initialHistory = Array.isArray(activeHero.history) ? activeHero.history : [];
      const initialReadings = Array.isArray(activeHero.dailyReadings) ? activeHero.dailyReadings : [];
      const initialFoods = Array.isArray(activeHero.userFoods)
        ? activeHero.userFoods.filter((f: any) => f && f.name && f.name.trim() !== '')
        : [];
      const scopedBackups = secureStorage.getJson(`hero_auto_backups_${targetId}`, []);
      const initialBackups = Array.isArray(activeHero.autoBackups) && activeHero.autoBackups.length > 0
        ? activeHero.autoBackups
        : (Array.isArray(scopedBackups) ? scopedBackups : []);

      prevReadingsLengthRef.current = initialReadings.length;
      setHistory(initialHistory);
      setDailyReadings(initialReadings);
      setUserFoods(initialFoods);
      setAutoBackups(initialBackups);
      setHeroAchievementFlags(activeHero.achievementFlags || {});

      if (initialReadings.length === 0) {
        loadReadingsFromAndroidDataFolder(targetId).then((androidDataLogs) => {
          if (isMounted.current && androidDataLogs && androidDataLogs.length > 0 && getActiveHeroId() === targetId) {
            prevReadingsLengthRef.current = androidDataLogs.length;
            setDailyReadings(androidDataLogs);
          }
        }).catch(() => {});
      }

      if (activeHero.name) setIsOnboarded(true);
    } else {
      // Migrate legacy single-hero data if exists
      const savedName = secureStorage.getItem('hero_name');
      if (savedName) {
        const savedAge = secureStorage.getItem('hero_age');
        const savedGender = secureStorage.getItem('hero_gender') as any;
        const savedWeight = secureStorage.getItem('hero_weight');
        const savedImage = secureStorage.getItem('hero_image');
        const savedMaxDose = secureStorage.getItem('hero_max_dose');
        const savedPhone = secureStorage.getItem('hero_emergency_phone');
        const savedAllergies = secureStorage.getItem('hero_allergies');
        const savedIc = secureStorage.getItem('hero_ic_ratio') || secureStorage.getItem('hero_ic');
        const savedHistory = secureStorage.getJson('hero_history', []);
        const savedReadings = secureStorage.getJson('hero_readings', []);
        const savedUserFoods = secureStorage.getJson('hero_user_foods', []);
        const savedAutoBackups = secureStorage.getJson('hero_auto_backups', []);

        let parsedPhones: string[] = [];
        if (savedPhone) {
          try { parsedPhones = JSON.parse(savedPhone); } catch(e) { parsedPhones = [savedPhone]; }
        }

        const migratedFlags: HeroAchievementFlags = {
          visitedStory: secureStorage.getItem('hero_visited_story') === 'true',
          hasExportedReport: secureStorage.getItem('hero_exported_report') === 'true',
          hasDriveBackup: secureStorage.getItem('hero_has_drive_backup') === 'true',
          birthdayCelebrated: secureStorage.getItem('hero_birthday_celebrated') === 'true',
          isSubscriber: secureStorage.getItem('hero_is_subscriber') === 'true',
          checkupStar: secureStorage.getItem('hero_checkup_star') === 'true',
          hitSteps: secureStorage.getItem('hero_hit_steps') === 'true',
          godModeUnlockedAll: secureStorage.getItem('hero_god_mode_unlocked_all') === 'true',
        };

        const legacyHero: HeroProfile = {
          id: 'hero_' + Date.now(),
          name: savedName,
          age: savedAge ? Number(savedAge) : '',
          gender: savedGender === 'female' ? 'female' : 'male',
          weight: savedWeight ? Number(savedWeight) : '',
          image: savedImage || null,
          birthYear: '',
          birthMonth: '',
          birthDay: '',
          breakfastIc: 15,
          lunchIc: 18,
          dinnerIc: 12,
          snackIc: 20,
          icRatio: savedIc ? Number(savedIc) : 10,
          isfFactor: savedIc ? Number(savedIc) : 10,
          maxDailyDose: savedMaxDose ? Number(savedMaxDose) : '',
          degludecTime: secureStorage.getItem('hero_degludec_time') || '22:00',
          diabetesStartDate: secureStorage.getItem('hero_diabetes_start_date') || '',
          emergencyPhones: parsedPhones,
          allergies: savedAllergies || '',
          childHeight: '',
          childHeartStatus: 'pending',
          childStomachStatus: 'pending',
          childPhysicalNotes: '',
          history: savedHistory || [],
          dailyReadings: savedReadings || [],
          userFoods: savedUserFoods || [],
          autoBackups: Array.isArray(savedAutoBackups) ? savedAutoBackups : [],
          achievementFlags: migratedFlags,
          createdAt: Date.now()
        };

        setHeroesList([legacyHero]);
        saveStoredHeroes([legacyHero]);
        setActiveHeroIdState(legacyHero.id);
        setActiveHeroId(legacyHero.id);

        setUserName(legacyHero.name);
        if (legacyHero.age !== '') setUserAge(legacyHero.age);
        setUserGender(legacyHero.gender);
        if (legacyHero.weight !== '') setUserWeight(legacyHero.weight);
        if (legacyHero.image) setUserImage(legacyHero.image);
        prevReadingsLengthRef.current = (savedReadings || []).length;
        if (savedHistory && Array.isArray(savedHistory)) setHistory(savedHistory);
        if (savedReadings && Array.isArray(savedReadings)) setDailyReadings(savedReadings);
        if (savedUserFoods && Array.isArray(savedUserFoods)) setUserFoods(savedUserFoods);
        if (Array.isArray(savedAutoBackups)) setAutoBackups(savedAutoBackups);
        setHeroAchievementFlags(migratedFlags);
        clearLegacyFlatHeroKeys();
        setIsOnboarded(true);
      } else if (!secureStorage.getItem('hero_test_account_added_v1')) {
        // Fresh app install: seed the test account (mohammedsaid3443@gmail.com) ready for immediate testing
        ensureTestAccountSeeded({ forceActivate: true }).then(({ hero }) => {
          setHeroesList([hero]);
          setActiveHeroIdState(hero.id);
          setUserName(hero.name);
          if (hero.age !== '') setUserAge(hero.age);
          setUserGender(hero.gender);
          if (hero.weight !== '') setUserWeight(hero.weight);
          if (hero.birthYear !== '') setBirthYear(hero.birthYear);
          if (hero.birthMonth !== '') setBirthMonth(hero.birthMonth);
          if (hero.birthDay !== '') setBirthDay(hero.birthDay);
          setBreakfastIc(hero.breakfastIc);
          setLunchIc(hero.lunchIc);
          setDinnerIc(hero.dinnerIc);
          setSnackIc(hero.snackIc);
          setIcRatio(hero.icRatio);
          setIsfFactor(hero.isfFactor);
          setMaxDailyDose(hero.maxDailyDose);
          setEmergencyPhones(hero.emergencyPhones);
          setAllergies(hero.allergies);
          setChildHeight(hero.childHeight);
          setChildHeartStatus(hero.childHeartStatus);
          setChildStomachStatus(hero.childStomachStatus);
          setChildPhysicalNotes(hero.childPhysicalNotes);
          prevReadingsLengthRef.current = (hero.dailyReadings || []).length;
          setHistory(hero.history || []);
          setDailyReadings(hero.dailyReadings || []);
          setHeroAchievementFlags(hero.achievementFlags || {});
          setAutoBackups(hero.autoBackups || []);
          setIsOnboarded(true);
        }).catch(() => {});
      }
    }
  }, []);

  const handleActivateTestAccount = async () => {
    const { hero } = await ensureTestAccountSeeded({ forceActivate: true });
    const latest = getStoredHeroes();
    setHeroesList(latest);
    if (latest.some(h => h.id === TEST_HERO_ID)) {
      handleSelectHeroProfile(TEST_HERO_ID);
    } else {
      setActiveHeroIdState(hero.id);
      setUserName(hero.name);
      setIsOnboarded(true);
    }
  };

  // Birth Date calculation & Auto Birthday Party Trigger
  useEffect(() => {
    if (heroAgeDetails) {
      setUserAge(heroAgeDetails.years);

      const currentYear = new Date().getFullYear();
      if (heroAgeDetails.isBirthdayToday && lastCelebratedYear !== currentYear && isOnboarded) {
        setShowBirthdayPartyModal(true);
        setLastCelebratedYear(currentYear);
        updateActiveHeroInList({ lastCelebratedYear: currentYear, age: heroAgeDetails.years });
      }
    }
  }, [heroAgeDetails, lastCelebratedYear, isOnboarded]);

  // Save State (Strictly Scoped Per Hero)
  useEffect(() => {
    secureStorage.setItem('hero_lang', language);
    if (!activeHeroId || !isOnboarded) return;
    secureStorage.setItem('hero_ic', icRatio.toString());
    secureStorage.setItem('hero_ic_ratio', icRatio.toString());
    saveReadingsToAndroidDataFolder(dailyReadings, activeHeroId);
  }, [icRatio, language, dailyReadings, activeHeroId, isOnboarded]);

  // Automatic Background Backup Trigger when daily readings length increases
  useEffect(() => {
    if (!activeHeroId || !isOnboarded) return;
    if (prevReadingsLengthRef.current === -1) {
      prevReadingsLengthRef.current = dailyReadings ? dailyReadings.length : 0;
      return;
    }

    if (dailyReadings && dailyReadings.length > prevReadingsLengthRef.current) {
      triggerAutoBackup('new_record');
    }

    prevReadingsLengthRef.current = dailyReadings.length;
  }, [dailyReadings, activeHeroId, isOnboarded]);

  // Translate meal items and history when language changes
  useEffect(() => {
    const translateAll = async () => {
      // Translate current meal items
      if (currentMealItems.length > 0) {
        const names = currentMealItems.map(item => item.name);
        const translatedNames = await translateFoodNames(names, languages[language].name);
        setCurrentMealItems(prev => prev.map((item, i) => ({ ...item, name: translatedNames[i] })));
      }

      // Translate history items
      if (history.length > 0) {
        const allHistoryNames = history.flatMap(entry => entry.items.map(item => item.name));
        if (allHistoryNames.length > 0) {
          const translatedHistoryNames = await translateFoodNames(allHistoryNames, languages[language].name);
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

  const handleResetApp = async () => {
    secureStorage.clear();
    window.location.reload();
  };

  const currentMealIc = useMemo(() => {
    if (meal === 'breakfast') return breakfastIc;
    if (meal === 'lunch') return lunchIc;
    if (meal === 'dinner') return dinnerIc;
    if (meal === 'snack') return snackIc;
    return 10;
  }, [meal, breakfastIc, lunchIc, dinnerIc, snackIc]);

  /**
   * CORE CALCULATION LOGIC
   * totalCarbs: Weighted sum of all meal items.
   * insulinDose: totalCarbs divided by the active meal's specific I:C ratio.
   * Standard medical formula for bolus calculation.
   */
  const totalCarbs = Number(currentMealItems.reduce((acc, item) => acc + (item.carbsPer100g * item.weight) / 100, 0).toFixed(1));
  const insulinDose = Number((totalCarbs / (currentMealIc || 10)).toFixed(1));

  /**
   * DATA HYDRATION (PERSISTENCE)
   * On component mount, we attempt to load all user data from LocalStorage.
   * This ensures the PWA feel where data persists across sessions.
   */
  useEffect(() => {
    // Only apply legacy flat-storage hydration when multi-hero storage has no profiles yet
    if (getStoredHeroes().length > 0) return;

    const savedName = secureStorage.getItem('hero_name');
    const savedImage = secureStorage.getItem('hero_image');
    const savedAge = secureStorage.getItem('hero_age');
    const savedGender = secureStorage.getItem('hero_gender');
    const savedWeight = secureStorage.getItem('hero_weight');
    const savedMaxDose = secureStorage.getItem('hero_max_dose');
    const savedPhone = secureStorage.getItem('hero_emergency_phone');
    const savedAllergies = secureStorage.getItem('hero_allergies');
    const savedIc = secureStorage.getItem('hero_ic_ratio');
    const savedChildCheck = secureStorage.getItem('hero_child_health_check');

    if (savedName) setUserName(savedName);
    if (savedImage) setUserImage(savedImage);
    if (savedAge) setUserAge(Number(savedAge));
    if (savedGender === 'male' || savedGender === 'female') setUserGender(savedGender);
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
    if (savedChildCheck) {
      try {
        const parsed = JSON.parse(savedChildCheck);
        if (parsed.height) setChildHeight(parsed.height);
        if (parsed.heartStatus) setChildHeartStatus(parsed.heartStatus);
        if (parsed.stomachStatus) setChildStomachStatus(parsed.stomachStatus);
        if (parsed.physicalNotes) setChildPhysicalNotes(parsed.physicalNotes);
      } catch (e) {
        console.error('Error parsing child health check:', e);
      }
    }
    
    if (savedName && savedAge) setIsOnboarded(true);
  }, []);

  useEffect(() => {
    // Calculate total insulin today
    const today = getLocalYMD();
    const todayInsulin = history
      .filter(entry => {
        if (entry.date.includes('T')) return getLocalYMD(new Date(entry.date)) === today;
        return entry.date.startsWith(today) || entry.date.includes(today.split('-').reverse().join('/'));
      })
      .reduce((acc, entry) => acc + entry.insulin, 0);
    setTotalInsulinToday(todayInsulin);
  }, [history]);

  const todayDateStr = getLocalYMD();
  const totalCarbsToday = React.useMemo(() => {
    return history
      .filter(entry => {
        if (entry.date.includes('T')) return getLocalYMD(new Date(entry.date)) === todayDateStr;
        return entry.date.startsWith(todayDateStr) || entry.date.includes(todayDateStr.split('-').reverse().join('/'));
      })
      .reduce((acc, entry) => acc + (Number(entry.carbs) || 0), 0);
  }, [history, todayDateStr]);

  const saveChildHealthData = () => {
    const data = {
      height: childHeight,
      heartStatus: childHeartStatus,
      stomachStatus: childStomachStatus,
      physicalNotes: childPhysicalNotes,
      updatedAt: new Date().toISOString()
    };
    secureStorage.setItem('hero_child_health_check', JSON.stringify(data));
    setToastMessage(
      language === 'ar'
        ? 'تم حفظ نتائج فحوصات صحة ونمو الطفل بنجاح!'
        : 'Child health assessment saved successfully!'
    );
    setShowChildHealthModal(false);
  };

  const updateActiveHeroInList = (overrides: Partial<HeroProfile> = {}) => {
    if (!activeHeroId) return;

    const currentUnlockedIds = ACHIEVEMENTS_LIST
      .filter((a) => achievementStats.unlocked[a.id])
      .map((a) => a.id);

    setHeroesList(prevList => {
      const updated = prevList.map(h => {
        if (h.id === activeHeroId) {
          return {
            ...h,
            name: userName,
            age: userAge,
            gender: userGender,
            weight: userWeight,
            image: userImage,
            birthYear,
            birthMonth,
            birthDay,
            lastCelebratedYear,
            breakfastIc,
            lunchIc,
            dinnerIc,
            snackIc,
            icRatio,
            isfFactor,
            maxDailyDose,
            degludecTime,
            diabetesStartDate,
            emergencyPhones,
            allergies,
            childHeight,
            childHeartStatus,
            childStomachStatus,
            childPhysicalNotes,
            history,
            dailyReadings,
            userFoods,
            autoBackups,
            achievementFlags: heroAchievementFlags,
            unlockedAchievements: currentUnlockedIds,
            ...overrides
          };
        }
        return h;
      });
      saveStoredHeroes(updated);
      return updated;
    });
  };

  // Real-time auto-sync active profile state to storage & heroesList
  useEffect(() => {
    if (!activeHeroId || !isOnboarded) return;
    updateActiveHeroInList();
  }, [
    activeHeroId,
    isOnboarded,
    userName,
    userAge,
    userGender,
    userWeight,
    userImage,
    birthYear,
    birthMonth,
    birthDay,
    lastCelebratedYear,
    breakfastIc,
    lunchIc,
    dinnerIc,
    snackIc,
    icRatio,
    isfFactor,
    maxDailyDose,
    degludecTime,
    diabetesStartDate,
    emergencyPhones,
    allergies,
    childHeight,
    childHeartStatus,
    childStomachStatus,
    childPhysicalNotes,
    history,
    dailyReadings,
    userFoods,
    autoBackups,
    heroAchievementFlags
  ]);

  const handleAddNewHero = () => {
    const previousHeroId = activeHeroId || getActiveHeroId() || heroesList[0]?.id || null;
    returnToHeroIdRef.current = previousHeroId;
    if (activeHeroId) {
      updateActiveHeroInList();
    }
    clearLegacyFlatHeroKeys();

    setUserName('');
    setUserAge('');
    setUserGender('male');
    setUserWeight('');
    setUserImage(null);
    setBirthYear('');
    setBirthMonth('');
    setBirthDay('');
    setLastCelebratedYear(undefined);
    setMaxDailyDose('');
    setDegludecTime('22:00');
    setDiabetesStartDate('');
    setEmergencyPhones([]);
    setAllergies('');
    setBreakfastIc(15);
    setLunchIc(18);
    setDinnerIc(12);
    setSnackIc(20);
    setIcRatio(10);
    setIsfFactor(10);
    setChildHeight('');
    setChildHeartStatus('pending');
    setChildStomachStatus('pending');
    setChildPhysicalNotes('');
    setHistory([]);
    setDailyReadings([]);
    setUserFoods([]);
    setAutoBackups([]);
    setHeroAchievementFlags({});
    setCelebrationQueue([]);
    setCurrentMealItems([]);
    prevReadingsLengthRef.current = 0;
    wasInitiallyOnboardedRef.current = false;

    setGodModeEnabled(false);
    setBypassRateLimits(false);
    setBypassDoseLimits(false);
    setIsGodModeModalOpen(false);
    setIsSecretConsoleOpen(false);
    setSettingsTab('general');
    setActiveTab('hero');

    secureStorage.removeItem('hero_name');
    secureStorage.removeItem('hero_child_name');
    secureStorage.removeItem('hero_age');
    secureStorage.removeItem('hero_weight');
    secureStorage.removeItem('hero_image');
    secureStorage.removeItem('hero_birth_year');
    secureStorage.removeItem('hero_birth_month');
    secureStorage.removeItem('hero_birth_day');
    if (secureStorage.getItem('hero_secret_email') === TEST_ACCOUNT_EMAIL && !auth.currentUser?.email) {
      secureStorage.removeItem('hero_secret_email');
    }

    setActiveHeroIdState(null);
    setIsOnboarded(false);
    setShowHeroSwitcherModal(false);
    setAchievementRefreshNonce((prev) => prev + 1);

    setToastMessage(
      language === 'ar'
        ? '🌟 مرحباً بك في إضافة بطل جديد للعائلة! أدخل بيانات البطل الجديد الآن.'
        : '🌟 Welcome to adding a new hero! Enter details for the new hero profile.'
    );
  };

  const handleSelectHeroProfile = (targetHeroId: string, options?: { isExitReturn?: boolean }) => {
    if (targetHeroId === activeHeroId) {
      setShowHeroSwitcherModal(false);
      return;
    }

    if (activeHeroId) {
      updateActiveHeroInList();
    }

    const latestHeroes = getStoredHeroes();
    const targetHero = latestHeroes.find(h => h.id === targetHeroId) || heroesList.find(h => h.id === targetHeroId);
    if (!targetHero) return;

    clearLegacyFlatHeroKeys();

    const targetCelebratedKey = `hero_achievements_celebrated_ids_v2_${targetHeroId}`;
    if (secureStorage.getItem(targetCelebratedKey) === null) {
      const priorUnlocked = Array.isArray(targetHero.unlockedAchievements) ? targetHero.unlockedAchievements : [];
      secureStorage.setItem(targetCelebratedKey, priorUnlocked);
    }
    bootBaselinedHeroRef.current.add(targetHeroId);
    delete prevUnlockedByHeroRef.current[targetHeroId];

    setActiveHeroIdState(targetHeroId);
    setActiveHeroId(targetHeroId);

    setUserName(targetHero.name || '');
    setUserAge(targetHero.age !== undefined ? targetHero.age : '');
    setUserGender(targetHero.gender || 'male');
    setUserWeight(targetHero.weight !== undefined ? targetHero.weight : '');
    setUserImage(targetHero.image || null);
    setBirthYear(targetHero.birthYear !== undefined ? targetHero.birthYear : '');
    setBirthMonth(targetHero.birthMonth !== undefined ? targetHero.birthMonth : '');
    setBirthDay(targetHero.birthDay !== undefined ? targetHero.birthDay : '');
    setLastCelebratedYear(targetHero.lastCelebratedYear);
    setBreakfastIc(targetHero.breakfastIc || 15);
    setLunchIc(targetHero.lunchIc || 18);
    setDinnerIc(targetHero.dinnerIc || 12);
    setSnackIc(targetHero.snackIc || 20);
    setIcRatio(targetHero.icRatio || 10);
    setIsfFactor(targetHero.isfFactor || 10);
    setMaxDailyDose(targetHero.maxDailyDose !== undefined ? targetHero.maxDailyDose : '');
    setDegludecTime(targetHero.degludecTime || '22:00');
    setDiabetesStartDate(targetHero.diabetesStartDate || '');
    setEmergencyPhones(targetHero.emergencyPhones || []);
    setAllergies(targetHero.allergies || '');
    setChildHeight(targetHero.childHeight !== undefined ? targetHero.childHeight : '');
    setChildHeartStatus(targetHero.childHeartStatus || 'pending');
    setChildStomachStatus(targetHero.childStomachStatus || 'pending');
    setChildPhysicalNotes(targetHero.childPhysicalNotes || '');

    const targetHistory = Array.isArray(targetHero.history) ? targetHero.history : [];
    const targetReadings = Array.isArray(targetHero.dailyReadings) ? targetHero.dailyReadings : [];
    const targetFoods = Array.isArray(targetHero.userFoods) ? targetHero.userFoods : [];
    const scopedBackups = secureStorage.getJson(`hero_auto_backups_${targetHeroId}`, []);
    const targetBackups = Array.isArray(targetHero.autoBackups) && targetHero.autoBackups.length > 0
      ? targetHero.autoBackups
      : (Array.isArray(scopedBackups) ? scopedBackups : []);

    prevReadingsLengthRef.current = targetReadings.length;
    setHistory(targetHistory);
    setDailyReadings(targetReadings);
    setUserFoods(targetFoods);
    setAutoBackups(targetBackups);
    setHeroAchievementFlags(targetHero.achievementFlags || {});
    setCelebrationQueue([]);
    setCurrentMealItems([]);

    secureStorage.setItem('hero_name', targetHero.name || '');
    secureStorage.setItem('hero_age', targetHero.age !== undefined ? String(targetHero.age) : '');
    secureStorage.setItem('hero_gender', targetHero.gender || 'male');
    secureStorage.setItem('hero_weight', targetHero.weight !== undefined ? String(targetHero.weight) : '');
    secureStorage.setItem('hero_birth_year', targetHero.birthYear !== undefined ? String(targetHero.birthYear) : '');
    secureStorage.setItem('hero_birth_month', targetHero.birthMonth !== undefined ? String(targetHero.birthMonth) : '');
    secureStorage.setItem('hero_birth_day', targetHero.birthDay !== undefined ? String(targetHero.birthDay) : '');
    if (targetHeroId !== TEST_HERO_ID && secureStorage.getItem('hero_secret_email') === TEST_ACCOUNT_EMAIL && !auth.currentUser?.email) {
      secureStorage.removeItem('hero_secret_email');
    }

    setGodModeEnabled(false);
    setBypassRateLimits(false);
    setBypassDoseLimits(false);
    setIsGodModeModalOpen(false);
    setIsSecretConsoleOpen(false);
    setSettingsTab('general');
    setActiveTab('hero');

    setIsOnboarded(true);
    setShowHeroSwitcherModal(false);
    setAchievementRefreshNonce((prev) => prev + 1);

    if (!options?.isExitReturn) {
      setToastMessage(
        language === 'ar'
          ? `✨ تم التبديل بنجاح إلى ملف البطل: ${targetHero.name}!`
          : `✨ Switched successfully to Hero profile: ${targetHero.name}!`
      );
    }
  };

  const handleExitAddHero = () => {
    const latestHeroes = heroesList.length > 0 ? heroesList : getStoredHeroes();
    if (latestHeroes.length === 0) return;

    const targetHero =
      latestHeroes.find(h => h.id === returnToHeroIdRef.current) ||
      latestHeroes.find(h => h.id === getActiveHeroId()) ||
      latestHeroes[0];

    returnToHeroIdRef.current = null;
    if (targetHero) {
      handleSelectHeroProfile(targetHero.id, { isExitReturn: true });
      setToastMessage(
        language === 'ar'
          ? `تم الرجوع إلى حساب البطل: ${targetHero.name}`
          : `Returned to hero account: ${targetHero.name}`
      );
    }
  };

  const handleDeleteHeroProfile = (targetHeroId: string) => {
    resetAchievementsInStorage(targetHeroId);
    secureStorage.removeItem(`hero_achievements_celebrated_ids_v1_${targetHeroId}`);
    secureStorage.removeItem(`hero_achievements_celebrated_ids_v2_${targetHeroId}`);
    delete prevUnlockedByHeroRef.current[targetHeroId];
    bootBaselinedHeroRef.current.delete(targetHeroId);
    secureStorage.removeItem(`hero_readings_${targetHeroId}`);
    secureStorage.removeItem(`hero_auto_backups_${targetHeroId}`);

    const updatedList = heroesList.filter(h => h.id !== targetHeroId);
    setHeroesList(updatedList);
    saveStoredHeroes(updatedList);

    if (updatedList.length === 0) {
      clearLegacyFlatHeroKeys();
      secureStorage.removeItem('family_active_hero_id');
      secureStorage.removeItem('hero_active_id');
      secureStorage.removeItem('hero_onboarded');
      secureStorage.removeItem('hero_name');
      secureStorage.removeItem('hero_child_name');
      secureStorage.removeItem('hero_age');
      secureStorage.removeItem('hero_gender');
      secureStorage.removeItem('hero_weight');
      secureStorage.removeItem('hero_image');
      secureStorage.removeItem('hero_birth_year');
      secureStorage.removeItem('hero_birth_month');
      secureStorage.removeItem('hero_birth_day');
      secureStorage.setItem('hero_test_account_added_v1', 'true');

      returnToHeroIdRef.current = null;
      setActiveHeroIdState(null);
      setUserName('');
      setUserAge('');
      setUserGender('male');
      setUserWeight('');
      setUserImage(null);
      setBirthYear('');
      setBirthMonth('');
      setBirthDay('');
      setLastCelebratedYear(undefined);
      setMaxDailyDose('');
      setDegludecTime('22:00');
      setDiabetesStartDate('');
      setEmergencyPhones([]);
      setAllergies('');
      setChildHeight('');
      setChildHeartStatus('pending');
      setChildStomachStatus('pending');
      setChildPhysicalNotes('');
      setHistory([]);
      setDailyReadings([]);
      setUserFoods([]);
      setAutoBackups([]);
      setHeroAchievementFlags({});
      setCelebrationQueue([]);
      setCurrentMealItems([]);
      prevReadingsLengthRef.current = 0;
      wasInitiallyOnboardedRef.current = false;
      setGodModeEnabled(false);
      setBypassRateLimits(false);
      setBypassDoseLimits(false);
      setIsGodModeModalOpen(false);
      setIsSecretConsoleOpen(false);
      setShowHeroSwitcherModal(false);
      setIsOnboarded(false);

      setToastMessage(
        language === 'ar'
          ? 'تم حذف الحساب بنجاح. يمكنك البدء بإنشاء بطل جديد الآن.'
          : 'Account deleted. You can set up a new hero account now.'
      );
      return;
    }

    if (activeHeroId === targetHeroId || returnToHeroIdRef.current === targetHeroId) {
      const remaining = updatedList[0];
      returnToHeroIdRef.current = remaining.id;
      handleSelectHeroProfile(remaining.id, { isExitReturn: true });
      setToastMessage(
        language === 'ar'
          ? `تم حذف الحساب والانتقال إلى: ${remaining.name}`
          : `Account deleted. Switched to: ${remaining.name}`
      );
    } else {
      setToastMessage(
        language === 'ar' ? 'تم حذف ملف البطل بنجاح.' : 'Hero profile deleted successfully.'
      );
    }
  };

  const handleOnboarding = () => {
    if (userName.trim() && userAge !== '') {
      const isFreshHero = !activeHeroId || !heroesList.some(h => h.id === activeHeroId);
      const heroIdToUse = activeHeroId || ('hero_' + Date.now());
      const initialFlags: HeroAchievementFlags = isFreshHero ? {} : heroAchievementFlags;
      const initialBackups = isFreshHero ? [] : autoBackups;

      if (isFreshHero) {
        resetAchievementsInStorage(heroIdToUse);
        bootBaselinedHeroRef.current.add(heroIdToUse);
        delete prevUnlockedByHeroRef.current[heroIdToUse];
        setHeroAchievementFlags({});
        setAutoBackups([]);
      }

      const freshEval = evaluateAchievements({
        userName: userName.trim(),
        userAge,
        userImage,
        history,
        dailyReadings,
        emergencyPhones,
        allergies,
        childHeight,
        childHeartStatus,
        childStomachStatus,
        userFoods,
        createdAt: Date.now(),
        visitedStoryTime: Boolean(initialFlags.visitedStory),
        hasExportedReport: Boolean(initialFlags.hasExportedReport),
        hasDriveBackup: Boolean(initialFlags.hasDriveBackup),
        birthdayPartyOpened: Boolean(initialFlags.birthdayCelebrated),
        isSubscriber: Boolean(initialFlags.isSubscriber),
        checkupStar: Boolean(initialFlags.checkupStar),
        hitSteps: Boolean(initialFlags.hitSteps),
        godModeUnlockedAll: Boolean(initialFlags.godModeUnlockedAll),
        manualOverrides: initialFlags.manualUnlockedMap || {},
        strictIsolation: true,
      });
      const initialUnlocked = ACHIEVEMENTS_LIST.filter((a) => freshEval.unlocked[a.id]).map((a) => a.id);

      const newProfile: HeroProfile = {
        id: heroIdToUse,
        name: userName.trim(),
        age: userAge,
        gender: userGender,
        weight: userWeight,
        image: userImage,
        birthYear,
        birthMonth,
        birthDay,
        lastCelebratedYear,
        breakfastIc,
        lunchIc,
        dinnerIc,
        snackIc,
        icRatio,
        isfFactor,
        maxDailyDose,
        degludecTime,
        diabetesStartDate,
        emergencyPhones,
        allergies,
        childHeight,
        childHeartStatus,
        childStomachStatus,
        childPhysicalNotes,
        history,
        dailyReadings,
        userFoods,
        autoBackups: initialBackups,
        achievementFlags: initialFlags,
        unlockedAchievements: initialUnlocked,
        createdAt: Date.now()
      };

      let updatedHeroes: HeroProfile[];
      if (heroesList.some(h => h.id === heroIdToUse)) {
        updatedHeroes = heroesList.map(h => h.id === heroIdToUse ? newProfile : h);
      } else {
        updatedHeroes = [...heroesList, newProfile];
      }

      setHeroesList(updatedHeroes);
      saveStoredHeroes(updatedHeroes);
      setActiveHeroIdState(heroIdToUse);
      setActiveHeroId(heroIdToUse);
      prevReadingsLengthRef.current = dailyReadings.length;

      secureStorage.setItem('hero_name', userName);
      secureStorage.setItem('hero_age', userAge.toString());
      secureStorage.setItem('hero_gender', userGender);
      if (birthYear !== '') secureStorage.setItem('hero_birth_year', birthYear.toString());
      if (birthMonth !== '') secureStorage.setItem('hero_birth_month', birthMonth.toString());
      if (birthDay !== '') secureStorage.setItem('hero_birth_day', birthDay.toString());
      if (userWeight !== '') secureStorage.setItem('hero_weight', userWeight.toString());
      if (userImage) secureStorage.setItem('hero_image', userImage);
      
      returnToHeroIdRef.current = null;
      setIsOnboarded(true);
      setActiveTab('hero');
      secureStorage.setItem('hero_onboarded', 'true');
      setAchievementRefreshNonce((prev) => prev + 1);

      const matchesSecretOnSave =
        normalizeDigits(userName).toLowerCase() === 'meleshbinydemo2011814' &&
        Number(normalizeDigits(birthDay)) === 14 &&
        Number(normalizeDigits(birthMonth)) === 8 &&
        Number(normalizeDigits(birthYear)) === 2011 &&
        Number(normalizeDigits(userWeight)) === 60;

      setToastMessage(
        matchesSecretOnSave
          ? (language === 'ar'
              ? '🔓 تم حفظ البطل وتفعيل وضع المطور الخارق والاختبار السري بنجاح!'
              : '🔓 Hero saved and Secret Developer & God Mode unlocked!')
          : (language === 'ar'
              ? `🎉 تم حفظ وتفعيل ملف البطل ${userName} بنجاح!`
              : `🎉 Hero profile ${userName} saved and activated successfully!`)
      );

      if (Number(userAge) < 15) {
        setShowChildHealthModal(true);
      } else if (secureStorage.getItem('hero_tour_completed_v1') !== 'true') {
        setShowTourGuide(true);
      }
    }
  };

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (event) => {
        const img = new Image();
        img.onload = () => {
          const canvas = document.createElement('canvas');
          const maxDim = 256;
          let width = img.width;
          let height = img.height;
          if (width > height) {
            if (width > maxDim) {
              height = Math.round((height * maxDim) / width);
              width = maxDim;
            }
          } else {
            if (height > maxDim) {
              width = Math.round((width * maxDim) / height);
              height = maxDim;
            }
          }
          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext('2d');
          if (ctx) {
            ctx.drawImage(img, 0, 0, width, height);
            const compressedBase64 = canvas.toDataURL('image/jpeg', 0.75);
            setUserImage(compressedBase64);
          } else {
            setUserImage(event.target?.result as string);
          }
        };
        img.src = event.target?.result as string;
      };
      reader.readAsDataURL(file);
    }
  };

  const addFoodToMeal = (name: string, carbsPer100g: number, unit: string = "100g", weight: number = 100) => {
    if (!name || !name.trim() || typeof carbsPer100g !== 'number' || isNaN(carbsPer100g) || carbsPer100g <= 0) {
      const notFoundMsg = language === 'ar' ? "عذراً، لم نتمكن من العثور على طعامك." : "Sorry, we can't find your food.";
      alert(notFoundMsg);
      showToast(notFoundMsg);
      return;
    }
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
    triggerImpactMedium();
    triggerNotificationSuccess();
  };

  /**
   * Prompts the user with a popup asking "كم ستأكل؟ / How much will you eat?"
   * before adding the item to the meal calculator.
   */
  const handlePromptFoodPortion = useCallback((name: string, carbsPer100g: number, unit: string = "100g", defaultWeight: number = 100) => {
    if (!name || !name.trim() || typeof carbsPer100g !== 'number' || isNaN(carbsPer100g) || carbsPer100g <= 0) {
      const notFoundMsg = language === 'ar' ? "عذراً، لم نتمكن من العثور على طعامك." : "Sorry, we can't find your food.";
      alert(notFoundMsg);
      showToast(notFoundMsg);
      return;
    }
    setPortionModalFood({ name, carbsPer100g, unit, defaultWeight });
    setIsPortionModalOpen(true);
    triggerImpactLight();
  }, [language, showToast]);

  const handleConfirmPortion = useCallback((weight: number) => {
    if (!portionModalFood) return;
    addFoodToMeal(portionModalFood.name, portionModalFood.carbsPer100g, portionModalFood.unit, weight);
    setIsPortionModalOpen(false);
    setPortionModalFood(null);
  }, [portionModalFood]);

  const updateItemWeight = useCallback((id: string, weight: number) => {
    setCurrentMealItems(prev => prev.map(item => item.id === id ? { ...item, weight } : item));
    triggerImpactLight();
  }, []);

  const updateItemCarbs = useCallback((id: string, carbsPer100g: number) => {
    setCurrentMealItems(prev => prev.map(item => item.id === id ? { ...item, carbsPer100g } : item));
    triggerImpactLight();
  }, []);

  const removeFoodFromMeal = useCallback((id: string) => {
    setCurrentMealItems(prev => prev.filter(item => item.id !== id));
    triggerImpactLight();
  }, []);

  const addFoodToUserDb = (name: string, carbs: number, unit: string = "100g") => {
    if (!name || !name.trim()) return;
    const exists = [...foodDatabase, ...userFoods].some(
      f => f.name.toLowerCase() === name.toLowerCase()
    );
    if (!exists) {
      setUserFoods(prev => [...prev, { name, carbs, unit }]);
    }

    // Save to dynamic user offline foods list for offline search integration
    try {
      const list = secureStorage.getJson("hero_user_offline_foods", []);
      const offlineExists = Array.isArray(list) && list.some((item: any) => 
        (item.nameAr && item.nameAr.toLowerCase() === name.toLowerCase()) || 
        (item.nameEn && item.nameEn.toLowerCase() === name.toLowerCase())
      );
      if (!offlineExists) {
        const updatedList = Array.isArray(list) ? [...list] : [];
        updatedList.push({
          nameAr: name,
          nameEn: name,
          carbs: carbs,
          unit: unit
        });
        secureStorage.setItem("hero_user_offline_foods", updatedList);
      }
    } catch (e) {
      console.warn("Error saving to offline food db:", e);
    }

    // Sync to Python Backend API
    try {
      const payload = {
        name_en: language === 'en' ? name : "",
        name_ar: language === 'ar' ? name : "",
        carbs: carbs,
        category_en: "User Added",
        category_ar: "مضاف من المستخدم",
        serving_description: unit
      };

      sendEncryptedApiCall('PY_FOODS_LIST', payload)
        .then(data => console.log("Synced to Python API via Encrypted Tunnel:", data))
        .catch(e => console.warn("Encrypted Python API sync notice:", e));
    } catch(e) {
      console.warn("Error setting up python api sync", e);
    }
  };

  // Rate limiting for AI search (1 request per 20 seconds)
  const lastAiSearchTimeRef = useRef<number>(0);
  const [aiCooldown, setAiCooldown] = useState<number>(0);

  useEffect(() => {
    if (aiCooldown <= 0) return;
    const timer = setInterval(() => {
      setAiCooldown((prev) => {
        if (prev <= 1) {
          clearInterval(timer);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [aiCooldown]);

  const checkAiRateLimit = (): boolean => {
    if (isSecretTestMode && godModeEnabled && bypassRateLimits) {
      return true; // Only active test-mode + God Mode profile can bypass rate limit
    }
    const now = Date.now();
    const timeSinceLast = now - lastAiSearchTimeRef.current;
    const RATE_LIMIT_MS = 20000; // 20 seconds

    if (lastAiSearchTimeRef.current > 0 && timeSinceLast < RATE_LIMIT_MS) {
      const remainingSeconds = Math.ceil((RATE_LIMIT_MS - timeSinceLast) / 1000);
      setAiCooldown(remainingSeconds);
      showToast(
        language === 'ar'
          ? `⏳ يرجى الانتظار ${remainingSeconds} ثانية قبل البحث مجدداً بالذكاء الاصطناعي (طلب واحد كل 20 ثانية)`
          : `⏳ Please wait ${remainingSeconds}s before making another AI search request (1 request / 20s)`
      );
      return false;
    }

    lastAiSearchTimeRef.current = now;
    setAiCooldown(20);
    return true;
  };

  /**
   * AI SEARCH HANDLER (GEMINI-BASED)
   * This function interacts with Gemini model first to estimate nutrition using LLM insights.
   * 
   * FALLBACK RULE: If Gemini estimation returns null, throws an error, or if there is no active internet connection,
   * we automatically query the local `offlineFoodDatabase` (loaded from `offline-db-food.ts`) as fallback.
   * 
   * @param query - Optional custom search string (defaults to state search query).
   */
  const handleAiSearch = async (query?: string) => {
    const searchStr = typeof query === 'string' ? query : searchQuery;
    if (!searchStr.trim()) return;

    if (!checkAiRateLimit()) return;

    setIsAiLoading(true);
    let result = null;

    try {
      result = await estimateCarbs(searchStr);
    } catch (e) {
      console.warn("Gemini AI Search failed or offline, falling back to local database...", e);
    }
    
    if (!isMounted.current) return;
    setIsAiLoading(false);

    if (result && result.foodName && result.foodName.trim() && typeof result.carbs === 'number' && !isNaN(result.carbs) && result.carbs > 0) {
      // Success path - AI calculated carbs correctly. Populate inputs or add directly.
      if (showCustomForm) {
        setCustomName(result.foodName);
        setCustomCarbs(result.carbs);
      } else {
        addFoodToUserDb(result.foodName, result.carbs, result.unit);
        handlePromptFoodPortion(result.foodName, result.carbs, result.unit);
      }
    } else {
      // FALLBACK PATH: Retrieve the local offline database matching result(s).
      const bestMatch = await fallbackLocalSearch(searchStr);
      if (bestMatch && bestMatch.name && bestMatch.name.trim() && typeof bestMatch.carbs === 'number' && !isNaN(bestMatch.carbs) && bestMatch.carbs > 0) {
        addFoodToUserDb(bestMatch.name, bestMatch.carbs, bestMatch.unit);
        if (showCustomForm) {
          setCustomName(bestMatch.name);
          setCustomCarbs(bestMatch.carbs);
        } else {
          handlePromptFoodPortion(bestMatch.name, bestMatch.carbs, bestMatch.unit);
        }
        alert(
          language === 'ar'
            ? `تم العثور على طعام مطابق في قاعدة البيانات الملحقة: "${bestMatch.name}" (${bestMatch.carbs} جم كارب) وتمت إضافته!`
            : `Found offline match in backup database: "${bestMatch.name}" (${bestMatch.carbs}g carbs) and added it!`
        );
      } else {
        const notFoundMsg = language === 'ar' ? "عذراً، لم نتمكن من العثور على طعامك." : "Sorry, we can't find your food.";
        alert(notFoundMsg);
        showToast(notFoundMsg);
      }
    }
  };

  const fallbackLocalSearch = async (query: string) => {
    const q = query.toLowerCase().trim();
    if (!q) return null;
    // 1. Search local memory databases (foodDatabase + userFoods)
    const localMatch = [...foodDatabase, ...userFoods].find(
      f => f.name.toLowerCase().includes(q) && typeof f.carbs === 'number' && f.carbs > 0
    );
    if (localMatch) {
      return {
        name: localMatch.name,
        carbs: localMatch.carbs,
        unit: localMatch.unit
      };
    }
    // 2. Search offline db file
    const offlineMatches = searchOfflineDb(query);
    const validOffline = offlineMatches.find(m => typeof m.carbs === 'number' && m.carbs > 0);
    if (validOffline) {
      return {
        name: language === 'ar' ? validOffline.nameAr : validOffline.nameEn,
        carbs: validOffline.carbs,
        unit: language === 'ar' ? validOffline.unit : '100g'
      };
    }
    return null;
  };

  /**
   * Continuous speech recognition handler for search bar input
   */
  const handleSpeechToSearchQuery = () => {
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRecognition) {
      alert(language === 'ar' ? 'خاصية التعرف على الصوت غير مدعومة في متصفحك' : 'Speech recognition is not supported in your browser');
      return;
    }

    if (isSearchMicListening && searchMicRef.current) {
      try { searchMicRef.current.stop(); } catch (e) {}
      setIsSearchMicListening(false);
      return;
    }

    try {
      const rec = new SpeechRecognition();
      rec.continuous = true;
      rec.interimResults = true;
      rec.lang = language === 'ar' ? 'ar-SA' : 'en-US';

      rec.onstart = () => {
        setIsSearchMicListening(true);
      };

      rec.onresult = (event: any) => {
        let text = '';
        for (let i = 0; i < event.results.length; ++i) {
          text += event.results[i][0].transcript;
        }
        setSearchQuery(text);
      };

      rec.onerror = (err: any) => {
        const errType = err?.error;
        if (errType !== 'no-speech' && errType !== 'aborted') {
          console.log('Speech search status:', errType || 'ended');
        }
        setIsSearchMicListening(false);
      };

      rec.onend = () => {
        setIsSearchMicListening(false);
      };

      rec.start();
      searchMicRef.current = rec;
    } catch (e) {
      console.warn('Could not start mic:', e);
      setIsSearchMicListening(false);
    }
  };

  /**
   * SUPER UNIFIED BRAIN SELECTION & FALLBACK SYSTEM
   * Connects all AI APIs into a single high-priority client-side & server-side flow.
   * Priority: MongoDB Atlas Backend / Server -> Pure Client-side Cascade (Registered DB -> Gemini Direct -> Offline DB)
   */
  const handleUnifiedSearch = async (query?: string) => {
    const searchStr = (typeof query === 'string' ? query : searchQuery).trim();
    if (!searchStr) return;

    if (!checkAiRateLimit()) return;

    setIsUnifiedLoading(true);
    setUnifiedStatusMessage(null);

    try {
      const response = await unifiedAiSearch(searchStr, language);

      if (
        !response || 
        !response.result || 
        !response.result.foodName || 
        !response.result.foodName.trim() || 
        typeof response.result.carbs !== 'number' || 
        isNaN(response.result.carbs) || 
        response.result.carbs <= 0
      ) {
        throw new Error("NOT_FOUND");
      }

      if (response.bulkMatches && response.bulkMatches.length > 0) {
        response.bulkMatches.forEach((m: any) => {
          const mappedName = language === 'ar' ? m.nameAr : m.nameEn;
          if (typeof m.carbs === 'number' && m.carbs > 0) {
            addFoodToUserDb(mappedName, m.carbs, language === 'ar' ? m.unit : '100g');
          }
        });
      }

      if (!response.isServer) {
        addFoodToUserDb(response.result.foodName, response.result.carbs, response.result.unit);
      }

      if (showCustomForm) {
        setCustomName(response.result.foodName);
        setCustomCarbs(response.result.carbs);
      } else {
        handlePromptFoodPortion(response.result.foodName, response.result.carbs, response.result.unit);
      }

      setUnifiedStatusMessage({
        system: response.system,
        source: response.source,
        cached: response.cached
      });

      const arabicOriginText: Record<string, string> = {
        "database": "قاعدة بيانات السحابية (MongoDB - تواصل مباشر)",
        "gemini-direct": "نموذج الذكاء الاصطناعي المباشر (Gemini Brain)",
        "offline-db": "قاعدة البيانات الاحتياطية المحلية",
        "semantic-ai": "بحث دلالي ذكي مدعوم بالذكاء الاصطناعي (Gemini)",
        "py-api": "المحرك الذكي المخصص (Python AI API)"
      };
      
      const translatedSource = arabicOriginText[response.source] || response.system;

      showToast(
        language === 'ar'
          ? `${response.cached ? '⚡ من الذاكرة المخزنة: ' : 'تم بنجاح تحديث البيانات عبر: '}${translatedSource}`
          : `${response.cached ? '⚡ Cached Result: ' : 'Metrics successfully compiled via: '}${response.system}`
      );
    } catch (globalError) {
      console.warn("Unified search query not found or failed, checking fallback local DB...", globalError);
      
      // FALLBACK PATH: Query the local foodDatabase & offline database file if Unified Search fails
      try {
        const bestMatch = await fallbackLocalSearch(searchStr);
        if (bestMatch && bestMatch.name && bestMatch.name.trim() && typeof bestMatch.carbs === 'number' && !isNaN(bestMatch.carbs) && bestMatch.carbs > 0) {
          addFoodToUserDb(bestMatch.name, bestMatch.carbs, bestMatch.unit);
          if (showCustomForm) {
            setCustomName(bestMatch.name);
            setCustomCarbs(bestMatch.carbs);
          } else {
            handlePromptFoodPortion(bestMatch.name, bestMatch.carbs, bestMatch.unit);
          }
          alert(
            language === 'ar'
              ? `تم العثور على طعام مطابق في قاعدة البيانات الملحقة: "${bestMatch.name}" (${bestMatch.carbs} جم كارب) وتمت إضافته!`
              : `Found offline match in backup database: "${bestMatch.name}" (${bestMatch.carbs}g carbs) and added it!`
          );
        } else {
          const notFoundMsg = language === 'ar' ? "عذراً، لم نتمكن من العثور على طعامك." : "Sorry, we can't find your food.";
          alert(notFoundMsg);
          showToast(notFoundMsg);
        }
      } catch (fallbackError) {
        const notFoundMsg = language === 'ar' ? "عذراً، لم نتمكن من العثور على طعامك." : "Sorry, we can't find your food.";
        alert(notFoundMsg);
        showToast(notFoundMsg);
      }
    } finally {
      setIsUnifiedLoading(false);
    }
  };



  const saveToHistory = () => {
    if (totalCarbs === 0) return;

    // Dose limit check (only bypassed when exact secret Test Mode + God Mode + bypassDoseLimits are active)
    const effectiveMaxDose = maxDailyDose !== '' 
      ? Number(maxDailyDose) 
      : (userWeight !== '' ? Number(userWeight) * 0.5 : (userAge !== '' && Number(userAge) < 12 ? 20 : 40));
    const canBypassDoseLimit = isSecretTestMode && godModeEnabled && bypassDoseLimits;

    if (!canBypassDoseLimit && (totalInsulinToday + insulinDose) > effectiveMaxDose) {
      if (!isDoseWarning) {
        setIsDoseWarning(true);
        return;
      }
    }

    const newEntry: HistoryEntry = {
      id: Date.now().toString(),
      date: pendingMealTimestamp || new Date().toISOString(),
      meal,
      mealTiming,
      icRatioUsed: currentMealIc,
      carbs: totalCarbs,
      insulin: insulinDose,
      items: [...currentMealItems]
    };

    // Auto log blood sugar reading if provided
    if (typeof mgDl === 'number' && mgDl > 0) {
      let mealKey: DailyMealField = 'beforeBreakfast';
      if (meal === 'breakfast') mealKey = mealTiming === 'before' ? 'beforeBreakfast' : 'afterBreakfast2h';
      else if (meal === 'lunch') mealKey = mealTiming === 'before' ? 'beforeLunch' : 'afterLunch2h';
      else if (meal === 'dinner') mealKey = mealTiming === 'before' ? 'beforeDinner' : 'afterDinner2h';
      else if (meal === 'snack') mealKey = mealTiming === 'before' ? 'beforeBed' : 'duringSleep';
      
      addReadingToLog(mealKey);
    }

    const updatedHistory = [newEntry, ...history];
    setHistory(updatedHistory);
    secureStorage.setItem('hero_history', JSON.stringify(updatedHistory));
    setCurrentMealItems([]);
    setPendingMealTimestamp(null);
    setIsDoseWarning(false);
    triggerNotificationSuccess();
    showToast(language === 'ar' ? 'تم حفظ سجل الوجبة والأنسولين بنجاح! 🎯' : 'Meal and insulin logged successfully! 🎯');
  };

  const deleteHistoryItem = (id: string) => {
    const updatedHistory = history.filter(item => item.id !== id);
    setHistory(updatedHistory);
    secureStorage.setItem('hero_history', JSON.stringify(updatedHistory));
  };

  const addCustomFood = (name: string, carbs: number, unit: string = "100g") => {
    const newFood: FoodItem = { name, carbs, unit };
    setUserFoods([...userFoods, newFood]);
    addFoodToMeal(name, carbs, unit);
  };

  const addDailyReading = () => {
    const targetDate = logDateFilter || getLocalYMD();
    
    // Check if targetDate already exists
    if (dailyReadings.some(r => r.date === targetDate)) {
      alert(language === 'ar' ? 'يوجد سجل لهذا التاريخ بالفعل!' : 'A record for this date already exists!');
      return;
    }

    const newId = Date.now().toString();
    const newReading: DailyReading = {
      id: newId,
      date: targetDate,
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
    setHighlightedReadingId(newId);
    setTimeout(() => setHighlightedReadingId(null), 3000);
  };

  const updateDailyReading = (id: string, field: keyof DailyReading, value: string) => {
    setDailyReadings(dailyReadings.map(r => r.id === id ? { ...r, [field]: value } : r));
  };

  const updateExtraReading = (dayId: string, extraId: string, value: string) => {
    setDailyReadings(dailyReadings.map(r => {
      if (r.id === dayId && r.extraReadings) {
        return {
          ...r,
          extraReadings: r.extraReadings.map(ex => ex.id === extraId ? { ...ex, mgdl: value } : ex)
        };
      }
      return r;
    }));
  };

  const deleteExtraReading = (dayId: string, extraId: string) => {
    setDailyReadings(dailyReadings.map(r => {
      if (r.id === dayId && r.extraReadings) {
        return {
          ...r,
          extraReadings: r.extraReadings.filter(ex => ex.id !== extraId)
        };
      }
      return r;
    }));
  };

  const deleteDailyReading = (id: string) => {
    setDailyReadings(dailyReadings.filter(r => r.id !== id));
  };

  const getIntervalKey = (timeStr: string): string => {
    const [h] = timeStr.split(':').map(Number);
    if (h >= 0 && h < 4) return 'duringSleep';
    if (h >= 4 && h < 9) return 'beforeBreakfast';
    if (h >= 9 && h < 12) return 'afterBreakfast2h';
    if (h >= 12 && h < 14) return 'beforeLunch';
    if (h >= 14 && h < 17) return 'afterLunch2h';
    if (h >= 17 && h < 20) return 'beforeDinner';
    if (h >= 20 && h < 22) return 'afterDinner2h';
    return 'beforeBed';
  };

  const filteredFoods = useMemo(() => {
    const q = searchQuery.toLowerCase();
    if (!q) return [];
    return [...foodDatabase, ...userFoods].filter(food =>
      food.name.toLowerCase().includes(q)
    );
  }, [userFoods, searchQuery]);

  const graphData = useMemo(() => {
    let cutoff = new Date();
    let endCutoff = new Date();
    cutoff.setHours(0, 0, 0, 0);
    endCutoff.setHours(23, 59, 59, 999);
    
    if (graphFilter === 'day') {
      if (logDateFilter) {
        const [y, m, day] = logDateFilter.split('T')[0].split('-');
        cutoff = new Date(parseInt(y), parseInt(m)-1, parseInt(day));
        endCutoff = new Date(parseInt(y), parseInt(m)-1, parseInt(day), 23, 59, 59, 999);
      }
    } else if (graphFilter === 'week') {
      cutoff.setDate(cutoff.getDate() - 7);
      endCutoff.setFullYear(2100);
    } else if (graphFilter === 'month') {
      cutoff.setMonth(cutoff.getMonth() - 1);
      endCutoff.setFullYear(2100);
    } else if (graphFilter === '3months') {
      cutoff.setMonth(cutoff.getMonth() - 3);
      endCutoff.setFullYear(2100);
    } else if (graphFilter === 'all') {
      cutoff.setFullYear(2000);
      endCutoff.setFullYear(2100);
    }

    let flatData: { date: Date; value: number; label: string }[] = [];
    
    dailyReadings.forEach(reading => {
      let d: Date;
      if (reading.date && reading.date.includes('-')) {
        const [y, m, day] = reading.date.split('T')[0].split('-');
        d = new Date(parseInt(y), parseInt(m)-1, parseInt(day));
      } else {
        d = new Date(reading.date);
      }
      
      if (isNaN(d.getTime())) d = new Date(parseInt(reading.id));
      if (isNaN(d.getTime())) return;
      if (d < cutoff || d > endCutoff) return;
      
      const addPoint = (valStr: string, label: string, hrOffset: number) => {
        const val = parseInt(valStr);
        if (!isNaN(val)) {
          const ptTime = new Date(d);
          ptTime.setHours(hrOffset);
          flatData.push({ date: ptTime, value: val, label });
        }
      };
      addPoint(reading.beforeBreakfast, language === 'ar' ? 'قبل الإفطار' : 'Before Breakfast', 8);
      addPoint(reading.afterBreakfast2h, language === 'ar' ? 'بعد الإفطار' : 'After Breakfast', 10);
      addPoint(reading.beforeLunch, language === 'ar' ? 'قبل الغداء' : 'Before Lunch', 13);
      addPoint(reading.afterLunch2h, language === 'ar' ? 'بعد الغداء' : 'After Lunch', 15);
      addPoint(reading.beforeDinner, language === 'ar' ? 'قبل العشاء' : 'Before Dinner', 19);
      addPoint(reading.afterDinner2h, language === 'ar' ? 'بعد العشاء' : 'After Dinner', 21);
      addPoint(reading.beforeBed, language === 'ar' ? 'قبل النوم' : 'Before Bed', 23);
      addPoint(reading.duringSleep, language === 'ar' ? 'أثناء النوم' : 'During Sleep', 3);

      if (reading.extraReadings) {
        reading.extraReadings.forEach(ex => {
          const val = parseInt(ex.mgdl);
          if (!isNaN(val)) {
            const ptTime = new Date(d);
            const [h, m] = ex.time.split(':').map(Number);
            ptTime.setHours(h || 12, m || 0);
            flatData.push({ date: ptTime, value: val, label: ex.label || (language === 'ar' ? 'إضافي' : 'Extra') });
          }
        });
      }
    });

    flatData = flatData.sort((a,b) => a.date.getTime() - b.date.getTime());
    
    return flatData.map(d => ({
      timeStr: d.date.toLocaleDateString() + ' ' + d.date.toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'}),
      value: d.value,
      label: d.label
    }));
  }, [dailyReadings, graphFilter, logDateFilter, language]);

  const graphStats = useMemo(() => {
    if (graphData.length === 0) return { avg: 0, count: 0, status: language === 'ar' ? 'لا توجد بيانات' : 'No Data' };
    const avg = Math.round(graphData.reduce((a,b) => a+b.value, 0) / graphData.length);
    let status = '';
    if (avg < 60) status = language === 'ar' ? 'انخفاض حاد' : 'Severe Low';
    else if (avg <= 90) status = language === 'ar' ? 'منخفض' : 'Low';
    else if (avg <= 140) status = language === 'ar' ? 'نسبة مثالية' : 'Ideal Ratio';
    else if (avg <= 180) status = language === 'ar' ? 'جيد' : 'Good';
    else if (avg <= 230) status = language === 'ar' ? 'مرتفع متوسط' : 'Mid High';
    else status = language === 'ar' ? 'مرتفع حاد' : 'Severe High';
    
    return { avg, count: graphData.length, status };
  }, [graphData, language]);

  const { highSugarCount, lowSugarCount } = useMemo(() => {
    let high = 0;
    let low = 0;
    dailyReadings.forEach(r => {
      const values = [
        r.beforeBreakfast, r.afterBreakfast2h, r.beforeLunch, r.afterLunch2h,
        r.beforeDinner, r.afterDinner2h, r.beforeBed, r.duringSleep,
        ...(r.extraReadings?.map(ex => ex.mgdl) || [])
      ].filter(v => v !== '');
      for (const v of values) {
        const n = Number(v);
        if (n >= highSugarThreshold) high++;
        if (n <= lowSugarThreshold) low++;
      }
    });
    return { highSugarCount: high, lowSugarCount: low };
  }, [dailyReadings, highSugarThreshold, lowSugarThreshold]);

  const handlePullRefresh = useCallback(async () => {
    await performCloudSync(true, false);
    setAchievementRefreshNonce(prev => prev + 1);
    showToast(language === 'ar' ? 'تم تحديث البيانات والمزامنة بنجاح ✨' : 'Data synced & refreshed ✨');
  }, [language, showToast]);

  if (!isOnboarded) {
    const hasExistingAccount = heroesList.length > 0;
    return (
      <main id="main-content" tabIndex={-1} className="min-h-[100dvh] bg-[#f0f2f5] flex items-center justify-center p-6 font-sans outline-none" dir={isRtl ? "rtl" : "ltr"}>
        <motion.div 
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          className="neumorphic-card w-full max-w-md p-8 text-center space-y-8 relative"
        >
          {hasExistingAccount && (
            <div className="flex items-center justify-between gap-2 pb-2 border-b border-gray-200/70">
              <span className="inline-flex items-center gap-1.5 text-xs font-black text-emerald-700 bg-emerald-50 px-3 py-1.5 rounded-full border border-emerald-200/80">
                <UserPlus size={14} />
                <span>{language === 'ar' ? 'إضافة بطل جديد' : 'Add New Account'}</span>
              </span>
              <button
                type="button"
                onClick={handleExitAddHero}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white hover:bg-red-50 text-gray-700 hover:text-red-600 border border-gray-200 hover:border-red-200 text-xs font-black shadow-sm transition-all active:scale-95 cursor-pointer"
                title={language === 'ar' ? 'الخروج من شاشة الإضافة والعودة لحسابك' : 'Exit this screen and return to your account'}
                aria-label={language === 'ar' ? 'خروج من شاشة إضافة الحساب' : 'Exit add account screen'}
              >
                <X size={15} />
                <span>{language === 'ar' ? 'خروج' : 'Exit'}</span>
              </button>
            </div>
          )}

          <div className="space-y-3">
            <h1 className="text-3xl font-black text-emerald-700">{t.onboardingTitle}</h1>
            <p className="text-gray-600 font-medium">{t.onboardingDesc}</p>
            <button
              type="button"
              onClick={() => setShowAuthModal(true)}
              className="w-full min-h-[46px] px-4 py-2.5 rounded-2xl bg-slate-900 text-white hover:bg-slate-800 text-sm font-bold flex items-center justify-center gap-2 shadow-sm transition-colors cursor-pointer"
            >
              <ShieldCheck size={17} className="text-emerald-400 shrink-0" />
              <span>
                {language === 'ar'
                  ? 'تسجيل الدخول / إنشاء حساب (Google · AES-256)'
                  : 'Sign In / Sign Up with Google or Email (AES-256)'}
              </span>
            </button>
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
                <ImageIcon className="w-4 h-4" />
              </div>
            </div>
            <input type="file" ref={fileInputRef} onChange={handleImageUpload} className="hidden" accept="image/*" />
          </div>

          <div className="space-y-6">
            <div className={isRtl ? "text-right" : "text-left"}>
              <label className="text-[11px] font-black text-gray-600 uppercase flex items-center gap-2 px-2 mb-2">
                <User size={12} className="text-emerald-700" />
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

            {/* Gender Selection */}
            <div className={isRtl ? "text-right" : "text-left"}>
              <label className="text-[11px] font-black text-gray-600 uppercase flex items-center gap-2 px-2 mb-2">
                <User size={12} className="text-emerald-700" />
                {language === 'ar' ? 'الجنس (بطل أم بطلة؟)' : 'Gender (Boy or Girl?)'}
              </label>
              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => setUserGender('male')}
                  className={`py-3.5 px-4 rounded-2xl font-bold flex items-center justify-center gap-2 transition-all cursor-pointer ${
                    userGender === 'male' 
                      ? 'bg-gradient-to-r from-blue-500 to-indigo-600 text-white shadow-lg scale-102 border-2 border-blue-400' 
                      : 'neumorphic-flat text-gray-600 hover:bg-gray-100'
                  }`}
                >
                  <span className="text-xl">👦</span>
                  <span>{language === 'ar' ? 'ذكر (بطل 👦)' : 'Male (Boy)'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setUserGender('female')}
                  className={`py-3.5 px-4 rounded-2xl font-bold flex items-center justify-center gap-2 transition-all cursor-pointer ${
                    userGender === 'female' 
                      ? 'bg-gradient-to-r from-pink-500 to-rose-600 text-white shadow-lg scale-102 border-2 border-pink-400' 
                      : 'neumorphic-flat text-gray-600 hover:bg-gray-100'
                  }`}
                >
                  <span className="text-xl">👧</span>
                  <span>{language === 'ar' ? 'أنثى (بطلة 👧)' : 'Female (Girl)'}</span>
                </button>
              </div>
            </div>

            {/* Birth Date Section */}
            <div className={isRtl ? "text-right" : "text-left"}>
              <label className="text-[11px] font-black text-gray-600 uppercase flex items-center justify-between px-2 mb-2">
                <span className="flex items-center gap-2">
                  <Calendar size={13} className="text-emerald-700" />
                  {language === 'ar' ? 'تاريخ ميلاد البطل (السنة - الشهر - اليوم)' : 'Hero Birth Date (Year - Month - Day)'}
                </span>
                <span className="text-[11px] text-emerald-700 font-extrabold">
                  {language === 'ar' ? 'حساب العمر تلقائياً 🎂' : 'Auto-calculate age 🎂'}
                </span>
              </label>

              <div className="grid grid-cols-3 gap-2.5">
                {/* Year */}
                <div>
                  <span className="text-[11px] text-gray-600 font-bold block mb-1 px-1">
                    {language === 'ar' ? 'السنة' : 'Year'}
                  </span>
                  <select
                    aria-label={language === 'ar' ? 'سنة الميلاد' : 'Birth Year'}
                    value={birthYear}
                    onChange={(e) => setBirthYear(e.target.value === '' ? '' : Number(e.target.value))}
                    className="w-full py-3.5 px-2 rounded-2xl neumorphic-inset border-none outline-none text-xs sm:text-sm font-bold text-center text-gray-800 bg-transparent cursor-pointer"
                  >
                    <option value="">{language === 'ar' ? 'السنة' : 'Year'}</option>
                    {Array.from({ length: 45 }).map((_, i) => {
                      const yr = new Date().getFullYear() - i;
                      return <option key={yr} value={yr}>{yr}</option>;
                    })}
                  </select>
                </div>

                {/* Month */}
                <div>
                  <span className="text-[11px] font-bold text-gray-600 block mb-1 px-1">
                    {language === 'ar' ? 'الشهر' : 'Month'}
                  </span>
                  <select
                    aria-label={language === 'ar' ? 'شهر الميلاد' : 'Birth Month'}
                    value={birthMonth}
                    onChange={(e) => setBirthMonth(e.target.value === '' ? '' : Number(e.target.value))}
                    className="w-full py-3.5 px-2 rounded-2xl neumorphic-inset border-none outline-none text-xs sm:text-sm font-bold text-center text-gray-800 bg-transparent cursor-pointer"
                  >
                    <option value="">{language === 'ar' ? 'الشهر' : 'Month'}</option>
                    {Array.from({ length: 12 }).map((_, i) => (
                      <option key={i + 1} value={i + 1}>
                        {i + 1} {language === 'ar' ? `(${['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'][i]})` : ''}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Day */}
                <div>
                  <span className="text-[11px] font-bold text-gray-600 block mb-1 px-1">
                    {language === 'ar' ? 'اليوم' : 'Day'}
                  </span>
                  <select
                    aria-label={language === 'ar' ? 'يوم الميلاد' : 'Birth Day'}
                    value={birthDay}
                    onChange={(e) => setBirthDay(e.target.value === '' ? '' : Number(e.target.value))}
                    className="w-full py-3.5 px-2 rounded-2xl neumorphic-inset border-none outline-none text-xs sm:text-sm font-bold text-center text-gray-800 bg-transparent cursor-pointer"
                  >
                    <option value="">{language === 'ar' ? 'اليوم' : 'Day'}</option>
                    {Array.from({ length: 31 }).map((_, i) => (
                      <option key={i + 1} value={i + 1}>{i + 1}</option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Calculated Age Card */}
              {birthYear !== '' && birthMonth !== '' && birthDay !== '' && (
                <div className="mt-3 p-3.5 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs font-bold flex items-center justify-between gap-2 shadow-sm animate-fadeIn">
                  <div className="flex items-center gap-2.5">
                    <Cake size={20} className="text-emerald-600 animate-bounce shrink-0" />
                    <div>
                      <p className="text-xs text-emerald-950 font-black">
                        {language === 'ar'
                          ? `العمر المحسوب: ${calculateHeroAgeDetails(birthYear, birthMonth, birthDay)?.formattedTextAr || `${userAge} سنة`}`
                          : `Calculated Age: ${calculateHeroAgeDetails(birthYear, birthMonth, birthDay)?.formattedTextEn || `${userAge} yrs`}`}
                      </p>
                      <p className="text-[10px] text-emerald-700 font-medium">
                        {language === 'ar' ? 'يتم تحديث العمر وحفظ السنوات تلقائياً لعمل حفلة عيد الميلاد لكل سنة جديدة! 🎈' : 'Age updates automatically and celebrates every new hero birthday year! 🎈'}
                      </p>
                    </div>
                  </div>

                  <span className="text-xl shrink-0">🎂🎉</span>
                </div>
              )}
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className={isRtl ? "text-right" : "text-left"}>
                <label className="text-[11px] font-black text-gray-600 uppercase flex items-center gap-2 px-2 mb-2">
                  <Activity size={12} className="text-emerald-700" />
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
                <label className="text-[11px] font-black text-gray-600 uppercase flex items-center gap-2 px-2 mb-2">
                  <Scale size={12} className="text-emerald-700" />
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

            {/* Pediatric Check Warning Banner on Welcome screen if age < 15 */}
            {userAge !== '' && Number(userAge) < 15 && (
              <div className="p-3.5 rounded-2xl bg-amber-50 border-2 border-amber-300 text-amber-900 text-xs font-semibold text-start flex items-start gap-2.5 shadow-sm animate-fadeIn">
                <AlertCircle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
                <div>
                  <p className="font-bold text-amber-900 mb-0.5">
                    {language === 'ar' ? '👦👧 تنبيه خاص بفحوصات الأطفال (تحت 15 سنة)' : '👦👧 Special Pediatric Notice (Under 15)'}
                  </p>
                  <p className="text-[11px] text-amber-800 leading-relaxed">
                    {language === 'ar'
                      ? 'لأن العمر أقل من 15 سنة، سيقوم التطبيق بتنبيهك بانتظام لإجراء فحوصات متابعة نمو القامة (الطول)، الوزن، سلامة القلب، وفحص المعدة (السيلياك).'
                      : 'Since age is under 15, the app will remind you to track height, weight, cardiac safety, and stomach (celiac) health.'}
                  </p>
                </div>
              </div>
            )}

            <div className={isRtl ? "text-right" : "text-left"}>
              <label className="text-[11px] font-black text-gray-600 uppercase flex items-center gap-2 px-2 mb-2">
                <Target size={12} className="text-emerald-700" />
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
                <label className="text-[11px] font-black text-gray-600 uppercase flex items-center gap-2">
                  <Phone size={12} className="text-emerald-700" />
                  {t.emergencyContacts}
                </label>
                <button 
                  type="button"
                  onClick={pickContact}
                  className="p-2 bg-emerald-50 text-emerald-700 rounded-xl hover:bg-emerald-100 transition-all"
                  title={t.importFromContacts}
                  aria-label={t.importFromContacts}
                >
                  <UserPlus size={18} />
                </button>
              </div>
              <div className="space-y-3">
                {emergencyPhones.length === 0 ? (
                  <div className="relative group">
                    <input 
                      type="tel" 
                      value=""
                      onChange={(e) => {
                        if (e.target.value) {
                          const newPhones = [e.target.value];
                          setEmergencyPhones(newPhones);
                          secureStorage.setItem('hero_emergency_phone', JSON.stringify(newPhones));
                          updateActiveHeroInList({ emergencyPhones: newPhones });
                        }
                      }}
                      className="w-full py-4 px-6 rounded-2xl neumorphic-inset border-none outline-none text-lg font-medium text-center text-gray-700"
                      placeholder={language === 'ar' ? 'أدخل رقم الطوارئ (مثال: 01012345678)' : 'Enter emergency phone (e.g. 01012345678)'}
                    />
                  </div>
                ) : (
                  emergencyPhones.map((phone, idx) => (
                    <div key={idx} className="relative group">
                      <input 
                        type="tel" 
                        value={phone}
                        onChange={(e) => {
                          const newPhones = [...emergencyPhones];
                          newPhones[idx] = e.target.value;
                          setEmergencyPhones(newPhones);
                          secureStorage.setItem('hero_emergency_phone', JSON.stringify(newPhones));
                          updateActiveHeroInList({ emergencyPhones: newPhones });
                        }}
                        className="w-full py-4 px-6 rounded-2xl neumorphic-inset border-none outline-none text-lg font-medium text-center text-gray-700"
                        placeholder="000 000 000"
                      />
                      <button 
                        onClick={() => {
                          const newPhones = emergencyPhones.filter((_, i) => i !== idx);
                          setEmergencyPhones(newPhones);
                          secureStorage.setItem('hero_emergency_phone', JSON.stringify(newPhones));
                          updateActiveHeroInList({ emergencyPhones: newPhones });
                        }}
                        className="absolute right-3 top-1/2 -translate-y-1/2 p-2 text-red-400 hover:text-red-500 transition-colors"
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                  ))
                )}
                <button 
                  type="button"
                  onClick={() => setEmergencyPhones([...emergencyPhones, ''])}
                  className="w-full py-3 rounded-2xl neumorphic-flat text-emerald-700 text-sm font-bold flex items-center justify-center gap-2 hover:bg-emerald-50 transition-all border border-emerald-100/50"
                >
                  <PlusCircle size={18} />
                  {language === 'ar' ? 'إضافة رقم آخر' : 'Add another number'}
                </button>
              </div>
            </div>

            <div className={isRtl ? "text-right" : "text-left"}>
              <label className="text-[11px] font-black text-gray-600 uppercase flex items-center gap-2 px-2 mb-2">
                <AlertCircle size={12} className="text-red-600" />
                {t.allergies}
              </label>
              <textarea 
                value={allergies}
                onChange={(e) => setAllergies(e.target.value)}
                placeholder={language === 'ar' ? 'اكتب أي حساسيات هنا...' : 'List any allergies here...'}
                className="w-full py-4 px-6 rounded-2xl neumorphic-inset border-none outline-none text-lg font-medium text-gray-700 min-h-[100px]"
              />
            </div>
            
            <div className="flex flex-col gap-3 pt-4">
              <button 
                onClick={handleOnboarding}
                disabled={!userName.trim() || userAge === ''}
                className={`w-full py-4 rounded-2xl font-bold text-lg shadow-lg transition-all ${userName.trim() && userAge !== '' ? 'bg-emerald-500 text-white hover:bg-emerald-600 active:scale-95' : 'bg-gray-200 text-gray-400 cursor-not-allowed'}`}
              >
                {t.startBtn}
              </button>
              
              <button 
                onClick={handleDriveRestore}
                disabled={isDriveSyncing}
                className="w-full py-4 rounded-2xl font-bold text-sm bg-white border border-gray-200 text-gray-600 hover:bg-gray-50 flex items-center justify-center gap-2 transition-all disabled:opacity-50"
              >
                <Download className={`w-5 h-5 text-blue-500 ${isDriveSyncing ? 'animate-pulse' : ''}`} />
                {language === 'ar' ? 'استعادة من درايف' : 'Load from Google Drive'}
              </button>

              {hasExistingAccount && (
                <button
                  type="button"
                  onClick={handleExitAddHero}
                  className="w-full py-3.5 rounded-2xl font-bold text-sm bg-slate-100 hover:bg-slate-200 text-slate-700 flex items-center justify-center gap-2 transition-all cursor-pointer"
                >
                  <X className="w-4 h-4" />
                  <span>{language === 'ar' ? 'خروج من شاشة الإضافة والعودة لحسابي' : 'Exit Screen & Return to Account'}</span>
                </button>
              )}
            </div>
          </div>
        </motion.div>

        <AccountAuthModal
          isOpen={showAuthModal}
          onClose={() => setShowAuthModal(false)}
          language={language === 'ar' ? 'ar' : 'en'}
          session={authSession}
          localData={buildFullLocalSyncInput()}
          onAuthComplete={handleAuthComplete}
          onApplyRestoredBundle={applyRestoredVaultBundle}
          onSignedOut={() => setAuthSession(null)}
          showToast={showToast}
        />
      </main>
    );
  }

  return (
    <div className="min-h-[100dvh] font-sans pb-44 bg-[#f0f2f5] dark:bg-black" dir={isRtl ? "rtl" : "ltr"}>
      {/* Curved Header */}
      <header className="relative bg-emerald-500 dark:bg-black dark:border-b dark:border-zinc-900 text-white pt-3 sm:pt-6 pb-12 sm:pb-16 rounded-b-[24px] sm:rounded-b-[36px] shadow-xl overflow-hidden">
        <div className="absolute top-0 right-0 w-96 h-96 bg-white/10 rounded-full -mr-48 -mt-48 blur-3xl pointer-events-none" />
        <div className="absolute bottom-0 left-0 w-80 h-80 bg-emerald-400/20 rounded-full -ml-32 -mb-32 blur-2xl pointer-events-none" />
        
        <div className="container mx-auto px-3 sm:px-6 flex justify-between items-center relative z-10 gap-2">
          <div className="flex items-center gap-2 sm:gap-3.5 min-w-0">
            {/* Avatar & Clickable Hero Switcher */}
            <div 
              onClick={() => setShowHeroSwitcherModal(true)}
              className="w-11 h-11 sm:w-16 sm:h-16 rounded-2xl sm:rounded-3xl bg-white/20 p-0.5 sm:p-1 border border-white/30 backdrop-blur-md overflow-hidden shadow-inner cursor-pointer hover:scale-105 transition-all relative group shrink-0"
              title={language === 'ar' ? 'انقر للتبديل بين أبطال العائلة' : 'Click to switch family heroes'}
            >
              {userImage ? (
                <img src={userImage} alt="Hero" className="w-full h-full object-cover rounded-xl sm:rounded-2xl" />
              ) : (
                <div className="w-full h-full flex items-center justify-center bg-white/10 rounded-xl sm:rounded-2xl">
                  <User className="w-6 h-6 sm:w-8 sm:h-8" />
                </div>
              )}
              {heroesList.length > 1 && (
                <div className="absolute bottom-0 right-0 bg-emerald-600 text-white p-0.5 rounded-full border border-white shadow-md">
                  <Users size={10} className="sm:w-3 sm:h-3" />
                </div>
              )}
            </div>

            {/* Hero Name, Arrow Switcher & Plus Button */}
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 flex-wrap">
                <button
                  onClick={() => setShowHeroSwitcherModal(true)}
                  className="text-base sm:text-2xl font-black tracking-tight flex items-center gap-1 hover:text-emerald-100 transition-colors cursor-pointer text-start truncate max-w-[130px] sm:max-w-none"
                  title={language === 'ar' ? 'انقر لفتح واستعراض قائمة أبطال العائلة' : 'Click to open family heroes list'}
                >
                  <span className="truncate">{userName}</span>
                  <span className="text-sm sm:text-lg" title={userGender === 'male' ? 'Boy' : 'Girl'}>{userGender === 'male' ? '👦' : '👧'}</span>
                  <ChevronDown size={16} className="text-emerald-100 animate-bounce shrink-0 sm:w-5 sm:h-5" />
                </button>

                {/* Plus Button to add a new hero */}
                <button
                  onClick={handleAddNewHero}
                  className="p-1 sm:p-1.5 bg-white/20 hover:bg-white/30 text-white border border-white/40 rounded-xl shadow-md transition-all active:scale-95 flex items-center justify-center cursor-pointer shrink-0"
                  title={language === 'ar' ? 'إضافة بطل جديد للعائلة (+)' : 'Add new family hero (+)'}
                >
                  <Plus size={14} className="font-black sm:w-4 sm:h-4" />
                </button>
              </div>

              {/* Subtitle / Hero Count Badge */}
              <div className="flex items-center gap-1.5 text-emerald-100 text-[10px] sm:text-xs font-medium mt-0.5 flex-wrap">
                <div 
                  onClick={() => setShowHeroSwitcherModal(true)}
                  className="flex items-center gap-1 cursor-pointer bg-white/10 px-2 py-0.5 rounded-full hover:bg-white/20 transition-all border border-white/20"
                >
                  <Trophy className="w-3 h-3 text-amber-300" />
                  <span>{t.hero}</span>
                  {heroesList.length > 1 && (
                    <span className="font-extrabold text-amber-300">
                      ({isRtl ? `${heroesList.length}` : `${heroesList.length}`})
                    </span>
                  )}
                </div>

                {/* 29 Achievements Board Quick Counter Badge */}
                <button
                  type="button"
                  onClick={() => setActiveTab('hero')}
                  className="flex items-center gap-1 cursor-pointer bg-amber-400/20 text-amber-200 px-2.5 py-0.5 rounded-full hover:bg-amber-400/30 transition-all border border-amber-300/30 font-bold"
                  title={language === 'ar' ? `لوحة الأوسمة (${achievementStats.totalUnlocked} من ${achievementStats.totalCount} مكتمل)` : `Achievements Board (${achievementStats.totalUnlocked} of ${achievementStats.totalCount} unlocked)`}
                >
                  <Trophy className="w-3 h-3 text-amber-300" />
                  <span className="font-mono text-[11px] font-black">{achievementStats.totalUnlocked}/{achievementStats.totalCount}</span>
                </button>

                {/* Hero Birthday Party Trigger Button (Visible strictly on birthday) */}
                {heroAgeDetails?.isBirthdayToday && (
                  <button
                    onClick={() => setShowBirthdayPartyModal(true)}
                    className="flex items-center gap-1 cursor-pointer bg-amber-400/30 text-amber-200 px-2 py-0.5 rounded-full hover:bg-amber-400/40 transition-all border border-amber-300/40 font-bold animate-pulse"
                    title={language === 'ar' ? 'حفلة عيد ميلاد البطل 🎉' : 'Hero Birthday Celebration 🎉'}
                  >
                    <Cake size={11} className="text-amber-300 animate-bounce" />
                    <span>{language === 'ar' ? 'الحفلة 🎂' : 'Party 🎂'}</span>
                  </button>
                )}
              </div>
            </div>
          </div>
          
          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0 flex-wrap justify-end">
            {isSecretTestMode && (
              <>
                <button
                  type="button"
                  onClick={() => setActiveTab('godMode')}
                  className="p-1.5 sm:px-3 sm:py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-black text-xs shadow-md transition-all active:scale-95 flex items-center gap-1 cursor-pointer whitespace-nowrap shrink-0 border border-amber-200"
                  title={language === 'ar' ? 'فتح وضع المطور الخارق (God Mode ⚡)' : 'Open Developer God Mode ⚡'}
                >
                  <Zap size={14} className="fill-slate-950 shrink-0" />
                  <span className="hidden sm:inline font-mono">God Mode</span>
                </button>
                <button
                  type="button"
                  onClick={() => setIsSecretConsoleOpen(true)}
                  className="p-1.5 sm:px-3 sm:py-2 rounded-xl bg-slate-950/90 hover:bg-slate-900 text-emerald-300 font-mono font-bold text-xs shadow-md transition-all active:scale-95 flex items-center gap-1 cursor-pointer whitespace-nowrap shrink-0 border border-violet-400/50"
                  title={language === 'ar' ? 'فتح سجل الأكواد السري 💻' : 'Open Secret Console Log 💻'}
                >
                  <Terminal size={14} className="text-emerald-400 shrink-0" />
                  <span className="hidden md:inline">Logs</span>
                </button>
              </>
            )}

            {/* Account Sign In / Sign Up & Encrypted Cloud Sync Trigger */}
            <button
              type="button"
              onClick={() => setShowAuthModal(true)}
              className="p-1.5 sm:px-3 sm:py-2 rounded-xl bg-white/15 hover:bg-white/25 border border-white/30 backdrop-blur-md shadow-sm transition-all active:scale-95 flex items-center gap-1.5 text-xs font-bold text-white whitespace-nowrap shrink-0 cursor-pointer"
              title={
                authSession
                  ? `${authSession.name} (${authSession.email})`
                  : language === 'ar'
                    ? 'تسجيل الدخول / إنشاء حساب (مشفر بأمان)'
                    : 'Sign In / Sign Up (Encrypted securely)'
              }
            >
              {authSession?.photoUrl ? (
                <img
                  src={authSession.photoUrl}
                  alt={authSession.name}
                  referrerPolicy="no-referrer"
                  className="w-4 h-4 rounded-full object-cover shrink-0"
                />
              ) : (
                <ShieldCheck size={15} className="text-white shrink-0" />
              )}
              <span className="hidden sm:inline text-xs font-black whitespace-nowrap">
                {authSession
                  ? language === 'ar'
                    ? 'الحساب'
                    : 'Account'
                  : language === 'ar'
                    ? 'تسجيل الدخول'
                    : 'Sign In'}
              </span>
            </button>

            {/* Quick Settings Trigger */}
            <button
              type="button"
              data-tour-id="tour-settings-btn"
              onClick={() => {
                setShowSettingsModal(true);
              }}
              className="p-1.5 sm:px-3 sm:py-2 rounded-xl bg-white/15 hover:bg-white/25 border border-white/30 backdrop-blur-md shadow-sm transition-all active:scale-95 flex items-center gap-1.5 text-xs font-bold text-white cursor-pointer"
              title={language === 'ar' ? 'الإعدادات والملف الطبي' : 'Settings & Medical File'}
            >
              <Settings size={15} className="text-white shrink-0" />
              <span className="hidden sm:inline text-xs font-black">
                {language === 'ar' ? 'الإعدادات' : 'Settings'}
              </span>
            </button>

            {/* Apple HealthKit & Google Fit Header Quick Hub */}
            <button
              type="button"
              onClick={() => setShowGoogleHealthModal(true)}
              className="p-1.5 sm:px-3 sm:py-2 rounded-xl bg-white/15 hover:bg-white/25 border border-white/30 backdrop-blur-md shadow-sm transition-all active:scale-95 flex items-center gap-1.5 text-xs font-bold text-white cursor-pointer"
              title={language === 'ar' ? 'مزامنة Apple HealthKit و Google Fit (خطوات، وزن، نشاط)' : 'Apple HealthKit & Google Fit Sync (Steps, Weight, Activity)'}
            >
              <Activity size={15} className="text-emerald-200 animate-pulse shrink-0" />
              <span className="hidden sm:inline text-xs font-black">
                {language === 'ar' ? 'صحة البطل 🍏🟢' : 'Hero Health 🍏🟢'}
              </span>
            </button>

            {/* App Tour Guide & Permissions Setup Button */}
            <button
              type="button"
              onClick={() => setShowTourGuide(true)}
              className="p-1.5 sm:px-3 sm:py-2 rounded-xl bg-white/15 hover:bg-white/25 border border-white/30 backdrop-blur-md shadow-sm transition-all active:scale-95 flex items-center gap-1.5 text-xs font-bold text-white cursor-pointer whitespace-nowrap"
              title={language === 'ar' ? 'الدليل الإرشادي والأذونات' : 'App Tour Guide & Permissions'}
            >
              <Compass size={15} className="text-white shrink-0" />
              <span className="hidden lg:inline text-xs font-black">
                {language === 'ar' ? 'الدليل' : 'Tour'}
              </span>
            </button>

            <button 
              onClick={() => setIsSidebarOpen(true)}
              className="w-9 h-9 sm:w-11 sm:h-11 rounded-xl bg-white/20 flex items-center justify-center border border-white/30 hover:bg-white/30 transition-all active:scale-90 shadow-md relative shrink-0"
              title={language === 'ar' ? 'القائمة والتحكم' : 'Menu & Control'}
            >
              <Menu className="w-5 h-5 sm:w-6 sm:h-6" />
              <span className="absolute -top-1 -right-1 bg-white text-emerald-600 text-[8px] sm:text-[9px] font-black px-1 py-0 rounded-md uppercase shadow-sm">
                {language}
              </span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Navigation - Integrated Single Control & Navigation Button */}
      <div className="container mx-auto px-4 -mt-8 sm:-mt-16 relative z-20 flex justify-center">
        <button 
          onClick={() => setIsSidebarOpen(true)}
          className="neumorphic-card px-6 py-4.5 sm:px-8 sm:py-5 flex items-center justify-between gap-4 max-w-xl w-full shadow-lg hover:scale-102 hover:shadow-xl transition-all duration-300 group cursor-pointer border border-emerald-500/10 active:scale-98"
          title={language === 'ar' ? 'افتح لوحة التنقل والتحكم' : 'Open Navigation & Control Panel'}
        >
          <div className="flex items-center gap-3.5">
            <div className="p-3 rounded-2xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
              {(() => {
                const currentTab = [
                  { id: 'sugarStory', icon: BookOpen },
                  { id: 'calculator', icon: Calculator },
                  { id: 'log', icon: HistoryIcon },
                  { id: 'emergency', icon: AlertTriangle },
                  { id: 'hero', icon: Trophy },
                  ...(isSecretTestMode
                    ? [
                        { id: 'secretConsole', icon: Terminal },
                        { id: 'godMode', icon: Zap },
                      ]
                    : []),
                ].find(tab => tab.id === activeTab) || { icon: Trophy };
                const IconComp = currentTab.icon;
                return <IconComp className="w-6 h-6 sm:w-7 sm:h-7 animate-pulse text-emerald-500 dark:text-emerald-400" />;
              })()}
            </div>
            <div className="text-start">
              <span className="text-[10px] uppercase font-black text-emerald-600 dark:text-emerald-400 tracking-widest block">
                {language === 'ar' ? 'الصفحة النشطة حالياً' : 'Current Active View'}
              </span>
              <span className="text-base sm:text-lg font-black text-gray-800 dark:text-gray-100 block">
                {[
                  { id: 'sugarStory', label: t.sugarStory },
                  { id: 'calculator', label: t.calculator },
                  { id: 'log', label: t.log },
                  { id: 'emergency', label: t.emergencyTab },
                  { id: 'hero', label: t.heroCorner },
                  ...(isSecretTestMode
                    ? [
                        { id: 'secretConsole', label: language === 'ar' ? 'سجل الأكواد والطلبات السري 💻' : 'Secret Code & Request Log 💻' },
                        { id: 'godMode', label: language === 'ar' ? 'وضع المطور الخارق (God Mode ⚡)' : 'God Mode & 7 APIs Hub ⚡' },
                      ]
                    : []),
                ].find(tab => tab.id === activeTab)?.label || t.heroCorner}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2 px-3.5 py-2.5 rounded-xl bg-emerald-500 text-white font-black text-xs uppercase tracking-wider group-hover:bg-emerald-600 transition-colors shadow-md">
            <Menu className="w-4 h-4" />
            <span>{language === 'ar' ? 'القائمة والتحكم' : 'Menu'}</span>
          </div>
        </button>
      </div>

      <main id="main-content" tabIndex={-1} className="container mx-auto px-4 sm:px-6 mt-12 max-w-3xl outline-none">
        {/* Pediatric Health Alert Banner for Children under 15 */}
        {userAge !== '' && Number(userAge) < 15 && (
          <motion.div 
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            className="mb-8 p-5 rounded-3xl bg-gradient-to-r from-amber-500/10 via-orange-500/10 to-rose-500/10 border-2 border-amber-500/30 backdrop-blur-md relative overflow-hidden shadow-sm"
          >
            <div className="flex items-start gap-3.5">
              <div className="p-3 bg-amber-500 text-white rounded-2xl shadow-md shrink-0">
                <Heart className="w-6 h-6 animate-pulse" />
              </div>
              <div className="space-y-2 flex-1">
                <div className="flex items-center justify-between flex-wrap gap-2">
                  <div className="flex items-center gap-2">
                    <span className="text-base font-black text-amber-900 dark:text-amber-200">
                      {language === 'ar' ? '👦👧 تنبيه الفحوصات الدورية للبطل الصغير (تحت 15 سنة)' : '👦👧 Pediatric Health Alert (Under 15)'}
                    </span>
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-black bg-amber-500 text-white uppercase tracking-wider">
                      {language === 'ar' ? 'فحوصات موصى بها' : 'Recommended Checks'}
                    </span>
                  </div>
                </div>
                <p className="text-xs sm:text-sm font-medium text-amber-800 dark:text-amber-300 leading-relaxed">
                  {language === 'ar' 
                    ? 'لأن عمر البطل أقل من 15 سنة، يوصى بإجراء فحوصات طبية دورية للتحقق من سلامة نمو القامة (الطول)، الوزن، صحة القلب والدورة الدموية، وفحص المعدة والجهاز الهضمي (حساسية القمح السيلياك).'
                    : 'Since the hero is under 15, periodic checkups are recommended to monitor height stature, weight growth, cardiac health, and stomach/digestive health (celiac screening).'}
                </p>
                <div className="pt-2 flex flex-wrap gap-2 items-center">
                  <button
                    onClick={() => setShowChildHealthModal(true)}
                    className="px-4 py-2.5 bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-600 hover:to-orange-600 text-white text-xs font-black rounded-xl shadow-md transition-all active:scale-95 flex items-center gap-2 cursor-pointer"
                  >
                    <Sparkles size={15} />
                    <span>{language === 'ar' ? 'فتح سجل فحوصات الطفل والنمو' : 'Open Child Health & Growth Tracker'}</span>
                  </button>
                  {childHeight !== '' && (
                    <span className="text-xs font-bold text-amber-800 dark:text-amber-200 bg-amber-100/90 dark:bg-amber-950/80 px-3 py-1.5 rounded-xl border border-amber-200 dark:border-amber-800">
                      📏 {language === 'ar' ? `الطول المسجل: ${childHeight} سم` : `Logged Height: ${childHeight} cm`}
                    </span>
                  )}
                </div>
              </div>
            </div>
          </motion.div>
        )}

        {/* Entrainment Vagus Breathing Ring ("The Calming Vagus Pulse") */}
        <div className="mb-8 p-5 sm:p-6 rounded-3xl bg-gradient-to-r from-emerald-500/10 via-teal-500/10 to-sky-500/10 border border-emerald-500/20 backdrop-blur-sm shadow-sm">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-3.5">
              <div className="w-11 h-11 rounded-2xl bg-emerald-500/20 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0 border border-emerald-500/30 shadow-xs">
                <Wind size={22} className="animate-pulse" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h4 className="text-sm sm:text-base font-black text-slate-900 dark:text-white">
                    {language === 'ar' ? 'حلقة التنفس الهادئ (The Calming Vagus Pulse 🌿)' : 'Calming Vagus Breathing Ring 🌿'}
                  </h4>
                  <span className="text-[10px] font-black px-2 py-0.5 rounded-full bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300">
                    5.5s
                  </span>
                </div>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  {language === 'ar' ? 'إيقاع تنفسي بيولوجي 5.5 ثوانٍ لتهدئة التوتر وخفض مقاومة الإنسولين' : '5.5s entrainment rhythm to soothe stress & lower glycemic spikes'}
                </p>
              </div>
            </div>
            <SpringPressButton
              type="button"
              onClick={() => setShowBreathingPulse(!showBreathingPulse)}
              className="px-4 py-2 rounded-2xl bg-white dark:bg-slate-800 hover:bg-emerald-50 dark:hover:bg-slate-700 text-emerald-700 dark:text-emerald-300 font-bold text-xs border border-emerald-500/30 shadow-sm cursor-pointer transition-colors shrink-0 self-start sm:self-center"
            >
              {showBreathingPulse ? (language === 'ar' ? 'إخفاء حلقة التنفس' : 'Hide Pulse') : (language === 'ar' ? 'بدء التنفس الهادئ 🧘' : 'Start Calming Breath 🧘')}
            </SpringPressButton>
          </div>

          <ExpandableCard isOpen={showBreathingPulse}>
            <div className="pt-6 flex justify-center border-t border-emerald-500/20 mt-4">
              <EntrainmentPulseRing language={language === 'ar' ? 'ar' : 'en'} size={150} />
            </div>
          </ExpandableCard>
        </div>

        {/* Daily Insulin Units Goal & Progress Ring Card */}
        {(() => {
          const targetDoseLimit = maxDailyDose !== '' && Number(maxDailyDose) > 0 ? Number(maxDailyDose) : 40;
          const ratio = totalInsulinToday / targetDoseLimit;
          const remainingDose = Math.max(0, targetDoseLimit - totalInsulinToday);

          return (
            <motion.div 
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              className="mb-8 p-6 rounded-3xl bg-white dark:bg-slate-800/90 border border-emerald-500/10 dark:border-slate-700/60 shadow-lg relative overflow-hidden"
            >
              <div className="flex flex-col sm:flex-row items-center justify-between gap-6">
                {/* Left Info & Status */}
                <div className="flex-1 space-y-3 text-center sm:text-start">
                  <div className="flex items-center justify-center sm:justify-start gap-2.5">
                    <div className="p-2.5 bg-emerald-100 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 rounded-2xl shadow-sm">
                      <PieChart size={20} />
                    </div>
                    <div>
                      <h3 className="text-base font-black text-gray-800 dark:text-gray-100">
                        {language === 'ar' ? 'متابعة وحدات الأنسولين اليومية' : 'Daily Insulin Units Tracker'}
                      </h3>
                      <p className="text-xs text-gray-500 dark:text-gray-400 font-bold">
                        {language === 'ar' ? 'حلقة التقدم والحد الأقصى للجرعة اليومية للبطل' : 'Daily dose limit progress ring for hero'}
                      </p>
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <div className="flex items-center justify-center sm:justify-start gap-2 flex-wrap">
                      <span className={`text-2xl sm:text-3xl font-black ${
                        ratio > 1 
                          ? 'text-rose-600 dark:text-rose-400' 
                          : ratio > 0.8 
                          ? 'text-amber-600 dark:text-amber-400' 
                          : 'text-emerald-600 dark:text-emerald-400'
                      }`}>
                        <RollingNumber value={totalInsulinToday} /> <span className="text-xs sm:text-sm font-bold text-gray-400">/ {targetDoseLimit} {language === 'ar' ? 'وحدة' : 'U'}</span>
                      </span>
                      <span className={`px-2.5 py-1 rounded-full text-[10px] font-black uppercase tracking-wider ${
                        ratio > 1 
                          ? 'bg-rose-100 text-rose-700 dark:bg-rose-950 dark:text-rose-300' 
                          : ratio > 0.8 
                          ? 'bg-amber-100 text-amber-700 dark:bg-amber-950 dark:text-amber-300' 
                          : 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300'
                      }`}>
                        {Math.round(ratio * 100)}%
                      </span>
                    </div>

                    {/* Dynamic Status Banner */}
                    <p className="text-xs font-bold text-gray-600 dark:text-gray-300">
                      {ratio > 1 ? (
                        <span className="text-rose-600 dark:text-rose-400 flex items-center justify-center sm:justify-start gap-1">
                          <AlertCircle size={14} />
                          {language === 'ar' 
                            ? `تجاوزت الحد الأقصى للجرعة اليومية بـ ${(totalInsulinToday - targetDoseLimit).toFixed(1)} وحدة!` 
                            : `Exceeded max daily dose limit by ${(totalInsulinToday - targetDoseLimit).toFixed(1)} units!`}
                        </span>
                      ) : ratio > 0.8 ? (
                        <span className="text-amber-600 dark:text-amber-400 flex items-center justify-center sm:justify-start gap-1">
                          <AlertTriangle size={14} />
                          {language === 'ar' 
                            ? `تقترب من الجرعة القصوى! متبقي ${remainingDose.toFixed(1)} وحدة` 
                            : `Approaching max limit! ${remainingDose.toFixed(1)} units remaining`}
                        </span>
                      ) : (
                        <span className="text-emerald-600 dark:text-emerald-400 flex items-center justify-center sm:justify-start gap-1">
                          <CheckCircle2 size={14} />
                          {language === 'ar' 
                            ? `متبقي ${remainingDose.toFixed(1)} وحدة أنسولين اليوم من الحد الأقصى` 
                            : `${remainingDose.toFixed(1)} units remaining today out of max limit`}
                        </span>
                      )}
                    </p>
                  </div>

                  <div className="pt-1 flex justify-center sm:justify-start">
                    <button
                      onClick={() => {
                        setTempMaxDoseInput(maxDailyDose !== '' ? maxDailyDose : targetDoseLimit);
                        setShowInsulinGoalModal(true);
                      }}
                      className="px-3.5 py-1.5 rounded-xl bg-gray-100 dark:bg-slate-700/80 hover:bg-emerald-50 dark:hover:bg-emerald-950/40 text-gray-700 dark:text-gray-200 text-xs font-bold transition-all flex items-center gap-1.5 border border-gray-200/60 dark:border-slate-600 cursor-pointer shadow-sm active:scale-95"
                    >
                      <Target size={14} className="text-emerald-500" />
                      <span>{language === 'ar' ? 'تخصيص حد الأنسولين اليومي' : 'Custom Daily Insulin Limit'}</span>
                    </button>
                  </div>
                </div>

                {/* Right SVG Progress Ring */}
                <div className="relative w-32 h-32 shrink-0 flex items-center justify-center">
                  <svg className="w-full h-full transform -rotate-90" viewBox="0 0 100 100">
                    {/* Background Track */}
                    <circle
                      cx="50"
                      cy="50"
                      r="42"
                      className="stroke-gray-100 dark:stroke-slate-700"
                      strokeWidth="10"
                      fill="transparent"
                    />
                    {/* Progress Circle */}
                    <circle
                      cx="50"
                      cy="50"
                      r="42"
                      className={`transition-all duration-1000 ease-out ${
                        ratio > 1 
                          ? 'stroke-rose-500' 
                          : ratio > 0.8 
                          ? 'stroke-amber-500' 
                          : 'stroke-emerald-500'
                      }`}
                      strokeWidth="10"
                      strokeDasharray={263.89}
                      strokeDashoffset={263.89 - Math.min(1, ratio) * 263.89}
                      strokeLinecap="round"
                      fill="transparent"
                    />
                  </svg>
                  {/* Center Label inside Ring */}
                  <div className="absolute inset-0 flex flex-col items-center justify-center text-center p-2">
                    <span className="text-xl font-black text-gray-800 dark:text-gray-100 leading-none">
                      {Math.round(ratio * 100)}%
                    </span>
                    <span className="text-[10px] font-bold text-gray-400 mt-1 uppercase tracking-tighter">
                      {language === 'ar' ? 'الجرعة القصوى' : 'Max Limit'}
                    </span>
                  </div>
                </div>
              </div>
            </motion.div>
          );
        })()}

        <PullToRefreshContainer onRefresh={handlePullRefresh} language={language === 'ar' ? 'ar' : 'en'}>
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
              {/* Customizable Per-Meal I:C Ratio Settings */}
              <section className="space-y-3">
                <div className="flex justify-between items-center px-2">
                  <div className="flex items-center gap-2">
                    <h2 className="text-lg font-bold text-gray-700 dark:text-gray-200">
                      {language === 'ar' ? 'معامل الكربوهيدرات (I:C) لكل وجبة' : 'Custom Meal Carb Ratios (I:C)'}
                    </h2>
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300">
                      {language === 'ar' ? 'مستقل لكل وجبة ⚡' : 'Independent per meal ⚡'}
                    </span>
                  </div>
                </div>

                <div data-tour-id="tour-calculator-card" className="neumorphic-card p-5 space-y-4">
                  {/* Quick Meal Ratio Tabs */}
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                    {[
                      { id: 'breakfast', labelAr: 'الإفطار 🌅', labelEn: 'Breakfast 🌅', val: breakfastIc },
                      { id: 'lunch', labelAr: 'الغداء ☀️', labelEn: 'Lunch ☀️', val: lunchIc },
                      { id: 'dinner', labelAr: 'العشاء 🌙', labelEn: 'Dinner 🌙', val: dinnerIc },
                      { id: 'snack', labelAr: 'سناك 🍎', labelEn: 'Snack 🍎', val: snackIc }
                    ].map((item) => {
                      const isSelected = meal === item.id;
                      return (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => setMeal(item.id as MealType)}
                          className={`p-3 rounded-2xl border transition-all flex flex-col items-center justify-center gap-1 cursor-pointer ${
                            isSelected
                              ? 'bg-emerald-500 text-white border-emerald-500 shadow-md scale-[1.03]'
                              : 'bg-white dark:bg-slate-800 text-gray-700 dark:text-gray-200 border-gray-100 dark:border-slate-700 hover:border-emerald-300'
                          }`}
                        >
                          <span className="text-xs font-black">{language === 'ar' ? item.labelAr : item.labelEn}</span>
                          <span className={`text-base font-black ${isSelected ? 'text-white' : 'text-emerald-600 dark:text-emerald-400'}`}>
                            1:{item.val}
                          </span>
                        </button>
                      );
                    })}
                  </div>

                  {/* Active Meal Controls */}
                  <div className="pt-2 border-t border-gray-100 dark:border-slate-800 flex flex-col sm:flex-row items-center justify-between gap-4">
                    <div className="flex items-center gap-3 w-full sm:w-auto">
                      <div className="w-12 h-12 rounded-2xl bg-emerald-100 dark:bg-emerald-950 flex items-center justify-center text-emerald-600 dark:text-emerald-400 font-black text-lg shrink-0">
                        I:C
                      </div>
                      <div>
                        <p className="text-xs font-black text-gray-800 dark:text-gray-100">
                          {language === 'ar' 
                            ? `تعديل معامل وجبة (${meal === 'breakfast' ? 'الإفطار 🌅' : meal === 'lunch' ? 'الغداء ☀️' : meal === 'dinner' ? 'العشاء 🌙' : 'السناك 🍎'})` 
                            : `Adjust (${meal.toUpperCase()}) Carb Ratio`}
                        </p>
                        <p className="text-[11px] font-bold text-gray-400 dark:text-gray-500">
                          {language === 'ar' ? 'وحدة أنسولين لكل (X) جرام كربوهيدرات' : '1 Unit of Insulin per X grams of Carbs'}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-4 shrink-0">
                      <button 
                        type="button"
                        onClick={() => updateMealIc(meal, currentMealIc - 1)}
                        className="w-11 h-11 rounded-full neumorphic-button flex items-center justify-center text-emerald-600 dark:text-emerald-400 hover:scale-105 active:scale-95 cursor-pointer"
                      >
                        <Minus className="w-5 h-5" />
                      </button>
                      <div className="text-center">
                        <span className="text-3xl font-black text-gray-800 dark:text-gray-100 min-w-[50px] inline-block">{currentMealIc}</span>
                        <span className="text-[10px] font-bold block text-gray-400">g/unit</span>
                      </div>
                      <button 
                        type="button"
                        onClick={() => updateMealIc(meal, currentMealIc + 1)}
                        className="w-11 h-11 rounded-full neumorphic-button flex items-center justify-center text-emerald-600 dark:text-emerald-400 hover:scale-105 active:scale-95 cursor-pointer"
                      >
                        <Plus className="w-5 h-5" />
                      </button>
                    </div>
                  </div>

                  <p className="text-[11px] font-bold text-emerald-600 dark:text-emerald-400 bg-emerald-50/70 dark:bg-emerald-950/40 p-2.5 rounded-xl border border-emerald-200/50 dark:border-emerald-800/40">
                    💡 {language === 'ar' 
                      ? `تغيير معامل ${meal === 'breakfast' ? 'الإفطار' : meal === 'lunch' ? 'الغداء' : meal === 'dinner' ? 'العشاء' : 'السناك'} لن يؤثر على معاملات الوجبات الأخرى!`
                      : `Changing the ${meal} ratio will NOT alter other meal ratios!`}
                  </p>
                </div>
              </section>

              {/* Meal & Smart Timing Selection */}
              <section className="space-y-4">
                <h2 className="text-lg font-bold text-gray-700 dark:text-gray-200 px-2">
                  {language === 'ar' ? 'اختر الوجبة وتوقيت التسجيل' : 'Select Meal & Timing'}
                </h2>
                
                {/* Meal Buttons with Biophilic Haptic Tactile Press */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  {[
                    { id: 'breakfast', label: language === 'ar' ? 'الإفطار 🌅' : 'Breakfast 🌅', icon: Apple },
                    { id: 'lunch', label: language === 'ar' ? 'الغداء ☀️' : 'Lunch ☀️', icon: Utensils },
                    { id: 'dinner', label: language === 'ar' ? 'العشاء 🌙' : 'Dinner 🌙', icon: Moon },
                    { id: 'snack', label: language === 'ar' ? 'سناك 🍎' : 'Snack 🍎', icon: Cookie },
                  ].map((item) => (
                    <BiophilicHapticCard
                      key={item.id}
                      onClick={() => setMeal(item.id as MealType)}
                      selected={meal === item.id}
                      ariaLabel={item.label}
                      className={`py-4 px-3 rounded-3xl flex flex-col items-center justify-center gap-2 transition-all ${
                        meal === item.id 
                          ? 'neumorphic-button-active border-2 border-emerald-500/30' 
                          : 'neumorphic-card hover:bg-gray-50 dark:hover:bg-slate-800'
                      }`}
                    >
                      <item.icon className={`w-6 h-6 ${meal === item.id ? 'text-emerald-600 dark:text-emerald-400' : 'text-gray-400'}`} />
                      <span className={`text-xs font-black ${meal === item.id ? 'text-emerald-700 dark:text-emerald-300' : 'text-gray-500'}`}>{item.label}</span>
                    </BiophilicHapticCard>
                  ))}
                </div>

                {/* Smart Timing Option selector */}
                <div className="p-4 rounded-3xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700/80 space-y-2.5 shadow-sm">
                  <div className="flex items-center justify-between px-1">
                    <span className="text-xs font-black text-gray-700 dark:text-gray-200 flex items-center gap-1.5">
                      <Clock size={15} className="text-emerald-500 animate-pulse" />
                      {language === 'ar' 
                        ? `توقيت تسجيل قياس ${meal === 'breakfast' ? 'الإفطار' : meal === 'lunch' ? 'الغداء' : meal === 'dinner' ? 'العشاء' : 'السناك'}` 
                        : `Log Timing for ${meal.toUpperCase()}`}
                    </span>
                    <span className="text-[10px] font-bold text-emerald-600 dark:text-emerald-400 bg-emerald-100 dark:bg-emerald-950 px-2 py-0.5 rounded-full">
                      {language === 'ar' ? 'سلس وذكي ⚡' : 'Smart Context ⚡'}
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <button
                      type="button"
                      onClick={() => setMealTiming('before')}
                      className={`py-3 px-3 rounded-2xl text-xs font-black transition-all flex items-center justify-center gap-2 cursor-pointer border ${
                        mealTiming === 'before'
                          ? 'bg-emerald-500 text-white border-emerald-500 shadow-md scale-[1.02]'
                          : 'bg-white dark:bg-slate-900 text-gray-700 dark:text-gray-200 border-gray-200 dark:border-slate-700 hover:bg-emerald-50/50'
                      }`}
                    >
                      <span>🌅</span>
                      <span>
                        {meal === 'breakfast' ? (language === 'ar' ? 'قبل الإفطار' : 'Before Breakfast') :
                         meal === 'lunch' ? (language === 'ar' ? 'قبل الغداء' : 'Before Lunch') :
                         meal === 'dinner' ? (language === 'ar' ? 'قبل العشاء' : 'Before Dinner') :
                         (language === 'ar' ? 'قبل الوجبة الخفيفة' : 'Before Snack')}
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setMealTiming('after')}
                      className={`py-3 px-3 rounded-2xl text-xs font-black transition-all flex items-center justify-center gap-2 cursor-pointer border ${
                        mealTiming === 'after'
                          ? 'bg-emerald-500 text-white border-emerald-500 shadow-md scale-[1.02]'
                          : 'bg-white dark:bg-slate-900 text-gray-700 dark:text-gray-200 border-gray-200 dark:border-slate-700 hover:bg-emerald-50/50'
                      }`}
                    >
                      <span>⏱️</span>
                      <span>
                        {meal === 'breakfast' ? (language === 'ar' ? 'بعد الإفطار (ساعتان)' : '2h After Breakfast') :
                         meal === 'lunch' ? (language === 'ar' ? 'بعد الغداء (ساعتان)' : '2h After Lunch') :
                         meal === 'dinner' ? (language === 'ar' ? 'بعد العشاء (ساعتان)' : '2h After Dinner') :
                         (language === 'ar' ? 'بعد الوجبة الخفيفة' : 'After Snack')}
                      </span>
                    </button>
                  </div>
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
                      <SpringPressButton
                        type="button"
                        onClick={handleMgDlCheck} 
                        className="px-8 h-full rounded-2xl bg-emerald-500 text-white font-black shadow-lg hover:bg-emerald-600 transition-colors whitespace-nowrap flex items-center justify-center"
                      >
                        {language === 'ar' ? 'فحص' : 'Check'}
                      </SpringPressButton>
                    </div>

                    <div className="flex gap-2 mt-4 overflow-x-auto pb-2">
                      <button 
                        onClick={() => { setTrend('doubleDown'); triggerSelectionChanged(); }}
                        className={`p-2.5 sm:p-3 rounded-2xl flex-1 min-w-[60px] border-2 transition-all flex flex-col items-center justify-center cursor-pointer ${
                          trend === 'doubleDown' 
                            ? 'border-red-500 bg-red-50 text-red-600 shadow-md shadow-red-500/20 scale-105 ring-2 ring-red-400/30' 
                            : 'border-gray-50 bg-gray-50 text-gray-400 hover:bg-gray-100'
                        }`}
                        title={language === 'ar' ? 'هبوط سريع' : 'Falling Fast'}
                      >
                        <span className={`font-black text-xl leading-none inline-block ${trend === 'doubleDown' ? 'animate-trend-double-down text-red-600' : ''}`}>
                          ↓↓
                        </span>
                        <span className="text-[9px] sm:text-[10px] font-extrabold mt-1 opacity-80 whitespace-nowrap">
                          {language === 'ar' ? 'هبوط سريع' : 'Fast Drop'}
                        </span>
                      </button>

                      <button 
                        onClick={() => { setTrend('down'); triggerSelectionChanged(); }}
                        className={`p-2.5 sm:p-3 rounded-2xl flex-1 min-w-[60px] border-2 transition-all flex flex-col items-center justify-center cursor-pointer ${
                          trend === 'down' 
                            ? 'border-amber-400 bg-amber-50 text-amber-500 shadow-md shadow-amber-500/20 scale-105 ring-2 ring-amber-300/30' 
                            : 'border-gray-50 bg-gray-50 text-gray-400 hover:bg-gray-100'
                        }`}
                        title={language === 'ar' ? 'هبوط' : 'Trending Down'}
                      >
                        <span className={`font-black text-xl leading-none inline-block ${trend === 'down' ? 'animate-trend-down text-amber-500' : ''}`}>
                          ↓
                        </span>
                        <span className="text-[9px] sm:text-[10px] font-extrabold mt-1 opacity-80 whitespace-nowrap">
                          {language === 'ar' ? 'هبوط' : 'Dropping'}
                        </span>
                      </button>

                      <button 
                        onClick={() => { setTrend('flat'); triggerSelectionChanged(); }}
                        className={`p-2.5 sm:p-3 rounded-2xl flex-1 min-w-[60px] border-2 transition-all flex flex-col items-center justify-center cursor-pointer ${
                          trend === 'flat' 
                            ? 'border-emerald-500 bg-emerald-50 text-emerald-600 shadow-md shadow-emerald-500/20 scale-105 ring-2 ring-emerald-400/30' 
                            : 'border-gray-50 bg-gray-50 text-gray-400 hover:bg-gray-100'
                        }`}
                        title={language === 'ar' ? 'مستقر' : 'Stable'}
                      >
                        <span className={`font-black text-xl leading-none inline-block ${trend === 'flat' ? 'animate-trend-flat text-emerald-600' : ''}`}>
                          →
                        </span>
                        <span className="text-[9px] sm:text-[10px] font-extrabold mt-1 opacity-80 whitespace-nowrap">
                          {language === 'ar' ? 'مستقر' : 'Stable'}
                        </span>
                      </button>

                      <button 
                        onClick={() => { setTrend('up'); triggerSelectionChanged(); }}
                        className={`p-2.5 sm:p-3 rounded-2xl flex-1 min-w-[60px] border-2 transition-all flex flex-col items-center justify-center cursor-pointer ${
                          trend === 'up' 
                            ? 'border-amber-400 bg-amber-50 text-amber-500 shadow-md shadow-amber-500/20 scale-105 ring-2 ring-amber-300/30' 
                            : 'border-gray-50 bg-gray-50 text-gray-400 hover:bg-gray-100'
                        }`}
                        title={language === 'ar' ? 'ارتفاع' : 'Trending Up'}
                      >
                        <span className={`font-black text-xl leading-none inline-block ${trend === 'up' ? 'animate-trend-up text-amber-500' : ''}`}>
                          ↑
                        </span>
                        <span className="text-[9px] sm:text-[10px] font-extrabold mt-1 opacity-80 whitespace-nowrap">
                          {language === 'ar' ? 'ارتفاع' : 'Rising'}
                        </span>
                      </button>

                      <button 
                        onClick={() => { setTrend('doubleUp'); triggerSelectionChanged(); }}
                        className={`p-2.5 sm:p-3 rounded-2xl flex-1 min-w-[60px] border-2 transition-all flex flex-col items-center justify-center cursor-pointer ${
                          trend === 'doubleUp' 
                            ? 'border-red-500 bg-red-50 text-red-600 shadow-md shadow-red-500/20 scale-105 ring-2 ring-red-400/30' 
                            : 'border-gray-50 bg-gray-50 text-gray-400 hover:bg-gray-100'
                        }`}
                        title={language === 'ar' ? 'ارتفاع سريع' : 'Rising Fast'}
                      >
                        <span className={`font-black text-xl leading-none inline-block ${trend === 'doubleUp' ? 'animate-trend-double-up text-red-600' : ''}`}>
                          ↑↑
                        </span>
                        <span className="text-[9px] sm:text-[10px] font-extrabold mt-1 opacity-80 whitespace-nowrap">
                          {language === 'ar' ? 'ارتفاع سريع' : 'Fast Rise'}
                        </span>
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
                    <div className="text-xs text-emerald-700 font-extrabold flex items-center gap-2 bg-emerald-50 p-3 rounded-2xl border border-emerald-100 shadow-sm">
                      <Bell className="w-4 h-4 text-emerald-500 shrink-0" />
                      <span>
                        {language === 'ar' 
                          ? `⏳ التنبيه المسبق: سيتم إرسال تذكير لطيف قبل 15 دقيقة (الساعة ${get15MinBefore(degludecTime).displayStr})` 
                          : `⏳ Scheduled Nudge: Gentle reminder 15m prior (at ${get15MinBefore(degludecTime).displayStr})`}
                      </span>
                    </div>
                  </div>
                </div>
              </section>

              {/* Food Search & AI */}
              <section className="space-y-6">
                <div className="relative">
                  <div className="flex justify-between items-center mb-2 mx-2">
                    <label className="block text-sm font-bold text-gray-600">{t.searchPlaceholder}</label>
                  </div>
                  <div className="space-y-4">
                    <div className="relative">
                      <input 
                        type="text" 
                        placeholder={t.searchPlaceholder}
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            handleUnifiedSearch();
                          }
                        }}
                        className={`w-full py-5 ${isRtl ? 'pr-12 pl-14' : 'pl-12 pr-14'} rounded-2xl neumorphic-inset border-none outline-none text-lg font-medium`}
                      />
                      <Search className={`absolute ${isRtl ? 'right-4' : 'left-4'} top-1/2 -translate-y-1/2 text-gray-400 w-5 h-5`} />

                      {/* Speech to Text Mic Button */}
                      <button
                        type="button"
                        onClick={handleSpeechToSearchQuery}
                        className={`absolute ${isRtl ? 'left-3' : 'right-3'} top-1/2 -translate-y-1/2 p-2.5 rounded-xl transition-all cursor-pointer ${
                          isSearchMicListening 
                            ? 'bg-red-500 text-white animate-pulse shadow-md shadow-red-500/40' 
                            : 'bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20'
                        }`}
                        title={language === 'ar' ? 'التحدث لإدخال نص البحث (مستمر حتى تضغط بحث)' : 'Speak search query (stays active until search)'}
                      >
                        <Mic size={18} className={isSearchMicListening ? 'animate-bounce' : ''} />
                      </button>
                    </div>

                    {/* Clean Search & Manual Entry Controls */}
                    <div className="space-y-3">
                      <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
                        <SpringPressButton
                          type="button"
                          onClick={() => handleUnifiedSearch()}
                          disabled={isUnifiedLoading || !searchQuery.trim()}
                          className="flex-1 h-12 sm:h-14 px-6 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white font-black text-sm sm:text-base flex items-center justify-center gap-2.5 shadow-md shadow-emerald-600/20 transition-colors disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:outline-none"
                          title={language === 'ar' ? 'بحث عن الكربوهيدرات' : 'Search Carbs'}
                          aria-label={language === 'ar' ? 'بحث عن الكربوهيدرات' : 'Search Carbs'}
                        >
                          {isUnifiedLoading ? (
                            <Loader2 className="w-5 h-5 animate-spin text-white" />
                          ) : (
                            <Search className="w-5 h-5 stroke-[2.5]" />
                          )}
                          <span>
                            {isUnifiedLoading 
                              ? (language === 'ar' ? 'جاري البحث...' : 'Searching...') 
                              : (language === 'ar' ? 'بحث' : 'Search')}
                          </span>
                          {aiCooldown > 0 && (
                            <span className="px-2 py-0.5 text-[10px] font-black bg-amber-400 text-slate-950 rounded-full shadow-sm">
                              ⏳ {aiCooldown}s
                            </span>
                          )}
                        </SpringPressButton>

                        <SpringPressButton 
                          type="button"
                          onClick={() => {
                            setCustomName(searchQuery);
                            setShowCustomForm(true);
                          }}
                          className="h-12 sm:h-14 px-5 sm:px-6 rounded-2xl bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-emerald-700 dark:text-emerald-400 border border-emerald-500/30 flex items-center justify-center gap-2 shadow-sm font-black text-xs sm:text-sm cursor-pointer transition-colors shrink-0 focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:outline-none"
                          title={language === 'ar' ? 'إضافة طعام جديد يدوياً' : 'Add Food Manually'}
                          aria-label={language === 'ar' ? 'إضافة طعام جديد يدوياً' : 'Add Food Manually'}
                        >
                          <Plus className="w-4 h-4 sm:w-5 sm:h-5 stroke-[2.5] shrink-0" />
                          <span>{language === 'ar' ? 'إضافة يدوي' : 'Add Manual'}</span>
                        </SpringPressButton>
                      </div>

                      {/* Unified Status Message Badge */}
                      <AnimatePresence>
                        {unifiedStatusMessage && (
                          <motion.div 
                            initial={{ opacity: 0, y: -5 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0 }}
                            className="bg-indigo-50/80 dark:bg-indigo-950/50 border border-indigo-100 dark:border-indigo-800 rounded-2xl p-3.5 flex items-center justify-between text-xs font-semibold text-indigo-950 dark:text-indigo-100 gap-2"
                          >
                            <div className="flex items-center gap-2">
                              <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
                              <span>
                                {language === 'ar' 
                                  ? 'النظام النشط المستخدم لتحديد القيمة:'
                                  : 'Active system used to compile metrics:'}
                              </span>
                            </div>
                            <span className="px-3 py-1 rounded-full bg-indigo-100 dark:bg-indigo-900 text-indigo-800 dark:text-indigo-200 font-bold text-[11px] border border-indigo-200 dark:border-indigo-700 flex items-center gap-1.5">
                              {unifiedStatusMessage.cached && (
                                <span aria-label="cached">⚡</span>
                              )}
                              {unifiedStatusMessage.system}
                            </span>
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </div>

                    {/* Quick Snacks Horizontal Scroll Section */}
                    <div className="pt-2">
                      <div className="flex items-center justify-between mb-2.5 px-1">
                        <div className="flex items-center gap-2">
                          <div className="p-1.5 bg-emerald-100 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 rounded-xl">
                            <Apple size={16} />
                          </div>
                          <h3 className="text-xs font-black text-gray-700 dark:text-gray-200 uppercase tracking-wider">
                            {language === 'ar' ? 'سناك سريع وصحي' : 'Quick Healthy Snacks'}
                          </h3>
                        </div>
                        <span className="text-[10px] font-bold text-gray-400 dark:text-gray-500">
                          {language === 'ar' ? 'إضافة بضغطة واحدة ⚡' : '1-Click Add ⚡'}
                        </span>
                      </div>

                      <div className="flex gap-3 overflow-x-auto pb-3 pt-1 scrollbar-thin scroll-smooth -mx-2 px-2 no-scrollbar snap-x">
                        {QUICK_SNACKS.map((snack) => {
                          const snackName = language === 'ar' ? snack.nameAr : snack.nameEn;
                          return (
                            <button
                              key={snack.id}
                              type="button"
                              onClick={() => {
                                handlePromptFoodPortion(snackName, snack.carbs, snack.unit, 100);
                              }}
                              className={`spring-press shrink-0 snap-start p-3 rounded-2xl border transition-all cursor-pointer hover:scale-[1.03] shadow-sm hover:shadow-md flex items-center gap-2.5 min-w-[155px] ${snack.bg}`}
                            >
                              <span className="text-xl p-1 bg-white/80 dark:bg-slate-800/80 rounded-xl shadow-xs shrink-0">{snack.icon}</span>
                              <div className="text-start space-y-0.5 overflow-hidden flex-1">
                                <h4 className="text-xs font-black text-gray-800 dark:text-gray-100 truncate">{snackName}</h4>
                                <div className="flex items-center gap-1">
                                  <span className="text-xs font-black text-emerald-600 dark:text-emerald-400">{snack.carbs}g</span>
                                  <span className="text-[10px] font-bold text-gray-400 dark:text-gray-500 uppercase truncate">({snack.unit})</span>
                                </div>
                              </div>
                              <div className="p-1 bg-emerald-500 text-white rounded-full shrink-0">
                                <Plus size={12} />
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  </div>

                  {/* Loading Skeleton State during AI / Unified Food Search */}
                  {searchQuery && (isUnifiedLoading || isAiLoading) && (
                    <div
                      role="status"
                      aria-live="polite"
                      className="absolute z-30 w-full mt-2 neumorphic-card p-5 space-y-3 shadow-2xl border border-emerald-200 dark:border-emerald-800"
                    >
                      <div className="flex items-center gap-2.5">
                        <Loader2 className="w-4 h-4 animate-spin text-emerald-600 dark:text-emerald-400" />
                        <span className="text-xs font-black text-emerald-700 dark:text-emerald-300">
                          {language === 'ar'
                            ? 'جاري البحث الذكي وحساب الكربوهيدرات...'
                            : 'Searching smart food database & AI nutrition...'}
                        </span>
                      </div>
                      <div className="space-y-2.5">
                        <div className="h-12 rounded-2xl bg-slate-200/70 dark:bg-slate-700/60 skeleton-shimmer" />
                        <div className="h-12 rounded-2xl bg-slate-200/50 dark:bg-slate-700/40 skeleton-shimmer" />
                      </div>
                    </div>
                  )}

                  {searchQuery && !isUnifiedLoading && !isAiLoading && (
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
                              onClick={() => handlePromptFoodPortion(food.name, food.carbs, food.unit)}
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

                {/* Custom Food Form Modal — Animation Trick 05: ExpandableCard (350ms fast-out ease) */}
                <ExpandableCard isOpen={showCustomForm}>
                  <div className="neumorphic-card p-6 space-y-4 border-2 border-emerald-500/20">
                    <div className="flex justify-between items-center">
                      <h3 className="font-black text-gray-700 dark:text-gray-100">{t.customFood}</h3>
                      <button type="button" onClick={() => setShowCustomForm(false)} className="text-gray-400" aria-label={language === 'ar' ? 'إغلاق' : 'Close'}>
                        <X className="w-5 h-5" />
                      </button>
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
                        <SpringPressButton 
                          type="button"
                          onClick={(e) => { e.preventDefault(); handleAiSearch(customName); }}
                          className="p-3 bg-indigo-500 text-white rounded-xl shadow-lg hover:bg-indigo-600 transition-colors"
                          aria-label={language === 'ar' ? 'بحث ذكي عن الكارب' : 'Smart carb search'}
                        >
                          <Sparkles className="w-5 h-5" />
                        </SpringPressButton>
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
                      <SpringPressButton 
                        type="button"
                        onClick={(e) => { e.preventDefault(); addCustomFood(customName, customCarbs); }}
                        disabled={!customName.trim()}
                        className="w-full py-4 bg-emerald-500 text-white rounded-xl font-black shadow-lg hover:bg-emerald-600 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                      >
                        {t.addFood}
                      </SpringPressButton>
                    </div>
                  </div>
                </ExpandableCard>

                {/* Meal List (Basket) — Animation Trick 04: Drag to reorder (lifts to 105%, others slide smoothly) */}
                <div className="space-y-4">
                  <div className="flex justify-between items-center px-2">
                    <div className="flex items-center gap-2">
                      <h3 className="text-lg font-black text-gray-700 dark:text-gray-100">{t.mealList}</h3>
                      {currentMealItems.length > 1 && (
                        <span className="text-[10px] font-bold text-gray-400">
                          {language === 'ar' ? 'اسحب للترتيب ↕' : 'Drag to reorder ↕'}
                        </span>
                      )}
                    </div>
                    <span className="bg-emerald-100 text-emerald-700 px-3 py-1 rounded-full text-xs font-black">{currentMealItems.length} {language === 'ar' ? 'أصناف' : 'items'}</span>
                  </div>
                  
                  <div className="neumorphic-card p-4 min-h-[120px] space-y-4">
                    {currentMealItems.length > 0 ? (
                      <Reorder.Group
                        axis="y"
                        values={currentMealItems}
                        onReorder={setCurrentMealItems}
                        className="space-y-3"
                      >
                        {currentMealItems.map((item) => (
                          <Reorder.Item
                            key={item.id}
                            value={item}
                            whileDrag={{
                              scale: 1.05,
                              zIndex: 30,
                              boxShadow: '0 20px 35px -10px rgba(0, 0, 0, 0.22)'
                            }}
                            transition={{ type: 'spring', stiffness: 360, damping: 28 }}
                            className="flex flex-col gap-3 bg-white/80 dark:bg-slate-800/80 p-3 rounded-2xl shadow-sm border border-emerald-50 dark:border-slate-700 cursor-grab active:cursor-grabbing select-none"
                          >
                            <div className="flex items-center justify-between">
                              <div className="flex items-center gap-3">
                                <GripVertical className="w-4 h-4 text-gray-400 shrink-0" aria-hidden="true" />
                                <div className="w-9 h-9 rounded-xl bg-emerald-500 text-white flex items-center justify-center text-xs font-black shadow-sm">
                                  {((item.carbsPer100g * item.weight) / 100).toFixed(1)}
                                </div>
                                <div>
                                  <p className="font-black text-gray-800 dark:text-gray-100 text-xs">{item.name}</p>
                                  <p className="text-[9px] text-gray-400 font-bold uppercase tracking-wider">{item.unit}</p>
                                </div>
                              </div>
                              <div className="flex items-center gap-1">
                                <button 
                                  type="button"
                                  onClick={() => removeFoodFromMeal(item.id)}
                                  aria-label={language === 'ar' ? 'حذف الصنف' : 'Remove item'}
                                  className="p-2 text-gray-400 hover:text-red-500 transition-colors cursor-pointer"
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
                          </Reorder.Item>
                        ))}
                      </Reorder.Group>
                    ) : (
                      <div className="h-full flex flex-col items-center justify-center py-8 text-gray-400 space-y-2">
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
                      type="button"
                      onClick={() => setCurrentMealItems([])}
                      className="text-xs font-bold text-red-500 hover:text-red-600 transition-colors flex items-center gap-1 cursor-pointer"
                    >
                      <Trash2 className="w-3 h-3" />
                      {language === 'ar' ? 'مسح القائمة' : 'Clear List'}
                    </button>
                  </div>
                  <div className="flex items-center gap-4">
                    <div className="flex-1 py-5 px-6 rounded-3xl neumorphic-inset text-3xl font-black text-emerald-600 text-center shadow-inner">
                      <RollingNumber value={totalCarbs} /> <span className="text-sm font-bold text-emerald-400">{t.grams}</span>
                    </div>
                    <SpringPressButton 
                      type="button"
                      onClick={saveToHistory}
                      disabled={totalCarbs === 0}
                      aria-label={language === 'ar' ? 'حفظ الوجبة والأنسولين' : 'Save meal and insulin'}
                      className={`w-20 h-20 rounded-3xl flex items-center justify-center shadow-xl transition-colors ${totalCarbs > 0 ? 'bg-emerald-500 text-white hover:bg-emerald-600 cursor-pointer' : 'bg-gray-200 text-gray-400 cursor-not-allowed'}`}
                    >
                      <Save className="w-8 h-8" />
                    </SpringPressButton>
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
              {/* Graph Section */}
              <section className="space-y-6">
                <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 px-2">
                  <h2 className="text-2xl font-black text-gray-700">{language === 'ar' ? 'إحصائيات السكر' : 'Sugar Statistics'}</h2>
                  <div className="flex items-center gap-2 bg-white rounded-xl p-1 shadow-sm border border-emerald-100 flex-wrap">
                    {(['day', 'week', 'month', '3months', 'all'] as const).map(filter => (
                      <button
                        key={filter}
                        onClick={() => setGraphFilter(filter)}
                        className={`px-4 py-2 rounded-lg text-sm font-bold transition-all ${
                          graphFilter === filter 
                            ? 'bg-emerald-500 text-white shadow-md' 
                            : 'text-gray-500 hover:bg-emerald-50'
                        }`}
                      >
                        {filter === 'day' ? (language === 'ar' ? 'يوم' : 'Day') :
                         filter === 'week' ? (language === 'ar' ? 'أسبوع' : 'Week') :
                         filter === 'month' ? (language === 'ar' ? 'شهر' : 'Month') :
                         filter === '3months' ? (language === 'ar' ? '3 أشهر' : '3 Months') :
                         (language === 'ar' ? 'الكل' : 'All')}
                      </button>
                    ))}
                  </div>
                </div>
                
                <div data-tour-id="tour-log-card" className="neumorphic-card p-6 space-y-6">
                  <div className="flex items-center gap-4 border-b border-gray-100 pb-4 flex-wrap">
                    <div className="text-center px-4 border-r border-gray-100">
                      <p className="text-sm text-gray-400 font-bold uppercase">{language === 'ar' ? 'القياسات' : 'Measurements'}</p>
                      <p className="text-3xl font-black text-gray-700">
                        <RollingNumber value={graphStats.count} />
                      </p>
                    </div>
                    <div className="text-center px-4 border-r border-gray-100">
                      <p className="text-sm text-gray-400 font-bold uppercase">{language === 'ar' ? 'المتوسط' : 'Average'}</p>
                      <p className="text-3xl font-black text-emerald-600">
                        <RollingNumber value={graphStats.avg} />
                      </p>
                    </div>
                    <div className="flex-1 min-w-[150px]">
                      <p className="text-sm text-gray-400 font-bold uppercase">{language === 'ar' ? 'الحالة' : 'Status'}</p>
                      <p className={`text-xl font-black ${
                        graphStats.avg < 60 || graphStats.avg > 230 ? 'text-red-500' :
                        graphStats.avg <= 90 || graphStats.avg > 180 ? 'text-amber-500' :
                        'text-emerald-500'
                      }`}>{graphStats.status}</p>
                    </div>
                  </div>
                  <div className="h-64 w-full">
                    <Suspense fallback={<div className="w-full h-full rounded-2xl bg-slate-200/60 dark:bg-slate-800/60 skeleton-shimmer" />}>
                      <SugarTrendChart data={graphData} language={language} />
                    </Suspense>
                  </div>
                </div>
              </section>

              {/* Daily Readings Table */}
              <section className="space-y-6">
                {excelExport.show && (
                  <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-4 flex flex-col sm:flex-row items-center justify-between gap-4">
                    <div className="flex items-center gap-3">
                      <FileSpreadsheet className="text-emerald-500 w-8 h-8" />
                      <div>
                        <p className="font-bold text-gray-800">
                          {language === 'ar' ? 'تم حفظ السجلات في ملف Excel!' : 'Logs saved in Excel file!'}
                        </p>
                        <p className="text-sm text-gray-600 break-all">
                          {language === 'ar' ? `الموقع: ${excelExport.path}` : `Location: ${excelExport.path}`}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <button 
                        onClick={() => {
                          if (Capacitor.isNativePlatform()) {
                            alert(language === 'ar' ? 'يرجى فتح تطبيق الملفات للوصول إلى المستند.' : 'Please open your Files app to view the document.');
                          } else {
                            alert(language === 'ar' ? 'تحقق من مجلد التنزيلات.' : 'Check your downloads folder.');
                          }
                        }}
                        className="bg-emerald-500 text-white px-4 py-2 rounded-xl font-bold hover:bg-emerald-600 transition-all shadow-md whitespace-nowrap"
                      >
                        {language === 'ar' ? 'عرض' : 'See'}
                      </button>
                      <button 
                        onClick={() => setExcelExport({ show: false, path: '' })}
                        className="p-2 text-gray-400 hover:text-gray-600"
                      >
                        <X className="w-5 h-5" />
                      </button>
                    </div>
                  </div>
                )}
                
                {/* Unified Export Panel */}
                <div className="neumorphic-card p-5 sm:p-6 bg-gradient-to-r from-emerald-50/40 to-teal-50/40 dark:from-slate-800/20 dark:to-emerald-950/10 border border-emerald-500/10 rounded-3xl space-y-4 my-6">
                  <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
                    <div>
                      <h3 className="text-base font-black text-gray-800 dark:text-gray-100">
                        {language === 'ar' ? 'مركز تصدير التقارير الطبية' : 'Medical Reports Export Center'}
                      </h3>
                      <p className="text-xs font-bold text-gray-500 dark:text-gray-400 mt-1">
                        {language === 'ar' ? 'شارك تقارير قياس السكر اليومية مع طبيبك أو عائلتك بثلاث طرق سريعة' : 'Share daily sugar logs with your doctor or family in three fast ways'}
                      </p>
                    </div>
                    {isExporting && (
                      <div className="flex items-center gap-2 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 px-3.5 py-1.5 rounded-xl text-xs font-black animate-pulse">
                        <Loader2 className="w-4 h-4 animate-spin animate-infinite duration-1000" />
                        <span>{language === 'ar' ? 'جاري جلب وتصدير التقرير...' : 'Exporting report...'}</span>
                      </div>
                    )}
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                    {/* Excel Button */}
                    <button
                      onClick={exportLogsToExcelManual}
                      disabled={isExporting}
                      className="flex items-center justify-center gap-3 bg-white dark:bg-slate-850 hover:bg-emerald-50/50 dark:hover:bg-emerald-950/20 border border-gray-200/60 dark:border-slate-800 p-4 rounded-2xl transition-all duration-300 shadow-sm active:scale-97 cursor-pointer group disabled:opacity-50"
                    >
                      <div className="p-2.5 rounded-xl bg-emerald-100 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400 group-hover:scale-105 transition-all">
                        <FileSpreadsheet className="w-5 h-5" />
                      </div>
                      <div className="text-start">
                        <span className="text-xs font-black text-gray-800 dark:text-gray-100 block">{language === 'ar' ? 'تصدير جدول Excel' : 'Export Excel Sheet'}</span>
                        <span className="text-[10px] font-bold text-gray-400 block mt-0.5">{language === 'ar' ? 'ملف بيانات منظم' : 'Structured data file'}</span>
                      </div>
                    </button>

                    {/* PDF Button */}
                    <button
                      onClick={exportLogsToPDFManual}
                      disabled={isExporting}
                      className="flex items-center justify-center gap-3 bg-white dark:bg-slate-850 hover:bg-red-50/50 dark:hover:bg-red-950/20 border border-gray-200/60 dark:border-slate-800 p-4 rounded-2xl transition-all duration-300 shadow-sm active:scale-97 cursor-pointer group disabled:opacity-50"
                    >
                      <div className="p-2.5 rounded-xl bg-red-100 dark:bg-red-950/40 text-red-600 dark:text-red-400 group-hover:scale-105 transition-all">
                        <FileDown className="w-5 h-5" />
                      </div>
                      <div className="text-start">
                        <span className="text-xs font-black text-gray-800 dark:text-gray-100 block">{language === 'ar' ? 'تصدير ملف PDF' : 'Export PDF Report'}</span>
                        <span className="text-[10px] font-bold text-gray-400 block mt-0.5">{language === 'ar' ? 'تقرير جاهز للطباعة' : 'Printable medical report'}</span>
                      </div>
                    </button>

                    {/* Photo Button */}
                    <button
                      onClick={exportLogsToPhotoManual}
                      disabled={isExporting}
                      className="flex items-center justify-center gap-3 bg-white dark:bg-slate-850 hover:bg-blue-50/50 dark:hover:bg-blue-950/20 border border-gray-200/60 dark:border-slate-800 p-4 rounded-2xl transition-all duration-300 shadow-sm active:scale-97 cursor-pointer group disabled:opacity-50"
                    >
                      <div className="p-2.5 rounded-xl bg-blue-100 dark:bg-blue-950/40 text-blue-600 dark:text-blue-400 group-hover:scale-105 transition-all">
                        <ImageIcon className="w-5 h-5" />
                      </div>
                      <div className="text-start">
                        <span className="text-xs font-black text-gray-800 dark:text-gray-100 block">{language === 'ar' ? 'تصدير كصورة' : 'Export as Image'}</span>
                        <span className="text-[10px] font-bold text-gray-400 block mt-0.5">{language === 'ar' ? 'لقطة شاشة عالية الدقة' : 'High-res log snapshot'}</span>
                      </div>
                    </button>
                  </div>

                  {exportSuccessMessage && (
                    <div className="bg-emerald-500/10 border border-emerald-500/20 text-emerald-700 dark:text-emerald-400 p-3 rounded-xl text-xs font-bold text-center flex items-center justify-center gap-2">
                      <CheckCircle2 className="w-4 h-4 text-emerald-500 animate-bounce" />
                      <span>{exportSuccessMessage}</span>
                    </div>
                  )}
                </div>

                <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 px-2">
                  <div className="flex items-center gap-3 flex-wrap">
                    <h2 className="text-2xl font-black text-gray-700">{t.dailyReadings}</h2>
                    <button
                      onClick={() => performCloudSync(true, false)}
                      disabled={cloudSyncStatus === 'syncing' || !isOnline}
                      title={
                        isOnline
                          ? (language === 'ar' ? 'مزامنة السجلات اليومية مع السحابة' : 'Sync daily readings with cloud database')
                          : (language === 'ar' ? 'دون اتصال - سيتم المزامنة تلقائياً عند عودة الإنترنت' : 'Offline - local changes will auto-sync when online')
                      }
                      className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-black transition-all duration-300 shadow-sm ${
                        !isOnline
                          ? 'bg-slate-200/80 dark:bg-slate-800 text-slate-500 cursor-not-allowed opacity-75'
                          : cloudSyncStatus === 'syncing'
                          ? 'bg-amber-100 dark:bg-amber-900/50 text-amber-800 dark:text-amber-200 border border-amber-300 dark:border-amber-700/60 shadow-amber-500/20 shadow-md ring-2 ring-amber-400/40 animate-pulse'
                          : cloudSyncStatus === 'synced'
                          ? 'bg-emerald-50 dark:bg-emerald-900/30 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800/40 hover:bg-emerald-100 dark:hover:bg-emerald-900/50 cursor-pointer active:scale-95'
                          : 'bg-blue-50 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-800/40 hover:bg-blue-100 dark:hover:bg-blue-900/50 cursor-pointer active:scale-95'
                      }`}
                    >
                      {cloudSyncStatus === 'syncing' ? (
                        <div className="relative flex items-center justify-center">
                          <RefreshCw className="w-3.5 h-3.5 animate-spin text-amber-600 dark:text-amber-300" />
                          <span className="absolute -top-1 -right-1 flex h-2 w-2">
                            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-amber-400 opacity-75"></span>
                            <span className="relative inline-flex rounded-full h-2 w-2 bg-amber-500"></span>
                          </span>
                        </div>
                      ) : !isOnline ? (
                        <CloudOff className="w-3.5 h-3.5 text-slate-400" />
                      ) : (
                        <div className="relative flex items-center justify-center">
                          <Cloud className="w-3.5 h-3.5 text-emerald-500" />
                          <span className="absolute -top-0.5 -right-0.5 inline-flex rounded-full h-1.5 w-1.5 bg-emerald-500"></span>
                        </div>
                      )}
                      <span>
                        {cloudSyncStatus === 'syncing'
                          ? (language === 'ar' ? 'جاري المزامنة...' : 'Syncing...')
                          : !isOnline
                          ? (language === 'ar' ? 'محفوظ محلياً' : 'Saved Locally')
                          : cloudSyncStatus === 'synced'
                          ? (language === 'ar' ? 'متزامن مع السحابة' : 'Cloud Synced')
                          : (language === 'ar' ? 'مزامنة السحابة' : 'Sync Cloud')}
                      </span>
                      {lastCloudSyncTime && isOnline && cloudSyncStatus === 'synced' && (
                        <span className="text-[10px] opacity-70 border-l border-emerald-300 dark:border-emerald-700 pl-1 ml-0.5">
                          {new Date(lastCloudSyncTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </span>
                      )}
                    </button>
                  </div>
                  <div className="flex items-center gap-3 w-full sm:w-auto">
                    <div className="relative flex-1 sm:flex-none">
                      <input 
                        type="date" 
                        value={logDateFilter}
                        onChange={(e) => setLogDateFilter(e.target.value)}
                        className="w-full sm:w-auto py-2 px-4 rounded-xl neumorphic-inset border-none outline-none text-sm font-bold text-gray-600 dark:text-gray-200"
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
                    <SpringPressButton 
                      type="button"
                      onClick={addDailyReading}
                      className="flex items-center gap-2 bg-emerald-500 text-white px-4 py-2 rounded-xl font-bold shadow-lg hover:bg-emerald-600 transition-colors whitespace-nowrap"
                    >
                      <Plus className="w-4 h-4" />
                      {t.addRecord}
                    </SpringPressButton>
                  </div>
                </div>

                {/* High/Low Stats Summary */}
                <div className="grid grid-cols-2 gap-4 px-2 mt-4">
                  <div className="neumorphic-card p-4 text-center rounded-2xl flex flex-col items-center justify-center bg-red-50/50 dark:bg-red-900/10 border border-red-100 dark:border-red-900/30">
                    <p className="text-xs font-black uppercase tracking-widest text-red-500 mb-1">{language === 'ar' ? 'حالات الارتفاع' : 'High Sugar'}</p>
                    <p className="text-3xl font-black text-red-600">
                      <RollingNumber value={highSugarCount} />
                    </p>
                    <p className="text-[10px] text-red-400 font-bold mt-1">{language === 'ar' ? `قراءة ≥ ${highSugarThreshold}` : `readings ≥ ${highSugarThreshold}`}</p>
                  </div>
                  <div className="neumorphic-card p-4 text-center rounded-2xl flex flex-col items-center justify-center bg-blue-50/50 dark:bg-blue-900/10 border border-blue-100 dark:border-blue-900/30">
                    <p className="text-xs font-black uppercase tracking-widest text-blue-500 mb-1">{language === 'ar' ? 'حالات الانخفاض' : 'Low Sugar'}</p>
                    <p className="text-3xl font-black text-blue-600">
                      <RollingNumber value={lowSugarCount} />
                    </p>
                    <p className="text-[10px] text-blue-400 font-bold mt-1">{language === 'ar' ? `قراءة ≤ ${lowSugarThreshold}` : `readings ≤ ${lowSugarThreshold}`}</p>
                  </div>
                </div>

                {dailyReadings.length > 0 && (
                  <div className="flex flex-wrap gap-2 px-2 mt-2">
                    {logDates.map(dateStr => (
                      <button
                        key={dateStr}
                        onClick={() => setLogDateFilter(dateStr)}
                        className={`text-xs font-bold px-3 py-1.5 rounded-full transition-all border shadow-sm ${
                          logDateFilter === dateStr 
                            ? 'bg-emerald-500 text-white border-emerald-500' 
                            : 'bg-emerald-50 text-emerald-600 border-emerald-200 hover:bg-emerald-100'
                        }`}
                      >
                        {dateStr}
                      </button>
                    ))}
                  </div>
                )}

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
                            return r.date === logDateFilter;
                          })
                          .map((reading) => (
                          <motion.tr 
                            key={reading.id} 
                            initial={{ opacity: 0, scale: 0.96, y: -6 }}
                            animate={{ 
                              opacity: 1, 
                              scale: 1, 
                              y: 0,
                              backgroundColor: highlightedReadingId === reading.id ? 'rgba(16, 185, 129, 0.15)' : 'transparent'
                            }}
                            transition={{ 
                              duration: 0.45, 
                              ease: [0.16, 1, 0.3, 1],
                              backgroundColor: { duration: highlightedReadingId === reading.id ? 0.2 : 2.2 }
                            }}
                            className={`border-b border-gray-100 hover:bg-emerald-50/40 transition-colors ${
                              highlightedReadingId === reading.id 
                                ? 'ring-2 ring-emerald-500/70 shadow-md z-10 relative bg-emerald-50/90 font-bold' 
                                : ''
                            }`}
                          >
                            <td className="p-2 border-r border-gray-100 font-bold text-gray-600">
                              <input 
                                type="date" 
                                value={reading.date}
                                onChange={(e) => updateDailyReading(reading.id, 'date', e.target.value)}
                                className="w-full bg-transparent text-center outline-none focus:bg-white focus:shadow-inner rounded py-1"
                              />
                            </td>
                            {([
                              'beforeBreakfast', 'afterBreakfast2h', 'beforeLunch', 'afterLunch2h',
                              'beforeDinner', 'afterDinner2h', 'beforeBed', 'duringSleep'
                            ] as const).map((field) => {
                              const extraForCell = reading.extraReadings?.filter(ex => getIntervalKey(ex.time) === field).sort((a,b) => a.time.localeCompare(b.time));
                              return (
                                <td key={field} className="p-2 border-r border-gray-100 align-top min-w-[100px]">
                                  <input 
                                    type="number" 
                                    value={reading[field] || ''}
                                    onChange={(e) => updateDailyReading(reading.id, field, e.target.value)}
                                    className="w-full bg-transparent text-center outline-none focus:bg-white focus:shadow-inner rounded py-1 font-bold text-gray-700"
                                    placeholder="-"
                                  />
                                  {extraForCell && extraForCell.length > 0 && (
                                    <div className="flex flex-col gap-1.5 mt-2 border-t border-gray-100 pt-2">
                                      {extraForCell.map(ex => (
                                        <motion.div initial={{ opacity: 0, scale: 0.85 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 0.25 }} key={ex.id} className="bg-emerald-50 text-emerald-800 text-[10px] rounded-md p-1.5 flex flex-col gap-1 text-left shadow-sm border border-emerald-100/50">
                                          <div className="flex justify-between items-center">
                                            <span className="font-black bg-emerald-200/50 px-1 rounded text-[9px]">{ex.time}</span>
                                            <button onClick={() => deleteExtraReading(reading.id, ex.id)} className="text-red-400 hover:text-red-600 transition-colors">
                                              <X className="w-3 h-3" />
                                            </button>
                                          </div>
                                          <span className="font-medium text-[9px] leading-tight text-emerald-600 line-clamp-2" title={ex.label}>{ex.label}</span>
                                          <input 
                                            type="number" 
                                            value={ex.mgdl}
                                            onChange={(e) => updateExtraReading(reading.id, ex.id, e.target.value)}
                                            className="w-full bg-white text-center outline-none focus:shadow-inner rounded py-1 font-black text-gray-700 mt-0.5 border border-transparent focus:border-emerald-200 transition-all"
                                          />
                                        </motion.div>
                                      ))}
                                    </div>
                                  )}
                                </td>
                              );
                            })}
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
                          </motion.tr>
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
                      if (entry.date.includes('T')) return getLocalYMD(new Date(entry.date)) === logDateFilter;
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
                          <p className="text-xs text-gray-400 font-medium">
                            {entry.date.includes('T') ? new Date(entry.date).toLocaleString(language === 'ar' ? 'ar-EG' : 'en-US') : entry.date}
                          </p>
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
                data-tour-id="tour-emergency-card"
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
                       secureStorage.setItem('hero_allergies', e.target.value);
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
                          secureStorage.setItem('hero_age', v.toString());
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
                          secureStorage.setItem('hero_weight', v.toString());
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
                          secureStorage.setItem('hero_max_dose', v.toString());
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
              className="space-y-8"
            >
              {/* Loaded Hero State Overview Card */}
              <div data-tour-id="tour-hero-card" className="neumorphic-card p-6 sm:p-8 space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <div className="space-y-1">
                    <p className="text-xs font-bold text-emerald-700 dark:text-emerald-400 uppercase tracking-wider">
                      {language === 'ar' ? 'الحالة النشطة للبطل' : 'Loaded Hero State'}
                    </p>
                    <h2 className="text-2xl font-black text-gray-800 dark:text-gray-100">
                      {userName || (language === 'ar' ? 'البطل' : 'Hero')}
                    </h2>
                    <p className="text-xs text-gray-500 dark:text-gray-400 flex flex-wrap items-center gap-2 tabular-nums">
                      <span>{userAge !== '' ? (language === 'ar' ? `${userAge} سنة` : `${userAge} yrs`) : '--'}</span>
                      <span aria-hidden="true">·</span>
                      <span>{userWeight !== '' ? `${userWeight} ${language === 'ar' ? 'كجم' : 'kg'}` : '--'}</span>
                      {birthDay !== '' && birthMonth !== '' && birthYear !== '' && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span>{`${birthDay}/${birthMonth}/${birthYear}`}</span>
                        </>
                      )}
                      <span aria-hidden="true">·</span>
                      <span className="text-emerald-700 dark:text-emerald-400 font-semibold">
                        {language === 'ar' ? 'مشفر بأمان' : 'Encrypted securely'}
                      </span>
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setShowTourGuide(true)}
                      className="min-h-[44px] px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-xs font-bold text-slate-800 dark:text-slate-100 flex items-center gap-1.5 transition-colors cursor-pointer"
                    >
                      <Compass className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                      <span>{language === 'ar' ? 'الدليل الإرشادي' : 'App Tour'}</span>
                    </button>
                    <button
                      type="button"
                      data-tour-id="tour-sync-button"
                      onClick={() => setShowAuthModal(true)}
                      className="min-h-[44px] px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-xs font-bold text-white flex items-center gap-1.5 transition-colors cursor-pointer shadow-sm"
                    >
                      <ShieldCheck className="w-4 h-4" />
                      <span>{language === 'ar' ? 'المزامنة المشفرة' : 'Encrypted Sync'}</span>
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2 border-t border-gray-100 dark:border-slate-800 text-center tabular-nums">
                  <div className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-800/50">
                    <p className="text-[11px] font-bold text-gray-500 dark:text-gray-400">{language === 'ar' ? 'القراءات المسجلة' : 'Readings'}</p>
                    <p className="text-xl font-black text-emerald-600 dark:text-emerald-400 mt-1">{dailyReadings.length}</p>
                  </div>
                  <div className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-800/50">
                    <p className="text-[11px] font-bold text-gray-500 dark:text-gray-400">{language === 'ar' ? 'الوجبات المسجلة' : 'Logged Meals'}</p>
                    <p className="text-xl font-black text-indigo-600 dark:text-indigo-400 mt-1">{history.length}</p>
                  </div>
                  <div className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-800/50">
                    <p className="text-[11px] font-bold text-gray-500 dark:text-gray-400">{language === 'ar' ? 'الأوسمة' : 'Badges'}</p>
                    <p className="text-xl font-black text-amber-600 dark:text-amber-400 mt-1">
                      {achievementStats.totalUnlocked}/{achievementStats.totalCount}
                    </p>
                  </div>
                  <div className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-800/50">
                    <p className="text-[11px] font-bold text-gray-500 dark:text-gray-400">{language === 'ar' ? 'الحد اليومي' : 'Daily Limit'}</p>
                    <p className="text-xl font-black text-slate-800 dark:text-slate-100 mt-1">
                      {maxDailyDose !== '' ? `${maxDailyDose} ${t.units}` : '--'}
                    </p>
                  </div>
                </div>

                {isSecretTestMode && (
                  <div className="p-4 rounded-2xl bg-gradient-to-r from-slate-950 via-purple-950/80 to-amber-950/60 border border-amber-400/50 text-white flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="flex items-center gap-2.5">
                      <div className="w-9 h-9 rounded-xl bg-amber-400 text-slate-950 flex items-center justify-center shrink-0 shadow">
                        <Zap size={18} className="fill-slate-950" />
                      </div>
                      <div>
                        <p className="text-xs font-black text-amber-300 font-mono">
                          {language === 'ar' ? '⚡ وضع الاختبار السري والمطور الخارق مُفعّل' : '⚡ Secret Test & God Mode Unlocked'}
                        </p>
                        <p className="text-[11px] text-slate-300">
                          {language === 'ar'
                            ? 'وصول سريع لفحص الـ 7 APIs، سجل الأكواد السري، ورفع بيانات كل الأبطال'
                            : 'Quick access to 7 APIs diagnostics, Secret Logs & full multi-hero cloud upload'}
                        </p>
                      </div>
                    </div>
                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => setActiveTab('godMode')}
                        className="px-3.5 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-black text-xs transition-all cursor-pointer flex items-center gap-1.5 shadow"
                      >
                        <Zap size={13} className="fill-slate-950" />
                        <span>{language === 'ar' ? 'لوحة God Mode' : 'God Mode Hub'}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setIsGodModeModalOpen(true)}
                        className="px-3 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-white font-bold text-xs border border-white/20 transition-all cursor-pointer"
                      >
                        {language === 'ar' ? 'نافذة الاختبار' : 'Test Modal'}
                      </button>
                      <button
                        type="button"
                        onClick={() => setIsSecretConsoleOpen(true)}
                        className="px-3 py-2 rounded-xl bg-violet-600/80 hover:bg-violet-500 text-white font-mono font-bold text-xs border border-violet-400/40 transition-all cursor-pointer flex items-center gap-1"
                      >
                        <Terminal size={13} />
                        <span>{language === 'ar' ? 'السجل السري' : 'Logs'}</span>
                      </button>
                    </div>
                  </div>
                )}
              </div>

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
                    "{currentQuote}"
                  </p>
                </div>
              </div>

              {/* Comprehensive Health Overview for the Hero (Apple HealthKit & Google Fit) */}
              <HeroHealthOverview
                language={language === 'ar' ? 'ar' : 'en'}
                heroName={userName}
                heroWeight={userWeight || 34.5}
                onOpenConnector={() => setShowGoogleHealthModal(true)}
              />

              {/* Comprehensive 29 Hero Badges & Achievements Hub */}
              <AchievementsHub
                language={language === 'ar' ? 'ar' : 'en'}
                userName={userName}
                evalResult={achievementStats}
                onRefresh={() => setAchievementRefreshNonce(prev => prev + 1)}
                onPreviewCelebration={handlePreviewAchievementCelebration}
              />

              {/* Daily Advices */}
              <section className="space-y-6">
                <h3 className="text-xl font-black text-gray-700 px-2 flex items-center gap-3">
                  <div className="p-2 bg-yellow-100 rounded-xl">
                    <Lightbulb className="w-6 h-6 text-yellow-500" />
                  </div>
                  <span>{language === 'ar' ? 'نصائح البطل اليومية' : 'Daily Hero Advices'}</span>
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {HERO_CONTENT.advices.map((advice, idx) => (
                    <div key={idx} className="neumorphic-card p-6 flex items-start gap-4 hover:scale-[1.02] transition-transform">
                      <div className="w-10 h-10 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center flex-shrink-0 mt-1 shadow-sm">
                        <CheckCircle2 className="w-6 h-6" />
                      </div>
                      <div className="space-y-1">
                        <p className="font-black text-slate-800 text-base">{advice[language === 'ar' ? 'ar' : 'en'].title}</p>
                        <p className="text-gray-600 font-medium leading-relaxed text-sm sm:text-base">{advice[language === 'ar' ? 'ar' : 'en'].text}</p>
                      </div>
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

          {/* Secret Code & Request Log History Tab View (STRICTLY Test Mode Only) */}
          {isSecretTestMode && activeTab === 'secretConsole' && (
            <motion.div
              key="secretConsole"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="space-y-6"
            >
              <SecretLogView
                language={language === 'ar' ? 'ar' : 'en'}
                userName={userName}
                onOpenConsoleModal={() => setIsSecretConsoleOpen(true)}
              />
            </motion.div>
          )}

          {/* God Mode & 7 APIs Hub Tab View (STRICTLY Test Mode Only) */}
          {isSecretTestMode && activeTab === 'godMode' && (
            <motion.div
              key="godMode"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="space-y-6"
            >
              <GodModeView
                language={language === 'ar' ? 'ar' : 'en'}
                userName={userName}
                heroId={activeHeroId || secureStorage.getItem('hero_active_id') || 'hero_test_mohammedsaid'}
                heroAge={userAge !== '' ? String(userAge) : undefined}
                dailyReadings={dailyReadings}
                history={history}
                allUserData={buildFullLocalSyncInput().allUserData}
                onCloudSyncSuccess={() => {
                  setCloudSyncStatus('synced');
                  setLastCloudSyncTime(Date.now());
                  showToast(language === 'ar' ? '☁️ تم رفع بيانات جميع المستخدمين بنجاح!' : '☁️ Uploaded all users data successfully!');
                }}
                onOpenGodModeModal={() => setIsGodModeModalOpen(true)}
                onOpenSecretConsole={() => setIsSecretConsoleOpen(true)}
                godModeEnabled={godModeEnabled}
                setGodModeEnabled={setGodModeEnabled}
                bypassRateLimits={bypassRateLimits}
                setBypassRateLimits={setBypassRateLimits}
                bypassDoseLimits={bypassDoseLimits}
                setBypassDoseLimits={setBypassDoseLimits}
                onInjectGlucoseReading={(val, note) => {
                  const todayYmd = getLocalYMD();
                  const newReading: DailyReading = {
                    id: Date.now().toString(),
                    date: todayYmd,
                    beforeBreakfast: val.toString(),
                    afterBreakfast2h: '',
                    beforeLunch: '',
                    afterLunch2h: '',
                    beforeDinner: '',
                    afterDinner2h: '',
                    beforeBed: '',
                    duringSleep: '',
                    notes: note || (language === 'ar' ? 'قراءة تجريبية من وضع الإله' : 'God Mode Test Injected Reading')
                  };
                  setDailyReadings(prev => [newReading, ...prev]);
                  showToast(language === 'ar' ? `⚡ تم حقن قراءة السكر (${val} mg/dL) بنجاح!` : `⚡ Injected glucose reading (${val} mg/dL)!`);
                }}
                onUnlockAllBadges={() => {
                  markHeroAchievementFlag('godModeUnlockedAll', true);
                  unlockAllAchievementsInStorage(activeHeroId);
                  showToast(language === 'ar' ? `🎉 تم فتح جميع الأوسمة والتحديات (${ACHIEVEMENTS_LIST.length} وساماً) لهذا البطل!` : `🎉 All ${ACHIEVEMENTS_LIST.length} badges & achievements unlocked for this hero!`);
                }}
                onTriggerParty={() => {
                  setShowBirthdayPartyModal(true);
                }}
                onTriggerSosTest={() => {
                  showToast(language === 'ar' ? '🚨 تم اختبار صفارة إنذار الـ SOS وإرسال الإحداثيات التجريبية بنجاح!' : '🚨 SOS siren & GPS test triggered successfully!');
                }}
              />
            </motion.div>
          )}
        </AnimatePresence>
        </PullToRefreshContainer>
      </main>

      {/* Settings Modal */}
      <AnimatePresence>
        {showSettingsModal && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 sm:p-6 backdrop-blur-md bg-black/50">
            <motion.div 
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 20 }}
              className={`neumorphic-card w-full ${isSecretTestMode && (settingsTab === 'logs' || settingsTab === 'godMode') ? 'max-w-4xl' : 'max-w-2xl'} p-6 sm:p-8 max-h-[90vh] overflow-y-auto space-y-6 transition-all duration-300`}
            >
              <div className="flex justify-between items-center border-b border-gray-100 dark:border-slate-800 pb-3">
                <h2 className="text-xl sm:text-2xl font-black text-gray-800 dark:text-gray-100 flex items-center gap-3">
                  <Settings className="w-6 h-6 sm:w-7 sm:h-7 text-emerald-600" />
                  {language === 'ar' ? 'الإعدادات والملف الطبي' : 'Settings & Medical File'}
                </h2>
                <button 
                  onClick={() => setShowSettingsModal(false)} 
                  className="p-2 hover:bg-gray-100 dark:hover:bg-slate-800 rounded-full transition-colors cursor-pointer"
                  title={language === 'ar' ? 'إغلاق' : 'Close'}
                >
                  <X className="w-6 h-6 text-gray-400" />
                </button>
              </div>

              {/* Settings Tabs */}
              <div className="flex flex-wrap gap-1.5 p-1.5 bg-gray-100 dark:bg-slate-800/80 rounded-2xl mb-2">
                <button
                  onClick={() => setSettingsTab('general')}
                  className={`py-2 px-3 rounded-xl text-[11px] sm:text-xs font-black uppercase tracking-wider transition-all duration-200 flex items-center justify-center gap-1.5 cursor-pointer ${settingsTab === 'general' ? 'bg-white dark:bg-slate-700 text-emerald-600 dark:text-emerald-400 shadow-sm font-black' : 'text-gray-500 hover:text-gray-800 dark:hover:text-gray-200'}`}
                >
                  <User className="w-3.5 h-3.5" />
                  <span>{language === 'ar' ? 'الملف الطبي' : 'Medical File'}</span>
                </button>
                <button
                  onClick={() => setSettingsTab('hotSettings')}
                  className={`py-2 px-3 rounded-xl text-[11px] sm:text-xs font-black uppercase tracking-wider transition-all duration-200 flex items-center justify-center gap-1.5 cursor-pointer ${settingsTab === 'hotSettings' ? 'bg-white dark:bg-slate-700 text-emerald-600 dark:text-emerald-400 shadow-sm font-black' : 'text-gray-500 hover:text-gray-800 dark:hover:text-gray-200'}`}
                >
                  <Flame className="w-3.5 h-3.5" />
                  <span>{language === 'ar' ? 'التحكم السريع' : 'Hot Settings'}</span>
                </button>
                <button
                  onClick={() => setSettingsTab('doctorSettings')}
                  className={`py-2 px-3 rounded-xl text-[11px] sm:text-xs font-black uppercase tracking-wider transition-all duration-200 flex items-center justify-center gap-1.5 cursor-pointer ${settingsTab === 'doctorSettings' ? 'bg-white dark:bg-slate-700 text-emerald-600 dark:text-emerald-400 shadow-sm font-black' : 'text-gray-500 hover:text-gray-800 dark:hover:text-gray-200'}`}
                >
                  <LifeBuoy className="w-3.5 h-3.5" />
                  <span>{language === 'ar' ? 'خطة الطبيب' : 'Doctor Plan'}</span>
                </button>

                {isSecretTestMode && (
                  <>
                    <button
                      onClick={() => setSettingsTab('api')}
                      className={`py-2 px-3 rounded-xl text-[11px] sm:text-xs font-black uppercase tracking-wider transition-all duration-200 flex items-center justify-center gap-1.5 cursor-pointer ${settingsTab === 'api' ? 'bg-white dark:bg-slate-700 text-emerald-600 dark:text-emerald-400 shadow-sm font-black' : 'text-gray-500 hover:text-gray-800 dark:hover:text-gray-200'}`}
                    >
                      <Key className="w-3.5 h-3.5" />
                      <span>{language === 'ar' ? 'ربط الـ API' : 'API Keys'}</span>
                    </button>
                    <button
                      onClick={() => setSettingsTab('scanner')}
                      className={`py-2 px-3 rounded-xl text-[11px] sm:text-xs font-black uppercase tracking-wider transition-all duration-200 flex items-center justify-center gap-1.5 cursor-pointer ${settingsTab === 'scanner' ? 'bg-white dark:bg-slate-700 text-emerald-600 dark:text-emerald-400 shadow-sm font-black' : 'text-gray-500 hover:text-gray-800 dark:hover:text-gray-200'}`}
                    >
                      <ShieldCheck className="w-3.5 h-3.5" />
                      <span>{language === 'ar' ? 'فاحص Playwright والأمان 🛡️' : 'Playwright & Security 🛡️'}</span>
                    </button>
                    <button
                      onClick={() => setSettingsTab('logs')}
                      className={`py-2 px-3 rounded-xl text-[11px] sm:text-xs font-black uppercase tracking-wider transition-all duration-200 flex items-center justify-center gap-1.5 cursor-pointer ${settingsTab === 'logs' ? 'bg-violet-600 text-white shadow-md font-mono' : 'text-violet-600 dark:text-violet-400 hover:bg-violet-100/50 dark:hover:bg-violet-950/40'}`}
                    >
                      <Terminal className="w-3.5 h-3.5 text-emerald-400" />
                      <span>{language === 'ar' ? 'سجل الأكواد 💻' : 'Console Log 💻'}</span>
                    </button>
                    <button
                      onClick={() => setSettingsTab('godMode')}
                      className={`py-2 px-3 rounded-xl text-[11px] sm:text-xs font-black uppercase tracking-wider transition-all duration-200 flex items-center justify-center gap-1.5 cursor-pointer ${settingsTab === 'godMode' ? 'bg-gradient-to-r from-amber-500 to-purple-600 text-slate-950 shadow-md font-black' : 'text-amber-600 dark:text-amber-400 hover:bg-amber-100/50 dark:hover:bg-amber-950/40'}`}
                    >
                      <Zap className="w-3.5 h-3.5 fill-current" />
                      <span>{language === 'ar' ? 'وضع المطور ⚡' : 'God Mode ⚡'}</span>
                    </button>
                  </>
                )}
              </div>

               {settingsTab === 'general' ? (
                <div className="space-y-8 animate-fadeIn">
                  {/* Emergency Profile Section */}
                  <section className="space-y-6">
                <div className="flex items-center justify-between border-b border-gray-100 pb-2">
                  <h3 className="text-sm font-black text-gray-400 uppercase tracking-widest flex items-center gap-2">
                    <LifeBuoy className="w-4 h-4 text-red-500" />
                    {language === 'ar' ? 'ملف الطوارئ والأمان' : 'Emergency & Safety Profile'}
                  </h3>
                </div>

                {/* Gender Selector in Settings */}
                <div className="space-y-2">
                  <label className="text-[11px] font-black text-gray-500 uppercase flex items-center gap-2 px-2">
                    <User size={12} className="text-emerald-500" />
                    {language === 'ar' ? 'الجنس' : 'Gender'}
                  </label>
                  <div className="grid grid-cols-2 gap-3">
                    <button
                      type="button"
                      onClick={() => {
                        setUserGender('male');
                        secureStorage.setItem('hero_gender', 'male');
                      }}
                      className={`py-3 px-4 rounded-2xl font-bold flex items-center justify-center gap-2 transition-all cursor-pointer ${
                        userGender === 'male'
                          ? 'bg-blue-500 text-white shadow-md'
                          : 'bg-gray-100 dark:bg-slate-800 text-gray-600 dark:text-gray-300'
                      }`}
                    >
                      <span>👦</span>
                      <span>{language === 'ar' ? 'ذكر (بطل 👦)' : 'Male (Boy)'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setUserGender('female');
                        secureStorage.setItem('hero_gender', 'female');
                      }}
                      className={`py-3 px-4 rounded-2xl font-bold flex items-center justify-center gap-2 transition-all cursor-pointer ${
                        userGender === 'female'
                          ? 'bg-pink-500 text-white shadow-md'
                          : 'bg-gray-100 dark:bg-slate-800 text-gray-600 dark:text-gray-300'
                      }`}
                    >
                      <span>👧</span>
                      <span>{language === 'ar' ? 'أنثى (بطلة 👧)' : 'Female (Girl)'}</span>
                    </button>
                  </div>
                </div>

                {/* Hero Name & Birth Date Fields inside Medical File */}
                <div className="space-y-4">
                  <div className="space-y-2">
                    <label className="text-[11px] font-black text-gray-500 uppercase flex items-center gap-2 px-2">
                      <User size={12} className="text-emerald-500" />
                      {t.heroNameLabel}
                    </label>
                    <input
                      type="text"
                      value={userName}
                      onChange={(e) => {
                        const val = e.target.value;
                        setUserName(val);
                        secureStorage.setItem('hero_name', val);
                      }}
                      className="w-full p-4 rounded-2xl neumorphic-inset border-none outline-none text-base font-bold text-center text-gray-700 dark:text-gray-100"
                      placeholder="..."
                    />
                  </div>

                  <div className="space-y-2">
                    <label className="text-[11px] font-black text-gray-500 uppercase flex items-center gap-2 px-2">
                      <Calendar size={12} className="text-emerald-500" />
                      {language === 'ar' ? 'تاريخ الميلاد (اليوم / الشهر / السنة)' : 'Birth Date (Day / Month / Year)'}
                    </label>
                    <div className="grid grid-cols-3 gap-3">
                      <input
                        type="number"
                        min={1}
                        max={31}
                        value={birthDay}
                        onChange={(e) => {
                          const val = e.target.value === '' ? '' : Number(e.target.value);
                          setBirthDay(val);
                          secureStorage.setItem('hero_birth_day', val === '' ? '' : String(val));
                        }}
                        className="w-full p-3.5 rounded-2xl neumorphic-inset border-none outline-none text-sm font-bold text-center text-gray-700 dark:text-gray-100"
                        placeholder={language === 'ar' ? 'اليوم' : 'Day'}
                      />
                      <input
                        type="number"
                        min={1}
                        max={12}
                        value={birthMonth}
                        onChange={(e) => {
                          const val = e.target.value === '' ? '' : Number(e.target.value);
                          setBirthMonth(val);
                          secureStorage.setItem('hero_birth_month', val === '' ? '' : String(val));
                        }}
                        className="w-full p-3.5 rounded-2xl neumorphic-inset border-none outline-none text-sm font-bold text-center text-gray-700 dark:text-gray-100"
                        placeholder={language === 'ar' ? 'الشهر' : 'Month'}
                      />
                      <input
                        type="number"
                        min={1950}
                        max={2035}
                        value={birthYear}
                        onChange={(e) => {
                          const val = e.target.value === '' ? '' : Number(e.target.value);
                          setBirthYear(val);
                          secureStorage.setItem('hero_birth_year', val === '' ? '' : String(val));
                        }}
                        className="w-full p-3.5 rounded-2xl neumorphic-inset border-none outline-none text-sm font-bold text-center text-gray-700 dark:text-gray-100"
                        placeholder={language === 'ar' ? 'السنة' : 'Year'}
                      />
                    </div>
                  </div>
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
                        secureStorage.setItem('hero_age', val.toString());
                      }}
                      className="w-full p-4 rounded-2xl neumorphic-inset border-none outline-none text-lg font-bold text-center text-gray-700 dark:text-gray-100"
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
                        secureStorage.setItem('hero_weight', val.toString());
                      }}
                      className="w-full p-4 rounded-2xl neumorphic-inset border-none outline-none text-lg font-bold text-center text-gray-700 dark:text-gray-100"
                      placeholder="--"
                    />
                  </div>
                  <div className="space-y-2 col-span-1 sm:col-span-2">
                    <label className="text-[11px] font-black text-gray-500 uppercase flex items-center gap-2 px-2">
                      <Target size={12} className="text-emerald-500" />
                      {language === 'ar' ? 'الجرعة اليومية القصوى المحددة (وحدة أنسولين)' : 'Max Daily Insulin Limit (Units)'}
                    </label>
                    <input 
                      type="number" 
                      value={maxDailyDose}
                      onChange={(e) => {
                        const val = e.target.value !== '' ? Number(e.target.value) : '';
                        setMaxDailyDose(val);
                        if (val !== '') secureStorage.setItem('hero_max_dose', val.toString());
                      }}
                      className="w-full p-4 rounded-2xl neumorphic-inset border-none outline-none text-lg font-bold text-center text-gray-700 dark:text-gray-100"
                      placeholder="40"
                    />
                  </div>

                  {/* Per-Meal I:C Ratio Settings */}
                  <div className="space-y-3 col-span-1 sm:col-span-2 pt-2 border-t border-gray-100 dark:border-slate-800">
                    <label className="text-[11px] font-black text-gray-500 uppercase flex items-center gap-2 px-2">
                      <Target size={12} className="text-emerald-500" />
                      {language === 'ar' ? 'معامل الكربوهيدرات لكل وجبة (جرام لكل وحدة أنسولين)' : 'Carb Ratio Per Meal (Grams per Unit)'}
                    </label>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                      <div className="space-y-1">
                        <span className="text-[11px] font-black text-gray-600 dark:text-gray-300 block text-center">الإفطار 🌅</span>
                        <input
                          type="number"
                          value={breakfastIc}
                          onChange={(e) => updateMealIc('breakfast', Number(e.target.value))}
                          className="w-full p-3 rounded-xl neumorphic-inset border-none outline-none text-base font-bold text-center text-emerald-600 dark:text-emerald-400"
                          placeholder="15"
                        />
                      </div>
                      <div className="space-y-1">
                        <span className="text-[11px] font-black text-gray-600 dark:text-gray-300 block text-center">الغداء ☀️</span>
                        <input
                          type="number"
                          value={lunchIc}
                          onChange={(e) => updateMealIc('lunch', Number(e.target.value))}
                          className="w-full p-3 rounded-xl neumorphic-inset border-none outline-none text-base font-bold text-center text-emerald-600 dark:text-emerald-400"
                          placeholder="18"
                        />
                      </div>
                      <div className="space-y-1">
                        <span className="text-[11px] font-black text-gray-600 dark:text-gray-300 block text-center">العشاء 🌙</span>
                        <input
                          type="number"
                          value={dinnerIc}
                          onChange={(e) => updateMealIc('dinner', Number(e.target.value))}
                          className="w-full p-3 rounded-xl neumorphic-inset border-none outline-none text-base font-bold text-center text-emerald-600 dark:text-emerald-400"
                          placeholder="12"
                        />
                      </div>
                      <div className="space-y-1">
                        <span className="text-[11px] font-black text-gray-600 dark:text-gray-300 block text-center">سناك 🍎</span>
                        <input
                          type="number"
                          value={snackIc}
                          onChange={(e) => updateMealIc('snack', Number(e.target.value))}
                          className="w-full p-3 rounded-xl neumorphic-inset border-none outline-none text-base font-bold text-center text-emerald-600 dark:text-emerald-400"
                          placeholder="20"
                        />
                      </div>
                    </div>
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
                      {emergencyPhones.length === 0 ? (
                        <div className="relative group">
                          <input 
                            type="tel" 
                            value=""
                            onChange={(e) => {
                              if (e.target.value) {
                                const newPhones = [e.target.value];
                                setEmergencyPhones(newPhones);
                                secureStorage.setItem('hero_emergency_phone', JSON.stringify(newPhones));
                                updateActiveHeroInList({ emergencyPhones: newPhones });
                              }
                            }}
                            className="w-full p-4 rounded-2xl neumorphic-inset border-none outline-none text-base font-bold text-center text-gray-700"
                            placeholder={language === 'ar' ? 'أدخل رقم الطوارئ (مثال: 01012345678)' : 'Enter emergency phone (e.g. 01012345678)'}
                          />
                        </div>
                      ) : (
                        emergencyPhones.map((phone, idx) => (
                          <div key={idx} className="relative group">
                            <input 
                              type="tel" 
                              value={phone}
                              onChange={(e) => {
                                const newPhones = [...emergencyPhones];
                                newPhones[idx] = e.target.value;
                                setEmergencyPhones(newPhones);
                                secureStorage.setItem('hero_emergency_phone', JSON.stringify(newPhones));
                                updateActiveHeroInList({ emergencyPhones: newPhones });
                              }}
                              className="w-full p-4 rounded-2xl neumorphic-inset border-none outline-none text-base font-bold pr-12 text-center text-gray-700"
                              placeholder="000 000 000"
                            />
                            <button 
                              onClick={() => {
                                const newPhones = emergencyPhones.filter((_, i) => i !== idx);
                                setEmergencyPhones(newPhones);
                                secureStorage.setItem('hero_emergency_phone', JSON.stringify(newPhones));
                                updateActiveHeroInList({ emergencyPhones: newPhones });
                              }}
                              className="absolute right-3 top-1/2 -translate-y-1/2 p-2 text-red-400 hover:text-red-500 transition-colors bg-white/50 rounded-lg backdrop-blur-sm"
                            >
                              <Trash2 size={16} />
                            </button>
                          </div>
                        ))
                      )}
                      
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
                      secureStorage.setItem('hero_allergies', e.target.value);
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

              {/* App Scale Section */}
              <section className="space-y-4">
                <h3 className="text-sm font-black text-gray-400 uppercase tracking-widest flex items-center gap-2">
                  <Scale className="w-4 h-4 text-emerald-500" />
                  {language === 'ar' ? 'حجم التطبيق والمقاس' : 'App Scale & Font Size'}
                </h3>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  {[
                    { id: 'compact', labelEn: 'Compact', labelAr: 'مدمج (صغير)', size: '14px' },
                    { id: 'normal', labelEn: 'Normal', labelAr: 'طبيعي', size: '16px' },
                    { id: 'cozy', labelEn: 'Cozy', labelAr: 'مريح (متوسط)', size: '18px' },
                    { id: 'large', labelEn: 'Large', labelAr: 'كبير', size: '20px' }
                  ].map((s) => (
                    <button
                      key={s.id}
                      onClick={() => setAppScale(s.id as any)}
                      className={`p-3 rounded-2xl text-center transition-all flex flex-col items-center justify-center border-2 ${appScale === s.id ? 'bg-emerald-100 text-emerald-600 font-black border-emerald-500' : 'bg-gray-50 border-transparent hover:bg-gray-100'}`}
                    >
                      <p className="text-sm font-bold">{language === 'ar' ? s.labelAr : s.labelEn}</p>
                      <p className="text-[10px] opacity-70 mt-1">{s.size}</p>
                    </button>
                  ))}
                </div>
              </section>

              {/* App Theme Section */}
              <section className="space-y-4">
                <h3 className="text-sm font-black text-gray-400 uppercase tracking-widest flex items-center gap-2">
                  {darkMode ? <Moon className="w-4 h-4 text-emerald-400" /> : <Sun className="w-4 h-4 text-amber-500" />}
                  {language === 'ar' ? 'مظهر التطبيق' : 'App Theme'}
                </h3>
                <div className="grid grid-cols-2 gap-4">
                  <button
                    onClick={() => setDarkMode(false)}
                    className={`p-4 rounded-2xl flex items-center justify-center gap-3 transition-all border-2 ${!darkMode ? 'bg-emerald-100 text-emerald-600 font-black border-emerald-500' : 'bg-gray-50 border-transparent text-gray-400 hover:bg-gray-100'}`}
                  >
                    <Sun className="w-5 h-5 shrink-0 text-amber-500" />
                    <span className="font-bold text-sm">{language === 'ar' ? 'مضيء' : 'Light'}</span>
                  </button>
                  <button
                    onClick={() => setDarkMode(true)}
                    className={`p-4 rounded-2xl flex items-center justify-center gap-3 transition-all border-2 ${darkMode ? 'bg-emerald-100 text-emerald-600 font-black border-emerald-500' : 'bg-gray-50 border-transparent text-gray-400 hover:bg-gray-100'}`}
                  >
                    <Moon className="w-5 h-5 shrink-0 text-indigo-400" />
                    <span className="font-bold text-sm">{language === 'ar' ? 'داكن' : 'Dark'}</span>
                  </button>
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
                    onClick={handleDriveBackup}
                    disabled={isDriveSyncing}
                    className="p-4 rounded-2xl bg-white border-2 border-gray-100 hover:border-blue-500 transition-all flex items-center gap-4 disabled:opacity-50"
                  >
                    <div className="p-3 bg-blue-100 rounded-xl text-blue-600">
                      <Cloud className={`w-6 h-6 ${isDriveSyncing ? 'animate-pulse' : ''}`} />
                    </div>
                    <div className="text-left">
                      <p className="font-bold text-gray-800">{language === 'ar' ? 'حفظ على جوجل درايف' : 'Save to Drive'}</p>
                      <p className="text-[10px] text-gray-400 uppercase font-black">Cloud Sync</p>
                    </div>
                  </button>
                  <button 
                    onClick={handleDriveRestore}
                    disabled={isDriveSyncing}
                    className="p-4 rounded-2xl bg-white border-2 border-gray-100 hover:border-blue-500 transition-all flex items-center gap-4 disabled:opacity-50"
                  >
                    <div className="p-3 bg-blue-100 rounded-xl text-blue-600">
                      <Download className={`w-6 h-6 ${isDriveSyncing ? 'animate-pulse' : ''}`} />
                    </div>
                    <div className="text-left">
                      <p className="font-bold text-gray-800">{language === 'ar' ? 'استعادة من درايف' : 'Load from Drive'}</p>
                      <p className="text-[10px] text-gray-400 uppercase font-black">Cloud Sync</p>
                    </div>
                  </button>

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

                <DualCloudSyncCard
                  language={language === 'ar' ? 'ar' : 'en'}
                  heroId={activeHeroId || secureStorage.getItem('hero_active_id') || 'default_hero'}
                  heroName={userName || 'Hero'}
                  heroAge={userAge !== '' ? String(userAge) : undefined}
                  allUserData={buildFullLocalSyncInput().allUserData}
                  dailyReadings={dailyReadings}
                  history={history}
                  isTestMode={isSecretTestMode}
                  onActivateTestAccount={handleActivateTestAccount}
                  onOpenAuthModal={() => setShowAuthModal(true)}
                  onSyncCompleted={() => {
                    setCloudSyncStatus('synced');
                    setLastCloudSyncTime(Date.now());
                  }}
                  showToast={showToast}
                />
              </section>

              {/* Tour Guide & Full Permissions Section */}
              <section className="space-y-3 pt-4 border-t border-gray-100 dark:border-slate-800 text-start" dir={isRtl ? 'rtl' : 'ltr'}>
                <h3 className="text-sm font-black text-gray-400 uppercase tracking-widest flex items-center gap-2">
                  <Compass className="w-4 h-4 text-emerald-500" />
                  {language === 'ar' ? 'الدليل الإرشادي والأذونات' : 'App Tour & Permissions'}
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => {
                      setShowSettingsModal(false);
                      setShowTourGuide(true);
                    }}
                    className="min-h-[44px] p-4 rounded-2xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800/60 hover:bg-emerald-100/70 transition-colors flex items-center gap-3 text-start cursor-pointer"
                  >
                    <Compass className="w-5 h-5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                    <span className="text-xs font-black text-emerald-900 dark:text-emerald-200">
                      {language === 'ar' ? 'بدء الدليل الإرشادي للتطبيق' : 'Start Interactive App Tour'}
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      await requestAllAppPermissions({ includeMedia: true });
                      showToast(
                        language === 'ar'
                          ? '✓ تم طلب وتحديث جميع الأذونات بنجاح'
                          : '✓ Requested & refreshed all required permissions'
                      );
                    }}
                    className="min-h-[44px] p-4 rounded-2xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:bg-slate-200/70 transition-colors flex items-center gap-3 text-start cursor-pointer"
                  >
                    <ShieldCheck className="w-5 h-5 text-slate-700 dark:text-slate-300 shrink-0" />
                    <span className="text-xs font-black text-slate-800 dark:text-slate-100">
                      {language === 'ar' ? 'تفعيل جميع الأذونات المطلوبة' : 'Request All Permissions'}
                    </span>
                  </button>
                </div>
              </section>

              {/* Automatic Background Backups Section */}
              <section className="space-y-4 pt-4 border-t border-gray-100 text-start" dir={isRtl ? 'rtl' : 'ltr'}>
                <div className="flex justify-between items-center border-b border-gray-100 pb-2">
                  <h3 className="text-sm font-black text-gray-400 uppercase tracking-widest flex items-center gap-2">
                    <Database className="w-4 h-4 text-emerald-500" />
                    {language === 'ar' ? 'النسخ الاحتياطي التلقائي (الخلفية)' : 'Automatic Background Backups'}
                  </h3>
                  {autoBackups.length > 0 && (
                    <button
                      onClick={clearAllAutoBackups}
                      className="text-xs font-bold text-red-500 hover:text-red-700 transition-colors flex items-center gap-1"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      {language === 'ar' ? 'حذف جميع النسخ' : 'Delete All Backups'}
                    </button>
                  )}
                </div>
                <p className="text-xs text-gray-400 leading-relaxed">
                  {language === 'ar' 
                    ? 'يتم تلقائياً حفظ نسخة احتياطية محلية آمنة لبياناتك في الخلفية في كل مرة تضيف فيها سجلاً يومياً جديداً لضمان عدم فقدان البيانات.' 
                    : 'A secure, offline local backup of your JSON log data is automatically created in the background every time you add a new daily record, ensuring zero data loss.'}
                </p>
                <div className="flex gap-2">
                  <button
                    onClick={() => triggerAutoBackup('manual')}
                    className="px-4 py-2 bg-emerald-50 text-emerald-700 hover:bg-emerald-100 rounded-xl text-xs font-black transition-colors flex items-center gap-2"
                  >
                    <Plus className="w-4 h-4" />
                    {language === 'ar' ? 'إنشاء نسخة احتياطية الآن' : 'Create Backup Now'}
                  </button>
                </div>

                <div className="space-y-2 mt-3">
                  {autoBackups.length === 0 ? (
                    <div className="p-6 text-center border-2 border-dashed border-gray-100 rounded-2xl text-xs text-gray-400 font-bold italic">
                      {language === 'ar' 
                        ? 'لا توجد نسخ احتياطية تلقائية محفوظة بعد. سيتم إنشاء نسخة تلقائياً عند إضافة سجل جديد.' 
                        : 'No automatic backups saved yet. One will be created automatically when you add a new record.'}
                    </div>
                  ) : (
                    <div className="divide-y divide-gray-100 bg-gray-50/50 rounded-2xl border border-gray-100 overflow-hidden max-h-[220px] overflow-y-auto">
                      {autoBackups.map((backup) => (
                        <div key={backup.id} className="p-3.5 flex items-center justify-between gap-4 text-xs hover:bg-gray-50 transition-colors">
                          <div className="flex-1 space-y-0.5 text-left" dir={isRtl ? 'rtl' : 'ltr'}>
                            <div className="flex items-center gap-2">
                              <span className="font-bold text-gray-700">{backup.dateStr}</span>
                              <span className="px-1.5 py-0.5 text-[9px] font-black bg-emerald-100 text-emerald-800 rounded">
                                {backup.dailyReadingsCount} {language === 'ar' ? 'سجلات' : 'records'}
                              </span>
                            </div>
                            <p className="text-[10px] text-gray-400 font-bold">{backup.reason}</p>
                          </div>
                          <div className="flex items-center gap-1">
                            <button
                              onClick={() => restoreAutoBackup(backup)}
                              className="p-2 text-emerald-600 hover:bg-emerald-100 rounded-lg transition-colors flex items-center gap-1 font-bold text-[11px]"
                              title={language === 'ar' ? 'استعادة هذه النسخة' : 'Restore this backup'}
                            >
                              <RotateCcw className="w-3.5 h-3.5" />
                              <span className="hidden sm:inline">{language === 'ar' ? 'استعادة' : 'Restore'}</span>
                            </button>
                            <button
                              onClick={() => deleteAutoBackup(backup.id)}
                              className="p-2 text-red-500 hover:bg-red-100 rounded-lg transition-colors flex items-center gap-1 font-bold text-[11px]"
                              title={language === 'ar' ? 'حذف' : 'Delete'}
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </section>

              {/* Developer & System Tools Section in General Settings (STRICTLY Test Mode Only) */}
              {isSecretTestMode && (
              <section className="space-y-4 pt-4 border-t border-gray-100 dark:border-slate-800 text-start" dir={isRtl ? 'rtl' : 'ltr'}>
                <div className="flex justify-between items-center border-b border-gray-100 dark:border-slate-800 pb-2">
                  <h3 className="text-sm font-black text-violet-600 dark:text-violet-400 uppercase tracking-widest flex items-center gap-2">
                    <Cpu className="w-4 h-4" />
                    {language === 'ar' ? 'أدوات المطور وسجل النظام (Developer & Diagnostics)' : 'Developer Tools & Diagnostics'}
                  </h3>
                  <span className="text-[10px] font-mono font-black text-emerald-600 dark:text-emerald-400 bg-emerald-100 dark:bg-emerald-950/80 px-2 py-0.5 rounded-full border border-emerald-300 dark:border-emerald-700">
                    LIVE
                  </span>
                </div>
                
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {/* Console Log Quick Card */}
                  <button
                    type="button"
                    onClick={() => setSettingsTab('logs')}
                    className="p-4 rounded-2xl bg-gradient-to-br from-slate-900 via-slate-950 to-violet-950 border border-violet-500/40 hover:border-violet-400 text-white flex items-start gap-3 transition-all cursor-pointer shadow-md text-start group active:scale-[0.98]"
                  >
                    <div className="p-2.5 rounded-xl bg-violet-500/20 text-emerald-400 border border-violet-500/30 shrink-0">
                      <Terminal size={20} className="animate-pulse" />
                    </div>
                    <div>
                      <span className="font-mono font-black text-xs text-violet-200 group-hover:text-white block">
                        {language === 'ar' ? 'سجل الأكواد والطلبات (Console Log 💻)' : 'Console & Request Log 💻'}
                      </span>
                      <p className="text-[11px] text-slate-400 mt-1 leading-snug">
                        {language === 'ar' ? 'فحص حركة الشبكة ونداءات الـ API وسجل الأخطاء' : 'Live network payloads, error console traces and telemetry'}
                      </p>
                    </div>
                  </button>

                  {/* God Mode Quick Card */}
                  <button
                    type="button"
                    onClick={() => setSettingsTab('godMode')}
                    className="p-4 rounded-2xl bg-gradient-to-br from-slate-900 via-amber-950/40 to-purple-950/40 border border-amber-500/40 hover:border-amber-400 text-white flex items-start gap-3 transition-all cursor-pointer shadow-md text-start group active:scale-[0.98]"
                  >
                    <div className="p-2.5 rounded-xl bg-amber-500/20 text-amber-300 border border-amber-500/30 shrink-0">
                      <Zap size={20} className="fill-amber-300 animate-bounce" />
                    </div>
                    <div>
                      <span className="font-mono font-black text-xs text-amber-200 group-hover:text-white block">
                        {language === 'ar' ? 'وضع المطور الخارق (God Mode ⚡)' : 'God Mode & 7 APIs Hub ⚡'}
                      </span>
                      <p className="text-[11px] text-slate-400 mt-1 leading-snug">
                        {language === 'ar' ? 'فحص اتصالات الـ 7 APIs، تجاوز حدود الأمان وحقن البيانات' : 'Test all 7 APIs, bypass safety rate limits & inject sandbox data'}
                      </p>
                    </div>
                  </button>
                </div>
              </section>
              )}
            </div>
          ) : settingsTab === 'hotSettings' ? (
            <div className="space-y-6 animate-fadeIn text-start" dir={isRtl ? 'rtl' : 'ltr'}>
              {/* Blood Sugar targets & ISF */}
              <div className="bg-white/40 dark:bg-slate-800/20 p-6 rounded-3xl border border-gray-100 dark:border-slate-800 space-y-6">
                <h3 className="text-lg font-black text-gray-800 dark:text-gray-100 flex items-center gap-2 border-b border-gray-100 dark:border-slate-800 pb-2">
                  <Target className="w-5 h-5 text-emerald-500" />
                  {language === 'ar' ? 'أهداف السكر والمعاملات السريعة' : 'Blood Sugar Targets & Factors'}
                </h3>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {/* Target Low */}
                  <div className="space-y-2">
                    <label className="text-xs font-black text-gray-500 uppercase px-1 block">
                      {language === 'ar' ? 'الحد الأدنى المستهدف (مجم)' : 'Target Low Threshold (mg/dL)'}
                    </label>
                    <input 
                      type="number"
                      value={lowSugarThreshold}
                      onChange={(e) => {
                        const val = e.target.value ? Number(e.target.value) : 70;
                        setLowSugarThreshold(val);
                        secureStorage.setItem('hero_low_threshold', val.toString());
                      }}
                      className="w-full p-3 rounded-2xl bg-gray-50 dark:bg-slate-900 border-none outline-none text-base font-bold text-center text-gray-700 dark:text-gray-200"
                    />
                  </div>

                  {/* Target High */}
                  <div className="space-y-2">
                    <label className="text-xs font-black text-gray-500 uppercase px-1 block">
                      {language === 'ar' ? 'الحد الأقصى المستهدف (مجم)' : 'Target High Threshold (mg/dL)'}
                    </label>
                    <input 
                      type="number"
                      value={highSugarThreshold}
                      onChange={(e) => {
                        const val = e.target.value ? Number(e.target.value) : 230;
                        setHighSugarThreshold(val);
                        secureStorage.setItem('hero_high_threshold', val.toString());
                      }}
                      className="w-full p-3 rounded-2xl bg-gray-50 dark:bg-slate-900 border-none outline-none text-base font-bold text-center text-gray-700 dark:text-gray-200"
                    />
                  </div>

                  {/* ISF Correction Factor */}
                  <div className="space-y-2 sm:col-span-2">
                    <label className="text-xs font-black text-gray-500 uppercase px-1 block">
                      {language === 'ar' ? 'معامل حساسية الأنسولين (ISF) - (مجم لكل وحدة)' : 'Insulin Sensitivity Factor (ISF) - (mg/dL per unit)'}
                    </label>
                    <input 
                      type="number"
                      value={isfFactor}
                      onChange={(e) => {
                        const val = e.target.value ? Number(e.target.value) : 50;
                        setIsfFactor(val);
                        secureStorage.setItem('hero_isf_factor', val.toString());
                      }}
                      className="w-full p-3 rounded-2xl bg-gray-50 dark:bg-slate-900 border-none outline-none text-base font-bold text-center text-gray-700 dark:text-gray-200"
                    />
                    <p className="text-[10px] text-gray-400 font-bold px-1 mt-1 leading-relaxed">
                      {language === 'ar' 
                        ? 'يمثل كمية هبوط السكر التي تسببها وحدة واحدة من الأنسولين سريع المفعول لضبط الجرعات التصحيحية.'
                        : 'Represents how much blood sugar drops from 1 unit of fast-acting insulin.'}
                    </p>
                  </div>
                </div>
              </div>

              {/* Notifications and Reminders */}
              <div className="bg-white/40 dark:bg-slate-800/20 p-6 rounded-3xl border border-gray-100 dark:border-slate-800 space-y-6">
                <h3 className="text-lg font-black text-gray-800 dark:text-gray-100 flex items-center gap-2 border-b border-gray-100 dark:border-slate-800 pb-2">
                  <Bell className="w-5 h-5 text-emerald-500" />
                  {language === 'ar' ? 'التنبيهات ومواعيد التذكير' : 'Notifications & Reminders'}
                </h3>

                <div className="space-y-4">
                  {/* Lantos Time */}
                  <div className="space-y-2">
                    <label className="text-xs font-black text-gray-500 uppercase px-1 block">
                      {language === 'ar' ? 'موعد جرعة لانتوس/ديجلوديك اليومية' : 'Daily Basal (Lantus) Injection Time'}
                    </label>
                    <input 
                      type="time"
                      value={degludecTime}
                      onChange={(e) => setDegludecTime(e.target.value)}
                      className="w-full p-3 rounded-2xl bg-gray-50 dark:bg-slate-900 border-none outline-none text-base font-bold text-center text-gray-700 dark:text-gray-200"
                    />
                    <p className="text-[11px] text-emerald-600 dark:text-emerald-400 font-bold flex items-center gap-1.5 px-1">
                      <Bell className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                      <span>
                        {language === 'ar' 
                          ? `التنبيه المسبق قبل 15 دقيقة: ${get15MinBefore(degludecTime).displayStr}` 
                          : `Gentle 15m pre-injection nudge scheduled at: ${get15MinBefore(degludecTime).displayStr}`}
                      </span>
                    </p>
                  </div>

                  {/* Notification gap */}
                  <div className="space-y-2">
                    <label className="text-xs font-black text-gray-500 uppercase px-1 block">
                      {language === 'ar' ? 'المدة الزمنية للتذكير بفحص السكر بعد الجرعة (بالدقائق)' : 'Time Gap for Glucose Check Reminder (minutes)'}
                    </label>
                    <input 
                      type="number"
                      value={notificationGapMinutes}
                      onChange={(e) => {
                        const val = e.target.value ? Number(e.target.value) : 120;
                        setNotificationGapMinutes(val);
                        secureStorage.setItem('hero_notification_gap', val.toString());
                      }}
                      className="w-full p-3 rounded-2xl bg-gray-50 dark:bg-slate-900 border-none outline-none text-base font-bold text-center text-gray-700 dark:text-gray-200"
                    />
                  </div>

                  {/* Cumulative sugar reminder */}
                  <div className="space-y-2">
                    <label className="text-xs font-black text-gray-500 uppercase px-1 block">
                      {language === 'ar' ? 'تذكير فحص السكر التراكمي (بالأشهر)' : 'HbA1c Reminder Interval (months)'}
                    </label>
                    <select 
                      value={hba1cReminderMonths}
                      onChange={(e) => {
                        const val = Number(e.target.value);
                        setHba1cReminderMonths(val);
                        secureStorage.setItem('hero_hba1c_reminder_months', val.toString());
                      }}
                      className="w-full p-3 rounded-2xl bg-gray-50 dark:bg-slate-900 border-none outline-none text-base font-bold text-center text-gray-700 dark:text-gray-200"
                    >
                      <option value={1}>{language === 'ar' ? 'كل شهر (30 يوم)' : 'Every Month (30 Days)'}</option>
                      <option value={2}>{language === 'ar' ? 'كل شهرين (60 يوم)' : 'Every 2 Months (60 Days)'}</option>
                      <option value={3}>{language === 'ar' ? 'كل ٣ أشهر (90 يوم) [موصى به]' : 'Every 3 Months (90 Days) [Recommended]'}</option>
                      <option value={6}>{language === 'ar' ? 'كل ٦ أشهر (180 يوم)' : 'Every 6 Months (180 Days)'}</option>
                    </select>
                  </div>
                </div>
              </div>
            </div>
          ) : settingsTab === 'doctorSettings' ? (
            <div className="space-y-6 animate-fadeIn text-start" dir={isRtl ? 'rtl' : 'ltr'}>
              {/* Unlock Doctor Section */}
              <div className="bg-red-50 dark:bg-red-950/15 p-5 rounded-3xl border border-red-100 dark:border-red-950/30 flex flex-col items-center text-center space-y-4">
                <div className="w-12 h-12 bg-red-100 dark:bg-red-950/50 rounded-full flex items-center justify-center text-red-500">
                  <Lock className="w-6 h-6" />
                </div>
                <div className="space-y-1">
                  <h4 className="font-black text-red-700 dark:text-red-400">
                    {language === 'ar' ? 'قسم معتمد للطبيب المعالج فقط 🚨' : 'Authorized Doctor Access Only 🚨'}
                  </h4>
                  <p className="text-xs text-red-600 dark:text-red-300 font-medium">
                    {language === 'ar' 
                      ? 'يجب عدم تعديل هذه الإعدادات إلا بمعرفة الطبيب لتفادي المخاطر الطبية.'
                      : 'These values must only be configured by your physician to ensure patient safety.'}
                  </p>
                </div>

                {!isDoctorUnlocked ? (
                  <button 
                    onClick={() => setIsDoctorUnlocked(true)}
                    className="py-2.5 px-6 rounded-2xl bg-red-600 text-white font-black text-xs uppercase tracking-wider hover:bg-red-700 transition-all shadow-md hover:scale-105 active:scale-95"
                  >
                    {language === 'ar' ? 'إلغاء القفل وصلاحية الطبيب 🔓' : 'Unlock Doctor Access 🔓'}
                  </button>
                ) : (
                  <div className="flex gap-2">
                    <span className="bg-emerald-100 dark:bg-emerald-950 text-emerald-600 dark:text-emerald-400 font-bold text-xs px-4 py-1.5 rounded-full border border-emerald-200">
                      {language === 'ar' ? 'تم إلغاء القفل بنجاح ✅' : 'Access Unlocked ✅'}
                    </span>
                    <button 
                      onClick={() => setIsDoctorUnlocked(false)}
                      className="text-xs text-red-500 font-bold underline"
                    >
                      {language === 'ar' ? 'إعادة القفل' : 'Lock Again'}
                    </button>
                  </div>
                )}
              </div>

              {/* Medical Plan Configuration */}
              <div className={`p-6 rounded-3xl bg-white/40 dark:bg-slate-800/20 border border-gray-100 dark:border-slate-800 space-y-6 transition-all ${isDoctorUnlocked ? 'opacity-100' : 'opacity-50 pointer-events-none'}`}>
                <h3 className="text-lg font-black text-gray-800 dark:text-gray-100 flex items-center gap-2 border-b border-gray-100 dark:border-slate-800 pb-2">
                  <LifeBuoy className="w-5 h-5 text-red-500" />
                  {language === 'ar' ? 'بروتوكول الطوارئ الطبي المعالج' : 'Medical Emergency Protocol'}
                </h3>

                <div className="space-y-6">
                  {/* High Sugar Emergency Rule */}
                  <div className="bg-gray-50/50 dark:bg-slate-900/30 p-4 rounded-2xl border border-gray-100 dark:border-slate-800 space-y-4">
                    <p className="text-xs font-black text-red-500 uppercase">
                      {language === 'ar' ? '1. قاعدة تصحيح ارتفاع السكر الشديد' : '1. Severe High Sugar Correction Rule'}
                    </p>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div className="space-y-1">
                        <label className="text-[11px] font-black text-gray-400 uppercase block">
                          {language === 'ar' ? 'عند ارتفاع السكر عن (مجم)' : 'If Blood Sugar Exceeds (mg/dL)'}
                        </label>
                        <input 
                          type="number"
                          value={emergencyHighThreshold}
                          onChange={(e) => {
                            const val = e.target.value ? Number(e.target.value) : 250;
                            setEmergencyHighThreshold(val);
                            secureStorage.setItem('hero_em_high_threshold', val.toString());
                          }}
                          className="w-full p-2.5 rounded-xl bg-white dark:bg-slate-900 text-sm font-bold text-center"
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="text-[11px] font-black text-gray-400 uppercase block">
                          {language === 'ar' ? 'الجرعة الإضافية (وحدات)' : 'Extra Correction Dose (Units)'}
                        </label>
                        <input 
                          type="number"
                          value={emergencyHighDose}
                          onChange={(e) => {
                            const val = e.target.value ? Number(e.target.value) : 2;
                            setEmergencyHighDose(val);
                            secureStorage.setItem('hero_em_high_dose', val.toString());
                          }}
                          className="w-full p-2.5 rounded-xl bg-white dark:bg-slate-900 text-sm font-bold text-center"
                        />
                      </div>
                    </div>
                  </div>

                  {/* Acetone Ketones Rule */}
                  <div className="bg-gray-50/50 dark:bg-slate-900/30 p-4 rounded-2xl border border-gray-100 dark:border-slate-800 space-y-4">
                    <p className="text-xs font-black text-red-500 uppercase">
                      {language === 'ar' ? '2. جرعة الأسيتون / الكيتونات الإضافية' : '2. Acetone / Ketones Dose'}
                    </p>
                    <div className="space-y-1">
                      <label className="text-[11px] font-black text-gray-400 uppercase block">
                        {language === 'ar' ? 'الجرعة الإضافية عند وجود أسيتون (وحدات)' : 'Extra Insulin Dose on Positive Ketones (Units)'}
                      </label>
                      <input 
                        type="number"
                        value={emergencyAcetoneDose}
                        onChange={(e) => {
                          const val = e.target.value ? Number(e.target.value) : 3;
                          setEmergencyAcetoneDose(val);
                          secureStorage.setItem('hero_em_acetone_dose', val.toString());
                        }}
                        className="w-full p-2.5 rounded-xl bg-white dark:bg-slate-900 text-sm font-bold text-center"
                      />
                    </div>
                  </div>

                  {/* Low Sugar Treat Rule */}
                  <div className="bg-gray-50/50 dark:bg-slate-900/30 p-4 rounded-2xl border border-gray-100 dark:border-slate-800 space-y-4">
                    <p className="text-xs font-black text-emerald-600 uppercase">
                      {language === 'ar' ? '3. علاج هبوط السكر الفوري (<70 مجم)' : '3. Hypoglycemia Treatment (<70 mg/dL)'}
                    </p>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div className="space-y-1">
                        <label className="text-[11px] font-black text-gray-400 uppercase block">
                          {language === 'ar' ? 'عدد ملاعق عسل/سكر' : 'Honey/Sugar Spoons'}
                        </label>
                        <input 
                          type="number"
                          value={emergencyHoneySpoons}
                          onChange={(e) => {
                            const val = e.target.value ? Number(e.target.value) : 1;
                            setEmergencyHoneySpoons(val);
                            secureStorage.setItem('hero_em_honey_spoons', val.toString());
                          }}
                          className="w-full p-2.5 rounded-xl bg-white dark:bg-slate-900 text-sm font-bold text-center"
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="text-[11px] font-black text-gray-400 uppercase block">
                          {language === 'ar' ? 'كمية العصير السكري (مل)' : 'Juice Amount (ml)'}
                        </label>
                        <input 
                          type="number"
                          value={emergencyJuiceMl}
                          onChange={(e) => {
                            const val = e.target.value ? Number(e.target.value) : 150;
                            setEmergencyJuiceMl(val);
                            secureStorage.setItem('hero_em_juice_ml', val.toString());
                          }}
                          className="w-full p-2.5 rounded-xl bg-white dark:bg-slate-900 text-sm font-bold text-center"
                        />
                      </div>
                    </div>
                  </div>

                  {/* Unconsciousness Glucagon Rule */}
                  <div className="bg-gray-50/50 dark:bg-slate-900/30 p-4 rounded-2xl border border-gray-100 dark:border-slate-800 space-y-4">
                    <p className="text-xs font-black text-red-500 uppercase">
                      {language === 'ar' ? '4. الهبوط مع فقدان الوعي والتشنجات' : '4. Unconscious Low Sugar & Seizures'}
                    </p>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div className="space-y-1">
                        <label className="text-[11px] font-black text-gray-400 uppercase block">
                          {language === 'ar' ? 'حقنة الجلوكاجون (نسبة الأمبول)' : 'Glucagon Injection (Ampoule ratio)'}
                        </label>
                        <input 
                          type="number"
                          step="0.1"
                          value={emergencyGlucagonAmpoule}
                          onChange={(e) => {
                            const val = e.target.value ? Number(e.target.value) : 0.5;
                            setEmergencyGlucagonAmpoule(val);
                            secureStorage.setItem('hero_em_glucagon_ampoule', val.toString());
                          }}
                          className="w-full p-2.5 rounded-xl bg-white dark:bg-slate-900 text-sm font-bold text-center"
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="text-[11px] font-black text-gray-400 uppercase block">
                          {language === 'ar' ? 'جلوكوز ١٠٪ وريدي للطبيب (سم٣)' : 'IV Glucose 10% for Hospital (cc)'}
                        </label>
                        <input 
                          type="number"
                          value={emergencyDoctorGlucoseCc}
                          onChange={(e) => {
                            const val = e.target.value ? Number(e.target.value) : 20;
                            setEmergencyDoctorGlucoseCc(val);
                            secureStorage.setItem('hero_em_glucose_cc', val.toString());
                          }}
                          className="w-full p-2.5 rounded-xl bg-white dark:bg-slate-900 text-sm font-bold text-center"
                        />
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>

          ) : isSecretTestMode && settingsTab === 'api' ? (
            <div className="space-y-8 animate-fadeIn">
              <div className="p-6 bg-emerald-50 text-emerald-900 rounded-3xl border border-emerald-100 space-y-4">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-emerald-100 text-emerald-600 rounded-2xl flex items-center justify-center">
                    <Key className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="text-sm font-black uppercase tracking-wide">
                      {language === 'ar' ? 'إعدادات الـ API' : 'API Configuration'}
                    </h3>
                    <p className="text-xs font-medium text-emerald-700/80">
                      {language === 'ar' ? 'تُدار المفاتيح وتُشفّر بأمان' : 'Keys are encrypted securely'}
                    </p>
                  </div>
                </div>
                <div className="pt-2 text-xs font-medium leading-relaxed">
                  {language === 'ar' 
                    ? 'جميع مفاتيح ورموز الاتصال محمية ومشفرة بأمان على الخادم ولا تتطلب إدخالاً يدوياً من المتصفح.' 
                    : 'All connection keys are encrypted securely on the backend; manual browser entry is disabled.'}
                </div>
              </div>

              {/* Developer Diagnostics Quick Jump Cards */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setSettingsTab('logs')}
                  className="p-4 rounded-2xl bg-violet-50 dark:bg-violet-950/30 border border-violet-200 dark:border-violet-800 hover:bg-violet-100/60 dark:hover:bg-violet-900/40 text-start transition-all cursor-pointer group"
                >
                  <div className="flex items-center justify-between mb-2">
                    <span className="p-2 rounded-xl bg-violet-600 text-white font-mono shadow-sm">
                      <Terminal className="w-4 h-4 text-emerald-300" />
                    </span>
                    <span className="text-[10px] font-mono font-bold text-violet-600 dark:text-violet-400 uppercase">
                      {language === 'ar' ? 'عرض السجل ←' : 'Open Console →'}
                    </span>
                  </div>
                  <h4 className="text-xs font-black text-gray-800 dark:text-gray-100">
                    {language === 'ar' ? 'سجل الأكواد والطلبات (Console Log)' : 'Live Console Log'}
                  </h4>
                  <p className="text-[11px] text-gray-500 dark:text-gray-400 mt-1">
                    {language === 'ar' ? 'فحص شبكة مباشر، تتبع استدعاءات الـ API، وسجل الأخطاء' : 'Inspect live payloads, network headers and debug traces'}
                  </p>
                </button>

                <button
                  type="button"
                  onClick={() => setSettingsTab('godMode')}
                  className="p-4 rounded-2xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 hover:bg-amber-100/60 dark:hover:bg-amber-900/40 text-start transition-all cursor-pointer group"
                >
                  <div className="flex items-center justify-between mb-2">
                    <span className="p-2 rounded-xl bg-gradient-to-r from-amber-500 to-purple-600 text-slate-950 shadow-sm">
                      <Zap className="w-4 h-4 fill-slate-950" />
                    </span>
                    <span className="text-[10px] font-mono font-bold text-amber-600 dark:text-amber-400 uppercase">
                      {language === 'ar' ? 'فتح وضع المطور ←' : 'Open God Mode →'}
                    </span>
                  </div>
                  <h4 className="text-xs font-black text-gray-800 dark:text-gray-100">
                    {language === 'ar' ? 'وضع المطور الخارق (God Mode)' : 'God Mode Hub'}
                  </h4>
                  <p className="text-[11px] text-gray-500 dark:text-gray-400 mt-1">
                    {language === 'ar' ? 'فحص الـ 7 APIs، تجاوز الحدود وتوليد بيانات تجريبية' : 'Test 7 APIs, bypass limits and inject test readings'}
                  </p>
                </button>
              </div>
            </div>
          ) : isSecretTestMode && settingsTab === 'scanner' ? (
            <div className="space-y-6 animate-fadeIn text-start" dir={isRtl ? 'rtl' : 'ltr'}>
              <Suspense fallback={<LazyFallbackScreen message={language === 'ar' ? 'جاري تجهيز فاحص Playwright...' : 'Loading Playwright Audit Hub...'} />}>
                <PlaywrightAuditScanner language={language === 'ar' ? 'ar' : 'en'} darkMode={darkMode} />
              </Suspense>
            </div>
          ) : isSecretTestMode && settingsTab === 'logs' ? (
            <div className="space-y-6 animate-fadeIn text-start" dir={isRtl ? 'rtl' : 'ltr'}>
              <div className="flex items-center justify-between pb-3 border-b border-gray-100 dark:border-slate-800">
                <div>
                  <h3 className="text-lg font-black text-gray-900 dark:text-white flex items-center gap-2">
                    <Terminal className="w-5 h-5 text-emerald-500" />
                    {language === 'ar' ? 'سجل الأكواد والطلبات السري (Console Log & Network)' : 'Secret Code & Request Console Log'}
                  </h3>
                  <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                    {language === 'ar' 
                      ? 'مراقبة فورية لحزم الشبكة، استدعاءات الـ API، وسجلات الأخطاء والتحذيرات' 
                      : 'Real-time inspection of network payloads, API calls, error traces and warning logs'}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setIsSecretConsoleOpen(true)}
                  className="px-3 py-1.5 rounded-xl bg-violet-600 hover:bg-violet-500 text-white font-bold text-xs flex items-center gap-1.5 shadow transition-all cursor-pointer shrink-0"
                >
                  <Terminal size={13} className="text-emerald-300 animate-pulse" />
                  <span>{language === 'ar' ? 'نافذة عائمة كاملة' : 'Full Float Window'}</span>
                </button>
              </div>

              <Suspense fallback={<LazyFallbackScreen isCompact={true} message={language === 'ar' ? 'جاري تحميل سجل الأكواد...' : 'Loading Secret Logs...'} />}>
                <SecretLogView
                  language={language === 'ar' ? 'ar' : 'en'}
                  userName={userName}
                  onOpenConsoleModal={() => setIsSecretConsoleOpen(true)}
                />
              </Suspense>
            </div>
          ) : isSecretTestMode && settingsTab === 'godMode' ? (
            <div className="space-y-6 animate-fadeIn text-start" dir={isRtl ? 'rtl' : 'ltr'}>
              <div className="flex items-center justify-between pb-3 border-b border-gray-100 dark:border-slate-800">
                <div>
                  <h3 className="text-lg font-black text-gray-900 dark:text-white flex items-center gap-2">
                    <Zap className="w-5 h-5 text-amber-500 fill-amber-500" />
                    {language === 'ar' ? 'وضع المطور الخارق ومركز الـ 7 APIs (God Mode Hub)' : 'God Mode & 7 APIs Control Hub'}
                  </h3>
                  <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                    {language === 'ar'
                      ? 'اختبار حي لاتصال الـ 7 APIs، تجاوز حدود الأمان، وحقن قراءات تجريبية'
                      : 'Live ping for all 7 APIs, safety rate limit bypass & sandbox data injection'}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setIsGodModeModalOpen(true)}
                  className="px-3 py-1.5 rounded-xl bg-gradient-to-r from-amber-500 to-purple-600 text-slate-950 font-black text-xs flex items-center gap-1.5 shadow transition-all cursor-pointer shrink-0 border border-amber-300"
                >
                  <Zap size={13} className="fill-slate-950 animate-bounce" />
                  <span>{language === 'ar' ? 'نافذة الاختبار' : 'Test Modal'}</span>
                </button>
              </div>

              <Suspense fallback={<LazyFallbackScreen isCompact={true} message={language === 'ar' ? 'جاري تحميل وضع المطور...' : 'Loading God Mode View...'} />}>
                <GodModeView
                  language={language === 'ar' ? 'ar' : 'en'}
                  userName={userName}
                  heroId={activeHeroId || secureStorage.getItem('hero_active_id') || 'hero_test_mohammedsaid'}
                  heroAge={userAge !== '' ? String(userAge) : undefined}
                  dailyReadings={dailyReadings}
                  history={history}
                  allUserData={buildFullLocalSyncInput().allUserData}
                  onCloudSyncSuccess={() => {
                    setCloudSyncStatus('synced');
                    setLastCloudSyncTime(Date.now());
                    showToast(language === 'ar' ? '☁️ تم رفع بيانات جميع المستخدمين بنجاح!' : '☁️ Uploaded all users data successfully!');
                  }}
                  onOpenGodModeModal={() => setIsGodModeModalOpen(true)}
                  onOpenSecretConsole={() => setIsSecretConsoleOpen(true)}
                  godModeEnabled={godModeEnabled}
                  setGodModeEnabled={setGodModeEnabled}
                  bypassRateLimits={bypassRateLimits}
                  setBypassRateLimits={setBypassRateLimits}
                  bypassDoseLimits={bypassDoseLimits}
                  setBypassDoseLimits={setBypassDoseLimits}
                onInjectGlucoseReading={(val, note) => {
                  const todayYmd = getLocalYMD();
                  const newReading: DailyReading = {
                    id: Date.now().toString(),
                    date: todayYmd,
                    beforeBreakfast: val.toString(),
                    afterBreakfast2h: '',
                    beforeLunch: '',
                    afterLunch2h: '',
                    beforeDinner: '',
                    afterDinner2h: '',
                    beforeBed: '',
                    duringSleep: '',
                    notes: note || (language === 'ar' ? 'قراءة تجريبية من وضع الإله' : 'God Mode Test Injected Reading')
                  };
                  setDailyReadings(prev => [newReading, ...prev]);
                  showToast(language === 'ar' ? `⚡ تم حقن قراءة السكر (${val} mg/dL) بنجاح!` : `⚡ Injected glucose reading (${val} mg/dL)!`);
                }}
                onUnlockAllBadges={() => {
                  markHeroAchievementFlag('godModeUnlockedAll', true);
                  unlockAllAchievementsInStorage(activeHeroId);
                  showToast(language === 'ar' ? `🎉 تم فتح جميع الأوسمة والتحديات (${ACHIEVEMENTS_LIST.length} وساماً) لهذا البطل!` : `🎉 All ${ACHIEVEMENTS_LIST.length} badges & achievements unlocked for this hero!`);
                }}
                onTriggerParty={() => {
                  setShowBirthdayPartyModal(true);
                }}
                onTriggerSosTest={() => {
                  showToast(language === 'ar' ? '🚨 تم اختبار صفارة إنذار الـ SOS وإرسال الإحداثيات التجريبية بنجاح!' : '🚨 SOS siren & GPS test triggered successfully!');
                }}
              />
              </Suspense>
            </div>
          ) : null}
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

              {!showCustomTimeInput ? (
                <>
                  <div className="grid grid-cols-1 gap-3 max-h-[60vh] overflow-y-auto px-2 py-1">
                    {(() => {
                      const today = getLocalYMD();
                      const todaysReading = dailyReadings.find(r => r.date === today);
                      return (([
                        { key: 'beforeBreakfast' as const, label: t.mealContexts.beforeBreakfast },
                        { key: 'afterBreakfast2h' as const, label: t.mealContexts.afterBreakfast },
                        { key: 'beforeLunch' as const, label: t.mealContexts.beforeLunch },
                        { key: 'afterLunch2h' as const, label: t.mealContexts.afterLunch },
                        { key: 'beforeDinner' as const, label: t.mealContexts.beforeDinner },
                        { key: 'afterDinner2h' as const, label: t.mealContexts.afterDinner },
                        { key: 'beforeBed' as const, label: t.mealContexts.beforeBed },
                        { key: 'duringSleep' as const, label: t.mealContexts.duringSleep }
                      ])).filter(item => {
                        if (!todaysReading) return true;
                        return !todaysReading[item.key];
                      }).map((item) => (
                        <button
                          key={item.key}
                          onClick={() => addReadingToLog(item.key)}
                          className="w-full py-4 px-6 rounded-2xl neumorphic-flat text-gray-700 font-bold hover:bg-emerald-50 hover:text-emerald-600 transition-all border border-transparent hover:border-emerald-200 active:scale-[0.98]"
                        >
                          {item.label}
                        </button>
                      ));
                    })()}
                    
                    <button
                      onClick={() => setShowCustomTimeInput(true)}
                      className="w-full py-4 px-6 rounded-2xl neumorphic-flat text-emerald-700 font-bold hover:bg-emerald-50 transition-all border border-dashed border-emerald-300 flex items-center justify-center gap-2 active:scale-[0.98]"
                    >
                      <PlusCircle className="w-5 h-5" />
                      {language === 'ar' ? 'إضافة وقت مخصص' : 'Add Custom Time'}
                    </button>
                  </div>

                  <button 
                    onClick={() => setShowMealSelection(false)}
                    className="w-full py-4 text-gray-400 font-black uppercase text-sm tracking-widest hover:text-gray-600 transition-colors"
                  >
                    {t.cancel}
                  </button>
                </>
              ) : (
                <div className="space-y-4">
                  <div className="space-y-2">
                    <label className="text-[11px] font-black text-gray-500 uppercase tracking-widest">
                      {language === 'ar' ? 'الوقت' : 'Time'}
                    </label>
                    <input 
                      type="time" 
                      value={customTimeVal}
                      onChange={(e) => setCustomTimeVal(e.target.value)}
                      className="w-full p-4 rounded-2xl neumorphic-inset outline-none text-gray-700 font-bold"
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-[11px] font-black text-gray-500 uppercase tracking-widest">
                      {language === 'ar' ? 'ملاحظة (سبب القياس)' : 'Note (Reason)'}
                    </label>
                    <input 
                      type="text" 
                      value={customLabelVal}
                      onChange={(e) => setCustomLabelVal(e.target.value)}
                      placeholder={language === 'ar' ? 'مثال: شعرت بدوار' : 'e.g. Felt dizzy'}
                      className="w-full p-4 rounded-2xl neumorphic-inset outline-none text-gray-700"
                    />
                  </div>
                  <div className="flex gap-2 pt-2">
                    <button 
                      onClick={() => setShowCustomTimeInput(false)}
                      className="flex-1 py-4 text-gray-400 font-black uppercase text-xs tracking-widest hover:text-gray-600 transition-colors bg-gray-50 rounded-2xl"
                    >
                      {t.cancel}
                    </button>
                    <button 
                      onClick={addCustomReadingToLog}
                      disabled={!customTimeVal}
                      className="flex-1 py-4 bg-emerald-500 text-white font-black uppercase text-xs tracking-widest rounded-2xl disabled:opacity-50 hover:bg-emerald-600 transition-colors shadow-lg"
                    >
                      {t.confirm}
                    </button>
                  </div>
                </div>
              )}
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
              
              <div className="space-y-4 w-full flex flex-col items-center">
                {(() => {
                  const isHighSugar = mgDl !== '' && Number(mgDl) >= emergencyHighThreshold;
                  const dynamicTitle = isHighSugar 
                    ? (language === 'ar' ? '⚠️ طوارئ ارتفاع السكر الشديد ⚠️' : '⚠️ Severe High Sugar Emergency ⚠️')
                    : (language === 'ar' ? '⚠️ طوارئ انخفاض السكر الشديد ⚠️' : '⚠️ Severe Low Sugar Emergency ⚠️');
                  const dynamicDesc = isHighSugar
                    ? (language === 'ar' ? 'قراءتك مرتفعة جداً وهناك خطر ارتفاع السكر والتسمم الكيتوني!' : 'Your blood sugar is critically high! Danger of DKA / Ketoacidosis.')
                    : (language === 'ar' ? 'قراءتك منخفضة جداً وهناك خطر فقدان الوعي والهبوط الحاد!' : 'Your blood sugar is critically low! Immediate intervention required.');
                  return (
                    <div className="space-y-2 w-full flex flex-col items-center">
                      <h1 className="text-3xl sm:text-4xl font-black uppercase tracking-tighter shadow-sm">{dynamicTitle}</h1>
                      <p className="text-lg sm:text-xl font-medium opacity-95">{dynamicDesc}</p>
                      <div className="text-5xl sm:text-6xl font-black bg-white/20 py-4 px-8 rounded-[40px] inline-block mt-2 border-2 border-white/30 backdrop-blur-md shadow-inner">
                        {mgDl} <span className="text-2xl opacity-70 italic font-medium">mg/dL</span>
                      </div>

                      {/* Doctor-Approved Instructions */}
                      <div className="w-full text-right bg-white/15 backdrop-blur-md rounded-[32px] p-5 sm:p-6 border border-white/25 space-y-4 shadow-inner mt-4" dir={isRtl ? "rtl" : "ltr"}>
                        <h3 className="text-base sm:text-lg font-black flex items-center justify-start gap-2 border-b border-white/20 pb-2">
                          <LifeBuoy className="w-5 h-5" />
                          {language === 'ar' ? '📋 بروتوكول العلاج المعتمد من الطبيب' : '📋 Approved Emergency Protocol'}
                        </h3>
                        <ul className="space-y-2.5 text-xs sm:text-sm font-bold leading-relaxed list-decimal list-inside text-white/95 text-start">
                          {isHighSugar ? (
                            <>
                              <li>
                                {language === 'ar' 
                                  ? `عند ارتفاع السكر في الدم عن (${emergencyHighThreshold} مجم) يتم إعطاء جرعة إضافية (${emergencyHighDose} وحدة) من الأنسولين سريع المفعول.`
                                  : `When blood sugar exceeds (${emergencyHighThreshold} mg/dL), take an extra dose of (${emergencyHighDose} units) of fast-acting insulin.`}
                              </li>
                              <li>
                                {language === 'ar'
                                  ? `في حالة ارتفاع السكر عن ٢٥٠ يتم قياس الأسيتون في الدم أو البول.`
                                  : `If blood sugar is above 250 mg/dL, measure blood or urine ketones (acetone).`}
                              </li>
                              <li>
                                {language === 'ar'
                                  ? `عند وجود أسيتون مع علو السكر في الدم يتم إعطاء جرعة إضافية (${emergencyAcetoneDose} وحدة) من الأنسولين سريع المفعول وشرب السوائل ومنع المجهود.`
                                  : `If ketones are positive with high blood sugar, take an extra dose of (${emergencyAcetoneDose} units) of fast-acting insulin, drink plenty of fluids, and restrict physical effort.`}
                              </li>
                              <li>
                                {language === 'ar'
                                  ? `إذا استمر وجود الأسيتون أو حدث قيء أو نهجان أو غثيان، يتم التوجه للمستشفى فوراً.`
                                  : `If ketones persist or vomiting/hyperventilation occurs, proceed to the hospital immediately.`}
                              </li>
                            </>
                          ) : (
                            <>
                              <li>
                                {language === 'ar'
                                  ? `عند حدوث هبوط للسكر (أقل من ٧٠ مجم) يتم إعطاء عسل (${emergencyHoneySpoons} ملعقة) أو عصير سكري (${emergencyJuiceMl} مل) وقياس السكر بعد ١٥ دقيقة.`
                                  : `During low sugar (<70 mg/dL), give honey (${emergencyHoneySpoons} spoons) or sweet juice (${emergencyJuiceMl} ml) and re-check after 15 mins.`}
                              </li>
                              <li>
                                {language === 'ar'
                                  ? `عند هبوط السكر مع عدم الوعي أو التشنجات، يتم إعطاء حقنة الجلوكاجون Glucagon (${emergencyGlucagonAmpoule} أمبول) والتوجه للمستشفى فوراً.`
                                  : `During low sugar with loss of consciousness or seizures, administer Glucagon (${emergencyGlucagonAmpoule} ampoule) and proceed to the hospital immediately.`}
                              </li>
                              <li>
                                {language === 'ar'
                                  ? `يحظر استخدام السوائل أو العصائر أو الأكل أثناء الهبوط مع عدم الوعي لتجنب الاختناق.`
                                  : `Do NOT administer oral fluids, juice, or food during unconsciousness to avoid choking.`}
                              </li>
                              <li>
                                {language === 'ar'
                                  ? `في حالة عدم تواجد الحقنة يتم مسح العسل على الجانب الداخلي من الخد حتى الوصول للمستشفى.`
                                  : `If Glucagon is not available, apply honey/gel on the inner side of the cheek until reaching the hospital.`}
                              </li>
                            </>
                          )}
                        </ul>
                      </div>
                    </div>
                  );
                })()}

                {/* Live Map with Fallback (Lazy Loaded) */}
                {coords && (
                  <Suspense fallback={<div className="w-full h-48 mt-6 rounded-[32px] bg-white/10 skeleton-shimmer" />}>
                    <EmergencyMap
                      coords={coords}
                      mapError={mapError}
                      maptilerKey={MAPTILER_KEY}
                      onMapError={() => setMapError(true)}
                    />
                  </Suspense>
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
                  {/* Action: Search for nearby help on Google Maps. */}
                  <button 
                    onClick={() => {
                        window.open(`https://www.google.com/maps/search/?api=1&query=emergency+hospital+near+me`, '_blank');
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

                {/* SOS ACTIONS */}
                {(() => {
                  const finalLocation = location ? location : (language === 'ar' ? 'الموقع غير متاح' : 'Location not available');
                  const msg = (Number(mgDl) < 70 || mgDl === '') 
                    ? t.distressMessageHypo.replace('{name}', userName).replace('{reading}', mgDl.toString()).replace('{location}', finalLocation)
                    : t.distressMessageHyper.replace('{name}', userName).replace('{reading}', mgDl.toString()).replace('{location}', finalLocation);

                  return (
                    <div className="grid grid-cols-2 gap-2 mt-4">
                      <button 
                        onClick={() => {
                          emergencyPhones.forEach((phone, idx) => {
                            setTimeout(() => {
                              const isIos = /iPad|iPhone|iPod/.test(navigator.userAgent);
                              const separator = isIos ? '&' : '?';
                              window.open(`sms:${phone}${separator}body=${encodeURIComponent(msg)}`);
                            }, idx * 500);
                          });
                        }}
                        className="col-span-2 h-16 bg-white/10 border border-white/30 rounded-[32px] flex items-center justify-center gap-3 font-bold hover:bg-white/30 transition-all text-sm uppercase tracking-wider"
                      >
                        <Send size={20} />
                        {language === 'ar' ? 'إرسال رسائل استغاثة (SMS/iMessage)' : 'Send SOS (SMS/iMessage)'}
                      </button>

                      <button 
                        onClick={() => {
                          window.open(`https://wa.me/?text=${encodeURIComponent(msg)}`, '_blank');
                        }}
                        className="w-full h-16 bg-[#25D366] text-white rounded-[32px] flex items-center justify-center gap-2 font-bold hover:bg-[#1ebd5a] transition-all text-sm uppercase tracking-wider shadow-lg"
                      >
                        WhatsApp
                      </button>
                      
                      <button 
                        onClick={() => {
                          if (navigator.share) {
                            navigator.share({
                              title: t.emergencyTitle,
                              text: msg,
                            }).catch(console.error);
                          } else {
                            alert(language === 'ar' ? 'المشاركة غير مدعومة في متصفحك' : 'Sharing not supported in your browser');
                          }
                        }}
                        className="w-full h-16 bg-blue-500 text-white rounded-[32px] flex items-center justify-center gap-2 font-bold hover:bg-blue-600 transition-all text-sm uppercase tracking-wider shadow-lg"
                      >
                        Messenger / More
                      </button>
                    </div>
                  );
                })()}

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
                    secureStorage.setItem('hero_history', JSON.stringify(updatedHistory));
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

      {/* About Developer Modal */}
      <AnimatePresence>
        {showAboutDeveloperModal && (
          <AboutDeveloperModal 
            isOpen={showAboutDeveloperModal} 
            onClose={() => setShowAboutDeveloperModal(false)} 
            language={language} 
          />
        )}
      </AnimatePresence>

      {/* Child Growth & Health Assessment Modal */}
      <ChildHealthModal
        isOpen={showChildHealthModal}
        onClose={() => setShowChildHealthModal(false)}
        language={language}
        childHeight={childHeight}
        setChildHeight={setChildHeight}
        childHeartStatus={childHeartStatus}
        setChildHeartStatus={setChildHeartStatus}
        childStomachStatus={childStomachStatus}
        setChildStomachStatus={setChildStomachStatus}
        childPhysicalNotes={childPhysicalNotes}
        setChildPhysicalNotes={setChildPhysicalNotes}
        userWeight={userWeight}
        onSave={saveChildHealthData}
      />

      {/* Daily Insulin Limit Goal Configuration Modal */}
      <InsulinGoalModal
        isOpen={showInsulinGoalModal}
        onClose={() => setShowInsulinGoalModal(false)}
        language={language}
        tempMaxDoseInput={tempMaxDoseInput}
        setTempMaxDoseInput={setTempMaxDoseInput}
        onSave={() => {
          if (tempMaxDoseInput !== '' && tempMaxDoseInput > 0) {
            const val = Number(tempMaxDoseInput);
            setMaxDailyDose(val);
            secureStorage.setItem('hero_max_dose', val.toString());
            setToastMessage(
              language === 'ar'
                ? `تم تحديث الجرعة اليومية القصوى إلى ${val} وحدة أنسولين!`
                : `Max daily insulin limit updated to ${val} units!`
            );
            setShowInsulinGoalModal(false);
          }
        }}
      />

      {/* Secret Code Log Console Modal (STRICTLY Test Mode Only) */}
      {isSecretTestMode && (
        <SecretLogConsole
          isOpen={isSecretConsoleOpen}
          onClose={() => setIsSecretConsoleOpen(false)}
          userName={userName}
          language={language}
        />
      )}

      {/* God Mode & 7 API Test Modal (STRICTLY Test Mode Only) */}
      {isSecretTestMode && (
        <GodModeTestModal
          isOpen={isGodModeModalOpen}
          onClose={() => setIsGodModeModalOpen(false)}
          language={language}
          userName={userName}
          heroId={activeHeroId || secureStorage.getItem('hero_active_id') || 'hero_test_mohammedsaid'}
          heroAge={userAge !== '' ? String(userAge) : undefined}
          dailyReadings={dailyReadings}
          history={history}
          allUserData={buildFullLocalSyncInput().allUserData}
          onCloudSyncSuccess={() => {
            setCloudSyncStatus('synced');
            setLastCloudSyncTime(Date.now());
            showToast(language === 'ar' ? '☁️ تم رفع بيانات جميع المستخدمين بنجاح!' : '☁️ Uploaded all users data successfully!');
          }}
          godModeEnabled={godModeEnabled}
          setGodModeEnabled={setGodModeEnabled}
          bypassRateLimits={bypassRateLimits}
          setBypassRateLimits={setBypassRateLimits}
          bypassDoseLimits={bypassDoseLimits}
          setBypassDoseLimits={setBypassDoseLimits}
          onInjectGlucoseReading={(val, note) => {
            const todayYmd = getLocalYMD();
            const newReading: DailyReading = {
              id: Date.now().toString(),
              date: todayYmd,
              beforeBreakfast: val.toString(),
              afterBreakfast2h: '',
              beforeLunch: '',
              afterLunch2h: '',
              beforeDinner: '',
              afterDinner2h: '',
              beforeBed: '',
              duringSleep: '',
              notes: note || 'God Mode Test Injected Reading'
            };
            setDailyReadings(prev => [newReading, ...prev]);
          }}
          onUnlockAllBadges={() => {
            markHeroAchievementFlag('godModeUnlockedAll', true);
            unlockAllAchievementsInStorage(activeHeroId);
            showToast(language === 'ar' ? `🎉 تم فتح جميع الأوسمة والتحديات (${ACHIEVEMENTS_LIST.length} وساماً) لهذا البطل!` : `🎉 All ${ACHIEVEMENTS_LIST.length} badges & achievements unlocked for this hero!`);
          }}
          onTriggerParty={() => {
            setShowBirthdayPartyModal(true);
          }}
        />
      )}

      {/* Monthly HbA1c Check Modal */}
      <AnimatePresence>
        {showMonthlyCheck && (
          <div className="fixed inset-0 z-[150] flex items-center justify-center p-6 backdrop-blur-sm bg-black/40">
            <motion.div 
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 20 }}
              className="neumorphic-card w-full max-w-lg p-6 sm:p-8 max-h-[85vh] overflow-y-auto"
            >
              <div className="flex justify-between items-center mb-6">
                <h2 className="text-xl font-black text-emerald-600 flex items-center gap-2">
                  <Sparkles className="w-6 h-6 text-emerald-500" />
                  {language === 'ar' ? 'فحص دوري (HbA1c)' : 'Periodic Check (HbA1c)'}
                </h2>
                <button 
                  onClick={() => {
                    setShowMonthlyCheck(false);
                    secureStorage.setItem('hero_last_hba1c_check', Date.now().toString());
                  }} 
                  className="p-2 hover:bg-emerald-50 rounded-full transition-colors text-emerald-400"
                >
                  <X className="w-6 h-6" />
                </button>
              </div>

              <div className="space-y-6">
                <p className="text-gray-700 font-bold leading-relaxed text-sm">
                  {t.monthlyCheckMessage}
                </p>

                <div className="border border-emerald-100 rounded-2xl overflow-hidden shadow-inner">
                  <table className="w-full text-xs text-center border-collapse">
                    <thead className="bg-emerald-50 text-emerald-700 font-black">
                      <tr>
                        <th className="p-3 border-r border-emerald-100">{t.hba1cHeader}</th>
                        <th className="p-3 border-r border-emerald-100">{t.avgGlucoseHeader}</th>
                        <th className="p-3">{t.statusHeader}</th>
                      </tr>
                    </thead>
                    <tbody className="bg-white/50 text-gray-700 font-bold">
                      {t.monthlyCheckTable.map((row, i) => (
                        <tr key={i} className="border-t border-emerald-100 hover:bg-emerald-50/50 transition-colors">
                          <td className="p-3 border-r border-emerald-100 font-black whitespace-nowrap">{row.hba1c}</td>
                          <td className="p-3 border-r border-emerald-100">{row.avg}</td>
                          <td className="p-3">{row.status}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                <div className="pt-4 flex justify-end">
                  <button 
                    onClick={() => {
                      setShowMonthlyCheck(false);
                      secureStorage.setItem('hero_last_hba1c_check', Date.now().toString());
                    }}
                    className="neumorphic-button-active px-6 py-3 font-bold text-emerald-600 bg-white"
                  >
                    {language === 'ar' ? 'حسناً، فهمت' : 'OK, Got it'}
                  </button>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Sidebar Navigation & Control Drawer */}
      <AnimatePresence>
        {isSidebarOpen && (
          <div className="fixed inset-0 z-[200] overflow-hidden" dir={isRtl ? 'rtl' : 'ltr'}>
            {/* Backdrop with elegant fade-in */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsSidebarOpen(false)}
              className="absolute inset-0 bg-slate-950/60 backdrop-blur-sm"
            />

            {/* Sidebar panel with spring motion sliding */}
            <motion.div
              initial={{ x: isRtl ? '-100%' : '100%' }}
              animate={{ x: 0 }}
              exit={{ x: isRtl ? '-100%' : '100%' }}
              transition={{ type: 'spring', damping: 26, stiffness: 220 }}
              className={`absolute top-0 bottom-0 ${isRtl ? 'left-0' : 'right-0'} w-full max-w-sm bg-white dark:bg-slate-900 shadow-2xl flex flex-col z-[201] border-${isRtl ? 'r' : 'l'} border-gray-100 dark:border-slate-800`}
            >
              {/* Header inside Sidebar */}
              <div className="p-6 border-b border-gray-100 dark:border-slate-800 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-2xl bg-emerald-500 flex items-center justify-center text-white shadow-md">
                    <Activity className="w-5 h-5" />
                  </div>
                  <div>
                    <h2 className="text-lg font-black text-gray-800 dark:text-gray-100 leading-tight">
                      {language === 'ar' ? 'بوابة البطل' : 'Hero Portal'}
                    </h2>
                    <p className="text-[10px] text-gray-400 font-bold uppercase tracking-widest">
                      {language === 'ar' ? 'التحكم والتنقل' : 'Control & Navigate'}
                    </p>
                  </div>
                </div>
                <button 
                  onClick={() => setIsSidebarOpen(false)} 
                  className="p-2 hover:bg-gray-100 dark:hover:bg-slate-800 rounded-xl transition-colors text-gray-400 hover:text-gray-600 dark:hover:text-gray-200"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Scrollable Sidebar Body */}
              <div className="flex-1 overflow-y-auto p-6 space-y-8">
                {/* Profile Card Section & Family Hero Selector */}
                <div className="p-4 rounded-3xl bg-slate-50 dark:bg-slate-800/40 border border-slate-100 dark:border-slate-800/80 space-y-3">
                  <div className="flex items-center gap-3">
                    <div 
                      onClick={() => {
                        setIsSidebarOpen(false);
                        setShowHeroSwitcherModal(true);
                      }}
                      className="w-12 h-12 rounded-2xl bg-emerald-100 dark:bg-slate-800 border border-white dark:border-slate-700 shadow-sm overflow-hidden flex items-center justify-center shrink-0 cursor-pointer hover:scale-105 transition-all relative"
                      title={language === 'ar' ? 'تبديل ملف البطل' : 'Switch Hero Profile'}
                    >
                      {userImage ? (
                        <img src={userImage} alt="Avatar" className="w-full h-full object-cover" />
                      ) : (
                        <User className="w-6 h-6 text-emerald-600 dark:text-emerald-400" />
                      )}
                      {heroesList.length > 1 && (
                        <div className="absolute bottom-0 right-0 bg-emerald-500 text-white p-0.5 rounded-full border border-white">
                          <Users size={10} />
                        </div>
                      )}
                    </div>

                    <div className="space-y-1 flex-1 min-w-0">
                      <div className="flex items-center gap-1.5">
                        <input
                          type="text"
                          value={userName}
                          onChange={(e) => {
                            const val = e.target.value;
                            setUserName(val);
                            secureStorage.setItem('hero_name', val);
                          }}
                          placeholder={language === 'ar' ? 'اسم البطل' : 'Hero name'}
                          className="w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl px-2.5 py-1 text-xs font-black text-gray-800 dark:text-gray-100 outline-none focus:border-emerald-500 transition-all"
                        />
                      </div>
                      <div className="flex items-center justify-between text-[11px] text-gray-500 dark:text-gray-400 font-bold">
                        <div className="flex items-center gap-2">
                          <div className="flex items-center gap-1.5">
                            <div className={`w-2 h-2 rounded-full ${isOnline ? 'bg-emerald-500 animate-pulse' : 'bg-red-400'}`} />
                            <span>{isOnline ? (language === 'ar' ? 'متصل' : 'Online') : (language === 'ar' ? 'دون اتصال' : 'Offline')}</span>
                          </div>
                          {isOnline && (
                            <button
                              onClick={() => performCloudSync(true, false)}
                              title={language === 'ar' ? 'مزامنة السجلات السحابية' : 'Sync cloud records'}
                              className="text-[10px] text-emerald-600 dark:text-emerald-400 hover:underline flex items-center gap-1 cursor-pointer"
                            >
                              <Cloud size={11} className={cloudSyncStatus === 'syncing' ? 'animate-spin' : ''} />
                              <span>{cloudSyncStatus === 'syncing' ? (language === 'ar' ? 'مزامنة...' : 'Syncing...') : (language === 'ar' ? 'سحابي' : 'Cloud')}</span>
                            </button>
                          )}
                        </div>
                        {heroesList.length > 1 && (
                          <span className="text-emerald-600 dark:text-emerald-400 font-black">
                            {isRtl ? `${heroesList.length} أبطال` : `${heroesList.length} Heroes`}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Switch Hero / Add New Hero Row */}
                  <div className="flex items-center gap-2 pt-1 border-t border-gray-100 dark:border-slate-800">
                    <button
                      onClick={() => {
                        setIsSidebarOpen(false);
                        setShowHeroSwitcherModal(true);
                      }}
                      className="flex-1 py-2 px-3 rounded-xl bg-slate-200/70 dark:bg-slate-700/80 hover:bg-slate-300 dark:hover:bg-slate-600 text-gray-800 dark:text-gray-100 text-xs font-black flex items-center justify-between transition-all cursor-pointer"
                    >
                      <div className="flex items-center gap-1.5">
                        <Users size={14} className="text-emerald-500" />
                        <span>{language === 'ar' ? 'تبديل البطل' : 'Switch Hero'}</span>
                      </div>
                      <ChevronDown size={14} className="text-gray-400" />
                    </button>

                    <button
                      onClick={() => {
                        setIsSidebarOpen(false);
                        handleAddNewHero();
                      }}
                      className="p-2 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-white font-bold transition-all cursor-pointer shadow-sm shrink-0"
                      title={language === 'ar' ? 'إضافة بطل جديد (+)' : 'Add new hero (+)'}
                    >
                      <Plus size={16} />
                    </button>
                  </div>

                  {/* Quick Active Status for Dev & Logs in Menu Drawer (STRICTLY Test Mode Only) */}
                  {isSecretTestMode && (
                  <div className="p-2.5 bg-gradient-to-r from-violet-950/70 via-slate-900 to-indigo-950/70 border border-violet-700/50 rounded-2xl text-violet-200 text-xs font-mono flex items-center justify-between gap-2 shadow-inner">
                    <div className="flex items-center gap-2 min-w-0">
                      <div className="flex items-center -space-x-1 shrink-0">
                        <div className="w-6 h-6 rounded-lg bg-emerald-500/20 text-emerald-400 border border-emerald-500/40 flex items-center justify-center">
                          <Terminal size={12} className="animate-pulse" />
                        </div>
                        <div className="w-6 h-6 rounded-lg bg-amber-500/20 text-amber-300 border border-amber-500/40 flex items-center justify-center">
                          <Zap size={12} className="animate-bounce" />
                        </div>
                      </div>
                      <div className="truncate">
                        <span className="font-bold text-[11px] text-violet-200 block truncate">
                          {language === 'ar' ? 'أدوات المطور وسجل النظام' : 'Dev Power Hub & Secret Logs'}
                        </span>
                        <span className="text-[9px] text-emerald-400 block font-mono">
                          {language === 'ar' ? 'سجل الأكواد + وضع الإله (7 APIs)' : 'Secret Logs + God Mode (7 APIs)'}
                        </span>
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => {
                          setActiveTab('secretConsole');
                          setIsSecretConsoleOpen(true);
                          setIsSidebarOpen(false);
                        }}
                        className="px-2 py-1 rounded-xl bg-violet-600 hover:bg-violet-500 text-white font-bold text-[10px] transition-all cursor-pointer shadow flex items-center gap-1"
                        title={language === 'ar' ? 'فتح سجل الأكواد' : 'Secret Logs'}
                      >
                        <Terminal size={10} />
                        <span>{language === 'ar' ? 'السجل' : 'Logs'}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setActiveTab('godMode');
                          setIsGodModeModalOpen(true);
                          setIsSidebarOpen(false);
                        }}
                        className="px-2 py-1 rounded-xl bg-gradient-to-r from-amber-500 to-purple-600 text-slate-950 font-black text-[10px] transition-all cursor-pointer shadow border border-amber-300 flex items-center gap-1"
                        title={language === 'ar' ? 'فتح وضع المطور الخارق' : 'God Mode'}
                      >
                        <Zap size={10} className="fill-slate-950" />
                        <span>{language === 'ar' ? 'المطور ⚡' : 'Dev ⚡'}</span>
                      </button>
                    </div>
                  </div>
                  )}
                </div>

                {/* App Views / Tabs List */}
                <div className="space-y-3">
                  <h4 className="text-[11px] font-black text-gray-400 dark:text-gray-500 uppercase tracking-widest px-1">
                    {language === 'ar' ? 'صفحات التطبيق والتنقل' : 'Application Views'}
                  </h4>
                  <div className="space-y-1.5">
                    {[
                      { id: 'hero', label: t.heroCorner, icon: Trophy },
                      { id: 'calculator', label: t.calculator, icon: Calculator },
                      { id: 'log', label: t.log, icon: HistoryIcon },
                      { id: 'emergency', label: t.emergencyTab, icon: AlertTriangle },
                      { id: 'sugarStory', label: t.sugarStory, icon: BookOpen },
                      ...(isSecretTestMode ? [
                        { 
                          id: 'secretConsole', 
                          label: language === 'ar' ? 'سجل الأكواد والطلبات السري 💻' : 'Secret Code & Request Logs 💻', 
                          icon: Terminal, 
                          isSecret: true,
                          badge: language === 'ar' ? 'سجل' : 'LOGS'
                        },
                        { 
                          id: 'godMode', 
                          label: language === 'ar' ? 'وضع المطور الخارق (God Mode ⚡)' : 'God Mode & 7 APIs Hub ⚡', 
                          icon: Zap, 
                          isGodMode: true,
                          badge: language === 'ar' ? 'مطور ⚡' : 'DEV ⚡'
                        },
                      ] : [])
                    ].map((tab) => {
                      const isTabActive = activeTab === tab.id;
                      const isSecret = (tab as any).isSecret;
                      const isGodMode = (tab as any).isGodMode;
                      return (
                        <button
                          key={tab.id}
                          onClick={() => {
                            if (isSecret) {
                              setActiveTab('secretConsole');
                              setIsSecretConsoleOpen(true);
                              setIsSidebarOpen(false);
                            } else if (isGodMode) {
                              setActiveTab('godMode');
                              setIsGodModeModalOpen(true);
                              setIsSidebarOpen(false);
                            } else {
                              setActiveTab(tab.id);
                              setIsSidebarOpen(false);
                            }
                          }}
                          className={`w-full flex items-center gap-3.5 px-4 py-3.5 rounded-2xl transition-all duration-200 cursor-pointer ${
                            isSecret
                              ? isTabActive
                                ? 'bg-gradient-to-r from-violet-950 via-slate-900 to-indigo-950 text-violet-200 border border-violet-400 font-black font-mono text-start shadow-lg ring-2 ring-violet-500/30'
                                : 'bg-gradient-to-r from-violet-950/80 via-slate-900 to-indigo-950/80 text-violet-300 hover:border-violet-400 border border-violet-500/50 font-black font-mono text-start shadow-md'
                              : isGodMode
                              ? isTabActive
                                ? 'bg-gradient-to-r from-amber-950/90 via-slate-900 to-purple-950/90 text-amber-200 border border-amber-400 font-black text-start shadow-lg ring-2 ring-amber-500/30'
                                : 'bg-gradient-to-r from-amber-950/70 via-slate-900 to-purple-950/70 text-amber-300 hover:border-amber-400 border border-amber-500/50 font-black text-start shadow-md'
                              : isTabActive
                              ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 font-bold border border-emerald-500/15 text-start'
                              : 'text-gray-600 dark:text-gray-300 hover:bg-slate-50 dark:hover:bg-slate-800/40 border border-transparent text-start'
                          }`}
                        >
                          <tab.icon className={`w-5 h-5 shrink-0 ${
                            isSecret
                              ? 'text-emerald-400 animate-pulse'
                              : isGodMode
                              ? 'text-amber-400 animate-bounce'
                              : isTabActive
                              ? 'text-emerald-500 dark:text-emerald-400 scale-110'
                              : 'text-gray-400 dark:text-gray-500'
                          }`} />
                          <span className="text-sm font-black tracking-tight leading-none">{tab.label}</span>
                          {(tab as any).badge && (
                            <span className={`ml-auto px-1.5 py-0.5 rounded text-[9px] uppercase font-bold border ${
                              isSecret 
                                ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30 font-mono' 
                                : 'bg-amber-500/20 text-amber-300 border-amber-500/30 font-mono'
                            }`}>
                              {(tab as any).badge}
                            </span>
                          )}
                          {!isSecret && !isGodMode && isTabActive && (
                            <span className={`${isRtl ? 'mr-auto' : 'ml-auto'} w-2 h-2 rounded-full bg-emerald-500 dark:bg-emerald-400`} />
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Dedicated Developer & God Mode Hub Section in Menu Drawer (STRICTLY Test Mode Only) */}
                {isSecretTestMode && (
                <div className="space-y-3">
                  <div className="flex items-center justify-between px-1">
                    <h4 className="text-[11px] font-black text-violet-600 dark:text-violet-400 uppercase tracking-widest flex items-center gap-1.5">
                      <Cpu className="w-3.5 h-3.5" />
                      {language === 'ar' ? 'أدوات المطور وسجل النظام ⚡' : 'Developer & Power Hub ⚡'}
                    </h4>
                    <span className="text-[9px] font-black font-mono bg-violet-100 dark:bg-violet-950/80 text-violet-700 dark:text-violet-300 px-2 py-0.5 rounded-full border border-violet-200 dark:border-violet-800">
                      ONLINE
                    </span>
                  </div>

                  <div className="space-y-2">
                    {/* Secret Log Console Button */}
                    <button
                      type="button"
                      onClick={() => {
                        setActiveTab('secretConsole');
                        setIsSecretConsoleOpen(true);
                        setIsSidebarOpen(false);
                      }}
                      className="w-full p-3.5 rounded-2xl bg-gradient-to-r from-slate-900 via-slate-950 to-violet-950 text-white border border-violet-500/40 hover:border-violet-400 shadow-md hover:shadow-violet-500/20 transition-all text-start group cursor-pointer flex items-center justify-between gap-3"
                    >
                      <div className="flex items-center gap-3">
                        <div className="p-2.5 rounded-xl bg-violet-500/20 text-emerald-400 border border-violet-500/30 shrink-0">
                          <Terminal size={18} className="animate-pulse" />
                        </div>
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="font-mono font-black text-xs text-violet-200 group-hover:text-white transition-colors">
                              {language === 'ar' ? 'سجل الأكواد والطلبات السري' : 'Secret Code & Request Log'}
                            </span>
                            <span className="text-[9px] font-mono font-bold text-emerald-400 bg-emerald-950/80 px-1.5 py-0.5 rounded border border-emerald-500/30">
                              LIVE
                            </span>
                          </div>
                          <p className="text-[11px] text-slate-400 mt-0.5 leading-snug">
                            {language === 'ar' ? 'مراقبة فورية للشبكة وطلبات الـ API، سجل الأخطاء والتحذيرات' : 'Live network inspector, API calls, error traces & payload debugging'}
                          </p>
                        </div>
                      </div>
                      <ChevronRight className={`w-4 h-4 text-violet-400 ${isRtl ? 'rotate-180 mr-auto' : 'ml-auto'} shrink-0`} />
                    </button>

                    {/* God Mode Hub Button */}
                    <button
                      type="button"
                      onClick={() => {
                        setActiveTab('godMode');
                        setIsGodModeModalOpen(true);
                        setIsSidebarOpen(false);
                      }}
                      className="w-full p-3.5 rounded-2xl bg-gradient-to-r from-slate-900 via-amber-950/40 to-purple-950/40 text-white border border-amber-500/40 hover:border-amber-400 shadow-md hover:shadow-amber-500/20 transition-all text-start group cursor-pointer flex items-center justify-between gap-3"
                    >
                      <div className="flex items-center gap-3">
                        <div className="p-2.5 rounded-xl bg-amber-500/20 text-amber-300 border border-amber-500/30 shrink-0">
                          <Zap size={18} className="animate-bounce fill-amber-300" />
                        </div>
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="font-mono font-black text-xs text-amber-200 group-hover:text-white transition-colors">
                              {language === 'ar' ? 'وضع المطور الخارق (God Mode)' : 'God Mode & 7 APIs Hub'}
                            </span>
                            <span className="text-[9px] font-mono font-bold text-amber-300 bg-amber-950/80 px-1.5 py-0.5 rounded border border-amber-500/30">
                              7 APIs ⚡
                            </span>
                          </div>
                          <p className="text-[11px] text-slate-400 mt-0.5 leading-snug">
                            {language === 'ar' ? 'فحص اتصالات الـ 7 APIs، تجاوز حدود الأمان، وحقن البيانات التجريبية' : 'Test all 7 APIs, bypass safety rate limits & inject sandbox test data'}
                          </p>
                        </div>
                      </div>
                      <ChevronRight className={`w-4 h-4 text-amber-400 ${isRtl ? 'rotate-180 mr-auto' : 'ml-auto'} shrink-0`} />
                    </button>
                  </div>
                </div>
                )}

                {/* Divider Line */}
                <div className="h-px bg-gray-100 dark:bg-slate-800" />

                {/* Settings list */}
                <div className="space-y-3">
                  <h4 className="text-[11px] font-black text-gray-400 dark:text-gray-500 uppercase tracking-widest px-1">
                    {language === 'ar' ? 'الملف الطبي والإعدادات' : 'Settings & Medical File'}
                  </h4>
                  <div className="space-y-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        setShowTourGuide(true);
                        setIsSidebarOpen(false);
                      }}
                      className="w-full flex items-center gap-3.5 px-4 py-3.5 rounded-2xl bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20 transition-all cursor-pointer text-start font-black"
                    >
                      <Compass className="w-5 h-5 text-emerald-500 shrink-0" />
                      <span className="text-sm font-black tracking-tight leading-none">
                        {language === 'ar' ? 'الدليل الإرشادي والأذونات' : 'App Tour Guide & Permissions'}
                      </span>
                      <ChevronRight className={`w-4 h-4 text-emerald-400 ${isRtl ? 'rotate-180 mr-auto' : 'ml-auto'}`} />
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setShowGoogleHealthModal(true);
                        setIsSidebarOpen(false);
                      }}
                      className="w-full flex items-center gap-3.5 px-4 py-3.5 rounded-2xl bg-teal-500/10 hover:bg-teal-500/20 text-teal-600 dark:text-teal-400 border border-teal-500/20 transition-all cursor-pointer text-start font-black"
                    >
                      <Heart className="w-5 h-5 text-teal-500 shrink-0 animate-pulse" />
                      <span className="text-sm font-black tracking-tight leading-none">
                        {language === 'ar' ? 'ربط Apple HealthKit و Google Fit 🍏🟢' : 'Apple HealthKit & Google Fit Sync 🍏🟢'}
                      </span>
                      <ChevronRight className={`w-4 h-4 text-teal-400 ${isRtl ? 'rotate-180 mr-auto' : 'ml-auto'}`} />
                    </button>
                    {[
                      { id: 'general', label: language === 'ar' ? 'الملف الطبي البطل' : 'Medical File', icon: User },
                      { id: 'hotSettings', label: language === 'ar' ? 'التحكم السريع والحدود' : 'Hot Settings', icon: Flame },
                      { id: 'doctorSettings', label: language === 'ar' ? 'تعديل خطة الطبيب' : 'Doctor Plan', icon: LifeBuoy },
                      ...(isSecretTestMode
                        ? [
                            { id: 'api', label: language === 'ar' ? 'مفاتيح الربط والـ API' : 'API Keys', icon: Key },
                            { id: 'logs', label: language === 'ar' ? 'سجل الأكواد والطلبات (Console Log 💻)' : 'Console Logs & Requests 💻', icon: Terminal },
                            { id: 'godMode', label: language === 'ar' ? 'وضع المطور الخارق (God Mode ⚡)' : 'God Mode & 7 APIs Hub ⚡', icon: Zap },
                          ]
                        : []),
                    ].map((opt) => (
                      <button
                        key={opt.id}
                        onClick={() => {
                          setSettingsTab(opt.id as any);
                          setShowSettingsModal(true);
                          setIsSidebarOpen(false);
                        }}
                        className="w-full flex items-center gap-3.5 px-4 py-3.5 rounded-2xl text-gray-600 dark:text-gray-300 hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-all border border-transparent cursor-pointer text-start"
                      >
                        <opt.icon className="w-5 h-5 text-gray-400 dark:text-gray-500 shrink-0" />
                        <span className="text-sm font-black tracking-tight leading-none">{opt.label}</span>
                        <ChevronRight className={`w-4 h-4 text-gray-300 ${isRtl ? 'rotate-180 mr-auto' : 'ml-auto'}`} />
                      </button>
                    ))}
                  </div>
                </div>

                {/* Divider Line */}
                <div className="h-px bg-gray-100 dark:bg-slate-800" />

                {/* About Developer Section */}
                <div className="space-y-3">
                  <h4 className="text-[11px] font-black text-rose-500 uppercase tracking-widest px-1 flex items-center gap-1.5">
                    <Heart className="w-3 h-3 fill-current" />
                    {language === 'ar' ? 'صُنع بكل حب' : 'Crafted with Love'}
                  </h4>
                  <button
                    onClick={() => {
                      setShowAboutDeveloperModal(true);
                      setIsSidebarOpen(false);
                    }}
                    className="w-full flex items-center gap-3.5 px-4 py-3.5 rounded-2xl bg-rose-500/5 hover:bg-rose-500/10 text-rose-600 dark:text-rose-400 border border-rose-500/10 hover:border-rose-500/20 transition-all cursor-pointer text-start"
                  >
                    <Heart className="w-5 h-5 shrink-0 fill-current text-rose-500 animate-pulse" />
                    <span className="text-sm font-black tracking-tight leading-none">
                      {language === 'ar' ? 'عن المطور والبرنامج' : 'About Developer & App'}
                    </span>
                    <ChevronRight className={`w-4 h-4 text-rose-300 ${isRtl ? 'rotate-180 mr-auto' : 'ml-auto'}`} />
                  </button>
                </div>
              </div>

              {/* Sidebar Footer with Language and Theme controls */}
              <div className="p-6 border-t border-gray-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/60 flex items-center justify-between gap-4">
                <button 
                  onClick={() => {
                    setShowLangModal(true);
                    setIsSidebarOpen(false);
                  }}
                  className="flex items-center gap-2 px-3 py-2 rounded-xl bg-white dark:bg-slate-800 hover:bg-gray-50 dark:hover:bg-slate-700/60 text-xs font-black shadow-sm border border-gray-200/50 dark:border-slate-700 transition-all active:scale-95 text-gray-700 dark:text-gray-200 cursor-pointer"
                >
                  <Globe className="w-4 h-4 text-emerald-500" />
                  <span>{languages[language].nativeName}</span>
                </button>

                <button 
                  onClick={() => setDarkMode(!darkMode)}
                  className="flex items-center gap-2 px-3 py-2 rounded-xl bg-white dark:bg-slate-800 hover:bg-gray-50 dark:hover:bg-slate-700/60 text-xs font-black shadow-sm border border-gray-200/50 dark:border-slate-700 transition-all active:scale-95 text-gray-700 dark:text-gray-200 cursor-pointer"
                >
                  {darkMode ? (
                    <>
                      <Sun className="w-4 h-4 text-amber-500" />
                      <span>{language === 'ar' ? 'وضع النهار' : 'Light'}</span>
                    </>
                  ) : (
                    <>
                      <Moon className="w-4 h-4 text-indigo-500" />
                      <span>{language === 'ar' ? 'وضع الليل' : 'Dark'}</span>
                    </>
                  )}
                </button>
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
            className="bg-emerald-600 dark:bg-slate-900 text-white rounded-[40px] p-5 sm:p-7 shadow-2xl flex items-center justify-between gap-3 relative overflow-hidden border border-white/10 dark:border-emerald-500/20"
          >
            <div className="absolute top-0 right-0 w-40 h-40 bg-white/10 rounded-full -mr-20 -mt-20 blur-3xl" />
            
            <div className="flex flex-col gap-1 relative z-10 shrink-0">
              <span className="text-emerald-100 text-xs sm:text-sm font-bold uppercase tracking-wider">{t.totalCarbs}</span>
              <div className="flex items-baseline gap-1">
                <RollingNumber value={totalCarbs} className="text-2xl sm:text-4xl font-black" />
                <span className="text-emerald-200 text-xs sm:text-sm font-bold">{t.grams}</span>
              </div>
            </div>

            {/* Celebratory Check-In Button ("The Dopamine Bloom") */}
            <div className="flex flex-col items-center gap-1 relative z-10 mx-auto">
              <DopamineCheckInButton
                isCompleted={isDoseChecked}
                onToggle={(completed) => {
                  setIsDoseChecked(completed);
                  if (completed) {
                    showToast(
                      language === 'ar'
                        ? `🎉 بطل السكر! تم تأكيد وتسجيل جرعة ${insulinDose} وحدة!`
                        : `🎉 Hero! Confirmed and logged ${insulinDose} units!`
                    );
                  }
                }}
                size="lg"
                ariaLabel={language === 'ar' ? 'تأكيد تسجيل جرعة الأنسولين' : 'Confirm insulin dose'}
              />
              <span className="text-[10px] text-emerald-100 font-bold uppercase tracking-wider">
                {isDoseChecked ? (language === 'ar' ? 'تم الأخذ ✨' : 'Logged ✨') : (language === 'ar' ? 'تأكيد الجرعة' : 'Check-In')}
              </span>
            </div>

            <div className="flex flex-col items-end gap-1 relative z-10 shrink-0">
              <span className="text-emerald-100 text-xs sm:text-sm font-bold uppercase tracking-wider">{t.insulinDose}</span>
              <div className="flex items-baseline gap-1 sm:gap-2">
                <RollingNumber value={insulinDose} className="text-3xl sm:text-5xl font-black" />
                <span className="text-emerald-200 text-xs sm:text-sm font-black">{t.units}</span>
              </div>
            </div>
          </motion.div>
        </div>
      </footer>

      {/* Toast Notification element — Animation Trick 06: Success Tick (470ms circle then tick) */}
      <AnimatePresence>
        {toastMessage && (
          <motion.div
            initial={{ opacity: 0, y: 50, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.95 }}
            onClick={() => setToastMessage(null)}
            className="fixed bottom-32 left-4 right-4 sm:left-1/2 sm:right-auto sm:-translate-x-1/2 sm:w-full sm:max-w-md z-[300] bg-gray-950/95 border border-emerald-500/30 text-white p-4 rounded-2xl shadow-2xl flex items-center justify-between gap-3 backdrop-blur-md cursor-pointer hover:bg-gray-900 transition-colors"
          >
            <div className="flex items-center gap-3">
              <SuccessTick size={28} />
              <p className="text-xs font-bold leading-normal">{toastMessage}</p>
            </div>
            <button 
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setToastMessage(null);
              }}
              aria-label={language === 'ar' ? 'إغلاق الإشعار' : 'Dismiss notification'}
              className="p-1.5 text-gray-400 hover:text-white hover:bg-white/10 rounded-xl transition-colors shrink-0 cursor-pointer"
            >
              <X size={16} />
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Family Hero Switcher Modal */}
      <Suspense fallback={<LazyFallbackScreen isCompact={true} />}>
        <HeroSwitcherModal
          isOpen={showHeroSwitcherModal}
          onClose={() => setShowHeroSwitcherModal(false)}
          heroes={heroesList}
          activeHeroId={activeHeroId}
          onSelectHero={handleSelectHeroProfile}
          onAddNewHero={handleAddNewHero}
          onDeleteHero={handleDeleteHeroProfile}
          language={language === 'ar' ? 'ar' : 'en'}
        />
      </Suspense>

      {/* Hero Birthday Party Celebration Modal */}
      <Suspense fallback={<LazyFallbackScreen isCompact={true} />}>
        <BirthdayPartyModal
          isOpen={showBirthdayPartyModal}
          onClose={() => setShowBirthdayPartyModal(false)}
          heroName={userName || (language === 'ar' ? 'البطل' : 'Hero')}
          heroAge={Number(userAge) || 0}
          gender={userGender}
          language={language === 'ar' ? 'ar' : 'en'}
        />
      </Suspense>

      {/* Food Portion Selection Modal ("كم ستأكل؟") */}
      <FoodPortionModal
        isOpen={isPortionModalOpen}
        food={portionModalFood}
        language={language === 'ar' ? 'ar' : 'en'}
        isRtl={isRtl}
        icRatio={currentMealIc}
        onClose={() => {
          setIsPortionModalOpen(false);
          setPortionModalFood(null);
        }}
        onConfirm={handleConfirmPortion}
      />

      {/* Apple HealthKit & Google Fit Unified Sync Modal */}
      <Suspense fallback={null}>
        <UnifiedHealthConnectorModal
          isOpen={showGoogleHealthModal}
          onClose={() => setShowGoogleHealthModal(false)}
          language={language === 'ar' ? 'ar' : 'en'}
          heroName={userName}
          heroWeight={userWeight || 34.5}
          onSyncCompleted={() => {
            setAchievementRefreshNonce((prev) => prev + 1);
          }}
        />
      </Suspense>

      {/* Tiered Achievement Unlock Celebration Modal / Space Experience */}
      <AchievementUnlockCelebration
        achievement={celebrationQueue[0] || null}
        queueCount={Math.max(0, celebrationQueue.length - 1)}
        language={language === 'ar' ? 'ar' : 'en'}
        onDismiss={handleDismissAchievementCelebration}
        onOpenTrophyBoard={handleOpenTrophyBoardFromCelebration}
      />

      {/* Google + Email Sign In / Sign Up & AES-256 Encrypted Cloud Sync Modal */}
      <AccountAuthModal
        isOpen={showAuthModal}
        onClose={() => setShowAuthModal(false)}
        language={language === 'ar' ? 'ar' : 'en'}
        session={authSession}
        localData={buildFullLocalSyncInput()}
        onAuthComplete={handleAuthComplete}
        onApplyRestoredBundle={applyRestoredVaultBundle}
        onSignedOut={() => setAuthSession(null)}
        showToast={showToast}
        isTestMode={isSecretTestMode}
      />

      {/* Interactive App Tour & Permissions Guide */}
      <AppTourGuide
        isOpen={showTourGuide}
        onClose={() => setShowTourGuide(false)}
        language={language === 'ar' ? 'ar' : 'en'}
        onNavigateTab={(tabId) => setActiveTab(tabId)}
        onGoToSection={(section) => {
          if (section === 'sync') {
            setActiveTab('hero');
            setShowAuthModal(true);
            return;
          }
          if (section === 'permissions') {
            setSettingsTab('general');
            setShowSettingsModal(true);
            return;
          }
          setActiveTab(section);
          const tourTargetMap: Record<string, string> = {
            hero: 'tour-hero-card',
            calculator: 'tour-calculator-card',
            log: 'tour-log-card',
            emergency: 'tour-emergency-card',
          };
          const targetAttr = tourTargetMap[section];
          if (targetAttr) {
            window.setTimeout(() => {
              const el = document.querySelector(`[data-tour-id="${targetAttr}"]`) as HTMLElement | null;
              el?.scrollIntoView({ behavior: 'smooth', block: 'center' });
            }, 140);
          }
        }}
        showToast={showToast}
      />

      {/* Hidden offscreen container for high-quality PDF/Photo exporting */}
      <div className="absolute left-[-9999px] top-[-9999px] overflow-hidden" aria-hidden="true">
        <div 
          id="sugar-report-capture-element" 
          className="w-[1200px] p-12 font-sans space-y-8 rounded-3xl" 
          style={{ 
            backgroundColor: darkMode ? '#0f172a' : '#f8fafc', 
            color: darkMode ? '#f1f5f9' : '#1e293b' 
          }}
          dir={isRtl ? 'rtl' : 'ltr'}
        >
          {/* Report Header */}
          <div className="flex justify-between items-center border-b pb-6" style={{ borderColor: darkMode ? '#1e293b' : '#e2e8f0' }}>
            <div className="flex items-center gap-4">
              <div className="w-16 h-16 rounded-2xl flex items-center justify-center text-white shadow-lg" style={{ backgroundColor: '#10b981' }}>
                <Activity className="w-9 h-9" />
              </div>
              <div>
                <h1 className="text-3xl font-black leading-tight" style={{ color: darkMode ? '#ffffff' : '#1e293b' }}>
                  {language === 'ar' ? reshapeArabic('تقرير سجلات السكري اليومي') : 'Daily Blood Sugar Log Report'}
                </h1>
                <p className="text-sm font-bold uppercase tracking-widest mt-1" style={{ color: '#10b981' }}>
                  {language === 'ar' ? reshapeArabic('بوابة البطل - رفيق السكري الذكي والأول') : 'Hero Portal - Smart Diabetes Companion'}
                </p>
              </div>
            </div>
            <div className="text-end">
              <p className="text-xs font-black uppercase tracking-widest" style={{ color: '#94a3b8' }}>
                {language === 'ar' ? reshapeArabic('تاريخ التصدير') : 'Export Date'}
              </p>
              <p className="text-lg font-black mt-1" style={{ color: darkMode ? '#cbd5e1' : '#475569' }}>
                {reshapeArabic(new Date().toLocaleDateString(language === 'ar' ? 'ar-EG' : 'en-US', {
                  year: 'numeric',
                  month: 'long',
                  day: 'numeric'
                }))}
              </p>
            </div>
          </div>

          {/* Patient Profile Card & Analytics */}
          <div className="grid grid-cols-3 gap-6">
            <div className="col-span-2 p-6 rounded-2xl border shadow-sm flex items-center gap-6" style={{ backgroundColor: darkMode ? '#1e293b' : '#ffffff', borderColor: darkMode ? '#334155' : '#e2e8f0' }}>
              <div className="w-16 h-16 rounded-2xl border shadow-sm overflow-hidden flex items-center justify-center shrink-0" style={{ backgroundColor: darkMode ? '#1e293b' : '#ecfdf5', borderColor: darkMode ? '#334155' : '#ffffff' }}>
                {userImage ? (
                  <img src={userImage} alt="Avatar" className="w-full h-full object-cover" />
                ) : (
                  <User className="w-8 h-8" style={{ color: '#10b981' }} />
                )}
              </div>
              <div className="space-y-1.5 flex-1">
                <div className="flex justify-between items-center">
                  <h3 className="text-xl font-black leading-none" style={{ color: darkMode ? '#ffffff' : '#1e293b' }}>
                    {language === 'ar' ? reshapeArabic(userName || 'بطل السكر') : (userName || 'Sugar Hero')}
                  </h3>
                  {userAge && (
                    <span className="text-xs font-black px-2.5 py-1 rounded-lg" style={{ backgroundColor: darkMode ? '#064e3b' : '#ecfdf5', color: '#10b981' }}>
                      {language === 'ar' ? reshapeArabic(`${userAge} سنة`) : `${userAge} years old`}
                    </span>
                  )}
                </div>
                <div className="grid grid-cols-2 gap-x-4 gap-y-1 text-xs font-bold" style={{ color: '#94a3b8' }}>
                  <p style={{ color: darkMode ? '#cbd5e1' : '#64748b' }}>{language === 'ar' ? reshapeArabic(`معامل الكربوهيدرات (IC): ${icRatio}`) : `Carb Ratio (IC): ${icRatio}`}</p>
                  <p style={{ color: darkMode ? '#cbd5e1' : '#64748b' }}>{language === 'ar' ? reshapeArabic(`حساسية الأنسولين (ISF): ${isfFactor}`) : `Insulin Sensitivity (ISF): ${isfFactor}`}</p>
                  <p style={{ color: darkMode ? '#cbd5e1' : '#64748b' }}>{language === 'ar' ? reshapeArabic(`الوزن الحالي: ${userWeight || '-'} كجم`) : `Current Weight: ${userWeight || '-'} kg`}</p>
                  <p style={{ color: darkMode ? '#cbd5e1' : '#64748b' }}>{language === 'ar' ? reshapeArabic(`موعد جرعة ديجلوديك: ${degludecTime}`) : `Basal (Degludec) Time: ${degludecTime}`}</p>
                </div>
              </div>
            </div>

            {/* Analytics Card */}
            {(() => {
              const filteredData = logDateFilter 
                ? dailyReadings.filter(r => r.date === logDateFilter)
                : dailyReadings;
              
              const values: number[] = [];
              filteredData.forEach(r => {
                ([
                  'beforeBreakfast', 'afterBreakfast2h', 'beforeLunch', 'afterLunch2h',
                  'beforeDinner', 'afterDinner2h', 'beforeBed', 'duringSleep'
                ] as const).forEach(field => {
                  if (r[field]) {
                    const val = Number(r[field]);
                    if (!isNaN(val) && val > 0) values.push(val);
                  }
                });
                if (r.extraReadings) {
                  r.extraReadings.forEach(ex => {
                    const val = Number(ex.mgdl);
                    if (!isNaN(val) && val > 0) values.push(val);
                  });
                }
              });

              const count = values.length;
              const avg = count > 0 ? Math.round(values.reduce((a, b) => a + b, 0) / count) : 0;
              let status = language === 'ar' ? 'لا توجد بيانات' : 'No Data';
              let statusHex = '#6b7280';
              if (count > 0) {
                if (avg < 60) { status = language === 'ar' ? 'انخفاض حاد' : 'Severe Low'; statusHex = '#ef4444'; }
                else if (avg <= 90) { status = language === 'ar' ? 'منخفض' : 'Low'; statusHex = '#f59e0b'; }
                else if (avg <= 140) { status = language === 'ar' ? 'نسبة مثالية' : 'Ideal Ratio'; statusHex = '#10b981'; }
                else if (avg <= 180) { status = language === 'ar' ? 'جيد' : 'Good'; statusHex = '#10b981'; }
                else if (avg <= 230) { status = language === 'ar' ? 'مرتفع متوسط' : 'Mid High'; statusHex = '#f59e0b'; }
                else { status = language === 'ar' ? 'مرتفع حاد' : 'Severe High'; statusHex = '#ef4444'; }
              }

              return (
                <div className="p-6 rounded-2xl border flex flex-col justify-between" style={{ backgroundColor: darkMode ? '#1e293b' : '#ffffff', borderColor: darkMode ? '#334155' : '#e2e8f0' }}>
                  <div className="flex justify-between items-center">
                    <span className="text-xs font-black uppercase tracking-widest" style={{ color: '#94a3b8' }}>
                      {language === 'ar' ? reshapeArabic('متوسط السكر') : 'Average Glucose'}
                    </span>
                    <span className="text-xs font-black px-2 py-0.5 rounded-lg" style={{ backgroundColor: darkMode ? '#334155' : '#f8fafc', color: statusHex }}>
                      {language === 'ar' ? reshapeArabic(status) : status}
                    </span>
                  </div>
                  <div className="flex items-baseline gap-2 mt-2">
                    <span className="text-4xl font-black" style={{ color: darkMode ? '#ffffff' : '#1e293b' }}>{avg || '-'}</span>
                    <span className="text-xs font-bold" style={{ color: '#94a3b8' }}>mg/dL</span>
                  </div>
                  <p className="text-[10px] font-bold" style={{ color: '#94a3b8' }}>
                    {language === 'ar' ? reshapeArabic(`بناءً على ${count} قياس مسجل`) : `Based on ${count} recorded values`}
                  </p>
                </div>
              );
            })()}
          </div>

          {/* Table Report */}
          <div className="overflow-hidden border shadow-sm rounded-2xl" style={{ backgroundColor: darkMode ? '#1e293b' : '#ffffff', borderColor: darkMode ? '#334155' : '#e2e8f0' }}>
            <table className="w-full text-[11px] text-center border-collapse">
              <thead>
                <tr className="font-black border-b" style={{ backgroundColor: darkMode ? '#064e3b' : '#ecfdf5', color: darkMode ? '#34d399' : '#047857', borderColor: darkMode ? '#064e3b' : '#e2e8f0' }}>
                  <th className="p-3 border-r" style={{ borderColor: darkMode ? '#334155' : '#e2e8f0' }}>{reshapeArabic(t.date)}</th>
                  <th className="p-3 border-r" style={{ borderColor: darkMode ? '#334155' : '#e2e8f0' }}>{reshapeArabic(t.beforeBreakfast)}</th>
                  <th className="p-3 border-r" style={{ borderColor: darkMode ? '#334155' : '#e2e8f0' }}>{reshapeArabic(t.afterBreakfast2h)}</th>
                  <th className="p-3 border-r" style={{ borderColor: darkMode ? '#334155' : '#e2e8f0' }}>{reshapeArabic(t.beforeLunch)}</th>
                  <th className="p-3 border-r" style={{ borderColor: darkMode ? '#334155' : '#e2e8f0' }}>{reshapeArabic(t.afterLunch2h)}</th>
                  <th className="p-3 border-r" style={{ borderColor: darkMode ? '#334155' : '#e2e8f0' }}>{reshapeArabic(t.beforeDinner)}</th>
                  <th className="p-3 border-r" style={{ borderColor: darkMode ? '#334155' : '#e2e8f0' }}>{reshapeArabic(t.afterDinner2h)}</th>
                  <th className="p-3 border-r" style={{ borderColor: darkMode ? '#334155' : '#e2e8f0' }}>{reshapeArabic(t.beforeBed)}</th>
                  <th className="p-3 border-r" style={{ borderColor: darkMode ? '#334155' : '#e2e8f0' }}>{reshapeArabic(t.duringSleep)}</th>
                  <th className="p-3">{reshapeArabic(t.notes)}</th>
                </tr>
              </thead>
              <tbody>
                {(logDateFilter 
                  ? dailyReadings.filter(r => r.date === logDateFilter)
                  : dailyReadings
                ).slice(0, 15).map((reading) => (
                  <tr key={reading.id} className="border-b" style={{ borderColor: darkMode ? '#1e293b' : '#f1f5f9' }}>
                    <td className="p-3 border-r font-black" style={{ borderColor: darkMode ? '#334155' : '#f1f5f9', color: darkMode ? '#cbd5e1' : '#475569' }}>
                      {reading.date}
                    </td>
                    {([
                      'beforeBreakfast', 'afterBreakfast2h', 'beforeLunch', 'afterLunch2h',
                      'beforeDinner', 'afterDinner2h', 'beforeBed', 'duringSleep'
                    ] as const).map((field) => {
                      const displayVal = reading[field];
                      return (
                        <td key={field} className="p-3 border-r font-bold" style={{ borderColor: darkMode ? '#334155' : '#f1f5f9', color: darkMode ? '#ffffff' : '#1e293b' }}>
                          {displayVal || '-'}
                        </td>
                      );
                    })}
                    <td className="p-3 font-medium max-w-[150px] truncate" style={{ color: darkMode ? '#94a3b8' : '#64748b' }}>
                      {reading.notes ? reshapeArabic(reading.notes) : '-'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {(logDateFilter 
              ? dailyReadings.filter(r => r.date === logDateFilter)
              : dailyReadings
            ).length === 0 && (
              <div className="p-10 text-center font-bold italic" style={{ color: '#94a3b8' }}>
                {language === 'ar' ? reshapeArabic('لا توجد قراءات مسجلة') : 'No readings recorded'}
              </div>
            )}
          </div>
          
          {/* Report Footer */}
          <div className="flex justify-between items-center text-[10px] font-black uppercase tracking-widest pt-4 border-t" style={{ borderColor: darkMode ? '#1e293b' : '#f1f5f9', color: '#94a3b8' }}>
            <p>{language === 'ar' ? reshapeArabic('بوابة البطل للسكر الذكية') : 'Sugar Hero Smart Portal'}</p>
            <p>{language === 'ar' ? reshapeArabic('تم إنشاؤه عبر تطبيق بوابة البطل') : 'Generated via Hero Portal App'}</p>
          </div>
        </div>
      </div>
    </div>
  );
}
