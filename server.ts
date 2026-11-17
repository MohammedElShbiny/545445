import dotenv from "dotenv";
dotenv.config({ override: true });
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
import { Pool } from "pg";
import crypto from "crypto";
import {
  encryptPayload,
  decryptPayload,
  encryptUserDataAes256,
  decryptUserDataAes256,
  hashPasswordPbkdf2,
  verifyPasswordPbkdf2,
} from "./src/lib/secureCrypto";
import {
  DEFAULT_HERO_GATE_CODE,
  computeHandshakeProof,
  computeRequestProof,
  constantTimeEqual,
  generateRandomNonce,
} from "./src/lib/serverGate";

const IDENTITY_PEPPER = "HERO_SUGAR_HMAC_SALT_2026_PRIVATE_VAULT";

// --- SERVER-ONLY CRYPTOGRAPHIC FINGERPRINT & CODE GATE ---
const ACTIVE_GATE_CODE = (process.env.HERO_GATEWAY_CODE || DEFAULT_HERO_GATE_CODE).trim();
const SERVER_GATE_SECRET = process.env.HERO_GATEWAY_SECRET
  ? crypto.createHash("sha256").update(process.env.HERO_GATEWAY_SECRET).digest()
  : crypto.randomBytes(32);
const GATE_TOKEN_TTL_MS = 8 * 60 * 1000; // 8 minutes per handshake session
const GATE_WINDOW_MS = 120 * 1000; // 120s timestamp skew tolerance
const usedGateNonces = new Map<string, number>();

function consumeGateNonce(scopedNonce: string, now = Date.now()): boolean {
  if (!scopedNonce || scopedNonce.length < 16 || scopedNonce.length > 160) return false;
  if (usedGateNonces.size > 400) {
    for (const [k, expiresAt] of usedGateNonces.entries()) {
      if (expiresAt < now) usedGateNonces.delete(k);
    }
  }
  const existingExp = usedGateNonces.get(scopedNonce);
  if (existingExp && existingExp >= now) {
    return false;
  }
  usedGateNonces.set(scopedNonce, now + 150 * 1000);
  return true;
}

function signGateToken(payload: { fp: string; serverNonce: string; exp: number }): string {
  const b64 = Buffer.from(JSON.stringify(payload), "utf-8").toString("base64url");
  const sig = crypto.createHmac("sha256", SERVER_GATE_SECRET).update(b64).digest("hex");
  return `${b64}.${sig}`;
}

function verifyGateToken(
  token: string,
  expectedFp: string
): { fp: string; serverNonce: string; exp: number } | null {
  if (!token || typeof token !== "string") return null;
  const parts = token.split(".");
  if (parts.length !== 2) return null;
  const [b64, sigHex] = parts;
  const expectedSig = crypto.createHmac("sha256", SERVER_GATE_SECRET).update(b64).digest("hex");
  if (!constantTimeEqual(sigHex, expectedSig)) return null;
  try {
    const parsed = JSON.parse(Buffer.from(b64, "base64url").toString("utf-8"));
    if (
      !parsed ||
      typeof parsed.fp !== "string" ||
      typeof parsed.serverNonce !== "string" ||
      typeof parsed.exp !== "number"
    ) {
      return null;
    }
    if (parsed.exp < Date.now()) return null;
    if (!constantTimeEqual(parsed.fp, expectedFp)) return null;
    return parsed;
  } catch {
    return null;
  }
}

let firebaseProjectId = "gen-lang-client-0095948903";
let firestoreDatabaseId = "(default)";
try {
  const fbCfgPath = path.join(process.cwd(), "firebase-applet-config.json");
  if (fs.existsSync(fbCfgPath)) {
    const fbCfg = JSON.parse(fs.readFileSync(fbCfgPath, "utf-8"));
    if (fbCfg?.projectId) firebaseProjectId = fbCfg.projectId;
    if (fbCfg?.firestoreDatabaseId) firestoreDatabaseId = fbCfg.firestoreDatabaseId;
  }
} catch (cfgErr) {
  console.warn("Could not read firebase-applet-config.json on server:", cfgErr);
}

function firestoreDocBaseUrl(): string {
  return `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(
    firebaseProjectId
  )}/databases/${encodeURIComponent(firestoreDatabaseId)}/documents`;
}

async function firestoreRestUpsertVault(params: {
  uid: string;
  idToken: string;
  identityHash: string;
  encryptedProfile: string;
  encryptedPayload: string;
  recordCount: number;
  updatedAt: number;
}): Promise<{ ok: boolean; permissionDenied: boolean; error?: string }> {
  const { uid, idToken, identityHash, encryptedProfile, encryptedPayload, recordCount, updatedAt } = params;
  const baseUrl = firestoreDocBaseUrl();
  const headers = {
    Authorization: `Bearer ${idToken}`,
    "Content-Type": "application/json",
  };
  const safeUpdatedAt = String(Math.max(0, Math.floor(updatedAt)));
  const safeCount = String(Math.max(0, Math.min(50000, Math.floor(recordCount))));

  try {
    const userDocUrl = `${baseUrl}/users/${encodeURIComponent(uid)}`;
    const userRes = await fetch(userDocUrl, {
      method: "PATCH",
      headers,
      body: JSON.stringify({
        fields: {
          uid: { stringValue: uid },
          identityHash: { stringValue: identityHash },
          encryptedProfile: { stringValue: encryptedProfile || "empty_profile" },
          syncVersion: { integerValue: "2" },
          updatedAt: { integerValue: safeUpdatedAt },
        },
      }),
    });

    if (userRes.status === 401 || userRes.status === 403) {
      const errText = await userRes.text().catch(() => "Permission denied");
      return { ok: false, permissionDenied: true, error: errText.slice(0, 300) };
    }
    if (!userRes.ok) {
      const errText = await userRes.text().catch(() => `HTTP ${userRes.status}`);
      return { ok: false, permissionDenied: false, error: errText.slice(0, 300) };
    }

    const vaultDocUrl = `${baseUrl}/users/${encodeURIComponent(uid)}/syncVault/primary`;
    const vaultRes = await fetch(vaultDocUrl, {
      method: "PATCH",
      headers,
      body: JSON.stringify({
        fields: {
          ownerUid: { stringValue: uid },
          identityHash: { stringValue: identityHash },
          encryptedPayload: { stringValue: encryptedPayload },
          recordCount: { integerValue: safeCount },
          source: { stringValue: "dual-sync" },
          updatedAt: { integerValue: safeUpdatedAt },
        },
      }),
    });

    if (vaultRes.status === 401 || vaultRes.status === 403) {
      const errText = await vaultRes.text().catch(() => "Permission denied");
      return { ok: false, permissionDenied: true, error: errText.slice(0, 300) };
    }
    if (!vaultRes.ok) {
      const errText = await vaultRes.text().catch(() => `HTTP ${vaultRes.status}`);
      return { ok: false, permissionDenied: false, error: errText.slice(0, 300) };
    }

    return { ok: true, permissionDenied: false };
  } catch (err: any) {
    return { ok: false, permissionDenied: false, error: err?.message || "Firestore REST relay failed" };
  }
}

