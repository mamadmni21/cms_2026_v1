import { HrmEmployee } from '../../../types/wms';
import { EmployeeContract, PayrollLineItem } from './types';

// Indonesian statutory caps & rates (2025/2026 standard reference)
export const BPJS_HEALTH_SALARY_CAP = 12_000_000;
export const BPJS_JP_SALARY_CAP = 10_042_300;
export const OVERTIME_HOURLY_DIVISOR = 173; // Depnaker Kepmenaker 102/2004

export function formatIdr(amount: number): string {
  return `Rp ${Math.round(amount).toLocaleString('id-ID')}`;
}

/**
 * Calculates Indonesian statutory overtime pay:
 * First hour = 1.5x hourly wage, subsequent hours = 2x hourly wage.
 * Hourly wage = baseSalary / 173.
 */
export function calculateOvertimePay(baseSalary: number, overtimeHours: number): number {
  const safeBase = Math.max(0, baseSalary);
  const safeHours = Math.max(0, overtimeHours);
  if (safeHours === 0 || safeBase === 0) return 0;
  const hourlyRate = safeBase / OVERTIME_HOURLY_DIVISOR;
  const firstHour = Math.min(1, safeHours) * 1.5 * hourlyRate;
  const remainingHours = Math.max(0, safeHours - 1) * 2.0 * hourlyRate;
  return Math.round(firstHour + remainingHours);
}

/**
 * Estimates monthly PPh 21 withholding using PTKP TK/0 (Rp 54,000,000/year)
 * and standard progressive Indonesian income tax brackets (UU HPP).
 */
export function calculateMonthlyPph21(monthlyTaxableBase: number, annualEmployeeBpjs: number): number {
  const annualGross = Math.max(0, monthlyTaxableBase) * 12;
  const biayaJabatan = Math.min(6_000_000, annualGross * 0.05);
  const netAnnual = Math.max(0, annualGross - biayaJabatan - Math.max(0, annualEmployeeBpjs));
  const ptkpTk0 = 54_000_000;
  const pkp = Math.max(0, Math.floor((netAnnual - ptkpTk0) / 1000) * 1000);
  if (pkp <= 0) return 0;

  let remaining = pkp;
  let annualTax = 0;

  const brackets: Array<{ limit: number; rate: number }> = [
    { limit: 60_000_000, rate: 0.05 },
    { limit: 190_000_000, rate: 0.15 }, // 60jt -> 250jt
    { limit: 250_000_000, rate: 0.25 }, // 250jt -> 500jt
    { limit: 4_500_000_000, rate: 0.30 }, // 500jt -> 5M
    { limit: Number.POSITIVE_INFINITY, rate: 0.35 },
  ];

  for (const bracket of brackets) {
    if (remaining <= 0) break;
    const chunk = Math.min(remaining, bracket.limit);
    annualTax += chunk * bracket.rate;
    remaining -= chunk;
  }

  return Math.round(annualTax / 12);
}

export function calculatePayrollLineItem(
  employee: HrmEmployee,
  contract: EmployeeContract | undefined,
  overtimeHours: number,
  includeThr: boolean
): PayrollLineItem {
  const baseSalary = Math.max(0, contract?.baseSalaryIdr ?? 5_500_000);
  const allowances = Math.max(0, contract?.allowanceIdr ?? 750_000);
  const overtimePay = calculateOvertimePay(baseSalary, overtimeHours);
  const thrAmount = includeThr ? baseSalary + allowances : 0;

  const grossPay = baseSalary + allowances + overtimePay + thrAmount;

  const bpjsHealthBase = Math.min(baseSalary + allowances, BPJS_HEALTH_SALARY_CAP);
  const bpjsHealthEmployee = Math.round(bpjsHealthBase * 0.01);
  const bpjsHealthCompany = Math.round(bpjsHealthBase * 0.04);

  const bpjsTkBase = baseSalary + allowances;
  const bpjsJhtEmployee = Math.round(bpjsTkBase * 0.02);
  const bpjsJhtCompany = Math.round(bpjsTkBase * 0.037);

  const bpjsJpBase = Math.min(bpjsTkBase, BPJS_JP_SALARY_CAP);
  const bpjsJpEmployee = Math.round(bpjsJpBase * 0.01);
  const bpjsJpCompany = Math.round(bpjsJpBase * 0.02);

  const bpjsJkkCompany = Math.round(bpjsTkBase * 0.0024);
  const bpjsJkmCompany = Math.round(bpjsTkBase * 0.003);

  const annualEmployeePension = (bpjsJhtEmployee + bpjsJpEmployee) * 12;
  const pph21Monthly = calculateMonthlyPph21(
    baseSalary + allowances + overtimePay + bpjsJkkCompany + bpjsJkmCompany,
    annualEmployeePension
  );

  const totalDeductions =
    bpjsHealthEmployee + bpjsJhtEmployee + bpjsJpEmployee + pph21Monthly;
  const netPay = Math.max(0, grossPay - totalDeductions);

  return {
    employeeId: employee.id,
    hrmid: employee.hrmid,
    employeeName: employee.fullName,
    department: employee.department,
    bankName: contract?.bankName || 'BCA',
    bankAccount: contract?.bankAccount || '0000000000',
    baseSalary,
    allowances,
    overtimeHours,
    overtimePay,
    thrAmount,
    grossPay,
    bpjsHealthEmployee,
    bpjsHealthCompany,
    bpjsJhtEmployee,
    bpjsJhtCompany,
    bpjsJpEmployee,
    bpjsJpCompany,
    bpjsJkkCompany,
    bpjsJkmCompany,
    pph21Monthly,
    totalDeductions,
    netPay,
  };
}

function csvCell(value: string | number): string {
  const str = String(value);
  // Mitigate CSV formula injection in Excel/Sheets
  const safe = /^[=+\-@\t\r]/.test(str) ? `'${str}` : str;
  if (/[",\n\r]/.test(safe)) {
    return `"${safe.replace(/"/g, '""')}"`;
  }
  return safe;
}

export function buildPayrollBankCsv(periodKey: string, items: PayrollLineItem[]): string {
  const headers = [
    'Period',
    'HRMID',
    'Employee Name',
    'Department',
    'Bank',
    'Account Number',
    'Gross Pay (IDR)',
    'BPJS Employee (IDR)',
    'PPh 21 (IDR)',
    'Net Transfer (IDR)',
  ];

  const rows = items.map((item) => [
    csvCell(periodKey),
    csvCell(item.hrmid),
    csvCell(item.employeeName),
    csvCell(item.department),
    csvCell(item.bankName),
    csvCell(item.bankAccount),
    csvCell(item.grossPay),
    csvCell(item.bpjsHealthEmployee + item.bpjsJhtEmployee + item.bpjsJpEmployee),
    csvCell(item.pph21Monthly),
    csvCell(item.netPay),
  ]);

  return [headers.map(csvCell).join(','), ...rows.map((r) => r.join(','))].join('\n');
}
