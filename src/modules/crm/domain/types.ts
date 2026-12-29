export type CrmRole = 'Admin' | 'Manager' | 'Sales Rep';

export type CrmAccountStatus = 'Prospect' | 'Active' | 'Churned' | 'Partner';

export type CrmLeadSource =
  | 'Website'
  | 'Referral'
  | 'Trade Show'
  | 'Cold Outreach'
  | 'LinkedIn'
  | 'Email Campaign';

export type CrmActivityType = 'Call' | 'Email' | 'Meeting' | 'Note';

export type CrmTaskPriority = 'Low' | 'Medium' | 'High' | 'Urgent';

export type CrmDocumentKind = 'Proposal' | 'Contract' | 'Quotation' | 'Attachment';

export interface CrmStageConfig {
  id: string;
  label: string;
  probability: number;
  color: string;
  isClosed?: 'won' | 'lost';
}

export interface CrmCustomFieldDef {
  id: string;
  key: string;
  label: string;
  type: 'text' | 'number' | 'select';
  options?: string[];
  required?: boolean;
}

export interface CrmAccount {
  id: string;
  name: string;
  sector: string;
  status: CrmAccountStatus;
  source: CrmLeadSource;
  city: string;
  website: string;
  ownerName: string;
  annualRevenue: number;
  notes: string;
  customValues: Record<string, string>;
  createdAt: string;
}

export interface CrmContact {
  id: string;
  accountId: string;
  name: string;
  title: string;
  email: string;
  phone: string;
  source: CrmLeadSource;
  roleTag: 'Decision Maker' | 'Champion' | 'Influencer' | 'Procurement' | 'Technical';
  reportsToContactId?: string;
  ownerName: string;
  createdAt: string;
}

export interface CrmDeal {
  id: string;
  title: string;
  accountId: string;
  contactId?: string;
  value: number;
  stageId: string;
  probability: number;
  leadScore: number;
  source: CrmLeadSource;
  ownerName: string;
  expectedCloseDate: string;
  notes: string;
  customValues: Record<string, string>;
  createdAt: string;
  updatedAt: string;
}

export interface CrmActivity {
  id: string;
  type: CrmActivityType;
  subject: string;
  details: string;
  accountId?: string;
  dealId?: string;
  contactId?: string;
  actorName: string;
  occurredAt: string;
}

export interface CrmTask {
  id: string;
  title: string;
  dueDate: string;
  priority: CrmTaskPriority;
  assignee: string;
  accountId?: string;
  dealId?: string;
  done: boolean;
  createdAt: string;
}

export interface CrmDocument {
  id: string;
  name: string;
  kind: CrmDocumentKind;
  accountId?: string;
  dealId?: string;
  mimeType: string;
  sizeBytes: number;
  dataUrl: string;
  uploadedBy: string;
  uploadedAt: string;
}

export interface CrmAutomationRule {
  id: string;
  name: string;
  enabled: boolean;
  trigger: 'lead_created' | 'stage_changed' | 'deal_won';
  targetStageId?: string;
  action: 'assign_owner' | 'create_followup_task' | 'log_email_template' | 'send_webhook';
  assignOwnerName?: string;
  templateSubject?: string;
  templateBody?: string;
  dueInDays?: number;
}

export interface CrmEmailTemplate {
  id: string;
  name: string;
  subject: string;
  body: string;
}

export interface CrmIntegrationConfig {
  emailProvider: 'None' | 'Google OAuth' | 'IMAP/SMTP';
  emailAddress: string;
  emailConnected: boolean;
  calendarProvider: 'None' | 'Google Calendar' | 'ICS Export';
  chatChannel: 'WhatsApp' | 'Slack' | 'Microsoft Teams';
  webhookUrl: string;
  webhookEvents: Array<'deal.created' | 'deal.stage_changed' | 'deal.won' | 'task.created'>;
  monthlyQuota: number;
}

export interface CrmAuditEntry {
  id: string;
  timestamp: string;
  actor: string;
  role: CrmRole;
  action: string;
  entity: string;
  entityId: string;
  summary: string;
}

export interface CrmWorkspaceState {
  orgId: 'pt-stn';
  stages: CrmStageConfig[];
  customFields: CrmCustomFieldDef[];
  accounts: CrmAccount[];
  contacts: CrmContact[];
  deals: CrmDeal[];
  activities: CrmActivity[];
  tasks: CrmTask[];
  documents: CrmDocument[];
  automationRules: CrmAutomationRule[];
  emailTemplates: CrmEmailTemplate[];
  integrations: CrmIntegrationConfig;
  auditLog: CrmAuditEntry[];
}
