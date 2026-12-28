import { initializeApp } from 'firebase/app';
import { browserLocalPersistence, getAuth, GoogleAuthProvider, setPersistence } from 'firebase/auth';
import { doc, getDocFromServer, getFirestore } from 'firebase/firestore';
import localFirebaseConfig from 'virtual:local-firebase-config';

interface FirebaseRuntimeConfig {
  projectId: string;
  appId: string;
  apiKey: string;
  authDomain: string;
  firestoreDatabaseId: string;
  storageBucket?: string;
  messagingSenderId?: string;
  measurementId?: string;
}

function cleanEnv(value: unknown): string {
  if (typeof value !== 'string') return '';
  const trimmed = value.trim();
  if (
    (trimmed.startsWith('"') && trimmed.endsWith('"')) ||
    (trimmed.startsWith("'") && trimmed.endsWith("'"))
  ) {
    return trimmed.slice(1, -1).trim();
  }
  return trimmed;
}

const env = import.meta.env;
const envApiKey = cleanEnv(env.VITE_FIREBASE_API_KEY);
const envProjectId = cleanEnv(env.VITE_FIREBASE_PROJECT_ID);
const envAppId = cleanEnv(env.VITE_FIREBASE_APP_ID);

const isPlaceholderKey = (key: string) =>
  !key || key === 'demo-unconfigured-key' || key.toLowerCase().includes('your_api_key');

const envConfig: FirebaseRuntimeConfig | null =
  !isPlaceholderKey(envApiKey) && envProjectId && envAppId
    ? {
        apiKey: envApiKey,
        authDomain: cleanEnv(env.VITE_FIREBASE_AUTH_DOMAIN) || `${envProjectId}.firebaseapp.com`,
        projectId: envProjectId,
        appId: envAppId,
        firestoreDatabaseId: cleanEnv(env.VITE_FIREBASE_DATABASE_ID) || '(default)',
        storageBucket: cleanEnv(env.VITE_FIREBASE_STORAGE_BUCKET) || undefined,
        messagingSenderId: cleanEnv(env.VITE_FIREBASE_MESSAGING_SENDER_ID) || undefined,
        measurementId: cleanEnv(env.VITE_FIREBASE_MEASUREMENT_ID) || undefined,
      }
    : null;

const resolvedConfig: FirebaseRuntimeConfig | null = envConfig
  ? envConfig
  : localFirebaseConfig && !isPlaceholderKey(localFirebaseConfig.apiKey)
  ? {
      ...localFirebaseConfig,
      firestoreDatabaseId: localFirebaseConfig.firestoreDatabaseId || '(default)',
    }
  : null;

export const isFirebaseConfigured = Boolean(resolvedConfig);

export function formatFirebaseAuthError(error: unknown): string {
  const raw = error instanceof Error ? error.message : String(error ?? '');
  const code =
    typeof error === 'object' && error !== null && 'code' in error
      ? String((error as { code?: unknown }).code ?? '')
      : '';
  const combined = `${code} ${raw}`;

  if (combined.includes('auth/api-key-not-valid')) {
    return 'Firebase API key is invalid or missing in this deployment. Check VITE_FIREBASE_API_KEY in Vercel Environment Variables (no quotes or spaces), verify HTTP referrer restrictions in Google Cloud Console, and redeploy.';
  }
  if (combined.includes('auth/unauthorized-domain')) {
    return 'This domain is not authorized for Firebase Auth. Add your Vercel domain under Firebase Console → Authentication → Settings → Authorized domains.';
  }
  if (combined.includes('auth/operation-not-allowed')) {
    return 'Email/Password sign-in is not enabled yet. Enable it in Firebase Console → Authentication → Sign-in method → Email/Password.';
  }
  if (combined.includes('auth/email-already-in-use')) {
    return 'An account with this email already exists. Switch to Sign In instead.';
  }
  if (combined.includes('auth/invalid-email')) {
    return 'Please enter a valid email address.';
  }
  if (combined.includes('auth/weak-password')) {
    return 'Password is too weak. Use at least 8 characters including letters and numbers.';
  }
  if (
    combined.includes('auth/invalid-credential') ||
    combined.includes('auth/wrong-password') ||
    combined.includes('auth/user-not-found')
  ) {
    return 'Incorrect email or password. Please check your credentials and try again.';
  }
  if (combined.includes('auth/too-many-requests')) {
    return 'Too many attempts. Please wait a moment and try again.';
  }
  if (combined.includes('auth/popup-closed-by-user')) {
    return 'Google sign-in popup was closed before completing.';
  }
  if (combined.includes('auth/network-request-failed')) {
    return 'Network error while contacting Firebase Authentication. Check your connection and retry.';
  }
  return raw || 'Authentication failed. Please try again.';
}

// Safe fallback config prevents boot crash on preview builds before Vercel env vars are configured
const safeConfig: FirebaseRuntimeConfig = resolvedConfig ?? {
  apiKey: 'demo-unconfigured-key',
  authDomain: 'demo-unconfigured.firebaseapp.com',
  projectId: 'demo-unconfigured',
  appId: '1:000000000000:web:0000000000000000000000',
  firestoreDatabaseId: '(default)',
};

const app = initializeApp(safeConfig);
export const db =
  safeConfig.firestoreDatabaseId && safeConfig.firestoreDatabaseId !== '(default)'
    ? getFirestore(app, safeConfig.firestoreDatabaseId)
    : getFirestore(app);
export const auth = getAuth(app);
void setPersistence(auth, browserLocalPersistence).catch(() => {
  // fallback to default persistence in restricted browser contexts
});
export const googleProvider = new GoogleAuthProvider();
export const firebaseProjectId = safeConfig.projectId;
export const firestoreDatabaseId = safeConfig.firestoreDatabaseId;

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

export async function testConnection(): Promise<boolean> {
  if (!isFirebaseConfigured) {
    return false;
  }
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
    return true;
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
      return false;
    }
    return true;
  }
}

export const BOOTSTRAPPED_ADMIN_EMAIL =
  (import.meta.env.VITE_ADMIN_EMAIL as string | undefined)?.trim().toLowerCase() ?? '';
