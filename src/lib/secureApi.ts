import { encryptPayload, decryptPayload, EncryptedPackage } from './secureCrypto';
import {
  DEFAULT_HERO_GATE_CODE,
  computeHandshakeProof,
  computeRequestProof,
  generateRandomNonce,
  getClientFingerprint,
} from './serverGate';

const GATE_HANDSHAKE_ENDPOINT = '/api/v1/gate-handshake';
const SECURE_GATEWAY_ENDPOINT = '/api/v1/secure-gateway';

interface GateSession {
  gateToken: string;
  serverNonce: string;
  fingerprint: string;
  expiresAt: number;
}

let activeGateSession: GateSession | null = null;
let handshakeInFlight: Promise<GateSession | null> | null = null;

async function establishGateSession(forceRefresh = false): Promise<GateSession | null> {
  const now = Date.now();
  if (!forceRefresh && activeGateSession && activeGateSession.expiresAt - now > 15000) {
    return activeGateSession;
  }
  if (handshakeInFlight) {
    return handshakeInFlight;
  }

  handshakeInFlight = (async () => {
    try {
      const fingerprint = await getClientFingerprint(DEFAULT_HERO_GATE_CODE);
      const ts = Date.now();
      const nonce = generateRandomNonce(12);
      const challengeProof = await computeHandshakeProof(fingerprint, ts, nonce, DEFAULT_HERO_GATE_CODE);

      const res = await fetch(GATE_HANDSHAKE_ENDPOINT, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Hero-Fingerprint': fingerprint,
        },
        body: JSON.stringify({
          fingerprint,
          ts,
          nonce,
          challengeProof,
        }),
      }).catch(() => null);

      if (!res || !res.ok) return null;
      const json = await res.json().catch(() => null);
      if (!json || !json.gateToken || !json.serverNonce) return null;

      activeGateSession = {
        gateToken: json.gateToken,
        serverNonce: json.serverNonce,
        fingerprint,
        expiresAt: Number(json.expiresAt || Date.now() + 8 * 60 * 1000),
      };
      return activeGateSession;
    } catch {
      return null;
    } finally {
      handshakeInFlight = null;
    }
  })();

  return handshakeInFlight;
}

export function clearGateSession(): void {
  activeGateSession = null;
}

export async function getGateFingerprintStatus(): Promise<{
  fingerprint: string;
  hasActiveToken: boolean;
  expiresAt: number | null;
}> {
  const fp = await getClientFingerprint(DEFAULT_HERO_GATE_CODE);
  const valid = Boolean(activeGateSession && activeGateSession.expiresAt > Date.now());
  return {
    fingerprint: fp,
    hasActiveToken: valid,
    expiresAt: valid ? activeGateSession!.expiresAt : null,
  };
}

export async function sendEncryptedApiCall<T = any>(
  action: string,
  payloadData: any = {},
  timeoutMs: number = 25000
): Promise<T | null> {
  const cleanAction = (action || '').trim();
  const effectiveAction =
    cleanAction === '/api/health' || cleanAction === '/health' || cleanAction.toLowerCase() === 'health'
      ? 'HEALTH'
      : cleanAction;

  const attemptCall = async (forceNewSession: boolean): Promise<{ status: number; data: T | null }> => {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), timeoutMs);

    try {
      const session = await establishGateSession(forceNewSession);
      if (!session) {
        clearTimeout(timeoutId);
        return { status: 403, data: null };
      }

      const ts = Date.now();
      const nonce = generateRandomNonce(12);
      const rawEnvelope = {
        action: effectiveAction,
        data: payloadData,
        gateCode: DEFAULT_HERO_GATE_CODE,
        fp: session.fingerprint,
        ts,
        nonce,
      };

      const encryptedPackage: EncryptedPackage = await encryptPayload(rawEnvelope);
      const requestProof = await computeRequestProof({
        serverNonce: session.serverNonce,
        fingerprint: session.fingerprint,
        ts,
        nonce,
        iv: encryptedPackage.iv,
        payload: encryptedPackage.payload,
        gateCode: DEFAULT_HERO_GATE_CODE,
      });

      const response = await fetch(SECURE_GATEWAY_ENDPOINT, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Encrypted-Tunnel': 'true',
          'X-Hero-Gate-Token': session.gateToken,
          'X-Hero-Fingerprint': session.fingerprint,
          'X-Hero-Timestamp': String(ts),
          'X-Hero-Nonce': nonce,
          'X-Hero-Proof': requestProof,
        },
        body: JSON.stringify(encryptedPackage),
        signal: controller.signal,
      }).catch(() => null);

      clearTimeout(timeoutId);

      if (!response) return { status: 0, data: null };
      if (response.status === 401 || response.status === 403) {
        return { status: response.status, data: null };
      }
      if (!response.ok) return { status: response.status, data: null };

      const contentType = response.headers.get('content-type') || '';
      if (!contentType.includes('application/json')) {
        return { status: response.status, data: null };
      }

      const responsePackage: EncryptedPackage | null = await response.json().catch(() => null);
      if (!responsePackage || !responsePackage.iv || !responsePackage.payload) {
        return { status: response.status, data: null };
      }

      const decrypted = await decryptPayload<{ success: boolean; data: T; error?: string }>(responsePackage);
      if (decrypted && decrypted.success) {
        return { status: 200, data: decrypted.data };
      }
      if (decrypted?.error) {
        console.warn(`[Encrypted Tunnel] Error for action ${action}:`, decrypted.error);
      }
      return { status: 200, data: null };
    } catch (err) {
      clearTimeout(timeoutId);
      console.warn(`[Encrypted Tunnel] Request failed for action ${action}:`, err);
      return { status: 0, data: null };
    }
  };

  const first = await attemptCall(false);
  if (first.status === 401 || first.status === 403) {
    activeGateSession = null;
    const retry = await attemptCall(true);
    return retry.data;
  }
  return first.data;
}
