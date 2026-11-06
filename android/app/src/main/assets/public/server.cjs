var __create = Object.create;
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __getProtoOf = Object.getPrototypeOf;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toESM = (mod, isNodeMode, target) => (target = mod != null ? __create(__getProtoOf(mod)) : {}, __copyProps(
  // If the importer is in node compatibility mode or this is not an ESM
  // file that has been converted to a CommonJS file using a Babel-
  // compatible transform (i.e. "__esModule" has not been set), then set
  // "default" to the CommonJS "module.exports" for node compatibility.
  isNodeMode || !mod || !mod.__esModule ? __defProp(target, "default", { value: mod, enumerable: true }) : target,
  mod
));

// server.ts
var import_express = __toESM(require("express"), 1);
var import_cors = __toESM(require("cors"), 1);
var import_path = __toESM(require("path"), 1);
var import_fs = __toESM(require("fs"), 1);
var import_helmet = __toESM(require("helmet"), 1);
var import_compression = __toESM(require("compression"), 1);
var import_express_rate_limit = __toESM(require("express-rate-limit"), 1);
var import_morgan = __toESM(require("morgan"), 1);
var import_genai = require("@google/genai");
var import_vite = require("vite");

// src/lib/secureCrypto.ts
var TUNNEL_SECRET = "HERO_TUNNEL_SECURE_KEY_2026_9876543210_DIABETES_APP";
async function getDerivedKey(secretStr) {
  const enc = new TextEncoder();
  const keyMaterial = await crypto.subtle.importKey(
    "raw",
    enc.encode(secretStr),
    { name: "PBKDF2" },
    false,
    ["deriveKey"]
  );
  return crypto.subtle.deriveKey(
    {
      name: "PBKDF2",
      salt: enc.encode("HERO_STATIC_SALT_2026"),
      iterations: 1e3,
      hash: "SHA-256"
    },
    keyMaterial,
    { name: "AES-GCM", length: 256 },
    false,
    ["encrypt", "decrypt"]
  );
}
function bufferToHex(buf) {
  return Array.from(new Uint8Array(buf)).map((b) => b.toString(16).padStart(2, "0")).join("");
}
function hexToBuffer(hexStr) {
  const bytes = new Uint8Array(hexStr.length / 2);
  for (let i = 0; i < hexStr.length; i += 2) {
    bytes[i / 2] = parseInt(hexStr.substring(i, i + 2), 16);
  }
  return bytes;
}
async function encryptPayload(data) {
  try {
    const key = await getDerivedKey(TUNNEL_SECRET);
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const enc = new TextEncoder();
    const encodedData = enc.encode(JSON.stringify(data));
    const encryptedBuffer = await crypto.subtle.encrypt(
      { name: "AES-GCM", iv },
      key,
      encodedData
    );
    return {
      iv: bufferToHex(iv.buffer),
      payload: bufferToHex(encryptedBuffer)
    };
  } catch (err) {
    console.error("Encryption error:", err);
    throw new Error("Failed to encrypt API package");
  }
}
async function decryptPayload(pkg) {
  try {
    const key = await getDerivedKey(TUNNEL_SECRET);
    const iv = hexToBuffer(pkg.iv);
    const encryptedBytes = hexToBuffer(pkg.payload);
    const decryptedBuffer = await crypto.subtle.decrypt(
      { name: "AES-GCM", iv },
      key,
      encryptedBytes
    );
    const dec = new TextDecoder();
    const decodedStr = dec.decode(decryptedBuffer);
    return JSON.parse(decodedStr);
  } catch (err) {
    console.error("Decryption error:", err);
    throw new Error("Failed to decrypt API response");
  }
}

