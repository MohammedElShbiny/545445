import { encryptPayload, decryptPayload, EncryptedPackage } from './secureCrypto';

const SECURE_GATEWAY_ENDPOINT = '/api/v1/secure-gateway';

export async function sendEncryptedApiCall<T = any>(
  action: string,
  payloadData: any = {},
  timeoutMs: number = 25000
): Promise<T | null> {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const cleanAction = (action || '').trim();
    const effectiveAction = (cleanAction === '/api/health' || cleanAction === '/health' || cleanAction.toLowerCase() === 'health')
      ? 'HEALTH'
      : cleanAction;

    const rawEnvelope = {
      action: effectiveAction,
      data: payloadData,
      ts: Date.now(),
      nonce: Math.random().toString(36).substring(2, 9)
    };

    const encryptedPackage: EncryptedPackage = await encryptPayload(rawEnvelope);

    const response = await fetch(SECURE_GATEWAY_ENDPOINT, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Encrypted-Tunnel': 'true'
      },
      body: JSON.stringify(encryptedPackage),
      signal: controller.signal
    }).catch(() => null);

    clearTimeout(timeoutId);

    if (!response || !response.ok) {
      return null;
    }

    const contentType = response.headers.get('content-type') || '';
    if (!contentType.includes('application/json')) {
      return null;
    }

    const responsePackage: EncryptedPackage | null = await response.json().catch(() => null);
    if (!responsePackage || !responsePackage.iv || !responsePackage.payload) {
      return null;
    }

    const decrypted = await decryptPayload<{ success: boolean; data: T; error?: string }>(responsePackage);
    if (decrypted && decrypted.success) {
      return decrypted.data;
    } else {
      if (decrypted?.error) {
        console.warn(`[Encrypted Tunnel] Error for action ${action}:`, decrypted.error);
      }
      return null;
    }
  } catch (err) {
    clearTimeout(timeoutId);
    console.warn(`[Encrypted Tunnel] Request failed for action ${action}:`, err);
    return null;
  }
}
