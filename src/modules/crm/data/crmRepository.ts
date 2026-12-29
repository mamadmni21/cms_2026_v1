import { doc, getDoc, serverTimestamp, setDoc } from 'firebase/firestore';
import { auth, db } from '../../../lib/firebase';
import { WMS_LIMITS } from '../../../types/wms';
import { CrmWorkspaceState } from '../domain/types';
import { SEED_CRM_WORKSPACE } from './crmSeedData';

const STORAGE_KEY = 'trixula_crm_workspace_v2';

export function readLocalCrmWorkspace(): CrmWorkspaceState {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return SEED_CRM_WORKSPACE;
    const parsed = JSON.parse(raw) as Partial<CrmWorkspaceState>;
    return {
      ...SEED_CRM_WORKSPACE,
      ...parsed,
      orgId: WMS_LIMITS.ORG_ID,
      stages: parsed.stages?.length ? parsed.stages : SEED_CRM_WORKSPACE.stages,
      customFields: parsed.customFields ?? SEED_CRM_WORKSPACE.customFields,
      accounts: parsed.accounts ?? SEED_CRM_WORKSPACE.accounts,
      contacts: parsed.contacts ?? SEED_CRM_WORKSPACE.contacts,
      deals: parsed.deals ?? SEED_CRM_WORKSPACE.deals,
      activities: parsed.activities ?? SEED_CRM_WORKSPACE.activities,
      tasks: parsed.tasks ?? SEED_CRM_WORKSPACE.tasks,
      documents: parsed.documents ?? SEED_CRM_WORKSPACE.documents,
      automationRules: parsed.automationRules ?? SEED_CRM_WORKSPACE.automationRules,
      emailTemplates: parsed.emailTemplates ?? SEED_CRM_WORKSPACE.emailTemplates,
      integrations: {
        ...SEED_CRM_WORKSPACE.integrations,
        ...(parsed.integrations ?? {}),
      },
      auditLog: parsed.auditLog ?? SEED_CRM_WORKSPACE.auditLog,
    };
  } catch {
    return SEED_CRM_WORKSPACE;
  }
}

export function writeLocalCrmWorkspace(state: CrmWorkspaceState): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Strip embedded document blobs if browser quota is reached
    const compact: CrmWorkspaceState = {
      ...state,
      documents: state.documents.map((d) => ({ ...d, dataUrl: '' })),
    };
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(compact));
    } catch {
      // ignore
    }
  }
}

export async function fetchCrmWorkspaceFromFirestore(): Promise<CrmWorkspaceState | null> {
  if (!auth.currentUser) return null;
  const snap = await getDoc(doc(db, 'crmState', 'workspace'));
  if (!snap.exists()) return null;
  const data = snap.data();
  if (typeof data?.payloadJson !== 'string') return null;
  try {
    const parsed = JSON.parse(data.payloadJson) as Partial<CrmWorkspaceState>;
    return {
      ...SEED_CRM_WORKSPACE,
      ...parsed,
      orgId: WMS_LIMITS.ORG_ID,
      integrations: {
        ...SEED_CRM_WORKSPACE.integrations,
        ...(parsed.integrations ?? {}),
      },
    };
  } catch {
    return null;
  }
}

export async function saveCrmWorkspaceToFirestore(
  state: CrmWorkspaceState
): Promise<{ synced: boolean; reason?: string }> {
  const uid = auth.currentUser?.uid;
  if (!uid || !auth.currentUser?.emailVerified) {
    return { synced: false, reason: 'unverified-or-signed-out' };
  }
  if (typeof navigator !== 'undefined' && !navigator.onLine) {
    return { synced: false, reason: 'offline' };
  }

  let json = JSON.stringify(state);
  if (json.length > 750_000) {
    const compact: CrmWorkspaceState = {
      ...state,
      documents: state.documents.map((d) => ({ ...d, dataUrl: '' })),
      auditLog: state.auditLog.slice(0, 150),
    };
    json = JSON.stringify(compact);
  }

  await setDoc(doc(db, 'crmState', 'workspace'), {
    orgId: WMS_LIMITS.ORG_ID,
    payloadJson: json,
    updatedAt: serverTimestamp(),
    updatedBy: uid,
  });

  return { synced: true };
}
