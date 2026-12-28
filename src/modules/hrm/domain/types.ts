import { HrmAttendanceRecord, HrmEmployee } from '../../../types/wms';

export type HrmRole = 'Admin' | 'HR' | 'Manager' | 'Employee';

export type HrmSubModule =
  | 'hub'
  | 'core-hr'
  | 'attendance'
  | 'leave'
  | 'payroll'
  | 'reimbursement'
  | 'performance'
  | 'recruitment'
  | 'learning'
  | 'analytics'
  | 'ess';

export type ContractType = 'PKWTT' | 'PKWT' | 'Probation' | 'Internship';

export interface EmployeeContract {
  employeeId: string;
  contractType: ContractType;
  startDate: string;
  endDate: string; // empty string for PKWTT
  baseSalaryIdr: number;
  allowanceIdr: number;
  bankName: string;
  bankAccount: string;
  npwp: string;
  bpjsHealthNo: string;
  bpjsTkNo: string;
  phone: string;
  emergencyContact: string;
  managerId: string;
  annualLeaveBalance: number;
}

export type AttendanceVerifyStatus = 'Verified' | 'Mock Suspected' | 'No GPS';

export interface ExtendedAttendanceMeta {
  attendanceId: string;
  latitude: number | null;
  longitude: number | null;
  accuracyMeters: number | null;
  selfieDataUrl: string;
  verifyStatus: AttendanceVerifyStatus;
  overtimeHours: number;
  deviceNote: string;
}

export type LeaveType = 'Cuti Tahunan' | 'Cuti Sakit' | 'Izin Khusus' | 'Lembur';

export type LeaveApprovalStage =
  | 'Pending Manager'
  | 'Pending HR'
  | 'Approved'
  | 'Rejected';

export interface LeaveRequest {
  id: string;
  idempotencyKey: string;
  employeeId: string;
  employeeName: string;
  hrmid: string;
  department: string;
  type: LeaveType;
  startDate: string;
  endDate: string;
  days: number;
  overtimeHours: number;
  reason: string;
  stage: LeaveApprovalStage;
  hasConflict: boolean;
  managerNote: string;
  hrNote: string;
  createdAt: string;
  updatedAt: string;
}

export type ReimbursementCategory =
  | 'Transportasi'
  | 'Perjalanan Dinas'
  | 'Kesehatan'
  | 'Operasional'
  | 'Makan Lembur';

export type ReimbursementStatus = 'Pending' | 'Approved' | 'Paid' | 'Rejected';

export interface ReimbursementClaim {
  id: string;
  idempotencyKey: string;
  employeeId: string;
  employeeName: string;
  department: string;
  category: ReimbursementCategory;
  amountIdr: number;
  claimDate: string;
  description: string;
  receiptDataUrl: string;
  status: ReimbursementStatus;
  reviewerNote: string;
  createdAt: string;
  updatedAt: string;
}

export interface PayrollLineItem {
  employeeId: string;
  hrmid: string;
  employeeName: string;
  department: string;
  bankName: string;
  bankAccount: string;
  baseSalary: number;
  allowances: number;
  overtimeHours: number;
  overtimePay: number;
  thrAmount: number;
  grossPay: number;
  bpjsHealthEmployee: number;
  bpjsHealthCompany: number;
  bpjsJhtEmployee: number;
  bpjsJhtCompany: number;
  bpjsJpEmployee: number;
  bpjsJpCompany: number;
  bpjsJkkCompany: number;
  bpjsJkmCompany: number;
  pph21Monthly: number;
  totalDeductions: number;
  netPay: number;
}

export type PayrollRunStatus = 'Draft' | 'Reviewed' | 'Disbursed';

export interface PayrollSettings {
  periodKey: string; // e.g. '2026-12'
  includeThr: boolean;
  status: PayrollRunStatus;
  lastExportedAt: string;
}

export interface OkrRecord {
  id: string;
  employeeId: string;
  employeeName: string;
  department: string;
  quarter: string;
  objective: string;
  keyResult: string;
  progressPct: number;
  rating: number; // 1-5
  feedback360: string;
  updatedAt: string;
}

export type CandidateStage = 'Applied' | 'Screening' | 'Interview' | 'Offer' | 'Hired' | 'Rejected';

export interface JobPosting {
  id: string;
  title: string;
  department: string;
  location: string;
  headcount: number;
  status: 'Open' | 'Paused' | 'Closed';
}

export interface CandidateRecord {
  id: string;
  jobId: string;
  jobTitle: string;
  fullName: string;
  email: string;
  stage: CandidateStage;
  score: number;
  updatedAt: string;
}

export interface OnboardingTask {
  id: string;
  candidateName: string;
  documentName: string;
  department: string;
  completed: boolean;
  dueDate: string;
}

export interface LearningCourse {
  id: string;
  title: string;
  category: string;
  durationHours: number;
  skillTag: string;
  mandatory: boolean;
  enrolledCount: number;
  completionPct: number;
}

export interface OfflineMutation {
  idempotencyKey: string;
  entity:
    | 'employee'
    | 'attendance'
    | 'leave'
    | 'reimbursement'
    | 'contract'
    | 'okr'
    | 'candidate'
    | 'onboarding'
    | 'learning'
    | 'payroll';
  action: 'upsert' | 'delete';
  payloadSummary: string;
  createdAt: string;
  status: 'queued' | 'synced';
}

export interface HrmWorkspaceState {
  orgId: 'pt-stn';
  contracts: EmployeeContract[];
  attendanceMeta: Record<string, ExtendedAttendanceMeta>;
  leaveRequests: LeaveRequest[];
  reimbursements: ReimbursementClaim[];
  payrollSettings: PayrollSettings;
  okrs: OkrRecord[];
  jobs: JobPosting[];
  candidates: CandidateRecord[];
  onboardingTasks: OnboardingTask[];
  courses: LearningCourse[];
  updatedAt: string;
}

export interface HrmUiContext {
  role: HrmRole;
  activeEmployeeId: string;
  employees: HrmEmployee[];
  attendance: HrmAttendanceRecord[];
  workspace: HrmWorkspaceState;
  offlineQueue: OfflineMutation[];
  isOnline: boolean;
  isSyncing: boolean;
}