async function firestoreRestFetchVault(params: {
  uid: string;
  idToken: string;
}): Promise<{
  identityHash?: string;
  encryptedPayload?: string;
  encryptedProfile?: string;
  recordCount?: number;
  updatedAt?: number;
} | null> {
  const { uid, idToken } = params;
  const baseUrl = firestoreDocBaseUrl();
  const headers = { Authorization: `Bearer ${idToken}` };
  try {
    const [vaultRes, userRes] = await Promise.all([
      fetch(`${baseUrl}/users/${encodeURIComponent(uid)}/syncVault/primary`, { headers }),
      fetch(`${baseUrl}/users/${encodeURIComponent(uid)}`, { headers }),
    ]);
    if (!vaultRes.ok) return null;
    const vaultJson: any = await vaultRes.json().catch(() => null);
    const vf = vaultJson?.fields;
    if (!vf?.encryptedPayload?.stringValue) return null;

    let encryptedProfile = "";
    if (userRes.ok) {
      const userJson: any = await userRes.json().catch(() => null);
      encryptedProfile = userJson?.fields?.encryptedProfile?.stringValue || "";
    }

    return {
      identityHash: vf.identityHash?.stringValue,
      encryptedPayload: vf.encryptedPayload?.stringValue,
      encryptedProfile,
      recordCount: Number(vf.recordCount?.integerValue || 0),
      updatedAt: Number(vf.updatedAt?.integerValue || 0),
    };
  } catch {
    return null;
  }
}

function computeIdentityHashServer(rawIdentifier: string): string {
  const normalized = (rawIdentifier || "anonymous_hero").trim().toLowerCase();
  return crypto.createHash("sha256").update(`${IDENTITY_PEPPER}::${normalized}`).digest("hex");
}

function maskEmailServer(email: string): string {
  const [local, domain] = (email || "").split("@");
  if (!local || !domain) return "***";
  const prefix = local.slice(0, 2);
  return `${prefix}***@${domain}`;
}

const rawSupabaseDbUrl = (process.env.SUPABASE_DB_URL || "").trim();
const isValidPostgresUri = rawSupabaseDbUrl.startsWith("postgres://") || rawSupabaseDbUrl.startsWith("postgresql://");

const pgPool: Pool | null = isValidPostgresUri
  ? new Pool({
      connectionString: rawSupabaseDbUrl,
      ssl: { rejectUnauthorized: false },
      max: 5,
      idleTimeoutMillis: 30000,
      connectionTimeoutMillis: 8000,
    })
  : null;

if (pgPool) {
  pgPool.on("error", (err) => {
    console.warn("Postgres pool idle client error:", err?.message || err);
  });
}

let pgTablesInitialized = false;

async function ensurePostgresVaultTable(): Promise<boolean> {
  if (!pgPool) return false;
  if (pgTablesInitialized) return true;
  try {
    await pgPool.query(`
      create table if not exists public.hero_sync_vault (
        identity_hash text primary key,
        encrypted_profile text not null,
        encrypted_payload text not null,
        record_count integer not null default 0,
        updated_at bigint not null
      )
    `);
    await pgPool.query(
      `create index if not exists idx_hero_sync_vault_updated_at on public.hero_sync_vault (updated_at desc)`
    );
    await pgPool.query(`
      create table if not exists public.hero_auth_accounts (
        identity_hash text primary key,
        email_masked text not null,
        password_salt text,
        password_hash text,
        auth_provider text not null default 'email',
        firebase_uid text,
        encrypted_account_meta text not null,
        created_at bigint not null,
        updated_at bigint not null
      )
    `);
    await pgPool.query(
      `create index if not exists idx_hero_auth_accounts_updated_at on public.hero_auth_accounts (updated_at desc)`
    );
    await pgPool.query(`alter table public.hero_auth_accounts enable row level security`);
    await pgPool.query(
      `drop policy if exists "Allow encrypted auth account ops" on public.hero_auth_accounts`
    );
    await pgPool.query(
      `create policy "Allow encrypted auth account ops" on public.hero_auth_accounts for all using (true) with check (true)`
    );
    await pgPool.query(
      `grant all on table public.hero_auth_accounts to anon, authenticated, service_role`
    );
    pgTablesInitialized = true;
    return true;
  } catch (err: any) {
    console.warn("Postgres vault/auth table init failed:", err?.message || err);
    return false;
  }
}

const REMOTE_GLUCOSE_DB_PATH = path.join(process.cwd(), ".remote_glucose_db.json");
const REMOTE_VAULT_DB_PATH = path.join(process.cwd(), ".remote_vault_db.json");
const REMOTE_ACCOUNTS_DB_PATH = path.join(process.cwd(), ".remote_accounts_db.json");

async function loadRemoteAccountsDb(): Promise<Record<string, any>> {
  try {
    if (fs.existsSync(REMOTE_ACCOUNTS_DB_PATH)) {
      const raw = await fs.promises.readFile(REMOTE_ACCOUNTS_DB_PATH, "utf-8");
      return safeJsonParse(raw, {});
    }
  } catch (e) {
    console.warn("Failed to read remote accounts database file:", e);
  }
  return {};
}

async function saveRemoteAccountsDb(db: Record<string, any>) {
  try {
    await fs.promises.writeFile(REMOTE_ACCOUNTS_DB_PATH, JSON.stringify(db, null, 2), "utf-8");
  } catch (e) {
    console.warn("Failed to write remote accounts database file:", e);
  }
}

