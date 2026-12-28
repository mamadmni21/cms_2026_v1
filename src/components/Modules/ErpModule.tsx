import { useMemo, useState } from 'react';
import { Landmark, Plus, Search, Trash2, X } from 'lucide-react';
import { ErpOrder, ErpOrderStatus, ErpOrderType } from '../../types/wms';
import { ConfirmModal } from '../ConfirmModal';

interface ErpModuleProps {
  orders: ErpOrder[];
  isSignedIn: boolean;
  onSaveOrder: (order: ErpOrder) => Promise<void>;
  onDeleteOrder: (id: string) => Promise<void>;
}

const ORDER_STATUSES: ErpOrderStatus[] = ['Draft', 'Approved', 'In Progress', 'Completed'];

const formatUsd = (val: number) =>
  `$${Math.round(val).toLocaleString('en-US')}`;

export function ErpModule({ orders, isSignedIn, onSaveOrder, onDeleteOrder }: ErpModuleProps) {
  const [typeFilter, setTypeFilter] = useState<'ALL' | ErpOrderType>('ALL');
  const [statusFilter, setStatusFilter] = useState<'ALL' | ErpOrderStatus>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [showAddModal, setShowAddModal] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<ErpOrder | null>(null);
  const [saving, setSaving] = useState(false);

  const [orderType, setOrderType] = useState<ErpOrderType>('PO');
  const [orderNumber, setOrderNumber] = useState('');
  const [counterparty, setCounterparty] = useState('');
  const [category, setCategory] = useState('Mechanical Parts');
  const [amount, setAmount] = useState('12000');
  const [dueDate, setDueDate] = useState('2027-01-20');
  const [notes, setNotes] = useState('');

  const stats = useMemo(() => {
    const poTotal = orders.filter((o) => o.type === 'PO').reduce((s, o) => s + o.amount, 0);
    const soTotal = orders.filter((o) => o.type === 'SO').reduce((s, o) => s + o.amount, 0);
    const pending = orders.filter((o) => o.status === 'Draft').length;
    return { total: orders.length, poTotal, soTotal, pending };
  }, [orders]);

  const filteredOrders = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return orders.filter((ord) => {
      if (typeFilter !== 'ALL' && ord.type !== typeFilter) return false;
      if (statusFilter !== 'ALL' && ord.status !== statusFilter) return false;
      if (!q) return true;
      return (
        ord.orderNumber.toLowerCase().includes(q) ||
        ord.counterparty.toLowerCase().includes(q) ||
        ord.category.toLowerCase().includes(q)
      );
    });
  }, [orders, typeFilter, statusFilter, searchQuery]);

  const handleCreateOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!counterparty.trim()) return;
    setSaving(true);
    try {
      const code =
        orderNumber.trim().toUpperCase() ||
        `${orderType}-2026-${Math.floor(100 + Math.random() * 900)}`;
      await onSaveOrder({
        id: code,
        orgId: 'pt-stn',
        orderNumber: code,
        type: orderType,
        counterparty: counterparty.trim(),
        category: category.trim() || 'General',
        amount: Math.max(0, Number(amount) || 0),
        status: 'Draft',
        dueDate,
        notes: notes.trim(),
        updatedAt: new Date().toISOString(),
        updatedBy: 'local',
      });
      setShowAddModal(false);
      setOrderNumber('');
      setCounterparty('');
      setAmount('12000');
      setNotes('');
    } finally {
      setSaving(false);
    }
  };

  const statusTone = (status: ErpOrderStatus) => {
    switch (status) {
      case 'Completed':
        return 'bg-emerald-50 text-emerald-700 border-emerald-200';
      case 'Approved':
        return 'bg-sky-50 text-sky-700 border-sky-200';
      case 'In Progress':
        return 'bg-amber-50 text-amber-800 border-amber-200';
      default:
        return 'bg-stone-100 text-stone-600 border-stone-200';
    }
  };

  return (
    <div className="space-y-4">
      {/* Header Banner */}
      <div className="bg-white border border-stone-200/90 rounded-2xl p-4 sm:p-5 shadow-xs flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <span className="w-10 h-10 rounded-xl bg-emerald-600 text-white flex items-center justify-center shrink-0">
            <Landmark className="w-5 h-5" />
          </span>
          <div className="min-w-0">
            <h1 className="text-lg font-semibold tracking-tight text-stone-900">
              Enterprise Resource Planning (ERP)
            </h1>
            <p className="text-xs text-stone-500">
              Procurement purchase orders (PO), customer sales orders (SO), and approvals
              {isSignedIn ? ' · synced to Firestore' : ' · local preview mode'}.
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setShowAddModal(true)}
          className="h-9 px-3.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer transition-colors"
        >
          <Plus className="w-4 h-4" />
          New Order (PO / SO)
        </button>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="bg-white border border-stone-200/90 rounded-2xl p-4 shadow-xs">
          <p className="text-xs text-stone-500">Total Orders</p>
          <p className="text-2xl font-semibold font-mono tabular-nums text-stone-900 mt-1">
            {stats.total}
          </p>
        </div>
        <div className="bg-white border border-stone-200/90 rounded-2xl p-4 shadow-xs">
          <p className="text-xs text-stone-500">Purchase Value (PO)</p>
          <p className="text-2xl font-semibold font-mono tabular-nums text-stone-900 mt-1">
            {formatUsd(stats.poTotal)}
          </p>
        </div>
        <div className="bg-white border border-stone-200/90 rounded-2xl p-4 shadow-xs">
          <p className="text-xs text-stone-500">Sales Value (SO)</p>
          <p className="text-2xl font-semibold font-mono tabular-nums text-emerald-700 mt-1">
            {formatUsd(stats.soTotal)}
          </p>
        </div>
        <div className="bg-white border border-stone-200/90 rounded-2xl p-4 shadow-xs">
          <p className="text-xs text-stone-500">Pending Approvals</p>
          <p className="text-2xl font-semibold font-mono tabular-nums text-amber-600 mt-1">
            {stats.pending}
          </p>
        </div>
      </div>

      {/* Table Card */}
      <div className="bg-white border border-stone-200/90 rounded-2xl shadow-xs overflow-hidden">
        <div className="p-3 sm:p-4 border-b border-stone-200/80 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center gap-1 p-1 bg-stone-100 rounded-xl w-fit">
              {(['ALL', 'PO', 'SO'] as const).map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setTypeFilter(t)}
                  className={`px-3 py-1 text-xs font-semibold rounded-lg transition-colors cursor-pointer ${
                    typeFilter === t
                      ? 'bg-white text-stone-900 shadow-xs'
                      : 'text-stone-600 hover:text-stone-900'
                  }`}
                >
                  {t === 'ALL' ? 'All Types' : t === 'PO' ? 'Purchase (PO)' : 'Sales (SO)'}
                </button>
              ))}
            </div>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as 'ALL' | ErpOrderStatus)}
              className="h-8 px-2.5 text-xs border border-stone-200 rounded-lg bg-stone-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/30"
              aria-label="Filter by order status"
            >
              <option value="ALL">All Statuses</option>
              {ORDER_STATUSES.map((st) => (
                <option key={st} value={st}>
                  {st}
                </option>
              ))}
            </select>
          </div>

          <div className="relative">
            <Search className="w-3.5 h-3.5 text-stone-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search order #, vendor, client..."
              className="h-8 pl-8 pr-3 text-xs border border-stone-200 rounded-lg bg-stone-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/30 w-60"
            />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead className="bg-stone-50 text-stone-600 border-b border-stone-200/80">
              <tr>
                <th className="py-2.5 px-4 font-semibold whitespace-nowrap">Order #</th>
                <th className="py-2.5 px-4 font-semibold whitespace-nowrap">Type</th>
                <th className="py-2.5 px-4 font-semibold whitespace-nowrap">Vendor / Customer</th>
                <th className="py-2.5 px-4 font-semibold whitespace-nowrap">Category</th>
                <th className="py-2.5 px-4 font-semibold whitespace-nowrap text-right">Amount</th>
                <th className="py-2.5 px-4 font-semibold whitespace-nowrap">Due Date</th>
                <th className="py-2.5 px-4 font-semibold whitespace-nowrap">Status</th>
                <th className="py-2.5 px-4 font-semibold text-right whitespace-nowrap">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {filteredOrders.map((ord) => (
                <tr key={ord.id} className="hover:bg-stone-50/70 transition-colors">
                  <td className="py-2.5 px-4 font-mono tabular-nums font-semibold text-stone-900 whitespace-nowrap">
                    {ord.orderNumber}
                  </td>
                  <td className="py-2.5 px-4 whitespace-nowrap">
                    <span
                      className={`inline-block px-2 py-0.5 text-[11px] font-mono font-semibold rounded border ${
                        ord.type === 'SO'
                          ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                          : 'bg-sky-50 text-sky-700 border-sky-200'
                      }`}
                    >
                      {ord.type}
                    </span>
                  </td>
                  <td className="py-2.5 px-4 font-medium text-stone-800 whitespace-nowrap">
                    {ord.counterparty}
                  </td>
                  <td className="py-2.5 px-4 text-stone-600 whitespace-nowrap">{ord.category}</td>
                  <td className="py-2.5 px-4 font-mono tabular-nums font-medium text-stone-900 text-right whitespace-nowrap">
                    {formatUsd(ord.amount)}
                  </td>
                  <td className="py-2.5 px-4 font-mono tabular-nums text-stone-600 whitespace-nowrap">
                    {ord.dueDate || '—'}
                  </td>
                  <td className="py-2.5 px-4 whitespace-nowrap">
                    <select
                      value={ord.status}
                      onChange={(e) =>
                        onSaveOrder({
                          ...ord,
                          status: e.target.value as ErpOrderStatus,
                          updatedAt: new Date().toISOString(),
                        })
                      }
                      aria-label={`Status for ${ord.orderNumber}`}
                      className={`text-[11px] font-semibold px-2 py-1 rounded-md border cursor-pointer focus:outline-none ${statusTone(
                        ord.status
                      )}`}
                    >
                      {ORDER_STATUSES.map((st) => (
                        <option key={st} value={st}>
                          {st}
                        </option>
                      ))}
                    </select>
                  </td>
                  <td className="py-2.5 px-4 text-right whitespace-nowrap">
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(ord)}
                      className="p-1.5 text-stone-400 hover:text-red-600 rounded-lg hover:bg-red-50 transition-colors cursor-pointer"
                      aria-label={`Delete ${ord.orderNumber}`}
                      title="Delete order"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </td>
                </tr>
              ))}
              {filteredOrders.length === 0 && (
                <tr>
                  <td colSpan={8} className="py-10 text-center text-stone-500">
                    No ERP orders match the current filter.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add Order Modal */}
      {showAddModal && (
        <div
          className="fixed inset-0 z-50 bg-stone-900/40 backdrop-blur-[1px] flex items-center justify-center p-4"
          onClick={() => setShowAddModal(false)}
        >
          <div
            className="bg-white border border-stone-200 rounded-2xl shadow-xl w-full max-w-md overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-4 border-b border-stone-100 flex items-center justify-between">
              <h2 className="text-sm font-semibold text-stone-900">Create ERP Order</h2>
              <button
                type="button"
                onClick={() => setShowAddModal(false)}
                className="p-1 text-stone-400 hover:text-stone-700 rounded cursor-pointer"
                aria-label="Close modal"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleCreateOrder} className="p-5 space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <label className="block space-y-1">
                  <span className="font-medium text-stone-700">Order Type</span>
                  <select
                    value={orderType}
                    onChange={(e) => setOrderType(e.target.value as ErpOrderType)}
                    className="w-full h-9 px-2.5 border border-stone-200 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/30"
                  >
                    <option value="PO">Purchase Order (PO)</option>
                    <option value="SO">Sales Order (SO)</option>
                  </select>
                </label>
                <label className="block space-y-1">
                  <span className="font-medium text-stone-700">Order Number</span>
                  <input
                    value={orderNumber}
                    onChange={(e) => setOrderNumber(e.target.value)}
                    placeholder="Auto-generated"
                    className="w-full h-9 px-3 border border-stone-200 rounded-lg font-mono focus:outline-none focus:ring-2 focus:ring-emerald-500/30"
                  />
                </label>
              </div>
              <label className="block space-y-1">
                <span className="font-medium text-stone-700">
                  {orderType === 'PO' ? 'Vendor / Supplier' : 'Customer / Client'}
                </span>
                <input
                  required
                  value={counterparty}
                  onChange={(e) => setCounterparty(e.target.value)}
                  placeholder="PT Indo Supply Utama"
                  className="w-full h-9 px-3 border border-stone-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500/30"
                />
              </label>
              <div className="grid grid-cols-2 gap-3">
                <label className="block space-y-1">
                  <span className="font-medium text-stone-700">Category</span>
                  <input
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    placeholder="Mechanical Parts"
                    className="w-full h-9 px-3 border border-stone-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500/30"
                  />
                </label>
                <label className="block space-y-1">
                  <span className="font-medium text-stone-700">Amount (USD)</span>
                  <input
                    type="number"
                    min={0}
                    required
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                    className="w-full h-9 px-3 border border-stone-200 rounded-lg font-mono focus:outline-none focus:ring-2 focus:ring-emerald-500/30"
                  />
                </label>
              </div>
              <label className="block space-y-1">
                <span className="font-medium text-stone-700">Due Date</span>
                <input
                  type="date"
                  value={dueDate}
                  onChange={(e) => setDueDate(e.target.value)}
                  className="w-full h-9 px-3 border border-stone-200 rounded-lg font-mono focus:outline-none focus:ring-2 focus:ring-emerald-500/30"
                />
              </label>
              <label className="block space-y-1">
                <span className="font-medium text-stone-700">Notes</span>
                <textarea
                  rows={2}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Delivery terms or reference details"
                  className="w-full p-2.5 border border-stone-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500/30"
                />
              </label>
              <div className="pt-3 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="h-9 px-4 rounded-lg border border-stone-200 text-stone-700 font-medium hover:bg-stone-50 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="h-9 px-4 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-semibold disabled:opacity-60 cursor-pointer"
                >
                  {saving ? 'Saving...' : 'Create Order'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Delete ERP Order"
        message={deleteTarget ? `Delete order ${deleteTarget.orderNumber}?` : ''}
        confirmLabel="Delete"
        tone="red"
        onConfirm={async () => {
          if (deleteTarget) {
            await onDeleteOrder(deleteTarget.id);
          }
          setDeleteTarget(null);
        }}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
