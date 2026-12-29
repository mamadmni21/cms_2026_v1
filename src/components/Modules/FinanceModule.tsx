import { useEffect, useMemo, useState } from 'react';
import { doc, getDoc, serverTimestamp, setDoc } from 'firebase/firestore';
import {
  ArrowDownLeft,
  ArrowUpRight,
  Download,
  FileText,
  Plus,
  Search,
  Trash2,
  Wallet,
  X,
} from 'lucide-react';
import { auth, db } from '../../lib/firebase';
import { WMS_LIMITS } from '../../types/wms';
import { ConfirmModal } from '../ConfirmModal';

type FinanceTab = 'ledger' | 'invoices' | 'budgets';
type TxType = 'Income' | 'Expense';
type InvoiceKind = 'AR' | 'AP';
type InvoiceStatus = 'Draft' | 'Sent' | 'Paid' | 'Overdue';

interface FinanceTransaction {
  id: string;
  date: string;
  refNo: string;
  description: string;
  category: string;
  account: string;
  type: TxType;
  amount: number;
  status: 'Posted' | 'Pending';
}

interface FinanceInvoice {
  id: string;
  invoiceNo: string;
  kind: InvoiceKind;
  counterparty: string;
  issueDate: string;
  dueDate: string;
  amount: number;
  status: InvoiceStatus;
  notes: string;
}

interface DepartmentBudget {
  id: string;
  department: string;
  allocated: number;
  spent: number;
  period: string;
}

interface FinanceState {
  transactions: FinanceTransaction[];
  invoices: FinanceInvoice[];
  budgets: DepartmentBudget[];
}

interface FinanceModuleProps {
  isSignedIn: boolean;
  onNotify?: (type: 'success' | 'error' | 'warning' | 'info', title: string, desc?: string) => void;
}

const STORAGE_KEY = 'trixula_finance_state_v1';

const SEED_FINANCE: FinanceState = {
  transactions: [
    {
      id: 'TX-101',
      date: '2026-12-20',
      refNo: 'JV-2026-0141',
      description: 'Customer settlement — PT Astra Komponen',
      category: 'Product Sales',
      account: 'BCA Corporate',
      type: 'Income',
      amount: 145000000,
      status: 'Posted',
    },
    {
      id: 'TX-102',
      date: '2026-12-22',
      refNo: 'JV-2026-0142',
      description: 'Raw steel coil procurement batch #B-44',
      category: 'Raw Materials',
      account: 'Mandiri Ops',
      type: 'Expense',
      amount: 68500000,
      status: 'Posted',
    },
    {
      id: 'TX-103',
      date: '2026-12-24',
      refNo: 'JV-2026-0143',
      description: 'Plant electricity & utilities (December)',
      category: 'Utilities',
      account: 'BCA Corporate',
      type: 'Expense',
      amount: 19200000,
      status: 'Posted',
    },
    {
      id: 'TX-104',
      date: '2026-12-26',
      refNo: 'JV-2026-0144',
      description: 'Progress billing — CV Karya Logistik',
      category: 'Service Revenue',
      account: 'BCA Corporate',
      type: 'Income',
      amount: 54000000,
      status: 'Pending',
    },
  ],
  invoices: [
    {
      id: 'INV-201',
      invoiceNo: 'INV-AR-2026-088',
      kind: 'AR',
      counterparty: 'PT Nusantara Elektrik',
      issueDate: '2026-12-10',
      dueDate: '2027-01-09',
      amount: 92500000,
      status: 'Sent',
      notes: 'Net 30 days — industrial housing parts.',
    },
    {
      id: 'INV-202',
      invoiceNo: 'BILL-AP-2026-041',
      kind: 'AP',
      counterparty: 'PT Baja Mandiri Prima',
      issueDate: '2026-12-05',
      dueDate: '2026-12-25',
      amount: 41800000,
      status: 'Overdue',
      notes: 'Coil shipment PO-2026-0211.',
    },
    {
      id: 'INV-203',
      invoiceNo: 'INV-AR-2026-089',
      kind: 'AR',
      counterparty: 'PT Sinar Otomotif',
      issueDate: '2026-12-02',
      dueDate: '2026-12-20',
      amount: 118000000,
      status: 'Paid',
      notes: 'Completed Q4 supply contract.',
    },
  ],
  budgets: [
    { id: 'BDG-1', department: 'Production', allocated: 280000000, spent: 214000000, period: 'Q4 2026' },
    { id: 'BDG-2', department: 'Warehouse & Logistics', allocated: 95000000, spent: 68200000, period: 'Q4 2026' },
    { id: 'BDG-3', department: 'Maintenance', allocated: 60000000, spent: 49500000, period: 'Q4 2026' },
    { id: 'BDG-4', department: 'Sales & CRM', allocated: 75000000, spent: 41000000, period: 'Q4 2026' },
    { id: 'BDG-5', department: 'Human Resources', allocated: 190000000, spent: 162000000, period: 'Q4 2026' },
  ],
};

