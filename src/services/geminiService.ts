import { GoogleGenAI, Type } from "@google/genai";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY || "" });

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

export async function estimateCarbs(query: string): Promise<CarbEstimation | null> {
  try {
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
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

    const text = response.text;
    if (!text) return null;
    return JSON.parse(text.trim()) as CarbEstimation;
  } catch (error) {
    console.error("Gemini Error:", error);
    return null;
  }
}

export async function analyzeFoodPdf(base64Data: string): Promise<FoodItemExtracted[]> {
  try {
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: [
        {
          inlineData: {
            mimeType: "application/pdf",
            data: base64Data
          }
        },
        {
          text: "Extract a list of food items and their estimated carbohydrates per 100 grams from this document. Return as a JSON array of objects with 'name' and 'carbsPer100g' properties."
        }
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

    const text = response.text;
    if (!text) return [];
    return JSON.parse(text.trim()) as FoodItemExtracted[];
  } catch (error) {
    console.error("Gemini PDF Error:", error);
    return [];
  }
}

export async function translateFoodNames(names: string[], targetLang: string): Promise<string[]> {
  try {
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: `Translate the following food names to ${targetLang}: ${names.join(", ")}. Return as a JSON array of strings.`,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.ARRAY,
          items: { type: Type.STRING }
        }
      }
    });

    const text = response.text;
    if (!text) return names;
    return JSON.parse(text.trim()) as string[];
  } catch (error) {
    console.error("Gemini Translation Error:", error);
    return names;
  }
}
