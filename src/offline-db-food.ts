/**
 * OFFLINE FOOD DATABASE & SEARCH FALLBACK
 * 
 * This file contains a comprehensive list of offline-fallback food items extracted
 * from medical guides ("أنا ورغيف العيش" & "سوبر ماما") with accurate carbohydrate properties.
 * 
 * If a keyword in the Calculator tab is not found locally, and Gemini AI search 
 * are offline or fail, the application falls back dynamically to match the query against this database.
 * 
 * DEVELOPER GUIDE FOR EDITING OFFLINE FOODS:
 * 1. Each entry contains:
 *    - `nameAr`: Arabic name of the food item
 *    - `nameEn`: English translation or equivalent of the food item
 *    - `carbs`: Carbohydrates in grams per 100g (or per the specified unit)
 *    - `unit`: Serving size unit (e.g. "100 جرام" or "100g")
 * 2. To add a new category or item, append it inline to the list.
 */

import { secureStorage } from './lib/storage';

export interface OfflineFoodItem {
  nameAr: string;
  nameEn: string;
  carbs: number;
  unit: string;
}

export const offlineFoodDatabase: OfflineFoodItem[] = [
  // --- BREADS, TOAST & DOUGHS (المخبوزات والنشويات) ---
  { nameAr: "(عيش بلدي / توست) أسمر", nameEn: "Brown Baladi Bread / Toast", carbs: 50, unit: "100 جرام" },
  { nameAr: "(عيش بلدي / توست) أبيض", nameEn: "White Baladi Bread / Toast", carbs: 50, unit: "100 جرام" },
  { nameAr: "عيش فينو", nameEn: "Fino Bread (Samoon)", carbs: 55, unit: "100 جرام" },
  { nameAr: "عيش فينو المجاعات", nameEn: "Fino Bread (Maja'at low-density)", carbs: 65, unit: "100 جرام" },
  { nameAr: "عيش شامي", nameEn: "Shami Bread", carbs: 58, unit: "100 جرام" },
  { nameAr: "عيش الذرة", nameEn: "Cornbread", carbs: 54, unit: "100 جرام" },
  { nameAr: "عيش محمص", nameEn: "Toasted Bread", carbs: 56, unit: "100 جرام" },
  { nameAr: "بقسماط", nameEn: "Rusk / Baksamat", carbs: 60, unit: "100 جرام" },
  { nameAr: "بقسماط مطحون ناعم", nameEn: "Fine Ground Rusk / Breadcrumbs", carbs: 72, unit: "100 جرام" },
  { nameAr: "دقيق أبيض", nameEn: "White Flour", carbs: 76, unit: "100 جرام" },
  { nameAr: "سميد", nameEn: "Semolina", carbs: 120, unit: "كوب" },
  { nameAr: "ورقة الجلاش", nameEn: "Goulash Sheet (one)", carbs: 10, unit: "واحد" },

  // --- GRAINS, RICE & PASTA (الأرز والمكرونة والحبوب) ---
  { nameAr: "أرز أبيض مطهي طويل الحبة", nameEn: "Cooked White Long Grain Rice", carbs: 28, unit: "100 جرام" },
  { nameAr: "أرز أسمر مطهي", nameEn: "Cooked Brown Rice", carbs: 23, unit: "100 جرام" },
  { nameAr: "أرز بسمتي أبيض", nameEn: "White Basmati Rice", carbs: 28, unit: "100 جرام" },
  { nameAr: "أرز بسمتي أسمر", nameEn: "Brown Basmati Rice", carbs: 23, unit: "100 جرام" },
  { nameAr: "أرز أبيض مصري", nameEn: "Egyptian Cooked White Rice", carbs: 30, unit: "100 جرام" },
  { nameAr: "أرز أبيض مصري بالشعرية", nameEn: "Egyptian White Rice with Vermicelli", carbs: 30, unit: "100 جرام" },
  { nameAr: "أرز أبيض مصري صيادية", nameEn: "Egyptian White Rice Sayadeya", carbs: 30, unit: "100 جرام" },
  { nameAr: "برغل (نيء)", nameEn: "Bulgur Grains (Raw)", carbs: 76, unit: "100 جرام" },
  { nameAr: "برغل مطبوخ", nameEn: "Cooked Bulgur", carbs: 19, unit: "100 جرام" },
  { nameAr: "شعيرية محمرة", nameEn: "Fried Vermicelli", carbs: 25, unit: "100 جرام" },
  { nameAr: "شعيرية مسلوقة", nameEn: "Cooked Vermicelli", carbs: 25, unit: "100 جرام" },
  { nameAr: "لسان عصفور محمر أو مسلوق", nameEn: "Cooked Orzo Pasta", carbs: 15, unit: "100 جرام" },
  { nameAr: "مكرونة مسلوقة", nameEn: "Cooked Plain Pasta", carbs: 30, unit: "100 جرام" },
  { nameAr: "نودلز سادة", nameEn: "Plain Noodles", carbs: 35, unit: "100 جرام" },
  { nameAr: "شوفان", nameEn: "Oats", carbs: 66, unit: "100 جرام" },

  // --- LEGUMES (البقوليات) ---
  { nameAr: "عدس مسلوق", nameEn: "Boiled Lentils", carbs: 20, unit: "100 جرام" },
  { nameAr: "حمص مسلوق", nameEn: "Boiled Chickpeas", carbs: 27, unit: "100 جرام" },
  { nameAr: "فول مدمس", nameEn: "Foul Mudammas (Fava beans)", carbs: 20, unit: "100 جرام" },
  { nameAr: "لوبيا مسلوقة", nameEn: "Boiled Black-eyed Peas", carbs: 21, unit: "100 جرام" },
  { nameAr: "فاصوليا بيضاء مسلوقة", nameEn: "Boiled White Kidney Beans", carbs: 25, unit: "100 جرام" },
  { nameAr: "ترمس مسلوق", nameEn: "Boiled Lupine Beans", carbs: 7, unit: "100 جرام" },
  { nameAr: "بليلة", nameEn: "Belila Wheat Grains", carbs: 7.5, unit: "ملعقة" },
  { nameAr: "بسلة خضراء مسلوقة", nameEn: "Boiled Green Peas", carbs: 12, unit: "100 جرام" },

  // --- SWEETS, EASTERN COOKIES & HOLIDAY BAKERY (المخبوزات والشرقية وحلويات العيد) ---
  { nameAr: "بسكوت (العيد)", nameEn: "Kahk El-Eid Eid Biscuit", carbs: 70, unit: "100 جرام" },
  { nameAr: "بسكوت نشادر سادة", nameEn: "Ammonia Plain Biscuit", carbs: 70, unit: "100 جرام" },
  { nameAr: "بيتي فور ساده", nameEn: "Plain Petit Four", carbs: 50, unit: "100 جرام" },
  { nameAr: "بيتيفور بالمربى و الفرماسيل", nameEn: "Petit Four with Jam & Sprinkles", carbs: 80, unit: "100 جرام" },
  { nameAr: "كعك بسكر", nameEn: "Eid Kahk with Powdered Sugar", carbs: 80, unit: "100 جرام" },
  { nameAr: "كعك ساده", nameEn: "Plain Eid Kahk", carbs: 70, unit: "100 جرام" },
  { nameAr: "غريبه", nameEn: "Ghariba (Eid butter cookie)", carbs: 65, unit: "100 جرام" },
  { nameAr: "معمول التمر", nameEn: "Date Maamoul Cooky", carbs: 65, unit: "100 جرام" },
  { nameAr: "معمول بالجوز", nameEn: "Walnut Maamoul Cooky", carbs: 75, unit: "100 جرام" },
  { nameAr: "معمول بالفستق", nameEn: "Pistachio Maamoul Cooky", carbs: 50, unit: "100 جرام" },
  { nameAr: "بسبوسة شربات زيادة", nameEn: "Basbousa Extra Syrup", carbs: 60, unit: "100 جرام" },
  { nameAr: "بسبوسة شربات قليل", nameEn: "Basbousa Low Syrup", carbs: 40, unit: "100 جرام" },
  { nameAr: "كنافة بالجبنة", nameEn: "Cheese Kunafa", carbs: 30, unit: "100 جرام" },
  { nameAr: "كنافة بالقشطة", nameEn: "Ashta Kunafa", carbs: 36, unit: "100 جرام" },
  { nameAr: "كنافة بالمكسرات", nameEn: "Nuts Kunafa", carbs: 50, unit: "100 جرام" },
  { nameAr: "لقمة القاضي / زلابية", nameEn: "Luqmat El-Qadi (Dumplings)", carbs: 50, unit: "100 جرام" },
  { nameAr: "بلح الشام", nameEn: "Balah El-Shaam Sweet", carbs: 60, unit: "100 جرام" },
  { nameAr: "جلاش بالكريمة", nameEn: "Ashta Goulash Sweet", carbs: 50, unit: "100 جرام" },
  { nameAr: "هريسة بالمكسرات", nameEn: "Nuts Harissa Sweet", carbs: 60, unit: "100 جرام" },
  { nameAr: "أم علي", nameEn: "Om Ali Pudding", carbs: 30, unit: "100 جرام" },
  { nameAr: "مهلبية", nameEn: "Mahallabiya Milk Pudding", carbs: 83, unit: "100 جرام" },
  { nameAr: "كريم كاراميل", nameEn: "Cream Caramel", carbs: 22, unit: "100 جرام" },
  { nameAr: "كاسترد", nameEn: "Custard Pudding", carbs: 30, unit: "100 جرام" },
  { nameAr: "تشيز كيك", nameEn: "Cheesecake", carbs: 35, unit: "100 جرام" },

  // --- VEGETABLES & SALADS (خضروات وسلطات) ---
  { nameAr: "بامية مسلوقة", nameEn: "Boiled Okra", carbs: 5, unit: "100 جرام" },
  { nameAr: "بروكلي مسلوق / ني", nameEn: "Boiled or Raw Broccoli", carbs: 5, unit: "100 جرام" },
  { nameAr: "بطاطا حلوة نىء", nameEn: "Raw Sweet Potato", carbs: 20, unit: "100 جرام" },
  { nameAr: "بطاطس بيوريه", nameEn: "Mashed Potato", carbs: 17, unit: "100 جرام" },
  { nameAr: "بطاطس مقلية", nameEn: "French Fries", carbs: 38, unit: "100 جرام" },
  { nameAr: "جزر", nameEn: "Carrot", carbs: 10, unit: "100 جرام" },
  { nameAr: "طماطم طازجة", nameEn: "Fresh Tomato", carbs: 4, unit: "100 جرام" },
  { nameAr: "طماطم مجففة", nameEn: "Sun-dried Tomato", carbs: 55, unit: "100 جرام" },
  { nameAr: "كول سلو", nameEn: "Coleslaw Salad", carbs: 15, unit: "100 جرام" },
  { nameAr: "سلطة بطاطس بالمايونيز", nameEn: "Potato Salad with Mayonnaise", carbs: 11, unit: "100 جرام" },
  { nameAr: "سلطة بقوليات", nameEn: "Legume Salad", carbs: 25, unit: "100 جرام" },

  // --- FRUITS (فواكهة) ---
  { nameAr: "تفاح", nameEn: "Apple", carbs: 14, unit: "100 جرام" },
  { nameAr: "برتقال", nameEn: "Orange", carbs: 13, unit: "100 جرام" },
  { nameAr: "بلح – تمر", nameEn: "Dates / Balah", carbs: 75, unit: "100 جرام" },
  { nameAr: "عنب", nameEn: "Grapes", carbs: 18, unit: "100 جرام" },
  { nameAr: "فراولة", nameEn: "Strawberry", carbs: 8, unit: "100 جرام" },
  { nameAr: "موز", nameEn: "Banana", carbs: 23, unit: "100 جرام" },
  { nameAr: "تين شوكي", nameEn: "Prickly Pear / Barbary Fig", carbs: 9, unit: "100 جرام" },
  { nameAr: "أفوكادو", nameEn: "Avocado", carbs: 9, unit: "100 جرام" },
  { nameAr: "توت أزرق", nameEn: "Blueberry", carbs: 15, unit: "100 جرام" },
  { nameAr: "جوافة", nameEn: "Guava", carbs: 14, unit: "100 جرام" },
  { nameAr: "رمان حب", nameEn: "Pomegranate Seeds", carbs: 19, unit: "100 جرام" },

  // --- FAST FOOD & MORE (وجبات سريعة ومختلفة) ---
  { nameAr: "البيتزا", nameEn: "Pizza Slices", carbs: 25, unit: "100 جرام" },
  { nameAr: "الجلاش باللحم", nameEn: "Goulash Layered with Meat", carbs: 30, unit: "100 جرام" },
  { nameAr: "ناجتس / أصابع دجاج", nameEn: "Chicken Nuggets / Tenders", carbs: 15, unit: "100 جرام" },
  { nameAr: "الممبار", nameEn: "Mombar (Stuffed Sausage)", carbs: 25, unit: "100 جرام" },
  { nameAr: "دوريتوز", nameEn: "Doritos Chips", carbs: 65, unit: "100 جرام" },
  { nameAr: "شيبس ليز", nameEn: "Lays Chips", carbs: 50, unit: "100 جرام" },
  { nameAr: "برجر كينج حلقات البصل", nameEn: "Burger King Onion Rings", carbs: 36, unit: "100 جرام" },
  { nameAr: "ماكدونالدز أبل باي", nameEn: "McDonald's Apple Pie", carbs: 32, unit: "100 جرام" },

  // --- DAIRY & MILKS (منتجات الألبان والأجبان) ---
  { nameAr: "حليب سادة", nameEn: "Whole / Skim Plain Milk", carbs: 5, unit: "100 جرام" },
  { nameAr: "زبادي سادة", nameEn: "Plain Yogurt (Baladi)", carbs: 7, unit: "100 جرام" }
];

