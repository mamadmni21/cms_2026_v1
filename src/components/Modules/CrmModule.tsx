import { useMemo, useState } from 'react';
import { Handshake, Plus, Search, Trash2, X } from 'lucide-react';
import { CrmLead, CrmStage } from '../../types/wms';
import { ConfirmModal } from '../ConfirmModal';

interface CrmModuleProps {
  leads: CrmLead[];
  isSignedIn: boolean;
  onSaveLead: (lead: CrmLead) => Promise<void>;
  onDeleteLead: (id: string) => Promise<void>;
}

const STAGES: CrmStage[] = ['New', 'Qualified', 'Proposal', 'Won', 'Lost'];

const formatUsd = (val: number) =>
  `$${Math.round(val).toLocaleString('en-US')}`;

export function CrmModule({ leads, isSignedIn, onSaveLead, onDeleteLead }: CrmModuleProps) {
  const [stageFilter, setStageFilter] = useState<'ALL' | CrmStage>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [showAddModal, setShowAddModal] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<CrmLead | null>(null);
  const [saving, setSaving] = useState(false);

  const [company, setCompany] = useState('');
  const [contactName, setContactName] = useState('');
  const [sector, setSector] = useState('Manufacturing');
  const [dealValue, setDealValue] = useState('25000');
  const [stage, setStage] = useState<CrmStage>('New');
  const [ownerName, setOwnerName] = useState('');
  const [notes, setNotes] = useState('');

  const stats = useMemo(() => {
    const activePipeline = leads
      .filter((l) => l.stage !== 'Lost')
      .reduce((sum, l) => sum + l.dealValue, 0);
    const wonValue = leads
      .filter((l) => l.stage === 'Won')
      .reduce((sum, l) => sum + l.dealValue, 0);
    const wonCount = leads.filter((l) => l.stage === 'Won').length;
    const closedCount = leads.filter((l) => l.stage === 'Won' || l.stage === 'Lost').length;
    const winRate = closedCount > 0 ? Math.round((wonCount / closedCount) * 100) : 0;
    return { total: leads.length, activePipeline, wonValue, wonCount, winRate };
  }, [leads]);

  const filteredLeads = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return leads.filter((lead) => {
      if (stageFilter !== 'ALL' && lead.stage !== stageFilter) return false;
      if (!q) return true;
      return (
        lead.company.toLowerCase().includes(q) ||
        lead.contactName.toLowerCase().includes(q) ||
        lead.sector.toLowerCase().includes(q) ||
        lead.ownerName.toLowerCase().includes(q)
      );
    });
  }, [leads, stageFilter, searchQuery]);

  const handleCreateLead = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!company.trim() || !contactName.trim()) return;
    setSaving(true);
    try {
      await onSaveLead({
        id: `CRM-${Date.now().toString(36).toUpperCase()}`,
        orgId: 'pt-stn',
        company: company.trim(),
        contactName: contactName.trim(),
        sector: sector.trim() || 'Industrial',
        dealValue: Math.max(0, Number(dealValue) || 0),
        stage,
        ownerName: ownerName.trim() || 'Sales Team',
        notes: notes.trim(),
        updatedAt: new Date().toISOString(),
        updatedBy: 'local',
      });
      setShowAddModal(false);
      setCompany('');
      setContactName('');
      setDealValue('25000');
      setStage('New');
      setOwnerName('');
      setNotes('');
    } finally {
      setSaving(false);
    }
  };

  const stageTone = (s: CrmStage) => {
    switch (s) {
      case 'Won':
        return 'bg-emerald-50 text-emerald-700 border-emerald-200';
      case 'Proposal':
        return 'bg-amber-50 text-amber-800 border-amber-200';
      case 'Qualified':
        return 'bg-sky-50 text-sky-700 border-sky-200';
      case 'Lost':
        return 'bg-stone-100 text-stone-600 border-stone-200';
      default:
        return 'bg-indigo-50 text-indigo-700 border-indigo-200';
    }
  };

  return (
    <div className="space-y-4">
      {/* Header Banner */}
      <div className="bg-white border border-stone-200/90 rounded-2xl p-4 sm:p-5 shadow-xs flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <span className="w-10 h-10 rounded-xl bg-amber-600 text-white flex items-center justify-center shrink-0">
            <Handshake className="w-5 h-5" />
          </span>
          <div className="min-w-0">
            <h1 className="text-lg font-semibold tracking-tight text-stone-900">
              Customer Relationship Management (CRM)
            </h1>
            <p className="text-xs text-stone-500">
              Track customer leads, industrial accounts, deal stages, and pipeline value
              {isSignedIn ? ' · synced to Firestore' : ' · local preview mode'}.
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setShowAddModal(true)}
          className="h-9 px-3.5 rounded-lg bg-amber-600 hover:bg-amber-700 text-white text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer transition-colors"
        >
          <Plus className="w-4 h-4" />
          New Lead
        </button>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="bg-white border border-stone-200/90 rounded-2xl p-4 shadow-xs">
          <p className="text-xs text-stone-500">Total Leads</p>
          <p className="text-2xl font-semibold font-mono tabular-nums text-stone-900 mt-1">
            {stats.total}
          </p>
        </div>
        <div className="bg-white border border-stone-200/90 rounded-2xl p-4 shadow-xs">
          <p className="text-xs text-stone-500">Active Pipeline</p>
          <p className="text-2xl font-semibold font-mono tabular-nums text-amber-700 mt-1">
            {formatUsd(stats.activePipeline)}
          </p>
        </div>
        <div className="bg-white border border-stone-200/90 rounded-2xl p-4 shadow-xs">
          <p className="text-xs text-stone-500">Won Deals</p>
          <p className="text-2xl font-semibold font-mono tabular-nums text-emerald-700 mt-1">
            {stats.wonCount}
          </p>
          <p className="text-[11px] font-mono tabular-nums text-stone-500 mt-0.5">
            {formatUsd(stats.wonValue)}
          </p>
        </div>
        <div className="bg-white border border-stone-200/90 rounded-2xl p-4 shadow-xs">
          <p className="text-xs text-stone-500">Win Rate</p>
          <p className="text-2xl font-semibold font-mono tabular-nums text-stone-900 mt-1">
            {stats.winRate}%
          </p>
        </div>
      </div>

      {/* Filter & Table Card */}
      <div className="bg-white border border-stone-200/90 rounded-2xl shadow-xs overflow-hidden">
        <div className="p-3 sm:p-4 border-b border-stone-200/80 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
          <div className="flex flex-wrap items-center gap-1 p-1 bg-stone-100 rounded-xl w-fit">
            {(['ALL', ...STAGES] as const).map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setStageFilter(st)}
                className={`px-2.5 py-1 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
                  stageFilter === st
                    ? 'bg-white text-stone-900 shadow-xs'
                    : 'text-stone-600 hover:text-stone-900'
                }`}
              >
                {st === 'ALL' ? 'All' : st}
              </button>
            ))}
          </div>

          <div className="relative">
            <Search className="w-3.5 h-3.5 text-stone-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search company, contact, owner..."
              className="h-8 pl-8 pr-3 text-xs border border-stone-200 rounded-lg bg-stone-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-amber-500/30 w-60"
            />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead className="bg-stone-50 text-stone-600 border-b border-stone-200/80">
              <tr>
                <th className="py-2.5 px-4 font-semibold whitespace-nowrap">Company</th>
                <th className="py-2.5 px-4 font-semibold whitespace-nowrap">Contact</th>
                <th className="py-2.5 px-4 font-semibold whitespace-nowrap">Sector</th>
                <th className="py-2.5 px-4 font-semibold whitespace-nowrap text-right">
                  Deal Value
                </th>
                <th className="py-2.5 px-4 font-semibold whitespace-nowrap">Stage</th>
                <th className="py-2.5 px-4 font-semibold whitespace-nowrap">Owner</th>
                <th className="py-2.5 px-4 font-semibold">Notes</th>
                <th className="py-2.5 px-4 font-semibold text-right whitespace-nowrap">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {filteredLeads.map((lead) => (
                <tr key={lead.id} className="hover:bg-stone-50/70 transition-colors">
                  <td className="py-2.5 px-4 font-semibold text-stone-900 whitespace-nowrap">
                    {lead.company}
                  </td>
                  <td className="py-2.5 px-4 text-stone-700 whitespace-nowrap">
                    {lead.contactName}
                  </td>
                  <td className="py-2.5 px-4 text-stone-600 whitespace-nowrap">{lead.sector}</td>
                  <td className="py-2.5 px-4 font-mono tabular-nums font-medium text-stone-900 text-right whitespace-nowrap">
                    {formatUsd(lead.dealValue)}
                  </td>
                  <td className="py-2.5 px-4 whitespace-nowrap">
                    <select
                      value={lead.stage}
                      onChange={(e) =>
                        onSaveLead({
                          ...lead,
                          stage: e.target.value as CrmStage,
                          updatedAt: new Date().toISOString(),
                        })
                      }
                      aria-label={`Stage for ${lead.company}`}
                      className={`text-[11px] font-semibold px-2 py-1 rounded-md border cursor-pointer focus:outline-none ${stageTone(
                        lead.stage
                      )}`}
                    >
                      {STAGES.map((st) => (
                        <option key={st} value={st}>
                          {st}
                        </option>
                      ))}
                    </select>
                  </td>
                  <td className="py-2.5 px-4 text-stone-600 whitespace-nowrap">{lead.ownerName}</td>
                  <td className="py-2.5 px-4 text-stone-500 max-w-xs truncate">{lead.notes || '—'}</td>
                  <td className="py-2.5 px-4 text-right whitespace-nowrap">
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(lead)}
                      className="p-1.5 text-stone-400 hover:text-red-600 rounded-lg hover:bg-red-50 transition-colors cursor-pointer"
                      aria-label={`Delete ${lead.company}`}
                      title="Delete lead"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </td>
                </tr>
              ))}
              {filteredLeads.length === 0 && (
                <tr>
                  <td colSpan={8} className="py-10 text-center text-stone-500">
                    No CRM leads match your search or stage filter.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add Lead Modal */}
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
              <h2 className="text-sm font-semibold text-stone-900">New CRM Lead</h2>
              <button
                type="button"
                onClick={() => setShowAddModal(false)}
                className="p-1 text-stone-400 hover:text-stone-700 rounded cursor-pointer"
                aria-label="Close modal"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleCreateLead} className="p-5 space-y-3 text-xs">
              <label className="block space-y-1">
                <span className="font-medium text-stone-700">Company</span>
                <input
                  required
                  value={company}
                  onChange={(e) => setCompany(e.target.value)}
                  placeholder="PT Sinar Industri"
                  className="w-full h-9 px-3 border border-stone-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-amber-500/30"
                />
              </label>
              <div className="grid grid-cols-2 gap-3">
                <label className="block space-y-1">
                  <span className="font-medium text-stone-700">Contact Person</span>
                  <input
                    required
                    value={contactName}
                    onChange={(e) => setContactName(e.target.value)}
                    placeholder="Bima Saputra"
                    className="w-full h-9 px-3 border border-stone-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-amber-500/30"
                  />
                </label>
                <label className="block space-y-1">
                  <span className="font-medium text-stone-700">Sector</span>
                  <input
                    value={sector}
                    onChange={(e) => setSector(e.target.value)}
                    placeholder="Manufacturing"
                    className="w-full h-9 px-3 border border-stone-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-amber-500/30"
                  />
                </label>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <label className="block space-y-1">
                  <span className="font-medium text-stone-700">Deal Value (USD)</span>
                  <input
                    type="number"
                    min={0}
                    required
                    value={dealValue}
                    onChange={(e) => setDealValue(e.target.value)}
                    className="w-full h-9 px-3 border border-stone-200 rounded-lg font-mono focus:outline-none focus:ring-2 focus:ring-amber-500/30"
                  />
                </label>
                <label className="block space-y-1">
                  <span className="font-medium text-stone-700">Stage</span>
                  <select
                    value={stage}
                    onChange={(e) => setStage(e.target.value as CrmStage)}
                    className="w-full h-9 px-2.5 border border-stone-200 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-amber-500/30"
                  >
                    {STAGES.map((st) => (
                      <option key={st} value={st}>
                        {st}
                      </option>
                    ))}
                  </select>
                </label>
              </div>
              <label className="block space-y-1">
                <span className="font-medium text-stone-700">Account Owner</span>
                <input
                  value={ownerName}
                  onChange={(e) => setOwnerName(e.target.value)}
                  placeholder="Rina Kusuma"
                  className="w-full h-9 px-3 border border-stone-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-amber-500/30"
                />
              </label>
              <label className="block space-y-1">
                <span className="font-medium text-stone-700">Notes</span>
                <textarea
                  rows={2}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Scope, delivery window, or key requirements"
                  className="w-full p-2.5 border border-stone-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-amber-500/30"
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
                  className="h-9 px-4 rounded-lg bg-amber-600 hover:bg-amber-700 text-white font-semibold disabled:opacity-60 cursor-pointer"
                >
                  {saving ? 'Saving...' : 'Save Lead'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Delete CRM Lead"
        message={deleteTarget ? `Delete ${deleteTarget.company} from the sales pipeline?` : ''}
        confirmLabel="Delete"
        tone="red"
        onConfirm={async () => {
          if (deleteTarget) {
            await onDeleteLead(deleteTarget.id);
          }
          setDeleteTarget(null);
        }}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
