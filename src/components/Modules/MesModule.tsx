import { useMemo, useState } from 'react';
import { CheckCircle2, Factory, Plus, Search, Trash2, X } from 'lucide-react';
import { FACTORY_AREAS, MesStatus, MesWorkOrder } from '../../types/wms';
import { ConfirmModal } from '../ConfirmModal';

interface MesModuleProps {
  workOrders: MesWorkOrder[];
  isSignedIn: boolean;
  onSaveWorkOrder: (wo: MesWorkOrder) => Promise<void>;
  onDeleteWorkOrder: (id: string) => Promise<void>;
}

const MES_STATUSES: MesStatus[] = ['Queued', 'Running', 'QC Check', 'Done'];

export function MesModule({
  workOrders,
  isSignedIn,
  onSaveWorkOrder,
  onDeleteWorkOrder,
}: MesModuleProps) {
  const [lineFilter, setLineFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState<'ALL' | MesStatus>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [showAddModal, setShowAddModal] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<MesWorkOrder | null>(null);
  const [saving, setSaving] = useState(false);

  const [woNumber, setWoNumber] = useState('');
  const [productName, setProductName] = useState('');
  const [lineName, setLineName] = useState<string>(FACTORY_AREAS[0]);
  const [operatorName, setOperatorName] = useState('');
  const [targetQty, setTargetQty] = useState('100');
  const [priority, setPriority] = useState<MesWorkOrder['priority']>('Normal');
  const [dueDate, setDueDate] = useState('2027-01-12');

  const stats = useMemo(() => {
    const active = workOrders.filter((w) => w.status !== 'Done').length;
    const planned = workOrders.reduce((s, w) => s + w.targetQty, 0);
    const completed = workOrders.reduce((s, w) => s + w.completedQty, 0);
    const outputPct = planned > 0 ? Math.min(100, Math.round((completed / planned) * 100)) : 0;
    return { active, planned, completed, outputPct };
  }, [workOrders]);

  const filteredWorkOrders = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return workOrders.filter((wo) => {
      if (lineFilter !== 'ALL' && wo.lineName !== lineFilter) return false;
      if (statusFilter !== 'ALL' && wo.status !== statusFilter) return false;
      if (!q) return true;
      return (
        wo.woNumber.toLowerCase().includes(q) ||
        wo.productName.toLowerCase().includes(q) ||
        wo.operatorName.toLowerCase().includes(q) ||
        wo.lineName.toLowerCase().includes(q)
      );
    });
  }, [workOrders, lineFilter, statusFilter, searchQuery]);

  const handleCreateWorkOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!productName.trim()) return;
    setSaving(true);
    try {
      const code =
        woNumber.trim().toUpperCase() || `WO-2026-${Math.floor(400 + Math.random() * 599)}`;
      await onSaveWorkOrder({
        id: code,
        orgId: 'pt-stn',
        woNumber: code,
        productName: productName.trim(),
        lineName,
        operatorName: operatorName.trim() || 'Production Team',
        targetQty: Math.max(1, Number(targetQty) || 1),
        completedQty: 0,
        priority,
        status: 'Queued',
        dueDate,
        updatedAt: new Date().toISOString(),
        updatedBy: 'local',
      });
      setShowAddModal(false);
      setWoNumber('');
      setProductName('');
      setOperatorName('');
      setTargetQty('100');
      setPriority('Normal');
    } finally {
      setSaving(false);
    }
  };

  const handleAddOutput = async (wo: MesWorkOrder, delta: number) => {
    const nextQty = Math.min(wo.targetQty, wo.completedQty + delta);
    const nextStatus: MesStatus =
      nextQty >= wo.targetQty ? (wo.status === 'Done' ? 'Done' : 'QC Check') : 'Running';
    await onSaveWorkOrder({
      ...wo,
      completedQty: nextQty,
      status: nextStatus,
      updatedAt: new Date().toISOString(),
    });
  };

  const handleMarkDone = async (wo: MesWorkOrder) => {
    await onSaveWorkOrder({
      ...wo,
      completedQty: wo.targetQty,
      status: 'Done',
      updatedAt: new Date().toISOString(),
    });
  };

  const statusTone = (status: MesStatus) => {
    switch (status) {
      case 'Done':
        return 'bg-emerald-50 text-emerald-700 border-emerald-200';
      case 'QC Check':
        return 'bg-amber-50 text-amber-800 border-amber-200';
      case 'Running':
        return 'bg-sky-50 text-sky-700 border-sky-200';
      default:
        return 'bg-stone-100 text-stone-600 border-stone-200';
    }
  };

  const priorityTone = (p: MesWorkOrder['priority']) => {
    if (p === 'High') return 'text-red-700 bg-red-50 border-red-200';
    if (p === 'Normal') return 'text-stone-700 bg-stone-50 border-stone-200';
    return 'text-stone-500 bg-stone-50 border-stone-200';
  };

  return (
    <div className="space-y-4">
      {/* Header Banner */}
      <div className="bg-white border border-stone-200/90 rounded-2xl p-4 sm:p-5 shadow-xs flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <span className="w-10 h-10 rounded-xl bg-sky-600 text-white flex items-center justify-center shrink-0">
            <Factory className="w-5 h-5" />
          </span>
          <div className="min-w-0">
            <h1 className="text-lg font-semibold tracking-tight text-stone-900">
              Manufacturing Execution System (MES)
            </h1>
            <p className="text-xs text-stone-500">
              Shop-floor work orders, production line progress, and QC completion tracking
              {isSignedIn ? ' · synced to Firestore' : ' · local preview mode'}.
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setShowAddModal(true)}
          className="h-9 px-3.5 rounded-lg bg-sky-600 hover:bg-sky-700 text-white text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer transition-colors"
        >
          <Plus className="w-4 h-4" />
          New Work Order
        </button>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="bg-white border border-stone-200/90 rounded-2xl p-4 shadow-xs">
          <p className="text-xs text-stone-500">Active Work Orders</p>
          <p className="text-2xl font-semibold font-mono tabular-nums text-sky-700 mt-1">
            {stats.active}
          </p>
        </div>
        <div className="bg-white border border-stone-200/90 rounded-2xl p-4 shadow-xs">
          <p className="text-xs text-stone-500">Planned Qty</p>
          <p className="text-2xl font-semibold font-mono tabular-nums text-stone-900 mt-1">
            {stats.planned.toLocaleString()}
          </p>
        </div>
        <div className="bg-white border border-stone-200/90 rounded-2xl p-4 shadow-xs">
          <p className="text-xs text-stone-500">Completed Qty</p>
          <p className="text-2xl font-semibold font-mono tabular-nums text-emerald-700 mt-1">
            {stats.completed.toLocaleString()}
          </p>
        </div>
        <div className="bg-white border border-stone-200/90 rounded-2xl p-4 shadow-xs">
          <p className="text-xs text-stone-500">Overall Output</p>
          <p className="text-2xl font-semibold font-mono tabular-nums text-stone-900 mt-1">
            {stats.outputPct}%
          </p>
        </div>
      </div>

      {/* Filter & Table */}
      <div className="bg-white border border-stone-200/90 rounded-2xl shadow-xs overflow-hidden">
        <div className="p-3 sm:p-4 border-b border-stone-200/80 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex flex-wrap items-center gap-1 p-1 bg-stone-100 rounded-xl w-fit">
              {(['ALL', ...MES_STATUSES] as const).map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => setStatusFilter(st)}
                  className={`px-2.5 py-1 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
                    statusFilter === st
                      ? 'bg-white text-stone-900 shadow-xs'
                      : 'text-stone-600 hover:text-stone-900'
                  }`}
                >
                  {st === 'ALL' ? 'All' : st}
                </button>
              ))}
            </div>
            <select
              value={lineFilter}
              onChange={(e) => setLineFilter(e.target.value)}
              className="h-8 px-2.5 text-xs border border-stone-200 rounded-lg bg-stone-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-sky-500/30"
              aria-label="Filter by production line"
            >
              <option value="ALL">All Lines</option>
              {FACTORY_AREAS.map((area) => (
                <option key={area} value={area}>
                  {area}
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
              placeholder="Search WO #, product, operator..."
              className="h-8 pl-8 pr-3 text-xs border border-stone-200 rounded-lg bg-stone-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-sky-500/30 w-60"
            />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead className="bg-stone-50 text-stone-600 border-b border-stone-200/80">
              <tr>
                <th className="py-2.5 px-4 font-semibold whitespace-nowrap">WO #</th>
                <th className="py-2.5 px-4 font-semibold whitespace-nowrap">Product</th>
                <th className="py-2.5 px-4 font-semibold whitespace-nowrap">Line</th>
                <th className="py-2.5 px-4 font-semibold whitespace-nowrap">Operator</th>
                <th className="py-2.5 px-4 font-semibold whitespace-nowrap">Priority</th>
                <th className="py-2.5 px-4 font-semibold whitespace-nowrap min-w-[180px]">
                  Progress
                </th>
                <th className="py-2.5 px-4 font-semibold whitespace-nowrap">Status</th>
                <th className="py-2.5 px-4 font-semibold text-right whitespace-nowrap">
                  Output Actions
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {filteredWorkOrders.map((wo) => {
                const pct =
                  wo.targetQty > 0
                    ? Math.min(100, Math.round((wo.completedQty / wo.targetQty) * 100))
                    : 0;
                return (
                  <tr key={wo.id} className="hover:bg-stone-50/70 transition-colors">
                    <td className="py-2.5 px-4 font-mono tabular-nums font-semibold text-stone-900 whitespace-nowrap">
                      {wo.woNumber}
                    </td>
                    <td className="py-2.5 px-4 font-medium text-stone-800 whitespace-nowrap">
                      {wo.productName}
                    </td>
                    <td className="py-2.5 px-4 font-mono text-stone-700 whitespace-nowrap">
                      {wo.lineName}
                    </td>
                    <td className="py-2.5 px-4 text-stone-600 whitespace-nowrap">
                      {wo.operatorName}
                    </td>
                    <td className="py-2.5 px-4 whitespace-nowrap">
                      <span
                        className={`inline-block px-2 py-0.5 text-[11px] font-semibold rounded border ${priorityTone(
                          wo.priority
                        )}`}
                      >
                        {wo.priority}
                      </span>
                    </td>
                    <td className="py-2.5 px-4">
                      <div className="flex items-center justify-between text-[11px] font-mono tabular-nums text-stone-600 mb-1">
                        <span>
                          {wo.completedQty} / {wo.targetQty}
                        </span>
                        <span>{pct}%</span>
                      </div>
                      <div className="h-1.5 w-full bg-stone-100 rounded-full overflow-hidden">
                        <div
                          className={`h-full rounded-full transition-all ${
                            pct >= 100 ? 'bg-emerald-500' : 'bg-sky-500'
                          }`}
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </td>
                    <td className="py-2.5 px-4 whitespace-nowrap">
                      <select
                        value={wo.status}
                        onChange={(e) =>
                          onSaveWorkOrder({
                            ...wo,
                            status: e.target.value as MesStatus,
                            updatedAt: new Date().toISOString(),
                          })
                        }
                        aria-label={`Status for ${wo.woNumber}`}
                        className={`text-[11px] font-semibold px-2 py-1 rounded-md border cursor-pointer focus:outline-none ${statusTone(
                          wo.status
                        )}`}
                      >
                        {MES_STATUSES.map((st) => (
                          <option key={st} value={st}>
                            {st}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="py-2.5 px-4 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1.5">
                        {wo.status !== 'Done' && (
                          <>
                            <button
                              type="button"
                              onClick={() => handleAddOutput(wo, 10)}
                              disabled={wo.completedQty >= wo.targetQty}
                              className="px-2 py-1 text-[11px] font-mono font-semibold rounded-md bg-sky-50 hover:bg-sky-100 text-sky-700 border border-sky-200 disabled:opacity-40 cursor-pointer"
                            >
                              +10
                            </button>
                            <button
                              type="button"
                              onClick={() => handleMarkDone(wo)}
                              className="px-2 py-1 text-[11px] font-semibold rounded-md bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 inline-flex items-center gap-1 cursor-pointer"
                            >
                              <CheckCircle2 className="w-3 h-3" />
                              Complete
                            </button>
                          </>
                        )}
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(wo)}
                          className="p-1.5 text-stone-400 hover:text-red-600 rounded-lg hover:bg-red-50 transition-colors cursor-pointer"
                          aria-label={`Delete ${wo.woNumber}`}
                          title="Delete work order"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
              {filteredWorkOrders.length === 0 && (
                <tr>
                  <td colSpan={8} className="py-10 text-center text-stone-500">
                    No work orders match the current filter.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add Work Order Modal */}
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
              <h2 className="text-sm font-semibold text-stone-900">New MES Work Order</h2>
              <button
                type="button"
                onClick={() => setShowAddModal(false)}
                className="p-1 text-stone-400 hover:text-stone-700 rounded cursor-pointer"
                aria-label="Close modal"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleCreateWorkOrder} className="p-5 space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <label className="block space-y-1">
                  <span className="font-medium text-stone-700">WO Number</span>
                  <input
                    value={woNumber}
                    onChange={(e) => setWoNumber(e.target.value)}
                    placeholder="Auto-generated"
                    className="w-full h-9 px-3 border border-stone-200 rounded-lg font-mono focus:outline-none focus:ring-2 focus:ring-sky-500/30"
                  />
                </label>
                <label className="block space-y-1">
                  <span className="font-medium text-stone-700">Line</span>
                  <select
                    value={lineName}
                    onChange={(e) => setLineName(e.target.value)}
                    className="w-full h-9 px-2.5 border border-stone-200 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-sky-500/30"
                  >
                    {FACTORY_AREAS.map((area) => (
                      <option key={area} value={area}>
                        {area}
                      </option>
                    ))}
                  </select>
                </label>
              </div>
              <label className="block space-y-1">
                <span className="font-medium text-stone-700">Product / Sub-Assembly</span>
                <input
                  required
                  value={productName}
                  onChange={(e) => setProductName(e.target.value)}
                  placeholder="Valve Manifold Assembly"
                  className="w-full h-9 px-3 border border-stone-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-500/30"
                />
              </label>
              <div className="grid grid-cols-2 gap-3">
                <label className="block space-y-1">
                  <span className="font-medium text-stone-700">Target Qty</span>
                  <input
                    type="number"
                    min={1}
                    required
                    value={targetQty}
                    onChange={(e) => setTargetQty(e.target.value)}
                    className="w-full h-9 px-3 border border-stone-200 rounded-lg font-mono focus:outline-none focus:ring-2 focus:ring-sky-500/30"
                  />
                </label>
                <label className="block space-y-1">
                  <span className="font-medium text-stone-700">Priority</span>
                  <select
                    value={priority}
                    onChange={(e) => setPriority(e.target.value as MesWorkOrder['priority'])}
                    className="w-full h-9 px-2.5 border border-stone-200 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-sky-500/30"
                  >
                    <option value="Low">Low</option>
                    <option value="Normal">Normal</option>
                    <option value="High">High</option>
                  </select>
                </label>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <label className="block space-y-1">
                  <span className="font-medium text-stone-700">Operator</span>
                  <input
                    value={operatorName}
                    onChange={(e) => setOperatorName(e.target.value)}
                    placeholder="Budi Santoso"
                    className="w-full h-9 px-3 border border-stone-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-500/30"
                  />
                </label>
                <label className="block space-y-1">
                  <span className="font-medium text-stone-700">Due Date</span>
                  <input
                    type="date"
                    value={dueDate}
                    onChange={(e) => setDueDate(e.target.value)}
                    className="w-full h-9 px-3 border border-stone-200 rounded-lg font-mono focus:outline-none focus:ring-2 focus:ring-sky-500/30"
                  />
                </label>
              </div>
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
                  className="h-9 px-4 rounded-lg bg-sky-600 hover:bg-sky-700 text-white font-semibold disabled:opacity-60 cursor-pointer"
                >
                  {saving ? 'Saving...' : 'Create Work Order'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Delete Work Order"
        message={deleteTarget ? `Delete work order ${deleteTarget.woNumber}?` : ''}
        confirmLabel="Delete"
        tone="red"
        onConfirm={async () => {
          if (deleteTarget) {
            await onDeleteWorkOrder(deleteTarget.id);
          }
          setDeleteTarget(null);
        }}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