async function loadRemoteVaultDb(): Promise<Record<string, any>> {
  try {
    if (fs.existsSync(REMOTE_VAULT_DB_PATH)) {
      const raw = await fs.promises.readFile(REMOTE_VAULT_DB_PATH, "utf-8");
      return safeJsonParse(raw, {});
    }
  } catch (e) {
    console.warn("Failed to read remote vault database file:", e);
  }
  return {};
}

async function saveRemoteVaultDb(db: Record<string, any>) {
  try {
    await fs.promises.writeFile(REMOTE_VAULT_DB_PATH, JSON.stringify(db, null, 2), "utf-8");
  } catch (e) {
    console.warn("Failed to write remote vault database file:", e);
  }
}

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
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        "User-Agent": "aistudio-build",
      },
    },
  });
}

const GEMINI_MODEL_PRIMARY = "gemini-4-hydrogen";
const GEMINI_MODEL_FALLBACK = "gemini-3.1-flash-lite";

function isTransientGeminiError(err: any): boolean {
  const status = Number(err?.status || err?.code || 0);
  const msg = String(err?.message || err || "").toLowerCase();
  return (
    status === 503 ||
    status === 429 ||
    status === 500 ||
    status === 504 ||
    msg.includes("503") ||
    msg.includes("unavailable") ||
    msg.includes("high demand") ||
    msg.includes("temporarily") ||
    msg.includes("resource_exhausted") ||
    msg.includes("rate limit") ||
    msg.includes("429")
  );
}

