import { offlineFoodDatabase } from "../offline-db-food";
import { sendEncryptedApiCall } from "../lib/secureApi";
import { buildAiCacheKey, withAiCache } from "../lib/aiCache";

export interface SemanticSearchResult {
  success: boolean;
  query: string;
  lang: string;
  message: string;
  results: Array<{
    food_id: string;
    name_en: string;
    name_ar: string;
    carbs: number;
    category_en: string;
    category_ar: string;
    serving_description: string;
  }>;
}

export interface CarbEstimation {
  foodName: string;
  carbs: number;
  unit: string;
  confidence: 'high' | 'medium' | 'low';
  explanation: string;
}

export interface FoodItemExtracted {
  name: string;
  carbsPer100g: number;
}

export interface VoiceMealAnalysis {
  transcript: string;
  items: Array<{
    name: string;
    weightGrams: number;
    carbsPer100g: number;
    itemCarbs: number;
  }>;
  totalCarbs: number;
  icRatioUsed: number;
  insulinDose: number;
  spokenSummary: string;
  capturedTimestamp?: string;
  timeDisplayString?: string;
}

export async function searchFoodSemantic(query: string, lang: string = 'ar'): Promise<SemanticSearchResult | null> {
  const cacheKey = buildAiCacheKey('semantic', query, lang);
  const { data } = await withAiCache<SemanticSearchResult>(cacheKey, async () => {
    const offlineDbStr = JSON.stringify(offlineFoodDatabase.map(f => ({
      id: Math.random().toString(), name_en: f.nameEn, name_ar: f.nameAr, carbs: f.carbs, cat_en: "", cat_ar: "", serving: f.unit
    })));

    try {
      const encryptedResult = await sendEncryptedApiCall<SemanticSearchResult>("GEMINI_SEMANTIC", { query, lang, offlineDbStr });
      if (encryptedResult && encryptedResult.success && encryptedResult.results?.length > 0) {
        return encryptedResult;
      }
    } catch (e) {
      console.warn("Secure semantic search failed:", e);
    }
    return null;
  });

  return data;
}

export async function estimateCarbs(query: string): Promise<CarbEstimation | null> {
  const cacheKey = buildAiCacheKey('estimate', query);
  const { data } = await withAiCache<CarbEstimation>(cacheKey, async () => {
    try {
      const encryptedResult = await sendEncryptedApiCall<CarbEstimation>("GEMINI_ESTIMATE", { query });
      if (encryptedResult && typeof encryptedResult.carbs === 'number' && encryptedResult.carbs > 0) {
        return encryptedResult;
      }
    } catch (e) {
      console.warn("Secure carb estimation failed:", e);
    }
    return null;
  });

  return data;
}

export async function analyzeFoodPdf(base64Data: string): Promise<FoodItemExtracted[]> {
  try {
    const encryptedResult = await sendEncryptedApiCall<FoodItemExtracted[]>("GEMINI_PDF", { base64Data });
    if (encryptedResult && Array.isArray(encryptedResult)) return encryptedResult;
  } catch (e) {
    console.warn("Secure PDF analysis failed:", e);
  }

  return [];
}

export async function translateFoodNames(names: string[], targetLang: string): Promise<string[]> {
  if (!names || names.length === 0) return names;
  const cacheKey = buildAiCacheKey('translate', names.join('|'), targetLang);
  const { data } = await withAiCache<string[]>(cacheKey, async () => {
    try {
      const encryptedResult = await sendEncryptedApiCall<string[]>("GEMINI_TRANSLATE", { names, targetLang });
      if (encryptedResult && Array.isArray(encryptedResult) && encryptedResult.length > 0) {
        return encryptedResult;
      }
    } catch (e) {
      console.warn("Secure translation failed:", e);
    }
    return null;
  });

  return data || names;
}

