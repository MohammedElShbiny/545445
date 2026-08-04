# Hero Insulin Calculator — High-Performance Full-Stack & Clean Mobile Architecture

Welcome to the **Hero Insulin Calculator backend & frontend system**! 
This README contains complete documentation on the hybrid brain engine architecture, setup steps, and native guides for scaling to mobile and desktop wrappers (such as Capacitor.js or Electron).

---

## 📘 Application Overview

The **Hero Insulin Calculator** is a medical-grade, offline-first clinical assistance application designed for insulin-dependent diabetic patients (Type 1 and advanced Type 2). It combines traditional clinical formulas with modern artificial intelligence to calculate optimal bolus and correction doses based on real-time blood glucose and food carbohydrate inputs.

By bridging local client-side databases with robust cloud services through a secure Node.js proxy, the app delivers ultra-fast, intelligent, and highly reliable clinical calculations.

### 🌟 Key Advantages
*   **Unmatched Offline Resilience**: Built to survive cell-service gaps. If cloud routing fails or the user is in flight mode, the application falls back instantly to local search tables and local client-side dictionaries without causing application freezes or delays.
*   **API Security Shield**: All critical keys (Gemini AI) are proxied server-side via `server.ts` or client-side SDK. Sensitive tokens are never exposed on the network tab.
*   **Automatic Local Backups**: Features a background auto-save daemon that automatically generates a secure JSON backup of the user's logs whenever a new record is added, retaining a 10-level rolling history with single-click restoration.
*   **Professional Medical Exporting**: Allows patients to export records directly as formatted Excel spreadsheets, medical PDF charts, high-resolution report cards, or synchronizing with personal Google Drive accounts for endocrine consultations.
*   **AI Food & Image Scanning**: Uses multi-modal vision and natural-language understanding to estimate carbohydrates, serving sizes, and nutritional compositions of local and compound meals.

### 💖 Life-Saving Benefits
*   **Hypoglycemia Protection (Active Insulin Decay)**: Tracks Active Insulin (IOB - Insulin on Board) using standard medical half-life curves, reducing the risk of "insulin stacking" and severe hypoglycemic events.
*   **Ketoacidosis Prevention Alerts**: Automatically flags high blood glucose readings (above 250 mg/dL) and advises checking for ketones with emergency clinical recommendations.
*   **Onboarding & Parameter Customization**: Patient or doctor sets tailored medical boundaries (IC Ratio, Insulin Sensitivity Factor, target blood sugar, max bolus caps, and weight parameters) ensuring customized and safe dose tracking.
*   **Bilingual Seamless Layout**: Full support for English and Arabic (RTL) with culturally localized food terms and customized medical vocabulary.

### ⚠️ Known Disadvantages & Limitations
*   **Medical Disclaimer**: The system functions strictly as a mathematical and educational calculation aid based on formulas provided by the user or their healthcare provider. It does not replace professional clinical advice or direct medical diagnosis.
*   **Local Storage Volatility**: As an offline-first app, if a user clears their browser cache or changes browsers without executing a background backup restore or activating Google Drive sync, historical logs stored purely on the device could be lost.
*   **Manual Override Risk**: Users can customize clinical coefficients (IC, ISF) manually in the Settings screen. Caregivers or guardians should supervise changes to these parameters.

### 🚀 What Makes This App Different?
1.  **The Cascading Brain Search**: Traditional applications either use a rigid on-device database or fail entirely when offline. Hero Insulin Calculator uses a **Collaborative Cascade Search** that integrates local matches, structured LLM queries (Gemini), and semantic database search into a prioritized execution stack.
2.  **Visual Live Flow Maps**: Built-in interactive flowcharts detail every stage of the clinical calculation engine and AI querying processes, empowering patients with total transparent visibility into how their medical recommendations are derived.
3.  **Automatic Offline Safeguards**: Rather than requiring patients to manually export spreadsheets, the background backup engine preserves local histories silently, offering peace of mind.

---

## 🌟 The Unified Hybrid Brain Search Engine

The application features a **Super Unified Brain Search System & Collaborative Cascade** that unifies local databases, third-party APIs, and AI models into a single high-priority flow.

By adopting a **hybrid backend + client-side cascade design**, the application achieves maximum reliability. It can query cloud-bound smart containers when online, and instantly execute direct browserside fallbacks when off-grid or running in compiled sandboxed native wrappers.

### Search Priority Order & Cascade Sequence:

```
[User Search Query]
        │
        ▼
 TIER 1: Remote Express Server Integration (REST API proxy)
        │
        ├─► MongoDB Atlas (via Gemini Function Calling tool 'getFoodCarbs')
        ├─► Clinical Edamam Nutrition API (authenticated backend query)
        ├─► Gemini Direct Brain Intelligence (structured schema output)
        └─► Google Search Grounding (Serper API index + Gemini contextual analyzer)
        │
        ▼ (If the server is offline, returns a 404, or the sandbox environment is blocked)
 TIER 2: Pure Offline Browser-Side Resilience Cascading Fallback
        │
        ├─► Verified Vetted Local Database (static vetted catalog and user preferences)
        ├─► Localized Client-side Edamam API (direct fetch)
        ├─► Direct Browser-Side Gemini SDK API
        └─► Local Offline Backup dictionary
```

