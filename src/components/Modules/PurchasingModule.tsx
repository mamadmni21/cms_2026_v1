import { useEffect, useMemo, useState } from 'react';
import { doc, getDoc, serverTimestamp, setDoc } from 'firebase/firestore';
import {
  ArrowRight,
  Building2,
  CheckCircle2,
  Download,
  Plus,
  Search,
  ShoppingCart,
  Trash2,
  X,
} from 'lucide-react';
import { auth, db } from '../../lib/firebase';
import { WMS_LIMITS } from '../../types/wms';
import { ConfirmModal } from '../ConfirmModal';

type PurchasingTab = 'pr' | 'po' | 'vendors';
type PrStatus = 'Pending' | 'Approved' | 'Rejected' | 'Converted';
type PoStatus = 'Draft' | 'Ordered' | 'Partially Received' | 'Received';

interface PurchaseRequest {
  id: string;
  prNumber: string;
  requester: string;
  department: string;
  itemSummary: string;
  qty: number;
  estTotal: number;
  priority: 'Low' | 'Normal' | 'Urgent';
  status: PrStatus;
  neededBy: string;
}

interface PurchaseOrder {
  id: string;
  poNumber: string;
  vendorName: string;
  itemSummary: string;
  amount: number;
  orderDate: string;
  etaDate: string;
  status: PoStatus;
  sourcePr?: string;
}

interface Vendor {
  id: string;
  name: string;
  category: string;
  contactName: string;
  email: string;
  phone: string;
  paymentTerms: string;
  leadTimeDays: number;
  rating: number;
}

interface PurchasingState {
  requests: PurchaseRequest[];
  orders: PurchaseOrder[];
  vendors: Vendor[];
}

interface PurchasingModuleProps {
  isSignedIn: boolean;
  onNotify?: (type: 'success' | 'error' | 'warning' | 'info', title: string, desc?: string) => void;
}

const STORAGE_KEY = 'trixula_purchasing_state_v1';

const SEED_PURCHASING: PurchasingState = {
  requests: [
    {
      id: 'PR-101',
      prNumber: 'PR-2026-0301',
      requester: 'Andi Wijaya',
      department: 'Production',
      itemSummary: 'Bearings 6205-2RS (120 pcs)',
      qty: 120,
      estTotal: 14400000,
      priority: 'Urgent',
      status: 'Pending',
      neededBy: '2027-01-05',
    },
    {
      id: 'PR-102',
      prNumber: 'PR-2026-0302',
      requester: 'Siti Rahma',
      department: 'Warehouse',
      itemSummary: 'Stretch Film Wrap 500mm (60 rolls)',
      qty: 60,
      estTotal: 6900000,
      priority: 'Normal',
      status: 'Approved',
      neededBy: '2027-01-12',
    },
  ],
  orders: [
    {
      id: 'PO-201',
      poNumber: 'PO-2026-0211',
      vendorName: 'PT Baja Mandiri Prima',
      itemSummary: 'Cold-rolled steel coil 1.2mm (4 tons)',
      amount: 68500000,
      orderDate: '2026-12-12',
      etaDate: '2026-12-30',
      status: 'Ordered',
    },
    {
      id: 'PO-202',
      poNumber: 'PO-2026-0212',
      vendorName: 'CV Teknik Presisi Jaya',
      itemSummary: 'Hydraulic seal kit & valves',
      amount: 22400000,
      orderDate: '2026-12-18',
      etaDate: '2027-01-03',
      status: 'Partially Received',
    },
  ],
  vendors: [
    {
      id: 'VND-1',
      name: 'PT Baja Mandiri Prima',
      category: 'Raw Materials',
      contactName: 'Hendra Gunawan',
      email: 'sales@bajamandiri.co.id',
      phone: '+62 812-3300-1122',
      paymentTerms: 'Net 30',
      leadTimeDays: 10,
      rating: 4.8,
    },
    {
      id: 'VND-2',
      name: 'CV Teknik Presisi Jaya',
      category: 'Spare Parts',
      contactName: 'Dewi Lestari',
      email: 'order@teknikpresisi.id',
      phone: '+62 811-4455-7788',
      paymentTerms: 'Net 14',
      leadTimeDays: 5,
      rating: 4.6,
    },
    {
      id: 'VND-3',
      name: 'PT Packindo Utama',
      category: 'Packaging',
      contactName: 'Rizky Pratama',
      email: 'cs@packindoutama.co.id',
      phone: '+62 813-9090-2211',
      paymentTerms: 'COD',
      leadTimeDays: 3,
      rating: 4.5,
    },
  ],
};

