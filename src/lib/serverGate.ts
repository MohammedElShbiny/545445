// Server Gate Fingerprint & Challenge-Response Protocol
// Shared between Browser Client & Express Server (uses universal Web Crypto API)

export const DEFAULT_HERO_GATE_CODE = 'HS-GATE-2026-9F4A-K7X2-SHIELD';

const INSTALL_ID_KEY = 'hero_gate_install_id_v1';

async function sha256Hex(input: string): Promise<string> {
  const bytes = new TextEncoder().encode(input);
  const digest = await crypto.subtle.digest('SHA-256', bytes as unknown as BufferSource);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

export function generateRandomNonce(byteLen = 16): string {
  const arr = new Uint8Array(byteLen);
  crypto.getRandomValues(arr);
  return Array.from(arr)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

export function constantTimeEqual(a: string, b: string): boolean {
  if (typeof a !== 'string' || typeof b !== 'string' || a.length !== b.length || a.length === 0) {
    return false;
  }
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

function getOrCreateInstallId(): string {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      let existing = window.localStorage.getItem(INSTALL_ID_KEY);
      if (existing && existing.length >= 16) {
        return existing;
      }
      existing = generateRandomNonce(16);
      window.localStorage.setItem(INSTALL_ID_KEY, existing);
      return existing;
    }
  } catch {
    // Fallback if storage disabled
  }
  return 'node_or_ephemeral_client';
}

let cachedClientFingerprint: string | null = null;

/**
 * Generates a deterministic 64-char SHA-256 app/device fingerprint bound to this client installation.
 */
export async function getClientFingerprint(gateCode: string = DEFAULT_HERO_GATE_CODE): Promise<string> {
  if (cachedClientFingerprint && gateCode === DEFAULT_HERO_GATE_CODE) {
    return cachedClientFingerprint;
  }
  const installId = getOrCreateInstallId();
  const ua = typeof navigator !== 'undefined' ? navigator.userAgent.slice(0, 80) : 'server-cli';
  const origin = typeof window !== 'undefined' ? window.location.origin : 'local-origin';
  const fp = await sha256Hex(`HERO_FP_V1::${gateCode}::${installId}::${origin}::${ua}`);
  if (gateCode === DEFAULT_HERO_GATE_CODE) {
    cachedClientFingerprint = fp;
  }
  return fp;
}

export async function computeHandshakeProof(
  fingerprint: string,
  ts: number | string,
  nonce: string,
  gateCode: string = DEFAULT_HERO_GATE_CODE
): Promise<string> {
  return sha256Hex(`HS_HANDSHAKE_V1::${gateCode}::${fingerprint}::${ts}::${nonce}`);
}

export async function computeRequestProof(params: {
  serverNonce: string;
  fingerprint: string;
  ts: number | string;
  nonce: string;
  iv: string;
  payload: string;
  gateCode?: string;
}): Promise<string> {
  const code = params.gateCode || DEFAULT_HERO_GATE_CODE;
  return sha256Hex(
    `HS_REQ_V1::${code}::${params.serverNonce}::${params.fingerprint}::${params.ts}::${params.nonce}::${params.iv}::${params.payload}`
  );
}
