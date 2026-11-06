import { secureStorage } from './storage';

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
  emergencyPhones: string[];
  allergies: string;

  // Child Assessment
  childHeight: number | '';
  childHeartStatus: 'normal' | 'pending' | 'checked';
  childStomachStatus: 'normal' | 'pending' | 'celiac_tested';
  childPhysicalNotes: string;

  // Logs & History
  history: any[];
  dailyReadings: any[];
  userFoods: any[];

  createdAt: number;
}

const HEROES_LIST_KEY = 'family_heroes_list';
const ACTIVE_HERO_ID_KEY = 'family_active_hero_id';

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
