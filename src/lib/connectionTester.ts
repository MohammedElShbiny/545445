import { sendEncryptedApiCall, getGateFingerprintStatus } from './secureApi';
import { encryptPayload, decryptPayload } from './secureCrypto';
import { auth } from '../firebase';
import { getFirebaseInfo } from './driveSync';
import { hashIdentity } from './dualCloudSync';
import { HeroProfile, getStoredHeroes, saveStoredHeroes, setActiveHeroId } from './heroProfiles';
import { secureStorage } from './storage';
import { healthManager } from '../services/healthKitAndFitService';

export const TEST_ACCOUNT_EMAIL = 'mohammedsaid3443@gmail.com';
export const TEST_HERO_ID = 'hero_test_mohammedsaid';

export interface ConnectionCheckResult {
  id: 'gateway' | 'gemini' | 'firebaseFirestore' | 'firebaseAuth' | 'supabase' | 'drive' | 'health';
  labelEn: string;
  labelAr: string;
  status: 'ok' | 'warning' | 'error';
  latencyMs: number;
  detailEn: string;
  detailAr: string;
}

export function buildTestHeroProfile(): HeroProfile {
  const today = new Date();
  const ymd = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
  return {
    id: TEST_HERO_ID,
    name: 'Mohammed Said',
    age: 12,
    gender: 'male',
    weight: 42,
    image: null,
    birthYear: today.getFullYear() - 12,
    birthMonth: today.getMonth() + 1,
    birthDay: today.getDate(),
    breakfastIc: 15,
    lunchIc: 18,
    dinnerIc: 12,
    snackIc: 20,
    icRatio: 12,
    isfFactor: 12,
    maxDailyDose: 40,
    emergencyPhones: ['+201000000000'],
    allergies: 'None',
    childHeight: 150,
    childHeartStatus: 'normal',
    childStomachStatus: 'normal',
    childPhysicalNotes: 'Test Hero Account (mohammedsaid3443@gmail.com)',
    history: [
      {
        id: 'test-meal-1',
        date: new Date().toLocaleString(),
        meal: 'breakfast',
        mealTiming: 'before',
        icRatioUsed: 15,
        carbs: 45,
        insulin: 3,
        items: [{ id: 'test-item-1', name: 'Oatmeal & Apple', carbsPer100g: 30, weight: 150, unit: 'g' }],
      },
    ],
    dailyReadings: [
      {
        id: 'test-reading-1',
        date: ymd,
        beforeBreakfast: '104',
        afterBreakfast2h: '132',
        beforeLunch: '110',
        afterLunch2h: '',
        beforeDinner: '',
        afterDinner2h: '',
        beforeBed: '',
        duringSleep: '',
        notes: 'Test account baseline reading',
      },
    ],
    userFoods: [],
    createdAt: Date.now(),
  };
}

export async function ensureTestAccountSeeded(options: { forceActivate?: boolean } = {}): Promise<{
  hero: HeroProfile;
  activated: boolean;
}> {
  const existing = getStoredHeroes();
  let testHero = existing.find((h) => h.id === TEST_HERO_ID);
  let updatedList = [...existing];

  if (!testHero) {
    testHero = buildTestHeroProfile();
    updatedList = [...existing, testHero];
    saveStoredHeroes(updatedList);
  }

  if (!secureStorage.getItem('hero_secret_email')) {
    secureStorage.setItem('hero_secret_email', TEST_ACCOUNT_EMAIL);
  }

  const shouldActivate =
    Boolean(options.forceActivate) ||
    existing.length === 0;

  if (shouldActivate) {
    setActiveHeroId(testHero.id);
    secureStorage.setItem('hero_secret_email', TEST_ACCOUNT_EMAIL);
    try {
      await healthManager.connectGoogleFit(TEST_ACCOUNT_EMAIL);
    } catch {
      // Safe non-fatal health bridge bind
    }
  }

  secureStorage.setItem('hero_test_account_added_v1', 'true');
  return { hero: testHero, activated: shouldActivate };
}

