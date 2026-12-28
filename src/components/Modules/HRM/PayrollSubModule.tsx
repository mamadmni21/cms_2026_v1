import { useMemo, useState } from 'react';
import { Download, FileText, Printer, Wallet, X } from 'lucide-react';
import {
  buildPayrollBankCsv,
  calculatePayrollLineItem,
  formatIdr,
} from '../../../modules/hrm/domain/payrollCalculator';
import { getHrmPermissions } from '../../../modules/hrm/domain/rbac';
import {
  EmployeeContract,
  ExtendedAttendanceMeta,
  HrmRole,
  LeaveRequest,
  PayrollLineItem,
  PayrollRunStatus,
  PayrollSettings,
} from '../../../modules/hrm/domain/types';
import { HrmEmployee } from '../../../types/wms';

interface PayrollSubModuleProps {
  role: HrmRole;
  activeEmployeeId: string;
  employees: HrmEmployee[];
  contracts: EmployeeContract[];
  attendanceMeta: Record<string, ExtendedAttendanceMeta>;
  leaveRequests: LeaveRequest[];
  settings: PayrollSettings;
  onUpdateSettings: (next: PayrollSettings) => void;
  onNotify: (type: 'success' | 'info' | 'warning', title: string, desc?: string) => void;
}

export function PayrollSubModule({
  role,
  activeEmployeeId,
  employees,
  contracts,
  attendanceMeta,
  leaveRequests,
  settings,
  onUpdateSettings,
  onNotify,
}: PayrollSubModuleProps) {
  const perms = getHrmPermissions(role);
  const [slipItem, setSlipItem] = useState<PayrollLineItem | null>(null);

  const visibleEmployees = useMemo(() => {
    if (perms.canViewPayrollAll) return employees;
    return employees.filter((e) => e.id === activeEmployeeId || e.id === employees[0]?.id);
  }, [perms.canViewPayrollAll, employees, activeEmployeeId]);

  const overtimeByEmp = useMemo(() => {
    const map = new Map<string, number>();
    // Sum overtime hours from approved leave/overtime requests + attendance logs
    leaveRequests
      .filter((l) => l.type === 'Lembur' && l.stage === 'Approved')
      .forEach((l) => map.set(l.employeeId, (map.get(l.employeeId) ?? 0) + l.overtimeHours));

    Object.entries(attendanceMeta).forEach(([attId, meta]) => {
      if (!meta.overtimeHours) return;
      const emp = employees.find((e) => attId.endsWith(e.hrmid));
      if (emp) map.set(emp.id, (map.get(emp.id) ?? 0) + meta.overtimeHours);
    });
    return map;
  }, [leaveRequests, attendanceMeta, employees]);

  const lines = useMemo(
    () =>
      visibleEmployees.map((emp) => {
        const contract = contracts.find((c) => c.employeeId === emp.id);
        return calculatePayrollLineItem(
          emp,
          contract,
          overtimeByEmp.get(emp.id) ?? 0,
          settings.includeThr
        );
      }),
    [visibleEmployees, contracts, overtimeByEmp, settings.includeThr]
  );

  const totals = useMemo(
    () =>
      lines.reduce(
        (acc, item) => ({
          gross: acc.gross + item.grossPay,
          bpjsEmp: acc.bpjsEmp + item.bpjsHealthEmployee + item.bpjsJhtEmployee + item.bpjsJpEmployee,
          bpjsComp:
            acc.bpjsComp +
            item.bpjsHealthCompany +
            item.bpjsJhtCompany +
            item.bpjsJpCompany +
            item.bpjsJkkCompany +
            item.bpjsJkmCompany,
          pph21: acc.pph21 + item.pph21Monthly,
          net: acc.net + item.netPay,
        }),
        { gross: 0, bpjsEmp: 0, bpjsComp: 0, pph21: 0, net: 0 }
      ),
    [lines]
  );

  const handleExportCsv = () => {
    const csv = buildPayrollBankCsv(settings.periodKey, lines);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `PT-STN-Payroll-Batch-${settings.periodKey}.csv`;
    link.click();
    URL.revokeObjectURL(url);
    onUpdateSettings({ ...settings, lastExportedAt: new Date().toISOString() });
    onNotify('success', 'CSV Batch Transfer diekspor', `Periode ${settings.periodKey} siap diunggah.`);
  };

  return (
    <div className="space-y-4">
      {/* Payroll Controls */}
      <div className="bg-white border border-stone-200/90 rounded-2xl p-4 shadow-xs flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
        <div className="flex items-center gap-3">
          <span className="w-10 h-10 rounded-xl bg-emerald-600 text-white flex items-center justify-center shrink-0">
            <Wallet className="w-5 h-5" />
          </span>
          <div>
            <h3 className="text-sm font-semibold text-stone-900">
              Payroll, Lembur, BPJS &amp; PPh 21 ({settings.periodKey})
            </h3>
            <p className="text-xs text-stone-500">
              {perms.canViewPayrollAll
                ? 'Kalkulasi otomatis Depnaker 1/173, BPJS Kesehatan/TK, dan estimasi PPh 21 progresif.'
                : 'Mode Karyawan: menampilkan slip gaji pribadi Anda.'}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {perms.canManagePayroll && (
            <>
              <input
                type="month"
                value={settings.periodKey}
                onChange={(e) => onUpdateSettings({ ...settings, periodKey: e.target.value })}
                className="h-8 px-2.5 text-xs font-mono border border-stone-200 rounded-lg bg-stone-50"
              />
              <label className="h-8 px-3 rounded-lg border border-stone-200 bg-stone-50 inline-flex items-center gap-1.5 text-xs font-medium text-stone-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={settings.includeThr}
                  onChange={(e) =>
                    onUpdateSettings({ ...settings, includeThr: e.target.checked })
                  }
                />
                Sertakan THR
              </label>
              <select
                value={settings.status}
                onChange={(e) =>
                  onUpdateSettings({
                    ...settings,
                    status: e.target.value as PayrollRunStatus,
                  })
                }
                className="h-8 px-2.5 text-xs font-semibold border border-emerald-200 bg-emerald-50 text-emerald-800 rounded-lg"
                aria-label="Status payroll"
              >
                <option value="Draft">Draft</option>
                <option value="Reviewed">Reviewed</option>
                <option value="Disbursed">Disbursed</option>
              </select>
              <button
                type="button"
                onClick={handleExportCsv}
                className="h-8 px-3 rounded-lg bg-stone-900 hover:bg-stone-800 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                Ekspor CSV Bank
              </button>
            </>
          )}
        </div>
      </div>

      {/* KPI Totals */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="bg-white border border-stone-200/90 rounded-2xl p-4 shadow-xs">
          <p className="text-xs text-stone-500">Total Gaji Bruto</p>
          <p className="text-lg font-semibold font-mono tabular-nums text-stone-900 mt-1">
            {formatIdr(totals.gross)}
          </p>
        </div>
        <div className="bg-white border border-stone-200/90 rounded-2xl p-4 shadow-xs">
          <p className="text-xs text-stone-500">BPJS Karyawan / Perusahaan</p>
          <p className="text-sm font-semibold font-mono tabular-nums text-stone-900 mt-1">
            {formatIdr(totals.bpjsEmp)}
          </p>
          <p className="text-[11px] font-mono text-stone-500">
            PT: {formatIdr(totals.bpjsComp)}
          </p>
        </div>
        <div className="bg-white border border-stone-200/90 rounded-2xl p-4 shadow-xs">
          <p className="text-xs text-stone-500">Estimasi PPh 21</p>
          <p className="text-lg font-semibold font-mono tabular-nums text-amber-700 mt-1">
            {formatIdr(totals.pph21)}
          </p>
        </div>
        <div className="bg-white border border-stone-200/90 rounded-2xl p-4 shadow-xs">
          <p className="text-xs text-stone-500">Total Take Home Pay</p>
          <p className="text-lg font-semibold font-mono tabular-nums text-emerald-700 mt-1">
            {formatIdr(totals.net)}
          </p>
        </div>
      </div>

      {/* Payroll Table */}
      <div className="bg-white border border-stone-200/90 rounded-2xl shadow-xs overflow-x-auto">
        <table className="w-full text-xs text-left">
          <thead className="bg-stone-50 text-stone-600 border-b border-stone-200/80">
            <tr>
              <th className="py-2.5 px-4 font-semibold">Karyawan</th>
              <th className="py-2.5 px-4 font-semibold text-right">Pokok + Tunj.</th>
              <th className="py-2.5 px-4 font-semibold text-right">Lembur</th>
              {settings.includeThr && (
                <th className="py-2.5 px-4 font-semibold text-right">THR</th>
              )}
              <th className="py-2.5 px-4 font-semibold text-right">BPJS (Kar.)</th>
              <th className="py-2.5 px-4 font-semibold text-right">PPh 21</th>
              <th className="py-2.5 px-4 font-semibold text-right">Net Transfer</th>
              <th className="py-2.5 px-4 font-semibold text-right">Slip</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-stone-100">
            {lines.map((item) => (
              <tr key={item.employeeId} className="hover:bg-stone-50/70">
                <td className="py-2.5 px-4 whitespace-nowrap">
                  <p className="font-semibold text-stone-900">{item.employeeName}</p>
                  <p className="text-[10px] font-mono text-stone-500">
                    {item.hrmid} · {item.bankName} {item.bankAccount}
                  </p>
                </td>
                <td className="py-2.5 px-4 font-mono tabular-nums text-right whitespace-nowrap">
                  {formatIdr(item.baseSalary + item.allowances)}
                </td>
                <td className="py-2.5 px-4 font-mono tabular-nums text-right whitespace-nowrap">
                  {formatIdr(item.overtimePay)}
                  {item.overtimeHours > 0 && (
                    <span className="block text-[10px] text-stone-500">
                      {item.overtimeHours} jam
                    </span>
                  )}
                </td>
                {settings.includeThr && (
                  <td className="py-2.5 px-4 font-mono tabular-nums text-right whitespace-nowrap">
                    {formatIdr(item.thrAmount)}
                  </td>
                )}
                <td className="py-2.5 px-4 font-mono tabular-nums text-right whitespace-nowrap text-stone-600">
                  {formatIdr(item.bpjsHealthEmployee + item.bpjsJhtEmployee + item.bpjsJpEmployee)}
                </td>
                <td className="py-2.5 px-4 font-mono tabular-nums text-right whitespace-nowrap text-amber-700">
                  {formatIdr(item.pph21Monthly)}
                </td>
                <td className="py-2.5 px-4 font-mono tabular-nums font-semibold text-right whitespace-nowrap text-emerald-700">
                  {formatIdr(item.netPay)}
                </td>
                <td className="py-2.5 px-4 text-right whitespace-nowrap">
                  <button
                    type="button"
                    onClick={() => setSlipItem(item)}
                    className="px-2.5 py-1 text-[11px] font-semibold rounded bg-indigo-50 text-indigo-700 border border-indigo-200 hover:bg-indigo-100 inline-flex items-center gap-1 cursor-pointer"
                  >
                    <FileText className="w-3 h-3" />
                    Slip
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Digital Printable Payslip Viewer */}
      {slipItem && (
        <div
          className="fixed inset-0 z-50 bg-stone-900/45 flex items-center justify-center p-4"
          onClick={() => setSlipItem(null)}
        >
          <div
            className="bg-white border border-stone-200 rounded-2xl shadow-xl w-full max-w-lg overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-4 border-b border-stone-200 flex items-center justify-between bg-stone-50">
              <div>
                <p className="text-[11px] font-mono text-stone-500">
                  PT SEPUH TRISMATEK NUSA · SLIP GAJI
                </p>
                <h3 className="text-sm font-semibold text-stone-900">
                  Periode {settings.periodKey} · {slipItem.employeeName}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setSlipItem(null)}
                className="p-1 text-stone-400 hover:text-stone-700 cursor-pointer"
                aria-label="Tutup slip gaji"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-5 space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-2 text-[11px] pb-3 border-b border-stone-100">
                <div>
                  <span className="text-stone-500">HRMID:</span>{' '}
                  <strong className="font-mono">{slipItem.hrmid}</strong>
                </div>
                <div>
                  <span className="text-stone-500">Departemen:</span>{' '}
                  <strong>{slipItem.department}</strong>
                </div>
                <div>
                  <span className="text-stone-500">Bank:</span>{' '}
                  <strong>
                    {slipItem.bankName} ({slipItem.bankAccount})
                  </strong>
                </div>
                <div>
                  <span className="text-stone-500">Status:</span> <strong>{settings.status}</strong>
                </div>
              </div>

              <div className="space-y-1.5">
                <p className="font-semibold text-stone-800">Pendapatan</p>
                <div className="flex justify-between">
                  <span className="text-stone-600">Gaji Pokok</span>
                  <span className="font-mono">{formatIdr(slipItem.baseSalary)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-stone-600">Tunjangan Tetap</span>
                  <span className="font-mono">{formatIdr(slipItem.allowances)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-stone-600">
                    Lembur ({slipItem.overtimeHours} jam)
                  </span>
                  <span className="font-mono">{formatIdr(slipItem.overtimePay)}</span>
                </div>
                {slipItem.thrAmount > 0 && (
                  <div className="flex justify-between">
                    <span className="text-stone-600">THR</span>
                    <span className="font-mono">{formatIdr(slipItem.thrAmount)}</span>
                  </div>
                )}
                <div className="flex justify-between pt-1 border-t border-stone-100 font-semibold">
                  <span>Total Bruto</span>
                  <span className="font-mono">{formatIdr(slipItem.grossPay)}</span>
                </div>
              </div>

              <div className="space-y-1.5 pt-2">
                <p className="font-semibold text-stone-800">Potongan Karyawan</p>
                <div className="flex justify-between">
                  <span className="text-stone-600">BPJS Kesehatan (1%)</span>
                  <span className="font-mono">{formatIdr(slipItem.bpjsHealthEmployee)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-stone-600">BPJS TK — JHT (2%)</span>
                  <span className="font-mono">{formatIdr(slipItem.bpjsJhtEmployee)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-stone-600">BPJS TK — JP (1%)</span>
                  <span className="font-mono">{formatIdr(slipItem.bpjsJpEmployee)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-stone-600">PPh 21 (Estimasi Bulanan)</span>
                  <span className="font-mono">{formatIdr(slipItem.pph21Monthly)}</span>
                </div>
              </div>

              <div className="mt-3 p-3 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center justify-between">
                <span className="font-semibold text-emerald-900">Gaji Bersih (Take Home Pay)</span>
                <span className="text-base font-bold font-mono text-emerald-800">
                  {formatIdr(slipItem.netPay)}
                </span>
              </div>

              <div className="pt-2 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="h-9 px-4 rounded-lg bg-stone-900 hover:bg-stone-800 text-white font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Printer className="w-3.5 h-3.5" />
                  Cetak / Simpan PDF
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