function extractTimeFromText(spokenText: string, lang: string = 'en'): { capturedTimestamp: string; timeDisplayString: string } {
  const now = new Date();
  let hour = now.getHours();
  let minute = now.getMinutes();

  const textLower = (spokenText || '').toLowerCase();

  // Pattern 1: HH:MM or HH:MM AM/PM or HH:MM م/ص
  const timeRegex = /(\d{1,2}):(\d{2})\s*(am|pm|صباحا|صباحاً|مساء|مساءً|م|ص)?/i;
  const match1 = textLower.match(timeRegex);

  // Pattern 2: "at 2 PM", "الساعة 2", "ساعة 2", "at 14"
  const wordTimeRegex = /(?:at|around|@|الساعة|الساعه|ساعة|ساعه)\s*(\d{1,2})\s*(am|pm|صباحا|صباحاً|مساء|مساءً|م|ص)?/i;
  const match2 = textLower.match(wordTimeRegex);

  if (match1) {
    let parsedHour = parseInt(match1[1], 10);
    const parsedMin = parseInt(match1[2], 10);
    const ampm = (match1[3] || '').toLowerCase();

    if ((ampm.includes('pm') || ampm.includes('مساء') || ampm.includes('م')) && parsedHour < 12) {
      parsedHour += 12;
    } else if ((ampm.includes('am') || ampm.includes('صباح') || ampm.includes('ص')) && parsedHour === 12) {
      parsedHour = 0;
    }

    if (parsedHour >= 0 && parsedHour < 24 && parsedMin >= 0 && parsedMin < 60) {
      hour = parsedHour;
      minute = parsedMin;
    }
  } else if (match2) {
    let parsedHour = parseInt(match2[1], 10);
    const ampm = (match2[2] || '').toLowerCase();

    if ((ampm.includes('pm') || ampm.includes('مساء') || ampm.includes('م')) && parsedHour < 12) {
      parsedHour += 12;
    } else if ((ampm.includes('am') || ampm.includes('صباح') || ampm.includes('ص')) && parsedHour === 12) {
      parsedHour = 0;
    }

    if (parsedHour >= 0 && parsedHour < 24) {
      hour = parsedHour;
      minute = 0;
    }
  }

  const dateObj = new Date();
  if (textLower.includes('yesterday') || textLower.includes('أمس') || textLower.includes('امس')) {
    dateObj.setDate(dateObj.getDate() - 1);
  }

  dateObj.setHours(hour, minute, 0, 0);

  const formatHour = hour % 12 === 0 ? 12 : hour % 12;
  const ampmStr = lang === 'ar' ? (hour >= 12 ? 'م' : 'ص') : (hour >= 12 ? 'PM' : 'AM');
  const minStr = minute < 10 ? `0${minute}` : `${minute}`;
  const display = `${formatHour}:${minStr} ${ampmStr}`;

  return {
    capturedTimestamp: dateObj.toISOString(),
    timeDisplayString: display
  };
}

