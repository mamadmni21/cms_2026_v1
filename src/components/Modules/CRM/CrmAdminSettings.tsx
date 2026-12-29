import { useState } from 'react';
import { Download, Plus, ShieldCheck, Sliders, Trash2 } from 'lucide-react';
import { canManageSchemaAndAdmin, csvEscape } from '../../../modules/crm/domain/crmEngine';
import {
  CrmCustomFieldDef,
  CrmRole,
  CrmStageConfig,
  CrmWorkspaceState,
} from '../../../modules/crm/domain/types';

interface CrmAuditLogTabProps {
  state: CrmWorkspaceState;
}

export function CrmAuditLogTab({ state }: CrmAuditLogTabProps) {
  const [query, setQuery] = useState('');
  const q = query.trim().toLowerCase();
  const rows = state.auditLog.filter(
    (entry) =>
      !q ||
      entry.actor.toLowerCase().includes(q) ||
      entry.action.toLowerCase().includes(q) ||
      entry.entity.toLowerCase().includes(q) ||
      entry.summary.toLowerCase().includes(q)
  );

  const exportAudit = () => {
    const headers = ['Timestamp', 'Actor', 'Role', 'Action', 'Entity', 'Entity ID', 'Summary'];
    const csvRows = rows.map((r) =>
      [r.timestamp, r.actor, r.role, r.action, r.entity, r.entityId, r.summary].map(csvEscape)
    );
    const csv = [headers.join(','), ...csvRows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `trixula-crm-audit-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="bg-white border border-stone-200/90 rounded-2xl shadow-xs overflow-hidden">
      <div className="p-4 border-b border-stone-200/80 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <ShieldCheck className="w-4 h-4 text-emerald-600" />
          <h3 className="text-sm font-semibold text-stone-900">Immutable CRM Audit Log</h3>
        </div>
        <div className="flex items-center gap-2">
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Filter actor, action, deal..."
            className="h-8 px-3 text-xs border border-stone-200 rounded-lg bg-stone-50 focus:bg-white w-52"
          />
          <button
            type="button"
            onClick={exportAudit}
            className="h-8 px-3 rounded-lg border border-stone-200 bg-white hover:bg-stone-50 text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" /> CSV
          </button>
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-xs text-left">
          <thead className="bg-stone-50 text-stone-600 border-b border-stone-200/80">
            <tr>
              <th className="py-2.5 px-4 font-semibold">Timestamp</th>
              <th className="py-2.5 px-4 font-semibold">Actor</th>
              <th className="py-2.5 px-4 font-semibold">Role</th>
              <th className="py-2.5 px-4 font-semibold">Action</th>
              <th className="py-2.5 px-4 font-semibold">Entity</th>
              <th className="py-2.5 px-4 font-semibold">Summary</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-stone-100">
            {rows.map((entry) => (
              <tr key={entry.id} className="hover:bg-stone-50/70">
                <td className="py-2.5 px-4 font-mono text-stone-500 whitespace-nowrap">
                  {entry.timestamp.slice(0, 19).replace('T', ' ')}
                </td>
                <td className="py-2.5 px-4 font-semibold text-stone-900 whitespace-nowrap">{entry.actor}</td>
                <td className="py-2.5 px-4 whitespace-nowrap">
                  <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-stone-100 border border-stone-200 text-stone-700">
                    {entry.role}
                  </span>
                </td>
                <td className="py-2.5 px-4 font-mono text-amber-800 whitespace-nowrap">{entry.action}</td>
                <td className="py-2.5 px-4 text-stone-700 whitespace-nowrap">
                  {entry.entity} <span className="text-stone-400 font-mono">#{entry.entityId}</span>
                </td>
                <td className="py-2.5 px-4 text-stone-600">{entry.summary}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

interface CrmSchemaSettingsTabProps {
  state: CrmWorkspaceState;
  role: CrmRole;
  onUpdateStages: (stages: CrmStageConfig[]) => void;
  onAddCustomField: (field: CrmCustomFieldDef) => void;
  onRemoveCustomField: (id: string) => void;
  onUpdateQuota: (quota: number) => void;
}

export function CrmSchemaSettingsTab({
  state,
  role,
  onUpdateStages,
  onAddCustomField,
  onRemoveCustomField,
  onUpdateQuota,
}: CrmSchemaSettingsTabProps) {
  const isAdmin = canManageSchemaAndAdmin(role);
  const [stageLabel, setStageLabel] = useState('');
  const [stageProb, setStageProb] = useState('50');
  const [fieldLabel, setFieldLabel] = useState('');
  const [fieldType, setFieldType] = useState<CrmCustomFieldDef['type']>('text');
  const [fieldOptions, setFieldOptions] = useState('');
  const [quotaInput, setQuotaInput] = useState(String(state.integrations.monthlyQuota));

  const addStage = (e: React.FormEvent) => {
    e.preventDefault();
    if (!isAdmin || !stageLabel.trim()) return;
    const id = stageLabel.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-');
    if (state.stages.some((s) => s.id === id)) return;
    const newStage: CrmStageConfig = {
      id,
      label: stageLabel.trim(),
      probability: Math.max(0, Math.min(100, Number(stageProb) || 50)),
      color: 'teal',
    };
    const next = [...state.stages];
    const insertIdx = Math.max(0, next.findIndex((s) => s.isClosed === 'won'));
    next.splice(insertIdx, 0, newStage);
    onUpdateStages(next);
    setStageLabel('');
  };

  const addField = (e: React.FormEvent) => {
    e.preventDefault();
    if (!isAdmin || !fieldLabel.trim()) return;
    const key = fieldLabel.trim().toLowerCase().replace(/[^a-z0-9]+/g, '_');
    onAddCustomField({
      id: `cf-${Date.now().toString(36)}`,
      key,
      label: fieldLabel.trim(),
      type: fieldType,
      options:
        fieldType === 'select'
          ? fieldOptions.split(',').map((s) => s.trim()).filter(Boolean)
          : undefined,
    });
    setFieldLabel('');
    setFieldOptions('');
  };

  return (
    <div className="space-y-4">
      {!isAdmin && (
        <div className="p-3 rounded-xl border border-amber-200 bg-amber-50 text-amber-900 text-xs">
          Switch the CRM Role selector to <strong>Admin</strong> to edit pipeline stages, custom fields, and quota targets.
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Pipeline Stages */}
        <div className="bg-white border border-stone-200/90 rounded-2xl p-4 sm:p-5 shadow-xs space-y-3 text-xs">
          <h3 className="text-sm font-semibold text-stone-900 flex items-center gap-2">
            <Sliders className="w-4 h-4 text-amber-600" /> Pipeline Stages &amp; Probabilities
          </h3>
          <div className="space-y-2">
            {state.stages.map((st, idx) => (
              <div key={st.id} className="flex items-center justify-between gap-2 p-2 rounded-lg border border-stone-200/80 bg-stone-50/50">
                <span className="font-semibold text-stone-900">{st.label}</span>
                <div className="flex items-center gap-2">
                  <input
                    type="number"
                    min={0}
                    max={100}
                    disabled={!isAdmin}
                    value={st.probability}
                    onChange={(e) => {
                      const next = state.stages.map((row, i) =>
                        i === idx
                          ? { ...row, probability: Math.max(0, Math.min(100, Number(e.target.value) || 0)) }
                          : row
                      );
                      onUpdateStages(next);
                    }}
                    className="w-16 h-7 px-2 border border-stone-200 rounded bg-white font-mono text-right disabled:opacity-60"
                  />
                  <span className="text-stone-500">%</span>
                </div>
              </div>
            ))}
          </div>
          {isAdmin && (
            <form onSubmit={addStage} className="flex gap-2 pt-2 border-t border-stone-100">
              <input value={stageLabel} onChange={(e) => setStageLabel(e.target.value)} placeholder="New stage name" className="flex-1 h-8 px-2.5 border border-stone-200 rounded-lg" />
              <input type="number" min={0} max={100} value={stageProb} onChange={(e) => setStageProb(e.target.value)} className="w-16 h-8 px-2 border border-stone-200 rounded-lg font-mono" />
              <button type="submit" className="h-8 px-3 rounded-lg bg-amber-600 hover:bg-amber-700 text-white font-semibold cursor-pointer">Add</button>
            </form>
          )}
        </div>

        {/* Custom Fields + Quota */}
        <div className="space-y-4">
          <div className="bg-white border border-stone-200/90 rounded-2xl p-4 sm:p-5 shadow-xs space-y-3 text-xs">
            <h3 className="text-sm font-semibold text-stone-900">Custom Deal / Account Fields</h3>
            <div className="space-y-2">
              {state.customFields.map((cf) => (
                <div key={cf.id} className="flex items-center justify-between p-2 rounded-lg border border-stone-200/80 bg-stone-50/50">
                  <div>
                    <span className="font-semibold text-stone-900">{cf.label}</span>
                    <span className="ml-2 text-[10px] font-mono text-stone-500">
                      {cf.type} {cf.options?.length ? `(${cf.options.join(', ')})` : ''}
                    </span>
                  </div>
                  {isAdmin && (
                    <button type="button" onClick={() => onRemoveCustomField(cf.id)} className="p-1 text-stone-400 hover:text-red-600 rounded cursor-pointer">
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              ))}
            </div>
            {isAdmin && (
              <form onSubmit={addField} className="space-y-2 pt-2 border-t border-stone-100">
                <div className="flex gap-2">
                  <input required value={fieldLabel} onChange={(e) => setFieldLabel(e.target.value)} placeholder="Field label (e.g., PO Ref)" className="flex-1 h-8 px-2.5 border border-stone-200 rounded-lg" />
                  <select value={fieldType} onChange={(e) => setFieldType(e.target.value as CrmCustomFieldDef['type'])} className="h-8 px-2 border border-stone-200 rounded-lg bg-white">
                    <option value="text">Text</option>
                    <option value="number">Number</option>
                    <option value="select">Select</option>
                  </select>
                </div>
                {fieldType === 'select' && (
                  <input value={fieldOptions} onChange={(e) => setFieldOptions(e.target.value)} placeholder="Options comma-separated (e.g., A, B, C)" className="w-full h-8 px-2.5 border border-stone-200 rounded-lg" />
                )}
                <button type="submit" className="h-8 px-3 rounded-lg bg-stone-900 hover:bg-stone-800 text-white font-semibold inline-flex items-center gap-1 cursor-pointer">
                  <Plus className="w-3.5 h-3.5" /> Add Custom Field
                </button>
              </form>
            )}
          </div>

          <div className="bg-white border border-stone-200/90 rounded-2xl p-4 sm:p-5 shadow-xs space-y-2 text-xs">
            <h3 className="text-sm font-semibold text-stone-900">Sales Target / Monthly Quota (USD)</h3>
            <div className="flex gap-2">
              <input
                type="number"
                min={1000}
                disabled={!isAdmin}
                value={quotaInput}
                onChange={(e) => setQuotaInput(e.target.value)}
                className="flex-1 h-9 px-3 border border-stone-200 rounded-lg font-mono disabled:opacity-60"
              />
              {isAdmin && (
                <button
                  type="button"
                  onClick={() => onUpdateQuota(Math.max(1000, Number(quotaInput) || 250000))}
                  className="h-9 px-4 rounded-lg bg-amber-600 hover:bg-amber-700 text-white font-semibold cursor-pointer"
                >
                  Save Quota
                </button>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* RBAC Matrix */}
      <div className="bg-white border border-stone-200/90 rounded-2xl p-4 sm:p-5 shadow-xs overflow-x-auto">
        <h3 className="text-sm font-semibold text-stone-900 mb-3">RBAC Visibility &amp; Permissions Matrix</h3>
        <table className="w-full text-xs text-left">
          <thead className="bg-stone-50 text-stone-600 border-b border-stone-200/80">
            <tr>
              <th className="py-2 px-3 font-semibold">Capability</th>
              <th className="py-2 px-3 font-semibold text-center">Admin</th>
              <th className="py-2 px-3 font-semibold text-center">Manager</th>
              <th className="py-2 px-3 font-semibold text-center">Sales Rep</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-stone-100">
            {[
              ['View all team accounts & deals', 'Yes', 'Yes', 'Own records only'],
              ['Create & move deals on Kanban', 'Yes', 'Yes', 'Yes'],
              ['Delete deals / accounts', 'Yes', 'Yes', 'No'],
              ['Configure automation rules', 'Yes', 'Yes', 'No'],
              ['Edit schema, stages, webhook & quota', 'Yes', 'No', 'No'],
              ['View immutable audit log', 'Yes', 'Yes', 'Yes'],
            ].map(([cap, a, m, s]) => (
              <tr key={cap}>
                <td className="py-2 px-3 text-stone-800">{cap}</td>
                <td className="py-2 px-3 text-center font-semibold text-emerald-700">{a}</td>
                <td className="py-2 px-3 text-center font-medium text-stone-700">{m}</td>
                <td className="py-2 px-3 text-center text-stone-600">{s}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
