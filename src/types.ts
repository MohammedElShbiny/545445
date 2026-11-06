export type MealType = 'breakfast' | 'lunch' | 'dinner' | 'snack';

export interface MealItem {
  id: string;
  name: string;
  carbsPer100g: number;
  weight: number;
  unit: string;
}

export interface HistoryEntry {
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

export interface DailyReading {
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

export interface AutoBackup {
  id: string;
  timestamp: number;
  dateStr: string;
  dailyReadingsCount: number;
  reason: string;
  data: string;
}

export interface FoodItem {
  id: string;
  name: string;
  carbs: number;
  unit: string;
  isCustom?: boolean;
}