export async function parseMealVoiceQuery(
  spokenText: string,
  mealType: string = 'breakfast',
  icRatio: number = 15,
  lang: string = 'en'
): Promise<VoiceMealAnalysis> {
  const timeExtracted = extractTimeFromText(spokenText, lang);

  const fallbackSummary = (carbs: number, dose: number) => {
    if (lang === 'ar') {
      return `مجموع الكربوهيدرات ${carbs} جرام. الجرعة المطلوبة للأنسولين هي ${dose} وحدة بناءً على معامل وجبة ${mealType}. الوقت المحدد: ${timeExtracted.timeDisplayString}.`;
    }
    return `Total carbohydrates: ${carbs} grams. Recommended insulin dose: ${dose} units based on your ${mealType} ratio. Captured time: ${timeExtracted.timeDisplayString}.`;
  };

  // Try Server-Side Secure Gateway first
  try {
    const encryptedResult = await sendEncryptedApiCall<VoiceMealAnalysis>("GEMINI_VOICE_MEAL", {
      spokenText,
      mealType,
      icRatio,
      lang
    });
    if (encryptedResult && typeof encryptedResult.totalCarbs === 'number' && Array.isArray(encryptedResult.items)) {
      if (!encryptedResult.capturedTimestamp) {
        encryptedResult.capturedTimestamp = timeExtracted.capturedTimestamp;
        encryptedResult.timeDisplayString = timeExtracted.timeDisplayString;
      }
      return encryptedResult;
    }
  } catch (err) {
    console.warn("Secure voice meal analysis gateway call failed, using offline fallback:", err);
  }

  // Smart Offline Fallback Heuristic Parser
  const itemsParsed: Array<{ name: string; weightGrams: number; carbsPer100g: number; itemCarbs: number }> = [];
  const textLower = (spokenText || '').toLowerCase();

  const foodDictionary: Array<{
    keywords: string[];
    nameEn: string;
    nameAr: string;
    unitWeight: number;
    carbsPer100g: number;
  }> = [
    { keywords: ['apple', 'apples', 'تفاح', 'تفاحة', 'تفاحتين'], nameEn: 'Apple', nameAr: 'تفاح', unitWeight: 150, carbsPer100g: 14 },
    { keywords: ['banana', 'bananas', 'موز', 'موزة'], nameEn: 'Banana', nameAr: 'موز', unitWeight: 120, carbsPer100g: 23 },
    { keywords: ['rice', 'أرز', 'رز'], nameEn: 'Rice', nameAr: 'أرز', unitWeight: 180, carbsPer100g: 28 },
    { keywords: ['bread', 'خبز', 'عيش'], nameEn: 'Bread', nameAr: 'خبز', unitWeight: 35, carbsPer100g: 50 },
    { keywords: ['milk', 'حليب', 'لبن'], nameEn: 'Milk', nameAr: 'حليب', unitWeight: 240, carbsPer100g: 5 },
    { keywords: ['pizza', 'بيتزا'], nameEn: 'Pizza', nameAr: 'بيتزا', unitWeight: 110, carbsPer100g: 26 },
    { keywords: ['pasta', 'معكرونة', 'مكرونة'], nameEn: 'Pasta', nameAr: 'معكرونة', unitWeight: 180, carbsPer100g: 25 },
    { keywords: ['potato', 'potatoes', 'بطاطس', 'بطاطا'], nameEn: 'Potato', nameAr: 'بطاطس', unitWeight: 150, carbsPer100g: 17 },
    { keywords: ['orange', 'oranges', 'برتقال', 'برتقالة'], nameEn: 'Orange', nameAr: 'برتقال', unitWeight: 130, carbsPer100g: 12 },
    { keywords: ['egg', 'eggs', 'بيض', 'بيضة'], nameEn: 'Egg', nameAr: 'بيض', unitWeight: 50, carbsPer100g: 1 }
  ];

  const gramRegex = /(\d+)\s*(?:g|grams|gram|جرام|جم)\s*(?:of|for|من)?\s*([a-zA-Z\u0600-\u06FF\s]+)/gi;
  let gMatch;
  while ((gMatch = gramRegex.exec(textLower)) !== null) {
    const qty = parseInt(gMatch[1], 10);
    const rawFood = gMatch[2].replace(/\s+(and|و|\,)\s*$/gi, '').trim();
    const matchedDict = foodDictionary.find(f => f.keywords.some(k => rawFood.includes(k)));
    const density = matchedDict ? matchedDict.carbsPer100g : 25;
    const name = matchedDict ? (lang === 'ar' ? matchedDict.nameAr : matchedDict.nameEn) : (rawFood.charAt(0).toUpperCase() + rawFood.slice(1));
    const itemCarbs = Math.round((qty * density) / 100);
    itemsParsed.push({ name, weightGrams: qty, carbsPer100g: density, itemCarbs });
  }

  if (itemsParsed.length === 0) {
    foodDictionary.forEach(food => {
      const matchFound = food.keywords.some(k => textLower.includes(k));
      if (matchFound) {
        let count = 1;
        const numberMatch = textLower.match(new RegExp(`(\\d+)\\s*(?:bowl|cup|slice|plate|piece|serving|كوب|طبق|شريحة|قطعة)?\\s*(?:of|من)?\\s*(?:${food.keywords.join('|')})`, 'i'));
        if (numberMatch && numberMatch[1]) {
          count = parseInt(numberMatch[1], 10);
        } else if (textLower.includes('تفاحتين') || textLower.includes('موزتين')) {
          count = 2;
        }

        const totalWeight = food.unitWeight * count;
        const itemCarbs = Math.round((totalWeight * food.carbsPer100g) / 100);
        itemsParsed.push({
          name: lang === 'ar' ? food.nameAr : food.nameEn,
          weightGrams: totalWeight,
          carbsPer100g: food.carbsPer100g,
          itemCarbs
        });
      }
    });
  }

  if (itemsParsed.length === 0) {
    itemsParsed.push({
      name: spokenText || (lang === 'ar' ? "وجبة صوتية" : "Spoken Meal"),
      weightGrams: 100,
      carbsPer100g: 25,
      itemCarbs: 25
    });
  }

  const calculatedTotalCarbs = itemsParsed.reduce((sum, item) => sum + item.itemCarbs, 0);
  const calculatedInsulinDose = Number((calculatedTotalCarbs / Math.max(1, icRatio)).toFixed(1));

  return {
    transcript: spokenText,
    items: itemsParsed,
    totalCarbs: calculatedTotalCarbs,
    icRatioUsed: icRatio,
    insulinDose: calculatedInsulinDose,
    spokenSummary: fallbackSummary(calculatedTotalCarbs, calculatedInsulinDose),
    capturedTimestamp: timeExtracted.capturedTimestamp,
    timeDisplayString: timeExtracted.timeDisplayString
  };
}
