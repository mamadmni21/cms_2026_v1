import { doc, getDoc, serverTimestamp, setDoc } from 'firebase/firestore';
import { auth, db } from '../../../lib/firebase';
import { WMS_LIMITS } from '../../../types/wms';
import { HrmWorkspaceState, OfflineMutation } from '../domain/types';
import { SEED_HRM_WORKSPACE } from './hrmSeedData';

const WORKSPACE_STORAGE_KEY = 'ptstn_hrm_workspace_v2';
const QUEUE_STORAGE_KEY = 'ptstn_hrm_offline_queue_v2';

export function readLocalHrmWorkspace(): HrmWorkspaceState {
  try {
    const raw = window.localStorage.getItem(WORKSPACE_STORAGE_KEY);
    if (!raw) return SEED_HRM_WORKSPACE;
    const parsed = JSON.parse(raw) as Partial<HrmWorkspaceState>;
    return {
      ...SEED_HRM_WORKSPACE,
      ...parsed,
      orgId: WMS_LIMITS.ORG_ID,
      contracts: parsed.contracts ?? SEED_HRM_WORKSPACE.contracts,
      attendanceMeta: parsed.attendanceMeta ?? {},
      leaveRequests: parsed.leaveRequests ?? SEED_HRM_WORKSPACE.leaveRequests,
      reimbursements: parsed.reimbursements ?? SEED_HRM_WORKSPACE.reimbursements,
      payrollSettings: parsed.payrollSettings ?? SEED_HRM_WORKSPACE.payrollSettings,
      okrs: parsed.okrs ?? SEED_HRM_WORKSPACE.okrs,
      jobs: parsed.jobs ?? SEED_HRM_WORKSPACE.jobs,
      candidates: parsed.candidates ?? SEED_HRM_WORKSPACE.candidates,
      onboardingTasks: parsed.onboardingTasks ?? SEED_HRM_WORKSPACE.onboardingTasks,
      courses: parsed.courses ?? SEED_HRM_WORKSPACE.courses,
    };
  } catch {
    return SEED_HRM_WORKSPACE;
  }
}

export function writeLocalHrmWorkspace(state: HrmWorkspaceState): void {
  try {
    window.localStorage.setItem(WORKSPACE_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Strip embedded receipt/selfie blobs if localStorage quota is hit
    const stripped: HrmWorkspaceState = {
      ...state,
      reimbursements: state.reimbursements.map((r) => ({ ...r, receiptDataUrl: '' })),
      attendanceMeta: Object.fromEntries(
        Object.entries(state.attendanceMeta).map(([k, v]) => [k, { ...v, selfieDataUrl: '' }])
      ),
    };
    try {
      window.localStorage.setItem(WORKSPACE_STORAGE_KEY, JSON.stringify(stripped));
    } catch {
      // ignore
    }
  }
}

export function readOfflineQueue(): OfflineMutation[] {
  try {
    const raw = window.localStorage.getItem(QUEUE_STORAGE_KEY);
    if (!raw) return [];
    return JSON.parse(raw) as OfflineMutation[];
  } catch {
    return [];
  }
}

export function writeOfflineQueue(queue: OfflineMutation[]): void {
  try {
    window.localStorage.setItem(QUEUE_STORAGE_KEY, JSON.stringify(queue.slice(0, 100)));
  } catch {
    // ignore
  }
}

export function enqueueOfflineMutation(
  existing: OfflineMutation[],
  mutation: Omit<OfflineMutation, 'status' | 'createdAt'>
): OfflineMutation[] {
  // Enforce idempotencyKey deduplication
  if (existing.some((m) => m.idempotencyKey === mutation.idempotencyKey)) {
    return existing;
  }
  const next: OfflineMutation[] = [
    {
      ...mutation,
      createdAt: new Date().toISOString(),
      status: 'queued',
    },
    ...existing,
  ];
  writeOfflineQueue(next);
  return next;
}

export async function fetchHrmWorkspaceFromFirestore(): Promise<HrmWorkspaceState | null> {
  if (!auth.currentUser) return null;
  const snap = await getDoc(doc(db, 'hrmState', 'workspace'));
  if (!snap.exists()) return null;
  const data = snap.data();
  if (!data?.payloadJson || typeof data.payloadJson !== 'string') return null;
  try {
    const parsed = JSON.parse(data.payloadJson) as HrmWorkspaceState;
    return {
      ...SEED_HRM_WORKSPACE,
      ...parsed,
      orgId: WMS_LIMITS.ORG_ID,
    };
  } catch {
    return null;
  }
}

export async function saveHrmWorkspaceToFirestore(
  state: HrmWorkspaceState
): Promise<{ synced: boolean; reason?: string }> {
  const uid = auth.currentUser?.uid;
  if (!uid) return { synced: false, reason: 'not-signed-in' };
  if (typeof navigator !== 'undefined' && !navigator.onLine) {
    return { synced: false, reason: 'offline' };
  }

  let json = JSON.stringify(state);
  // Keep Firestore document comfortably below the 1 MiB ceiling by stripping large inline images if needed
  if (json.length > 750_000) {
    const compact: HrmWorkspaceState = {
      ...state,
      reimbursements: state.reimbursements.map((r) => ({ ...r, receiptDataUrl: '' })),
      attendanceMeta: Object.fromEntries(
        Object.entries(state.attendanceMeta).map(([k, v]) => [k, { ...v, selfieDataUrl: '' }])
      ),
    };
    json = JSON.stringify(compact);
  }

  await setDoc(doc(db, 'hrmState', 'workspace'), {
    orgId: WMS_LIMITS.ORG_ID,
    payloadJson: json,
    updatedAt: serverTimestamp(),
    updatedBy: uid,
  });

  return { synced: true };
}
