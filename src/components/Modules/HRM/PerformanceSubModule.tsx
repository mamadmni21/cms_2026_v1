import { useState } from 'react';
import { Award, Plus, Star } from 'lucide-react';
import { getHrmPermissions } from '../../../modules/hrm/domain/rbac';
import { HrmRole, OkrRecord } from '../../../modules/hrm/domain/types';
import { HrmEmployee } from '../../../types/wms';

interface PerformanceSubModuleProps {
  role: HrmRole;
  employees: HrmEmployee[];
  okrs: OkrRecord[];
  onSaveOkr: (okr: OkrRecord) => void;
}

export function PerformanceSubModule({
  role,
  employees,
  okrs,
  onSaveOkr,
}: PerformanceSubModuleProps) {
  const perms = getHrmPermissions(role);
  const [employeeId, setEmployeeId] = useState(employees[0]?.id ?? '');
  const [objective, setObjective] = useState('');
  const [keyResult, setKeyResult] = useState('');
  const [feedback360, setFeedback360] = useState('');

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    const emp = employees.find((x) => x.id === employeeId) ?? employees[0];
    if (!emp || !objective.trim() || !keyResult.trim()) return;
    onSaveOkr({
      id: `OKR-${Date.now().toString(36).toUpperCase()}`,
      employeeId: emp.id,
      employeeName: emp.fullName,
      department: emp.department,
      quarter: 'Q1 2027',
      objective: objective.trim(),
      keyResult: keyResult.trim(),
      progressPct: 10,
      rating: 4.0,
      feedback360: feedback360.trim() || 'Target baru ditetapkan.',
      updatedAt: new Date().toISOString(),
    });
    setObjective('');
    setKeyResult('');
    setFeedback360('');
  };

  return (
    <div className="space-y-4">
      {perms.canManagePerformance && (
        <form
          onSubmit={handleAdd}
          className="bg-white border border-stone-200/90 rounded-2xl p-4 shadow-xs grid grid-cols-1 md:grid-cols-12 gap-2.5 items-end text-xs"
        >
          <label className="md:col-span-2 block space-y-1">
            <span className="font-medium text-stone-700">Karyawan</span>
            <select
              value={employeeId}
              onChange={(e) => setEmployeeId(e.target.value)}
              className="w-full h-9 px-2 border border-stone-200 rounded-lg bg-white"
            >
              {employees.map((e) => (
                <option key={e.id} value={e.id}>
                  {e.fullName}
                </option>
              ))}
            </select>
          </label>
          <label className="md:col-span-3 block space-y-1">
            <span className="font-medium text-stone-700">Objective</span>
            <input
              required
              value={objective}
              onChange={(e) => setObjective(e.target.value)}
              placeholder="Kurangi downtime mesin"
              className="w-full h-9 px-3 border border-stone-200 rounded-lg"
            />
          </label>
          <label className="md:col-span-3 block space-y-1">
            <span className="font-medium text-stone-700">Key Result</span>
            <input
              required
              value={keyResult}
              onChange={(e) => setKeyResult(e.target.value)}
              placeholder="MTBF naik 20%"
              className="w-full h-9 px-3 border border-stone-200 rounded-lg"
            />
          </label>
          <label className="md:col-span-3 block space-y-1">
            <span className="font-medium text-stone-700">360° Feedback</span>
            <input
              value={feedback360}
              onChange={(e) => setFeedback360(e.target.value)}
              placeholder="Catatan awal review"
              className="w-full h-9 px-3 border border-stone-200 rounded-lg"
            />
          </label>
          <button
            type="submit"
            className="md:col-span-1 h-9 px-3 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white font-semibold inline-flex items-center justify-center gap-1 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            OKR
          </button>
        </form>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
        {okrs.map((okr) => (
          <article
            key={okr.id}
            className="bg-white border border-stone-200/90 rounded-2xl p-4 shadow-xs space-y-3 flex flex-col justify-between"
          >
            <div className="space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-mono px-2 py-0.5 rounded bg-indigo-50 text-indigo-700 border border-indigo-200">
                  {okr.quarter}
                </span>
                <span className="inline-flex items-center gap-1 text-xs font-mono font-semibold text-amber-600">
                  <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-500" />
                  {okr.rating.toFixed(1)}
                </span>
              </div>
              <p className="text-xs font-semibold text-stone-900 inline-flex items-center gap-1.5">
                <Award className="w-3.5 h-3.5 text-indigo-600 shrink-0" />
                {okr.employeeName}
              </p>
              <p className="text-xs font-semibold text-stone-800">{okr.objective}</p>
              <p className="text-[11px] text-stone-600">{okr.keyResult}</p>
            </div>

            <div className="space-y-2 pt-2 border-t border-stone-100">
              <div className="flex items-center justify-between text-[11px] font-mono">
                <span className="text-stone-500">Progres KPI</span>
                <strong className="text-stone-900">{okr.progressPct}%</strong>
              </div>
              <input
                type="range"
                min={0}
                max={100}
                value={okr.progressPct}
                onChange={(e) =>
                  onSaveOkr({
                    ...okr,
                    progressPct: Number(e.target.value),
                    updatedAt: new Date().toISOString(),
                  })
                }
                aria-label={`Progres OKR ${okr.employeeName}`}
                className="w-full accent-indigo-600 cursor-pointer"
              />
              <p className="text-[11px] text-stone-500 italic">“{okr.feedback360}”</p>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}