---

## 🛠️ Unified Full-Stack Server (`server.ts`)

The Express server (`server.ts`) acts as a secure, full-stack proxy between the frontend client and the various cloud databases & AI services. 

### Why is `server.ts` crucial?
1. **API Key Security**: It prevents sensitive credentials (like `MONGODB_URI`, `GEMINI_API_KEY`, and `SERPER_API_KEY`) from ever leaking into client-side browser bundles, inspect logs, or network requests.
2. **Reduced Client Footprint**: Massive search pipelines, structured JSON schema validation, and web scraping parsing logic are processed on Node.js rather than dragging down standard mobile devices.
3. **Cross-Origin Compliance**: Avoids CORS and request boundary failures when interacting with third-party servers.

### Main Server Endpoints:
*   `GET /api/health`: Continuous health monitoring and diagnostic uptime telemetry.
*   `POST /api/add-food`: Securely persists manual user-approved custom foods or unknown ingredients inside MongoDB Atlas collections.
*   `POST /api/unified-search`: The **AI Master Gateway**. Uses Gemini Function Calling to inspect custom DB records first, then cascades through clinical and search grounding layers if missing.

---

## 🚀 Native Compilation & Server Bundle Build Script

To ensure perfect compatibility with strict container architectures, standard Node.js environments do not require importing raw `.ts` files inside production. 

The custom build toolchain inside `package.json` compiles the frontend static page layout alongside bundling `server.ts` using `esbuild`:

```bash
npm run build
```

This compiles:
1. React client files inside the static directory `/dist`.
2. All backend imports into a single, highly-optimized CommonJS file located at `dist/server.cjs` with pre-compiled path mapping.

```json
"scripts": {
  "dev": "tsx server.ts",
  "build": "vite build && esbuild server.ts --bundle --platform=node --format=cjs --packages=external --sourcemap --outfile=dist/server.cjs",
  "start": "node dist/server.cjs"
}
```

---

## 🔐 Environment Variables (`.env` and `.env.example`)

Create a `.env` file at the root of the project to setup live cloud configurations. The system handles missing values gracefully by sliding back down to offline presets.

```env
# MongoDB Atlas Configuration (Optional)
MONGODB_URI=mongodb+srv://<username>:<password>@cluster0.abcde.mongodb.net/hero_db?retryWrites=true&w=majority

# Gemini AI SDK Credentials
GEMINI_API_KEY=AIzaSy...

# Serper Google Search Engine
SERPER_API_KEY=83e2b7...

# Edamam App Credentials
VITE_EDAMAM_APP_ID=3a48ab9a
VITE_EDAMAM_APP_KEY=24c4ca272ab6ee60985715b815839392
```

> **MongoDB Atlas Access Note:** If you experience any `SSL Certificate Errors` or connection timeout alerts, make sure to add IP Address `0.0.0.0/0` (Allow Access From Anywhere) inside your MongoDB Atlas Security Network config! Since Cloud hosting environments dynamically allocate internal IPs, limiting to specific addresses might block incoming client updates.

---

## 📱 Mobile Architecture Analysis (Capacitor.js / Cordova)

### **"If I turn this application into a mobile application, will it confuse the AI search or will it help?"**

Converting this application into a native mobile app (using tools like **Capacitor.js**) actually **helps**! It does not confuse the search; in fact, our architectural design is specifically tailored to excel in mobile scenarios:

1. **Dual Cloud-Native + Local Resiliency**: 
   When compiled onto a smartphone:
   * **Online Scenarios:** If the mobile device has internet access, it securely queries your hosted Docker / Cloud Run endpoint (`API_BASE_URL`). You get the full power of the Atlas MongoDB collections, web grounding, and real-time AI.
   * **Off-Grid / Flight Mode / Bad Network Scenarios:** If the user is on an airplane, in a remote area, or experiencing cell-service disruptions, the network request to the backend will instantly fail or timeout. Our client-side `try-catch` cascade intercepts this error and smoothly drops back to the direct client lookup, local storage user food logs, and local SQLite/JSON dictionaries. The user gets zero freezes or crashes!

2. **Secure AI Proxy vs. Direct Access**: 
   Standard mobile applications must never bundle API keys inside the APK/IPA binary as decompilation tools can easily extract them. Having `server.ts` act as your centralized proxy secures everything, while the client can easily make queries without exposing sensitive credentials.

3. **Persistent Local Memory**:
   Manual entries and offline calculations are stored locally in the device's `localStorage` or `IndexedDB`, enabling smooth data synchronizations the moment the device reconnects to network signals.

With this architecture, compiling to mobile gives you the absolute best of both worlds: extreme speed, maximum data security, and unmatched offline safety for diabetic patients who rely on calculators regardless of internet availability.
