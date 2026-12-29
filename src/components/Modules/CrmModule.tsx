import { useEffect, useMemo, useState } from 'react';
import { Handshake, RefreshCw, Shield, X } from 'lucide-react';
import {
  fetchCrmWorkspaceFromFirestore,
  readLocalCrmWorkspace,
  saveCrmWorkspaceToFirestore,
  writeLocalCrmWorkspace,
} from '../../modules/crm/data/crmRepository';
import {
  computeLeadScore,
  createAuditEntry,
  isRecordVisibleToRole,
  runStageAutomation,
} from '../../modules/crm/domain/crmEngine';
import {
  CrmAccount,
  CrmActivity,
  CrmAutomationRule,
  CrmContact,
  CrmCustomFieldDef,
  CrmDeal,
  CrmDocument,
  CrmEmailTemplate,
  CrmIntegrationConfig,
  CrmLeadSource,
  CrmRole,
  CrmStageConfig,
  CrmTask,
  CrmWorkspaceState,
} from '../../modules/crm/domain/types';
import { CrmLead } from '../../types/wms';
import { ConfirmModal } from '../ConfirmModal';
import { CrmAuditLogTab, CrmSchemaSettingsTab } from './CRM/CrmAdminSettings';
import {
  CrmAutomationTab,
  CrmDocumentsTab,
  CrmIntegrationsTab,
} from './CRM/CrmAutomationIntegrations';
import { CrmAccountsTab, CrmTasksTab, CrmTimelineTab } from './CRM/CrmContactsAndTimeline';
import { CrmDashboardTab, CrmKanbanTab } from './CRM/CrmPipelineAndDashboard';

type CrmTab =
  | 'dashboard'
  | 'pipeline'
  | 'accounts'
  | 'timeline'
  | 'tasks'
  | 'automation'
  | 'documents'
  | 'integrations'
  | 'audit'
  | 'schema';

interface CrmModuleProps {
  leads: CrmLead[];
  isSignedIn: boolean;
  isAdmin?: boolean;
  onSaveLead: (lead: CrmLead) => Promise<void>;
  onDeleteLead: (id: string) => Promise<void>;
  onNotify?: (type: 'success' | 'error' | 'warning' | 'info', title: string, desc?: string) => void;
}

const LEAD_SOURCES: CrmLeadSource[] = [
  'Website',
  'Referral',
  'Trade Show',
  'Cold Outreach',
  'LinkedIn',
  'Email Campaign',
];