async function generateContentWithRetry(
  ai: GoogleGenAI,
  params: { contents: any; config?: any }
) {
  const attempts: Array<{ model: string; delayMs: number }> = [
    { model: GEMINI_MODEL_PRIMARY, delayMs: 0 },
    { model: GEMINI_MODEL_PRIMARY, delayMs: 600 },
    { model: GEMINI_MODEL_FALLBACK, delayMs: 400 },
    { model: GEMINI_MODEL_FALLBACK, delayMs: 1200 },
  ];

  let lastErr: any = null;
  for (const step of attempts) {
    if (step.delayMs > 0) {
      await new Promise((r) => setTimeout(r, step.delayMs));
    }
    try {
      return await ai.models.generateContent({
        model: step.model,
        contents: params.contents,
        config: params.config,
      });
    } catch (err: any) {
      lastErr = err;
      const msg = String(err?.message || "");
      const status = Number(err?.status || err?.code || 0);
      const isModelNotFound = status === 404 || msg.includes("404") || msg.includes("NOT_FOUND");
      if (!isTransientGeminiError(err) && !isModelNotFound) {
        throw err;
      }
      console.warn(`[Gemini Retry] model=${step.model} failed (${status || "transient"}): ${msg.slice(0, 160)}`);
    }
  }
  throw lastErr;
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

// --- SERVER-SIDE AI & FOOD SEARCH LRU CACHE ---
interface ServerCacheEntry {
  value: any;
  expiresAt: number;
}
const SERVER_CACHE_MAX = 300;
const SERVER_CACHE_TTL_MS = 24 * 60 * 60 * 1000; // 24 hours
const serverAiCache = new Map<string, ServerCacheEntry>();

function buildServerCacheKey(action: string, params: Record<string, any>): string {
  return `${action}:${JSON.stringify(params)}`;
}

function getServerCache(key: string): any | null {
  const entry = serverAiCache.get(key);
  if (!entry) return null;
  if (Date.now() > entry.expiresAt) {
    serverAiCache.delete(key);
    return null;
  }
  // LRU bump
  serverAiCache.delete(key);
  serverAiCache.set(key, entry);
  return entry.value;
}

function setServerCache(key: string, value: any, ttlMs = SERVER_CACHE_TTL_MS): void {
  if (value == null) return;
  if (serverAiCache.size >= SERVER_CACHE_MAX) {
    const oldest = serverAiCache.keys().next().value;
    if (oldest) serverAiCache.delete(oldest);
  }
  serverAiCache.set(key, { value, expiresAt: Date.now() + ttlMs });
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
app.use(morgan("combined", { skip: (_req, res) => res.statusCode < 400 }));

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

// Public Health Check (strictly minimal — internal configuration stays behind encrypted gateway)
app.get("/api/health", (_req, res) => {
  res.json({
    status: "ok",
    serverGate: "active",
  });
});

app.get("/ping", (req, res) => {
  res.send("pong");
});

app.get("/robots.txt", (req, res) => {
  res.type("text/plain");
  res.send("User-agent: *\nAllow: /\nDisallow: /api/\n");
});

// --- CRYPTOGRAPHIC APP FINGERPRINT + SECRET CODE HANDSHAKE ---
app.post("/api/v1/gate-handshake", async (req, res) => {
  try {
    const { fingerprint, ts, nonce, challengeProof } = req.body || {};
    const headerFp = typeof req.headers["x-hero-fingerprint"] === "string" ? req.headers["x-hero-fingerprint"] : "";
    const now = Date.now();

    if (
      typeof fingerprint !== "string" ||
      !/^[a-f0-9]{64}$/i.test(fingerprint) ||
      (headerFp && !constantTimeEqual(headerFp, fingerprint))
    ) {
      return res.status(403).json({ error: "GATE_INVALID_FINGERPRINT" });
    }

    const numTs = Number(ts);
    if (!Number.isFinite(numTs) || Math.abs(now - numTs) > GATE_WINDOW_MS) {
      return res.status(403).json({ error: "GATE_TIMESTAMP_EXPIRED" });
    }

    if (typeof nonce !== "string" || !/^[a-f0-9]{16,128}$/i.test(nonce) || !consumeGateNonce(`hs:${nonce}`, now)) {
      return res.status(403).json({ error: "GATE_INVALID_NONCE" });
    }

    const expectedProof = await computeHandshakeProof(fingerprint, numTs, nonce, ACTIVE_GATE_CODE);
    if (typeof challengeProof !== "string" || !constantTimeEqual(challengeProof, expectedProof)) {
      return res.status(403).json({ error: "GATE_HANDSHAKE_REJECTED" });
    }

    const serverNonce = generateRandomNonce(16);
    const expiresAt = now + GATE_TOKEN_TTL_MS;
    const gateToken = signGateToken({ fp: fingerprint, serverNonce, exp: expiresAt });

    return res.json({ gateToken, serverNonce, expiresAt });
  } catch {
    return res.status(403).json({ error: "GATE_HANDSHAKE_ERROR" });
  }
});

async function verifyServerGateMiddleware(
  req: express.Request,
  res: express.Response,
  next: express.NextFunction
) {
  try {
    const token = typeof req.headers["x-hero-gate-token"] === "string" ? req.headers["x-hero-gate-token"] : "";
    const fp = typeof req.headers["x-hero-fingerprint"] === "string" ? req.headers["x-hero-fingerprint"] : "";
    const tsStr = typeof req.headers["x-hero-timestamp"] === "string" ? req.headers["x-hero-timestamp"] : "";
    const nonce = typeof req.headers["x-hero-nonce"] === "string" ? req.headers["x-hero-nonce"] : "";
    const proof = typeof req.headers["x-hero-proof"] === "string" ? req.headers["x-hero-proof"] : "";

    const now = Date.now();
    if (!/^[a-f0-9]{64}$/i.test(fp)) {
      return res.status(403).json({ error: "GATE_FINGERPRINT_REQUIRED" });
    }

    const tokenData = verifyGateToken(token, fp);
    if (!tokenData) {
      return res.status(403).json({ error: "GATE_TOKEN_INVALID" });
    }

    const numTs = Number(tsStr);
    if (!Number.isFinite(numTs) || Math.abs(now - numTs) > GATE_WINDOW_MS) {
      return res.status(403).json({ error: "GATE_REQUEST_EXPIRED" });
    }

    if (!/^[a-f0-9]{16,128}$/i.test(nonce) || !consumeGateNonce(`gw:${nonce}`, now)) {
      return res.status(403).json({ error: "GATE_REPLAY_DETECTED" });
    }

    const pkg = req.body;
    if (!pkg || typeof pkg.iv !== "string" || typeof pkg.payload !== "string") {
      return res.status(400).json({ error: "Invalid encrypted package structure" });
    }

    const expectedProof = await computeRequestProof({
      serverNonce: tokenData.serverNonce,
      fingerprint: fp,
      ts: tsStr,
      nonce,
      iv: pkg.iv,
      payload: pkg.payload,
      gateCode: ACTIVE_GATE_CODE,
    });

    if (!constantTimeEqual(proof, expectedProof)) {
      return res.status(403).json({ error: "GATE_PROOF_MISMATCH" });
    }

    (req as any).gateFingerprint = fp;
    return next();
  } catch {
    return res.status(403).json({ error: "GATE_VERIFICATION_FAILED" });
  }
}

// --- SECURE ENCRYPTED GATEWAY TUNNEL ---
// All requests pass the fingerprint+code gate and are packed into AES-GCM encrypted envelopes.
app.post("/api/v1/secure-gateway", verifyServerGateMiddleware, async (req, res, next) => {
  try {
    const pkg = req.body;
    if (!pkg || !pkg.iv || !pkg.payload || typeof pkg.iv !== "string" || typeof pkg.payload !== "string") {
      return res.status(400).json({ error: "Invalid encrypted package structure" });
    }

    const envelope = await decryptPayload<{
      action: string;
      data: any;
      ts: number;
      gateCode?: string;
      fp?: string;
    }>(pkg);
    const { action, data, gateCode, fp } = envelope || {};

    if (
      !constantTimeEqual(gateCode || "", ACTIVE_GATE_CODE) ||
      !constantTimeEqual(fp || "", (req as any).gateFingerprint || "")
    ) {
      return res.status(403).json({ error: "GATE_ENVELOPE_MISMATCH" });
    }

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
        responseData = {
          status: "ok",
          geminiKeyConfigured: Boolean(getApiKey()),
          supabasePostgresConfigured: Boolean(pgPool),
          supabaseServerProxied: true,
          firestoreProjectId: firebaseProjectId,
          serverGate: "active",
        };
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

        const cacheKey = buildServerCacheKey("GEMINI_SEMANTIC", { q: query.toLowerCase(), lang });
        const cached = getServerCache(cacheKey);
        if (cached) {
          responseData = { ...cached, serverCached: true };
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
            const result = await generateContentWithRetry(ai, {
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
            if (responseData?.success) {
              setServerCache(cacheKey, responseData);
            }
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

        const cacheKey = buildServerCacheKey("GEMINI_ESTIMATE", { q: query.toLowerCase() });
        const cached = getServerCache(cacheKey);
        if (cached) {
          responseData = { ...cached, serverCached: true };
          break;
        }

        const ai = getGenAIClient();
        if (!ai) {
          success = false;
          errorMessage = "Gemini API Key is not configured on server.";
        } else {
          try {
            const result = await generateContentWithRetry(ai, {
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
            } else {
              setServerCache(cacheKey, responseData);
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
            const result = await generateContentWithRetry(ai, {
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

        const cacheKey = buildServerCacheKey("GEMINI_TRANSLATE", { names, targetLang });
        const cached = getServerCache(cacheKey);
        if (cached) {
          responseData = cached;
          break;
        }

        const ai = getGenAIClient();
        if (!ai) {
          success = false;
          errorMessage = "Gemini API Key is not configured on server.";
        } else {
          try {
            const result = await generateContentWithRetry(ai, {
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
            setServerCache(cacheKey, responseData);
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
            const result = await generateContentWithRetry(ai, {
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
        const cacheKey = buildServerCacheKey("PY_FOOD_SEARCH", { q: query.toLowerCase() });
        const cached = getServerCache(cacheKey);
        if (cached) {
          responseData = cached;
          break;
        }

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
          if (responseData) {
            setServerCache(cacheKey, responseData, 60 * 60 * 1000); // 1h TTL
          }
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

      case "SYNC_ENCRYPTED_VAULT": {
        const identityHash = sanitizeString(data?.identityHash, 128);
        const encryptedProfile = typeof data?.encryptedProfile === "string" ? data.encryptedProfile.slice(0, 200000) : "";
        const encryptedPayload = typeof data?.encryptedPayload === "string" ? data.encryptedPayload.slice(0, 900000) : "";
        const recordCount = typeof data?.recordCount === "number" ? Math.max(0, Math.min(50000, Math.floor(data.recordCount))) : 0;
        const updatedAt = typeof data?.updatedAt === "number" ? data.updatedAt : Date.now();
        const relayToSupabase = data?.relayToSupabase !== false;
        const relayToFirebase = Boolean(data?.relayToFirebase);
        const firebaseUid = sanitizeString(data?.firebaseUid || "", 128);
        const firebaseIdToken = typeof data?.firebaseIdToken === "string" ? data.firebaseIdToken.trim() : "";

        if (!/^[a-f0-9]{64}$/.test(identityHash) || !encryptedPayload) {
          success = false;
          errorMessage = "Valid SHA-256 identityHash and encryptedPayload are required.";
          break;
        }

        const vaultDb = await loadRemoteVaultDb();
        vaultDb[identityHash] = {
          identityHash,
          encryptedProfile,
          encryptedPayload,
          recordCount,
          updatedAt
        };
        await saveRemoteVaultDb(vaultDb);

        const supabaseTask = async (): Promise<{ relayed: boolean; state: string; note?: string }> => {
          if (!relayToSupabase) return { relayed: false, state: "skipped" };
          await ensurePostgresVaultTable();
          let relayed = false;
          let note: string | undefined;
          if (pgPool) {
            try {
              await pgPool.query(
                `insert into public.hero_sync_vault (identity_hash, encrypted_profile, encrypted_payload, record_count, updated_at)
                 values ($1, $2, $3, $4, $5)
                 on conflict (identity_hash) do update set
                   encrypted_profile = excluded.encrypted_profile,
                   encrypted_payload = excluded.encrypted_payload,
                   record_count = excluded.record_count,
                   updated_at = excluded.updated_at`,
                [identityHash, encryptedProfile, encryptedPayload, recordCount, updatedAt]
              );
              relayed = true;
            } catch (pgErr: any) {
              note = pgErr?.message || "Postgres relay fallback";
            }
          }
          const supaUrl = process.env.VITE_SUPABASE_URL;
          const supaKey = process.env.VITE_SUPABASE_PUBLISHABLE_KEY;
          if (!relayed && supaUrl && supaKey) {
            try {
              const supaRes = await fetch(`${supaUrl}/rest/v1/hero_sync_vault?on_conflict=identity_hash`, {
                method: "POST",
                headers: {
                  apikey: supaKey,
                  Authorization: `Bearer ${supaKey}`,
                  "Content-Type": "application/json",
                  Prefer: "resolution=merge-duplicates"
                },
                body: JSON.stringify({
                  identity_hash: identityHash,
                  encrypted_profile: encryptedProfile,
                  encrypted_payload: encryptedPayload,
                  record_count: recordCount,
                  updated_at: updatedAt
                })
              });
              if (supaRes.ok) {
                relayed = true;
              } else {
                const txt = await supaRes.text().catch(() => "");
                if (txt.includes("hero_sync_vault") && (txt.includes("not found") || txt.includes("does not exist"))) {
                  return { relayed: false, state: "setup_needed", note: txt.slice(0, 200) };
                }
                note = txt.slice(0, 200) || `HTTP ${supaRes.status}`;
              }
            } catch (e: any) {
              note = e?.message || "Supabase REST unreachable";
            }
          }
          return { relayed, state: relayed ? "synced" : "failed", note };
        };

        const firebaseTask = async (): Promise<{
          relayed: boolean;
          state: string;
          permissionDenied: boolean;
          error?: string;
        }> => {
          if (!relayToFirebase || !firebaseUid || !firebaseIdToken) {
            return {
              relayed: false,
              state: firebaseUid ? "failed" : "unauthenticated",
              permissionDenied: false,
            };
          }
          const fbRes = await firestoreRestUpsertVault({
            uid: firebaseUid,
            idToken: firebaseIdToken,
            identityHash,
            encryptedProfile,
            encryptedPayload,
            recordCount,
            updatedAt,
          });
          return {
            relayed: fbRes.ok,
            state: fbRes.ok ? "synced" : "failed",
            permissionDenied: fbRes.permissionDenied,
            error: fbRes.error,
          };
        };

        const [supaOutcome, fbOutcome] = await Promise.all([supabaseTask(), firebaseTask()]);

        responseData = {
          status: "success",
          identityHash,
          firebaseRelayed: fbOutcome.relayed,
          firebaseState: fbOutcome.state,
          firebasePermissionDenied: fbOutcome.permissionDenied,
          firebaseError: fbOutcome.error,
          supabaseRelayed: supaOutcome.relayed,
          supabaseState: supaOutcome.state,
          supabaseNote: supaOutcome.note,
          serverProxied: true,
          updatedAt
        };
        break;
      }

      case "FETCH_ENCRYPTED_VAULT": {
        const identityHash = sanitizeString(data?.identityHash, 128);
        const firebaseUid = sanitizeString(data?.firebaseUid || "", 128);
        const firebaseIdToken = typeof data?.firebaseIdToken === "string" ? data.firebaseIdToken.trim() : "";

        if (!/^[a-f0-9]{64}$/.test(identityHash)) {
          success = false;
          errorMessage = "Valid SHA-256 identityHash is required.";
          break;
        }

        const candidates: Array<{
          source: "firebase" | "supabase" | "gateway";
          identityHash: string;
          encryptedProfile: string;
          encryptedPayload: string;
          recordCount: number;
          updatedAt: number;
        }> = [];

        const vaultDb = await loadRemoteVaultDb();
        if (vaultDb[identityHash]?.encryptedPayload) {
          candidates.push({ source: "gateway", ...vaultDb[identityHash] });
        }

        const supaFetchTask = async () => {
          if (pgPool) {
            try {
              const pgRes = await pgPool.query(
                `select identity_hash, encrypted_profile, encrypted_payload, record_count, updated_at
                 from public.hero_sync_vault where identity_hash = $1 limit 1`,
                [identityHash]
              );
              const row = pgRes.rows?.[0];
              if (row?.encrypted_payload) {
                candidates.push({
                  source: "supabase",
                  identityHash: row.identity_hash,
                  encryptedProfile: row.encrypted_profile || "",
                  encryptedPayload: row.encrypted_payload,
                  recordCount: Number(row.record_count || 0),
                  updatedAt: Number(row.updated_at || 0),
                });
                return;
              }
            } catch {
              // Fall back to REST
            }
          }
          const supaUrl = process.env.VITE_SUPABASE_URL;
          const supaKey = process.env.VITE_SUPABASE_PUBLISHABLE_KEY;
          if (supaUrl && supaKey) {
            try {
              const restRes = await fetch(
                `${supaUrl}/rest/v1/hero_sync_vault?identity_hash=eq.${encodeURIComponent(identityHash)}&limit=1`,
                {
                  headers: {
                    apikey: supaKey,
                    Authorization: `Bearer ${supaKey}`,
                    Accept: "application/json",
                  },
                }
              );
              if (restRes.ok) {
                const rows: any[] = await restRes.json().catch(() => []);
                if (rows?.[0]?.encrypted_payload) {
                  candidates.push({
                    source: "supabase",
                    identityHash: rows[0].identity_hash,
                    encryptedProfile: rows[0].encrypted_profile || "",
                    encryptedPayload: rows[0].encrypted_payload,
                    recordCount: Number(rows[0].record_count || 0),
                    updatedAt: Number(rows[0].updated_at || 0),
                  });
                }
              }
            } catch {
              // Ignore REST fallback errors
            }
          }
        };

        const fbFetchTask = async () => {
          if (!firebaseUid || !firebaseIdToken) return;
          const fbEntry = await firestoreRestFetchVault({ uid: firebaseUid, idToken: firebaseIdToken });
          if (fbEntry?.encryptedPayload) {
            candidates.push({
              source: "firebase",
              identityHash: fbEntry.identityHash || identityHash,
              encryptedProfile: fbEntry.encryptedProfile || "",
              encryptedPayload: fbEntry.encryptedPayload,
              recordCount: Number(fbEntry.recordCount || 0),
              updatedAt: Number(fbEntry.updatedAt || 0),
            });
          }
        };

        await Promise.all([supaFetchTask(), fbFetchTask()]);

        if (candidates.length > 0) {
          candidates.sort((a, b) => Number(b.updatedAt || 0) - Number(a.updatedAt || 0));
          const freshest = candidates[0];
          responseData = {
            status: "success",
            ...freshest,
          };
        } else {
          responseData = {
            status: "not_found",
          };
        }
        break;
      }

      case "TEST_FIRESTORE_SERVER": {
        const firebaseUid = sanitizeString(data?.firebaseUid || "", 128);
        const firebaseIdToken = typeof data?.firebaseIdToken === "string" ? data.firebaseIdToken.trim() : "";
        const baseUrl = firestoreDocBaseUrl();

        try {
          if (firebaseUid && firebaseIdToken) {
            const checkRes = await fetch(
              `${baseUrl}/users/${encodeURIComponent(firebaseUid)}/syncVault/primary`,
              { headers: { Authorization: `Bearer ${firebaseIdToken}` } }
            );
            const ok = checkRes.ok || checkRes.status === 404;
            responseData = {
              ok,
              status: checkRes.status,
              authenticated: true,
              permissionDenied: checkRes.status === 403 || checkRes.status === 401,
            };
          } else {
            const probeRes = await fetch(`${baseUrl}/test/connection`);
            // 403 Permission Denied proves Firestore rules engine is active & reachable from server.ts
            const reachable = probeRes.ok || probeRes.status === 403 || probeRes.status === 404;
            responseData = {
              ok: reachable,
              status: probeRes.status,
              authenticated: false,
            };
          }
        } catch (err: any) {
          responseData = {
            ok: false,
            error: err?.message || "Firestore REST probe failed",
          };
        }
        break;
      }

      case "TEST_SUPABASE_SERVER": {
        let ok = false;
        let detailEn = "Supabase mirror unreachable";
        let detailAr = "تعذر الاتصال بمرآة Supabase";

        if (pgPool) {
          try {
            await ensurePostgresVaultTable();
            const q = await pgPool.query("select count(*)::int as cnt from public.hero_sync_vault");
            ok = true;
            const cnt = q.rows?.[0]?.cnt ?? 0;
            detailEn = `Postgres + Supabase Vault encrypted securely (${cnt} records)`;
            detailAr = `قاعدة Supabase مؤمّنة ومشفرة بأمان (${cnt} سجل)`;
          } catch (pgErr: any) {
            detailEn = pgErr?.message || "Postgres connection check failed";
          }
        }

        if (!ok) {
          const supaUrl = process.env.VITE_SUPABASE_URL;
          const supaKey = process.env.VITE_SUPABASE_PUBLISHABLE_KEY;
          if (supaUrl && supaKey) {
            try {
              const supaRes = await fetch(`${supaUrl}/rest/v1/hero_sync_vault?select=identity_hash&limit=1`, {
                headers: { apikey: supaKey, Authorization: `Bearer ${supaKey}` },
              });
              if (supaRes.ok) {
                ok = true;
                detailEn = "Supabase REST mirror active & encrypted securely";
                detailAr = "مرآة Supabase REST نشطة ومشفرة بأمان";
              } else {
                detailEn = `Supabase REST status HTTP ${supaRes.status}`;
              }
            } catch (e: any) {
              detailEn = e?.message || "Supabase REST check failed";
            }
          }
        }

        responseData = { ok, detailEn, detailAr };
        break;
      }

      case "DRIVE_BACKUP": {
        const accessToken = typeof data?.accessToken === "string" ? data.accessToken.trim() : "";
        const fileName = sanitizeString(data?.fileName || "HeroSugarData.json", 120);
        const encryptedData = typeof data?.encryptedData === "string" ? data.encryptedData : "";
        if (!accessToken || !encryptedData) {
          responseData = { status: "error", message: "Access token and encryptedData required" };
          break;
        }
        try {
          const searchRes = await fetch(
            `https://www.googleapis.com/drive/v3/files?q=${encodeURIComponent(`name='${fileName}' and trashed=false`)}&fields=files(id,name)`,
            { headers: { Authorization: `Bearer ${accessToken}` } }
          );
          if (!searchRes.ok) {
            responseData = { status: "error", message: `Drive search HTTP ${searchRes.status}` };
            break;
          }
          const searchJson: any = await searchRes.json();
          const existingFile = searchJson.files?.[0];

          const boundary = "hero_sugar_boundary_" + Date.now();
          const metadata = { name: fileName, mimeType: "text/plain" };
          const multipartRequestBody =
            `--${boundary}\r\n` +
            "Content-Type: application/json; charset=UTF-8\r\n\r\n" +
            JSON.stringify(metadata) +
            "\r\n" +
            `--${boundary}\r\n` +
            "Content-Type: text/plain\r\n\r\n" +
            encryptedData +
            `\r\n--${boundary}--`;

          const url = existingFile
            ? `https://www.googleapis.com/upload/drive/v3/files/${existingFile.id}?uploadType=multipart`
            : "https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart";

          const uploadRes = await fetch(url, {
            method: existingFile ? "PATCH" : "POST",
            headers: {
              Authorization: `Bearer ${accessToken}`,
              "Content-Type": `multipart/related; boundary=${boundary}`,
            },
            body: multipartRequestBody,
          });
          if (!uploadRes.ok) {
            responseData = { status: "error", message: `Drive upload HTTP ${uploadRes.status}` };
            break;
          }
          const uploadedFile = await uploadRes.json();
          responseData = { status: "success", file: uploadedFile };
        } catch (err: any) {
          responseData = { status: "error", message: err?.message || "Drive backup failed" };
        }
        break;
      }

      case "DRIVE_RESTORE": {
        const accessToken = typeof data?.accessToken === "string" ? data.accessToken.trim() : "";
        const fileName = sanitizeString(data?.fileName || "HeroSugarData.json", 120);
        if (!accessToken) {
          responseData = { status: "error", message: "Access token required" };
          break;
        }
        try {
          const searchRes = await fetch(
            `https://www.googleapis.com/drive/v3/files?q=${encodeURIComponent(`name='${fileName}' and trashed=false`)}&fields=files(id,name)`,
            { headers: { Authorization: `Bearer ${accessToken}` } }
          );
          if (!searchRes.ok) {
            responseData = { status: "error", message: `Drive search HTTP ${searchRes.status}` };
            break;
          }
          const searchJson: any = await searchRes.json();
          const file = searchJson.files?.[0];
          if (!file) {
            responseData = { status: "not_found", message: "Backup file not found on Drive" };
            break;
          }
          const fileRes = await fetch(`https://www.googleapis.com/drive/v3/files/${file.id}?alt=media`, {
            headers: { Authorization: `Bearer ${accessToken}` },
          });
          if (!fileRes.ok) {
            responseData = { status: "error", message: `Drive read HTTP ${fileRes.status}` };
            break;
          }
          const encryptedText = await fileRes.text();
          responseData = { status: "success", encryptedText };
        } catch (err: any) {
          responseData = { status: "error", message: err?.message || "Drive restore failed" };
        }
        break;
      }

      case "DRIVE_DELETE": {
        const accessToken = typeof data?.accessToken === "string" ? data.accessToken.trim() : "";
        const fileName = sanitizeString(data?.fileName || "HeroSugarData.json", 120);
        if (!accessToken) {
          responseData = { status: "error", message: "Access token required" };
          break;
        }
        try {
          const searchRes = await fetch(
            `https://www.googleapis.com/drive/v3/files?q=${encodeURIComponent(`name='${fileName}' and trashed=false`)}&fields=files(id,name)`,
            { headers: { Authorization: `Bearer ${accessToken}` } }
          );
          if (!searchRes.ok) {
            responseData = { status: "error", message: `Drive search HTTP ${searchRes.status}` };
            break;
          }
          const searchJson: any = await searchRes.json();
          const file = searchJson.files?.[0];
          if (file) {
            const delRes = await fetch(`https://www.googleapis.com/drive/v3/files/${file.id}`, {
              method: "DELETE",
              headers: { Authorization: `Bearer ${accessToken}` },
            });
            if (!delRes.ok) {
              responseData = { status: "error", message: `Drive delete HTTP ${delRes.status}` };
              break;
            }
          }
          responseData = { status: "success" };
        } catch (err: any) {
          responseData = { status: "error", message: err?.message || "Drive delete failed" };
        }
        break;
      }

      case "AUTH_SIGNUP": {
        const email = sanitizeString(data?.email, 160).toLowerCase();
        const password = typeof data?.password === "string" ? data.password : "";
        const name = sanitizeString(data?.name || "Hero", 120);
        const firebaseUid = sanitizeString(data?.firebaseUid || "", 128) || null;

        if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
          success = false;
          errorMessage = "Please enter a valid email address.";
          break;
        }
        if (password.length < 6) {
          success = false;
          errorMessage = "Password must be at least 6 characters.";
          break;
        }

        await ensurePostgresVaultTable();
        const identityHash = computeIdentityHashServer(email);
        const now = Date.now();
        let existingRow: any = null;

        if (pgPool) {
          try {
            const q = await pgPool.query(
              `select identity_hash from public.hero_auth_accounts where identity_hash = $1 limit 1`,
              [identityHash]
            );
            existingRow = q.rows?.[0] || null;
          } catch {
            // Check local mirror fallback
          }
        }
        const localAccounts = await loadRemoteAccountsDb();
        if (existingRow || localAccounts[identityHash]) {
          success = false;
          errorMessage = "An account with this email already exists. Please sign in instead.";
          break;
        }

        const { salt, hash } = await hashPasswordPbkdf2(password);
        const metaPkg = await encryptUserDataAes256(
          { name, email, provider: "email", firebaseUid, createdAt: now, updatedAt: now },
          identityHash
        );
        const encryptedMeta = JSON.stringify(metaPkg);
        const emailMasked = maskEmailServer(email);
        let supabaseBacked = false;

        if (pgPool) {
          try {
            await pgPool.query(
              `insert into public.hero_auth_accounts
                 (identity_hash, email_masked, password_salt, password_hash, auth_provider, firebase_uid, encrypted_account_meta, created_at, updated_at)
               values ($1, $2, $3, $4, 'email', $5, $6, $7, $8)`,
              [identityHash, emailMasked, salt, hash, firebaseUid, encryptedMeta, now, now]
            );
            supabaseBacked = true;
          } catch (pgErr: any) {
            console.warn("Postgres AUTH_SIGNUP insert fallback:", pgErr?.message || pgErr);
          }
        }

        localAccounts[identityHash] = {
          identityHash,
          emailMasked,
          passwordSalt: salt,
          passwordHash: hash,
          authProvider: "email",
          firebaseUid,
          encryptedAccountMeta: encryptedMeta,
          createdAt: now,
          updatedAt: now,
        };
        await saveRemoteAccountsDb(localAccounts);

        responseData = {
          status: "success",
          account: {
            identityHash,
            name,
            email,
            emailMasked,
            provider: "email",
            firebaseUid,
            supabaseBacked,
          },
        };
        break;
      }

      case "AUTH_SIGNIN": {
        const email = sanitizeString(data?.email, 160).toLowerCase();
        const password = typeof data?.password === "string" ? data.password : "";

        if (!email || !password) {
          success = false;
          errorMessage = "Email and password are required.";
          break;
        }

        await ensurePostgresVaultTable();
        const identityHash = computeIdentityHashServer(email);
        let record: any = null;
        let fromPostgres = false;

        if (pgPool) {
          try {
            const q = await pgPool.query(
              `select identity_hash, email_masked, password_salt, password_hash, auth_provider, firebase_uid, encrypted_account_meta
               from public.hero_auth_accounts where identity_hash = $1 limit 1`,
              [identityHash]
            );
            if (q.rows?.[0]) {
              fromPostgres = true;
              record = {
                identityHash: q.rows[0].identity_hash,
                emailMasked: q.rows[0].email_masked,
                passwordSalt: q.rows[0].password_salt,
                passwordHash: q.rows[0].password_hash,
                authProvider: q.rows[0].auth_provider,
                firebaseUid: q.rows[0].firebase_uid,
                encryptedAccountMeta: q.rows[0].encrypted_account_meta,
              };
            }
          } catch {
            // Fall back to local accounts store
          }
        }

        if (!record) {
          const localAccounts = await loadRemoteAccountsDb();
          record = localAccounts[identityHash] || null;
        }

        if (!record) {
          success = false;
          errorMessage = "No account found for this email. Please sign up first.";
          break;
        }

        if (!record.passwordHash || !record.passwordSalt) {
          success = false;
          errorMessage = "This email is registered with Google Sign-In. Please continue with Google.";
          break;
        }

        const valid = await verifyPasswordPbkdf2(password, record.passwordSalt, record.passwordHash);
        if (!valid) {
          success = false;
          errorMessage = "Incorrect password. Please try again.";
          break;
        }

        const meta = await decryptUserDataAes256<any>(JSON.parse(record.encryptedAccountMeta), identityHash);
        responseData = {
          status: "success",
          account: {
            identityHash,
            name: meta?.name || "Hero",
            email: meta?.email || email,
            emailMasked: record.emailMasked,
            provider: record.authProvider || "email",
            firebaseUid: record.firebaseUid || null,
            supabaseBacked: fromPostgres,
          },
        };
        break;
      }

      case "AUTH_GOOGLE_SYNC": {
        const email = sanitizeString(data?.email, 160).toLowerCase();
        const name = sanitizeString(data?.name || "Hero", 120);
        const firebaseUid = sanitizeString(data?.firebaseUid, 128);
        const photoUrl = sanitizeString(data?.photoUrl || "", 400);

        if (!email || !firebaseUid) {
          success = false;
          errorMessage = "Google email and Firebase UID are required.";
          break;
        }

        await ensurePostgresVaultTable();
        const identityHash = computeIdentityHashServer(email);
        const now = Date.now();
        const emailMasked = maskEmailServer(email);
        const metaPkg = await encryptUserDataAes256(
          { name, email, photoUrl, provider: "google", firebaseUid, updatedAt: now },
          identityHash
        );
        const encryptedMeta = JSON.stringify(metaPkg);
        let supabaseBacked = false;

        if (pgPool) {
          try {
            await pgPool.query(
              `insert into public.hero_auth_accounts
                 (identity_hash, email_masked, auth_provider, firebase_uid, encrypted_account_meta, created_at, updated_at)
               values ($1, $2, 'google', $3, $4, $5, $6)
               on conflict (identity_hash) do update set
                 email_masked = excluded.email_masked,
                 firebase_uid = coalesce(excluded.firebase_uid, public.hero_auth_accounts.firebase_uid),
                 encrypted_account_meta = excluded.encrypted_account_meta,
                 updated_at = excluded.updated_at`,
              [identityHash, emailMasked, firebaseUid, encryptedMeta, now, now]
            );
            supabaseBacked = true;
          } catch (pgErr: any) {
            console.warn("Postgres AUTH_GOOGLE_SYNC fallback:", pgErr?.message || pgErr);
          }
        }

        const localAccounts = await loadRemoteAccountsDb();
        localAccounts[identityHash] = {
          ...(localAccounts[identityHash] || {}),
          identityHash,
          emailMasked,
          authProvider: "google",
          firebaseUid,
          encryptedAccountMeta: encryptedMeta,
          createdAt: localAccounts[identityHash]?.createdAt || now,
          updatedAt: now,
        };
        await saveRemoteAccountsDb(localAccounts);

        responseData = {
          status: "success",
          account: {
            identityHash,
            name,
            email,
            emailMasked,
            photoUrl,
            provider: "google",
            firebaseUid,
            supabaseBacked,
          },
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
    app.use(express.static(distPath, {
      maxAge: "1y",
      immutable: true,
      setHeaders: (res, filePath) => {
        if (filePath.endsWith("index.html")) {
          res.setHeader("Cache-Control", "no-cache, no-store, must-revalidate");
        } else if (filePath.includes(`${path.sep}assets${path.sep}`)) {
          res.setHeader("Cache-Control", "public, max-age=31536000, immutable");
        } else {
          res.setHeader("Cache-Control", "public, max-age=3600");
        }
      }
    }));
    app.get("*all", (req, res) => {
      res.setHeader("Cache-Control", "no-cache, no-store, must-revalidate");
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  await ensurePostgresVaultTable();

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server listening on http://0.0.0.0:${PORT}`);
  });
}

start();
