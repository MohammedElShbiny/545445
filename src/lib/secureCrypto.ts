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
