import {
  CrmActivity,
  CrmAuditEntry,
  CrmAutomationRule,
  CrmDeal,
  CrmLeadSource,
  CrmRole,
  CrmStageConfig,
  CrmTask,
} from './types';

export function computeLeadScore(input: {
  value: number;
  source: CrmLeadSource;
  stageProbability: number;
  activityCount: number;
}): number {
  let score = 20;
  if (input.value >= 100000) score += 28;
  else if (input.value >= 50000) score += 20;
  else if (input.value >= 15000) score += 12;
  else score += 5;

  const sourceBoost: Record<CrmLeadSource, number> = {
    Referral: 18,
    'Trade Show': 14,
    Website: 12,
    LinkedIn: 10,
    'Email Campaign': 8,
    'Cold Outreach': 6,
  };
  score += sourceBoost[input.source] ?? 8;
  score += Math.round(input.stageProbability * 0.22);
  score += Math.min(18, input.activityCount * 4);
  return Math.max(0, Math.min(100, score));
}

export function canManageSchemaAndAdmin(role: CrmRole): boolean {
  return role === 'Admin';
}

export function canManageAutomation(role: CrmRole): boolean {
  return role === 'Admin' || role === 'Manager';
}

export function canDeleteRecords(role: CrmRole): boolean {
  return role === 'Admin' || role === 'Manager';
}

export function isRecordVisibleToRole(
  ownerName: string,
  role: CrmRole,
  activeUserName: string
): boolean {
  if (role === 'Admin' || role === 'Manager') return true;
  if (!ownerName) return true;
  const owner = ownerName.trim().toLowerCase();
  const me = activeUserName.trim().toLowerCase();
  if (!me) return true;
  return owner === me || owner.includes(me) || me.includes(owner);
}

export function csvEscape(value: string | number | boolean | undefined): string {
  const s = String(value ?? '');
  const safe = /^[=+\-@\t\r]/.test(s) ? `'${s}` : s;
  return `"${safe.replace(/"/g, '""')}"`;
}

export function parseCsvRows(raw: string): string[][] {
  const lines = raw
    .replace(/\r\n/g, '\n')
    .replace(/\r/g, '\n')
    .split('\n')
    .filter((l) => l.trim().length > 0);
  return lines.map((line) => {
    const out: string[] = [];
    let current = '';
    let inQuotes = false;
    for (let i = 0; i < line.length; i += 1) {
      const ch = line[i];
      if (ch === '"') {
        if (inQuotes && line[i + 1] === '"') {
          current += '"';
          i += 1;
        } else {
          inQuotes = !inQuotes;
        }
      } else if (ch === ',' && !inQuotes) {
        out.push(current.trim());
        current = '';
      } else {
        current += ch;
      }
    }
    out.push(current.trim());
    return out;
  });
}

export function isSafeWebhookUrl(urlString: string): { ok: boolean; reason?: string } {
  const trimmed = urlString.trim();
  if (!trimmed) return { ok: true };
  try {
    const u = new URL(trimmed);
    if (u.protocol !== 'https:') {
      return { ok: false, reason: 'Webhook URL must use HTTPS.' };
    }
    const host = u.hostname.toLowerCase();
    if (
      host === 'localhost' ||
      host === '127.0.0.1' ||
      host === '::1' ||
      host === '0.0.0.0' ||
      host === '169.254.169.254' ||
      host.startsWith('10.') ||
      host.startsWith('192.168.') ||
      /^172\.(1[6-9]|2\d|3[0-1])\./.test(host) ||
      host.endsWith('.local')
    ) {
      return { ok: false, reason: 'Private or loopback addresses are blocked for security.' };
    }
    return { ok: true };
  } catch {
    return { ok: false, reason: 'Enter a valid HTTPS URL (e.g., https://hooks.example.com/crm).' };
  }
}

export function isSafeExternalUrl(urlString: string): boolean {
  try {
    const u = new URL(urlString.trim());
    return u.protocol === 'https:' || u.protocol === 'http:' || u.protocol === 'mailto:';
  } catch {
    return false;
  }
}

