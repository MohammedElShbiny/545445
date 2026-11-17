import { secureStorage } from './storage';

export interface HeroAchievementFlags {
  visitedStory?: boolean;
  usedAskHero?: boolean;
  hasExportedReport?: boolean;
  hasDriveBackup?: boolean;
  birthdayCelebrated?: boolean;
  isSubscriber?: boolean;
  checkupStar?: boolean;
  hitSteps?: boolean;
  activityStreak?: number;
  godModeUnlockedAll?: boolean;
  manualUnlockedMap?: Record<string, boolean>;
}

export interface HeroProfile {
  id: string;
  name: string;
  age: number | '';
  gender: 'male' | 'female';
  weight: number | '';
  image: string | null;

  // Birth Date
  birthYear: number | '';
  birthMonth: number | '';
  birthDay: number | '';
  lastCelebratedYear?: number;

  // Insulin & Medical ratios
  breakfastIc: number;
  lunchIc: number;
  dinnerIc: number;
  snackIc: number;
  icRatio: number;
  isfFactor: number;
  maxDailyDose: number | '';
  degludecTime?: string;
  diabetesStartDate?: string;
  emergencyPhones: string[];
  allergies: string;

  // Child Assessment
  childHeight: number | '';
  childHeartStatus: 'normal' | 'pending' | 'checked';
  childStomachStatus: 'normal' | 'pending' | 'celiac_tested';
  childPhysicalNotes: string;

  // Per-Hero Isolated Logs, History, Backups & Achievements
  history: any[];
  dailyReadings: any[];
  userFoods: any[];
  autoBackups?: any[];
  achievementFlags?: HeroAchievementFlags;
  unlockedAchievements?: string[];

  createdAt: number;
}

const HEROES_LIST_KEY = 'family_heroes_list';
const ACTIVE_HERO_ID_KEY = 'family_active_hero_id';

export const normalizeDigits = (val: unknown): string => {
  return String(val ?? '')
    .replace(/[\u200e\u200f\u202a-\u202e\u061c]/g, '')
    .replace(/[٠-٩]/g, (d) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d)))
    .replace(/[۰-۹]/g, (d) => String('۰۱۲۳۴۵۶۷۸۹'.indexOf(d)))
    .trim();
};

export const getStoredHeroes = (): HeroProfile[] => {
  const data = secureStorage.getJson(HEROES_LIST_KEY, []) as HeroProfile[];
  if (Array.isArray(data) && data.length > 0) {
    return data;
  }
  return [];
};

export const saveStoredHeroes = (heroes: HeroProfile[]) => {
  secureStorage.setItem(HEROES_LIST_KEY, heroes);
};

export const getActiveHeroId = (): string | null => {
  return secureStorage.getItem(ACTIVE_HERO_ID_KEY);
};

export const setActiveHeroId = (id: string) => {
  secureStorage.setItem(ACTIVE_HERO_ID_KEY, id);
};
