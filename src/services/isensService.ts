const ISENS_CLIENT_ID = "7ccc35c6-3126-4a87-beec-4e23692b2d1c";
const ISENS_CLIENT_SECRET = "5hAsSGiGSC_10o_UDi85v1KfmxlFH0TKhsx8s9DFJ_Y";
const ISENS_AUTH_URL = "https://developer.isens.com/oauth/token";
const ISENS_API_URL = "https://developer.isens.com/api/v1/glucose/history";

let cachedToken: string | null = null;
let tokenExpiry: number = 0;

// WARNING: Exposing API secrets in client-side code is a security risk.
// This is done here for a serverless, client-side only architecture as requested.
async function getIsensToken() {
  if (cachedToken && Date.now() < tokenExpiry) {
    return cachedToken;
  }
  
  try {
    const response = await fetch(ISENS_AUTH_URL, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        grant_type: "client_credentials",
        client_id: ISENS_CLIENT_ID,
        client_secret: ISENS_CLIENT_SECRET,
      })
    });
    
    if (!response.ok) {
      throw new Error(`Auth failed: ${response.statusText}`);
    }
    const data = await response.json();
    cachedToken = data.access_token;
    tokenExpiry = Date.now() + (data.expires_in * 1000) - 5000;
    return cachedToken;
  } catch (e: any) {
    console.error("i-SENS Auth failed.", e.message);
    throw new Error("Failed to authenticate with i-SENS Developer Cloud.");
  }
}

export async function fetchIsensHistory() {
  try {
    const token = await getIsensToken();
    const response = await fetch(ISENS_API_URL, {
      headers: {
        "Authorization": `Bearer ${token}`
      }
    });
    
    if (!response.ok) {
      throw new Error(`API failed: ${response.statusText}`);
    }
    
    return await response.json();
  } catch (error: any) {
    console.error('Failed to fetch i-SENS history:', error);
    return { error: error.message || 'Failed to fetch data from i-SENS cloud' };
  }
}

export async function verifyIsensConnection() {
  try {
    const response = await fetch(ISENS_AUTH_URL, { method: "OPTIONS" }).catch(() => null);
    return {
      status: "configured",
      clientId: ISENS_CLIENT_ID ? "Set" : "Missing",
      clientSecret: ISENS_CLIENT_SECRET ? "Set" : "Missing",
      authUrl: ISENS_AUTH_URL,
      apiUrl: ISENS_API_URL,
      isensDomainReachable: response !== null
    };
  } catch (e: any) {
    return { status: "error", message: e.message };
  }
}