const formatIdr = (val: number) => `Rp ${Math.round(val).toLocaleString('id-ID')}`;

function csvEscape(value: string | number): string {
  const s = String(value ?? '');
  const safe = /^[=+\-@\t\r]/.test(s) ? `'${s}` : s;
  return `"${safe.replace(/"/g, '""')}"`;
}

function loadLocal(): FinanceState {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return SEED_FINANCE;
    const parsed = JSON.parse(raw) as Partial<FinanceState>;
    return {
      transactions: parsed.transactions ?? SEED_FINANCE.transactions,
      invoices: parsed.invoices ?? SEED_FINANCE.invoices,
      budgets: parsed.budgets ?? SEED_FINANCE.budgets,
    };
  } catch {
    return SEED_FINANCE;
  }
}

export function FinanceModule({ isSignedIn, onNotify }: FinanceModuleProps) {
  const [state, setState] = useState<FinanceState>(() => loadLocal());
  const [tab, setTab] = useState<FinanceTab>('ledger');
  const [search, setSearch] = useState('');
  const [txFilter, setTxFilter] = useState<'ALL' | TxType>('ALL');
  const [invFilter, setInvFilter] = useState<'ALL' | InvoiceKind>('ALL');
  const [showTxModal, setShowTxModal] = useState(false);
  const [showInvModal, setShowInvModal] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<{ kind: 'tx' | 'inv'; id: string; label: string } | null>(null);

  // New transaction form
  const [txDesc, setTxDesc] = useState('');
  const [txCategory, setTxCategory] = useState('Product Sales');
  const [txAccount, setTxAccount] = useState('BCA Corporate');
  const [txType, setTxType] = useState<TxType>('Income');
  const [txAmount, setTxAmount] = useState('25000000');
  const [txDate, setTxDate] = useState(new Date().toISOString().slice(0, 10));

  // New invoice form
  const [invKind, setInvKind] = useState<InvoiceKind>('AR');
  const [invParty, setInvParty] = useState('');
  const [invAmount, setInvAmount] = useState('50000000');
  const [invDueDate, setInvDueDate] = useState(new Date(Date.now() + 30 * 86400000).toISOString().slice(0, 10));
  const [invNotes, setInvNotes] = useState('');

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // ignore storage quota errors
    }
  }, [state]);

  useEffect(() => {
    if (!isSignedIn || !auth.currentUser) return;
    let active = true;
    (async () => {
      try {
        const snap = await getDoc(doc(db, 'financeState', 'workspace'));
        if (!active || !snap.exists()) return;
        const data = snap.data();
        if (typeof data?.payloadJson === 'string') {
          const parsed = JSON.parse(data.payloadJson) as Partial<FinanceState>;
          setState({
            transactions: parsed.transactions ?? SEED_FINANCE.transactions,
            invoices: parsed.invoices ?? SEED_FINANCE.invoices,
            budgets: parsed.budgets ?? SEED_FINANCE.budgets,
          });
        }
      } catch {
        // stay on local snapshot if rules not yet deployed
      }
    })();
    return () => {
      active = false;
    };
  }, [isSignedIn]);

  const persistState = async (next: FinanceState) => {
    setState(next);
    if (!isSignedIn || !auth.currentUser?.uid || !auth.currentUser.emailVerified) return;
    try {
      await setDoc(doc(db, 'financeState', 'workspace'), {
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
    const income = state.transactions
      .filter((t) => t.type === 'Income')
      .reduce((s, t) => s + t.amount, 0);
    const expense = state.transactions
      .filter((t) => t.type === 'Expense')
      .reduce((s, t) => s + t.amount, 0);
    const unpaidAr = state.invoices
      .filter((i) => i.kind === 'AR' && i.status !== 'Paid')
      .reduce((s, i) => s + i.amount, 0);
    const unpaidAp = state.invoices
      .filter((i) => i.kind === 'AP' && i.status !== 'Paid')
      .reduce((s, i) => s + i.amount, 0);
    return { income, expense, net: income - expense, unpaidAr, unpaidAp };
  }, [state]);

  const filteredTx = useMemo(() => {
    const q = search.trim().toLowerCase();
    return state.transactions.filter((t) => {
      if (txFilter !== 'ALL' && t.type !== txFilter) return false;
      if (!q) return true;
      return (
        t.description.toLowerCase().includes(q) ||
        t.refNo.toLowerCase().includes(q) ||
        t.category.toLowerCase().includes(q) ||
        t.account.toLowerCase().includes(q)
      );
    });
  }, [state.transactions, search, txFilter]);

  const filteredInv = useMemo(() => {
    const q = search.trim().toLowerCase();
    return state.invoices.filter((i) => {
      if (invFilter !== 'ALL' && i.kind !== invFilter) return false;
      if (!q) return true;
      return (
        i.invoiceNo.toLowerCase().includes(q) ||
        i.counterparty.toLowerCase().includes(q) ||
        i.notes.toLowerCase().includes(q)
      );
    });
  }, [state.invoices, search, invFilter]);

  const exportLedgerCsv = () => {
    const headers = ['Date', 'Ref No', 'Description', 'Category', 'Account', 'Type', 'Amount (IDR)', 'Status'];
    const rows = state.transactions.map((t) => [
      csvEscape(t.date),
      csvEscape(t.refNo),
      csvEscape(t.description),
      csvEscape(t.category),
      csvEscape(t.account),
      csvEscape(t.type),
      csvEscape(t.amount),
      csvEscape(t.status),
    ]);
    const csv = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `trixula-finance-ledger-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    onNotify?.('success', 'Ledger exported', 'Downloaded CSV report.');
  };

  const handleAddTx = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!txDesc.trim()) return;
    const item: FinanceTransaction = {
      id: `TX-${Date.now().toString(36).toUpperCase()}`,
      date: txDate,
      refNo: `JV-${new Date().getFullYear()}-${String(state.transactions.length + 145).padStart(4, '0')}`,
      description: txDesc.trim(),
      category: txCategory,
      account: txAccount,
      type: txType,
      amount: Math.max(0, Number(txAmount) || 0),
      status: 'Posted',
    };
    await persistState({ ...state, transactions: [item, ...state.transactions] });
    setShowTxModal(false);
    setTxDesc('');
    setTxAmount('25000000');
    onNotify?.('success', 'Transaction recorded', item.refNo);
  };

  const handleAddInv = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!invParty.trim()) return;
    const item: FinanceInvoice = {
      id: `INV-${Date.now().toString(36).toUpperCase()}`,
      invoiceNo: `${invKind === 'AR' ? 'INV-AR' : 'BILL-AP'}-${new Date().getFullYear()}-${String(state.invoices.length + 90).padStart(3, '0')}`,
      kind: invKind,
      counterparty: invParty.trim(),
      issueDate: new Date().toISOString().slice(0, 10),
      dueDate: invDueDate,
      amount: Math.max(0, Number(invAmount) || 0),
      status: 'Draft',
      notes: invNotes.trim(),
    };
    await persistState({ ...state, invoices: [item, ...state.invoices] });
    setShowInvModal(false);
    setInvParty('');
    setInvAmount('50000000');
    setInvNotes('');
    onNotify?.('success', 'Invoice created', item.invoiceNo);
  };

  const invBadge = (status: InvoiceStatus) => {
    switch (status) {
      case 'Paid':
        return 'bg-emerald-50 text-emerald-700 border-emerald-200';
      case 'Overdue':
        return 'bg-red-50 text-red-700 border-red-200';
      case 'Sent':
        return 'bg-sky-50 text-sky-700 border-sky-200';
      default:
        return 'bg-stone-100 text-stone-700 border-stone-200';
    }
  };

  return (
    <div className="space-y-4">
      <div className="bg-white border border-stone-200/90 rounded-2xl p-4 sm:p-5 shadow-xs flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <span className="w-10 h-10 rounded-xl bg-teal-700 text-white flex items-center justify-center shrink-0">
            <Wallet className="w-5 h-5" />
          </span>
          <div className="min-w-0">
            <h1 className="text-lg font-semibold tracking-tight text-stone-900">
              Finance &amp; Accounting
            </h1>
            <p className="text-xs text-stone-500">
              Cash flow ledger, AR/AP invoices, and department budget tracking
              {isSignedIn ? ' · synced to Firestore' : ' · local preview mode'}.
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={exportLedgerCsv}
            className="h-9 px-3 rounded-lg border border-stone-200 bg-white hover:bg-stone-50 text-stone-700 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            Export CSV
          </button>
          <button
            type="button"
            onClick={() => (tab === 'invoices' ? setShowInvModal(true) : setShowTxModal(true))}
            className="h-9 px-3.5 rounded-lg bg-teal-700 hover:bg-teal-800 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            {tab === 'invoices' ? 'New Invoice / Bill' : 'Record Transaction'}
          </button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="bg-white border border-stone-200/90 rounded-2xl p-4 shadow-xs">
          <p className="text-xs text-stone-500 flex items-center gap-1">
            <ArrowDownLeft className="w-3.5 h-3.5 text-emerald-600" /> Total Cash In
          </p>
          <p className="text-lg font-semibold font-mono tabular-nums text-emerald-700 mt-1">
            {formatIdr(kpis.income)}
          </p>
        </div>
        <div className="bg-white border border-stone-200/90 rounded-2xl p-4 shadow-xs">
          <p className="text-xs text-stone-500 flex items-center gap-1">
            <ArrowUpRight className="w-3.5 h-3.5 text-red-600" /> Total Cash Out
          </p>
          <p className="text-lg font-semibold font-mono tabular-nums text-red-700 mt-1">
            {formatIdr(kpis.expense)}
          </p>
        </div>
        <div className="bg-white border border-stone-200/90 rounded-2xl p-4 shadow-xs">
          <p className="text-xs text-stone-500">Net Cash Flow</p>
          <p
            className={`text-lg font-semibold font-mono tabular-nums mt-1 ${
              kpis.net >= 0 ? 'text-stone-900' : 'text-red-700'
            }`}
          >
            {formatIdr(kpis.net)}
          </p>
        </div>
        <div className="bg-white border border-stone-200/90 rounded-2xl p-4 shadow-xs">
          <p className="text-xs text-stone-500">Open AR / AP</p>
          <p className="text-sm font-semibold font-mono tabular-nums text-sky-700 mt-1">
            AR: {formatIdr(kpis.unpaidAr)}
          </p>
          <p className="text-xs font-mono tabular-nums text-amber-700 mt-0.5">
            AP: {formatIdr(kpis.unpaidAp)}
          </p>
        </div>
      </div>

      {/* Sub-tabs */}
      <div className="bg-white border border-stone-200/90 rounded-2xl shadow-xs overflow-hidden">
        <div className="p-3 sm:p-4 border-b border-stone-200/80 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
          <div className="flex flex-wrap items-center gap-1 p-1 bg-stone-100 rounded-xl w-fit">
            {(
              [
                ['ledger', 'Cash Flow & Journal'],
                ['invoices', 'Invoices (AR / AP)'],
                ['budgets', 'Budgets vs Actual'],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setTab(key)}
                className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
                  tab === key ? 'bg-white text-stone-900 shadow-xs' : 'text-stone-600 hover:text-stone-900'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          {tab !== 'budgets' && (
            <div className="flex flex-wrap items-center gap-2">
              {tab === 'ledger' ? (
                <div className="flex items-center gap-1 p-1 bg-stone-100 rounded-lg">
                  {(['ALL', 'Income', 'Expense'] as const).map((f) => (
                    <button
                      key={f}
                      type="button"
                      onClick={() => setTxFilter(f)}
                      className={`px-2 py-1 text-[11px] font-semibold rounded-md cursor-pointer ${
                        txFilter === f ? 'bg-white text-stone-900 shadow-xs' : 'text-stone-600'
                      }`}
                    >
                      {f === 'ALL' ? 'All' : f}
                    </button>
                  ))}
                </div>
              ) : (
                <div className="flex items-center gap-1 p-1 bg-stone-100 rounded-lg">
                  {(['ALL', 'AR', 'AP'] as const).map((f) => (
                    <button
                      key={f}
                      type="button"
                      onClick={() => setInvFilter(f)}
                      className={`px-2 py-1 text-[11px] font-semibold rounded-md cursor-pointer ${
                        invFilter === f ? 'bg-white text-stone-900 shadow-xs' : 'text-stone-600'
                      }`}
                    >
                      {f === 'ALL' ? 'All' : f === 'AR' ? 'Receivable (AR)' : 'Payable (AP)'}
                    </button>
                  ))}
                </div>
              )}

              <div className="relative">
                <Search className="w-3.5 h-3.5 text-stone-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                <input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search reference, party..."
                  className="h-8 pl-8 pr-3 text-xs border border-stone-200 rounded-lg bg-stone-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-teal-500/30 w-52"
                />
              </div>
            </div>
          )}
        </div>

        {tab === 'ledger' && (
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="bg-stone-50 text-stone-600 border-b border-stone-200/80">
                <tr>
                  <th className="py-2.5 px-4 font-semibold">Date</th>
                  <th className="py-2.5 px-4 font-semibold">Ref No</th>
                  <th className="py-2.5 px-4 font-semibold">Description</th>
                  <th className="py-2.5 px-4 font-semibold">Category</th>
                  <th className="py-2.5 px-4 font-semibold">Account</th>
                  <th className="py-2.5 px-4 font-semibold text-right">Amount</th>
                  <th className="py-2.5 px-4 font-semibold">Status</th>
                  <th className="py-2.5 px-4 font-semibold text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100">
                {filteredTx.map((tx) => (
                  <tr key={tx.id} className="hover:bg-stone-50/70">
                    <td className="py-2.5 px-4 font-mono text-stone-600 whitespace-nowrap">{tx.date}</td>
                    <td className="py-2.5 px-4 font-mono font-semibold text-stone-900 whitespace-nowrap">{tx.refNo}</td>
                    <td className="py-2.5 px-4 text-stone-800">{tx.description}</td>
                    <td className="py-2.5 px-4 text-stone-600 whitespace-nowrap">{tx.category}</td>
                    <td className="py-2.5 px-4 text-stone-600 whitespace-nowrap">{tx.account}</td>
                    <td
                      className={`py-2.5 px-4 font-mono tabular-nums font-semibold text-right whitespace-nowrap ${
                        tx.type === 'Income' ? 'text-emerald-700' : 'text-red-700'
                      }`}
                    >
                      {tx.type === 'Income' ? '+' : '-'}
                      {formatIdr(tx.amount)}
                    </td>
                    <td className="py-2.5 px-4 whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => {
                          const next = {
                            ...state,
                            transactions: state.transactions.map((row) =>
                              row.id === tx.id
                                ? { ...row, status: (row.status === 'Posted' ? 'Pending' : 'Posted') as 'Posted' | 'Pending' }
                                : row
                            ),
                          };
                          void persistState(next);
                        }}
                        className={`text-[11px] font-semibold px-2 py-0.5 rounded-md border cursor-pointer ${
                          tx.status === 'Posted'
                            ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                            : 'bg-amber-50 text-amber-800 border-amber-200'
                        }`}
                      >
                        {tx.status}
                      </button>
                    </td>
                    <td className="py-2.5 px-4 text-right">
                      <button
                        type="button"
                        onClick={() => setDeleteTarget({ kind: 'tx', id: tx.id, label: tx.refNo })}
                        className="p-1.5 text-stone-400 hover:text-red-600 hover:bg-red-50 rounded-lg cursor-pointer"
                        aria-label={`Delete ${tx.refNo}`}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                ))}
                {filteredTx.length === 0 && (
                  <tr>
                    <td colSpan={8} className="py-10 text-center text-stone-500">
                      No transactions match the current filter.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}

        {tab === 'invoices' && (
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="bg-stone-50 text-stone-600 border-b border-stone-200/80">
                <tr>
                  <th className="py-2.5 px-4 font-semibold">Invoice No</th>
                  <th className="py-2.5 px-4 font-semibold">Type</th>
                  <th className="py-2.5 px-4 font-semibold">Counterparty</th>
                  <th className="py-2.5 px-4 font-semibold">Due Date</th>
                  <th className="py-2.5 px-4 font-semibold text-right">Amount</th>
                  <th className="py-2.5 px-4 font-semibold">Status</th>
                  <th className="py-2.5 px-4 font-semibold">Notes</th>
                  <th className="py-2.5 px-4 font-semibold text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100">
                {filteredInv.map((inv) => (
                  <tr key={inv.id} className="hover:bg-stone-50/70">
                    <td className="py-2.5 px-4 font-mono font-semibold text-stone-900 whitespace-nowrap flex items-center gap-1.5">
                      <FileText className="w-3.5 h-3.5 text-teal-600 shrink-0" />
                      {inv.invoiceNo}
                    </td>
                    <td className="py-2.5 px-4 whitespace-nowrap">
                      <span
                        className={`text-[11px] font-semibold px-2 py-0.5 rounded-md border ${
                          inv.kind === 'AR'
                            ? 'bg-sky-50 text-sky-700 border-sky-200'
                            : 'bg-amber-50 text-amber-800 border-amber-200'
                        }`}
                      >
                        {inv.kind === 'AR' ? 'Receivable' : 'Payable'}
                      </span>
                    </td>
                    <td className="py-2.5 px-4 font-medium text-stone-800 whitespace-nowrap">{inv.counterparty}</td>
                    <td className="py-2.5 px-4 font-mono text-stone-600 whitespace-nowrap">{inv.dueDate}</td>
                    <td className="py-2.5 px-4 font-mono tabular-nums font-semibold text-stone-900 text-right whitespace-nowrap">
                      {formatIdr(inv.amount)}
                    </td>
                    <td className="py-2.5 px-4 whitespace-nowrap">
                      <select
                        value={inv.status}
                        onChange={(e) => {
                          const next = {
                            ...state,
                            invoices: state.invoices.map((row) =>
                              row.id === inv.id ? { ...row, status: e.target.value as InvoiceStatus } : row
                            ),
                          };
                          void persistState(next);
                        }}
                        className={`text-[11px] font-semibold px-2 py-0.5 rounded-md border cursor-pointer ${invBadge(inv.status)}`}
                      >
                        {(['Draft', 'Sent', 'Paid', 'Overdue'] as InvoiceStatus[]).map((st) => (
                          <option key={st} value={st}>
                            {st}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="py-2.5 px-4 text-stone-500 max-w-xs truncate">{inv.notes || '—'}</td>
                    <td className="py-2.5 px-4 text-right">
                      <button
                        type="button"
                        onClick={() => setDeleteTarget({ kind: 'inv', id: inv.id, label: inv.invoiceNo })}
                        className="p-1.5 text-stone-400 hover:text-red-600 hover:bg-red-50 rounded-lg cursor-pointer"
                        aria-label={`Delete ${inv.invoiceNo}`}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                ))}
                {filteredInv.length === 0 && (
                  <tr>
                    <td colSpan={8} className="py-10 text-center text-stone-500">
                      No invoices match the current filter.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}

        {tab === 'budgets' && (
          <div className="p-4 grid grid-cols-1 md:grid-cols-2 gap-3">
            {state.budgets.map((b) => {
              const pct = b.allocated > 0 ? Math.min(100, Math.round((b.spent / b.allocated) * 100)) : 0;
              const remaining = b.allocated - b.spent;
              return (
                <div key={b.id} className="p-4 rounded-xl border border-stone-200/90 bg-stone-50/40 space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <p className="text-sm font-semibold text-stone-900">{b.department}</p>
                      <p className="text-[11px] text-stone-500">{b.period}</p>
                    </div>
                    <span className="text-xs font-mono font-semibold text-stone-800">{pct}%</span>
                  </div>
                  <div className="h-2 rounded-full bg-stone-200 overflow-hidden">
                    <div
                      className={`h-full rounded-full ${
                        pct >= 85 ? 'bg-amber-500' : 'bg-teal-600'
                      }`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                  <div className="flex items-center justify-between text-[11px] font-mono tabular-nums text-stone-600">
                    <span>Spent: {formatIdr(b.spent)}</span>
                    <span>Left: {formatIdr(remaining)}</span>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Add Transaction Modal */}
      {showTxModal && (
        <div
          className="fixed inset-0 z-50 bg-stone-900/40 backdrop-blur-[1px] flex items-center justify-center p-4"
          onClick={() => setShowTxModal(false)}
        >
          <div
            className="bg-white border border-stone-200 rounded-2xl shadow-xl w-full max-w-md overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-4 border-b border-stone-100 flex items-center justify-between">
              <h2 className="text-sm font-semibold text-stone-900">Record Journal Transaction</h2>
              <button type="button" onClick={() => setShowTxModal(false)} className="p-1 text-stone-400 hover:text-stone-700 cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleAddTx} className="p-5 space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <label className="block space-y-1">
                  <span className="font-medium text-stone-700">Type</span>
                  <select value={txType} onChange={(e) => setTxType(e.target.value as TxType)} className="w-full h-9 px-2.5 border border-stone-200 rounded-lg bg-white">
                    <option value="Income">Income (Cash In)</option>
                    <option value="Expense">Expense (Cash Out)</option>
                  </select>
                </label>
                <label className="block space-y-1">
                  <span className="font-medium text-stone-700">Date</span>
                  <input type="date" value={txDate} onChange={(e) => setTxDate(e.target.value)} className="w-full h-9 px-2.5 border border-stone-200 rounded-lg" />
                </label>
              </div>
              <label className="block space-y-1">
                <span className="font-medium text-stone-700">Description</span>
                <input required value={txDesc} onChange={(e) => setTxDesc(e.target.value)} placeholder="Vendor settlement or customer payment" className="w-full h-9 px-3 border border-stone-200 rounded-lg" />
              </label>
              <div className="grid grid-cols-2 gap-3">
                <label className="block space-y-1">
                  <span className="font-medium text-stone-700">Category</span>
                  <input value={txCategory} onChange={(e) => setTxCategory(e.target.value)} className="w-full h-9 px-3 border border-stone-200 rounded-lg" />
                </label>
                <label className="block space-y-1">
                  <span className="font-medium text-stone-700">Account</span>
                  <input value={txAccount} onChange={(e) => setTxAccount(e.target.value)} className="w-full h-9 px-3 border border-stone-200 rounded-lg" />
                </label>
              </div>
              <label className="block space-y-1">
                <span className="font-medium text-stone-700">Amount (IDR)</span>
                <input type="number" min={0} required value={txAmount} onChange={(e) => setTxAmount(e.target.value)} className="w-full h-9 px-3 border border-stone-200 rounded-lg font-mono" />
              </label>
              <div className="pt-2 flex justify-end gap-2">
                <button type="button" onClick={() => setShowTxModal(false)} className="h-9 px-4 rounded-lg border border-stone-200 text-stone-700 font-medium cursor-pointer">
                  Cancel
                </button>
                <button type="submit" className="h-9 px-4 rounded-lg bg-teal-700 hover:bg-teal-800 text-white font-semibold cursor-pointer">
                  Save Entry
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Add Invoice Modal */}
      {showInvModal && (
        <div
          className="fixed inset-0 z-50 bg-stone-900/40 backdrop-blur-[1px] flex items-center justify-center p-4"
          onClick={() => setShowInvModal(false)}
        >
          <div
            className="bg-white border border-stone-200 rounded-2xl shadow-xl w-full max-w-md overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-4 border-b border-stone-100 flex items-center justify-between">
              <h2 className="text-sm font-semibold text-stone-900">New Invoice / Bill</h2>
              <button type="button" onClick={() => setShowInvModal(false)} className="p-1 text-stone-400 hover:text-stone-700 cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleAddInv} className="p-5 space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <label className="block space-y-1">
                  <span className="font-medium text-stone-700">Type</span>
                  <select value={invKind} onChange={(e) => setInvKind(e.target.value as InvoiceKind)} className="w-full h-9 px-2.5 border border-stone-200 rounded-lg bg-white">
                    <option value="AR">Receivable (Customer)</option>
                    <option value="AP">Payable (Vendor Bill)</option>
                  </select>
                </label>
                <label className="block space-y-1">
                  <span className="font-medium text-stone-700">Due Date</span>
                  <input type="date" value={invDueDate} onChange={(e) => setInvDueDate(e.target.value)} className="w-full h-9 px-2.5 border border-stone-200 rounded-lg" />
                </label>
              </div>
              <label className="block space-y-1">
                <span className="font-medium text-stone-700">Counterparty</span>
                <input required value={invParty} onChange={(e) => setInvParty(e.target.value)} placeholder="PT Customer / Vendor Name" className="w-full h-9 px-3 border border-stone-200 rounded-lg" />
              </label>
              <label className="block space-y-1">
                <span className="font-medium text-stone-700">Amount (IDR)</span>
                <input type="number" min={0} required value={invAmount} onChange={(e) => setInvAmount(e.target.value)} className="w-full h-9 px-3 border border-stone-200 rounded-lg font-mono" />
              </label>
              <label className="block space-y-1">
                <span className="font-medium text-stone-700">Notes</span>
                <textarea rows={2} value={invNotes} onChange={(e) => setInvNotes(e.target.value)} className="w-full p-2.5 border border-stone-200 rounded-lg" />
              </label>
              <div className="pt-2 flex justify-end gap-2">
                <button type="button" onClick={() => setShowInvModal(false)} className="h-9 px-4 rounded-lg border border-stone-200 text-stone-700 font-medium cursor-pointer">
                  Cancel
                </button>
                <button type="submit" className="h-9 px-4 rounded-lg bg-teal-700 hover:bg-teal-800 text-white font-semibold cursor-pointer">
                  Create
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Delete Finance Record"
        message={deleteTarget ? `Remove ${deleteTarget.label} from Finance records?` : ''}
        confirmLabel="Delete"
        tone="red"
        onConfirm={async () => {
          if (deleteTarget) {
            if (deleteTarget.kind === 'tx') {
              await persistState({
                ...state,
                transactions: state.transactions.filter((t) => t.id !== deleteTarget.id),
              });
            } else {
              await persistState({
                ...state,
                invoices: state.invoices.filter((i) => i.id !== deleteTarget.id),
              });
            }
          }
          setDeleteTarget(null);
        }}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
