import { useMemo } from 'react';
import { BarChart3, ShieldAlert } from 'lucide-react';
import { formatIdr } from '../../../modules/hrm/domain/payrollCalculator';
import { EmployeeContract } from '../../../modules/hrm/domain/types';
import { HrmAttendanceRecord, HrmEmployee } from '../../../types/wms';

interface AnalyticsSubModuleProps {
  employees: HrmEmployee[];
  attendance: HrmAttendanceRecord[];
  contracts: EmployeeContract[];
}

export function AnalyticsSubModule({
  employees,
  attendance,
  contracts,
}: AnalyticsSubModuleProps) {
  const deptBreakdown = useMemo(() => {
    const map = new Map<string, { headcount: number; cost: number }>();
    employees.forEach((emp) => {
      const c = contracts.find((x) => x.employeeId === emp.id);
      const monthly = (c?.baseSalaryIdr ?? 5_500_000) + (c?.allowanceIdr ?? 750_000);
      const prev = map.get(emp.department) ?? { headcount: 0, cost: 0 };
      map.set(emp.department, { headcount: prev.headcount + 1, cost: prev.cost + monthly });
    });
    return Array.from(map.entries()).sort((a, b) => b[1].cost - a[1].cost);
  }, [employees, contracts]);

  const maxCost = Math.max(1, ...deptBreakdown.map(([, d]) => d.cost));
  const totalMonthlyCost = deptBreakdown.reduce((s, [, d]) => s + d.cost, 0);

  const presentCount = attendance.filter((a) => a.status === 'Present').length;
  const lateCount = attendance.filter((a) => a.status === 'Late').length;
  const leaveCount = attendance.filter((a) => a.status === 'Leave').length;
  const attendancePct =
    attendance.length > 0 ? Math.round(((presentCount + lateCount) / attendance.length) * 100) : 0;

  const pkwtEndingSoon = contracts.filter(
    (c) => c.contractType === 'PKWT' && c.endDate && c.endDate <= '2027-06-30'
  ).length;

  const trendBars = [92, 95, 89, 96, 93, 94, Math.max(60, attendancePct)];

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        <div className="bg-white border border-stone-200/90 rounded-2xl p-4 shadow-xs">
          <p className="text-xs text-stone-500">Total Beban Gaji / Bulan</p>
          <p className="text-xl font-bold font-mono text-stone-900 mt-1">
            {formatIdr(totalMonthlyCost)}
          </p>
          <p className="text-[11px] text-stone-500 mt-0.5">
            {employees.length} karyawan aktif &amp; kontrak
          </p>
        </div>
        <div className="bg-white border border-stone-200/90 rounded-2xl p-4 shadow-xs">
          <p className="text-xs text-stone-500">Rasio Kehadiran Tercatat</p>
          <p className="text-xl font-bold font-mono text-emerald-700 mt-1">{attendancePct}%</p>
          <p className="text-[11px] text-stone-500 mt-0.5">
            Hadir: {presentCount} · Telat: {lateCount} · Cuti: {leaveCount}
          </p>
        </div>
        <div className="bg-white border border-stone-200/90 rounded-2xl p-4 shadow-xs">
          <p className="text-xs text-stone-500 inline-flex items-center gap-1">
            <ShieldAlert className="w-3.5 h-3.5 text-amber-600" />
            Risiko Turnover (PKWT)
          </p>
          <p className="text-xl font-bold font-mono text-amber-700 mt-1">
            {pkwtEndingSoon} kontrak
          </p>
          <p className="text-[11px] text-stone-500 mt-0.5">Berakhir sebelum 30 Jun 2027</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Attendance Trend Bars */}
        <section className="lg:col-span-5 bg-white border border-stone-200/90 rounded-2xl p-5 shadow-xs space-y-4">
          <div className="flex items-center gap-2">
            <BarChart3 className="w-4 h-4 text-indigo-600" />
            <h3 className="text-sm font-semibold text-stone-900">Tren Kehadiran 7 Hari (%)</h3>
          </div>
          <div className="h-40 flex items-end justify-between gap-2 pt-4">
            {trendBars.map((val, idx) => (
              <div key={idx} className="flex-1 flex flex-col items-center gap-1.5">
                <span className="text-[10px] font-mono text-stone-500">{val}%</span>
                <div className="w-full bg-stone-100 rounded-t-lg overflow-hidden h-28 flex items-end">
                  <div
                    className={`w-full rounded-t-lg transition-all ${
                      idx === trendBars.length - 1 ? 'bg-indigo-600' : 'bg-indigo-300'
                    }`}
                    style={{ height: `${val}%` }}
                  />
                </div>
                <span className="text-[10px] text-stone-400">H-{6 - idx}</span>
              </div>
            ))}
          </div>
        </section>

        {/* Department Payroll Cost Distribution */}
        <section className="lg:col-span-7 bg-white border border-stone-200/90 rounded-2xl p-5 shadow-xs space-y-3">
          <h3 className="text-sm font-semibold text-stone-900">
            Ringkasan Biaya SDM per Departemen
          </h3>
          <div className="space-y-2.5">
            {deptBreakdown.map(([dept, stats]) => (
              <div key={dept} className="space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium text-stone-800">
                    {dept}{' '}
                    <span className="text-stone-400 font-mono text-[11px]">
                      ({stats.headcount} org)
                    </span>
                  </span>
                  <span className="font-mono font-semibold text-stone-900">
                    {formatIdr(stats.cost)}
                  </span>
                </div>
                <div className="h-2 bg-stone-100 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-emerald-500 rounded-full"
                    style={{ width: `${Math.round((stats.cost / maxCost) * 100)}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