const formatIdr = (val: number) => `Rp ${Math.round(val).toLocaleString('id-ID')}`;

function csvEscape(value: string | number): string {
  const s = String(value ?? '');
  const safe = /^[=+\-@\t\r]/.test(s) ? `'${s}` : s;
  return `"${safe.replace(/"/g, '""')}"`;
}

function loadLocal(): PurchasingState {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return SEED_PURCHASING;
    const parsed = JSON.parse(raw) as Partial<PurchasingState>;
    return {
      requests: parsed.requests ?? SEED_PURCHASING.requests,
      orders: parsed.orders ?? SEED_PURCHASING.orders,
      vendors: parsed.vendors ?? SEED_PURCHASING.vendors,
    };
  } catch {
    return SEED_PURCHASING;
  }
}

export function PurchasingModule({ isSignedIn, onNotify }: PurchasingModuleProps) {
  const [state, setState] = useState<PurchasingState>(() => loadLocal());
  const [tab, setTab] = useState<PurchasingTab>('pr');
  const [search, setSearch] = useState('');
  const [showPrModal, setShowPrModal] = useState(false);
  const [showVendorModal, setShowVendorModal] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<{ kind: 'pr' | 'po' | 'vendor'; id: string; label: string } | null>(null);

  // PR form
  const [prItem, setPrItem] = useState('');
  const [prDept, setPrDept] = useState('Production');
  const [prRequester, setPrRequester] = useState('');
  const [prQty, setPrQty] = useState('10');
  const [prEst, setPrEst] = useState('5000000');
  const [prPriority, setPrPriority] = useState<'Low' | 'Normal' | 'Urgent'>('Normal');
  const [prNeededBy, setPrNeededBy] = useState(new Date(Date.now() + 10 * 86400000).toISOString().slice(0, 10));

  // Vendor form
  const [vName, setVName] = useState('');
  const [vCategory, setVCategory] = useState('Raw Materials');
  const [vContact, setVContact] = useState('');
  const [vEmail, setVEmail] = useState('');
  const [vPhone, setVPhone] = useState('');
  const [vTerms, setVTerms] = useState('Net 30');
  const [vLead, setVLead] = useState('7');

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // ignore
    }
  }, [state]);

  useEffect(() => {
    if (!isSignedIn || !auth.currentUser) return;
    let active = true;
    (async () => {
      try {
        const snap = await getDoc(doc(db, 'purchasingState', 'workspace'));
        if (!active || !snap.exists()) return;
        const data = snap.data();
        if (typeof data?.payloadJson === 'string') {
          const parsed = JSON.parse(data.payloadJson) as Partial<PurchasingState>;
          setState({
            requests: parsed.requests ?? SEED_PURCHASING.requests,
            orders: parsed.orders ?? SEED_PURCHASING.orders,
            vendors: parsed.vendors ?? SEED_PURCHASING.vendors,
          });
        }
      } catch {
        // keep local cache
      }
    })();
    return () => {
      active = false;
    };
  }, [isSignedIn]);

  const persistState = async (next: PurchasingState) => {
    setState(next);
    if (!isSignedIn || !auth.currentUser?.uid || !auth.currentUser.emailVerified) return;
    try {
      await setDoc(doc(db, 'purchasingState', 'workspace'), {
        orgId: WMS_LIMITS.ORG_ID,
        payloadJson: JSON.stringify(next),
        updatedAt: serverTimestamp(),
        updatedBy: auth.currentUser.uid,
      });
    } catch {
      onNotify?.('warning', 'Saved locally', 'Cloud sync skipped until Firestore permissions allow write.');
    }
  };

  const kpis = useMemo(() => {
    const pendingPrs = state.requests.filter((r) => r.status === 'Pending').length;
    const activePos = state.orders.filter((o) => o.status !== 'Received').length;
    const totalSpend = state.orders.reduce((s, o) => s + o.amount, 0);
    return { pendingPrs, activePos, totalSpend, vendorCount: state.vendors.length };
  }, [state]);

  const handleCreatePr = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!prItem.trim()) return;
    const nextPr: PurchaseRequest = {
      id: `PR-${Date.now().toString(36).toUpperCase()}`,
      prNumber: `PR-${new Date().getFullYear()}-${String(state.requests.length + 303).padStart(4, '0')}`,
      requester: prRequester.trim() || 'Operations Team',
      department: prDept,
      itemSummary: prItem.trim(),
      qty: Math.max(1, Number(prQty) || 1),
      estTotal: Math.max(0, Number(prEst) || 0),
      priority: prPriority,
      status: 'Pending',
      neededBy: prNeededBy,
    };
    await persistState({ ...state, requests: [nextPr, ...state.requests] });
    setShowPrModal(false);
    setPrItem('');
    setPrRequester('');
    onNotify?.('success', 'Purchase request submitted', nextPr.prNumber);
  };

  const convertPrToPo = async (pr: PurchaseRequest) => {
    const vendor = state.vendors[0]?.name ?? 'Preferred Vendor';
    const nextPo: PurchaseOrder = {
      id: `PO-${Date.now().toString(36).toUpperCase()}`,
      poNumber: `PO-${new Date().getFullYear()}-${String(state.orders.length + 213).padStart(4, '0')}`,
      vendorName: vendor,
      itemSummary: pr.itemSummary,
      amount: pr.estTotal,
      orderDate: new Date().toISOString().slice(0, 10),
      etaDate: pr.neededBy,
      status: 'Draft',
      sourcePr: pr.prNumber,
    };
    await persistState({
      ...state,
      requests: state.requests.map((r) => (r.id === pr.id ? { ...r, status: 'Converted' } : r)),
      orders: [nextPo, ...state.orders],
    });
    setTab('po');
    onNotify?.('success', 'Converted to PO', `${pr.prNumber} → ${nextPo.poNumber}`);
  };

  const handleAddVendor = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!vName.trim()) return;
    const nextVendor: Vendor = {
      id: `VND-${Date.now().toString(36).toUpperCase()}`,
      name: vName.trim(),
      category: vCategory,
      contactName: vContact.trim() || 'Account Manager',
      email: vEmail.trim(),
      phone: vPhone.trim(),
      paymentTerms: vTerms,
      leadTimeDays: Math.max(1, Number(vLead) || 7),
      rating: 4.5,
    };
    await persistState({ ...state, vendors: [nextVendor, ...state.vendors] });
    setShowVendorModal(false);
    setVName('');
    setVContact('');
    setVEmail('');
    setVPhone('');
    onNotify?.('success', 'Vendor added', nextVendor.name);
  };

  const exportPoCsv = () => {
    const headers = ['PO Number', 'Vendor', 'Items', 'Amount (IDR)', 'Order Date', 'ETA', 'Status', 'Source PR'];
    const rows = state.orders.map((o) => [
      csvEscape(o.poNumber),
      csvEscape(o.vendorName),
      csvEscape(o.itemSummary),
      csvEscape(o.amount),
      csvEscape(o.orderDate),
      csvEscape(o.etaDate),
      csvEscape(o.status),
      csvEscape(o.sourcePr ?? ''),
    ]);
    const csv = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `trixula-purchase-orders-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    onNotify?.('success', 'PO list exported', 'Downloaded CSV report.');
  };

  const q = search.trim().toLowerCase();

  return (
    <div className="space-y-4">
      <div className="bg-white border border-stone-200/90 rounded-2xl p-4 sm:p-5 shadow-xs flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <span className="w-10 h-10 rounded-xl bg-rose-600 text-white flex items-center justify-center shrink-0">
            <ShoppingCart className="w-5 h-5" />
          </span>
          <div className="min-w-0">
            <h1 className="text-lg font-semibold tracking-tight text-stone-900">
              Purchasing &amp; Procurement
            </h1>
            <p className="text-xs text-stone-500">
              Purchase requests, approval-to-PO workflow, and supplier directory
              {isSignedIn ? ' · synced to Firestore' : ' · local preview mode'}.
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={exportPoCsv}
            className="h-9 px-3 rounded-lg border border-stone-200 bg-white hover:bg-stone-50 text-stone-700 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            Export PO CSV
          </button>
          <button
            type="button"
            onClick={() => (tab === 'vendors' ? setShowVendorModal(true) : setShowPrModal(true))}
            className="h-9 px-3.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            {tab === 'vendors' ? 'Add Vendor' : 'New Purchase Request'}
          </button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="bg-white border border-stone-200/90 rounded-2xl p-4 shadow-xs">
          <p className="text-xs text-stone-500">Pending PRs</p>
          <p className="text-2xl font-semibold font-mono tabular-nums text-amber-700 mt-1">
            {kpis.pendingPrs}
          </p>
        </div>
        <div className="bg-white border border-stone-200/90 rounded-2xl p-4 shadow-xs">
          <p className="text-xs text-stone-500">Active POs</p>
          <p className="text-2xl font-semibold font-mono tabular-nums text-rose-700 mt-1">
            {kpis.activePos}
          </p>
        </div>
        <div className="bg-white border border-stone-200/90 rounded-2xl p-4 shadow-xs">
          <p className="text-xs text-stone-500">Committed Spend</p>
          <p className="text-lg font-semibold font-mono tabular-nums text-stone-900 mt-1">
            {formatIdr(kpis.totalSpend)}
          </p>
        </div>
        <div className="bg-white border border-stone-200/90 rounded-2xl p-4 shadow-xs">
          <p className="text-xs text-stone-500">Approved Vendors</p>
          <p className="text-2xl font-semibold font-mono tabular-nums text-emerald-700 mt-1">
            {kpis.vendorCount}
          </p>
        </div>
      </div>

      <div className="bg-white border border-stone-200/90 rounded-2xl shadow-xs overflow-hidden">
        <div className="p-3 sm:p-4 border-b border-stone-200/80 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
          <div className="flex flex-wrap items-center gap-1 p-1 bg-stone-100 rounded-xl w-fit">
            {(
              [
                ['pr', 'Purchase Requests'],
                ['po', 'Purchase Orders'],
                ['vendors', 'Vendors'],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setTab(key)}
                className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors cursor-pointer ${
                  tab === key ? 'bg-white text-stone-900 shadow-xs' : 'text-stone-600 hover:text-stone-900'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <div className="relative">
            <Search className="w-3.5 h-3.5 text-stone-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search PR/PO, item, vendor..."
              className="h-8 pl-8 pr-3 text-xs border border-stone-200 rounded-lg bg-stone-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-rose-500/30 w-60"
            />
          </div>
        </div>

        {tab === 'pr' && (
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="bg-stone-50 text-stone-600 border-b border-stone-200/80">
                <tr>
                  <th className="py-2.5 px-4 font-semibold">PR No</th>
                  <th className="py-2.5 px-4 font-semibold">Item Summary</th>
                  <th className="py-2.5 px-4 font-semibold">Requester</th>
                  <th className="py-2.5 px-4 font-semibold">Priority</th>
                  <th className="py-2.5 px-4 font-semibold text-right">Est. Total</th>
                  <th className="py-2.5 px-4 font-semibold">Needed By</th>
                  <th className="py-2.5 px-4 font-semibold">Status</th>
                  <th className="py-2.5 px-4 font-semibold text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100">
                {state.requests
                  .filter(
                    (r) =>
                      !q ||
                      r.prNumber.toLowerCase().includes(q) ||
                      r.itemSummary.toLowerCase().includes(q) ||
                      r.requester.toLowerCase().includes(q)
                  )
                  .map((pr) => (
                    <tr key={pr.id} className="hover:bg-stone-50/70">
                      <td className="py-2.5 px-4 font-mono font-semibold text-stone-900 whitespace-nowrap">{pr.prNumber}</td>
                      <td className="py-2.5 px-4 text-stone-800">{pr.itemSummary}</td>
                      <td className="py-2.5 px-4 text-stone-600 whitespace-nowrap">
                        {pr.requester} <span className="text-stone-400">· {pr.department}</span>
                      </td>
                      <td className="py-2.5 px-4 whitespace-nowrap">
                        <span
                          className={`text-[11px] font-semibold px-2 py-0.5 rounded-md border ${
                            pr.priority === 'Urgent'
                              ? 'bg-red-50 text-red-700 border-red-200'
                              : pr.priority === 'Low'
                              ? 'bg-stone-100 text-stone-600 border-stone-200'
                              : 'bg-sky-50 text-sky-700 border-sky-200'
                          }`}
                        >
                          {pr.priority}
                        </span>
                      </td>
                      <td className="py-2.5 px-4 font-mono tabular-nums font-semibold text-right whitespace-nowrap">
                        {formatIdr(pr.estTotal)}
                      </td>
                      <td className="py-2.5 px-4 font-mono text-stone-600 whitespace-nowrap">{pr.neededBy}</td>
                      <td className="py-2.5 px-4 whitespace-nowrap">
                        <span
                          className={`text-[11px] font-semibold px-2 py-0.5 rounded-md border ${
                            pr.status === 'Approved' || pr.status === 'Converted'
                              ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                              : pr.status === 'Rejected'
                              ? 'bg-red-50 text-red-700 border-red-200'
                              : 'bg-amber-50 text-amber-800 border-amber-200'
                          }`}
                        >
                          {pr.status}
                        </span>
                      </td>
                      <td className="py-2.5 px-4 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1">
                          {pr.status === 'Pending' && (
                            <button
                              type="button"
                              onClick={() =>
                                void persistState({
                                  ...state,
                                  requests: state.requests.map((r) =>
                                    r.id === pr.id ? { ...r, status: 'Approved' } : r
                                  ),
                                })
                              }
                              className="h-7 px-2 rounded-md bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer"
                            >
                              <CheckCircle2 className="w-3 h-3" />
                              Approve
                            </button>
                          )}
                          {pr.status === 'Approved' && (
                            <button
                              type="button"
                              onClick={() => void convertPrToPo(pr)}
                              className="h-7 px-2 rounded-md bg-rose-600 hover:bg-rose-700 text-white text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer"
                            >
                              To PO <ArrowRight className="w-3 h-3" />
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => setDeleteTarget({ kind: 'pr', id: pr.id, label: pr.prNumber })}
                            className="p-1.5 text-stone-400 hover:text-red-600 hover:bg-red-50 rounded-lg cursor-pointer"
                            aria-label={`Delete ${pr.prNumber}`}
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
              </tbody>
            </table>
          </div>
        )}

        {tab === 'po' && (
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="bg-stone-50 text-stone-600 border-b border-stone-200/80">
                <tr>
                  <th className="py-2.5 px-4 font-semibold">PO Number</th>
                  <th className="py-2.5 px-4 font-semibold">Vendor</th>
                  <th className="py-2.5 px-4 font-semibold">Items</th>
                  <th className="py-2.5 px-4 font-semibold text-right">Amount</th>
                  <th className="py-2.5 px-4 font-semibold">ETA</th>
                  <th className="py-2.5 px-4 font-semibold">Status</th>
                  <th className="py-2.5 px-4 font-semibold text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100">
                {state.orders
                  .filter(
                    (o) =>
                      !q ||
                      o.poNumber.toLowerCase().includes(q) ||
                      o.vendorName.toLowerCase().includes(q) ||
                      o.itemSummary.toLowerCase().includes(q)
                  )
                  .map((po) => (
                    <tr key={po.id} className="hover:bg-stone-50/70">
                      <td className="py-2.5 px-4 font-mono font-semibold text-stone-900 whitespace-nowrap">
                        {po.poNumber}
                        {po.sourcePr && <span className="block text-[10px] text-stone-400">from {po.sourcePr}</span>}
                      </td>
                      <td className="py-2.5 px-4 font-medium text-stone-800 whitespace-nowrap">{po.vendorName}</td>
                      <td className="py-2.5 px-4 text-stone-700">{po.itemSummary}</td>
                      <td className="py-2.5 px-4 font-mono tabular-nums font-semibold text-right whitespace-nowrap">
                        {formatIdr(po.amount)}
                      </td>
                      <td className="py-2.5 px-4 font-mono text-stone-600 whitespace-nowrap">{po.etaDate}</td>
                      <td className="py-2.5 px-4 whitespace-nowrap">
                        <select
                          value={po.status}
                          onChange={(e) =>
                            void persistState({
                              ...state,
                              orders: state.orders.map((row) =>
                                row.id === po.id ? { ...row, status: e.target.value as PoStatus } : row
                              ),
                            })
                          }
                          className="text-[11px] font-semibold px-2 py-0.5 rounded-md border border-stone-200 bg-white cursor-pointer"
                        >
                          {(['Draft', 'Ordered', 'Partially Received', 'Received'] as PoStatus[]).map((st) => (
                            <option key={st} value={st}>
                              {st}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td className="py-2.5 px-4 text-right">
                        <button
                          type="button"
                          onClick={() => setDeleteTarget({ kind: 'po', id: po.id, label: po.poNumber })}
                          className="p-1.5 text-stone-400 hover:text-red-600 hover:bg-red-50 rounded-lg cursor-pointer"
                          aria-label={`Delete ${po.poNumber}`}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    </tr>
                  ))}
              </tbody>
            </table>
          </div>
        )}

        {tab === 'vendors' && (
          <div className="p-4 grid grid-cols-1 md:grid-cols-3 gap-3">
            {state.vendors
              .filter(
                (v) =>
                  !q ||
                  v.name.toLowerCase().includes(q) ||
                  v.category.toLowerCase().includes(q) ||
                  v.contactName.toLowerCase().includes(q)
              )
              .map((v) => (
                <div key={v.id} className="p-4 rounded-xl border border-stone-200/90 bg-stone-50/40 space-y-2.5">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="w-8 h-8 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 flex items-center justify-center shrink-0">
                        <Building2 className="w-4 h-4" />
                      </span>
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-stone-900 truncate">{v.name}</p>
                        <p className="text-[11px] text-stone-500">{v.category}</p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setDeleteTarget({ kind: 'vendor', id: v.id, label: v.name })}
                      className="p-1 text-stone-400 hover:text-red-600 rounded cursor-pointer"
                      aria-label={`Delete ${v.name}`}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  <div className="text-[11px] text-stone-600 space-y-1">
                    <p>PIC: <strong className="text-stone-800">{v.contactName}</strong></p>
                    <p className="truncate">{v.email || '—'} · {v.phone || '—'}</p>
                    <p className="font-mono text-stone-700">Terms: {v.paymentTerms} · Lead: {v.leadTimeDays}d · ★ {v.rating}</p>
                  </div>
                </div>
              ))}
          </div>
        )}
      </div>

      {/* New PR Modal */}
      {showPrModal && (
        <div className="fixed inset-0 z-50 bg-stone-900/40 flex items-center justify-center p-4" onClick={() => setShowPrModal(false)}>
          <div className="bg-white border border-stone-200 rounded-2xl shadow-xl w-full max-w-md overflow-hidden" onClick={(e) => e.stopPropagation()}>
            <div className="px-5 py-4 border-b border-stone-100 flex items-center justify-between">
              <h2 className="text-sm font-semibold text-stone-900">New Purchase Request</h2>
              <button type="button" onClick={() => setShowPrModal(false)} className="p-1 text-stone-400 hover:text-stone-700 cursor-pointer"><X className="w-4 h-4" /></button>
            </div>
            <form onSubmit={handleCreatePr} className="p-5 space-y-3 text-xs">
              <label className="block space-y-1">
                <span className="font-medium text-stone-700">Item Summary</span>
                <input required value={prItem} onChange={(e) => setPrItem(e.target.value)} placeholder="Steel plates 3mm (50 sheets)" className="w-full h-9 px-3 border border-stone-200 rounded-lg" />
              </label>
              <div className="grid grid-cols-2 gap-3">
                <label className="block space-y-1">
                  <span className="font-medium text-stone-700">Requester</span>
                  <input value={prRequester} onChange={(e) => setPrRequester(e.target.value)} placeholder="Name" className="w-full h-9 px-3 border border-stone-200 rounded-lg" />
                </label>
                <label className="block space-y-1">
                  <span className="font-medium text-stone-700">Department</span>
                  <input value={prDept} onChange={(e) => setPrDept(e.target.value)} className="w-full h-9 px-3 border border-stone-200 rounded-lg" />
                </label>
              </div>
              <div className="grid grid-cols-3 gap-2">
                <label className="block space-y-1">
                  <span className="font-medium text-stone-700">Qty</span>
                  <input type="number" min={1} value={prQty} onChange={(e) => setPrQty(e.target.value)} className="w-full h-9 px-2.5 border border-stone-200 rounded-lg font-mono" />
                </label>
                <label className="block space-y-1 col-span-2">
                  <span className="font-medium text-stone-700">Est. Total (IDR)</span>
                  <input type="number" min={0} value={prEst} onChange={(e) => setPrEst(e.target.value)} className="w-full h-9 px-2.5 border border-stone-200 rounded-lg font-mono" />
                </label>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <label className="block space-y-1">
                  <span className="font-medium text-stone-700">Priority</span>
                  <select value={prPriority} onChange={(e) => setPrPriority(e.target.value as 'Low' | 'Normal' | 'Urgent')} className="w-full h-9 px-2.5 border border-stone-200 rounded-lg bg-white">
                    <option value="Low">Low</option>
                    <option value="Normal">Normal</option>
                    <option value="Urgent">Urgent</option>
                  </select>
                </label>
                <label className="block space-y-1">
                  <span className="font-medium text-stone-700">Needed By</span>
                  <input type="date" value={prNeededBy} onChange={(e) => setPrNeededBy(e.target.value)} className="w-full h-9 px-2.5 border border-stone-200 rounded-lg" />
                </label>
              </div>
              <div className="pt-2 flex justify-end gap-2">
                <button type="button" onClick={() => setShowPrModal(false)} className="h-9 px-4 rounded-lg border border-stone-200 text-stone-700 font-medium cursor-pointer">Cancel</button>
                <button type="submit" className="h-9 px-4 rounded-lg bg-rose-600 hover:bg-rose-700 text-white font-semibold cursor-pointer">Submit PR</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* New Vendor Modal */}
      {showVendorModal && (
        <div className="fixed inset-0 z-50 bg-stone-900/40 flex items-center justify-center p-4" onClick={() => setShowVendorModal(false)}>
          <div className="bg-white border border-stone-200 rounded-2xl shadow-xl w-full max-w-md overflow-hidden" onClick={(e) => e.stopPropagation()}>
            <div className="px-5 py-4 border-b border-stone-100 flex items-center justify-between">
              <h2 className="text-sm font-semibold text-stone-900">Add Supplier / Vendor</h2>
              <button type="button" onClick={() => setShowVendorModal(false)} className="p-1 text-stone-400 hover:text-stone-700 cursor-pointer"><X className="w-4 h-4" /></button>
            </div>
            <form onSubmit={handleAddVendor} className="p-5 space-y-3 text-xs">
              <label className="block space-y-1">
                <span className="font-medium text-stone-700">Vendor Name</span>
                <input required value={vName} onChange={(e) => setVName(e.target.value)} placeholder="PT Supplier Nusantara" className="w-full h-9 px-3 border border-stone-200 rounded-lg" />
              </label>
              <div className="grid grid-cols-2 gap-3">
                <label className="block space-y-1">
                  <span className="font-medium text-stone-700">Category</span>
                  <input value={vCategory} onChange={(e) => setVCategory(e.target.value)} className="w-full h-9 px-3 border border-stone-200 rounded-lg" />
                </label>
                <label className="block space-y-1">
                  <span className="font-medium text-stone-700">PIC Name</span>
                  <input value={vContact} onChange={(e) => setVContact(e.target.value)} className="w-full h-9 px-3 border border-stone-200 rounded-lg" />
                </label>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <label className="block space-y-1">
                  <span className="font-medium text-stone-700">Email</span>
                  <input type="email" value={vEmail} onChange={(e) => setVEmail(e.target.value)} className="w-full h-9 px-3 border border-stone-200 rounded-lg" />
                </label>
                <label className="block space-y-1">
                  <span className="font-medium text-stone-700">Phone</span>
                  <input value={vPhone} onChange={(e) => setVPhone(e.target.value)} className="w-full h-9 px-3 border border-stone-200 rounded-lg" />
                </label>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <label className="block space-y-1">
                  <span className="font-medium text-stone-700">Payment Terms</span>
                  <input value={vTerms} onChange={(e) => setVTerms(e.target.value)} className="w-full h-9 px-3 border border-stone-200 rounded-lg" />
                </label>
                <label className="block space-y-1">
                  <span className="font-medium text-stone-700">Lead Time (days)</span>
                  <input type="number" min={1} value={vLead} onChange={(e) => setVLead(e.target.value)} className="w-full h-9 px-3 border border-stone-200 rounded-lg font-mono" />
                </label>
              </div>
              <div className="pt-2 flex justify-end gap-2">
                <button type="button" onClick={() => setShowVendorModal(false)} className="h-9 px-4 rounded-lg border border-stone-200 text-stone-700 font-medium cursor-pointer">Cancel</button>
                <button type="submit" className="h-9 px-4 rounded-lg bg-rose-600 hover:bg-rose-700 text-white font-semibold cursor-pointer">Save Vendor</button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Delete Purchasing Record"
        message={deleteTarget ? `Remove ${deleteTarget.label} from Purchasing?` : ''}
        confirmLabel="Delete"
        tone="red"
        onConfirm={async () => {
          if (deleteTarget) {
            if (deleteTarget.kind === 'pr') {
              await persistState({ ...state, requests: state.requests.filter((r) => r.id !== deleteTarget.id) });
            } else if (deleteTarget.kind === 'po') {
              await persistState({ ...state, orders: state.orders.filter((o) => o.id !== deleteTarget.id) });
            } else {
              await persistState({ ...state, vendors: state.vendors.filter((v) => v.id !== deleteTarget.id) });
            }
          }
          setDeleteTarget(null);
        }}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
