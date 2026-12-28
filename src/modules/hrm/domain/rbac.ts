import { HrmRole, HrmSubModule, LeaveApprovalStage } from './types';

export interface HrmPermissionMatrix {
  canViewAllEmployees: boolean;
  canManageCoreHr: boolean;
  canApproveLeaveManager: boolean;
  canApproveLeaveHr: boolean;
  canViewPayrollAll: boolean;
  canManagePayroll: boolean;
  canApproveReimbursement: boolean;
  canManagePerformance: boolean;
  canManageRecruitment: boolean;
  canManageLearning: boolean;
  canViewAnalytics: boolean;
}

const ROLE_PERMISSIONS: Record<HrmRole, HrmPermissionMatrix> = {
  Admin: {
    canViewAllEmployees: true,
    canManageCoreHr: true,
    canApproveLeaveManager: true,
    canApproveLeaveHr: true,
    canViewPayrollAll: true,
    canManagePayroll: true,
    canApproveReimbursement: true,
    canManagePerformance: true,
    canManageRecruitment: true,
    canManageLearning: true,
    canViewAnalytics: true,
  },
  HR: {
    canViewAllEmployees: true,
    canManageCoreHr: true,
    canApproveLeaveManager: true,
    canApproveLeaveHr: true,
    canViewPayrollAll: true,
    canManagePayroll: true,
    canApproveReimbursement: true,
    canManagePerformance: true,
    canManageRecruitment: true,
    canManageLearning: true,
    canViewAnalytics: true,
  },
  Manager: {
    canViewAllEmployees: true,
    canManageCoreHr: false,
    canApproveLeaveManager: true,
    canApproveLeaveHr: false,
    canViewPayrollAll: false,
    canManagePayroll: false,
    canApproveReimbursement: true,
    canManagePerformance: true,
    canManageRecruitment: false,
    canManageLearning: false,
    canViewAnalytics: true,
  },
  Employee: {
    canViewAllEmployees: false,
    canManageCoreHr: false,
    canApproveLeaveManager: false,
    canApproveLeaveHr: false,
    canViewPayrollAll: false,
    canManagePayroll: false,
    canApproveReimbursement: false,
    canManagePerformance: false,
    canManageRecruitment: false,
    canManageLearning: false,
    canViewAnalytics: false,
  },
};

export function getHrmPermissions(role: HrmRole): HrmPermissionMatrix {
  return ROLE_PERMISSIONS[role];
}

export function canAccessSubModule(role: HrmRole, sub: HrmSubModule): boolean {
  const perms = getHrmPermissions(role);
  switch (sub) {
    case 'hub':
    case 'attendance':
    case 'leave':
    case 'reimbursement':
    case 'learning':
    case 'ess':
      return true;
    case 'core-hr':
      return true; // Employees see limited directory; HR/Admin see contracts & edit controls
    case 'payroll':
      return perms.canViewPayrollAll || role === 'Employee'; // Employees see own payslip only
    case 'performance':
      return true;
    case 'recruitment':
      return perms.canManageRecruitment || role === 'Manager';
    case 'analytics':
      return perms.canViewAnalytics;
    default:
      return false;
  }
}

export function canApproveLeaveAtStage(role: HrmRole, stage: LeaveApprovalStage): boolean {
  const perms = getHrmPermissions(role);
  if (stage === 'Pending Manager') return perms.canApproveLeaveManager;
  if (stage === 'Pending HR') return perms.canApproveLeaveHr;
  return false;
}

export function deriveDefaultHrmRole(isAdmin: boolean, department: string): HrmRole {
  if (isAdmin) return 'Admin';
  const dept = department.toUpperCase();
  if (dept.includes('HUMAN') || dept.includes('HR')) return 'HR';
  if (dept.includes('MANAGER') || dept.includes('LEAD')) return 'Manager';
  return 'Employee';
}