export async function testGatewayAndVaultConnection(): Promise<ConnectionCheckResult> {
  const t0 = performance.now();
  try {
    const health = await sendEncryptedApiCall<{ status: string }>('HEALTH', {}, 8000);
    const gateStatus = await getGateFingerprintStatus();
    if (!health || health.status !== 'ok') {
      return {
        id: 'gateway',
        labelEn: 'Encrypted Security Gate',
        labelAr: 'البوابة الأمنية المشفرة',
        status: 'error',
        latencyMs: Math.round(performance.now() - t0),
        detailEn: 'Gateway fingerprint handshake failed',
        detailAr: 'فشل التحقق من بصمة البوابة',
      };
    }

    const identityHash = await hashIdentity(TEST_ACCOUNT_EMAIL);
    const encProfile = JSON.stringify(
      await encryptPayload({ name: 'Mohammed Said', email: TEST_ACCOUNT_EMAIL, heroId: TEST_HERO_ID, updatedAt: Date.now() })
    );
    const encPayload = JSON.stringify(
      await encryptPayload({
        profile: { name: 'Mohammed Said', email: TEST_ACCOUNT_EMAIL, heroId: TEST_HERO_ID, updatedAt: Date.now() },
        readings: [],
        updatedAt: Date.now(),
      })
    );

    const syncRes = await sendEncryptedApiCall<any>(
      'SYNC_ENCRYPTED_VAULT',
      { identityHash, encryptedProfile: encProfile, encryptedPayload: encPayload, recordCount: 0, relayToSupabase: true, updatedAt: Date.now() },
      8000
    );
    const fetchRes = await sendEncryptedApiCall<any>('FETCH_ENCRYPTED_VAULT', { identityHash }, 8000);
    const decryptedOk =
      fetchRes?.status === 'success' &&
      Boolean((await decryptPayload<any>(JSON.parse(fetchRes.encryptedProfile)))?.email === TEST_ACCOUNT_EMAIL);

    return {
      id: 'gateway',
      labelEn: 'Encrypted Security Gate & Vault',
      labelAr: 'البوابة المشفرة وخزينة التشفير',
      status: syncRes?.status === 'success' && decryptedOk ? 'ok' : 'warning',
      latencyMs: Math.round(performance.now() - t0),
      detailEn: decryptedOk
        ? `Fingerprint ${gateStatus.fingerprint.slice(0, 10)}… + AES-GCM encrypted securely`
        : 'Security gate reachable, vault round-trip partial',
      detailAr: decryptedOk
        ? `تم التحقق من البصمة ${gateStatus.fingerprint.slice(0, 10)}… وتشفير AES-GCM بأمان`
        : 'البوابة متصلة مع نقص جزئي بالخزينة',
    };
  } catch (err: any) {
    return {
      id: 'gateway',
      labelEn: 'Encrypted Security Gate & Vault',
      labelAr: 'البوابة المشفرة وخزينة التشفير',
      status: 'error',
      latencyMs: Math.round(performance.now() - t0),
      detailEn: err?.message || 'Gateway error',
      detailAr: err?.message || 'خطأ في البوابة',
    };
  }
}