// server.ts
var REMOTE_GLUCOSE_DB_PATH = import_path.default.join(process.cwd(), ".remote_glucose_db.json");
async function loadRemoteGlucoseDb() {
  try {
    if (import_fs.default.existsSync(REMOTE_GLUCOSE_DB_PATH)) {
      const raw = await import_fs.default.promises.readFile(REMOTE_GLUCOSE_DB_PATH, "utf-8");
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
async function saveRemoteGlucoseDb(db) {
  try {
    await import_fs.default.promises.writeFile(REMOTE_GLUCOSE_DB_PATH, JSON.stringify(db, null, 2), "utf-8");
  } catch (e) {
    console.warn("Failed to write remote glucose database file:", e);
  }
}
function getApiKey() {
  return process.env.GEMINI_API_KEY || "";
}
function getGenAIClient() {
  const apiKey = getApiKey();
  if (!apiKey) return null;
  return new import_genai.GoogleGenAI({ apiKey });
}
function sanitizeString(str, maxLength = 1e3) {
  if (typeof str !== "string") return "";
  return str.trim().slice(0, maxLength);
}
function safeJsonParse(str, fallback) {
  try {
    return JSON.parse(str);
  } catch {
    return fallback;
  }
}
var app = (0, import_express.default)();
var PORT = 3e3;
app.set("trust proxy", 1);
app.use((0, import_helmet.default)({
  contentSecurityPolicy: false
  // Vite needs inline scripts in dev
}));
app.use((0, import_compression.default)());
app.use((0, import_morgan.default)("combined"));
var limiter = (0, import_express_rate_limit.default)({
  windowMs: 15 * 60 * 1e3,
  // 15 minutes
  max: 100,
  // limit each IP to 100 requests per windowMs
  standardHeaders: true,
  legacyHeaders: false,
  // Ensure the rate limiter uses the trusted proxy IP
  keyGenerator: (req) => req.ip || req.headers["x-forwarded-for"]?.toString() || "unknown"
});
app.use("/api/", limiter);
app.use((0, import_cors.default)());
app.use(import_express.default.json({ limit: "20mb" }));
app.get("/api/health", (req, res) => {
  res.json({ status: "ok", geminiKeyConfigured: Boolean(getApiKey()) });
});
app.get("/ping", (req, res) => {
  res.send("pong");
});
app.post("/api/v1/secure-gateway", async (req, res, next) => {
  try {
    const pkg = req.body;
    if (!pkg || !pkg.iv || !pkg.payload || typeof pkg.iv !== "string" || typeof pkg.payload !== "string") {
      return res.status(400).json({ error: "Invalid encrypted package structure" });
    }
    const envelope = await decryptPayload(pkg);
    const { action, data } = envelope || {};
    if (!action || typeof action !== "string") {
      return res.status(400).json({ error: "Missing action in decrypted envelope" });
    }
    let responseData = null;
    let success = true;
    let errorMessage = "";
    switch (action) {
      case "HEALTH": {
        responseData = { status: "ok", geminiKeyConfigured: Boolean(getApiKey()) };
        break;
      }
      case "GEMINI_SEMANTIC": {
        const query = sanitizeString(data?.query, 500);
        const lang = sanitizeString(data?.lang || "ar", 10);
        const offlineDbStr = typeof data?.offlineDbStr === "string" ? data.offlineDbStr.slice(0, 5e5) : "[]";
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
          const result = await ai.models.generateContent({
            model: "gemini-3.6-flash",
            contents: `Search query: "${query}"`,
            config: {
              systemInstruction,
              responseMimeType: "application/json",
              responseSchema: {
                type: import_genai.Type.OBJECT,
                properties: {
                  success: { type: import_genai.Type.BOOLEAN },
                  query: { type: import_genai.Type.STRING },
                  lang: { type: import_genai.Type.STRING },
                  message: { type: import_genai.Type.STRING },
                  results: {
                    type: import_genai.Type.ARRAY,
                    items: {
                      type: import_genai.Type.OBJECT,
                      properties: {
                        food_id: { type: import_genai.Type.STRING },
                        name_en: { type: import_genai.Type.STRING },
                        name_ar: { type: import_genai.Type.STRING },
                        carbs: { type: import_genai.Type.NUMBER },
                        category_en: { type: import_genai.Type.STRING },
                        category_ar: { type: import_genai.Type.STRING },
                        serving_description: { type: import_genai.Type.STRING }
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
          const result = await ai.models.generateContent({
            model: "gemini-3.6-flash",
            contents: `Estimate the carbohydrate content for: "${query}". Provide the answer in JSON format.`,
            config: {
              responseMimeType: "application/json",
              responseSchema: {
                type: import_genai.Type.OBJECT,
                properties: {
                  foodName: { type: import_genai.Type.STRING },
                  carbs: { type: import_genai.Type.NUMBER, description: "Grams of carbohydrates" },
                  unit: { type: import_genai.Type.STRING, description: "The portion size (e.g., 100g, 1 medium piece)" },
                  confidence: { type: import_genai.Type.STRING, enum: ["high", "medium", "low"] },
                  explanation: { type: import_genai.Type.STRING, description: "Brief explanation of the estimate" }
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
        }
        break;
      }
      case "GEMINI_PDF": {
        const base64Data = typeof data?.base64Data === "string" ? data.base64Data : "";
        if (!base64Data || base64Data.length > 2e7) {
          success = false;
          errorMessage = "Valid PDF base64 data required (max 20MB).";
          break;
        }
        const ai = getGenAIClient();
        if (!ai) {
          success = false;
          errorMessage = "Gemini API Key is not configured on server.";
        } else {
          const result = await ai.models.generateContent({
            model: "gemini-3.6-flash",
            contents: [
              { inlineData: { mimeType: "application/pdf", data: base64Data } },
              { text: "Extract a list of food items and their estimated carbohydrates per 100 grams from this document. Return as a JSON array of objects with 'name' and 'carbsPer100g' properties." }
            ],
            config: {
              responseMimeType: "application/json",
              responseSchema: {
                type: import_genai.Type.ARRAY,
                items: {
                  type: import_genai.Type.OBJECT,
                  properties: {
                    name: { type: import_genai.Type.STRING },
                    carbsPer100g: { type: import_genai.Type.NUMBER }
                  },
                  required: ["name", "carbsPer100g"]
                }
              }
            }
          });
          responseData = safeJsonParse(result.text || "[]", []);
        }
        break;
      }
      case "GEMINI_TRANSLATE": {
        const names = Array.isArray(data?.names) ? data.names.map((n) => sanitizeString(n, 200)).filter(Boolean) : [];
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
          const result = await ai.models.generateContent({
            model: "gemini-3.6-flash",
            contents: `Translate the following food names to ${targetLang}: ${names.join(", ")}. Return as a JSON array of strings.`,
            config: {
              responseMimeType: "application/json",
              responseSchema: {
                type: import_genai.Type.ARRAY,
                items: { type: import_genai.Type.STRING }
              }
            }
          });
          responseData = safeJsonParse(result.text || "[]", names);
        }
        break;
      }
      case "GEMINI_VOICE_MEAL": {
        const spokenText = sanitizeString(data?.spokenText, 1e3);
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
Current reference timestamp: ${(/* @__PURE__ */ new Date()).toISOString()}.

Tasks:
1. Parse all mentioned food items from natural language.
2. Estimate the realistic total weight in grams for each item based on counts, servings, or explicit weights.
3. Provide carbs per 100g (carbsPer100g) and calculate total carbs for each item = (weightGrams * carbsPer100g / 100).
4. Compute total carbs (sum of all item carbs).
5. Compute insulin dose = (totalCarbs / ${icRatio}) rounded to 1 decimal place.
6. Parse any meal time or timestamp explicitly mentioned or implied in the user's speech.
7. Generate a helpful, concise spoken summary in ${lang} language stating the total carbs, insulin units, and captured time.

Return RAW JSON matching the schema.`;
          const result = await ai.models.generateContent({
            model: "gemini-3.6-flash",
            contents: prompt,
            config: {
              responseMimeType: "application/json",
              responseSchema: {
                type: import_genai.Type.OBJECT,
                properties: {
                  transcript: { type: import_genai.Type.STRING },
                  items: {
                    type: import_genai.Type.ARRAY,
                    items: {
                      type: import_genai.Type.OBJECT,
                      properties: {
                        name: { type: import_genai.Type.STRING },
                        weightGrams: { type: import_genai.Type.NUMBER },
                        carbsPer100g: { type: import_genai.Type.NUMBER },
                        itemCarbs: { type: import_genai.Type.NUMBER }
                      },
                      required: ["name", "weightGrams", "carbsPer100g", "itemCarbs"]
                    }
                  },
                  totalCarbs: { type: import_genai.Type.NUMBER },
                  icRatioUsed: { type: import_genai.Type.NUMBER },
                  insulinDose: { type: import_genai.Type.NUMBER },
                  spokenSummary: { type: import_genai.Type.STRING },
                  capturedTimestamp: { type: import_genai.Type.STRING },
                  timeDisplayString: { type: import_genai.Type.STRING }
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
            ...apiKey ? { "X-API-KEY": apiKey } : {},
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
            ...apiKey ? { "X-API-KEY": apiKey } : {},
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
        const mergedMap = /* @__PURE__ */ new Map();
        existing.forEach((r) => {
          if (r && (r.date || r.id)) {
            mergedMap.set(r.date || r.id, r);
          }
        });
        incomingReadings.forEach((r) => {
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
  } catch (err) {
    next(err);
  }
});
app.use((err, req, res, next) => {
  console.error("Internal Server Error:", err);
  const status = err.status || 500;
  const message = err.message || "Internal server error";
  if (req.path === "/api/v1/secure-gateway") {
    encryptPayload({
      success: false,
      data: null,
      error: message
    }).then((encrypted) => {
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
    const vite = await (0, import_vite.createServer)({
      server: { middlewareMode: true },
      appType: "spa"
    });
    app.use(vite.middlewares);
  } else {
    const distPath = import_path.default.join(process.cwd(), "dist");
    app.use(import_express.default.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(import_path.default.join(distPath, "index.html"));
    });
  }
  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server listening on http://0.0.0.0:${PORT}`);
  });
}
start();
//# sourceMappingURL=server.cjs.map
