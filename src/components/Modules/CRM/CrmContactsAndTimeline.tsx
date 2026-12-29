import { useState } from 'react';
import {
  Building2,
  CalendarPlus,
  CheckCircle2,
  Circle,
  Link2,
  Mail,
  MessageSquare,
  Phone,
  Plus,
  Trash2,
  Users,
} from 'lucide-react';
import { buildIcsEvent, canDeleteRecords } from '../../../modules/crm/domain/crmEngine';
import {
  CrmAccount,
  CrmAccountStatus,
  CrmActivity,
  CrmActivityType,
  CrmContact,
  CrmLeadSource,
  CrmRole,
  CrmTask,
  CrmTaskPriority,
  CrmWorkspaceState,
} from '../../../modules/crm/domain/types';

interface CrmAccountsTabProps {
  state: CrmWorkspaceState;
  visibleAccounts: CrmAccount[];
  role: CrmRole;
  onAddAccount: (acc: Omit<CrmAccount, 'id' | 'createdAt'>) => void;
  onDeleteAccount: (acc: CrmAccount) => void;
  onAddContact: (con: Omit<CrmContact, 'id' | 'createdAt'>) => void;
}

const LEAD_SOURCES: CrmLeadSource[] = [
  'Website',
  'Referral',
  'Trade Show',
  'Cold Outreach',
  'LinkedIn',
  'Email Campaign',
];

