import { useRef, useState } from 'react';
import {
  Calendar,
  Download,
  FileText,
  Mail,
  MessageCircle,
  Plus,
  Trash2,
  Upload,
  Webhook,
  Zap,
} from 'lucide-react';
import {
  buildIcsEvent,
  canManageAutomation,
  canManageSchemaAndAdmin,
  csvEscape,
  isSafeWebhookUrl,
  parseCsvRows,
} from '../../../modules/crm/domain/crmEngine';
import {
  CrmAutomationRule,
  CrmDocument,
  CrmDocumentKind,
  CrmEmailTemplate,
  CrmIntegrationConfig,
  CrmRole,
  CrmWorkspaceState,
} from '../../../modules/crm/domain/types';

interface CrmAutomationTabProps {
  state: CrmWorkspaceState;
  role: CrmRole;
  onToggleRule: (id: string) => void;
  onAddRule: (rule: Omit<CrmAutomationRule, 'id'>) => void;
  onDeleteRule: (id: string) => void;
  onAddTemplate: (tpl: Omit<CrmEmailTemplate, 'id'>) => void;
}

export function CrmAutomationTab({
  state,
  role,
  onToggleRule,
  onAddRule,
  onDeleteRule,
  onAddTemplate,
}: CrmAutomationTabProps) {
  const canEdit = canManageAutomation(role);
  const [ruleName, setRuleName] = useState('');
  const [trigger, setTrigger] = useState<CrmAutomationRule['trigger']>('stage_changed');
  const [targetStageId, setTargetStageId] = useState(state.stages[2]?.id ?? '');
  const [action, setAction] = useState<CrmAutomationRule['action']>('create_followup_task');
  const [assignOwner, setAssignOwner] = useState('Rina Kusuma');
  const [dueDays, setDueDays] = useState('2');

  const [tplName, setTplName] = useState('');
  const [tplSubject, setTplSubject] = useState('');
  const [tplBody, setTplBody] = useState('');

  const handleCreateRule = (e: React.FormEvent) => {
    e.preventDefault();
    if (!canEdit || !ruleName.trim()) return;
    onAddRule({
      name: ruleName.trim(),
      enabled: true,
      trigger,
      targetStageId: trigger === 'stage_changed' ? targetStageId || undefined : undefined,
      action,
      assignOwnerName: action === 'assign_owner' ? assignOwner.trim() : undefined,
      dueInDays: action === 'create_followup_task' ? Math.max(1, Number(dueDays) || 2) : undefined,
      templateSubject: action === 'log_email_template' ? 'Follow-up — {{deal}}' : undefined,
      templateBody:
        action === 'log_email_template'
          ? 'Hi team, following up on {{deal}}. Please share your latest update.'
          : undefined,
    });
    setRuleName('');
  };

  const handleCreateTemplate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!tplName.trim() || !tplSubject.trim()) return;
    onAddTemplate({ name: tplName.trim(), subject: tplSubject.trim(), body: tplBody.trim() });
    setTplName('');
    setTplSubject('');
    setTplBody('');
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
      {/* Workflow Rules */}
      <div className="lg:col-span-7 bg-white border border-stone-200/90 rounded-2xl p-4 sm:p-5 shadow-xs space-y-4">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-sm font-semibold text-stone-900 flex items-center gap-2">
            <Zap className="w-4 h-4 text-amber-600" /> Workflow Automation Rules
          </h3>
          {!canEdit && (
            <span className="text-[11px] text-stone-500">Manager / Admin only</span>
          )}
        </div>

        <div className="space-y-2">
          {state.automationRules.map((rule) => (
            <div
              key={rule.id}
              className="p-3 rounded-xl border border-stone-200/80 bg-stone-50/40 flex items-center justify-between gap-3 text-xs"
            >
              <div className="min-w-0">
                <p className="font-semibold text-stone-900">{rule.name}</p>
                <p className="text-[11px] text-stone-500 mt-0.5">
                  Trigger: <span className="font-mono">{rule.trigger}</span> · Action:{' '}
                  <span className="font-mono">{rule.action}</span>
                </p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  disabled={!canEdit}
                  onClick={() => onToggleRule(rule.id)}
                  className={`h-7 px-2.5 rounded-md text-[11px] font-semibold border cursor-pointer disabled:opacity-50 ${
                    rule.enabled
                      ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                      : 'bg-stone-100 text-stone-600 border-stone-200'
                  }`}
                >
                  {rule.enabled ? 'Active' : 'Paused'}
                </button>
                {canEdit && (
                  <button
                    type="button"
                    onClick={() => onDeleteRule(rule.id)}
                    className="p-1 text-stone-400 hover:text-red-600 rounded cursor-pointer"
                    aria-label="Delete rule"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>

        {canEdit && (
          <form onSubmit={handleCreateRule} className="pt-3 border-t border-stone-100 space-y-2.5 text-xs">
            <h4 className="font-semibold text-stone-900">Create Rule</h4>
            <input required value={ruleName} onChange={(e) => setRuleName(e.target.value)} placeholder="Rule name (e.g., Assign Enterprise leads)" className="w-full h-8 px-2.5 border border-stone-200 rounded-lg" />
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <select value={trigger} onChange={(e) => setTrigger(e.target.value as CrmAutomationRule['trigger'])} className="h-8 px-2 border border-stone-200 rounded-lg bg-white">
                <option value="lead_created">When new lead created</option>
                <option value="stage_changed">When deal moves to stage</option>
                <option value="deal_won">When deal is Won</option>
              </select>
              <select value={action} onChange={(e) => setAction(e.target.value as CrmAutomationRule['action'])} className="h-8 px-2 border border-stone-200 rounded-lg bg-white">
                <option value="create_followup_task">Create follow-up task</option>
                <option value="log_email_template">Queue email template</option>
                <option value="assign_owner">Auto-assign owner</option>
              </select>
            </div>
            <div className="grid grid-cols-2 gap-2">
              {trigger === 'stage_changed' && (
                <select value={targetStageId} onChange={(e) => setTargetStageId(e.target.value)} className="h-8 px-2 border border-stone-200 rounded-lg bg-white">
                  <option value="">Any stage</option>
                  {state.stages.map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}
                </select>
              )}
              {action === 'assign_owner' && (
                <input value={assignOwner} onChange={(e) => setAssignOwner(e.target.value)} placeholder="Owner name" className="h-8 px-2.5 border border-stone-200 rounded-lg" />
              )}
              {action === 'create_followup_task' && (
                <input type="number" min={1} max={30} value={dueDays} onChange={(e) => setDueDays(e.target.value)} placeholder="Due in days" className="h-8 px-2.5 border border-stone-200 rounded-lg font-mono" />
              )}
            </div>
            <button type="submit" className="h-8 px-3.5 rounded-lg bg-amber-600 hover:bg-amber-700 text-white font-semibold inline-flex items-center gap-1 cursor-pointer">
              <Plus className="w-3.5 h-3.5" /> Add Automation Rule
            </button>
          </form>
        )}
      </div>

      {/* Email Templates */}
      <div className="lg:col-span-5 bg-white border border-stone-200/90 rounded-2xl p-4 sm:p-5 shadow-xs space-y-3">
        <h3 className="text-sm font-semibold text-stone-900 flex items-center gap-2">
          <Mail className="w-4 h-4 text-amber-600" /> Follow-Up Email Templates
        </h3>
        <div className="space-y-2 max-h-[260px] overflow-y-auto">
          {state.emailTemplates.map((tpl) => (
            <div key={tpl.id} className="p-3 rounded-xl border border-stone-200/80 bg-stone-50/40 text-xs space-y-1">
              <p className="font-semibold text-stone-900">{tpl.name}</p>
              <p className="text-[11px] font-medium text-stone-700">Subject: {tpl.subject}</p>
              <p className="text-[11px] text-stone-500 whitespace-pre-line line-clamp-3">{tpl.body}</p>
              <a
                href={`mailto:?subject=${encodeURIComponent(tpl.subject)}&body=${encodeURIComponent(tpl.body)}`}
                className="inline-flex items-center gap-1 text-[11px] font-semibold text-amber-700 hover:underline pt-1"
              >
                Open in Email Client
              </a>
            </div>
          ))}
        </div>
        <form onSubmit={handleCreateTemplate} className="pt-3 border-t border-stone-100 space-y-2 text-xs">
          <input required value={tplName} onChange={(e) => setTplName(e.target.value)} placeholder="Template name" className="w-full h-8 px-2.5 border border-stone-200 rounded-lg" />
          <input required value={tplSubject} onChange={(e) => setTplSubject(e.target.value)} placeholder="Email subject" className="w-full h-8 px-2.5 border border-stone-200 rounded-lg" />
          <textarea rows={2} value={tplBody} onChange={(e) => setTplBody(e.target.value)} placeholder="Message body..." className="w-full p-2 border border-stone-200 rounded-lg" />
          <button type="submit" className="w-full h-8 rounded-lg bg-stone-900 hover:bg-stone-800 text-white font-semibold cursor-pointer">
            Save Template
          </button>
        </form>
      </div>
    </div>
  );
}

interface CrmDocumentsTabProps {
  state: CrmWorkspaceState;
  onAddDocument: (doc: Omit<CrmDocument, 'id' | 'uploadedAt'>) => void;
  onDeleteDocument: (id: string) => void;
}

export function CrmDocumentsTab({ state, onAddDocument, onDeleteDocument }: CrmDocumentsTabProps) {
  const [kind, setKind] = useState<CrmDocumentKind>('Proposal');
  const [dealId, setDealId] = useState(state.deals[0]?.id ?? '');
  const [docError, setDocError] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement | null>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setDocError(null);
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 200_000) {
      setDocError('Max inline document size is 200 KB for cloud sync safety.');
      return;
    }
    const allowed = ['application/pdf', 'image/png', 'image/jpeg', 'image/webp', 'text/plain'];
    if (!allowed.includes(file.type)) {
      setDocError('Allowed formats: PDF, PNG, JPG, WebP, or TXT.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = typeof reader.result === 'string' ? reader.result : '';
      const deal = state.deals.find((d) => d.id === dealId);
      onAddDocument({
        name: file.name,
        kind,
        dealId: deal?.id,
        accountId: deal?.accountId,
        mimeType: file.type,
        sizeBytes: file.size,
        dataUrl,
        uploadedBy: 'Current User',
      });
      if (fileRef.current) fileRef.current.value = '';
    };
    reader.readAsDataURL(file);
  };

  return (
    <div className="bg-white border border-stone-200/90 rounded-2xl p-4 sm:p-5 shadow-xs space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <h3 className="text-sm font-semibold text-stone-900 flex items-center gap-2">
            <FileText className="w-4 h-4 text-amber-600" /> Deals &amp; Account Documents
          </h3>
          <p className="text-xs text-stone-500 mt-0.5">
            Attach proposals, contracts, and quotations (PDF/images/TXT, max 200 KB each).
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <select value={kind} onChange={(e) => setKind(e.target.value as CrmDocumentKind)} className="h-9 px-2.5 border border-stone-200 rounded-lg bg-white">
            {(['Proposal', 'Contract', 'Quotation', 'Attachment'] as CrmDocumentKind[]).map((k) => (
              <option key={k} value={k}>{k}</option>
            ))}
          </select>
          <select value={dealId} onChange={(e) => setDealId(e.target.value)} className="h-9 px-2.5 border border-stone-200 rounded-lg bg-white max-w-[200px]">
            <option value="">General account</option>
            {state.deals.map((d) => <option key={d.id} value={d.id}>{d.title}</option>)}
          </select>
          <label className="h-9 px-3.5 rounded-lg bg-amber-600 hover:bg-amber-700 text-white font-semibold inline-flex items-center gap-1.5 cursor-pointer">
            <Upload className="w-3.5 h-3.5" /> Upload File
            <input ref={fileRef} type="file" accept=".pdf,.png,.jpg,.jpeg,.webp,.txt" className="hidden" onChange={handleFileChange} />
          </label>
        </div>
      </div>

      {docError && (
        <p className="text-xs text-red-700 bg-red-50 border border-red-200 rounded-lg px-3 py-2">{docError}</p>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
        {state.documents.map((d) => {
          const deal = state.deals.find((x) => x.id === d.dealId);
          return (
            <div key={d.id} className="p-3 rounded-xl border border-stone-200/80 bg-stone-50/40 flex items-start justify-between gap-2 text-xs">
              <div className="min-w-0">
                <p className="font-semibold text-stone-900 truncate">{d.name}</p>
                <p className="text-[11px] text-stone-500 mt-0.5">
                  {d.kind} · {Math.max(1, Math.round(d.sizeBytes / 1024))} KB
                </p>
                {deal && <p className="text-[11px] text-stone-600 truncate mt-0.5">{deal.title}</p>}
                {d.dataUrl && (
                  <a href={d.dataUrl} download={d.name} className="text-[11px] font-semibold text-amber-700 hover:underline mt-1 inline-block">
                    Download
                  </a>
                )}
              </div>
              <button type="button" onClick={() => onDeleteDocument(d.id)} className="p-1 text-stone-400 hover:text-red-600 rounded cursor-pointer" aria-label="Delete document">
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          );
        })}
        {state.documents.length === 0 && (
          <p className="text-xs text-stone-400 col-span-full py-6 text-center">
            No proposals, contracts, or quotations uploaded yet.
          </p>
        )}
      </div>
    </div>
  );
}

interface CrmIntegrationsTabProps {
  state: CrmWorkspaceState;
  role: CrmRole;
  onUpdateIntegrations: (next: CrmIntegrationConfig) => void;
  onBulkImportCsv: (rows: Array<{ company: string; sector: string; city: string; contactName: string; email: string; dealValue: number }>) => void;
}

export function CrmIntegrationsTab({
  state,
  role,
  onUpdateIntegrations,
  onBulkImportCsv,
}: CrmIntegrationsTabProps) {
  const isAdmin = canManageSchemaAndAdmin(role);
  const [webhookInput, setWebhookInput] = useState(state.integrations.webhookUrl);
  const [webhookErr, setWebhookErr] = useState<string | null>(null);
  const [csvText, setCsvText] = useState('');
  const [importMsg, setImportMsg] = useState<string | null>(null);
  const [meetingTitle, setMeetingTitle] = useState('Customer Follow-Up Meeting');
  const [meetingDate, setMeetingDate] = useState(new Date(Date.now() + 86400000).toISOString().slice(0, 10));

  const saveWebhook = () => {
    const check = isSafeWebhookUrl(webhookInput);
    if (!check.ok) {
      setWebhookErr(check.reason ?? 'Invalid webhook URL');
      return;
    }
    setWebhookErr(null);
    onUpdateIntegrations({ ...state.integrations, webhookUrl: webhookInput.trim() });
  };

  const handleExportDealsCsv = () => {
    const headers = ['Deal ID', 'Title', 'Account', 'Value (USD)', 'Stage', 'Probability', 'Lead Score', 'Source', 'Owner', 'Close Date'];
    const rows = state.deals.map((d) => {
      const acc = state.accounts.find((a) => a.id === d.accountId)?.name ?? '';
      const st = state.stages.find((s) => s.id === d.stageId)?.label ?? d.stageId;
      return [d.id, d.title, acc, d.value, st, d.probability, d.leadScore, d.source, d.ownerName, d.expectedCloseDate].map(csvEscape);
    });
    const csv = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `trixula-crm-deals-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImportCsv = () => {
    setImportMsg(null);
    const rows = parseCsvRows(csvText);
    if (rows.length < 2) {
      setImportMsg('Paste CSV with header + at least 1 row: company,sector,city,contactName,email,dealValue');
      return;
    }
    const parsed = rows.slice(1).map((cols) => ({
      company: cols[0] ?? '',
      sector: cols[1] ?? 'Industrial',
      city: cols[2] ?? 'Jakarta',
      contactName: cols[3] ?? 'Primary Contact',
      email: cols[4] ?? '',
      dealValue: Math.max(0, Number(cols[5]) || 0),
    })).filter((r) => r.company.length > 0);
    if (parsed.length === 0) {
      setImportMsg('No valid company rows detected.');
      return;
    }
    onBulkImportCsv(parsed);
    setCsvText('');
    setImportMsg(`Imported ${parsed.length} account(s) & deal(s) cleanly.`);
  };

  const exportCalendar = () => {
    const ics = buildIcsEvent({
      title: meetingTitle.trim() || 'CRM Meeting',
      description: 'Scheduled from Trixula CRM',
      dateStr: meetingDate,
    });
    const blob = new Blob([ics], { type: 'text/calendar;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `trixula-crm-meeting-${meetingDate}.ics`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
      {/* Comms & Calendar */}
      <div className="bg-white border border-stone-200/90 rounded-2xl p-4 sm:p-5 shadow-xs space-y-4 text-xs">
        <h3 className="text-sm font-semibold text-stone-900 flex items-center gap-2">
          <MessageCircle className="w-4 h-4 text-amber-600" /> Email, Calendar &amp; Chat Channels
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <label className="space-y-1">
            <span className="font-medium text-stone-700">Email Sync Provider</span>
            <select
              value={state.integrations.emailProvider}
              disabled={!isAdmin}
              onChange={(e) =>
                onUpdateIntegrations({
                  ...state.integrations,
                  emailProvider: e.target.value as CrmIntegrationConfig['emailProvider'],
                })
              }
              className="w-full h-9 px-2.5 border border-stone-200 rounded-lg bg-white disabled:opacity-60"
            >
              <option value="None">Not connected</option>
              <option value="Google OAuth">Google Workspace OAuth</option>
              <option value="IMAP/SMTP">IMAP / SMTP Server</option>
            </select>
          </label>
          <label className="space-y-1">
            <span className="font-medium text-stone-700">Team Chat Channel</span>
            <select
              value={state.integrations.chatChannel}
              disabled={!isAdmin}
              onChange={(e) =>
                onUpdateIntegrations({
                  ...state.integrations,
                  chatChannel: e.target.value as CrmIntegrationConfig['chatChannel'],
                })
              }
              className="w-full h-9 px-2.5 border border-stone-200 rounded-lg bg-white disabled:opacity-60"
            >
              <option value="WhatsApp">WhatsApp Business</option>
              <option value="Slack">Slack</option>
              <option value="Microsoft Teams">Microsoft Teams</option>
            </select>
          </label>
        </div>
        <p className="text-[11px] text-stone-500 bg-stone-50 border border-stone-200/80 rounded-lg p-2.5">
          Two-way OAuth / IMAP / SMTP credentials must be configured server-side (never stored in
          the browser). Use the quick email composer and `.ICS` calendar export below immediately.
        </p>

        <div className="pt-2 border-t border-stone-100 space-y-2">
          <h4 className="font-semibold text-stone-900 flex items-center gap-1.5">
            <Calendar className="w-3.5 h-3.5 text-emerald-600" /> Meeting Invite (.ICS Calendar Export)
          </h4>
          <div className="flex flex-wrap gap-2">
            <input value={meetingTitle} onChange={(e) => setMeetingTitle(e.target.value)} className="flex-1 min-w-[160px] h-8 px-2.5 border border-stone-200 rounded-lg" />
            <input type="date" value={meetingDate} onChange={(e) => setMeetingDate(e.target.value)} className="h-8 px-2 border border-stone-200 rounded-lg" />
            <button type="button" onClick={exportCalendar} className="h-8 px-3 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-semibold cursor-pointer">
              Download .ICS
            </button>
          </div>
        </div>
      </div>

      {/* Webhook & REST Payload */}
      <div className="bg-white border border-stone-200/90 rounded-2xl p-4 sm:p-5 shadow-xs space-y-3 text-xs">
        <h3 className="text-sm font-semibold text-stone-900 flex items-center gap-2">
          <Webhook className="w-4 h-4 text-amber-600" /> Outbound Webhook &amp; REST Payload
        </h3>
        <div className="flex gap-2">
          <input
            value={webhookInput}
            disabled={!isAdmin}
            onChange={(e) => setWebhookInput(e.target.value)}
            placeholder="https://hooks.example.com/trixula-crm"
            className="flex-1 h-9 px-3 border border-stone-200 rounded-lg font-mono disabled:opacity-60"
          />
          {isAdmin && (
            <button type="button" onClick={saveWebhook} className="h-9 px-3.5 rounded-lg bg-stone-900 hover:bg-stone-800 text-white font-semibold cursor-pointer">
              Save
            </button>
          )}
        </div>
        {webhookErr && <p className="text-red-700 text-[11px]">{webhookErr}</p>}
        <p className="text-[11px] text-stone-500">
          Only public HTTPS endpoints are accepted (private/loopback hosts are blocked). Sample webhook event payload:
        </p>
        <pre className="p-2.5 rounded-xl bg-stone-900 text-stone-100 text-[11px] overflow-x-auto font-mono">
{`{
  "event": "deal.stage_changed",
  "orgId": "pt-stn",
  "dealCount": ${state.deals.length},
  "timestamp": "${new Date().toISOString()}"
}`}
        </pre>
      </div>

      {/* CSV Import & Export */}
      <div className="lg:col-span-2 bg-white border border-stone-200/90 rounded-2xl p-4 sm:p-5 shadow-xs space-y-3 text-xs">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-semibold text-stone-900">Bulk CSV Import &amp; Export</h3>
            <p className="text-xs text-stone-500">
              Format: <code className="font-mono text-[11px]">company,sector,city,contactName,email,dealValue</code>
            </p>
          </div>
          <button
            type="button"
            onClick={handleExportDealsCsv}
            className="h-8 px-3 rounded-lg border border-stone-200 bg-white hover:bg-stone-50 font-semibold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" /> Export All Deals CSV
          </button>
        </div>
        <textarea
          rows={3}
          value={csvText}
          onChange={(e) => setCsvText(e.target.value)}
          placeholder={'company,sector,city,contactName,email,dealValue\nPT Mega Metal,Manufacturing,Cikarang,Adi Putra,adi@megametal.example,45000'}
          className="w-full p-2.5 border border-stone-200 rounded-lg font-mono text-[11px]"
        />
        <div className="flex flex-wrap items-center justify-between gap-2">
          <button type="button" onClick={handleImportCsv} className="h-8 px-3.5 rounded-lg bg-amber-600 hover:bg-amber-700 text-white font-semibold inline-flex items-center gap-1.5 cursor-pointer">
            <Upload className="w-3.5 h-3.5" /> Import CSV Rows
          </button>
          {importMsg && <span className="text-[11px] font-medium text-stone-700">{importMsg}</span>}
        </div>
      </div>
    </div>
  );
}
