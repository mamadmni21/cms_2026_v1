import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import {
  MaterialRequest,
  MovementType,
  PartAsset,
  PartRecord,
  RequestAttachment,
  RequestLineItem,
  RequestStatus,
  UserProfile,
  WMS_LIMITS,
} from '../types/wms';
import { auth, BOOTSTRAPPED_ADMIN_EMAIL, db, handleFirestoreError, OperationType } from './firebase';

const toIso = (value: unknown): string => {
  if (value instanceof Timestamp) return value.toDate().toISOString();
  if (typeof value === 'string' && value.length > 0) return value;
  return new Date().toISOString();
};

const safeId = (raw: string): string =>
  raw
    .trim()
    .replace(/[^a-zA-Z0-9_-]/g, '_')
    .slice(0, 128);

// ---- Admin Check ----
export async function checkIsAdminUser(uid: string, email: string | null | undefined, emailVerified: boolean): Promise<boolean> {
  if (
    emailVerified &&
    BOOTSTRAPPED_ADMIN_EMAIL &&
    email?.toLowerCase() === BOOTSTRAPPED_ADMIN_EMAIL
  ) {
    return true;
  }
  if (!uid) return false;
  try {
    const snap = await getDoc(doc(db, 'admins', uid));
    return snap.exists();
  } catch {
    return false;
  }
}

// ---- Seed Meta & One-Time Catalog Seed ----
export async function fetchSeedStatus(): Promise<boolean> {
  const path = 'appMeta/seedStatus';
  try {
    const snap = await getDoc(doc(db, 'appMeta', 'seedStatus'));
    return snap.exists() && snap.data()?.seeded === true;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function seedPartsToFirestore(parts: PartRecord[]): Promise<void> {
  const uid = auth.currentUser?.uid;
  if (!uid) throw new Error('Sign in required to seed Firestore.');

  const batch = writeBatch(db);
  for (const part of parts) {
    const partId = safeId(part.itemCode);
    batch.set(doc(db, 'parts', partId), {
      orgId: WMS_LIMITS.ORG_ID,
      itemCode: part.itemCode.slice(0, WMS_LIMITS.ITEM_CODE_MAX),
      itemName: part.itemName.slice(0, WMS_LIMITS.ITEM_NAME_MAX),
      mainLevel: part.mainLevel.slice(0, WMS_LIMITS.MAIN_LEVEL_MAX),
      level1: part.level1.slice(0, WMS_LIMITS.LEVEL_MAX),
      level2: part.level2.slice(0, WMS_LIMITS.LEVEL_MAX),
      level3: part.level3.slice(0, WMS_LIMITS.LEVEL_MAX),
      colors: part.colors.slice(0, WMS_LIMITS.COLORS_MAX),
      unit: part.unit.slice(0, WMS_LIMITS.UNIT_MAX),
      currentStock: Math.max(0, Math.min(WMS_LIMITS.MAX_STOCK, Number(part.currentStock) || 0)),
      minStock: Math.max(0, Math.min(WMS_LIMITS.MAX_STOCK, Number(part.minStock) || 0)),
      defaultLocation: part.defaultLocation.slice(0, WMS_LIMITS.LOCATION_MAX),
      defaultFactory: part.defaultFactory.slice(0, WMS_LIMITS.FACTORY_MAX),
      hasPhoto: Boolean(part.hasPhoto),
      iconKey: part.iconKey.slice(0, 40),
      updatedAt: serverTimestamp(),
      updatedBy: uid,
    });
  }

  batch.set(doc(db, 'appMeta', 'seedStatus'), {
    seeded: true,
    count: parts.length,
    seededBy: uid,
    seededAt: serverTimestamp(),
  });

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'parts');
  }
}

