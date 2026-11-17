// Secure Encryption Utility for Browser & Server API Tunnel
// Uses Web Crypto API (AES-GCM 256-bit) for zero-dependency high-performance crypto

const TUNNEL_SECRET = "HERO_TUNNEL_SECURE_KEY_2026_9876543210_DIABETES_APP";

async function getDerivedKey(secretStr: string): Promise<CryptoKey> {
  const enc = new TextEncoder();
  const keyMaterial = await crypto.subtle.importKey(
    "raw",
    enc.encode(secretStr) as unknown as BufferSource,
    { name: "PBKDF2" },
    false,
    ["deriveKey"]
  );

  return crypto.subtle.deriveKey(
    {
      name: "PBKDF2",
      salt: enc.encode("HERO_STATIC_SALT_2026") as unknown as BufferSource,
      iterations: 1000,
      hash: "SHA-256"
    },
    keyMaterial,
    { name: "AES-GCM", length: 256 },
    false,
    ["encrypt", "decrypt"]
  );
}

function bufferToHex(buf: ArrayBuffer): string {
  return Array.from(new Uint8Array(buf))
    .map(b => b.toString(16).padStart(2, "0"))
    .join("");
}

function hexToBuffer(hexStr: string): Uint8Array {
  const bytes = new Uint8Array(hexStr.length / 2);
  for (let i = 0; i < hexStr.length; i += 2) {
    bytes[i / 2] = parseInt(hexStr.substring(i, i + 2), 16);
  }
  return bytes;
}

export interface EncryptedPackage {
  iv: string;
  payload: string;
  alg?: 'AES-256-GCM';
  kdf?: 'PBKDF2-SHA256';
  v?: 1 | 2;
}

const VAULT_MASTER_PEPPER = "HERO_VAULT_AES256_MASTER_2026_SECURE_ENVELOPE";

async function deriveUserAes256Key(identityKey: string): Promise<CryptoKey> {
  const enc = new TextEncoder();
  const normalized = (identityKey || "default_hero").trim().toLowerCase();
  const keyMaterial = await crypto.subtle.importKey(
    "raw",
    enc.encode(`${VAULT_MASTER_PEPPER}::${normalized}`) as unknown as BufferSource,
    { name: "PBKDF2" },
    false,
    ["deriveKey"]
  );

  return crypto.subtle.deriveKey(
    {
      name: "PBKDF2",
      salt: enc.encode(`HERO_AES256_SALT_2026::${normalized}`) as unknown as BufferSource,
      iterations: 100000,
      hash: "SHA-256",
    },
    keyMaterial,
    { name: "AES-GCM", length: 256 },
    false,
    ["encrypt", "decrypt"]
  );
}

/**
 * Encrypts user data using a per-user 256-bit AES-GCM key derived via PBKDF2-SHA256 (100,000 iterations).
 */
export async function encryptUserDataAes256(data: unknown, identityKey: string): Promise<EncryptedPackage> {
  try {
    const key = await deriveUserAes256Key(identityKey);
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const encodedData = new TextEncoder().encode(JSON.stringify(data));

    const encryptedBuffer = await crypto.subtle.encrypt(
      { name: "AES-GCM", iv: iv as unknown as BufferSource },
      key,
      encodedData as unknown as BufferSource
    );

    return {
      v: 2,
      alg: "AES-256-GCM",
      kdf: "PBKDF2-SHA256",
      iv: bufferToHex(iv.buffer),
      payload: bufferToHex(encryptedBuffer),
    };
  } catch (err) {
    console.error("AES-256 encryption error:", err);
    throw new Error("Failed to encrypt user vault with AES-256-GCM");
  }
}

/**
 * Decrypts a v2 per-user AES-256-GCM package (or falls back cleanly to v1 gateway encryption).
 */
