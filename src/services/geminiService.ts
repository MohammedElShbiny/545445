import { GoogleGenAI, Type } from "@google/genai";

/**
 * AI CORE SERVICES
 * This module handles all interactions with Google's Gemini models.
 * It provides food extraction from PDF, carb estimation from text,
 * and translation services.
 */

// Initialize Gemini (In AI Studio, process.env.GEMINI_API_KEY is available)
let genAI: any = null;
function getGenAI() {
  if (!genAI) {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      throw new Error("GEMINI_API_KEY is missing. Set it in the environment.");
    }
    genAI = new GoogleGenAI({ apiKey });
  }
  return genAI;
}

/**
 * Interface for the AI's estimation response.
 */
export interface CarbEstimation {
  foodName: string;
  carbs: number;
  unit: string;
  confidence: "high" | "medium" | "low";
  explanation: string;
}

export interface FoodItemExtracted {
  name: string;
  carbsPer100g: number;
}

/**
 * Estimate carb content for a specific food string.
 * Uses Schema-based generation to ensure valid JSON response.
 */
export async function estimateCarbs(query: string): Promise<CarbEstimation | null> {
  try {
    const ai = getGenAI();
    const model = ai.getGenerativeModel({ model: "gemini-1.5-flash" });
    
    const result = await model.generateContent({
      contents: [{ role: "user", parts: [{ text: `Estimate the carbohydrate content for: "${query}". Provide the answer in JSON format.` }] }],
      generationConfig: {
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

    const text = result.response.text();
    if (!text) return null;
    return JSON.parse(text.trim()) as CarbEstimation;
  } catch (error) {
    console.error("Gemini Error:", error);
    return null;
  }
}

/**
 * Analyzes a PDF document containing food lists and extracts nutritional info.
 */
export async function analyzeFoodPdf(base64Data: string): Promise<FoodItemExtracted[]> {
  try {
    const ai = getGenAI();
    const model = ai.getGenerativeModel({ model: "gemini-1.5-flash" });

    const result = await model.generateContent({
      contents: [
        {
          role: "user",
          parts: [
            { inlineData: { mimeType: "application/pdf", data: base64Data } },
            { text: "Extract a list of food items and their estimated carbohydrates per 100 grams from this document. Return as a JSON array of objects with 'name' and 'carbsPer100g' properties." }
          ]
        }
      ],
      generationConfig: {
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

    const text = result.response.text();
    if (!text) return [];
    return JSON.parse(text.trim()) as FoodItemExtracted[];
  } catch (error) {
    console.error("PDF Analysis Error:", error);
    return [];
  }
}

/**
 * Translates an array of food names to a target language.
 */
export async function translateFoodNames(names: string[], targetLang: string): Promise<string[]> {
  try {
    const ai = getGenAI();
    const model = ai.getGenerativeModel({ model: "gemini-1.5-flash" });

    const result = await model.generateContent({
      contents: [{ role: "user", parts: [{ text: `Translate the following food names to ${targetLang}: ${names.join(", ")}. Return as a JSON array of strings.` }] }],
      generationConfig: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.ARRAY,
          items: { type: Type.STRING }
        }
      }
    });

    const text = result.response.text();
    if (!text) return names;
    return JSON.parse(text.trim()) as string[];
  } catch (error) {
    console.error("Translation Error:", error);
    return names;
  }
}

/**
 * Combines Google Search results with Gemini's knowledge for highly accurate carb estimation.
 */
export async function estimateCarbsWithSearch(query: string, searchResults: any[], targetLang: string): Promise<CarbEstimation | null> {
  try {
    const ai = getGenAI();
    const model = ai.getGenerativeModel({ model: "gemini-1.5-flash" });
    const searchContext = searchResults.map(r => `Title: ${r.title}\nSnippet: ${r.snippet}`).join("\n\n");
    
    const result = await model.generateContent({
      contents: [{ 
        role: "user", 
        parts: [{ 
          text: `Based on the following search results, estimate the carbohydrate content for: "${query}". 
          Provide the answer in ${targetLang}.
          Return the result in JSON format.
          
          Search Results:
          ${searchContext}` 
        }] 
      }],
      generationConfig: {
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

    const text = result.response.text();
    if (!text) return null;
    return JSON.parse(text.trim()) as CarbEstimation;
  } catch (error) {
    console.error("Search Carb Estimate Error:", error);
    return null;
  }
}

/**
 * Serper Search Client
 * Searches the web for nutritional information.
 * Uses VITE_SERPER_API_KEY from environment.
 */
export async function searchFood(query: string) {
  try {
    const apiKey = (import.meta as any).env.VITE_SERPER_API_KEY;
    if (!apiKey) {
      console.warn("VITE_SERPER_API_KEY is missing. Search functionality might be limited.");
      return [];
    }

    const response = await fetch("https://google.serper.dev/search", {
      method: "POST",
      headers: {
        "X-API-KEY": apiKey,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({ q: query })
    });
    const data = await response.json();
    return data.organic || [];
  } catch (error) {
    console.error("Serper Search Error:", error);
    return [];
  }
}
