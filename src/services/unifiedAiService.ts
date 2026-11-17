import { estimateCarbs, searchFoodSemantic } from './geminiService';
import { searchOfflineDb } from '../offline-db-food';
import { sendEncryptedApiCall } from '../lib/secureApi';
import { buildAiCacheKey, withAiCache } from '../lib/aiCache';

export async function unifiedAiSearch(
  searchStr: string,
  language: string
): Promise<any> {
  const normalizedQuery = searchStr.toLowerCase().trim();
  const cacheKey = buildAiCacheKey('unified-search', normalizedQuery, language);

  const { data: cachedOutcome, fromCache } = await withAiCache<any>(cacheKey, async () => {
    // --- CASCADE STEP 0.5: Encrypted Python Backend API Search ---
    try {
      const data: any = await sendEncryptedApiCall("PY_FOOD_SEARCH", { query: searchStr });
      if (data && data.success && data.results && data.results.length > 0) {
        const topMatch = data.results[0];
        const selectedName = (language === 'ar' && topMatch.name_ar) ? topMatch.name_ar : topMatch.name_en;
        if (selectedName && typeof topMatch.carbs === 'number' && !isNaN(topMatch.carbs) && topMatch.carbs > 0) {
          return {
            source: "py-api",
            system: "Python Custom AI API",
            result: {
              foodName: selectedName,
              carbs: topMatch.carbs,
              unit: topMatch.serving_description || "100g"
            }
          };
        }
      }
    } catch {
      console.warn("Encrypted Python API Search failed, cascading down...");
    }

    // --- CASCADE STEP 1: Highly Accurate Registered Database Lookup (Offline) ---
    const offlineMatches = searchOfflineDb(searchStr);
    const exactMatch = offlineMatches.find(m =>
      (m.nameAr.toLowerCase() === normalizedQuery || m.nameEn.toLowerCase() === normalizedQuery) &&
      typeof m.carbs === 'number' && !isNaN(m.carbs) && m.carbs > 0
    );

    if (exactMatch) {
      const selectedName = language === 'ar' ? exactMatch.nameAr : exactMatch.nameEn;
      const selectedUnit = language === 'ar' ? exactMatch.unit : '100g';
      return {
        source: "offline-db",
        system: language === 'ar' ? "قاعدة البيانات المعتمدة الموثقة" : "Verified Local Database",
        result: {
          foodName: selectedName,
          carbs: exactMatch.carbs,
          unit: selectedUnit
        }
      };
    }

    // --- CASCADE STEP 1.5: Smart Semantic Database Search via Gemini ---
    try {
      const semanticRes = await searchFoodSemantic(searchStr, language);
      if (semanticRes && semanticRes.success && semanticRes.results && semanticRes.results.length > 0) {
        const topMatch = semanticRes.results.find((r: any) => typeof r.carbs === 'number' && !isNaN(r.carbs) && r.carbs > 0);
        if (topMatch) {
          const selectedName = language === 'ar' && topMatch.name_ar ? topMatch.name_ar : topMatch.name_en;
          if (selectedName) {
            return {
              source: "semantic-ai",
              system: "Smart Semantic DB Search (Gemini)",
              result: {
                foodName: selectedName,
                carbs: topMatch.carbs,
                unit: topMatch.serving_description || "100g"
              }
            };
          }
        }
      }
    } catch {
      console.warn("Cascade Step 1.5 (Semantic DB Search) failed, proceeding...");
    }

    // --- CASCADE STEP 2: Direct Gemini AI Intelligence Estimation ---
    try {
      const geminiRes = await estimateCarbs(searchStr);
      if (
        geminiRes &&
        geminiRes.confidence !== 'low' &&
        geminiRes.foodName &&
        geminiRes.foodName.trim() &&
        typeof geminiRes.carbs === 'number' &&
        !isNaN(geminiRes.carbs) &&
        geminiRes.carbs > 0
      ) {
        return {
          source: "gemini-direct",
          system: "Gemini AI Brain (Direct Estimator)",
          result: {
            foodName: geminiRes.foodName,
            carbs: geminiRes.carbs,
            unit: geminiRes.unit || "100g"
          }
        };
      }
    } catch {
      console.warn("Cascade Step 2 (Direct Gemini AI) failed, proceeding...");
    }

    // --- CASCADE STEP 3: Offline Backup File fallback ---
    const validOfflineMatches = offlineMatches.filter(m => typeof m.carbs === 'number' && !isNaN(m.carbs) && m.carbs > 0);
    if (validOfflineMatches.length > 0) {
      const bestMatch = validOfflineMatches[0];
      const bestMatchName = language === 'ar' ? bestMatch.nameAr : bestMatch.nameEn;
      const bestMatchUnit = language === 'ar' ? bestMatch.unit : '100g';
      return {
        source: "offline-db",
        system: "Offline Backup Repository (Local Standard)",
        result: {
          foodName: bestMatchName,
          carbs: bestMatch.carbs,
          unit: bestMatchUnit
        },
        bulkMatches: validOfflineMatches
      };
    }

    // Return null so not-found errors aren't permanently cached
    return null;
  });

  if (cachedOutcome && cachedOutcome.result) {
    return {
      ...cachedOutcome,
      cached: fromCache
    };
  }

  return {
    source: "not-found",
    system: "Not Found",
    result: null,
    error: "NOT_FOUND",
    cached: false
  };
}