export function CrmModule({
  isSignedIn,
  isAdmin = false,
  onNotify,
}: CrmModuleProps) {
  const [state, setState] = useState<CrmWorkspaceState>(() => readLocalCrmWorkspace());
  const [tab, setTab] = useState<CrmTab>('dashboard');
  const [role, setRole] = useState<CrmRole>(isAdmin ? 'Admin' : 'Manager');
  const [syncing, setSyncing] = useState(false);
  const [showNewDealModal, setShowNewDealModal] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<
    { kind: 'deal'; id: string; label: string } | { kind: 'account'; id: string; label: string } | null
  >(null);

  // New Deal modal fields
  const [dealTitle, setDealTitle] = useState('');
  const [dealAccountId, setDealAccountId] = useState(state.accounts[0]?.id ?? '');
  const [dealValue, setDealValue] = useState('40000');
  const [dealStageId, setDealStageId] = useState(state.stages[0]?.id ?? 'new');
  const [dealSource, setDealSource] = useState<CrmLeadSource>('Website');
  const [dealOwner, setDealOwner] = useState('Rina Kusuma');
  const [dealCloseDate, setDealCloseDate] = useState(
    new Date(Date.now() + 30 * 86400000).toISOString().slice(0, 10)
  );
  const [dealNotes, setDealNotes] = useState('');
  const [dealCustom, setDealCustom] = useState<Record<string, string>>({});

  useEffect(() => {
    writeLocalCrmWorkspace(state);
  }, [state]);

  useEffect(() => {
    if (!isSignedIn) return;
    let active = true;
    (async () => {
      try {
        const remote = await fetchCrmWorkspaceFromFirestore();
        if (active && remote) setState(remote);
      } catch {
        // stay on local workspace cache
      }
    })();
    return () => {
      active = false;
    };
  }, [isSignedIn]);

  const activeUserName = role === 'Sales Rep' ? 'Budi Santoso' : 'Rina Kusuma';

  const commitState = (
    nextBase: CrmWorkspaceState,
    audit?: { action: string; entity: string; entityId: string; summary: string }
  ) => {
    const next: CrmWorkspaceState = audit
      ? {
          ...nextBase,
          auditLog: [
            createAuditEntry({
              actor: activeUserName,
              role,
              ...audit,
            }),
            ...nextBase.auditLog,
          ].slice(0, 300),
        }
      : nextBase;
    setState(next);
    if (isSignedIn) {
      void saveCrmWorkspaceToFirestore(next).catch(() => {
        // local cache preserved
      });
    }
  };

  const handleManualSync = async () => {
    setSyncing(true);
    try {
      const res = await saveCrmWorkspaceToFirestore(state);
      if (res.synced) {
        onNotify?.('success', 'CRM synced', 'All accounts, deals, and audit logs saved to Firestore.');
      } else {
        onNotify?.('info', 'Saved locally', 'Sign in with a verified email to sync with Firestore.');
      }
    } catch {
      onNotify?.('warning', 'Sync skipped', 'Changes are safely stored in browser storage.');
    } finally {
      setSyncing(false);
    }
  };

  const visibleAccounts = useMemo(
    () => state.accounts.filter((a) => isRecordVisibleToRole(a.ownerName, role, activeUserName)),
    [state.accounts, role, activeUserName]
  );

  const visibleDeals = useMemo(
    () => state.deals.filter((d) => isRecordVisibleToRole(d.ownerName, role, activeUserName)),
    [state.deals, role, activeUserName]
  );

  const accountsById = useMemo(() => {
    const m = new Map<string, string>();
    for (const a of state.accounts) m.set(a.id, a.name);
    return m;
  }, [state.accounts]);

  const handleCreateDeal = (e: React.FormEvent) => {
    e.preventDefault();
    if (!dealTitle.trim()) return;
    const stage = state.stages.find((s) => s.id === dealStageId) ?? state.stages[0];
    const autoAssignRule = state.automationRules.find(
      (r) => r.enabled && r.trigger === 'lead_created' && r.action === 'assign_owner' && r.assignOwnerName
    );
    const assignedOwner = autoAssignRule?.assignOwnerName || dealOwner.trim() || activeUserName;
    const val = Math.max(0, Number(dealValue) || 0);
    const now = new Date().toISOString();
    const newDeal: CrmDeal = {
      id: `DEAL-${Date.now().toString(36).toUpperCase()}`,
      title: dealTitle.trim(),
      accountId: dealAccountId || state.accounts[0]?.id || 'ACC-1',
      value: val,
      stageId: stage.id,
      probability: stage.probability,
      leadScore: computeLeadScore({ value: val, source: dealSource, stageProbability: stage.probability, activityCount: 0 }),
      source: dealSource,
      ownerName: assignedOwner,
      expectedCloseDate: dealCloseDate,
      notes: dealNotes.trim(),
      customValues: { ...dealCustom },
      createdAt: now,
      updatedAt: now,
    };
    commitState(
      { ...state, deals: [newDeal, ...state.deals] },
      { action: 'CREATE', entity: 'Deal', entityId: newDeal.id, summary: `Created deal "${newDeal.title}" ($${val.toLocaleString('en-US')}) assigned to ${assignedOwner}.` }
    );
    setShowNewDealModal(false);
    setDealTitle('');
    setDealNotes('');
    setDealCustom({});
    onNotify?.('success', 'Deal created', autoAssignRule ? `Auto-assigned to ${assignedOwner}` : newDeal.title);
  };

  const handleMoveDeal = (dealId: string, newStageId: string) => {
    const deal = state.deals.find((d) => d.id === dealId);
    if (!deal || deal.stageId === newStageId) return;
    const stage = state.stages.find((s) => s.id === newStageId);
    if (!stage) return;

    const actCount = state.activities.filter((a) => a.dealId === deal.id).length;
    const updatedDeal: CrmDeal = {
      ...deal,
      stageId: newStageId,
      probability: stage.probability,
      leadScore: computeLeadScore({
        value: deal.value,
        source: deal.source,
        stageProbability: stage.probability,
        activityCount: actCount,
      }),
      updatedAt: new Date().toISOString(),
    };

    const auto = runStageAutomation({
      deal: updatedDeal,
      stages: state.stages,
      rules: state.automationRules,
      actorName: activeUserName,
    });

    if (auto.updatedOwner) updatedDeal.ownerName = auto.updatedOwner;

    commitState(
      {
        ...state,
        deals: state.deals.map((d) => (d.id === dealId ? updatedDeal : d)),
        tasks: [...auto.newTasks, ...state.tasks],
        activities: [...auto.newActivities, ...state.activities],
      },
      {
        action: 'STAGE_CHANGE',
        entity: 'Deal',
        entityId: deal.id,
        summary: `Moved "${deal.title}" to ${stage.label}${auto.triggeredRuleNames.length ? ` (auto: ${auto.triggeredRuleNames.join(', ')})` : ''}.`,
      }
    );

    if (auto.triggeredRuleNames.length > 0) {
      onNotify?.('info', 'Automation triggered', auto.triggeredRuleNames.join(' · '));
    }
  };

  const navTabs: Array<{ id: CrmTab; label: string }> = [
    { id: 'dashboard', label: 'Dashboard & Reports' },
    { id: 'pipeline', label: 'Pipeline Kanban' },
    { id: 'accounts', label: 'Accounts & Contacts' },
    { id: 'timeline', label: 'Timeline' },
    { id: 'tasks', label: 'Tasks' },
    { id: 'automation', label: 'Automation' },
    { id: 'documents', label: 'Documents' },
    { id: 'integrations', label: 'Integrations & CSV' },
    { id: 'audit', label: 'Audit Log' },
    { id: 'schema', label: 'Schema & RBAC' },
  ];

  return (
    <div className="space-y-4">
      {/* Header Banner */}
      <div className="bg-white border border-stone-200/90 rounded-2xl p-4 sm:p-5 shadow-xs flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <span className="w-10 h-10 rounded-xl bg-amber-600 text-white flex items-center justify-center shrink-0">
            <Handshake className="w-5 h-5" />
          </span>
          <div className="min-w-0">
            <h1 className="text-lg font-semibold tracking-tight text-stone-900">
              Customer Relationship Management (CRM)
            </h1>
            <p className="text-xs text-stone-500">
              Full sales suite — pipeline, accounts, timeline, tasks, automation, documents, CSV/webhooks, RBAC &amp; audit log
              {isSignedIn ? ' · Firestore' : ' · local mode'}.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex items-center gap-1.5 px-2.5 h-9 rounded-lg border border-stone-200 bg-stone-50 text-xs">
            <Shield className="w-3.5 h-3.5 text-amber-600" />
            <span className="text-stone-500">Role:</span>
            <select
              value={role}
              onChange={(e) => setRole(e.target.value as CrmRole)}
              aria-label="CRM Role"
              className="bg-transparent font-semibold text-stone-900 focus:outline-none cursor-pointer"
            >
              <option value="Admin">Admin</option>
              <option value="Manager">Manager</option>
              <option value="Sales Rep">Sales Rep ({activeUserName})</option>
            </select>
          </div>

          <button
            type="button"
            onClick={() => void handleManualSync()}
            disabled={syncing}
            className="h-9 px-3 rounded-lg border border-stone-200 bg-white hover:bg-stone-50 text-stone-700 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${syncing ? 'animate-spin' : ''}`} />
            Sync
          </button>
        </div>
      </div>

      {/* Sub-navigation tabs */}
      <div className="bg-white border border-stone-200/90 rounded-2xl p-1.5 shadow-xs flex items-center gap-1 overflow-x-auto wms-scroll">
        {navTabs.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={`px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
              tab === t.id
                ? 'bg-amber-600 text-white shadow-xs'
                : 'text-stone-600 hover:bg-stone-100 hover:text-stone-900'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab === 'dashboard' && <CrmDashboardTab state={state} visibleDeals={visibleDeals} />}

      {tab === 'pipeline' && (
        <CrmKanbanTab
          stages={state.stages}
          deals={visibleDeals}
          accountsById={accountsById}
          role={role}
          onOpenNewDeal={() => {
            setDealAccountId(state.accounts[0]?.id ?? '');
            setDealStageId(state.stages[0]?.id ?? 'new');
            setShowNewDealModal(true);
          }}
          onMoveDeal={handleMoveDeal}
          onDeleteDeal={(deal) => setDeleteTarget({ kind: 'deal', id: deal.id, label: deal.title })}
        />
      )}

      {tab === 'accounts' && (
        <CrmAccountsTab
          state={state}
          visibleAccounts={visibleAccounts}
          role={role}
          onAddAccount={(acc: Omit<CrmAccount, 'id' | 'createdAt'>) => {
            const next: CrmAccount = {
              ...acc,
              id: `ACC-${Date.now().toString(36).toUpperCase()}`,
              createdAt: new Date().toISOString(),
            };
            commitState(
              { ...state, accounts: [next, ...state.accounts] },
              { action: 'CREATE', entity: 'Account', entityId: next.id, summary: `Added account "${next.name}".` }
            );
            onNotify?.('success', 'Account added', next.name);
          }}
          onDeleteAccount={(acc) => setDeleteTarget({ kind: 'account', id: acc.id, label: acc.name })}
          onAddContact={(con: Omit<CrmContact, 'id' | 'createdAt'>) => {
            const next: CrmContact = {
              ...con,
              id: `CON-${Date.now().toString(36).toUpperCase()}`,
              createdAt: new Date().toISOString(),
            };
            commitState(
              { ...state, contacts: [next, ...state.contacts] },
              { action: 'CREATE', entity: 'Contact', entityId: next.id, summary: `Linked contact "${next.name}" (${next.roleTag}).` }
            );
            onNotify?.('success', 'Contact linked', next.name);
          }}
        />
      )}

      {tab === 'timeline' && (
        <CrmTimelineTab
          state={state}
          onAddActivity={(act: Omit<CrmActivity, 'id' | 'occurredAt'>) => {
            const next: CrmActivity = {
              ...act,
              id: `ACT-${Date.now().toString(36).toUpperCase()}`,
              actorName: activeUserName,
              occurredAt: new Date().toISOString(),
            };
            commitState(
              { ...state, activities: [next, ...state.activities] },
              { action: 'LOG_ACTIVITY', entity: act.type, entityId: next.id, summary: act.subject }
            );
            onNotify?.('success', 'Activity logged', next.subject);
          }}
        />
      )}

      {tab === 'tasks' && (
        <CrmTasksTab
          state={state}
          onAddTask={(task: Omit<CrmTask, 'id' | 'createdAt' | 'done'>) => {
            const next: CrmTask = {
              ...task,
              id: `TSK-${Date.now().toString(36).toUpperCase()}`,
              done: false,
              createdAt: new Date().toISOString(),
            };
            commitState(
              { ...state, tasks: [next, ...state.tasks] },
              { action: 'CREATE', entity: 'Task', entityId: next.id, summary: `Created follow-up "${next.title}" due ${next.dueDate}.` }
            );
            onNotify?.('success', 'Task added', next.title);
          }}
          onToggleTask={(id) =>
            commitState({
              ...state,
              tasks: state.tasks.map((t) => (t.id === id ? { ...t, done: !t.done } : t)),
            })
          }
          onDeleteTask={(id) =>
            commitState(
              { ...state, tasks: state.tasks.filter((t) => t.id !== id) },
              { action: 'DELETE', entity: 'Task', entityId: id, summary: 'Removed follow-up task.' }
            )
          }
        />
      )}

      {tab === 'automation' && (
        <CrmAutomationTab
          state={state}
          role={role}
          onToggleRule={(id) =>
            commitState(
              {
                ...state,
                automationRules: state.automationRules.map((r) =>
                  r.id === id ? { ...r, enabled: !r.enabled } : r
                ),
              },
              { action: 'TOGGLE_RULE', entity: 'Automation', entityId: id, summary: 'Toggled workflow automation rule.' }
            )
          }
          onAddRule={(rule: Omit<CrmAutomationRule, 'id'>) => {
            const next: CrmAutomationRule = { ...rule, id: `RULE-${Date.now().toString(36).toUpperCase()}` };
            commitState(
              { ...state, automationRules: [next, ...state.automationRules] },
              { action: 'CREATE', entity: 'Automation', entityId: next.id, summary: `Created rule "${next.name}".` }
            );
          }}
          onDeleteRule={(id) =>
            commitState({
              ...state,
              automationRules: state.automationRules.filter((r) => r.id !== id),
            })
          }
          onAddTemplate={(tpl: Omit<CrmEmailTemplate, 'id'>) => {
            const next: CrmEmailTemplate = { ...tpl, id: `TPL-${Date.now().toString(36).toUpperCase()}` };
            commitState({ ...state, emailTemplates: [next, ...state.emailTemplates] });
            onNotify?.('success', 'Template saved', next.name);
          }}
        />
      )}

      {tab === 'documents' && (
        <CrmDocumentsTab
          state={state}
          onAddDocument={(doc: Omit<CrmDocument, 'id' | 'uploadedAt'>) => {
            const next: CrmDocument = {
              ...doc,
              id: `DOC-${Date.now().toString(36).toUpperCase()}`,
              uploadedBy: activeUserName,
              uploadedAt: new Date().toISOString(),
            };
            commitState(
              { ...state, documents: [next, ...state.documents] },
              { action: 'UPLOAD', entity: 'Document', entityId: next.id, summary: `Uploaded ${next.kind}: "${next.name}".` }
            );
            onNotify?.('success', 'Document uploaded', next.name);
          }}
          onDeleteDocument={(id) =>
            commitState(
              { ...state, documents: state.documents.filter((d) => d.id !== id) },
              { action: 'DELETE', entity: 'Document', entityId: id, summary: 'Deleted attached document.' }
            )
          }
        />
      )}

      {tab === 'integrations' && (
        <CrmIntegrationsTab
          state={state}
          role={role}
          onUpdateIntegrations={(integrations: CrmIntegrationConfig) => {
            commitState(
              { ...state, integrations },
              { action: 'UPDATE', entity: 'Integration', entityId: 'config', summary: 'Updated email/chat/webhook integration settings.' }
            );
            onNotify?.('success', 'Integration updated', 'Configuration saved.');
          }}
          onBulkImportCsv={(rows) => {
            const now = new Date().toISOString();
            const firstStage = state.stages[0];
            const newAccounts: CrmAccount[] = [];
            const newContacts: CrmContact[] = [];
            const newDeals: CrmDeal[] = [];
            rows.forEach((r, idx) => {
              const accId = `ACC-CSV-${Date.now().toString(36)}-${idx}`;
              const conId = `CON-CSV-${Date.now().toString(36)}-${idx}`;
              newAccounts.push({
                id: accId,
                name: r.company,
                sector: r.sector,
                status: 'Prospect',
                source: 'Cold Outreach',
                city: r.city,
                website: '',
                ownerName: activeUserName,
                annualRevenue: 0,
                notes: 'Imported via CSV',
                customValues: {},
                createdAt: now,
              });
              newContacts.push({
                id: conId,
                accountId: accId,
                name: r.contactName,
                title: 'Contact',
                email: r.email,
                phone: '',
                source: 'Cold Outreach',
                roleTag: 'Influencer',
                ownerName: activeUserName,
                createdAt: now,
              });
              newDeals.push({
                id: `DEAL-CSV-${Date.now().toString(36)}-${idx}`,
                title: `${r.company} Opportunity`,
                accountId: accId,
                contactId: conId,
                value: r.dealValue,
                stageId: firstStage.id,
                probability: firstStage.probability,
                leadScore: computeLeadScore({ value: r.dealValue, source: 'Cold Outreach', stageProbability: firstStage.probability, activityCount: 0 }),
                source: 'Cold Outreach',
                ownerName: activeUserName,
                expectedCloseDate: new Date(Date.now() + 30 * 86400000).toISOString().slice(0, 10),
                notes: 'Imported from CSV',
                customValues: {},
                createdAt: now,
                updatedAt: now,
              });
            });
            commitState(
              {
                ...state,
                accounts: [...newAccounts, ...state.accounts],
                contacts: [...newContacts, ...state.contacts],
                deals: [...newDeals, ...state.deals],
              },
              { action: 'CSV_IMPORT', entity: 'Bulk', entityId: 'csv', summary: `Imported ${rows.length} accounts, contacts, and deals.` }
            );
          }}
        />
      )}

      {tab === 'audit' && <CrmAuditLogTab state={state} />}

      {tab === 'schema' && (
        <CrmSchemaSettingsTab
          state={state}
          role={role}
          onUpdateStages={(stages: CrmStageConfig[]) =>
            commitState(
              { ...state, stages },
              { action: 'SCHEMA_UPDATE', entity: 'Stages', entityId: 'pipeline', summary: `Updated pipeline stages (${stages.length} stages).` }
            )
          }
          onAddCustomField={(field: CrmCustomFieldDef) =>
            commitState(
              { ...state, customFields: [...state.customFields, field] },
              { action: 'SCHEMA_UPDATE', entity: 'CustomField', entityId: field.id, summary: `Added custom field "${field.label}" (${field.type}).` }
            )
          }
          onRemoveCustomField={(id) =>
            commitState(
              { ...state, customFields: state.customFields.filter((f) => f.id !== id) },
              { action: 'SCHEMA_UPDATE', entity: 'CustomField', entityId: id, summary: 'Removed custom field.' }
            )
          }
          onUpdateQuota={(monthlyQuota) => {
            commitState(
              { ...state, integrations: { ...state.integrations, monthlyQuota } },
              { action: 'QUOTA_UPDATE', entity: 'Quota', entityId: 'monthly', summary: `Set monthly target quota to $${monthlyQuota.toLocaleString('en-US')}.` }
            );
            onNotify?.('success', 'Quota updated', `$${monthlyQuota.toLocaleString('en-US')}`);
          }}
        />
      )}

      {/* New Deal Modal (with Custom Fields!) */}
      {showNewDealModal && (
        <div
          className="fixed inset-0 z-50 bg-stone-900/40 backdrop-blur-[1px] flex items-center justify-center p-4"
          onClick={() => setShowNewDealModal(false)}
        >
          <div
            className="bg-white border border-stone-200 rounded-2xl shadow-xl w-full max-w-md overflow-hidden max-h-[90vh] flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-4 border-b border-stone-100 flex items-center justify-between">
              <h2 className="text-sm font-semibold text-stone-900">New CRM Deal</h2>
              <button type="button" onClick={() => setShowNewDealModal(false)} className="p-1 text-stone-400 hover:text-stone-700 cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleCreateDeal} className="p-5 space-y-3 text-xs overflow-y-auto">
              <label className="block space-y-1">
                <span className="font-medium text-stone-700">Deal Title</span>
                <input required value={dealTitle} onChange={(e) => setDealTitle(e.target.value)} placeholder="Q2 Precision Valve Supply" className="w-full h-9 px-3 border border-stone-200 rounded-lg" />
              </label>
              <label className="block space-y-1">
                <span className="font-medium text-stone-700">Account</span>
                <select value={dealAccountId} onChange={(e) => setDealAccountId(e.target.value)} className="w-full h-9 px-2.5 border border-stone-200 rounded-lg bg-white">
                  {state.accounts.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
                </select>
              </label>
              <div className="grid grid-cols-2 gap-3">
                <label className="block space-y-1">
                  <span className="font-medium text-stone-700">Deal Value (USD)</span>
                  <input type="number" min={0} required value={dealValue} onChange={(e) => setDealValue(e.target.value)} className="w-full h-9 px-3 border border-stone-200 rounded-lg font-mono" />
                </label>
                <label className="block space-y-1">
                  <span className="font-medium text-stone-700">Stage</span>
                  <select value={dealStageId} onChange={(e) => setDealStageId(e.target.value)} className="w-full h-9 px-2.5 border border-stone-200 rounded-lg bg-white">
                    {state.stages.map((s) => <option key={s.id} value={s.id}>{s.label} ({s.probability}%)</option>)}
                  </select>
                </label>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <label className="block space-y-1">
                  <span className="font-medium text-stone-700">Source</span>
                  <select value={dealSource} onChange={(e) => setDealSource(e.target.value as CrmLeadSource)} className="w-full h-9 px-2.5 border border-stone-200 rounded-lg bg-white">
                    {LEAD_SOURCES.map((s) => <option key={s} value={s}>{s}</option>)}
                  </select>
                </label>
                <label className="block space-y-1">
                  <span className="font-medium text-stone-700">Expected Close</span>
                  <input type="date" value={dealCloseDate} onChange={(e) => setDealCloseDate(e.target.value)} className="w-full h-9 px-2.5 border border-stone-200 rounded-lg" />
                </label>
              </div>
              <label className="block space-y-1">
                <span className="font-medium text-stone-700">Owner</span>
                <input value={dealOwner} onChange={(e) => setDealOwner(e.target.value)} className="w-full h-9 px-3 border border-stone-200 rounded-lg" />
              </label>

              {state.customFields.length > 0 && (
                <div className="pt-2 border-t border-stone-100 space-y-2">
                  <p className="text-[11px] font-semibold text-stone-500 uppercase tracking-wide">Custom Fields</p>
                  <div className="grid grid-cols-2 gap-2">
                    {state.customFields.map((cf) => (
                      <label key={cf.id} className="block space-y-1">
                        <span className="font-medium text-stone-700">{cf.label}</span>
                        {cf.type === 'select' && cf.options?.length ? (
                          <select
                            value={dealCustom[cf.key] ?? ''}
                            onChange={(e) => setDealCustom((prev) => ({ ...prev, [cf.key]: e.target.value }))}
                            className="w-full h-8 px-2 border border-stone-200 rounded-lg bg-white"
                          >
                            <option value="">Select...</option>
                            {cf.options.map((opt) => <option key={opt} value={opt}>{opt}</option>)}
                          </select>
                        ) : (
                          <input
                            type={cf.type === 'number' ? 'number' : 'text'}
                            value={dealCustom[cf.key] ?? ''}
                            onChange={(e) => setDealCustom((prev) => ({ ...prev, [cf.key]: e.target.value }))}
                            className="w-full h-8 px-2.5 border border-stone-200 rounded-lg"
                          />
                        )}
                      </label>
                    ))}
                  </div>
                </div>
              )}

              <label className="block space-y-1">
                <span className="font-medium text-stone-700">Notes</span>
                <textarea rows={2} value={dealNotes} onChange={(e) => setDealNotes(e.target.value)} className="w-full p-2.5 border border-stone-200 rounded-lg" />
              </label>

              <div className="pt-2 flex justify-end gap-2">
                <button type="button" onClick={() => setShowNewDealModal(false)} className="h-9 px-4 rounded-lg border border-stone-200 text-stone-700 font-medium cursor-pointer">
                  Cancel
                </button>
                <button type="submit" className="h-9 px-4 rounded-lg bg-amber-600 hover:bg-amber-700 text-white font-semibold cursor-pointer">
                  Create Deal
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title={`Delete CRM ${deleteTarget?.kind === 'account' ? 'Account' : 'Deal'}`}
        message={deleteTarget ? `Delete "${deleteTarget.label}"? This action is recorded in the audit log.` : ''}
        confirmLabel="Delete"
        tone="red"
        onConfirm={() => {
          if (deleteTarget) {
            if (deleteTarget.kind === 'deal') {
              commitState(
                { ...state, deals: state.deals.filter((d) => d.id !== deleteTarget.id) },
                { action: 'DELETE', entity: 'Deal', entityId: deleteTarget.id, summary: `Deleted deal "${deleteTarget.label}".` }
              );
            } else {
              commitState(
                {
                  ...state,
                  accounts: state.accounts.filter((a) => a.id !== deleteTarget.id),
                  contacts: state.contacts.filter((c) => c.accountId !== deleteTarget.id),
                },
                { action: 'DELETE', entity: 'Account', entityId: deleteTarget.id, summary: `Deleted account "${deleteTarget.label}".` }
              );
            }
          }
          setDeleteTarget(null);
        }}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