export async function decryptUserDataAes256<T = any>(pkg: EncryptedPackage, identityKey: string): Promise<T> {
  if (!pkg || typeof pkg.iv !== "string" || typeof pkg.payload !== "string") {
    throw new Error("Invalid encrypted vault package");
  }

  if (pkg.v === 2) {
    const key = await deriveUserAes256Key(identityKey);
    const iv = hexToBuffer(pkg.iv);
    const encryptedBytes = hexToBuffer(pkg.payload);
    const decryptedBuffer = await crypto.subtle.decrypt(
      { name: "AES-GCM", iv: iv as unknown as BufferSource },
      key,
      encryptedBytes as unknown as BufferSource
    );
    return JSON.parse(new TextDecoder().decode(decryptedBuffer)) as T;
  }

  return decryptPayload<T>(pkg);
}

/**
 * Generates a salted PBKDF2-SHA256 password hash (no cleartext password stored).
 */
export async function hashPasswordPbkdf2(password: string, existingSalt?: string): Promise<{ salt: string; hash: string }> {
  const enc = new TextEncoder();
  const saltBytes = existingSalt
    ? hexToBuffer(existingSalt)
    : crypto.getRandomValues(new Uint8Array(16));
  const saltHex = bufferToHex(saltBytes.buffer as ArrayBuffer);

  const keyMaterial = await crypto.subtle.importKey(
    "raw",
    enc.encode(password) as unknown as BufferSource,
    { name: "PBKDF2" },
    false,
    ["deriveBits"]
  );

  const bits = await crypto.subtle.deriveBits(
    {
      name: "PBKDF2",
      salt: saltBytes as unknown as BufferSource,
      iterations: 100000,
      hash: "SHA-256",
    },
    keyMaterial,
    256
  );

  return {
    salt: saltHex,
    hash: bufferToHex(bits),
  };
}

export async function verifyPasswordPbkdf2(password: string, saltHex: string, expectedHashHex: string): Promise<boolean> {
  if (!password || !saltHex || !expectedHashHex) return false;
  const { hash } = await hashPasswordPbkdf2(password, saltHex);
  if (hash.length !== expectedHashHex.length) return false;
  let diff = 0;
  for (let i = 0; i < hash.length; i++) {
    diff |= hash.charCodeAt(i) ^ expectedHashHex.charCodeAt(i);
  }
  return diff === 0;
}

/**
 * Encrypts any JS object into a scrambled AES-GCM package.
 */
export async function encryptPayload(data: any): Promise<EncryptedPackage> {
  try {
    const key = await getDerivedKey(TUNNEL_SECRET);
    const iv = crypto.getRandomValues(new Uint8Array(12)); // 96-bit IV for AES-GCM
    const enc = new TextEncoder();
    const encodedData = enc.encode(JSON.stringify(data));

    const encryptedBuffer = await crypto.subtle.encrypt(
      { name: "AES-GCM", iv: iv as unknown as BufferSource },
      key,
      encodedData as unknown as BufferSource
    );

    return {
      v: 1,
      alg: "AES-256-GCM",
      iv: bufferToHex(iv.buffer),
      payload: bufferToHex(encryptedBuffer)
    };
  } catch (err) {
    console.error("Encryption error:", err);
    throw new Error("Failed to encrypt API package");
  }
}

/**
 * Decrypts a scrambled AES-GCM package back into a JS object.
 */
export async function decryptPayload<T = any>(pkg: EncryptedPackage): Promise<T> {
  try {
    const key = await getDerivedKey(TUNNEL_SECRET);
    const iv = hexToBuffer(pkg.iv);
    const encryptedBytes = hexToBuffer(pkg.payload);

    const decryptedBuffer = await crypto.subtle.decrypt(
      { name: "AES-GCM", iv: iv as unknown as BufferSource },
      key,
      encryptedBytes as unknown as BufferSource
    );

    const dec = new TextDecoder();
    const decodedStr = dec.decode(decryptedBuffer);
    return JSON.parse(decodedStr) as T;
  } catch (err) {
    console.error("Decryption error:", err);
    throw new Error("Failed to decrypt API response");
  }
}
