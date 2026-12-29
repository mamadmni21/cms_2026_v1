import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
  User,
} from 'firebase/auth';
import {
  Boxes,
  ChevronDown,
  ClipboardList,
  History,
  LogOut,
  MailCheck,
  PackageCheck,
  User as UserIcon,
} from 'lucide-react';
import { AuthLoginScreen, EmailRegistrationPayload } from './components/AuthLoginScreen';
import { ConfirmModal } from './components/ConfirmModal';
import { WmsDashboard } from './components/Dashboard/WmsDashboard';
import { HistoryTab } from './components/HistoryTab';
import { InventoryTab } from './components/InventoryTab';
import { CrmModule } from './components/Modules/CrmModule';
import { ErpModule } from './components/Modules/ErpModule';
import { FinanceModule } from './components/Modules/FinanceModule';
import { HrmModule } from './components/Modules/HrmModule';
import { MesModule } from './components/Modules/MesModule';
import { PurchasingModule } from './components/Modules/PurchasingModule';
import { CartPanel } from './components/RequestForm/CartPanel';
import { ItemDetailsPanel } from './components/RequestForm/ItemDetailsPanel';
import { ItemSearchPanel } from './components/RequestForm/ItemSearchPanel';
import { ProfilePanel } from './components/RequestForm/ProfilePanel';
import { StorageManagementView } from './components/StorageManagementView';
import { ToastContainer } from './components/ToastContainer';
import {
  DEFAULT_USER_PROFILE,
  getTodayDateKey,
  SEED_HISTORY,
  SEED_PARTS,
} from './data/seedData';
import {
  SEED_ATTENDANCE,
  SEED_CRM_LEADS,
  SEED_EMPLOYEES,
  SEED_ERP_ORDERS,
  SEED_MES_WORK_ORDERS,
} from './data/suiteSeedData';
import { buildInitialRackMap } from './data/warehouseLayout';
import {
  auth,
  firebaseProjectId,
  formatFirebaseAuthError,
  googleProvider,
  isFirebaseConfigured,
  testConnection,
} from './lib/firebase';
import {
  adjustPartStockInFirestore,
  checkIsAdminUser,
  createPartInFirestore,
  fetchPartAssetsFromFirestore,
  fetchPartsFromFirestore,
  fetchRequestDetailsFromFirestore,
  fetchRequestsFromFirestore,
  fetchSeedStatus,
  fetchUserProfileFromFirestore,
  savePartAssetToFirestore,
  saveUserProfileToFirestore,
  seedPartsToFirestore,
  submitMaterialRequestToFirestore,
  updateRequestStatusInFirestore,
  uploadRequestFileToFirestore,
} from './lib/firestoreService';
import { compressImageForFirestore, encodeFileForFirestore } from './lib/imageUtils';
import {
  deleteCrmLeadFromFirestore,
  deleteEmployeeFromFirestore,
  deleteErpOrderFromFirestore,
  deleteMesWorkOrderFromFirestore,
  fetchAttendanceFromFirestore,
  fetchCrmLeadsFromFirestore,
  fetchEmployeesFromFirestore,
  fetchErpOrdersFromFirestore,
  fetchMesWorkOrdersFromFirestore,
  fetchRackMapFromFirestore,
  saveAttendanceToFirestore,
  saveCrmLeadToFirestore,
  saveEmployeeToFirestore,
  saveErpOrderToFirestore,
  saveMesWorkOrderToFirestore,
  saveRackMapToFirestore,
  seedSuiteDataToFirestore,
} from './lib/suiteFirestoreService';
import {
  ActiveTab,
  CartItem,
  CrmLead,
  ErpOrder,
  HrmAttendanceRecord,
  HrmEmployee,
  MaterialRequest,
  MesWorkOrder,
  PartRecord,
  RackStatus,
  RequestStatus,
  ToastMessage,
  TopNavSection,
  UserProfile,
  WMS_LIMITS,
} from './types/wms';

const STORAGE_KEYS = {
  parts: 'ptstn_wms_parts_v1',
  photos: 'ptstn_wms_part_photos_v1',
  cart: 'ptstn_wms_cart_v1',
  history: 'ptstn_wms_history_v1',
  profile: 'ptstn_wms_profile_v1',
  racks: 'ptstn_wms_racks_v1',
  employees: 'ptstn_hrm_employees_v1',
  attendance: 'ptstn_hrm_attendance_v1',
  crmLeads: 'ptstn_crm_leads_v1',
  erpOrders: 'ptstn_erp_orders_v1',
  mesWorkOrders: 'ptstn_mes_work_orders_v1',
};

