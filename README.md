# Hero Sugar | بطل السكر

![TypeScript](https://img.shields.io/badge/typescript-%23007ACC.svg?style=for-the-badge&logo=typescript&logoColor=white)
![JavaScript](https://img.shields.io/badge/javascript-%23323330.svg?style=for-the-badge&logo=javascript&logoColor=%23F7DF1E)
![HTML5](https://img.shields.io/badge/html5-%23E34F26.svg?style=for-the-badge&logo=html5&logoColor=white)
![CSS3](https://img.shields.io/badge/css3-%231572B6.svg?style=for-the-badge&logo=css3&logoColor=white)
![Java](https://img.shields.io/badge/java-%23ED8B00.svg?style=for-the-badge&logo=openjdk&logoColor=white)
![Kotlin](https://img.shields.io/badge/kotlin-%237F52FF.svg?style=for-the-badge&logo=kotlin&logoColor=white)
![Swift](https://img.shields.io/badge/swift-F54A2A?style=for-the-badge&logo=swift&logoColor=white)
![React](https://img.shields.io/badge/react-%2320232a.svg?style=for-the-badge&logo=react&logoColor=%2361DAFB)
![TailwindCSS](https://img.shields.io/badge/tailwindcss-%2338B2AC.svg?style=for-the-badge&logo=tailwind-css&logoColor=white)
![Vite](https://img.shields.io/badge/vite-%23646CFF.svg?style=for-the-badge&logo=vite&logoColor=white)
![NodeJS](https://img.shields.io/badge/node.js-6DA55F?style=for-the-badge&logo=node.js&logoColor=white)
![Express.js](https://img.shields.io/badge/express.js-%23404d59.svg?style=for-the-badge&logo=express&logoColor=%2361DAFB)
![Firebase](https://img.shields.io/badge/Firebase-039BE5?style=for-the-badge&logo=Firebase&logoColor=white)
![Supabase](https://img.shields.io/badge/Supabase-3ECF8E?style=for-the-badge&logo=supabase&logoColor=white)
![Postgres](https://img.shields.io/badge/postgres-%23316192.svg?style=for-the-badge&logo=postgresql&logoColor=white)
![MongoDB](https://img.shields.io/badge/MongoDB-%234ea94b.svg?style=for-the-badge&logo=mongodb&logoColor=white)
![Google Gemini](https://img.shields.io/badge/google%20gemini-8E75B2?style=for-the-badge&logo=google%20gemini&logoColor=white)
![Capacitor](https://img.shields.io/badge/Capacitor-119EFF?style=for-the-badge&logo=Capacitor&logoColor=white)
![Android](https://img.shields.io/badge/Android-3DDC84?style=for-the-badge&logo=android&logoColor=white)
![iOS](https://img.shields.io/badge/iOS-000000?style=for-the-badge&logo=apple&logoColor=white)
![Electron.js](https://img.shields.io/badge/Electron-191970?style=for-the-badge&logo=Electron&logoColor=white)
![Playwright](https://img.shields.io/badge/Playwright-2EAD33?style=for-the-badge&logo=playwright&logoColor=white)

**Hero Sugar** is an offline-first, bilingual (Arabic RTL / English LTR), full-stack diabetes management and insulin dose companion built with **React 19, TypeScript, Tailwind CSS, Express, Firebase, Supabase, Capacitor (Android & iOS), and Electron**.

Designed especially for Type 1 and insulin-dependent heroes and their families, Hero Sugar combines clinical bolus math, active-insulin decay tracking, AI-assisted carbohydrate estimation, multi-hero profile isolation, AES-256-GCM encrypted dual-cloud sync, and a playful achievement & guided onboarding experience.

---

## Table of Contents
1. [Application Overview](#application-overview)
2. [Standout Strengths & User Benefits](#standout-strengths--user-benefits)
3. [Core Features](#core-features)
4. [Architecture & Security Model](#architecture--security-model)
5. [Project Structure & File Roadmap](#project-structure--file-roadmap)
6. [Tech Stack & Integrations](#tech-stack--integrations)
7. [Getting Started & Scripts](#getting-started--scripts)
8. [Cross-Platform Builds (Web, Android, iOS, Desktop)](#cross-platform-builds-web-android-ios-desktop)
9. [Medical Disclaimer](#medical-disclaimer)

---

## Application Overview

Hero Sugar turns daily diabetes care—checking blood glucose, counting meal carbohydrates, calculating safe insulin doses, and watching trends—into a reliable, fast, and child-friendly workflow:

- **Works Everywhere (Offline-First):** Core calculations, local verified food dictionaries, glucose logs, and emergency guides work with zero internet connection.
- **Zero-Knowledge Cloud Sync:** Sensitive health logs, meal records, and multi-hero profiles are encrypted client-side with **AES-256-GCM** before syncing across **Firebase Firestore** and **Supabase PostgreSQL**, plus optional **Google Drive** backups.
- **Hardened Server Gateway:** All external AI, nutrition, geolocation, and backend cloud calls pass through an authenticated, fingerprint-gated encrypted tunnel (`server.ts`) so server secrets never reach the browser bundle.

---

## Standout Strengths & User Benefits

### 1. Clinical Safety & Life-Saving Protections
- **Active Insulin (IOB) Decay Tracking:** Calculates remaining Insulin-on-Board using half-life decay curves to prevent dangerous "insulin stacking" and hypoglycemia.
- **Extreme Glucose Alerts:** Flags severe hypoglycemia risk and high blood glucose (>250 mg/dL) with actionable ketone-check reminders and emergency instructions.
- **Personalized Clinical Boundaries:** Supports custom Insulin-to-Carb Ratio (ICR), Insulin Sensitivity Factor (ISF), Target Glucose, weight-based metrics, and maximum bolus caps per hero.
- **One-Tap SOS & Emergency Map:** Sends geolocation-aware SOS alerts and displays nearby hospitals and local emergency numbers (`EmergencyMap.tsx`, `emergencyNumbers.ts`).

### 2. Privacy-First, Multi-User Architecture
- **True Multi-Hero Isolation:** Families or caregivers can manage multiple hero profiles on one device (`HeroSwitcherModal.tsx`), with strictly isolated logs, clinical ratios, achievements, and preferences per hero ID.
- **Client-Side AES-256-GCM Encryption:** Medical records and PII are encrypted prior to cloud transmission; cross-database lookup uses salted SHA-256 identity digests (`identityHash`) rather than cleartext emails.
- **Encrypted Multi-Hero Cloud Restore:** Signing in with Google or Email restores all isolated hero profiles stored in the user's vault seamlessly across devices.

### 3. Engagement, Accessibility & Family Experience
- **28-Badge Hero Achievements System:** Rewards healthy daily habits (meal logging, streaks, hydration, activity, emergency readiness) with a compact Minecraft-inspired HeroSugar corner toast pop-up, sound chimes, and haptics.
- **Interactive Spotlight Tour Guide:** A persistent floating section menu that illuminates and glows the active UI element while explaining how to use each section and jumping directly into it.
- **Full Bilingual RTL/LTR Localization:** Native Arabic (`IBM Plex Sans Arabic`) and English interfaces with culturally localized food items and medical terminology.

### 4. Unmatched Offline Resilience
- **Cascading Search Pipeline:** Searches instant verified local catalogs (`foods.ts`, `offline-db-food.ts`) first, then seamlessly escalates through cached AI results and Gemini nutrition estimation via the secure gateway when online.
- **Rolling Auto-Backups & Exports:** Supports local JSON snapshots, Excel (`.xlsx`), PDF clinical reports, and Google Drive vault backups.

---

## Core Features

| Area | Capabilities |
| :--- | :--- |
| **Hero Corner & Multi-Profile** | Hero avatar/profile card, live status overview, age/birthday milestone celebrations, strict per-hero storage isolation, quick profile switching |
| **Smart Insulin Calculator** | Carb-to-insulin math, blood sugar correction calculation, IOB subtraction, meal type tagging (Breakfast / Lunch / Dinner / Snack), max-dose guardrails |
| **AI & Local Food Lookup** | Offline Arabic/English food DB, semantic search, photo/meal carb estimation via Gemini (`unifiedAiService.ts`), custom kitchen meals |
| **Daily Log & Analytics** | Chronological glucose/meal/insulin ledger, Recharts sugar trend charts (`SugarTrendChart.tsx`), time-in-range insights, PDF & Excel export |
| **Health & Hardware Sync** | Apple HealthKit, Google Fit / Health Connect (`healthKitAndFitService.ts`), Bluetooth i-SENS glucometer/CGM integration (`IsensPlugin.ts`) |
| **Emergency & SOS Tools** | SOS button with live GPS coordinates, interactive Leaflet hospital map (`EmergencyMap.tsx`), country-aware emergency numbers |
| **Gamification & Guidance** | 28 tiered badges (`bronze` -> `legendary`), corner unlock toast notifications, Trophy Hub, interactive spotlight Tour Guide |
| **Auth & Dual-Cloud Vault** | Google Sign-In + Email/Password sign-up/sign-in, dual-write sync to Firebase Firestore & Supabase, Google Drive backup/restore |
| **Permissions & Quality** | Unified cross-platform permission manager (`permissions.ts`), Playwright E2E/security tests, audit scanner |

---

## Architecture & Security Model

### Encrypted Server Gateway (`server.ts` + `src/lib/serverGate.ts`)

```text
[Client App (React / Capacitor / Electron)]
       │
       ├── 1. Handshake (POST /api/v1/gate-handshake) -> Session Fingerprint + Gate Code
       ├── 2. Pack request payload + metadata into AES-GCM encrypted envelope
       │
       ▼
[POST /api/v1/secure-gateway  (verifyServerGateMiddleware)]
       │
       ├── Verify constant-time fingerprint & gate code
       ├── Decrypt payload server-side
       └── Dispatch action cleanly:
             ├── GEMINI_SEMANTIC / GEMINI_ESTIMATE / GEMINI_PDF / GEMINI_TRANSLATE
             ├── AUTH_SIGNUP / AUTH_SIGNIN / AUTH_GOOGLE_SYNC
             ├── SYNC_ENCRYPTED_VAULT / FETCH_ENCRYPTED_VAULT
             ├── SYNC_GLUCOSE_READINGS / FETCH_REMOTE_GLUCOSE_READINGS
             ├── DRIVE_BACKUP / DRIVE_RESTORE / DRIVE_DELETE
             ├── PY_FOOD_SEARCH / PY_FOODS_LIST / GEO_IP
             └── TEST_FIRESTORE_SERVER / TEST_SUPABASE_SERVER / HEALTH
```

### Dual-Cloud Vault Schema (`firebase-blueprint.json` & `firestore.rules`)

- **`/users/{userId}` (`UserVault`)**: Owner-only document storing `uid`, salted SHA-256 `identityHash`, AES-256-GCM `encryptedProfile`, monotonic `syncVersion`, and `updatedAt`.
- **`/users/{userId}/syncVault/{vaultId}` (`SyncVaultRecord`)**: Owner-only subcollection mirroring encrypted multi-hero readings, meal logs, and achievement states across Firebase Firestore and Supabase PostgreSQL.

---

## Project Structure & File Roadmap

### Directory Tree

```text
.
├── server.ts                      # Express full-stack server, encrypted gateway, AI/DB/Drive proxy & static host
├── index.html                     # Web entry HTML & metadata
├── package.json                   # Dependencies, build, dev, Capacitor, Electron, and test scripts
├── metadata.json                  # App identity, permissions, and capabilities manifest
├── capacitor.config.ts            # Capacitor native iOS/Android configuration
├── vite.config.ts                 # Vite bundler & Tailwind CSS v4 configuration
├── tsconfig.json                  # TypeScript compiler configuration
├── playwright.config.ts           # Playwright E2E & security test configuration
├── firebase-blueprint.json        # Firestore data model & entity schema blueprint
├── firebase-applet-config.json    # Firebase project & Firestore DB configuration
├── firestore.rules                # Owner-strict Firestore security rules
├── security_spec.md               # Security architecture & verification specification
├── android.md / ios.md / electron.md  # Platform-specific native setup & packaging guides
├── android/                       # Native Android Gradle project + i-SENS SDK module (`android/isensdk`)
├── ios/                           # Native iOS Xcode/Capacitor project
├── electron/                      # Electron desktop wrapper (`electron/main.js`)
├── public/                        # Static public assets & uploaded visual resources
├── scripts/                       # Verification & security audit scripts (`run-audit-scanner.js`)
├── tests/                         # Playwright E2E (`app.spec.ts`) & security tests (`security.spec.ts`)
└── src/
    ├── App.tsx                    # Main application shell, state orchestration, tabs & modals
    ├── main.tsx                   # React root bootstrap
    ├── index.css                  # Global Tailwind CSS styles & custom design tokens
    ├── types.ts                   # Shared TypeScript interfaces & clinical types
    ├── translations.ts            # Bilingual Arabic (ar) & English (en) dictionary
    ├── permissions.ts             # Cross-platform device permissions checker & requester
    ├── firebase.ts                # Firebase App, Auth, and Firestore client initialization
    ├── offline-db-food.ts         # Extended offline nutrition fallback database
    ├── data/
    │   └── foods.ts               # Verified curated bilingual food & carb catalog
    ├── services/                  # High-level business & external integration services
    ├── lib/                       # Core utilities, cryptography, profiles, achievements, plugins
    ├── utils/                     # Supabase client configuration
    └── components/                # Modular React UI components & modals
```

### Detailed File Roadmap

#### 1. Root & Server Infrastructure
| File | Purpose |
| :--- | :--- |
| `server.ts` | Express backend hosting `/api/health`, `/api/v1/gate-handshake`, and `/api/v1/secure-gateway`; executes Gemini AI calls, Supabase/Postgres & Firestore vault sync, Google Drive operations, and serves `/dist` in production. |
| `firebase-blueprint.json` & `firestore.rules` | Defines encrypted `UserVault` and `SyncVaultRecord` structures and enforces strict owner-only Firestore read/write rules. |
| `capacitor.config.ts` | Configures native bundle ID, plugins, and web asset sync for iOS and Android builds. |
| `electron/main.js` | Desktop window shell and native lifecycle handler for Electron builds. |
| `tests/app.spec.ts` & `tests/security.spec.ts` | Automated Playwright suites verifying UI workflows, isolation, and gateway/API security. |
| `scripts/run-audit-scanner.js` | Security and build audit verification runner (`npm run test:audit`). |

#### 2. `src/components/` — UI Modules
| File | Purpose |
| :--- | :--- |
| `HeroHealthOverview.tsx` | Hero Corner summary card displaying profile status, active targets, and health overview. |
| `HeroSwitcherModal.tsx` | Switch, create, or delete strictly isolated hero profiles. |
| `AccountAuthModal.tsx` | Google Sign-In, Email Sign-Up / Sign-In, and cloud session management UI. |
| `DualCloudSyncCard.tsx` | Status and manual trigger card for Firebase + Supabase encrypted vault synchronization. |
| `AchievementsHub.tsx` | Interactive Trophy Board showing all 28 badges, progress bars, tiers, and categories. |
| `AchievementUnlockCelebration.tsx` | Compact, non-blocking Minecraft-style HeroSugar corner toast pop-up on badge unlock. |
| `AppTourGuide.tsx` | Interactive 6-step bottom-docked tour menu that spotlights & glows target sections with how-to tips. |
| `SugarTrendChart.tsx` | Interactive Recharts blood glucose trend & range visualization. |
| `EmergencyMap.tsx` & `SosButton.tsx` | Live GPS Leaflet hospital locator and one-tap emergency SOS alert flow. |
| `FoodPortionModal.tsx` | Portion size selector and carbohydrate adjustment modal for meals. |
| `UnifiedHealthConnectorModal.tsx` & `GoogleHealthConnectorModal.tsx` | Connect Apple HealthKit, Google Fit, and wearable step/weight sync. |
| `IsensDeviceConnector.tsx` | Bluetooth BLE pairing & reading import for i-SENS glucose meters. |
| `BirthdayPartyModal.tsx` | Hero birthday celebration & age milestone update dialog. |
| `ChildHealthModal.tsx` & `InsulinGoalModal.tsx` | Clinical profile setup (ICR, ISF, target glucose, weight, max bolus). |
| `AboutDeveloperModal.tsx` | Application & developer information dialog. |
| `SecretLogConsole.tsx`, `SecretLogView.tsx`, `GodModeTestModal.tsx`, `GodModeView.tsx`, `PlaywrightAuditScanner.tsx` | Restricted diagnostics & audit tooling modules (locked in standard user sessions). |
| `AnimationTricks.tsx`, `BiophilicHapticCard.tsx`, `DopamineCheckInButton.tsx`, `EntrainmentPulseRing.tsx`, `LazyFallbackScreen.tsx`, `ErrorBoundary.tsx` | Motion choreography, tactile cards, loading screens, and fault-tolerant error boundary. |

#### 3. `src/lib/` — Core Logic, Cryptography & Hardware Bridges
| File | Purpose |
| :--- | :--- |
| `encryption.ts` & `secureCrypto.ts` | Client-side AES-256-GCM encryption/decryption and salted SHA-256 identity hashing. |
| `serverGate.ts` & `secureApi.ts` | Handshake negotiation, rotating gate headers, and encrypted request/response envelope transport. |
| `heroProfiles.ts` | Multi-hero profile store, active hero management, and strict per-hero namespace isolation. |
| `achievements.ts` & `achievementSound.ts` | 28-badge definitions, evaluation engine, per-hero celebrated cache, and Web Audio unlock chimes. |
| `authSyncService.ts` & `dualCloudSync.ts` | Orchestrates Google/Email auth sync and dual-cloud encrypted vault uploads & multi-hero restores. |
| `driveSync.ts` | Encrypted backup, restore, and deletion on Google Drive. |
| `storage.ts` & `androidDataStorage.ts` | Persistent client storage wrapper with cross-platform web/Android backup resilience. |
| `aiCache.ts` | Local AI response caching to reduce latency and API calls. |
| `ageCalculator.ts` | Automatic hero age calculation from birth date. |
| `emergencyNumbers.ts` & `sosNotifications.ts` | Regional emergency phone directory and urgent local/push alert helpers. |
| `IsensPlugin.ts`, `appleHealthPlugin.ts`, `googleHealthPlugin.ts` | Capacitor native plugin bridges for i-SENS BLE, Apple HealthKit, and Google Fit. |
| `connectionTester.ts`, `secretLogger.ts`, `haptics.ts`, `utils.ts` | Connectivity diagnostics, structured logging, Capacitor haptics, and shared utilities. |

#### 4. `src/services/` & `src/utils/`
| File | Purpose |
| :--- | :--- |
| `unifiedAiService.ts` & `geminiService.ts` | Cascading food search, meal nutrition estimation, photo carb analysis, and clinical PDF interpretation via the secure gateway. |
| `cloudSyncService.ts` | Encrypted vault sync lifecycle coordination. |
| `healthKitAndFitService.ts` | Unified step count, weight, and activity synchronization across iOS/Android health platforms. |
| `isensService.ts` | i-SENS glucometer data parsing and log import service. |
| `notificationService.ts` | Dose reminders, local alarms, and push notification scheduling. |
| `src/utils/supabase.ts` | Supabase client initialization helper. |

---

## Tech Stack & Integrations

### Languages
![TypeScript](https://img.shields.io/badge/typescript-%23007ACC.svg?style=for-the-badge&logo=typescript&logoColor=white)
![JavaScript](https://img.shields.io/badge/javascript-%23323330.svg?style=for-the-badge&logo=javascript&logoColor=%23F7DF1E)
![HTML5](https://img.shields.io/badge/html5-%23E34F26.svg?style=for-the-badge&logo=html5&logoColor=white)
![CSS3](https://img.shields.io/badge/css3-%231572B6.svg?style=for-the-badge&logo=css3&logoColor=white)
![Java](https://img.shields.io/badge/java-%23ED8B00.svg?style=for-the-badge&logo=openjdk&logoColor=white)
![Kotlin](https://img.shields.io/badge/kotlin-%237F52FF.svg?style=for-the-badge&logo=kotlin&logoColor=white)
![Swift](https://img.shields.io/badge/swift-F54A2A?style=for-the-badge&logo=swift&logoColor=white)

### Frameworks, Runtimes & Native Wrappers
![React](https://img.shields.io/badge/react-%2320232a.svg?style=for-the-badge&logo=react&logoColor=%2361DAFB)
![TailwindCSS](https://img.shields.io/badge/tailwindcss-%2338B2AC.svg?style=for-the-badge&logo=tailwind-css&logoColor=white)
![Vite](https://img.shields.io/badge/vite-%23646CFF.svg?style=for-the-badge&logo=vite&logoColor=white)
![NodeJS](https://img.shields.io/badge/node.js-6DA55F?style=for-the-badge&logo=node.js&logoColor=white)
![Express.js](https://img.shields.io/badge/express.js-%23404d59.svg?style=for-the-badge&logo=express&logoColor=%2361DAFB)
![Capacitor](https://img.shields.io/badge/Capacitor-119EFF?style=for-the-badge&logo=Capacitor&logoColor=white)
![Android](https://img.shields.io/badge/Android-3DDC84?style=for-the-badge&logo=android&logoColor=white)
![iOS](https://img.shields.io/badge/iOS-000000?style=for-the-badge&logo=apple&logoColor=white)
![Electron.js](https://img.shields.io/badge/Electron-191970?style=for-the-badge&logo=Electron&logoColor=white)

### Cloud, Databases, AI & Testing
![Firebase](https://img.shields.io/badge/Firebase-039BE5?style=for-the-badge&logo=Firebase&logoColor=white)
![Supabase](https://img.shields.io/badge/Supabase-3ECF8E?style=for-the-badge&logo=supabase&logoColor=white)
![Postgres](https://img.shields.io/badge/postgres-%23316192.svg?style=for-the-badge&logo=postgresql&logoColor=white)
![MongoDB](https://img.shields.io/badge/MongoDB-%234ea94b.svg?style=for-the-badge&logo=mongodb&logoColor=white)
![Google Gemini](https://img.shields.io/badge/google%20gemini-8E75B2?style=for-the-badge&logo=google%20gemini&logoColor=white)
![Playwright](https://img.shields.io/badge/Playwright-2EAD33?style=for-the-badge&logo=playwright&logoColor=white)
![Gradle](https://img.shields.io/badge/Gradle-02303A.svg?style=for-the-badge&logo=Gradle&logoColor=white)

- **Frontend:** React 19, TypeScript 5.8, Vite 6, Tailwind CSS 4, Framer Motion (`motion`), Lucide Icons, Recharts, Leaflet / React-Leaflet.
- **Backend Proxy:** Node.js, Express 5, `helmet`, `compression`, `express-rate-limit`, `esbuild` production bundle (`dist/server.cjs`).
- **AI & Nutrition:** `@google/genai` (server-proxied semantic search, photo meal estimation, translation, PDF analysis).
- **Databases & Auth:** Firebase Authentication & Firestore (`firebase`), Supabase (`@supabase/supabase-js` & `pg`), optional MongoDB Atlas (`mongodb`).
- **Native & Hardware:** Java & Kotlin (`android/` + `isensdk`), Swift (`ios/` + HealthKit plugin), Capacitor 8, Electron 41.
- **Exports & Testing:** `jspdf`, `html2canvas`, `xlsx`, Playwright E2E/security suites, ESLint.

---

## Getting Started & Scripts

### 1. Install Dependencies
```bash
npm install
```

### 2. Configure Environment Variables
Copy `.env.example` to `.env` and populate your project keys as needed (do **not** commit `.env`):

```env
GEMINI_API_KEY=
MONGODB_URI=
NODE_ENV=development
PY_API_URL=
PY_API_KEY=
VITE_APP_SECRET=
VITE_SUPABASE_URL=
VITE_SUPABASE_PUBLISHABLE_KEY=
SUPABASE_DB_URL=
```

### 3. Available NPM Scripts

| Command | Description |
| :--- | :--- |
| `npm run dev` | Starts the Express + Vite full-stack development server on port `3000`. |
| `npm run build` | Builds the Vite frontend into `/dist` and bundles `server.ts` into `dist/server.cjs`. |
| `npm start` | Runs the compiled production server (`node dist/server.cjs`). |
| `npm run lint` | Runs TypeScript type checking (`tsc --noEmit`). |
| `npm run test:playwright` | Executes Playwright E2E and security test suites. |
| `npm run test:audit` | Runs the automated security & codebase audit scanner. |
| `npm run cap:sync` | Syncs the built web bundle into Capacitor `android/` and `ios/` projects. |
| `npm run electron:start` | Launches the Electron desktop wrapper locally. |
| `npm run electron:build` | Packages desktop installers using `electron-builder`. |

---

## Cross-Platform Builds (Web, Android, iOS, Desktop)

- **Web / Cloud Run:** Run `npm run build && npm start` to serve both API gateway routes and static frontend assets from a single Express instance.
- **Android:** Detailed instructions in [`android.md`](./android.md). Uses `android/` with Firebase `google-services.json` and the bundled `android/isensdk/` hardware bridge (`npm run build && npm run cap:sync`).
- **iOS:** Detailed instructions in [`ios.md`](./ios.md). Bridges HealthKit and Capacitor native plugins via `ios/`.
- **Desktop:** Detailed instructions in [`electron.md`](./electron.md). Packages the app via `electron/main.js` and `electron-builder`.

---

## Medical Disclaimer

> Hero Sugar is a mathematical, educational, and tracking companion designed to assist patients and caregivers using clinical formulas (ICR, ISF, Target Glucose, and Active Insulin decay) configured with their healthcare team. It **does not** provide medical diagnoses or replace guidance from a qualified endocrinologist or physician. Always verify insulin doses according to your doctor's care plan.