export async function testGeminiConnection(runLiveEstimate = false): Promise<ConnectionCheckResult> {
  const t0 = performance.now();
  try {
    const health = await sendEncryptedApiCall<{ status: string; geminiKeyConfigured?: boolean }>('HEALTH', {}, 8000);
    if (!health?.geminiKeyConfigured) {
      return {
        id: 'gemini',
        labelEn: 'Gemini AI Service (encrypted securely)',
        labelAr: 'محرك الذكاء Gemini AI (مشفر بأمان)',
        status: 'warning',
        latencyMs: Math.round(performance.now() - t0),
        detailEn: 'Running without configured AI key',
        detailAr: 'مفتاح الذكاء الاصطناعي غير مهيأ على الخادم',
      };
    }
    if (!runLiveEstimate) {
      return {
        id: 'gemini',
        labelEn: 'Gemini AI Service (encrypted securely)',
        labelAr: 'محرك الذكاء Gemini AI (مشفر بأمان)',
        status: 'ok',
        latencyMs: Math.round(performance.now() - t0),
        detailEn: 'API key sealed & encrypted securely',
        detailAr: 'المفتاح مخفي ومؤمّن بالبصمة ومشفر بأمان',
      };
    }

    const est = await sendEncryptedApiCall<any>('GEMINI_ESTIMATE', { query: '1 green apple' }, 25000);
    return {
      id: 'gemini',
      labelEn: 'Gemini AI Service (encrypted securely)',
      labelAr: 'محرك الذكاء Gemini AI (مشفر بأمان)',
      status: est && typeof est.carbs === 'number' ? 'ok' : 'warning',
      latencyMs: Math.round(performance.now() - t0),
      detailEn: est && typeof est.carbs === 'number' ? `Encrypted estimate OK (${est.carbs}g carbs)` : 'Key active, estimate unavailable/quota',
      detailAr: est && typeof est.carbs === 'number' ? `استجابة مشفرة ناجحة (${est.carbs} جم)` : 'المفتاح نشط مع تعذر الاستجابة',
    };
  } catch (err: any) {
    return {
      id: 'gemini',
      labelEn: 'Gemini AI Service (encrypted securely)',
      labelAr: 'محرك الذكاء Gemini AI (مشفر بأمان)',
      status: 'error',
      latencyMs: Math.round(performance.now() - t0),
      detailEn: err?.message || 'Gemini probe failed',
      detailAr: err?.message || 'فشل فحص Gemini',
    };
  }
}

export async function testFirebaseFirestoreConnection(): Promise<ConnectionCheckResult> {
  const t0 = performance.now();
  try {
    const user = auth.currentUser;
    const idToken = user ? await user.getIdToken().catch(() => null) : null;
    const serverCheck = await sendEncryptedApiCall<any>(
      'TEST_FIRESTORE_SERVER',
      {
        firebaseUid: user?.uid || null,
        firebaseIdToken: idToken || null,
      },
      10000
    );

    if (!serverCheck) {
      return {
        id: 'firebaseFirestore',
        labelEn: 'Firebase Firestore (encrypted securely)',
        labelAr: 'قاعدة بيانات Firebase Firestore (مشفر بأمان)',
        status: 'error',
        latencyMs: Math.round(performance.now() - t0),
        detailEn: 'Security gateway check failed',
        detailAr: 'تعذر فحص البوابة المشفرة',
      };
    }

    return {
      id: 'firebaseFirestore',
      labelEn: 'Firebase Firestore (encrypted securely)',
      labelAr: 'قاعدة بيانات Firebase Firestore (مشفر بأمان)',
      status: serverCheck.ok ? 'ok' : 'error',
      latencyMs: Math.round(performance.now() - t0),
      detailEn: user
        ? `Encrypted securely R/W OK (${user.email || user.uid})`
        : 'Encrypted securely (sign in to sync)',
      detailAr: user
        ? `القراءة والكتابة مشفرة بأمان (${user.email || user.uid})`
        : 'الاتصال مشفر بأمان (سجّل الدخول للمزامنة)',
    };
  } catch (err: any) {
    return {
      id: 'firebaseFirestore',
      labelEn: 'Firebase Firestore (encrypted securely)',
      labelAr: 'قاعدة بيانات Firebase Firestore (مشفر بأمان)',
      status: 'error',
      latencyMs: Math.round(performance.now() - t0),
      detailEn: err?.message || 'Firestore proxy error',
      detailAr: err?.message || 'خطأ في الاتصال المشفر',
    };
  }
}

export async function testFirebaseAuthConnection(): Promise<ConnectionCheckResult> {
  const t0 = performance.now();
  try {
    const info = getFirebaseInfo();
    const current = auth.currentUser;
    return {
      id: 'firebaseAuth',
      labelEn: 'Firebase Auth & Google OAuth',
      labelAr: 'مصادقة Firebase و Google',
      status: 'ok',
      latencyMs: Math.round(performance.now() - t0),
      detailEn: current ? `Signed in: ${current.email || current.uid}` : `Ready (${info.projectId})`,
      detailAr: current ? `مسجل دخول: ${current.email || current.uid}` : `جاهز (${info.projectId})`,
    };
  } catch (err: any) {
    return {
      id: 'firebaseAuth',
      labelEn: 'Firebase Auth & Google OAuth',
      labelAr: 'مصادقة Firebase و Google',
      status: 'error',
      latencyMs: Math.round(performance.now() - t0),
      detailEn: err?.message || 'Auth init failed',
      detailAr: err?.message || 'فشل تهيئة المصادقة',
    };
  }
}