export function CrmAccountsTab({
  state,
  visibleAccounts,
  role,
  onAddAccount,
  onDeleteAccount,
  onAddContact,
}: CrmAccountsTabProps) {
  const [selectedAccId, setSelectedAccId] = useState<string>(visibleAccounts[0]?.id ?? '');
  const [accName, setAccName] = useState('');
  const [accSector, setAccSector] = useState('Manufacturing');
  const [accCity, setAccCity] = useState('Jakarta');
  const [accSource, setAccSource] = useState<CrmLeadSource>('Website');
  const [accStatus, setAccStatus] = useState<CrmAccountStatus>('Prospect');
  const [accOwner, setAccOwner] = useState('');

  const [conName, setConName] = useState('');
  const [conTitle, setConTitle] = useState('');
  const [conEmail, setConEmail] = useState('');
  const [conPhone, setConPhone] = useState('');
  const [conRole, setConRole] = useState<CrmContact['roleTag']>('Decision Maker');
  const [reportsTo, setReportsTo] = useState('');

  const activeAcc = visibleAccounts.find((a) => a.id === selectedAccId) ?? visibleAccounts[0];
  const accContacts = state.contacts.filter((c) => c.accountId === activeAcc?.id);

  const handleSubmitAccount = (e: React.FormEvent) => {
    e.preventDefault();
    if (!accName.trim()) return;
    onAddAccount({
      name: accName.trim(),
      sector: accSector.trim() || 'Industrial',
      status: accStatus,
      source: accSource,
      city: accCity.trim() || 'Jakarta',
      website: '',
      ownerName: accOwner.trim() || 'Sales Team',
      annualRevenue: 0,
      notes: '',
      customValues: {},
    });
    setAccName('');
  };

  const handleSubmitContact = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeAcc || !conName.trim()) return;
    onAddContact({
      accountId: activeAcc.id,
      name: conName.trim(),
      title: conTitle.trim() || 'Contact',
      email: conEmail.trim(),
      phone: conPhone.trim(),
      source: activeAcc.source,
      roleTag: conRole,
      reportsToContactId: reportsTo || undefined,
      ownerName: activeAcc.ownerName,
    });
    setConName('');
    setConTitle('');
    setConEmail('');
    setConPhone('');
    setReportsTo('');
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
      {/* Left: Account List + Quick Create */}
      <div className="lg:col-span-5 space-y-3">
        <div className="bg-white border border-stone-200/90 rounded-2xl p-4 shadow-xs space-y-2.5">
          <h3 className="text-xs font-semibold text-stone-900 flex items-center gap-1.5">
            <Building2 className="w-3.5 h-3.5 text-amber-600" /> Customer Accounts ({visibleAccounts.length})
          </h3>
          <div className="space-y-2 max-h-[340px] overflow-y-auto pr-1">
            {visibleAccounts.map((acc) => (
              <div
                key={acc.id}
                onClick={() => setSelectedAccId(acc.id)}
                className={`p-3 rounded-xl border transition-colors cursor-pointer ${
                  activeAcc?.id === acc.id
                    ? 'border-amber-400 bg-amber-50/50'
                    : 'border-stone-200/80 bg-stone-50/40 hover:bg-stone-50'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-stone-900 truncate">{acc.name}</p>
                    <p className="text-[11px] text-stone-500">
                      {acc.sector} · {acc.city} · {acc.source}
                    </p>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-white border border-stone-200 text-stone-700">
                      {acc.status}
                    </span>
                    {canDeleteRecords(role) && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onDeleteAccount(acc);
                        }}
                        className="p-1 text-stone-400 hover:text-red-600 rounded cursor-pointer"
                        aria-label={`Delete ${acc.name}`}
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        <form onSubmit={handleSubmitAccount} className="bg-white border border-stone-200/90 rounded-2xl p-4 shadow-xs space-y-2.5 text-xs">
          <h4 className="font-semibold text-stone-900">Add New Account</h4>
          <input required value={accName} onChange={(e) => setAccName(e.target.value)} placeholder="Company name" className="w-full h-8 px-2.5 border border-stone-200 rounded-lg" />
          <div className="grid grid-cols-2 gap-2">
            <input value={accSector} onChange={(e) => setAccSector(e.target.value)} placeholder="Sector" className="h-8 px-2.5 border border-stone-200 rounded-lg" />
            <input value={accCity} onChange={(e) => setAccCity(e.target.value)} placeholder="City" className="h-8 px-2.5 border border-stone-200 rounded-lg" />
          </div>
          <div className="grid grid-cols-2 gap-2">
            <select value={accStatus} onChange={(e) => setAccStatus(e.target.value as CrmAccountStatus)} className="h-8 px-2 border border-stone-200 rounded-lg bg-white">
              {(['Prospect', 'Active', 'Partner', 'Churned'] as CrmAccountStatus[]).map((s) => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>
            <select value={accSource} onChange={(e) => setAccSource(e.target.value as CrmLeadSource)} className="h-8 px-2 border border-stone-200 rounded-lg bg-white">
              {LEAD_SOURCES.map((s) => <option key={s} value={s}>{s}</option>)}
            </select>
          </div>
          <input value={accOwner} onChange={(e) => setAccOwner(e.target.value)} placeholder="Account owner name" className="w-full h-8 px-2.5 border border-stone-200 rounded-lg" />
          <button type="submit" className="w-full h-8 rounded-lg bg-amber-600 hover:bg-amber-700 text-white font-semibold inline-flex items-center justify-center gap-1 cursor-pointer">
            <Plus className="w-3.5 h-3.5" /> Add Account
          </button>
        </form>
      </div>

      {/* Right: Account Contacts & Org Relationship */}
      <div className="lg:col-span-7 bg-white border border-stone-200/90 rounded-2xl p-4 sm:p-5 shadow-xs space-y-4">
        {activeAcc ? (
          <>
            <div className="flex flex-wrap items-start justify-between gap-2 pb-3 border-b border-stone-100">
              <div>
                <h3 className="text-sm font-semibold text-stone-900">{activeAcc.name}</h3>
                <p className="text-xs text-stone-500 mt-0.5">
                  Owner: {activeAcc.ownerName} · Source: {activeAcc.source} · {activeAcc.city}
                </p>
              </div>
              <span className="text-[11px] font-semibold px-2 py-0.5 rounded-md border border-amber-200 bg-amber-50 text-amber-800">
                {activeAcc.status}
              </span>
            </div>

            <div className="space-y-2">
              <h4 className="text-xs font-semibold text-stone-800 flex items-center gap-1.5">
                <Users className="w-3.5 h-3.5 text-amber-600" /> Contacts &amp; Relationships ({accContacts.length})
              </h4>
              {accContacts.map((c) => {
                const manager = accContacts.find((m) => m.id === c.reportsToContactId);
                return (
                  <div key={c.id} className="p-3 rounded-xl border border-stone-200/80 bg-stone-50/50 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 text-xs">
                    <div>
                      <p className="font-semibold text-stone-900">
                        {c.name}{' '}
                        <span className="text-[10px] font-medium px-1.5 py-0.5 rounded bg-white border border-stone-200 text-stone-600 ml-1">
                          {c.roleTag}
                        </span>
                      </p>
                      <p className="text-[11px] text-stone-600 mt-0.5">{c.title}</p>
                      <p className="text-[11px] text-stone-500 mt-0.5">
                        {c.email || '—'} · {c.phone || '—'}
                      </p>
                      {manager && (
                        <p className="text-[11px] text-indigo-700 mt-1 inline-flex items-center gap-1">
                          <Link2 className="w-3 h-3" /> Reports to: {manager.name} ({manager.title})
                        </p>
                      )}
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      {c.email && (
                        <a
                          href={`mailto:${encodeURIComponent(c.email)}`}
                          className="h-7 px-2 rounded-md border border-stone-200 bg-white hover:bg-stone-100 text-stone-700 text-[11px] inline-flex items-center gap-1"
                        >
                          <Mail className="w-3 h-3" /> Email
                        </a>
                      )}
                      {c.phone && (
                        <a
                          href={`tel:${encodeURIComponent(c.phone.replace(/\s+/g, ''))}`}
                          className="h-7 px-2 rounded-md border border-stone-200 bg-white hover:bg-stone-100 text-stone-700 text-[11px] inline-flex items-center gap-1"
                        >
                          <Phone className="w-3 h-3" /> Call
                        </a>
                      )}
                    </div>
                  </div>
                );
              })}
              {accContacts.length === 0 && (
                <p className="text-xs text-stone-400 py-3">No contacts linked to this account yet.</p>
              )}
            </div>

            <form onSubmit={handleSubmitContact} className="pt-3 border-t border-stone-100 space-y-2.5 text-xs">
              <h4 className="font-semibold text-stone-900">Link New Contact</h4>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <input required value={conName} onChange={(e) => setConName(e.target.value)} placeholder="Contact full name" className="h-8 px-2.5 border border-stone-200 rounded-lg" />
                <input value={conTitle} onChange={(e) => setConTitle(e.target.value)} placeholder="Job title" className="h-8 px-2.5 border border-stone-200 rounded-lg" />
                <input type="email" value={conEmail} onChange={(e) => setConEmail(e.target.value)} placeholder="Email" className="h-8 px-2.5 border border-stone-200 rounded-lg" />
                <input value={conPhone} onChange={(e) => setConPhone(e.target.value)} placeholder="Phone / WhatsApp" className="h-8 px-2.5 border border-stone-200 rounded-lg" />
                <select value={conRole} onChange={(e) => setConRole(e.target.value as CrmContact['roleTag'])} className="h-8 px-2 border border-stone-200 rounded-lg bg-white">
                  {(['Decision Maker', 'Champion', 'Influencer', 'Procurement', 'Technical'] as CrmContact['roleTag'][]).map((r) => (
                    <option key={r} value={r}>{r}</option>
                  ))}
                </select>
                <select value={reportsTo} onChange={(e) => setReportsTo(e.target.value)} className="h-8 px-2 border border-stone-200 rounded-lg bg-white">
                  <option value="">Reports to (optional)</option>
                  {accContacts.map((c) => (
                    <option key={c.id} value={c.id}>{c.name}</option>
                  ))}
                </select>
              </div>
              <button type="submit" className="h-8 px-3.5 rounded-lg bg-stone-900 hover:bg-stone-800 text-white font-semibold cursor-pointer">
                Add Contact
              </button>
            </form>
          </>
        ) : (
          <p className="text-xs text-stone-500">Create an account on the left to manage contacts.</p>
        )}
      </div>
    </div>
  );
}

interface CrmTimelineTabProps {
  state: CrmWorkspaceState;
  onAddActivity: (act: Omit<CrmActivity, 'id' | 'occurredAt'>) => void;
}

export function CrmTimelineTab({ state, onAddActivity }: CrmTimelineTabProps) {
  const [type, setType] = useState<CrmActivityType>('Call');
  const [subject, setSubject] = useState('');
  const [details, setDetails] = useState('');
  const [dealId, setDealId] = useState(state.deals[0]?.id ?? '');
  const [filterType, setFilterType] = useState<'ALL' | CrmActivityType>('ALL');

  const downloadIcs = (act: CrmActivity) => {
    const ics = buildIcsEvent({
      title: act.subject,
      description: act.details || act.subject,
      dateStr: act.occurredAt.slice(0, 10),
    });
    const blob = new Blob([ics], { type: 'text/calendar;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `crm-meeting-${act.id}.ics`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!subject.trim()) return;
    const deal = state.deals.find((d) => d.id === dealId);
    onAddActivity({
      type,
      subject: subject.trim(),
      details: details.trim(),
      dealId: deal?.id,
      accountId: deal?.accountId,
      contactId: deal?.contactId,
      actorName: 'Current User',
    });
    setSubject('');
    setDetails('');
  };

  const iconFor = (t: CrmActivityType) => {
    if (t === 'Call') return <Phone className="w-3.5 h-3.5 text-sky-600" />;
    if (t === 'Email') return <Mail className="w-3.5 h-3.5 text-amber-600" />;
    if (t === 'Meeting') return <CalendarPlus className="w-3.5 h-3.5 text-emerald-600" />;
    return <MessageSquare className="w-3.5 h-3.5 text-stone-600" />;
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
      <form onSubmit={handleSubmit} className="lg:col-span-4 bg-white border border-stone-200/90 rounded-2xl p-4 shadow-xs space-y-3 text-xs h-fit">
        <h3 className="text-sm font-semibold text-stone-900">Log Activity</h3>
        <div className="grid grid-cols-2 gap-2">
          <select value={type} onChange={(e) => setType(e.target.value as CrmActivityType)} className="h-9 px-2.5 border border-stone-200 rounded-lg bg-white">
            {(['Call', 'Email', 'Meeting', 'Note'] as CrmActivityType[]).map((t) => (
              <option key={t} value={t}>{t}</option>
            ))}
          </select>
          <select value={dealId} onChange={(e) => setDealId(e.target.value)} className="h-9 px-2.5 border border-stone-200 rounded-lg bg-white">
            <option value="">No linked deal</option>
            {state.deals.map((d) => <option key={d.id} value={d.id}>{d.title}</option>)}
          </select>
        </div>
        <input required value={subject} onChange={(e) => setSubject(e.target.value)} placeholder="Activity summary / subject" className="w-full h-9 px-3 border border-stone-200 rounded-lg" />
        <textarea rows={3} value={details} onChange={(e) => setDetails(e.target.value)} placeholder="Outcome, next step, or meeting notes..." className="w-full p-2.5 border border-stone-200 rounded-lg" />
        <button type="submit" className="w-full h-9 rounded-lg bg-amber-600 hover:bg-amber-700 text-white font-semibold cursor-pointer">
          Save to Timeline
        </button>
      </form>

      <div className="lg:col-span-8 bg-white border border-stone-200/90 rounded-2xl p-4 shadow-xs space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-sm font-semibold text-stone-900">Activity Timeline</h3>
          <div className="flex items-center gap-1 p-1 bg-stone-100 rounded-lg">
            {(['ALL', 'Call', 'Email', 'Meeting', 'Note'] as const).map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setFilterType(t)}
                className={`px-2 py-1 text-[11px] font-semibold rounded-md cursor-pointer ${
                  filterType === t ? 'bg-white text-stone-900 shadow-xs' : 'text-stone-600'
                }`}
              >
                {t === 'ALL' ? 'All' : t}
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-2.5 max-h-[500px] overflow-y-auto pr-1">
          {state.activities
            .filter((a) => filterType === 'ALL' || a.type === filterType)
            .map((act) => {
              const deal = state.deals.find((d) => d.id === act.dealId);
              return (
                <div key={act.id} className="p-3 rounded-xl border border-stone-200/80 bg-stone-50/40 flex items-start gap-3 text-xs">
                  <span className="w-8 h-8 rounded-lg bg-white border border-stone-200 flex items-center justify-center shrink-0">
                    {iconFor(act.type)}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="font-semibold text-stone-900">{act.subject}</p>
                      <span className="text-[10px] font-mono text-stone-400">
                        {act.occurredAt.slice(0, 16).replace('T', ' ')}
                      </span>
                    </div>
                    <p className="text-stone-600 mt-1">{act.details || '—'}</p>
                    <div className="flex flex-wrap items-center justify-between gap-2 mt-2 text-[11px] text-stone-500">
                      <span>
                        {act.actorName} {deal ? `· ${deal.title}` : ''}
                      </span>
                      {act.type === 'Meeting' && (
                        <button
                          type="button"
                          onClick={() => downloadIcs(act)}
                          className="text-emerald-700 font-semibold hover:underline inline-flex items-center gap-1 cursor-pointer"
                        >
                          <CalendarPlus className="w-3 h-3" /> Export .ICS
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
        </div>
      </div>
    </div>
  );
}

interface CrmTasksTabProps {
  state: CrmWorkspaceState;
  onAddTask: (task: Omit<CrmTask, 'id' | 'createdAt' | 'done'>) => void;
  onToggleTask: (id: string) => void;
  onDeleteTask: (id: string) => void;
}

export function CrmTasksTab({ state, onAddTask, onToggleTask, onDeleteTask }: CrmTasksTabProps) {
  const [title, setTitle] = useState('');
  const [dueDate, setDueDate] = useState(new Date(Date.now() + 3 * 86400000).toISOString().slice(0, 10));
  const [priority, setPriority] = useState<CrmTaskPriority>('High');
  const [assignee, setAssignee] = useState('Rina Kusuma');
  const [dealId, setDealId] = useState(state.deals[0]?.id ?? '');

  const today = new Date().toISOString().slice(0, 10);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    const deal = state.deals.find((d) => d.id === dealId);
    onAddTask({
      title: title.trim(),
      dueDate,
      priority,
      assignee: assignee.trim() || 'Sales Team',
      dealId: deal?.id,
      accountId: deal?.accountId,
    });
    setTitle('');
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
      <form onSubmit={handleSubmit} className="lg:col-span-4 bg-white border border-stone-200/90 rounded-2xl p-4 shadow-xs space-y-3 text-xs h-fit">
        <h3 className="text-sm font-semibold text-stone-900">New Follow-Up Task</h3>
        <input required value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Follow-up action..." className="w-full h-9 px-3 border border-stone-200 rounded-lg" />
        <div className="grid grid-cols-2 gap-2">
          <input type="date" value={dueDate} onChange={(e) => setDueDate(e.target.value)} className="h-9 px-2.5 border border-stone-200 rounded-lg" />
          <select value={priority} onChange={(e) => setPriority(e.target.value as CrmTaskPriority)} className="h-9 px-2.5 border border-stone-200 rounded-lg bg-white">
            {(['Low', 'Medium', 'High', 'Urgent'] as CrmTaskPriority[]).map((p) => (
              <option key={p} value={p}>{p}</option>
            ))}
          </select>
        </div>
        <input value={assignee} onChange={(e) => setAssignee(e.target.value)} placeholder="Assignee" className="w-full h-9 px-3 border border-stone-200 rounded-lg" />
        <select value={dealId} onChange={(e) => setDealId(e.target.value)} className="w-full h-9 px-2.5 border border-stone-200 rounded-lg bg-white">
          <option value="">No linked deal</option>
          {state.deals.map((d) => <option key={d.id} value={d.id}>{d.title}</option>)}
        </select>
        <button type="submit" className="w-full h-9 rounded-lg bg-amber-600 hover:bg-amber-700 text-white font-semibold cursor-pointer">
          Add Task
        </button>
      </form>

      <div className="lg:col-span-8 bg-white border border-stone-200/90 rounded-2xl p-4 shadow-xs space-y-2.5">
        <h3 className="text-sm font-semibold text-stone-900">Tasks &amp; Follow-Up Reminders</h3>
        {state.tasks.map((task) => {
          const overdue = !task.done && task.dueDate < today;
          const deal = state.deals.find((d) => d.id === task.dealId);
          return (
            <div
              key={task.id}
              className={`p-3 rounded-xl border flex items-start justify-between gap-3 text-xs ${
                task.done
                  ? 'bg-stone-50/50 border-stone-200/70 opacity-70'
                  : overdue
                  ? 'bg-red-50/50 border-red-200'
                  : 'bg-white border-stone-200/90'
              }`}
            >
              <button
                type="button"
                onClick={() => onToggleTask(task.id)}
                className="flex items-start gap-2.5 text-left cursor-pointer"
              >
                {task.done ? (
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 mt-0.5 shrink-0" />
                ) : (
                  <Circle className="w-4 h-4 text-stone-400 mt-0.5 shrink-0" />
                )}
                <div>
                  <p className={`font-semibold ${task.done ? 'line-through text-stone-500' : 'text-stone-900'}`}>
                    {task.title}
                  </p>
                  <p className="text-[11px] text-stone-500 mt-0.5">
                    Due <span className={`font-mono ${overdue ? 'text-red-700 font-semibold' : ''}`}>{task.dueDate}</span> · {task.assignee} {deal ? `· ${deal.title}` : ''}
                  </p>
                </div>
              </button>
              <div className="flex items-center gap-1.5 shrink-0">
                <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded border border-stone-200 bg-stone-50 text-stone-700">
                  {task.priority}
                </span>
                <button
                  type="button"
                  onClick={() => onDeleteTask(task.id)}
                  className="p-1 text-stone-400 hover:text-red-600 rounded cursor-pointer"
                  aria-label="Delete task"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
