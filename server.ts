import express from "express";
import cors from "cors";
import path from "path";
import fs from "fs";
import helmet from "helmet";
import compression from "compression";
import rateLimit from "express-rate-limit";
import morgan from "morgan";
import { GoogleGenAI, Type } from "@google/genai";
import { createServer as createViteServer } from "vite";
import { encryptPayload, decryptPayload } from "./src/lib/secureCrypto";

const REMOTE_GLUCOSE_DB_PATH = path.join(process.cwd(), ".remote_glucose_db.json");

async function loadRemoteGlucoseDb(): Promise<Record<string, any[]>> {
  try {
    if (fs.existsSync(REMOTE_GLUCOSE_DB_PATH)) {
      const raw = await fs.promises.readFile(REMOTE_GLUCOSE_DB_PATH, "utf-8");
      try {
        return JSON.parse(raw);
      } catch (parseError) {
        console.error("Malformed remote glucose database JSON:", parseError);
        return {};
      }
    }
  } catch (e) {
    console.warn("Failed to read remote glucose database file:", e);
  }
  return {};
}

async function saveRemoteGlucoseDb(db: Record<string, any[]>) {
  try {
    await fs.promises.writeFile(REMOTE_GLUCOSE_DB_PATH, JSON.stringify(db, null, 2), "utf-8");
  } catch (e) {
    console.warn("Failed to write remote glucose database file:", e);
  }
}

function getApiKey(): string {
  return process.env.GEMINI_API_KEY || "";
}

function getGenAIClient(): GoogleGenAI | null {
  const apiKey = getApiKey();
  if (!apiKey) return null;
  return new GoogleGenAI({ apiKey });
}

function sanitizeString(str: any, maxLength = 1000): string {
  if (typeof str !== "string") return "";
  return str.trim().slice(0, maxLength);
}

function safeJsonParse<T = any>(str: string, fallback: T): T {
  try {
    return JSON.parse(str) as T;
  } catch {
    return fallback;
  }
}

const app = express();
const PORT = process.env.PORT ? parseInt(process.env.PORT, 10) : 3000;

// Hide x-powered-by header for security
app.disable("x-powered-by");

// Configure Express to trust the upstream proxy (Cloud Run load balancer)
app.set("trust proxy", 1);

// Security Middlewares & Headers
app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'", "https:", "data:", "blob:"],
      scriptSrc: ["'self'", "'unsafe-inline'", "'unsafe-eval'", "https:"],
      styleSrc: ["'self'", "'unsafe-inline'", "https:"],
      imgSrc: ["'self'", "https:", "data:", "blob:"],
      connectSrc: ["'self'", "https:", "wss:", "data:"],
      fontSrc: ["'self'", "https:", "data:"],
      objectSrc: ["'none'"],
      frameAncestors: ["'self'", "https://*.google.com", "https://*.run.app"],
      upgradeInsecureRequests: [],
    },
  },
  crossOriginEmbedderPolicy: false,
  frameguard: false, // Don't send X-Frame-Options SAMEORIGIN which breaks iframe embedding in AI Studio
  referrerPolicy: { policy: "strict-origin-when-cross-origin" },
  hsts: { maxAge: 31536000, includeSubDomains: true, preload: true }
}));

// Additional Security Headers & Hardening
app.use((req, res, next) => {
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("X-XSS-Protection", "1; mode=block");
  res.setHeader("Cross-Origin-Opener-Policy", "same-origin-allow-popups");
  res.setHeader("Permissions-Policy", "camera=(self), microphone=(self), geolocation=(self)");
  next();
});

app.use(compression());
app.use(morgan("combined"));

const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100, // limit each IP to 100 requests per windowMs
  standardHeaders: true,
  legacyHeaders: false,
  // Express trust proxy (1 hop) correctly populates req.ip; express-rate-limit natively handles IPv4 & IPv6 subnets safely
});
app.use("/api/", limiter);

app.use(cors());
app.use(express.json({ limit: "20mb" }));

// Health Checks
app.get("/api/health", (req, res) => {
  res.json({ status: "ok", geminiKeyConfigured: Boolean(getApiKey()) });
});

app.get("/ping", (req, res) => {
  res.send("pong");
});