export function buildIcsEvent(input: {
  title: string;
  description: string;
  dateStr: string; // YYYY-MM-DD
  startHour?: number;
  durationMinutes?: number;
}): string {
  const cleanDate = input.dateStr.replace(/-/g, '') || new Date().toISOString().slice(0, 10).replace(/-/g, '');
  const startH = String(input.startHour ?? 10).padStart(2, '0');
  const endH = String((input.startHour ?? 10) + Math.max(1, Math.round((input.durationMinutes ?? 60) / 60))).padStart(2, '0');
  const escape = (s: string) => s.replace(/\\/g, '\\\\').replace(/\n/g, '\\n').replace(/[,;]/g, ' ');
  return [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Trixula//CRM Calendar//EN',
    'BEGIN:VEVENT',
    `UID:${Date.now()}@trixula.app`,
    `DTSTAMP:${cleanDate}T${startH}0000Z`,
    `DTSTART:${cleanDate}T${startH}0000`,
    `DTEND:${cleanDate}T${endH}0000`,
    `SUMMARY:${escape(input.title)}`,
    `DESCRIPTION:${escape(input.description)}`,
    'END:VEVENT',
    'END:VCALENDAR',
  ].join('\r\n');
}

export function runStageAutomation(input: {
  deal: CrmDeal;
  stages: CrmStageConfig[];
  rules: CrmAutomationRule[];
  actorName: string;
}): {
  newTasks: CrmTask[];
  newActivities: CrmActivity[];
  updatedOwner?: string;
  triggeredRuleNames: string[];
} {
  const newTasks: CrmTask[] = [];
  const newActivities: CrmActivity[] = [];
  let updatedOwner: string | undefined;
  const triggeredRuleNames: string[] = [];
  const stage = input.stages.find((s) => s.id === input.deal.stageId);

  for (const rule of input.rules) {
    if (!rule.enabled) continue;
    const isWonMatch = rule.trigger === 'deal_won' && stage?.isClosed === 'won';
    const isStageMatch =
      rule.trigger === 'stage_changed' &&
      (!rule.targetStageId || rule.targetStageId === input.deal.stageId);
    if (!isWonMatch && !isStageMatch) continue;

    triggeredRuleNames.push(rule.name);
    if (rule.action === 'assign_owner' && rule.assignOwnerName) {
      updatedOwner = rule.assignOwnerName;
    }
    if (rule.action === 'create_followup_task') {
      const due = new Date(Date.now() + (rule.dueInDays ?? 2) * 86400000).toISOString().slice(0, 10);
      newTasks.push({
        id: `TSK-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 5)}`,
        title: `Follow up: ${input.deal.title} (${stage?.label ?? 'Updated'})`,
        dueDate: due,
        priority: stage?.isClosed === 'won' ? 'Medium' : 'High',
        assignee: updatedOwner || input.deal.ownerName,
        accountId: input.deal.accountId,
        dealId: input.deal.id,
        done: false,
        createdAt: new Date().toISOString(),
      });
    }
    if (rule.action === 'log_email_template') {
      newActivities.push({
        id: `ACT-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 5)}`,
        type: 'Email',
        subject: rule.templateSubject || `Follow-up — ${input.deal.title}`,
        details: (rule.templateBody || 'Automated follow-up template queued for review.').replace(
          /\{\{deal\}\}/g,
          input.deal.title
        ),
        accountId: input.deal.accountId,
        dealId: input.deal.id,
        actorName: `Automation (${input.actorName})`,
        occurredAt: new Date().toISOString(),
      });
    }
  }

  return { newTasks, newActivities, updatedOwner, triggeredRuleNames };
}

export function createAuditEntry(input: {
  actor: string;
  role: CrmRole;
  action: string;
  entity: string;
  entityId: string;
  summary: string;
}): CrmAuditEntry {
  return {
    id: `AUD-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 5)}`,
    timestamp: new Date().toISOString(),
    ...input,
  };
}