function readStorage<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export default function App() {
  const [activeSection, setActiveSection] = useState<TopNavSection>('dashboard');
  const [activeTab, setActiveTab] = useState<ActiveTab>('request');
  const [rackMap, setRackMap] = useState<Record<string, RackStatus>>(() =>
    readStorage<Record<string, RackStatus>>(STORAGE_KEYS.racks, buildInitialRackMap())
  );
  const [parts, setParts] = useState<PartRecord[]>(() =>
    readStorage<PartRecord[]>(STORAGE_KEYS.parts, SEED_PARTS)
  );
  const [partPhotos, setPartPhotos] = useState<Record<string, string>>(() =>
    readStorage<Record<string, string>>(STORAGE_KEYS.photos, {})
  );
  const [cart, setCart] = useState<CartItem[]>(() =>
    readStorage<CartItem[]>(STORAGE_KEYS.cart, [])
  );
  const [history, setHistory] = useState<MaterialRequest[]>(() =>
    readStorage<MaterialRequest[]>(STORAGE_KEYS.history, SEED_HISTORY)
  );
  const [profile, setProfile] = useState<UserProfile>(() =>
    readStorage<UserProfile>(STORAGE_KEYS.profile, DEFAULT_USER_PROFILE)
  );
  const [employees, setEmployees] = useState<HrmEmployee[]>(() =>
    readStorage<HrmEmployee[]>(STORAGE_KEYS.employees, SEED_EMPLOYEES)
  );
  const [attendance, setAttendance] = useState<HrmAttendanceRecord[]>(() =>
    readStorage<HrmAttendanceRecord[]>(STORAGE_KEYS.attendance, SEED_ATTENDANCE)
  );
  const [crmLeads, setCrmLeads] = useState<CrmLead[]>(() =>
    readStorage<CrmLead[]>(STORAGE_KEYS.crmLeads, SEED_CRM_LEADS)
  );
  const [erpOrders, setErpOrders] = useState<ErpOrder[]>(() =>
    readStorage<ErpOrder[]>(STORAGE_KEYS.erpOrders, SEED_ERP_ORDERS)
  );
  const [mesWorkOrders, setMesWorkOrders] = useState<MesWorkOrder[]>(() =>
    readStorage<MesWorkOrder[]>(STORAGE_KEYS.mesWorkOrders, SEED_MES_WORK_ORDERS)
  );

  const [selectedPartId, setSelectedPartId] = useState<string | null>(SEED_PARTS[0].id);
  const [selectedCartIds, setSelectedCartIds] = useState<string[]>([]);
  const [submittingRequest, setSubmittingRequest] = useState(false);
  const [showCancelModal, setShowCancelModal] = useState(false);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const profileMenuRef = useRef<HTMLDivElement | null>(null);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  // Firebase Auth & automatic connection state
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [previewMode, setPreviewMode] = useState(false);
  const [signingIn, setSigningIn] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [firebaseConnected, setFirebaseConnected] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);
  const [firestoreSeeded, setFirestoreSeeded] = useState(false);
  const [remoteSuiteEmpty, setRemoteSuiteEmpty] = useState(false);
  const [seedingSuite, setSeedingSuite] = useState(false);
  const [verifyingEmail, setVerifyingEmail] = useState(false);

  const pushToast = useCallback(
    (type: ToastMessage['type'], title: string, description?: string) => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      setToasts((prev) => [...prev.slice(-3), { id, type, title, description }]);
      window.setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 4200);
    },
    []
  );

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  // Persist local state snapshots
  useEffect(() => {
    window.localStorage.setItem(STORAGE_KEYS.racks, JSON.stringify(rackMap));
  }, [rackMap]);

  useEffect(() => {
    window.localStorage.setItem(STORAGE_KEYS.parts, JSON.stringify(parts));
  }, [parts]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEYS.photos, JSON.stringify(partPhotos));
    } catch {
      // ignore quota overflow on localStorage when large photos live in Firestore
    }
  }, [partPhotos]);

  useEffect(() => {
    window.localStorage.setItem(STORAGE_KEYS.cart, JSON.stringify(cart));
  }, [cart]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEYS.history, JSON.stringify(history));
    } catch {
      // ignore quota overflow on localStorage when attachments live in Firestore
    }
  }, [history]);

  useEffect(() => {
    window.localStorage.setItem(STORAGE_KEYS.profile, JSON.stringify(profile));
  }, [profile]);

  useEffect(() => {
    window.localStorage.setItem(STORAGE_KEYS.employees, JSON.stringify(employees));
  }, [employees]);

  useEffect(() => {
    window.localStorage.setItem(STORAGE_KEYS.attendance, JSON.stringify(attendance));
  }, [attendance]);

  useEffect(() => {
    window.localStorage.setItem(STORAGE_KEYS.crmLeads, JSON.stringify(crmLeads));
  }, [crmLeads]);

  useEffect(() => {
    window.localStorage.setItem(STORAGE_KEYS.erpOrders, JSON.stringify(erpOrders));
  }, [erpOrders]);

  useEffect(() => {
    window.localStorage.setItem(STORAGE_KEYS.mesWorkOrders, JSON.stringify(mesWorkOrders));
  }, [mesWorkOrders]);

  // Automatic Firebase connection, catalog load, & Auth session listener
  useEffect(() => {
    let active = true;

    const autoConnectAndLoadCatalog = async () => {
      const ok = await testConnection();
      if (!active) return;
      setFirebaseConnected(ok);
      if (!ok) return;

      try {
        const [remoteParts, remoteAssets] = await Promise.all([
          fetchPartsFromFirestore(),
          fetchPartAssetsFromFirestore(),
        ]);
        if (!active) return;

        if (remoteParts.length > 0) {
          setParts(remoteParts);
          setSelectedPartId((prev) =>
            remoteParts.some((p) => p.id === prev) ? prev : remoteParts[0].id
          );
        }

        if (Object.keys(remoteAssets).length > 0) {
          const urlMap: Record<string, string> = {};
          Object.entries(remoteAssets).forEach(([k, v]) => {
            urlMap[k] = v.dataUrl;
          });
          setPartPhotos((prev) => ({ ...prev, ...urlMap }));
        }
      } catch (err) {
        // Gracefully keep local catalog if remote rules are pending or empty
        console.warn('Auto catalog sync skipped:', err);
      }
    };

    void autoConnectAndLoadCatalog();

    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      setFirebaseUser(user);
      setAuthReady(true);
      if (!user) {
        setIsAdmin(false);
        setRemoteSuiteEmpty(false);
        return;
      }

      setAuthError(null);
      setFirebaseConnected(true);
      const adminFlag = await checkIsAdminUser(user.uid, user.email, user.emailVerified);
      setIsAdmin(adminFlag);

      try {
        const [
          seeded,
          remoteRequests,
          remoteProfile,
          remoteRacks,
          remoteEmployees,
          remoteAttendance,
          remoteLeads,
          remoteOrders,
          remoteWorkOrders,
        ] = await Promise.all([
          fetchSeedStatus(),
          fetchRequestsFromFirestore(adminFlag),
          fetchUserProfileFromFirestore(user.uid),
          fetchRackMapFromFirestore().catch(() => null),
          fetchEmployeesFromFirestore().catch(() => []),
          fetchAttendanceFromFirestore().catch(() => []),
          fetchCrmLeadsFromFirestore().catch(() => []),
          fetchErpOrdersFromFirestore().catch(() => []),
          fetchMesWorkOrdersFromFirestore().catch(() => []),
        ]);

        setFirestoreSeeded(seeded);
        if (remoteRequests.length > 0) {
          setHistory(remoteRequests);
        }

        if (remoteProfile) {
          setProfile(remoteProfile);
        } else {
          setProfile((prev) => ({
            ...prev,
            uid: user.uid,
            fullName: user.displayName ? user.displayName.toUpperCase() : prev.fullName,
            photoDataUrl: user.photoURL || prev.photoDataUrl,
          }));
        }

        if (remoteRacks) {
          setRackMap(remoteRacks);
        }

        const hasAnySuiteData =
          remoteEmployees.length > 0 ||
          remoteLeads.length > 0 ||
          remoteOrders.length > 0 ||
          remoteWorkOrders.length > 0;
        setRemoteSuiteEmpty(!hasAnySuiteData);

        if (remoteEmployees.length > 0) setEmployees(remoteEmployees);
        if (remoteAttendance.length > 0) setAttendance(remoteAttendance);
        if (remoteLeads.length > 0) setCrmLeads(remoteLeads);
        if (remoteOrders.length > 0) setErpOrders(remoteOrders);
        if (remoteWorkOrders.length > 0) setMesWorkOrders(remoteWorkOrders);
      } catch (err) {
        console.error('Failed syncing authenticated Firestore data:', err);
      }
    });

    return () => {
      active = false;
      unsubscribe();
    };
  }, []);

  const selectedPart = useMemo(
    () => parts.find((p) => p.id === selectedPartId) ?? parts[0] ?? null,
    [parts, selectedPartId]
  );

  const requestsToday = useMemo(() => {
    const today = getTodayDateKey();
    return history.filter((r) => r.dateKey === today).length;
  }, [history]);

  const lowStockCount = useMemo(
    () => parts.filter((p) => p.currentStock <= p.minStock).length,
    [parts]
  );

  // ---- Auth Actions ----
  const ensureFirebaseReady = () => {
    if (isFirebaseConfigured) return true;
    const msg =
      'Firebase is not configured in this deployment. Add VITE_FIREBASE_API_KEY, VITE_FIREBASE_PROJECT_ID, VITE_FIREBASE_APP_ID, and VITE_FIREBASE_DATABASE_ID in Vercel Environment Variables (no quotes), then redeploy.';
    setAuthError(msg);
    pushToast('error', 'Firebase not configured', msg);
    return false;
  };

  const handleSignIn = async () => {
    if (!ensureFirebaseReady()) return;
    setSigningIn(true);
    setAuthError(null);
    try {
      const cred = await signInWithPopup(auth, googleProvider);
      setPreviewMode(false);
      pushToast(
        'success',
        'Signed in with Google',
        `Connected as ${cred.user.email ?? cred.user.displayName} (${firebaseProjectId}).`
      );
    } catch (err) {
      const msg = formatFirebaseAuthError(err);
      setAuthError(msg);
      pushToast('error', 'Sign-in failed', msg);
    } finally {
      setSigningIn(false);
    }
  };

  const handleEmailSignIn = async (email: string, password: string) => {
    if (!ensureFirebaseReady()) return;
    setSigningIn(true);
    setAuthError(null);
    try {
      const cred = await signInWithEmailAndPassword(auth, email, password);
      setPreviewMode(false);
      if (!cred.user.emailVerified) {
        pushToast(
          'warning',
          'Email verification pending',
          'Please verify your email link to enable saving changes to Firestore.'
        );
      } else {
        pushToast(
          'success',
          'Signed in',
          `Connected as ${cred.user.email ?? cred.user.displayName} (${firebaseProjectId}).`
        );
      }
    } catch (err) {
      const msg = formatFirebaseAuthError(err);
      setAuthError(msg);
      pushToast('error', 'Sign-in failed', msg);
    } finally {
      setSigningIn(false);
    }
  };

  const handleEmailRegister = async ({
    fullName,
    department,
    email,
    password,
  }: EmailRegistrationPayload) => {
    if (!ensureFirebaseReady()) return;
    setSigningIn(true);
    setAuthError(null);
    try {
      const cred = await createUserWithEmailAndPassword(auth, email, password);
      await updateProfile(cred.user, { displayName: fullName });
      setProfile((prev) => ({
        ...prev,
        uid: cred.user.uid,
        fullName: fullName.toUpperCase(),
        department,
      }));
      await sendEmailVerification(cred.user).catch(() => {
        // non-fatal if verification send is rate-limited; user can resend from banner
      });
      setPreviewMode(false);
      pushToast(
        'success',
        'Account created',
        `Verification email sent to ${email}. Check your inbox to unlock Firestore writes.`
      );
    } catch (err) {
      const msg = formatFirebaseAuthError(err);
      setAuthError(msg);
      pushToast('error', 'Registration failed', msg);
    } finally {
      setSigningIn(false);
    }
  };

  const handlePasswordReset = async (email: string) => {
    if (!ensureFirebaseReady()) return;
    setSigningIn(true);
    setAuthError(null);
    try {
      await sendPasswordResetEmail(auth, email);
      pushToast('info', 'Reset email sent', `Check ${email} for a password reset link.`);
    } catch (err) {
      const msg = formatFirebaseAuthError(err);
      setAuthError(msg);
      pushToast('error', 'Reset failed', msg);
    } finally {
      setSigningIn(false);
    }
  };

  const handleResendVerification = async () => {
    if (!auth.currentUser) return;
    setVerifyingEmail(true);
    try {
      await sendEmailVerification(auth.currentUser);
      pushToast(
        'success',
        'Verification email sent',
        `Please check ${auth.currentUser.email ?? 'your inbox'} and click the link.`
      );
    } catch (err) {
      pushToast('error', 'Could not send email', formatFirebaseAuthError(err));
    } finally {
      setVerifyingEmail(false);
    }
  };

  const handleRefreshVerification = async () => {
    if (!auth.currentUser) return;
    setVerifyingEmail(true);
    try {
      await auth.currentUser.reload();
      await auth.currentUser.getIdToken(true);
      const updated = auth.currentUser;
      setFirebaseUser(updated);
      if (updated.emailVerified) {
        const adminFlag = await checkIsAdminUser(updated.uid, updated.email, true);
        setIsAdmin(adminFlag);
        pushToast('success', 'Email verified', 'Firestore write access is now enabled.');
      } else {
        pushToast(
          'warning',
          'Still unverified',
          'Click the link in your email first, then press Refresh.'
        );
      }
    } catch (err) {
      pushToast('error', 'Refresh failed', formatFirebaseAuthError(err));
    } finally {
      setVerifyingEmail(false);
    }
  };

  useEffect(() => {
    if (!profileMenuOpen) return;
    const handlePointerDown = (e: MouseEvent) => {
      if (profileMenuRef.current && !profileMenuRef.current.contains(e.target as Node)) {
        setProfileMenuOpen(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setProfileMenuOpen(false);
    };
    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [profileMenuOpen]);

  const handleSignOut = async () => {
    setProfileMenuOpen(false);
    try {
      if (auth.currentUser) {
        await signOut(auth);
      }
      setFirebaseUser(null);
      setIsAdmin(false);
      setPreviewMode(false);
      setActiveSection('dashboard');
      pushToast('info', 'Signed out', 'Returned to the sign-in page.');
    } catch (err) {
      pushToast('error', 'Sign-out failed', err instanceof Error ? err.message : undefined);
    }
  };

  // ---- Cart & Request Actions ----
  const handleAddToCart = ({
    part,
    itemColor,
    quantity,
    reason,
    warehouseLocation,
    factoryArea,
  }: {
    part: PartRecord;
    itemColor: string;
    quantity: number;
    reason: string;
    warehouseLocation: string;
    factoryArea: string;
  }) => {
    const alreadyInCart = cart
      .filter((c) => c.partId === part.id)
      .reduce((sum, c) => sum + c.quantity, 0);

    if (alreadyInCart + quantity > part.currentStock) {
      pushToast(
        'warning',
        'Insufficient available stock',
        `${part.itemCode} has ${part.currentStock} available (${alreadyInCart} already in cart).`
      );
      return;
    }

    const newItem: CartItem = {
      cartId: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      partId: part.id,
      itemCode: part.itemCode,
      itemName: part.itemName,
      itemColor,
      quantity,
      unit: part.unit,
      reason,
      factoryArea,
      warehouseLocation,
    };

    setCart((prev) => [...prev, newItem]);
    pushToast(
      'success',
      'Item added to cart',
      `${quantity} ${part.unit} × ${part.itemCode}`
    );
  };

  const handleToggleCartRow = (cartId: string) => {
    setSelectedCartIds((prev) =>
      prev.includes(cartId) ? prev.filter((id) => id !== cartId) : [...prev, cartId]
    );
  };

  const handleToggleCartAll = () => {
    if (selectedCartIds.length === cart.length) {
      setSelectedCartIds([]);
    } else {
      setSelectedCartIds(cart.map((c) => c.cartId));
    }
  };

  const handleDeleteSelected = () => {
    if (selectedCartIds.length === 0) return;
    const count = selectedCartIds.length;
    setCart((prev) => prev.filter((c) => !selectedCartIds.includes(c.cartId)));
    setSelectedCartIds([]);
    pushToast('info', 'Items deleted', `Removed ${count} selected row(s) from cart.`);
  };

  const handleSubmitRequest = async () => {
    if (cart.length === 0) {
      pushToast('warning', 'Cart is empty', 'Add at least one material before submitting.');
      return;
    }

    // Validate stock across aggregated cart quantities
    const qtyByPart = new Map<string, number>();
    cart.forEach((c) => qtyByPart.set(c.partId, (qtyByPart.get(c.partId) ?? 0) + c.quantity));
    for (const [partId, qty] of qtyByPart.entries()) {
      const target = parts.find((p) => p.id === partId);
      if (!target || qty > target.currentStock) {
        pushToast(
          'warning',
          'Stock validation failed',
          `Not enough stock left for ${target?.itemCode ?? partId}.`
        );
        return;
      }
    }

    setSubmittingRequest(true);
    try {
      const dateKey = getTodayDateKey();
      const compactDate = dateKey.replace(/-/g, '');
      const seq = String(history.length + 1).padStart(3, '0');
      const rand = Math.random().toString(36).slice(2, 5).toUpperCase();
      const requestId = `REQ-${compactDate}-${seq}${rand}`;
      const nowIso = new Date().toISOString();
      const totalQuantity = cart.reduce((acc, item) => acc + item.quantity, 0);

      const newRequest: MaterialRequest = {
        id: requestId,
        requestId,
        requesterUid: firebaseUser?.uid ?? profile.uid,
        requesterEmail: firebaseUser?.email ?? '',
        requesterHrmid: profile.hrmid,
        requesterName: profile.fullName,
        requesterDept: profile.department,
        warehouseLocation: cart[0].warehouseLocation,
        factoryArea: cart[0].factoryArea,
        totalItems: cart.length,
        totalQuantity,
        status: 'Pending',
        notes: '',
        dateKey,
        createdAt: nowIso,
        updatedAt: nowIso,
        items: cart.map((c, idx) => ({
          id: `item-${idx + 1}`,
          partId: c.partId,
          itemCode: c.itemCode,
          itemName: c.itemName,
          itemColor: c.itemColor,
          quantity: c.quantity,
          unit: c.unit,
          reason: c.reason,
          factoryArea: c.factoryArea,
          warehouseLocation: c.warehouseLocation,
        })),
        files: [],
      };

      if (firebaseUser) {
        await submitMaterialRequestToFirestore(newRequest, parts);
      }

      // Deduct stock in local state
      setParts((prev) =>
        prev.map((part) => {
          const deduct = qtyByPart.get(part.id);
          if (!deduct) return part;
          return {
            ...part,
            currentStock: Math.max(0, part.currentStock - deduct),
            updatedAt: nowIso,
          };
        })
      );

      setHistory((prev) => [newRequest, ...prev]);
      setCart([]);
      setSelectedCartIds([]);
      setActiveTab('history');
      pushToast(
        'success',
        'Request submitted',
        `Created ${requestId} and deducted ${totalQuantity} unit(s) from stock.`
      );
    } catch (err) {
      pushToast(
        'error',
        'Submission failed',
        err instanceof Error ? err.message : 'Unable to submit request.'
      );
    } finally {
      setSubmittingRequest(false);
    }
  };

  // ---- Photo & File Upload Actions ----
  const handleUploadPartPhoto = async (part: PartRecord, file: File) => {
    try {
      const encoded = await compressImageForFirestore(file, WMS_LIMITS.ASSET_MAX_BYTES, 640);
      if (encoded.mimeType === 'application/pdf' || encoded.mimeType === 'text/plain') {
        throw new Error('Part photo must be an image file.');
      }

      if (firebaseUser) {
        await savePartAssetToFirestore(
          part,
          {
            fileName: encoded.fileName,
            mimeType: encoded.mimeType,
            dataUrl: encoded.dataUrl,
            sizeBytes: encoded.sizeBytes,
          },
          isAdmin
        );
      }

      setPartPhotos((prev) => ({ ...prev, [part.id]: encoded.dataUrl }));
      setParts((prev) =>
        prev.map((p) => (p.id === part.id ? { ...p, hasPhoto: true } : p))
      );
      pushToast(
        'success',
        'Part photo saved',
        firebaseUser
          ? `${part.itemCode} photo stored in Firestore.`
          : `${part.itemCode} photo saved locally.`
      );
    } catch (err) {
      pushToast(
        'error',
        'Photo upload failed',
        err instanceof Error ? err.message : 'Could not save image.'
      );
    }
  };

  const handleUploadAvatar = async (file: File) => {
    try {
      const encoded = await compressImageForFirestore(
        file,
        WMS_LIMITS.PROFILE_PHOTO_MAX_BYTES,
        360
      );
      const updatedProfile: UserProfile = {
        ...profile,
        photoDataUrl: encoded.dataUrl,
        updatedAt: new Date().toISOString(),
      };
      if (firebaseUser) {
        await saveUserProfileToFirestore({ ...updatedProfile, uid: firebaseUser.uid });
      }
      setProfile(updatedProfile);
      pushToast(
        'success',
        'Profile photo updated',
        firebaseUser ? 'Saved to Firestore profile.' : 'Saved locally.'
      );
    } catch (err) {
      pushToast(
        'error',
        'Avatar upload failed',
        err instanceof Error ? err.message : 'Unable to save avatar.'
      );
    }
  };

  const handleSaveProfile = async (next: {
    hrmid: string;
    fullName: string;
    department: string;
  }) => {
    const updatedProfile: UserProfile = {
      ...profile,
      hrmid: next.hrmid.trim() || profile.hrmid,
      fullName: next.fullName.trim().toUpperCase() || profile.fullName,
      department: next.department.trim().toUpperCase() || profile.department,
      updatedAt: new Date().toISOString(),
    };
    try {
      if (firebaseUser) {
        await saveUserProfileToFirestore({ ...updatedProfile, uid: firebaseUser.uid });
      }
      setProfile(updatedProfile);
      pushToast('success', 'Profile saved');
    } catch (err) {
      pushToast(
        'error',
        'Profile save failed',
        err instanceof Error ? err.message : 'Unable to update profile.'
      );
    }
  };

  // ---- History Actions ----
  const handleLoadRequestDetails = async (requestId: string) => {
    if (!firebaseUser) return;
    try {
      const { items, files } = await fetchRequestDetailsFromFirestore(requestId);
      setHistory((prev) =>
        prev.map((r) => (r.id === requestId ? { ...r, items, files } : r))
      );
    } catch (err) {
      pushToast(
        'error',
        'Could not load request items',
        err instanceof Error ? err.message : undefined
      );
    }
  };

  const handleUpdateRequestStatus = async (
    requestId: string,
    status: RequestStatus,
    notes: string
  ) => {
    try {
      if (firebaseUser) {
        await updateRequestStatusInFirestore(requestId, status, notes);
      }
      setHistory((prev) =>
        prev.map((r) =>
          r.id === requestId
            ? { ...r, status, notes, updatedAt: new Date().toISOString() }
            : r
        )
      );
      pushToast('success', 'Request updated', `${requestId} marked as ${status}.`);
    } catch (err) {
      pushToast(
        'error',
        'Status update failed',
        err instanceof Error ? err.message : undefined
      );
    }
  };

  const handleUploadRequestAttachment = async (requestId: string, file: File) => {
    try {
      const encoded = await encodeFileForFirestore(file);
      let attachment = {
        id: `local-${Date.now()}`,
        fileName: encoded.fileName,
        mimeType: encoded.mimeType,
        dataUrl: encoded.dataUrl,
        sizeBytes: encoded.sizeBytes,
        uploadedBy: firebaseUser?.uid ?? profile.uid,
        uploadedAt: new Date().toISOString(),
      };
      if (firebaseUser) {
        attachment = await uploadRequestFileToFirestore(requestId, encoded);
      }
      setHistory((prev) =>
        prev.map((r) =>
          r.id === requestId ? { ...r, files: [...(r.files ?? []), attachment] } : r
        )
      );
      pushToast(
        'success',
        'Attachment uploaded',
        firebaseUser ? 'Saved to Firestore.' : 'Saved locally.'
      );
    } catch (err) {
      pushToast(
        'error',
        'Attachment upload failed',
        err instanceof Error ? err.message : undefined
      );
    }
  };

  // ---- Inventory Actions ----
  const handleAdjustStock = async (part: PartRecord, delta: number, note: string) => {
    const newStock = Math.max(0, part.currentStock + delta);
    try {
      if (firebaseUser) {
        await adjustPartStockInFirestore(
          part,
          newStock,
          delta >= 0 ? 'IN' : 'OUT',
          note,
          profile.fullName
        );
      }
      setParts((prev) =>
        prev.map((p) =>
          p.id === part.id
            ? { ...p, currentStock: newStock, updatedAt: new Date().toISOString() }
            : p
        )
      );
      pushToast(
        'success',
        delta >= 0 ? 'Stock increased' : 'Stock reduced',
        `${part.itemCode}: ${part.currentStock} → ${newStock} ${part.unit}`
      );
    } catch (err) {
      pushToast(
        'error',
        'Stock adjustment failed',
        err instanceof Error ? err.message : undefined
      );
    }
  };

  const handleAddPart = async (
    draft: Omit<PartRecord, 'id' | 'orgId' | 'updatedAt' | 'updatedBy'>
  ) => {
    if (parts.some((p) => p.itemCode.toUpperCase() === draft.itemCode.toUpperCase())) {
      pushToast('warning', 'Duplicate item code', `${draft.itemCode} already exists.`);
      return;
    }
    const created: PartRecord = {
      ...draft,
      id: draft.itemCode.toUpperCase(),
      orgId: WMS_LIMITS.ORG_ID,
      updatedAt: new Date().toISOString(),
      updatedBy: firebaseUser?.uid ?? profile.uid,
    };

    try {
      if (firebaseUser) {
        await createPartInFirestore(created);
      }
      setParts((prev) => [created, ...prev]);
      pushToast('success', 'Part added', `${created.itemCode} registered in catalog.`);
    } catch (err) {
      pushToast(
        'error',
        'Add part failed',
        err instanceof Error ? err.message : undefined
      );
    }
  };

  const handleSeedFirestore = async () => {
    try {
      await seedPartsToFirestore(SEED_PARTS);
      setFirestoreSeeded(true);
      const freshParts = await fetchPartsFromFirestore();
      if (freshParts.length > 0) setParts(freshParts);
      pushToast(
        'success',
        'Catalog seeded to Firestore',
        `Saved ${SEED_PARTS.length} industrial SKUs to ${firebaseProjectId}.`
      );
    } catch (err) {
      pushToast(
        'error',
        'Seed failed',
        err instanceof Error ? err.message : undefined
      );
    }
  };

  const handleUpdateRackStatus = useCallback(
    (slotKey: string, status: RackStatus) => {
      setRackMap((prev) => {
        const next = { ...prev, [slotKey]: status };
        if (firebaseUser) {
          void saveRackMapToFirestore(next).catch((err) => {
            console.error('Rack sync failed:', err);
          });
        }
        return next;
      });
      pushToast(
        'success',
        `Bin ${slotKey} updated`,
        `Rack status set to ${
          status === 'full' ? 'Full' : status === 'partial' ? 'Not Full' : 'Empty'
        }.`
      );
    },
    [firebaseUser, pushToast]
  );

  // ---- Suite CRUD Handlers (HRM, CRM, ERP, MES) ----
  const handleSeedSuite = async () => {
    if (!firebaseUser) return;
    setSeedingSuite(true);
    try {
      await seedSuiteDataToFirestore({
        rackMap,
        employees,
        attendance,
        leads: crmLeads,
        orders: erpOrders,
        workOrders: mesWorkOrders,
      });
      setRemoteSuiteEmpty(false);
      pushToast(
        'success',
        'Suite data saved to Firestore',
        'All WMS racks, HRM, CRM, ERP, and MES records are now synced.'
      );
    } catch (err) {
      pushToast(
        'error',
        'Suite sync failed',
        err instanceof Error ? err.message : 'Unable to save suite data to Firestore.'
      );
    } finally {
      setSeedingSuite(false);
    }
  };

  const handleSaveEmployee = async (emp: HrmEmployee) => {
    try {
      const next: HrmEmployee = {
        ...emp,
        updatedAt: new Date().toISOString(),
        updatedBy: firebaseUser?.uid ?? profile.uid,
      };
      if (firebaseUser) await saveEmployeeToFirestore(next);
      setEmployees((prev) =>
        prev.some((e) => e.id === next.id)
          ? prev.map((e) => (e.id === next.id ? next : e))
          : [next, ...prev]
      );
      pushToast('success', 'Employee saved', `${next.fullName} (${next.hrmid})`);
    } catch (err) {
      pushToast('error', 'Save failed', err instanceof Error ? err.message : undefined);
    }
  };

  const handleDeleteEmployee = async (id: string) => {
    try {
      if (firebaseUser) await deleteEmployeeFromFirestore(id);
      setEmployees((prev) => prev.filter((e) => e.id !== id));
      pushToast('info', 'Employee removed');
    } catch (err) {
      pushToast('error', 'Delete failed', err instanceof Error ? err.message : undefined);
    }
  };

  const handleSaveAttendance = async (rec: HrmAttendanceRecord) => {
    try {
      const next: HrmAttendanceRecord = {
        ...rec,
        createdBy: firebaseUser?.uid ?? profile.uid,
        updatedAt: new Date().toISOString(),
      };
      if (firebaseUser) await saveAttendanceToFirestore(next);
      setAttendance((prev) =>
        prev.some((a) => a.id === next.id)
          ? prev.map((a) => (a.id === next.id ? next : a))
          : [next, ...prev]
      );
      pushToast('success', 'Attendance recorded', `${next.employeeName} · ${next.status}`);
    } catch (err) {
      pushToast('error', 'Attendance failed', err instanceof Error ? err.message : undefined);
    }
  };

  const handleSaveCrmLead = async (lead: CrmLead) => {
    try {
      const next: CrmLead = {
        ...lead,
        updatedAt: new Date().toISOString(),
        updatedBy: firebaseUser?.uid ?? profile.uid,
      };
      if (firebaseUser) await saveCrmLeadToFirestore(next);
      setCrmLeads((prev) =>
        prev.some((l) => l.id === next.id)
          ? prev.map((l) => (l.id === next.id ? next : l))
          : [next, ...prev]
      );
      pushToast('success', 'CRM lead saved', `${next.company} (${next.stage})`);
    } catch (err) {
      pushToast('error', 'Save failed', err instanceof Error ? err.message : undefined);
    }
  };

  const handleDeleteCrmLead = async (id: string) => {
    try {
      if (firebaseUser) await deleteCrmLeadFromFirestore(id);
      setCrmLeads((prev) => prev.filter((l) => l.id !== id));
      pushToast('info', 'CRM lead deleted');
    } catch (err) {
      pushToast('error', 'Delete failed', err instanceof Error ? err.message : undefined);
    }
  };

  const handleSaveErpOrder = async (order: ErpOrder) => {
    try {
      const next: ErpOrder = {
        ...order,
        updatedAt: new Date().toISOString(),
        updatedBy: firebaseUser?.uid ?? profile.uid,
      };
      if (firebaseUser) await saveErpOrderToFirestore(next);
      setErpOrders((prev) =>
        prev.some((o) => o.id === next.id)
          ? prev.map((o) => (o.id === next.id ? next : o))
          : [next, ...prev]
      );
      pushToast('success', 'ERP order saved', `${next.orderNumber} (${next.status})`);
    } catch (err) {
      pushToast('error', 'Save failed', err instanceof Error ? err.message : undefined);
    }
  };

  const handleDeleteErpOrder = async (id: string) => {
    try {
      if (firebaseUser) await deleteErpOrderFromFirestore(id);
      setErpOrders((prev) => prev.filter((o) => o.id !== id));
      pushToast('info', 'ERP order deleted');
    } catch (err) {
      pushToast('error', 'Delete failed', err instanceof Error ? err.message : undefined);
    }
  };

  const handleSaveMesWorkOrder = async (wo: MesWorkOrder) => {
    try {
      const next: MesWorkOrder = {
        ...wo,
        updatedAt: new Date().toISOString(),
        updatedBy: firebaseUser?.uid ?? profile.uid,
      };
      if (firebaseUser) await saveMesWorkOrderToFirestore(next);
      setMesWorkOrders((prev) =>
        prev.some((w) => w.id === next.id)
          ? prev.map((w) => (w.id === next.id ? next : w))
          : [next, ...prev]
      );
      pushToast('success', 'Work order updated', `${next.woNumber} (${next.status})`);
    } catch (err) {
      pushToast('error', 'Save failed', err instanceof Error ? err.message : undefined);
    }
  };

  const handleDeleteMesWorkOrder = async (id: string) => {
    try {
      if (firebaseUser) await deleteMesWorkOrderFromFirestore(id);
      setMesWorkOrders((prev) => prev.filter((w) => w.id !== id));
      pushToast('info', 'Work order deleted');
    } catch (err) {
      pushToast('error', 'Delete failed', err instanceof Error ? err.message : undefined);
    }
  };

  const handleRequestPartFromRack = useCallback((part: PartRecord) => {
    setSelectedPartId(part.id);
    setActiveTab('request');
    setActiveSection('requester');
  }, []);

  const crmPipelineValue = useMemo(
    () => crmLeads.filter((l) => l.stage !== 'Lost').reduce((sum, l) => sum + l.dealValue, 0),
    [crmLeads]
  );

  const mesActiveCount = useMemo(
    () => mesWorkOrders.filter((w) => w.status !== 'Done').length,
    [mesWorkOrders]
  );

  const navItems: Array<{ id: TopNavSection; label: string }> = [
    { id: 'dashboard', label: 'Dashboard' },
    { id: 'storage', label: 'WMS' },
    { id: 'requester', label: 'PRS' },
    { id: 'hrm', label: 'HRM' },
    { id: 'crm', label: 'CRM' },
    { id: 'finance', label: 'Finance' },
    { id: 'purchasing', label: 'Purchasing' },
    { id: 'erp', label: 'ERP' },
    { id: 'mes', label: 'MES' },
  ];

  // Brief boot guard until Firebase Auth resolves current session
  if (!authReady) {
    return (
      <div className="min-h-screen bg-[#f4f1ee] flex items-center justify-center p-6">
        <div className="bg-white border border-stone-200 rounded-2xl px-6 py-4 shadow-xs flex items-center gap-3 text-xs font-medium text-stone-600">
          <span className="w-8 h-8 rounded-lg overflow-hidden shrink-0 flex items-center justify-center">
            <img
              src="/trixula-logo.jpg"
              alt="Trixula"
              className="w-full h-full object-contain scale-145"
            />
          </span>
          Loading Trixula workspace...
        </div>
      </div>
    );
  }

  // Show Sign-In & Registration screen when signed out and not exploring preview mode
  if (!firebaseUser && !previewMode) {
    return (
      <AuthLoginScreen
        onSignIn={handleSignIn}
        onEmailSignIn={handleEmailSignIn}
        onEmailRegister={handleEmailRegister}
        onResetPassword={handlePasswordReset}
        onContinueLocal={() => setPreviewMode(true)}
        signingIn={signingIn}
        firebaseConfigured={isFirebaseConfigured}
        errorMessage={authError}
      />
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#f4f1ee] text-stone-900">
      {/* Top WMS Header Navigation Bar */}
      <header className="sticky top-0 z-30 bg-[#f4f1ee]/95 backdrop-blur-xs border-b border-stone-200/80">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          {/* Brand Logo */}
          <button
            type="button"
            onClick={() => setActiveSection('dashboard')}
            className="flex items-center gap-2 shrink-0 whitespace-nowrap focus:outline-none focus-visible:ring-2 focus-visible:ring-[#ff6b35]/50 rounded-md cursor-pointer"
          >
            <span className="w-9 h-9 overflow-hidden shrink-0 flex items-center justify-center">
              <img
                src="/trixula-logo.jpg"
                alt="Trixula logo"
                className="w-full h-full object-contain scale-150 mix-blend-multiply"
              />
            </span>
            <span className="text-base font-bold tracking-tight text-stone-900">
              Trixula
            </span>
          </button>

          {/* Centered Single-Line Navigation Menu */}
          <nav
            className="hidden md:flex items-center gap-1 p-1 bg-stone-200/60 border border-stone-200/80 rounded-xl overflow-x-auto"
            aria-label="Primary company menu"
          >
            {navItems.map((item) => {
              const active =
                activeSection === item.id ||
                (item.id === 'storage' &&
                  (activeSection === 'products' || activeSection === 'history'));
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveSection(item.id)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'bg-white text-stone-900 shadow-xs font-semibold'
                      : 'text-stone-600 hover:text-stone-900'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          {/* Google Account Session & Profile Menu */}
          <div className="relative flex items-center gap-2 shrink-0" ref={profileMenuRef}>
            <button
              type="button"
              onClick={() => setProfileMenuOpen((open) => !open)}
              aria-expanded={profileMenuOpen}
              aria-haspopup="menu"
              aria-label="Open user profile menu"
              className="flex items-center gap-2 pl-1 pr-2 py-1 rounded-full border border-stone-200 bg-white hover:bg-stone-50 shadow-xs transition-colors cursor-pointer"
            >
              <span className="w-7 h-7 rounded-full overflow-hidden border border-stone-200 bg-stone-100 flex items-center justify-center shrink-0">
                {firebaseUser?.photoURL || profile.photoDataUrl ? (
                  <img
                    src={firebaseUser?.photoURL || profile.photoDataUrl}
                    alt={profile.fullName}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <UserIcon className="w-3.5 h-3.5 text-stone-600" />
                )}
              </span>
              <span className="hidden lg:inline text-xs font-medium text-stone-800 max-w-[130px] truncate">
                {firebaseUser?.displayName || profile.fullName}
              </span>
              <ChevronDown className="w-3.5 h-3.5 text-stone-500 shrink-0" />
            </button>

            <button
              type="button"
              onClick={handleSignOut}
              title="Sign out to sign-in page"
              aria-label="Sign out"
              className="h-8 px-2.5 rounded-lg border border-red-200 bg-red-50 hover:bg-red-100 text-red-700 text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer transition-colors"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Sign Out</span>
            </button>

            {profileMenuOpen && (
              <div
                role="menu"
                className="absolute right-0 top-full mt-2 w-64 bg-white border border-stone-200 rounded-2xl shadow-lg p-3 z-50 space-y-2.5"
              >
                <div className="flex items-center gap-2.5 pb-2.5 border-b border-stone-100">
                  <span className="w-10 h-10 rounded-full overflow-hidden border border-stone-200 bg-stone-100 flex items-center justify-center shrink-0">
                    {firebaseUser?.photoURL || profile.photoDataUrl ? (
                      <img
                        src={firebaseUser?.photoURL || profile.photoDataUrl}
                        alt={profile.fullName}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <UserIcon className="w-4 h-4 text-stone-600" />
                    )}
                  </span>
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-stone-900 truncate">
                      {firebaseUser?.displayName || profile.fullName}
                    </p>
                    <p className="text-[11px] text-stone-500 truncate">
                      {firebaseUser?.email || 'Local Preview Mode'}
                    </p>
                    <p className="text-[10px] font-mono text-stone-400 truncate mt-0.5">
                      {profile.hrmid} · {profile.department}
                    </p>
                  </div>
                </div>

                <div className="space-y-1">
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setProfileMenuOpen(false);
                      setActiveSection('requester');
                      setActiveTab('request');
                    }}
                    className="w-full h-8 px-2.5 rounded-lg text-left text-xs font-medium text-stone-700 hover:bg-stone-100 flex items-center gap-2 cursor-pointer transition-colors"
                  >
                    <UserIcon className="w-3.5 h-3.5 text-stone-500" />
                    View / Edit Profile
                  </button>

                  {!firebaseUser && (
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setProfileMenuOpen(false);
                        void handleSignIn();
                      }}
                      disabled={signingIn}
                      className="w-full h-8 px-2.5 rounded-lg text-left text-xs font-semibold text-[#00838f] hover:bg-cyan-50 flex items-center gap-2 cursor-pointer transition-colors"
                    >
                      <UserIcon className="w-3.5 h-3.5" />
                      {signingIn ? 'Signing in...' : 'Sign in with Google'}
                    </button>
                  )}

                  <button
                    type="button"
                    role="menuitem"
                    onClick={handleSignOut}
                    className="w-full h-9 px-2.5 rounded-lg text-left text-xs font-semibold text-red-700 bg-red-50 hover:bg-red-100 border border-red-200 flex items-center gap-2 cursor-pointer transition-colors"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                    Sign Out to Sign-In Page
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Mobile Scrollable Menu Row */}
        <nav
          className="md:hidden px-3 pb-2.5 flex items-center gap-1 overflow-x-auto wms-scroll"
          aria-label="Mobile WMS menu"
        >
          {navItems.map((item) => {
            const active = activeSection === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveSection(item.id)}
                className={`px-3 py-1.5 text-xs font-medium rounded-lg whitespace-nowrap shrink-0 transition-colors ${
                  active
                    ? 'bg-white text-stone-900 shadow-xs font-semibold border border-stone-200'
                    : 'text-stone-600 hover:text-stone-900 bg-stone-200/50'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>
      </header>

      {/* Main Content Shell */}
      <main className="flex-1 max-w-[1440px] w-full mx-auto px-3 sm:px-6 pt-5 pb-16 space-y-4">
        {firebaseUser && !firebaseUser.emailVerified && (
          <div
            role="status"
            className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-4 py-3 rounded-xl border border-amber-200 bg-amber-50 text-amber-900 text-xs"
          >
            <div className="flex items-start gap-2.5">
              <MailCheck className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
              <span>
                Please verify your email address (
                <strong className="font-semibold">{firebaseUser.email}</strong>) to unlock saving
                changes to Cloud Firestore.
              </span>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => void handleResendVerification()}
                disabled={verifyingEmail}
                className="h-8 px-3 rounded-lg border border-amber-300 bg-white hover:bg-amber-100 text-amber-900 font-semibold cursor-pointer disabled:opacity-50 transition-colors"
              >
                Resend Email
              </button>
              <button
                type="button"
                onClick={() => void handleRefreshVerification()}
                disabled={verifyingEmail}
                className="h-8 px-3 rounded-lg bg-amber-600 hover:bg-amber-700 text-white font-semibold cursor-pointer disabled:opacity-50 transition-colors"
              >
                {verifyingEmail ? 'Checking...' : "I've Verified — Refresh"}
              </button>
            </div>
          </div>
        )}

        {activeSection === 'dashboard' && (
          <WmsDashboard
            parts={parts}
            requests={history}
            rackMap={rackMap}
            employeeCount={employees.length}
            crmPipelineValue={crmPipelineValue}
            crmLeadCount={crmLeads.length}
            erpOrderCount={erpOrders.length}
            mesActiveCount={mesActiveCount}
            isSignedIn={Boolean(firebaseUser)}
            showSeedSuiteButton={remoteSuiteEmpty}
            seedingSuite={seedingSuite}
            onSeedSuite={handleSeedSuite}
            onNavigate={(section) => setActiveSection(section)}
            onUpdateRackStatus={handleUpdateRackStatus}
            onRequestPart={handleRequestPartFromRack}
          />
        )}

        {activeSection === 'storage' && (
          <StorageManagementView
            rackMap={rackMap}
            parts={parts}
            onUpdateRackStatus={handleUpdateRackStatus}
            onRequestPart={handleRequestPartFromRack}
            onNavigate={(section) => setActiveSection(section)}
          />
        )}

        {activeSection === 'products' && (
          <InventoryTab
            parts={parts}
            partPhotos={partPhotos}
            requests={history}
            isSignedIn={Boolean(firebaseUser)}
            isAdmin={isAdmin}
            firestoreSeeded={firestoreSeeded}
            onAdjustStock={handleAdjustStock}
            onAddPart={handleAddPart}
            onUploadPartPhoto={handleUploadPartPhoto}
            onSeedFirestore={handleSeedFirestore}
          />
        )}

        {activeSection === 'history' && (
          <HistoryTab
            requests={history}
            isAdmin={isAdmin}
            isSignedIn={Boolean(firebaseUser)}
            onLoadRequestDetails={handleLoadRequestDetails}
            onUpdateStatus={handleUpdateRequestStatus}
            onUploadAttachment={handleUploadRequestAttachment}
          />
        )}

        {activeSection === 'hrm' && (
          <HrmModule
            employees={employees}
            attendance={attendance}
            isSignedIn={Boolean(firebaseUser)}
            isAdmin={isAdmin}
            onSaveEmployee={handleSaveEmployee}
            onDeleteEmployee={handleDeleteEmployee}
            onSaveAttendance={handleSaveAttendance}
            onNotify={pushToast}
          />
        )}

        {activeSection === 'crm' && (
          <CrmModule
            leads={crmLeads}
            isSignedIn={Boolean(firebaseUser)}
            isAdmin={isAdmin}
            onSaveLead={handleSaveCrmLead}
            onDeleteLead={handleDeleteCrmLead}
            onNotify={pushToast}
          />
        )}

        {activeSection === 'finance' && (
          <FinanceModule isSignedIn={Boolean(firebaseUser)} onNotify={pushToast} />
        )}

        {activeSection === 'purchasing' && (
          <PurchasingModule isSignedIn={Boolean(firebaseUser)} onNotify={pushToast} />
        )}

        {activeSection === 'erp' && (
          <ErpModule
            orders={erpOrders}
            isSignedIn={Boolean(firebaseUser)}
            onSaveOrder={handleSaveErpOrder}
            onDeleteOrder={handleDeleteErpOrder}
          />
        )}

        {activeSection === 'mes' && (
          <MesModule
            workOrders={mesWorkOrders}
            isSignedIn={Boolean(firebaseUser)}
            onSaveWorkOrder={handleSaveMesWorkOrder}
            onDeleteWorkOrder={handleDeleteMesWorkOrder}
          />
        )}

        {activeSection === 'requester' && (
          <div className="space-y-4">
            {/* Part Requester System Teal Header Banner */}
            <div className="bg-[#0097a7] text-white rounded-xl px-4 sm:px-5 h-13 flex items-center justify-between gap-4 shadow-xs">
              <div className="flex items-center gap-2.5 min-w-0">
                <PackageCheck className="w-5 h-5 shrink-0" />
                <h2 className="text-sm sm:text-base font-bold tracking-tight whitespace-nowrap truncate">
                  WMS - PART REQUESTER SYSTEM
                </h2>
              </div>

              <div className="flex items-center gap-4 text-xs font-medium shrink-0">
                <span className="hidden sm:inline-flex items-center gap-1.5 whitespace-nowrap">
                  <ClipboardList className="w-3.5 h-3.5 opacity-90" />
                  Today:
                  <strong className="font-mono tabular-nums">{requestsToday}</strong>
                </span>
                <span className="hidden sm:inline text-white/40">|</span>
                <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
                  Low Stock:
                  <strong className="font-mono tabular-nums px-1.5 py-0.5 rounded bg-white/15">
                    {lowStockCount}
                  </strong>
                </span>
              </div>
            </div>

            {/* Part Requester Navigation Sub-Tabs */}
            <nav
              className="bg-white border border-slate-200 rounded-lg px-2 pt-2 shadow-xs flex items-center gap-1 overflow-x-auto"
              aria-label="Part requester navigation"
            >
              <button
                type="button"
                onClick={() => setActiveTab('request')}
                className={`px-4 py-2.5 text-xs font-semibold border-b-2 transition-colors whitespace-nowrap shrink-0 inline-flex items-center gap-1.5 ${
                  activeTab === 'request'
                    ? 'border-[#0097a7] text-[#00838f]'
                    : 'border-transparent text-slate-600 hover:text-slate-900'
                }`}
              >
                <ClipboardList className="w-3.5 h-3.5" />
                REQUEST FORM
              </button>

              <button
                type="button"
                onClick={() => setActiveTab('history')}
                className={`px-4 py-2.5 text-xs font-semibold border-b-2 transition-colors whitespace-nowrap shrink-0 inline-flex items-center gap-1.5 ${
                  activeTab === 'history'
                    ? 'border-[#0097a7] text-[#00838f]'
                    : 'border-transparent text-slate-600 hover:text-slate-900'
                }`}
              >
                <History className="w-3.5 h-3.5" />
                HISTORY
                <span className="font-mono tabular-nums text-[11px] text-slate-500">
                  ({history.length})
                </span>
              </button>

              <button
                type="button"
                onClick={() => setActiveTab('inventory')}
                className={`px-4 py-2.5 text-xs font-semibold border-b-2 transition-colors whitespace-nowrap shrink-0 inline-flex items-center gap-1.5 ${
                  activeTab === 'inventory'
                    ? 'border-[#0097a7] text-[#00838f]'
                    : 'border-transparent text-slate-600 hover:text-slate-900'
                }`}
              >
                <Boxes className="w-3.5 h-3.5" />
                INVENTORY OVERVIEW
              </button>
            </nav>

            {activeTab === 'request' && (
              <div className="space-y-4">
                <div className="grid grid-cols-1 lg:grid-cols-12 xl:grid-cols-[minmax(0,1.3fr)_minmax(0,1.2fr)_250px] gap-4 items-stretch">
                  <div className="lg:col-span-6 xl:col-span-1 flex flex-col min-w-0">
                    <ItemSearchPanel
                      parts={parts}
                      selectedPartId={selectedPart?.id ?? null}
                      onSelectPart={(part) => setSelectedPartId(part.id)}
                    />
                  </div>
                  <div className="lg:col-span-6 xl:col-span-1 flex flex-col min-w-0">
                    <ItemDetailsPanel
                      part={selectedPart}
                      partPhotoUrl={selectedPart ? partPhotos[selectedPart.id] : undefined}
                      onAddToCart={handleAddToCart}
                      onUploadPartPhoto={handleUploadPartPhoto}
                      onWarn={(title, description) => pushToast('warning', title, description)}
                    />
                  </div>
                  <div className="lg:col-span-12 xl:col-span-1 flex flex-col min-w-0">
                    <ProfilePanel
                      profile={profile}
                      authEmail={firebaseUser?.email ?? null}
                      isSignedIn={Boolean(firebaseUser)}
                      isAdmin={isAdmin}
                      firebaseConnected={firebaseConnected}
                      onSignIn={handleSignIn}
                      onSignOut={handleSignOut}
                      onSaveProfile={handleSaveProfile}
                      onUploadAvatar={handleUploadAvatar}
                    />
                  </div>
                </div>

                <CartPanel
                  items={cart}
                  selectedIds={selectedCartIds}
                  onToggleRow={handleToggleCartRow}
                  onToggleAll={handleToggleCartAll}
                  onDeleteSelected={handleDeleteSelected}
                  onSubmitRequest={handleSubmitRequest}
                  onCancelOrLogout={() => setShowCancelModal(true)}
                  submitting={submittingRequest}
                />
              </div>
            )}

            {activeTab === 'history' && (
              <HistoryTab
                requests={history}
                isAdmin={isAdmin}
                isSignedIn={Boolean(firebaseUser)}
                onLoadRequestDetails={handleLoadRequestDetails}
                onUpdateStatus={handleUpdateRequestStatus}
                onUploadAttachment={handleUploadRequestAttachment}
              />
            )}

            {activeTab === 'inventory' && (
              <InventoryTab
                parts={parts}
                partPhotos={partPhotos}
                requests={history}
                isSignedIn={Boolean(firebaseUser)}
                isAdmin={isAdmin}
                firestoreSeeded={firestoreSeeded}
                onAdjustStock={handleAdjustStock}
                onAddPart={handleAddPart}
                onUploadPartPhoto={handleUploadPartPhoto}
                onSeedFirestore={handleSeedFirestore}
              />
            )}
          </div>
        )}
      </main>

      {/* Floating copyright footer */}
      <footer className="fixed bottom-3 left-1/2 -translate-x-1/2 z-30 max-w-[calc(100vw-1.5rem)] px-4 py-1.5 bg-white/95 backdrop-blur-xs border border-slate-200/90 rounded-full shadow-md text-[11px] sm:text-xs text-slate-600 whitespace-nowrap truncate">
        &copy; {new Date().getFullYear()} <strong className="text-slate-800">PT Sepuh Trismatek Nusa</strong>. All rights reserved.
      </footer>

      <ConfirmModal
        open={showCancelModal}
        title="Cancel Request or Logout"
        message="Clear all items from the current cart, or sign out and return to the sign-in page?"
        confirmLabel="Clear Cart"
        secondaryLabel="Sign Out"
        tone="amber"
        onConfirm={() => {
          setCart([]);
          setSelectedCartIds([]);
          setShowCancelModal(false);
          pushToast('info', 'Cart cleared', 'Material request form has been reset.');
        }}
        onSecondary={async () => {
          setShowCancelModal(false);
          await handleSignOut();
        }}
        onCancel={() => setShowCancelModal(false)}
      />

      <ToastContainer toasts={toasts} onDismiss={dismissToast} />
    </div>
  );
}