// --- SECURE ENCRYPTED GATEWAY TUNNEL ---
// All requests are packed into an AES-GCM encrypted payload before transmission.
// DevTools inspectors will only see POST /api/v1/secure-gateway with encrypted ciphertext.
app.post("/api/v1/secure-gateway", async (req, res, next) => {
  try {
    const pkg = req.body;
    if (!pkg || !pkg.iv || !pkg.payload || typeof pkg.iv !== "string" || typeof pkg.payload !== "string") {
      return res.status(400).json({ error: "Invalid encrypted package structure" });
    }

    const envelope = await decryptPayload<{ action: string; data: any; ts: number }>(pkg);
    const { action, data } = envelope || {};

    if (!action || typeof action !== "string") {
      return res.status(400).json({ error: "Missing action in decrypted envelope" });
    }

    let responseData: any = null;
    let success = true;
    let errorMessage = "";

    const normalizedAction = (action || "").trim();

    switch (normalizedAction) {
      case "HEALTH":
      case "/api/health":
      case "/health":
      case "health": {
        responseData = { status: "ok", geminiKeyConfigured: Boolean(getApiKey()) };
        break;
      }

      case "GEMINI_SEMANTIC": {
        const query = sanitizeString(data?.query, 500);
        const lang = sanitizeString(data?.lang || "ar", 10);
        const offlineDbStr = typeof data?.offlineDbStr === "string" ? data.offlineDbStr.slice(0, 500000) : "[]";

        if (!query) {
          success = false;
          errorMessage = "Search query is required.";
          break;
        }

        const ai = getGenAIClient();
        if (!ai) {
          success = false;
          errorMessage = "Gemini API Key is not configured on server.";
        } else {
          const systemInstruction = `You are a semantic search engine for a local food database.
You must find the closest matching food items from the provided JSON database based on the user's query.
1. The user query is: "${query}" (Language preference: ${lang})
2. Match the query against both English and Arabic names, and consider semantic meaning, spelling variations, synonyms, typos, and related food terms.
3. Response Format: You MUST always respond in a strict JSON format matching the schema.
4. Output RAW JSON only.

Database to search against:
${offlineDbStr}`;

          try {
            const result = await ai.models.generateContent({
              model: "gemini-3.8-flash",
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
            responseData = safeJsonParse(result.text || "{}", { success: false, query, lang, message: "No match", results: [] });
          } catch (geminiErr: any) {
            console.warn("Gemini API call failed during GEMINI_SEMANTIC:", geminiErr?.message || geminiErr);
            success = false;
            errorMessage = geminiErr?.message || "Gemini API service temporarily unavailable";
          }
        }
        break;
      }

      case "GEMINI_ESTIMATE": {
        const query = sanitizeString(data?.query, 500);
        if (!query) {
          success = false;
          errorMessage = "Food query is required.";
          break;
        }

        const ai = getGenAIClient();
        if (!ai) {
          success = false;
          errorMessage = "Gemini API Key is not configured on server.";
        } else {
          try {
            const result = await ai.models.generateContent({
              model: "gemini-3.8-flash",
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
            responseData = safeJsonParse(result.text || "{}", null);
            if (!responseData) {
              success = false;
              errorMessage = "Failed to parse carb estimation.";
            }
          } catch (geminiErr: any) {
            console.warn("Gemini API call failed during GEMINI_ESTIMATE:", geminiErr?.message || geminiErr);
            success = false;
            errorMessage = geminiErr?.message || "Gemini API service temporarily unavailable";
          }
        }
        break;
      }

      case "GEMINI_PDF": {
        const base64Data = typeof data?.base64Data === "string" ? data.base64Data : "";
        if (!base64Data || base64Data.length > 20000000) {
          success = false;
          errorMessage = "Valid PDF base64 data required (max 20MB).";
          break;
        }

        const ai = getGenAIClient();
        if (!ai) {
          success = false;
          errorMessage = "Gemini API Key is not configured on server.";
        } else {
          try {
            const result = await ai.models.generateContent({
              model: "gemini-3.8-flash",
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
            responseData = safeJsonParse(result.text || "[]", []);
          } catch (geminiErr: any) {
            console.warn("Gemini API call failed during GEMINI_PDF:", geminiErr?.message || geminiErr);
            success = false;
            errorMessage = geminiErr?.message || "Gemini API service temporarily unavailable";
          }
        }
        break;
      }

      case "GEMINI_TRANSLATE": {
        const names = Array.isArray(data?.names) ? data.names.map((n: any) => sanitizeString(n, 200)).filter(Boolean) : [];
        const targetLang = sanitizeString(data?.targetLang || "ar", 10);

        if (names.length === 0) {
          responseData = [];
          break;
        }

        const ai = getGenAIClient();
        if (!ai) {
          success = false;
          errorMessage = "Gemini API Key is not configured on server.";
        } else {
          try {
            const result = await ai.models.generateContent({
              model: "gemini-3.8-flash",
              contents: `Translate the following food names to ${targetLang}: ${names.join(", ")}. Return as a JSON array of strings.`,
              config: {
                responseMimeType: "application/json",
                responseSchema: {
                  type: Type.ARRAY,
                  items: { type: Type.STRING }
                }
              }
            });
            responseData = safeJsonParse(result.text || "[]", names);
          } catch (geminiErr: any) {
            console.warn("Gemini API call failed during GEMINI_TRANSLATE:", geminiErr?.message || geminiErr);
            success = false;
            errorMessage = geminiErr?.message || "Gemini API service temporarily unavailable";
          }
        }
        break;
      }

      case "GEMINI_VOICE_MEAL": {
        const spokenText = sanitizeString(data?.spokenText, 1000);
        const mealType = sanitizeString(data?.mealType || "breakfast", 50);
        const icRatio = typeof data?.icRatio === "number" && data.icRatio > 0 ? data.icRatio : 15;
        const lang = sanitizeString(data?.lang || "en", 10);

        if (!spokenText) {
          success = false;
          errorMessage = "Spoken text is required.";
          break;
        }

        const ai = getGenAIClient();
        if (!ai) {
          success = false;
          errorMessage = "Gemini API Key is not configured on server.";
        } else {
          const prompt = `You are an expert clinical diabetes nutritionist AI.
The user described a meal in natural language: "${spokenText}".
Target meal type context: ${mealType}.
Current Insulin-to-Carb (I:C) Ratio for this meal: 1 unit per ${icRatio} grams of carbs.
Language preference: ${lang}.
Current reference timestamp: ${new Date().toISOString()}.

Tasks:
1. Parse all mentioned food items from natural language.
2. Estimate the realistic total weight in grams for each item based on counts, servings, or explicit weights.
3. Provide carbs per 100g (carbsPer100g) and calculate total carbs for each item = (weightGrams * carbsPer100g / 100).
4. Compute total carbs (sum of all item carbs).
5. Compute insulin dose = (totalCarbs / ${icRatio}) rounded to 1 decimal place.
6. Parse any meal time or timestamp explicitly mentioned or implied in the user's speech.
7. Generate a helpful, concise spoken summary in ${lang} language stating the total carbs, insulin units, and captured time.

Return RAW JSON matching the schema.`;

          try {
            const result = await ai.models.generateContent({
              model: "gemini-3.8-flash",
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
                    spokenSummary: { type: Type.STRING },
                    capturedTimestamp: { type: Type.STRING },
                    timeDisplayString: { type: Type.STRING }
                  },
                  required: ["transcript", "items", "totalCarbs", "icRatioUsed", "insulinDose", "spokenSummary"]
                }
              }
            });
            responseData = safeJsonParse(result.text || "{}", null);
            if (!responseData) {
              success = false;
              errorMessage = "Failed to parse voice meal analysis.";
            }
          } catch (geminiErr: any) {
            console.warn("Gemini API call failed during GEMINI_VOICE_MEAL:", geminiErr?.message || geminiErr);
            success = false;
            errorMessage = geminiErr?.message || "Gemini API service temporarily unavailable";
          }
        }
        break;
      }

      case "PY_FOOD_SEARCH": {
        const query = sanitizeString(data?.query, 300);
        const rawPyUrl = process.env.PY_API_URL;
        const apiKey = process.env.PY_API_KEY;

        if (!rawPyUrl) {
          success = false;
          errorMessage = "External Python food API URL is not configured on server.";
          break;
        }

        const pyUrl = rawPyUrl.startsWith("http") ? rawPyUrl : `https://${rawPyUrl}`;

        const pyRes = await fetch(`${pyUrl}/api/foods/search?q=${encodeURIComponent(query || "")}`, {
          headers: {
            "Accept": "application/json",
            ...(apiKey ? { "X-API-KEY": apiKey } : {}),
            "ngrok-skip-browser-warning": "true"
          }
        }).catch(() => null);

        if (pyRes && pyRes.ok) {
          responseData = await pyRes.json().catch(() => null);
        } else {
          success = false;
          errorMessage = "External Python food API unavailable";
        }
        break;
      }

      case "PY_FOODS_LIST": {
        const rawPyUrl = process.env.PY_API_URL;
        const apiKey = process.env.PY_API_KEY;

        if (!rawPyUrl) {
          success = false;
          errorMessage = "External Python foods API URL is not configured on server.";
          break;
        }

        const pyUrl = rawPyUrl.startsWith("http") ? rawPyUrl : `https://${rawPyUrl}`;

        const pyRes = await fetch(`${pyUrl}/api/foods`, {
          headers: {
            "Accept": "application/json",
            ...(apiKey ? { "X-API-KEY": apiKey } : {}),
            "ngrok-skip-browser-warning": "true"
          }
        }).catch(() => null);

        if (pyRes && pyRes.ok) {
          responseData = await pyRes.json().catch(() => null);
        } else {
          success = false;
          errorMessage = "External Python foods list unavailable";
        }
        break;
      }

      case "GEO_IP": {
        const geoRes = await fetch("https://get.geojs.io/v1/ip/geo.json").catch(() => null);
        if (geoRes && geoRes.ok) {
          responseData = await geoRes.json().catch(() => null);
        } else {
          success = false;
          errorMessage = "Geo IP lookup failed";
        }
        break;
      }

      case "SYNC_GLUCOSE_READINGS": {
        const heroId = sanitizeString(data?.heroId || "default_hero", 100);
        const incomingReadings = Array.isArray(data?.readings) ? data.readings : [];
        const clientTimestamp = typeof data?.clientTimestamp === "number" ? data.clientTimestamp : Date.now();

        const db = await loadRemoteGlucoseDb();
        const existing = db[heroId] || [];

        // Merge strategy: keyed by date or id, updating fields and preserving notes/readings
        const mergedMap = new Map<string, any>();
        existing.forEach((r: any) => {
          if (r && (r.date || r.id)) {
            mergedMap.set(r.date || r.id, r);
          }
        });

        incomingReadings.forEach((r: any) => {
          if (r && (r.date || r.id)) {
            const key = r.date || r.id;
            const prev = mergedMap.get(key);
            if (prev) {
              mergedMap.set(key, { ...prev, ...r, lastSyncedAt: Date.now() });
            } else {
              mergedMap.set(key, { ...r, lastSyncedAt: Date.now() });
            }
          }
        });

        const mergedList = Array.from(mergedMap.values());
        db[heroId] = mergedList;
        await saveRemoteGlucoseDb(db);

        responseData = {
          status: "success",
          syncedCount: incomingReadings.length,
          totalStored: mergedList.length,
          serverTimestamp: Date.now(),
          clientTimestamp,
          message: `Synchronized ${incomingReadings.length} glucose records with remote database`
        };
        break;
      }

      case "FETCH_REMOTE_GLUCOSE_READINGS": {
        const heroId = sanitizeString(data?.heroId || "default_hero", 100);
        const db = await loadRemoteGlucoseDb();
        const records = db[heroId] || [];
        responseData = {
          status: "success",
          readings: records,
          serverTimestamp: Date.now()
        };
        break;
      }

      default: {
        success = false;
        errorMessage = `Unknown action: ${action}`;
        break;
      }
    }

    const encryptedResponse = await encryptPayload({
      success,
      data: responseData,
      error: errorMessage
    });

    return res.json(encryptedResponse);
  } catch (err: any) {
    next(err);
  }
});

// Global Error Handler
app.use((err: any, req: express.Request, res: express.Response, next: express.NextFunction) => {
  console.error("Internal Server Error:", err);
  
  const status = err.status || 500;
  const message = err.message || "Internal server error";
  
  // Return encrypted error if it came from the gateway
  if (req.path === "/api/v1/secure-gateway") {
    encryptPayload({
      success: false,
      data: null,
      error: message
    }).then(encrypted => {
      res.status(status).json(encrypted);
    }).catch(() => {
      res.status(status).json({ error: "Fatal tunnel error" });
    });
    return;
  }
  
  res.status(status).json({ error: message });
});

async function start() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*all", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server listening on http://0.0.0.0:${PORT}`);
  });
}

start();
