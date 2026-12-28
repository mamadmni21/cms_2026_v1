import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  where,
  writeBatch,
} from 'firebase/firestore';
import {
  CrmLead,
  CrmStage,
  EmployeeStatus,
  ErpOrder,
  ErpOrderStatus,
  ErpOrderType,
  HrmAttendanceRecord,
  HrmEmployee,
  MesStatus,
  MesWorkOrder,
  RackStatus,
  WMS_LIMITS,
} from '../types/wms';
import { auth, db, handleFirestoreError, OperationType } from './firebase';

const toIso = (val: unknown): string => {
  if (val instanceof Timestamp) return val.toDate().toISOString();
  if (typeof val === 'string' && val.length > 0) return val;
  return new Date().toISOString();
};

const safeId = (raw: string): string =>
  raw
    .trim()
    .replace(/[^a-zA-Z0-9_-]/g, '_')
    .slice(0, 128);

// ---- WMS Rack Layout Persistence ----
export async function fetchRackMapFromFirestore(): Promise<Record<string, RackStatus> | null> {
  const path = 'wmsRacks/layout';
  try {
    const snap = await getDoc(doc(db, 'wmsRacks', 'layout'));
    if (!snap.exists()) return null;
    const data = snap.data();
    if (data?.slots && typeof data.slots === 'object') {
      return data.slots as Record<string, RackStatus>;
    }
    return null;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function saveRackMapToFirestore(rackMap: Record<string, RackStatus>): Promise<void> {
  const uid = auth.currentUser?.uid;
  if (!uid) return;
  const path = 'wmsRacks/layout';
  try {
    await setDoc(doc(db, 'wmsRacks', 'layout'), {
      orgId: WMS_LIMITS.ORG_ID,
      slots: rackMap,
      updatedAt: serverTimestamp(),
      updatedBy: uid,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

// ---- HRM: Employees & Attendance ----
export async function fetchEmployeesFromFirestore(): Promise<HrmEmployee[]> {
  const path = 'hrmEmployees';
  try {
    const q = query(collection(db, path), where('orgId', '==', WMS_LIMITS.ORG_ID), limit(150));
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        orgId: WMS_LIMITS.ORG_ID,
        hrmid: String(data.hrmid ?? ''),
        fullName: String(data.fullName ?? ''),
        department: String(data.department ?? ''),
        position: String(data.position ?? ''),
        shift: (data.shift as HrmEmployee['shift']) ?? 'Office',
        status: (data.status as EmployeeStatus) ?? 'Active',
        updatedAt: toIso(data.updatedAt),
        updatedBy: String(data.updatedBy ?? ''),
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function saveEmployeeToFirestore(emp: HrmEmployee): Promise<void> {
  const uid = auth.currentUser?.uid;
  if (!uid) throw new Error('Sign in required.');
  const id = safeId(emp.id || emp.hrmid);
  try {
    await setDoc(doc(db, 'hrmEmployees', id), {
      orgId: WMS_LIMITS.ORG_ID,
      hrmid: emp.hrmid.trim().slice(0, 40),
      fullName: emp.fullName.trim().slice(0, 120),
      department: emp.department.trim().slice(0, 80),
      position: emp.position.trim().slice(0, 80),
      shift: emp.shift,
      status: emp.status,
      updatedAt: serverTimestamp(),
      updatedBy: uid,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `hrmEmployees/${id}`);
  }
}

export async function deleteEmployeeFromFirestore(id: string): Promise<void> {
  const cleanId = safeId(id);
  try {
    await deleteDoc(doc(db, 'hrmEmployees', cleanId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `hrmEmployees/${cleanId}`);
  }
}

export async function fetchAttendanceFromFirestore(): Promise<HrmAttendanceRecord[]> {
  const path = 'hrmAttendance';
  try {
    const q = query(collection(db, path), where('orgId', '==', WMS_LIMITS.ORG_ID), limit(150));
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        orgId: WMS_LIMITS.ORG_ID,
        employeeId: String(data.employeeId ?? ''),
        hrmid: String(data.hrmid ?? ''),
        employeeName: String(data.employeeName ?? ''),
        department: String(data.department ?? ''),
        dateKey: String(data.dateKey ?? ''),
        checkInTime: String(data.checkInTime ?? ''),
        checkOutTime: String(data.checkOutTime ?? ''),
        status: (data.status as HrmAttendanceRecord['status']) ?? 'Present',
        createdBy: String(data.createdBy ?? ''),
        updatedAt: toIso(data.updatedAt),
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function saveAttendanceToFirestore(rec: HrmAttendanceRecord): Promise<void> {
  const uid = auth.currentUser?.uid;
  if (!uid) throw new Error('Sign in required.');
  const id = safeId(rec.id);
  try {
    await setDoc(doc(db, 'hrmAttendance', id), {
      orgId: WMS_LIMITS.ORG_ID,
      employeeId: safeId(rec.employeeId),
      hrmid: rec.hrmid.slice(0, 40),
      employeeName: rec.employeeName.slice(0, 120),
      department: rec.department.slice(0, 80),
      dateKey: rec.dateKey.slice(0, 16),
      checkInTime: rec.checkInTime.slice(0, 16),
      checkOutTime: rec.checkOutTime.slice(0, 16),
      status: rec.status,
      createdBy: uid,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `hrmAttendance/${id}`);
  }
}

// ---- CRM: Leads & Deals ----
export async function fetchCrmLeadsFromFirestore(): Promise<CrmLead[]> {
  const path = 'crmLeads';
  try {
    const q = query(collection(db, path), where('orgId', '==', WMS_LIMITS.ORG_ID), limit(150));
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        orgId: WMS_LIMITS.ORG_ID,
        company: String(data.company ?? ''),
        contactName: String(data.contactName ?? ''),
        sector: String(data.sector ?? ''),
        dealValue: Number(data.dealValue ?? 0),
        stage: (data.stage as CrmStage) ?? 'New',
        ownerName: String(data.ownerName ?? ''),
        notes: String(data.notes ?? ''),
        updatedAt: toIso(data.updatedAt),
        updatedBy: String(data.updatedBy ?? ''),
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function saveCrmLeadToFirestore(lead: CrmLead): Promise<void> {
  const uid = auth.currentUser?.uid;
  if (!uid) throw new Error('Sign in required.');
  const id = safeId(lead.id);
  try {
    await setDoc(doc(db, 'crmLeads', id), {
      orgId: WMS_LIMITS.ORG_ID,
      company: lead.company.trim().slice(0, 140),
      contactName: lead.contactName.trim().slice(0, 120),
      sector: lead.sector.trim().slice(0, 80),
      dealValue: Math.max(0, Number(lead.dealValue) || 0),
      stage: lead.stage,
      ownerName: lead.ownerName.trim().slice(0, 120),
      notes: lead.notes.trim().slice(0, 400),
      updatedAt: serverTimestamp(),
      updatedBy: uid,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `crmLeads/${id}`);
  }
}

export async function deleteCrmLeadFromFirestore(id: string): Promise<void> {
  const cleanId = safeId(id);
  try {
    await deleteDoc(doc(db, 'crmLeads', cleanId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `crmLeads/${cleanId}`);
  }
}

// ---- ERP: Purchase & Sales Orders ----
export async function fetchErpOrdersFromFirestore(): Promise<ErpOrder[]> {
  const path = 'erpOrders';
  try {
    const q = query(collection(db, path), where('orgId', '==', WMS_LIMITS.ORG_ID), limit(150));
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        orgId: WMS_LIMITS.ORG_ID,
        orderNumber: String(data.orderNumber ?? d.id),
        type: (data.type as ErpOrderType) ?? 'PO',
        counterparty: String(data.counterparty ?? ''),
        category: String(data.category ?? ''),
        amount: Number(data.amount ?? 0),
        status: (data.status as ErpOrderStatus) ?? 'Draft',
        dueDate: String(data.dueDate ?? ''),
        notes: String(data.notes ?? ''),
        updatedAt: toIso(data.updatedAt),
        updatedBy: String(data.updatedBy ?? ''),
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function saveErpOrderToFirestore(order: ErpOrder): Promise<void> {
  const uid = auth.currentUser?.uid;
  if (!uid) throw new Error('Sign in required.');
  const id = safeId(order.id || order.orderNumber);
  try {
    await setDoc(doc(db, 'erpOrders', id), {
      orgId: WMS_LIMITS.ORG_ID,
      orderNumber: order.orderNumber.trim().slice(0, 60),
      type: order.type,
      counterparty: order.counterparty.trim().slice(0, 140),
      category: order.category.trim().slice(0, 80),
      amount: Math.max(0, Number(order.amount) || 0),
      status: order.status,
      dueDate: order.dueDate.slice(0, 20),
      notes: order.notes.trim().slice(0, 400),
      updatedAt: serverTimestamp(),
      updatedBy: uid,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `erpOrders/${id}`);
  }
}

export async function deleteErpOrderFromFirestore(id: string): Promise<void> {
  const cleanId = safeId(id);
  try {
    await deleteDoc(doc(db, 'erpOrders', cleanId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `erpOrders/${cleanId}`);
  }
}

// ---- MES: Shop-Floor Work Orders ----
export async function fetchMesWorkOrdersFromFirestore(): Promise<MesWorkOrder[]> {
  const path = 'mesWorkOrders';
  try {
    const q = query(collection(db, path), where('orgId', '==', WMS_LIMITS.ORG_ID), limit(150));
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        orgId: WMS_LIMITS.ORG_ID,
        woNumber: String(data.woNumber ?? d.id),
        productName: String(data.productName ?? ''),
        lineName: String(data.lineName ?? ''),
        operatorName: String(data.operatorName ?? ''),
        targetQty: Number(data.targetQty ?? 0),
        completedQty: Number(data.completedQty ?? 0),
        priority: (data.priority as MesWorkOrder['priority']) ?? 'Normal',
        status: (data.status as MesStatus) ?? 'Queued',
        dueDate: String(data.dueDate ?? ''),
        updatedAt: toIso(data.updatedAt),
        updatedBy: String(data.updatedBy ?? ''),
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function saveMesWorkOrderToFirestore(wo: MesWorkOrder): Promise<void> {
  const uid = auth.currentUser?.uid;
  if (!uid) throw new Error('Sign in required.');
  const id = safeId(wo.id || wo.woNumber);
  try {
    await setDoc(doc(db, 'mesWorkOrders', id), {
      orgId: WMS_LIMITS.ORG_ID,
      woNumber: wo.woNumber.trim().slice(0, 60),
      productName: wo.productName.trim().slice(0, 140),
      lineName: wo.lineName.trim().slice(0, 40),
      operatorName: wo.operatorName.trim().slice(0, 120),
      targetQty: Math.max(1, Number(wo.targetQty) || 1),
      completedQty: Math.max(0, Number(wo.completedQty) || 0),
      priority: wo.priority,
      status: wo.status,
      dueDate: wo.dueDate.slice(0, 20),
      updatedAt: serverTimestamp(),
      updatedBy: uid,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `mesWorkOrders/${id}`);
  }
}

export async function deleteMesWorkOrderFromFirestore(id: string): Promise<void> {
  const cleanId = safeId(id);
  try {
    await deleteDoc(doc(db, 'mesWorkOrders', cleanId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `mesWorkOrders/${cleanId}`);
  }
}

// ---- One-Time Enterprise Suite Seed (explicit user trigger only) ----
export async function seedSuiteDataToFirestore(payload: {
  rackMap: Record<string, RackStatus>;
  employees: HrmEmployee[];
  attendance: HrmAttendanceRecord[];
  leads: CrmLead[];
  orders: ErpOrder[];
  workOrders: MesWorkOrder[];
}): Promise<void> {
  const uid = auth.currentUser?.uid;
  if (!uid) throw new Error('Sign in required.');
  const batch = writeBatch(db);

  batch.set(doc(db, 'wmsRacks', 'layout'), {
    orgId: WMS_LIMITS.ORG_ID,
    slots: payload.rackMap,
    updatedAt: serverTimestamp(),
    updatedBy: uid,
  });

  payload.employees.forEach((emp) => {
    batch.set(doc(db, 'hrmEmployees', safeId(emp.id)), {
      orgId: WMS_LIMITS.ORG_ID,
      hrmid: emp.hrmid,
      fullName: emp.fullName,
      department: emp.department,
      position: emp.position,
      shift: emp.shift,
      status: emp.status,
      updatedAt: serverTimestamp(),
      updatedBy: uid,
    });
  });

  payload.attendance.forEach((rec) => {
    batch.set(doc(db, 'hrmAttendance', safeId(rec.id)), {
      orgId: WMS_LIMITS.ORG_ID,
      employeeId: safeId(rec.employeeId),
      hrmid: rec.hrmid,
      employeeName: rec.employeeName,
      department: rec.department,
      dateKey: rec.dateKey,
      checkInTime: rec.checkInTime,
      checkOutTime: rec.checkOutTime,
      status: rec.status,
      createdBy: uid,
      updatedAt: serverTimestamp(),
    });
  });

  payload.leads.forEach((lead) => {
    batch.set(doc(db, 'crmLeads', safeId(lead.id)), {
      orgId: WMS_LIMITS.ORG_ID,
      company: lead.company,
      contactName: lead.contactName,
      sector: lead.sector,
      dealValue: lead.dealValue,
      stage: lead.stage,
      ownerName: lead.ownerName,
      notes: lead.notes,
      updatedAt: serverTimestamp(),
      updatedBy: uid,
    });
  });

  payload.orders.forEach((order) => {
    batch.set(doc(db, 'erpOrders', safeId(order.id)), {
      orgId: WMS_LIMITS.ORG_ID,
      orderNumber: order.orderNumber,
      type: order.type,
      counterparty: order.counterparty,
      category: order.category,
      amount: order.amount,
      status: order.status,
      dueDate: order.dueDate,
      notes: order.notes,
      updatedAt: serverTimestamp(),
      updatedBy: uid,
    });
  });

  payload.workOrders.forEach((wo) => {
    batch.set(doc(db, 'mesWorkOrders', safeId(wo.id)), {
      orgId: WMS_LIMITS.ORG_ID,
      woNumber: wo.woNumber,
      productName: wo.productName,
      lineName: wo.lineName,
      operatorName: wo.operatorName,
      targetQty: wo.targetQty,
      completedQty: wo.completedQty,
      priority: wo.priority,
      status: wo.status,
      dueDate: wo.dueDate,
      updatedAt: serverTimestamp(),
      updatedBy: uid,
    });
  });

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'suiteSeed');
  }
}