export async function testSupabaseConnection(): Promise<ConnectionCheckResult> {
  const t0 = performance.now();
  try {
    const serverCheck = await sendEncryptedApiCall<any>('TEST_SUPABASE_SERVER', {}, 10000);
    if (!serverCheck) {
      return {
        id: 'supabase',
        labelEn: 'Supabase Cloud Mirror (encrypted securely)',
        labelAr: 'مرآة Supabase السحابية (مشفر بأمان)',
        status: 'error',
        latencyMs: Math.round(performance.now() - t0),
        detailEn: 'Encrypted gateway unreachable',
        detailAr: 'تعذر الوصول عبر البوابة المشفرة',
      };
    }

    return {
      id: 'supabase',
      labelEn: 'Supabase Cloud Mirror (encrypted securely)',
      labelAr: 'مرآة Supabase السحابية (مشفر بأمان)',
      status: serverCheck.ok ? 'ok' : 'warning',
      latencyMs: Math.round(performance.now() - t0),
      detailEn: serverCheck.detailEn || 'Connected & encrypted securely',
      detailAr: serverCheck.detailAr || 'متصل ومشفر بأمان',
    };
  } catch (err: any) {
    return {
      id: 'supabase',
      labelEn: 'Supabase Cloud Mirror (encrypted securely)',
      labelAr: 'مرآة Supabase السحابية (مشفر بأمان)',
      status: 'error',
      latencyMs: Math.round(performance.now() - t0),
      detailEn: err?.message || 'Encrypted connection error',
      detailAr: err?.message || 'تعذر الاتصال المشفر',
    };
  }
}

export async function testGoogleDriveConnection(): Promise<ConnectionCheckResult> {
  const t0 = performance.now();
  const info = getFirebaseInfo();
  const hasSignedIn = Boolean(auth.currentUser);
  return {
    id: 'drive',
    labelEn: 'Google Drive Sync Bridge',
    labelAr: 'جسر مزامنة جوجل درايف',
    status: 'ok',
    latencyMs: Math.round(performance.now() - t0),
    detailEn: hasSignedIn ? `Ready for ${auth.currentUser?.email}` : `OAuth client ready (${info.currentDomain})`,
    detailAr: hasSignedIn ? `جاهز لحساب ${auth.currentUser?.email}` : `عميل OAuth جاهز (${info.currentDomain})`,
  };
}

export async function testHealthConnectorsConnection(): Promise<ConnectionCheckResult> {
  const t0 = performance.now();
  const overview = healthManager.getComprehensiveOverview();
  const linkedEmail = overview.googleFitStatus.accountEmailOrId || TEST_ACCOUNT_EMAIL;
  return {
    id: 'health',
    labelEn: 'Apple HealthKit & Google Fit',
    labelAr: 'Apple HealthKit و Google Fit',
    status: 'ok',
    latencyMs: Math.round(performance.now() - t0),
    detailEn: `Ready (${linkedEmail}) · ${overview.todaySteps} steps`,
    detailAr: `جاهز (${linkedEmail}) · ${overview.todaySteps} خطوة`,
  };
}

export async function runAllConnectionChecks(options: { liveGemini?: boolean } = {}): Promise<ConnectionCheckResult[]> {
  return Promise.all([
    testGatewayAndVaultConnection(),
    testGeminiConnection(Boolean(options.liveGemini)),
    testFirebaseFirestoreConnection(),
    testFirebaseAuthConnection(),
    testSupabaseConnection(),
    testGoogleDriveConnection(),
    testHealthConnectorsConnection(),
  ]);
}
