import { estimateCarbs, searchFoodSemantic } from './geminiService';
import { searchOfflineDb } from '../offline-db-food';

export async function unifiedAiSearch(
  searchStr: string,
  language: string
): Promise<any> {
  const normalizedQuery = searchStr.toLowerCase().trim();

  // --- SERVERLESS CASCADE MODE ---
  // All AI interactions and data flow operate seamlessly from client-device/browser.

  // --- CASCADE STEP 0.5: Python Backend API Search ---
  try {
    let response = await fetch(`/api/py/search?q=${encodeURIComponent(searchStr)}`).catch(() => null);
    if (!response || !response.ok || !response.headers.get("content-type")?.includes("application/json")) {
      // Direct Serverless External Python API call
      const defaultPyUrl = "https://elixir-kite-unrest.ngrok-free.dev";
      const defaultPyKey = "food_ai_3a5b84fc79b54ae4946f227ccc506d72";
      const rawPyUrl = (typeof process !== "undefined" && process.env && process.env.PY_API_URL)
        || (typeof import.meta !== "undefined" && import.meta.env && import.meta.env.VITE_PY_API_URL)
        || defaultPyUrl;
      const pyUrl = rawPyUrl.startsWith("http") ? rawPyUrl : `https://${rawPyUrl}`;
      const apiKey = (typeof process !== "undefined" && process.env && process.env.PY_API_KEY)
        || (typeof import.meta !== "undefined" && import.meta.env && import.meta.env.VITE_PY_API_KEY)
        || defaultPyKey;

      response = await fetch(`${pyUrl}/api/foods/search?q=${encodeURIComponent(searchStr)}`, {
        headers: {
          "Accept": "application/json",
          "X-API-KEY": apiKey,
          "ngrok-skip-browser-warning": "true"
        }
      }).catch(() => null);
    }
    if (response && response.ok && response.headers.get("content-type")?.includes("application/json")) {
      const data = await response.json();
      if (data.success && data.results && data.results.length > 0) {
        const topMatch = data.results[0];
        const selectedName = (language === 'ar' && topMatch.name_ar) ? topMatch.name_ar : topMatch.name_en;
        if (selectedName && typeof topMatch.carbs === 'number' && !isNaN(topMatch.carbs)) {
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
    }
  } catch (e) {
    console.warn("Python External API Search failed, cascading down...");
  }

  // --- CASCADE STEP 1: Highly Accurate Registered Database Lookup (Offline) ---
  const offlineMatches = searchOfflineDb(searchStr);
  const exactMatch = offlineMatches.find(m => 
    m.nameAr.toLowerCase() === normalizedQuery || 
    m.nameEn.toLowerCase() === normalizedQuery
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
      const topMatch = semanticRes.results[0];
      const selectedName = language === 'ar' && topMatch.name_ar ? topMatch.name_ar : topMatch.name_en;
      
      if (selectedName && typeof topMatch.carbs === 'number' && !isNaN(topMatch.carbs)) {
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
  } catch (e) {
    console.warn("Cascade Step 1.5 (Semantic DB Search) failed, proceeding...");
  }

  // --- CASCADE STEP 2: Direct Gemini AI Intelligence Estimation ---
  try {
    const geminiRes = await estimateCarbs(searchStr);
    if (geminiRes && geminiRes.confidence !== 'low' && geminiRes.foodName && typeof geminiRes.carbs === 'number' && !isNaN(geminiRes.carbs)) {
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
  } catch (e) {
    console.warn("Cascade Step 2 (Direct Gemini AI) failed, proceeding...");
  }

  // --- CASCADE STEP 3: Offline Backup File fallback ---
  if (offlineMatches.length > 0) {
    const bestMatch = offlineMatches[0];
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
      bulkMatches: offlineMatches
    };
  }

  throw new Error("No results found in any cascade step.");
}