/**
 * Helper to normalize Arabic characters for robust search matching.
 */
function normalizeArabic(str: string): string {
  return str
    .replace(/[أإآ]/g, "ا")
    .replace(/ة/g, "ه")
    .replace(/ى/g, "ي")
    .replace(/ئ/g, "ي")
    .replace(/ؤ/g, "و");
}

/**
 * Searches the offline database for matching foods.
 * Supports partial matching on Arabic and English fields with Arabic orthographic normalization.
 * Returns sorted list of matching items.
 */
export function searchOfflineDb(query: string): OfflineFoodItem[] {
  if (!query || !query.trim()) return [];
  const normalizedQuery = normalizeArabic(query.toLowerCase().trim());

  // Load custom user saved items to support offline retrieval
  let userOfflineFoods: OfflineFoodItem[] = [];
  try {
    userOfflineFoods = secureStorage.getJson("hero_user_offline_foods", []);
    if (!Array.isArray(userOfflineFoods)) {
      userOfflineFoods = [];
    }
    userOfflineFoods = userOfflineFoods.filter(f => f && (f.nameAr || f.nameEn));
  } catch (e) {
    userOfflineFoods = [];
  }

  const combinedDatabase = [...offlineFoodDatabase, ...userOfflineFoods];

  // Score matching items for optimal search results ordering
  const scoredItems = combinedDatabase.map(item => {
    let score = 0;
    const nameAr = normalizeArabic(item.nameAr.toLowerCase());
    const nameEn = item.nameEn.toLowerCase();

    // Exact match gives top rating
    if (nameAr === normalizedQuery || nameEn === normalizedQuery) {
      score += 100;
    }
    // Starts with match is rated highly
    else if (nameAr.startsWith(normalizedQuery) || nameEn.startsWith(normalizedQuery)) {
      score += 50;
    }
    // Substring matches
    else if (nameAr.includes(normalizedQuery) || nameEn.includes(normalizedQuery)) {
      score += 20;
    }

    // Keyword match
    const keywords = normalizedQuery.split(/\s+/).filter(word => word.length > 1);
    let keywordMatches = 0;
    for (const kw of keywords) {
      if (nameAr.includes(kw) || nameEn.includes(kw)) {
        keywordMatches++;
      }
    }
    if (keywordMatches > 0) {
      score += keywordMatches * 10;
    }

    return { item, score };
  });

  return scoredItems
    .filter(pair => pair.score > 0)
    .sort((a, b) => b.score - a.score)
    .map(pair => pair.item);
}