// ---- Parts Catalog ----
export async function fetchPartsFromFirestore(): Promise<PartRecord[]> {
  const path = 'parts';
  try {
    const q = query(
      collection(db, path),
      where('orgId', '==', WMS_LIMITS.ORG_ID),
      limit(150)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        orgId: WMS_LIMITS.ORG_ID,
        itemCode: String(data.itemCode ?? d.id),
        itemName: String(data.itemName ?? ''),
        mainLevel: String(data.mainLevel ?? ''),
        level1: String(data.level1 ?? ''),
        level2: String(data.level2 ?? ''),
        level3: String(data.level3 ?? ''),
        colors: Array.isArray(data.colors) ? data.colors.map(String) : ['ANY'],
        unit: String(data.unit ?? 'PC'),
        currentStock: Number(data.currentStock ?? 0),
        minStock: Number(data.minStock ?? 0),
        defaultLocation: String(data.defaultLocation ?? 'CENTRAL WH'),
        defaultFactory: String(data.defaultFactory ?? 'I-GA1'),
        hasPhoto: Boolean(data.hasPhoto),
        iconKey: String(data.iconKey ?? 'generic'),
        updatedAt: toIso(data.updatedAt),
        updatedBy: String(data.updatedBy ?? ''),
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function createPartInFirestore(part: PartRecord): Promise<void> {
  const uid = auth.currentUser?.uid;
  if (!uid) throw new Error('Sign in required.');
  const partId = safeId(part.itemCode);
  const path = `parts/${partId}`;
  try {
    await setDoc(doc(db, 'parts', partId), {
      orgId: WMS_LIMITS.ORG_ID,
      itemCode: part.itemCode.trim().toUpperCase().slice(0, WMS_LIMITS.ITEM_CODE_MAX),
      itemName: part.itemName.trim().slice(0, WMS_LIMITS.ITEM_NAME_MAX),
      mainLevel: part.mainLevel.trim().toUpperCase().slice(0, WMS_LIMITS.MAIN_LEVEL_MAX),
      level1: part.level1.trim().toUpperCase().slice(0, WMS_LIMITS.LEVEL_MAX),
      level2: part.level2.trim().toUpperCase().slice(0, WMS_LIMITS.LEVEL_MAX),
      level3: part.level3.trim().toUpperCase().slice(0, WMS_LIMITS.LEVEL_MAX),
      colors: part.colors.slice(0, WMS_LIMITS.COLORS_MAX),
      unit: part.unit.trim().toUpperCase().slice(0, WMS_LIMITS.UNIT_MAX),
      currentStock: Math.max(0, Math.min(WMS_LIMITS.MAX_STOCK, Number(part.currentStock) || 0)),
      minStock: Math.max(0, Math.min(WMS_LIMITS.MAX_STOCK, Number(part.minStock) || 0)),
      defaultLocation: part.defaultLocation.trim().slice(0, WMS_LIMITS.LOCATION_MAX),
      defaultFactory: part.defaultFactory.trim().slice(0, WMS_LIMITS.FACTORY_MAX),
      hasPhoto: Boolean(part.hasPhoto),
      iconKey: part.iconKey.slice(0, 40),
      updatedAt: serverTimestamp(),
      updatedBy: uid,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function adjustPartStockInFirestore(
  part: PartRecord,
  newStock: number,
  type: MovementType,
  note: string,
  actorName: string
): Promise<void> {
  const uid = auth.currentUser?.uid;
  if (!uid) throw new Error('Sign in required.');
  const partId = safeId(part.id);
  const clampedNew = Math.max(0, Math.min(WMS_LIMITS.MAX_STOCK, newStock));
  const delta = clampedNew - part.currentStock;
  const movementId = safeId(`MOV-${Date.now()}-${part.itemCode}`);

  const batch = writeBatch(db);
  batch.update(doc(db, 'parts', partId), {
    currentStock: clampedNew,
    updatedAt: serverTimestamp(),
    updatedBy: uid,
  });
  batch.set(doc(db, 'stockMovements', movementId), {
    partId,
    itemCode: part.itemCode.slice(0, WMS_LIMITS.ITEM_CODE_MAX),
    type,
    quantityDelta: delta,
    previousStock: part.currentStock,
    newStock: clampedNew,
    note: note.slice(0, 240),
    actorUid: uid,
    actorName: actorName.slice(0, 120),
    createdAt: serverTimestamp(),
  });

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `parts/${partId}`);
  }
}

export async function deletePartFromFirestore(partId: string): Promise<void> {
  const cleanId = safeId(partId);
  try {
    await deleteDoc(doc(db, 'parts', cleanId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `parts/${cleanId}`);
  }
}

// ---- Part Photo Assets ----
export async function fetchPartAssetsFromFirestore(): Promise<Record<string, PartAsset>> {
  const path = 'partAssets';
  try {
    const q = query(
      collection(db, path),
      where('orgId', '==', WMS_LIMITS.ORG_ID),
      limit(150)
    );
    const snap = await getDocs(q);
    const map: Record<string, PartAsset> = {};
    snap.docs.forEach((d) => {
      const data = d.data();
      map[d.id] = {
        orgId: WMS_LIMITS.ORG_ID,
        partId: String(data.partId ?? d.id),
        itemCode: String(data.itemCode ?? ''),
        fileName: String(data.fileName ?? ''),
        mimeType: data.mimeType as PartAsset['mimeType'],
        dataUrl: String(data.dataUrl ?? ''),
        sizeBytes: Number(data.sizeBytes ?? 0),
        uploadedBy: String(data.uploadedBy ?? ''),
        uploadedAt: toIso(data.uploadedAt),
      };
    });
    return map;
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function savePartAssetToFirestore(
  part: PartRecord,
  asset: { fileName: string; mimeType: 'image/jpeg' | 'image/png' | 'image/webp'; dataUrl: string; sizeBytes: number },
  isAdmin: boolean
): Promise<PartAsset> {
  const uid = auth.currentUser?.uid;
  if (!uid) throw new Error('Sign in required.');
  const partId = safeId(part.id);
  const path = `partAssets/${partId}`;
  try {
    await setDoc(doc(db, 'partAssets', partId), {
      orgId: WMS_LIMITS.ORG_ID,
      partId,
      itemCode: part.itemCode.slice(0, WMS_LIMITS.ITEM_CODE_MAX),
      fileName: asset.fileName.slice(0, 140),
      mimeType: asset.mimeType,
      dataUrl: asset.dataUrl,
      sizeBytes: asset.sizeBytes,
      uploadedBy: uid,
      uploadedAt: serverTimestamp(),
    });
    if (isAdmin && !part.hasPhoto) {
      await updateDoc(doc(db, 'parts', partId), {
        hasPhoto: true,
        updatedAt: serverTimestamp(),
        updatedBy: uid,
      });
    }
    return {
      orgId: WMS_LIMITS.ORG_ID,
      partId,
      itemCode: part.itemCode,
      fileName: asset.fileName,
      mimeType: asset.mimeType,
      dataUrl: asset.dataUrl,
      sizeBytes: asset.sizeBytes,
      uploadedBy: uid,
      uploadedAt: new Date().toISOString(),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

// ---- Material Requests ----
export async function fetchRequestsFromFirestore(isAdmin: boolean): Promise<MaterialRequest[]> {
  const uid = auth.currentUser?.uid;
  if (!uid) return [];
  const path = 'requests';
  try {
    const q = isAdmin
      ? query(collection(db, path), orderBy('createdAt', 'desc'), limit(50))
      : query(
          collection(db, path),
          where('requesterUid', '==', uid),
          orderBy('createdAt', 'desc'),
          limit(50)
        );
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        requestId: String(data.requestId ?? d.id),
        requesterUid: String(data.requesterUid ?? ''),
        requesterEmail: String(data.requesterEmail ?? ''),
        requesterHrmid: String(data.requesterHrmid ?? ''),
        requesterName: String(data.requesterName ?? ''),
        requesterDept: String(data.requesterDept ?? ''),
        warehouseLocation: String(data.warehouseLocation ?? ''),
        factoryArea: String(data.factoryArea ?? ''),
        totalItems: Number(data.totalItems ?? 0),
        totalQuantity: Number(data.totalQuantity ?? 0),
        status: (data.status as RequestStatus) ?? 'Pending',
        notes: String(data.notes ?? ''),
        dateKey: String(data.dateKey ?? ''),
        createdAt: toIso(data.createdAt),
        updatedAt: toIso(data.updatedAt),
        items: [],
        files: [],
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function fetchRequestDetailsFromFirestore(
  requestId: string
): Promise<{ items: RequestLineItem[]; files: RequestAttachment[] }> {
  const cleanId = safeId(requestId);
  try {
    const [itemsSnap, filesSnap] = await Promise.all([
      getDocs(query(collection(db, 'requests', cleanId, 'items'), limit(100))),
      getDocs(query(collection(db, 'requests', cleanId, 'files'), limit(20))),
    ]);

    const items: RequestLineItem[] = itemsSnap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        partId: String(data.partId ?? ''),
        itemCode: String(data.itemCode ?? ''),
        itemName: String(data.itemName ?? ''),
        itemColor: String(data.itemColor ?? ''),
        quantity: Number(data.quantity ?? 0),
        unit: String(data.unit ?? 'PC'),
        reason: String(data.reason ?? ''),
        factoryArea: String(data.factoryArea ?? ''),
        warehouseLocation: String(data.warehouseLocation ?? ''),
      };
    });

    const files: RequestAttachment[] = filesSnap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        fileName: String(data.fileName ?? ''),
        mimeType: data.mimeType as RequestAttachment['mimeType'],
        dataUrl: String(data.dataUrl ?? ''),
        sizeBytes: Number(data.sizeBytes ?? 0),
        uploadedBy: String(data.uploadedBy ?? ''),
        uploadedAt: toIso(data.uploadedAt),
      };
    });

    return { items, files };
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, `requests/${cleanId}`);
  }
}

export async function submitMaterialRequestToFirestore(
  request: MaterialRequest,
  partsSnapshot: PartRecord[]
): Promise<void> {
  const uid = auth.currentUser?.uid;
  if (!uid) throw new Error('Sign in required.');
  const reqId = safeId(request.requestId);
  const batch = writeBatch(db);

  batch.set(doc(db, 'requests', reqId), {
    requestId: reqId,
    requesterUid: uid,
    requesterEmail: (auth.currentUser?.email ?? '').slice(0, 160),
    requesterHrmid: request.requesterHrmid.slice(0, 40),
    requesterName: request.requesterName.slice(0, 120),
    requesterDept: request.requesterDept.slice(0, 80),
    warehouseLocation: request.warehouseLocation.slice(0, 100),
    factoryArea: request.factoryArea.slice(0, 60),
    totalItems: request.items.length,
    totalQuantity: request.totalQuantity,
    status: 'Pending',
    notes: request.notes.slice(0, WMS_LIMITS.NOTES_MAX),
    dateKey: request.dateKey.slice(0, 16),
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  // Aggregate deduction per partId to safely update stock once per part
  const deductionByPart = new Map<string, number>();
  request.items.forEach((item, idx) => {
    const itemId = safeId(`item-${idx + 1}`);
    batch.set(doc(db, 'requests', reqId, 'items', itemId), {
      partId: safeId(item.partId),
      itemCode: item.itemCode.slice(0, WMS_LIMITS.ITEM_CODE_MAX),
      itemName: item.itemName.slice(0, WMS_LIMITS.ITEM_NAME_MAX),
      itemColor: item.itemColor.slice(0, 40),
      quantity: item.quantity,
      unit: item.unit.slice(0, WMS_LIMITS.UNIT_MAX),
      reason: item.reason.slice(0, WMS_LIMITS.REASON_MAX),
      factoryArea: item.factoryArea.slice(0, 60),
      warehouseLocation: item.warehouseLocation.slice(0, 100),
    });
    deductionByPart.set(item.partId, (deductionByPart.get(item.partId) ?? 0) + item.quantity);
  });

  for (const [partId, qty] of deductionByPart.entries()) {
    const found = partsSnapshot.find((p) => p.id === partId);
    if (!found) continue;
    const cleanPartId = safeId(partId);
    const nextStock = Math.max(0, found.currentStock - qty);
    if (nextStock < found.currentStock) {
      batch.update(doc(db, 'parts', cleanPartId), {
        currentStock: nextStock,
        updatedAt: serverTimestamp(),
        updatedBy: uid,
      });
      const movId = safeId(`MOV-${Date.now()}-${cleanPartId}`);
      batch.set(doc(db, 'stockMovements', movId), {
        partId: cleanPartId,
        itemCode: found.itemCode.slice(0, WMS_LIMITS.ITEM_CODE_MAX),
        type: 'REQUEST',
        quantityDelta: nextStock - found.currentStock,
        previousStock: found.currentStock,
        newStock: nextStock,
        note: `Request ${reqId}`.slice(0, 240),
        actorUid: uid,
        actorName: request.requesterName.slice(0, 120),
        createdAt: serverTimestamp(),
      });
    }
  }

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `requests/${reqId}`);
  }
}

export async function updateRequestStatusInFirestore(
  requestId: string,
  status: RequestStatus,
  notes: string
): Promise<void> {
  const cleanId = safeId(requestId);
  try {
    await updateDoc(doc(db, 'requests', cleanId), {
      status,
      notes: notes.slice(0, WMS_LIMITS.NOTES_MAX),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `requests/${cleanId}`);
  }
}

export async function uploadRequestFileToFirestore(
  requestId: string,
  file: {
    fileName: string;
    mimeType: RequestAttachment['mimeType'];
    dataUrl: string;
    sizeBytes: number;
  }
): Promise<RequestAttachment> {
  const uid = auth.currentUser?.uid;
  if (!uid) throw new Error('Sign in required.');
  const cleanReqId = safeId(requestId);
  const fileId = safeId(`file-${Date.now()}`);
  const path = `requests/${cleanReqId}/files/${fileId}`;
  try {
    await setDoc(doc(db, 'requests', cleanReqId, 'files', fileId), {
      fileName: file.fileName.slice(0, 140),
      mimeType: file.mimeType,
      dataUrl: file.dataUrl,
      sizeBytes: file.sizeBytes,
      uploadedBy: uid,
      uploadedAt: serverTimestamp(),
    });
    return {
      id: fileId,
      fileName: file.fileName,
      mimeType: file.mimeType,
      dataUrl: file.dataUrl,
      sizeBytes: file.sizeBytes,
      uploadedBy: uid,
      uploadedAt: new Date().toISOString(),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

// ---- Private User Profile ----
export async function fetchUserProfileFromFirestore(uid: string): Promise<UserProfile | null> {
  const cleanUid = safeId(uid);
  const path = `users/${cleanUid}/profile/info`;
  try {
    const snap = await getDoc(doc(db, 'users', cleanUid, 'profile', 'info'));
    if (!snap.exists()) return null;
    const data = snap.data();
    return {
      uid: String(data.uid ?? cleanUid),
      hrmid: String(data.hrmid ?? ''),
      fullName: String(data.fullName ?? ''),
      department: String(data.department ?? ''),
      photoDataUrl: String(data.photoDataUrl ?? ''),
      updatedAt: toIso(data.updatedAt),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function saveUserProfileToFirestore(profile: UserProfile): Promise<void> {
  const uid = auth.currentUser?.uid;
  if (!uid) throw new Error('Sign in required.');
  const cleanUid = safeId(uid);
  const path = `users/${cleanUid}/profile/info`;
  try {
    await setDoc(doc(db, 'users', cleanUid, 'profile', 'info'), {
      uid: cleanUid,
      hrmid: profile.hrmid.trim().slice(0, 40),
      fullName: profile.fullName.trim().slice(0, 120),
      department: profile.department.trim().slice(0, 80),
      photoDataUrl: profile.photoDataUrl.slice(0, 180000),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}
