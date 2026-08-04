import { GoogleGenAI, Type } from "@google/genai";
import { offlineFoodDatabase } from "../offline-db-food";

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

function getClientApiKey(): string {
  if (typeof process !== "undefined" && process.env && process.env.GEMINI_API_KEY) {
    return process.env.GEMINI_API_KEY;
  }
  if (typeof import.meta !== "undefined" && import.meta.env && import.meta.env.VITE_GEMINI_API_KEY) {
    return import.meta.env.VITE_GEMINI_API_KEY;
  }
  return "";
}

function getClientGenAI(): GoogleGenAI | null {
  const apiKey = getClientApiKey();
  if (!apiKey) return null;
  return new GoogleGenAI({ apiKey });
}

export async function searchFoodSemantic(query: string, lang: string = 'ar'): Promise<SemanticSearchResult | null> {
  const offlineDbStr = JSON.stringify(offlineFoodDatabase.map(f => ({
    id: Math.random().toString(), name_en: f.nameEn, name_ar: f.nameAr, carbs: f.carbs, cat_en: "", cat_ar: "", serving: f.unit
  })));

  try {
    const response = await fetch("/api/gemini/semantic", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ query, lang, offlineDbStr })
    }).catch(() => null);

    if (response && response.ok && response.headers.get("content-type")?.includes("application/json")) {
      return await response.json();
    }
  } catch (e) {
    // Server endpoint not available in serverless mode
  }

  // Client-Side Direct Gemini Execution (Serverless)
  try {
    const ai = getClientGenAI();
    if (!ai) return null;

    const systemInstruction = `You are a semantic search engine for a local food database.
You must find the closest matching food items from the provided JSON database based on the user's query.
1. The user query is: "${query}" (Language preference: ${lang})
2. Match the query against both English and Arabic names, and consider semantic meaning, spelling variations, and synonyms, typos, and related food terms.
3. Response Format: You MUST always respond in a strict JSON format.
4. If no results match semantically, return "success": false, an empty results array, and an appropriate error message in the matching language.
5. Output RAW JSON only.

Database to search against:
${offlineDbStr}`;

    const result = await ai.models.generateContent({
      model: "gemini-3.6-flash",
      contents: `Search query: "${query}"`,
      config: {
        systemInstruction,
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            success: { type: Type.BOOLEAN },
            query: { type: Type.STRING },
            lang: { type: Type.STRING },
            message: { type: Type.STRING },
            results: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  food_id: { type: Type.STRING },
                  name_en: { type: Type.STRING },
                  name_ar: { type: Type.STRING },
                  carbs: { type: Type.NUMBER },
                  category_en: { type: Type.STRING },
                  category_ar: { type: Type.STRING },
                  serving_description: { type: Type.STRING }
                },
                required: ["food_id", "name_en", "name_ar", "carbs", "category_en", "category_ar", "serving_description"]
              }
            }
          },
          required: ["success", "query", "lang", "results", "message"]
        }
      }
    });

    return JSON.parse(result.text || "{}");
  } catch (error) {
    console.error("Client Gemini Semantic Search Error:", error);
    return null;
  }
}

export async function estimateCarbs(query: string): Promise<CarbEstimation | null> {
  try {
    const response = await fetch("/api/gemini/estimate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ query })
    }).catch(() => null);

    if (response && response.ok && response.headers.get("content-type")?.includes("application/json")) {
      return await response.json();
    }
  } catch (e) {
    // Server endpoint not available in serverless mode
  }

  // Client-Side Direct Gemini Execution (Serverless)
  try {
    const ai = getClientGenAI();
    if (!ai) return null;

    const result = await ai.models.generateContent({
      model: "gemini-3.6-flash",
      contents: `Estimate the carbohydrate content for: "${query}". Provide the answer in JSON format.`,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            foodName: { type: Type.STRING },
            carbs: { type: Type.NUMBER, description: "Grams of carbohydrates" },
            unit: { type: Type.STRING, description: "The portion size (e.g., 100g, 1 medium piece)" },
            confidence: { type: Type.STRING, enum: ["high", "medium", "low"] },
            explanation: { type: Type.STRING, description: "Brief explanation of the estimate" }
          },
          required: ["foodName", "carbs", "unit", "confidence", "explanation"]
        }
      }
    });

    return JSON.parse(result.text || "{}");
  } catch (error) {
    console.error("Client Gemini Estimate Error:", error);
    return null;
  }
}

export async function analyzeFoodPdf(base64Data: string): Promise<FoodItemExtracted[]> {
  try {
    const response = await fetch("/api/gemini/pdf", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ base64Data })
    }).catch(() => null);

    if (response && response.ok && response.headers.get("content-type")?.includes("application/json")) {
      return await response.json();
    }
  } catch (e) {
    // Server endpoint not available in serverless mode
  }

  // Client-Side Direct Gemini Execution (Serverless)
  try {
    const ai = getClientGenAI();
    if (!ai) return [];

    const result = await ai.models.generateContent({
      model: "gemini-3.6-flash",
      contents: [
        { inlineData: { mimeType: "application/pdf", data: base64Data } },
        { text: "Extract a list of food items and their estimated carbohydrates per 100 grams from this document. Return as a JSON array of objects with 'name' and 'carbsPer100g' properties." }
      ],
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              name: { type: Type.STRING },
              carbsPer100g: { type: Type.NUMBER }
            },
            required: ["name", "carbsPer100g"]
          }
        }
      }
    });

    return JSON.parse(result.text || "[]");
  } catch (error) {
    console.error("Client PDF Analysis Error:", error);
    return [];
  }
}

