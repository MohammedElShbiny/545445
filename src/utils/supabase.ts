// Client-side direct Supabase connections are intentionally disabled.
// All Supabase operations route exclusively through server.ts (/api/v1/secure-gateway)
// behind the cryptographic fingerprint gate and AES-256-GCM encrypted tunnel.

export function isSupabaseConfigured(): boolean {
  return false;
}

export function isSupabaseServerProxied(): boolean {
  return true;
}

export const supabase: null = null;
