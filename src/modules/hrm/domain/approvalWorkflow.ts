import { canApproveLeaveAtStage, getHrmPermissions } from './rbac';
import {
  HrmRole,
  LeaveApprovalStage,
  LeaveRequest,
  ReimbursementClaim,
  ReimbursementStatus,
} from './types';

export interface TransitionResult<T> {
  ok: boolean;
  error?: string;
  next?: T;
}

export function countInclusiveDays(startDate: string, endDate: string): number {
  const s = new Date(`${startDate}T00:00:00Z`).getTime();
  const e = new Date(`${endDate}T00:00:00Z`).getTime();
  if (Number.isNaN(s) || Number.isNaN(e) || e < s) return 0;
  return Math.floor((e - s) / 86_400_000) + 1;
}

export function detectScheduleConflict(
  existing: LeaveRequest[],
  employeeId: string,
  startDate: string,
  endDate: string,
  ignoreId?: string
): boolean {
  return existing.some((req) => {
    if (req.id === ignoreId) return false;
    if (req.employeeId !== employeeId) return false;
    if (req.stage === 'Rejected') return false;
    if (req.type === 'Lembur') return false;
    return req.startDate <= endDate && req.endDate >= startDate;
  });
}

export function transitionLeaveApproval(
  request: LeaveRequest,
  role: HrmRole,
  decision: 'approve' | 'reject',
  note: string
): TransitionResult<LeaveRequest> {
  if (request.stage === 'Approved' || request.stage === 'Rejected') {
    return { ok: false, error: `Request is already finalized as ${request.stage}.` };
  }

  if (!canApproveLeaveAtStage(role, request.stage)) {
    return {
      ok: false,
      error: `Role ${role} is not authorized to review stage "${request.stage}".`,
    };
  }

  const nowIso = new Date().toISOString();
  let nextStage: LeaveApprovalStage;
  if (decision === 'reject') {
    nextStage = 'Rejected';
  } else if (request.stage === 'Pending Manager') {
    nextStage = role === 'Admin' || role === 'HR' ? 'Approved' : 'Pending HR';
  } else {
    nextStage = 'Approved';
  }

  const trimmedNote = note.trim().slice(0, 240);
  const next: LeaveRequest = {
    ...request,
    stage: nextStage,
    managerNote: request.stage === 'Pending Manager' ? trimmedNote || request.managerNote : request.managerNote,
    hrNote: request.stage === 'Pending HR' || role === 'HR' || role === 'Admin' ? trimmedNote || request.hrNote : request.hrNote,
    updatedAt: nowIso,
  };

  return { ok: true, next };
}

export function transitionReimbursementStatus(
  claim: ReimbursementClaim,
  role: HrmRole,
  targetStatus: ReimbursementStatus,
  reviewerNote: string
): TransitionResult<ReimbursementClaim> {
  const perms = getHrmPermissions(role);
  if (!perms.canApproveReimbursement) {
    return { ok: false, error: `Role ${role} cannot approve or disburse reimbursements.` };
  }

  const allowed: Record<ReimbursementStatus, ReimbursementStatus[]> = {
    Pending: ['Approved', 'Rejected'],
    Approved: ['Paid', 'Rejected'],
    Paid: [],
    Rejected: [],
  };

  if (!allowed[claim.status].includes(targetStatus)) {
    return {
      ok: false,
      error: `Invalid transition from ${claim.status} to ${targetStatus}.`,
    };
  }

  if (targetStatus === 'Paid' && role !== 'Admin' && role !== 'HR') {
    return { ok: false, error: 'Only HR or Admin can mark reimbursement as Paid.' };
  }

  return {
    ok: true,
    next: {
      ...claim,
      status: targetStatus,
      reviewerNote: reviewerNote.trim().slice(0, 240) || claim.reviewerNote,
      updatedAt: new Date().toISOString(),
    },
  };
}