export async function translateFoodNames(names: string[], targetLang: string): Promise<string[]> {
  try {
    const response = await fetch("/api/gemini/translate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ names, targetLang })
    }).catch(() => null);

    if (response && response.ok && response.headers.get("content-type")?.includes("application/json")) {
      return await response.json();
    }
  } catch (e) {
    // Server endpoint not available in serverless mode
  }

  // Client-Side Direct Gemini Execution (Serverless)
  try {
    const ai = getClientGenAI();
    if (!ai) return names;

    const result = await ai.models.generateContent({
      model: "gemini-3.6-flash",
      contents: `Translate the following food names to ${targetLang}: ${(names || []).join(", ")}. Return as a JSON array of strings.`,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.ARRAY,
          items: { type: Type.STRING }
        }
      }
    });

    return JSON.parse(result.text || "[]");
  } catch (error) {
    console.error("Client Translation Error:", error);
    return names;
  }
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
}

export async function parseMealVoiceQuery(
  spokenText: string,
  mealType: string = 'breakfast',
  icRatio: number = 15,
  lang: string = 'en'
): Promise<VoiceMealAnalysis> {
  const fallbackSummary = (carbs: number, dose: number) => {
    if (lang === 'ar') {
      return `مجموع الكربوهيدرات ${carbs} جرام. الجرعة المطلوبة للأنسولين هي ${dose} وحدة بناءً على معامل وجبة ${mealType}.`;
    }
    return `Total carbohydrates: ${carbs} grams. Recommended insulin dose: ${dose} units based on your ${mealType} ratio.`;
  };

  try {
    const ai = getClientGenAI();
    if (ai) {
      const prompt = `You are a specialized clinical diabetes assistant AI.
The user spoke a meal description: "${spokenText}".
Target meal type: ${mealType}.
Current Insulin-to-Carb (I:C) Ratio for this meal: 1 unit per ${icRatio} grams of carbs.
Language preference: ${lang}.

Tasks:
1. Parse all food items and their estimated or stated quantities/weights in grams.
2. Provide carbs per 100g and calculate item total carbs.
3. Compute total carbs (sum of items carbs).
4. Compute insulin dose = (totalCarbs / ${icRatio}) rounded to 1 decimal place.
5. Generate a clear, natural spoken summary in ${lang} language stating the total carbs and the calculated insulin units.

Return RAW JSON according to the schema.`;

      const result = await ai.models.generateContent({
        model: "gemini-3.6-flash",
        contents: prompt,
        config: {
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              transcript: { type: Type.STRING },
              items: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    name: { type: Type.STRING },
                    weightGrams: { type: Type.NUMBER },
                    carbsPer100g: { type: Type.NUMBER },
                    itemCarbs: { type: Type.NUMBER }
                  },
                  required: ["name", "weightGrams", "carbsPer100g", "itemCarbs"]
                }
              },
              totalCarbs: { type: Type.NUMBER },
              icRatioUsed: { type: Type.NUMBER },
              insulinDose: { type: Type.NUMBER },
              spokenSummary: { type: Type.STRING }
            },
            required: ["transcript", "items", "totalCarbs", "icRatioUsed", "insulinDose", "spokenSummary"]
          }
        }
      });

      if (result.text) {
        const parsed = JSON.parse(result.text);
        if (parsed && typeof parsed.totalCarbs === 'number') {
          return parsed as VoiceMealAnalysis;
        }
      }
    }
  } catch (err) {
    console.warn("Gemini AI API call failed or unauthorized, using smart offline meal parser:", err);
  }

  // Smart Offline Fallback Heuristic Parser
  // Matches patterns like "100 grams of apple", "46 grams for white bread", "100 جرام تفاح"
  const itemsParsed: Array<{ name: string; weightGrams: number; carbsPer100g: number; itemCarbs: number }> = [];
  const textLower = (spokenText || '').toLowerCase();
  
  // Regex to capture "<number> (g|grams|gram|جرام|جم) (of|for|من)? <food name>"
  const segmentRegex = /(\d+)\s*(?:g|grams|gram|جرام|جم)?\s*(?:of|for|من)?\s*([a-zA-Z\u0600-\u06FF\s]+)/gi;
  let match;

  // Common food carb density map fallback per 100g
  const commonCarbDensity: Record<string, number> = {
    apple: 14,
    apples: 14,
    تفاح: 14,
    bread: 50,
    "white bread": 50,
    خبز: 50,
    "خبز أبيض": 50,
    rice: 28,
    أرز: 28,
    banana: 23,
    موز: 23,
    milk: 5,
    حليب: 5,
    potato: 17,
    بطاطس: 17,
    pasta: 25,
    معكرونة: 25,
    مكرونة: 25
  };

  while ((match = segmentRegex.exec(textLower)) !== null) {
    const qty = parseInt(match[1], 10);
    let foodRaw = match[2].replace(/\s+(and|و|\,)\s*$/gi, '').trim();
    if (!foodRaw || foodRaw.length < 2) continue;

    // Find carb density
    let density = 25; // default fallback 25g carbs per 100g
    for (const [key, val] of Object.entries(commonCarbDensity)) {
      if (foodRaw.includes(key) || key.includes(foodRaw)) {
        density = val;
        break;
      }
    }

    const itemCarbs = Math.round((qty * density) / 100);
    itemsParsed.push({
      name: foodRaw.charAt(0).toUpperCase() + foodRaw.slice(1),
      weightGrams: qty,
      carbsPer100g: density,
      itemCarbs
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
    spokenSummary: fallbackSummary(calculatedTotalCarbs, calculatedInsulinDose)
  };
}

