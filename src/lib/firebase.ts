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

const env = import.meta.env;

const envConfig: FirebaseRuntimeConfig | null =
  env.VITE_FIREBASE_API_KEY && env.VITE_FIREBASE_PROJECT_ID && env.VITE_FIREBASE_APP_ID
    ? {
        apiKey: String(env.VITE_FIREBASE_API_KEY).trim(),
        authDomain:
          String(env.VITE_FIREBASE_AUTH_DOMAIN || '').trim() ||
          `${String(env.VITE_FIREBASE_PROJECT_ID).trim()}.firebaseapp.com`,
        projectId: String(env.VITE_FIREBASE_PROJECT_ID).trim(),
        appId: String(env.VITE_FIREBASE_APP_ID).trim(),
        firestoreDatabaseId: String(env.VITE_FIREBASE_DATABASE_ID || '(default)').trim(),
        storageBucket: String(env.VITE_FIREBASE_STORAGE_BUCKET || '').trim() || undefined,
        messagingSenderId: String(env.VITE_FIREBASE_MESSAGING_SENDER_ID || '').trim() || undefined,
        measurementId: String(env.VITE_FIREBASE_MEASUREMENT_ID || '').trim() || undefined,
      }
    : null;

const resolvedConfig: FirebaseRuntimeConfig | null = envConfig
  ? envConfig
  : localFirebaseConfig
  ? {
      ...localFirebaseConfig,
      firestoreDatabaseId: localFirebaseConfig.firestoreDatabaseId || '(default)',
    }
  : null;

export const isFirebaseConfigured = Boolean(resolvedConfig);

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
