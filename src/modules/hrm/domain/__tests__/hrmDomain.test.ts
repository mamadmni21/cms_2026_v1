import assert from 'node:assert/strict';
import test from 'node:test';
import { HrmEmployee } from '../../../../types/wms';
import {
  detectScheduleConflict,
  transitionLeaveApproval,
  transitionReimbursementStatus,
} from '../approvalWorkflow';
import {
  buildPayrollBankCsv,
  calculateMonthlyPph21,
  calculateOvertimePay,
  calculatePayrollLineItem,
} from '../payrollCalculator';
import { EmployeeContract, LeaveRequest, ReimbursementClaim } from '../types';

const sampleEmp: HrmEmployee = {
  id: 'EMP-1001',
  orgId: 'pt-stn',
  hrmid: '10001001',
  fullName: 'ANDI PRATAMA',
  department: 'PRODUCTION',
  position: 'Engineer',
  shift: 'Office',
  status: 'Active',
  updatedAt: '2026-12-01T00:00:00.000Z',
  updatedBy: 'test',
};

const sampleContract: EmployeeContract = {
  employeeId: 'EMP-1001',
  contractType: 'PKWTT',
  startDate: '2024-01-10',
  endDate: '',
  baseSalaryIdr: 8_650_000, // hourly rate = 50,000 IDR
  allowanceIdr: 1_350_000,
  bankName: 'BCA',
  bankAccount: '1234567890',
  npwp: '01.234.567.8-901.000',
  bpjsHealthNo: '00011223344',
  bpjsTkNo: '9988776655',
  phone: '081200000001',
  emergencyContact: '081200000002',
  managerId: 'EMP-1008',
  annualLeaveBalance: 12,
};

test('calculateOvertimePay applies Depnaker 1.5x first hour and 2x after', () => {
  // Base 8,650,000 / 173 = 50,000 per hour
  assert.equal(calculateOvertimePay(8_650_000, 0), 0);
  assert.equal(calculateOvertimePay(8_650_000, 1), 75_000);
  assert.equal(calculateOvertimePay(8_650_000, 3), 275_000); // 75k + 2*100k
});

test('calculatePayrollLineItem computes BPJS, PPh 21, THR, and net pay', () => {
  const item = calculatePayrollLineItem(sampleEmp, sampleContract, 3, true);
  assert.equal(item.overtimePay, 275_000);
  assert.equal(item.thrAmount, 10_000_000);
  assert.equal(item.grossPay, 20_275_000);
  assert.equal(item.bpjsHealthEmployee, 100_000); // 1% of 10jt
  assert.equal(item.bpjsJhtEmployee, 200_000); // 2% of 10jt
  assert.equal(item.bpjsJpEmployee, 100_000); // 1% of 10jt (under cap)
  assert.ok(item.pph21Monthly > 0);
  assert.equal(item.netPay, item.grossPay - item.totalDeductions);
});

test('calculateMonthlyPph21 returns 0 below PTKP threshold', () => {
  assert.equal(calculateMonthlyPph21(4_000_000, 0), 0);
});

test('buildPayrollBankCsv escapes formula injection safely', () => {
  const item = calculatePayrollLineItem(
    { ...sampleEmp, fullName: '=SUM(A1:A2)' },
    sampleContract,
    0,
    false
  );
  const csv = buildPayrollBankCsv('2026-12', [item]);
  assert.ok(csv.includes("'=SUM(A1:A2)"));
  assert.ok(csv.startsWith('Period,HRMID,Employee Name'));
});

test('detectScheduleConflict flags overlapping non-rejected leaves', () => {
  const existing: LeaveRequest[] = [
    {
      id: 'LV-1',
      idempotencyKey: 'k1',
      employeeId: 'EMP-1001',
      employeeName: 'ANDI PRATAMA',
      hrmid: '10001001',
      department: 'PRODUCTION',
      type: 'Cuti Tahunan',
      startDate: '2026-12-20',
      endDate: '2026-12-22',
      days: 3,
      overtimeHours: 0,
      reason: 'Family',
      stage: 'Pending Manager',
      hasConflict: false,
      managerNote: '',
      hrNote: '',
      createdAt: '',
      updatedAt: '',
    },
  ];
  assert.equal(detectScheduleConflict(existing, 'EMP-1001', '2026-12-21', '2026-12-23'), true);
  assert.equal(detectScheduleConflict(existing, 'EMP-1001', '2026-12-23', '2026-12-25'), false);
  assert.equal(detectScheduleConflict(existing, 'EMP-1002', '2026-12-20', '2026-12-22'), false);
});

test('transitionLeaveApproval enforces multi-tier RBAC workflow', () => {
  const pending: LeaveRequest = {
    id: 'LV-2',
    idempotencyKey: 'k2',
    employeeId: 'EMP-1001',
    employeeName: 'ANDI PRATAMA',
    hrmid: '10001001',
    department: 'PRODUCTION',
    type: 'Cuti Tahunan',
    startDate: '2026-12-29',
    endDate: '2026-12-30',
    days: 2,
    overtimeHours: 0,
    reason: 'Annual leave',
    stage: 'Pending Manager',
    hasConflict: false,
    managerNote: '',
    hrNote: '',
    createdAt: '',
    updatedAt: '',
  };

  // Employee cannot approve
  assert.equal(transitionLeaveApproval(pending, 'Employee', 'approve', 'ok').ok, false);

  // Manager advances to Pending HR
  const step1 = transitionLeaveApproval(pending, 'Manager', 'approve', 'Line covered');
  assert.equal(step1.ok, true);
  assert.equal(step1.next?.stage, 'Pending HR');

  // Manager cannot do HR approval
  assert.equal(transitionLeaveApproval(step1.next!, 'Manager', 'approve', 'ok').ok, false);

  // HR approves to final Approved
  const step2 = transitionLeaveApproval(step1.next!, 'HR', 'approve', 'Balance verified');
  assert.equal(step2.ok, true);
  assert.equal(step2.next?.stage, 'Approved');

  // Cannot mutate finalized request
  assert.equal(transitionLeaveApproval(step2.next!, 'Admin', 'reject', 'Late').ok, false);
});

test('transitionReimbursementStatus guards valid transitions & roles', () => {
  const claim: ReimbursementClaim = {
    id: 'RMB-1',
    idempotencyKey: 'rk1',
    employeeId: 'EMP-1001',
    employeeName: 'ANDI PRATAMA',
    department: 'PRODUCTION',
    category: 'Transportasi',
    amountIdr: 250_000,
    claimDate: '2026-12-26',
    description: 'Site visit fuel',
    receiptDataUrl: '',
    status: 'Pending',
    reviewerNote: '',
    createdAt: '',
    updatedAt: '',
  };

  assert.equal(transitionReimbursementStatus(claim, 'Employee', 'Approved', '').ok, false);
  const approved = transitionReimbursementStatus(claim, 'Manager', 'Approved', 'Valid receipt');
  assert.equal(approved.ok, true);
  assert.equal(approved.next?.status, 'Approved');

  // Manager cannot disburse Paid; HR can
  assert.equal(transitionReimbursementStatus(approved.next!, 'Manager', 'Paid', '').ok, false);
  const paid = transitionReimbursementStatus(approved.next!, 'HR', 'Paid', 'Transferred');
  assert.equal(paid.ok, true);
  assert.equal(paid.next?.status, 'Paid');
});
