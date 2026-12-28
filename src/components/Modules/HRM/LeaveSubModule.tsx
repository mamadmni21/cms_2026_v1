import { useState } from 'react';
import { AlertTriangle, Calendar, Check, Plus, X } from 'lucide-react';
import {
  countInclusiveDays,
  detectScheduleConflict,
  transitionLeaveApproval,
} from '../../../modules/hrm/domain/approvalWorkflow';
import { canApproveLeaveAtStage } from '../../../modules/hrm/domain/rbac';
import {
  EmployeeContract,
  HrmRole,
  LeaveRequest,
  LeaveType,
} from '../../../modules/hrm/domain/types';
import { HrmEmployee } from '../../../types/wms';

interface LeaveSubModuleProps {
  role: HrmRole;
  employees: HrmEmployee[];
  contracts: EmployeeContract[];
  leaveRequests: LeaveRequest[];
  onSubmitLeave: (req: LeaveRequest) => void;
  onUpdateLeave: (req: LeaveRequest) => void;
  onNotify: (type: 'success' | 'warning' | 'error', title: string, desc?: string) => void;
}

export function LeaveSubModule({
  role,
  employees,
  contracts,
  leaveRequests,
  onSubmitLeave,
  onUpdateLeave,
  onNotify,
}: LeaveSubModuleProps) {
  const [employeeId, setEmployeeId] = useState(employees[0]?.id ?? '');
  const [leaveType, setLeaveType] = useState<LeaveType>('Cuti Tahunan');
  const [startDate, setStartDate] = useState('2027-01-05');
  const [endDate, setEndDate] = useState('2027-01-06');
  const [overtimeHours, setOvertimeHours] = useState(2);
  const [reason, setReason] = useState('');
  const [noteById, setNoteById] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);

  const selectedEmp = employees.find((e) => e.id === employeeId) ?? employees[0];
  const balance =
    contracts.find((c) => c.employeeId === selectedEmp?.id)?.annualLeaveBalance ?? 12;
  const computedDays = countInclusiveDays(startDate, endDate);
  const hasConflict =
    selectedEmp && leaveType !== 'Lembur'
      ? detectScheduleConflict(leaveRequests, selectedEmp.id, startDate, endDate)
      : false;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedEmp || submitting || !reason.trim()) return;
    if (computedDays <= 0) {
      onNotify('warning', 'Tanggal tidak valid', 'Tanggal selesai harus >= tanggal mulai.');
      return;
    }

    setSubmitting(true);
    try {
      const id = `LV-${Date.now().toString(36).toUpperCase()}`;
      const nowIso = new Date().toISOString();
      onSubmitLeave({
        id,
        idempotencyKey: `leave-${selectedEmp.id}-${leaveType}-${startDate}-${endDate}`,
        employeeId: selectedEmp.id,
        employeeName: selectedEmp.fullName,
        hrmid: selectedEmp.hrmid,
        department: selectedEmp.department,
        type: leaveType,
        startDate,
        endDate,
        days: leaveType === 'Lembur' ? 1 : computedDays,
        overtimeHours: leaveType === 'Lembur' ? Math.max(1, overtimeHours) : 0,
        reason: reason.trim(),
        stage: 'Pending Manager',
        hasConflict,
        managerNote: '',
        hrNote: '',
        createdAt: nowIso,
        updatedAt: nowIso,
      });
      setReason('');
      onNotify(
        'success',
        'Pengajuan terkirim',
        hasConflict
          ? 'Terkirim dengan tanda bentrok jadwal untuk tinjauan Manager.'
          : 'Menunggu approval berjenjang Manager → HR.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleDecision = (req: LeaveRequest, decision: 'approve' | 'reject') => {
    const result = transitionLeaveApproval(req, role, decision, noteById[req.id] ?? '');
    if (!result.ok || !result.next) {
      onNotify('error', 'Aksi ditolak RBAC', result.error);
      return;
    }
    onUpdateLeave(result.next);
    onNotify('success', 'Status diperbarui', `${req.id} → ${result.next.stage}`);
  };

  const stageClass = (stage: LeaveRequest['stage']) => {
    if (stage === 'Approved') return 'bg-emerald-50 text-emerald-700 border-emerald-200';
    if (stage === 'Rejected') return 'bg-red-50 text-red-700 border-red-200';
    if (stage === 'Pending HR') return 'bg-sky-50 text-sky-700 border-sky-200';
    return 'bg-amber-50 text-amber-800 border-amber-200';
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
      {/* Submission Form */}
      <form
        onSubmit={handleSubmit}
        className="lg:col-span-4 bg-white border border-stone-200/90 rounded-2xl p-4 sm:p-5 shadow-xs space-y-3 h-fit"
      >
        <div className="flex items-center gap-2 pb-2 border-b border-stone-100">
          <Calendar className="w-4 h-4 text-indigo-600" />
          <h3 className="text-sm font-semibold text-stone-900">Ajukan Cuti / Lembur</h3>
        </div>

        <label className="block space-y-1 text-xs">
          <span className="font-medium text-stone-700">Karyawan</span>
          <select
            value={selectedEmp?.id ?? ''}
            onChange={(e) => setEmployeeId(e.target.value)}
            className="w-full h-9 px-2.5 border border-stone-200 rounded-lg bg-white"
          >
            {employees.map((e) => (
              <option key={e.id} value={e.id}>
                {e.fullName} ({e.hrmid})
              </option>
            ))}
          </select>
        </label>

        <div className="p-2.5 rounded-lg bg-indigo-50/70 border border-indigo-200/80 text-xs flex items-center justify-between">
          <span className="text-indigo-800">Saldo Cuti Tahunan</span>
          <strong className="font-mono text-indigo-900">{balance} hari</strong>
        </div>

        <label className="block space-y-1 text-xs">
          <span className="font-medium text-stone-700">Jenis Pengajuan</span>
          <select
            value={leaveType}
            onChange={(e) => setLeaveType(e.target.value as LeaveType)}
            className="w-full h-9 px-2.5 border border-stone-200 rounded-lg bg-white"
          >
            <option value="Cuti Tahunan">Cuti Tahunan</option>
            <option value="Cuti Sakit">Cuti Sakit</option>
            <option value="Izin Khusus">Izin Khusus</option>
            <option value="Lembur">Lembur</option>
          </select>
        </label>

        <div className="grid grid-cols-2 gap-2 text-xs">
          <label className="block space-y-1">
            <span className="font-medium text-stone-700">Mulai</span>
            <input
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="w-full h-9 px-2 border border-stone-200 rounded-lg font-mono"
            />
          </label>
          <label className="block space-y-1">
            <span className="font-medium text-stone-700">Selesai</span>
            <input
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              className="w-full h-9 px-2 border border-stone-200 rounded-lg font-mono"
            />
          </label>
        </div>

        {leaveType === 'Lembur' && (
          <label className="block space-y-1 text-xs">
            <span className="font-medium text-stone-700">Estimasi Jam Lembur</span>
            <input
              type="number"
              min={1}
              max={12}
              value={overtimeHours}
              onChange={(e) => setOvertimeHours(Number(e.target.value))}
              className="w-full h-9 px-3 border border-stone-200 rounded-lg font-mono"
            />
          </label>
        )}

        {hasConflict && (
          <div className="p-2.5 rounded-lg bg-amber-50 border border-amber-300 text-amber-800 text-[11px] flex items-start gap-2">
            <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>Terdeteksi bentrok jadwal dengan pengajuan cuti lain pada rentang tanggal ini.</span>
          </div>
        )}

        <label className="block space-y-1 text-xs">
          <span className="font-medium text-stone-700">Alasan</span>
          <textarea
            required
            rows={2}
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder="Jelaskan keperluan cuti / tugas lembur..."
            className="w-full p-2.5 border border-stone-200 rounded-lg"
          />
        </label>

        <button
          type="submit"
          disabled={submitting}
          className="w-full h-9 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
        >
          <Plus className="w-4 h-4" />
          Kirim Pengajuan ({leaveType === 'Lembur' ? `${overtimeHours} jam` : `${computedDays} hari`})
        </button>
      </form>

      {/* Multi-tier Approval Queue Cards */}
      <div className="lg:col-span-8 space-y-3">
        {leaveRequests.map((req) => {
          const canReview = canApproveLeaveAtStage(role, req.stage);
          return (
            <article
              key={req.id}
              className="bg-white border border-stone-200/90 rounded-2xl p-4 shadow-xs space-y-2.5"
            >
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-xs font-bold text-stone-900">{req.id}</span>
                    <span className="text-xs font-semibold text-stone-800">
                      {req.employeeName}
                    </span>
                    <span className="text-[11px] text-stone-500">{req.department}</span>
                  </div>
                  <p className="text-xs text-stone-600 mt-1">
                    <strong>{req.type}</strong> ·{' '}
                    <span className="font-mono">
                      {req.startDate} → {req.endDate}
                    </span>{' '}
                    ({req.type === 'Lembur' ? `${req.overtimeHours} jam` : `${req.days} hari`})
                  </p>
                </div>
                <div className="flex items-center gap-1.5">
                  {req.hasConflict && (
                    <span className="px-2 py-0.5 text-[10px] font-semibold rounded bg-red-50 text-red-700 border border-red-200">
                      Bentrok Jadwal
                    </span>
                  )}
                  <span
                    className={`px-2 py-0.5 text-[11px] font-semibold rounded border ${stageClass(
                      req.stage
                    )}`}
                  >
                    {req.stage}
                  </span>
                </div>
              </div>

              <p className="text-xs text-stone-700 bg-stone-50 p-2.5 rounded-lg border border-stone-100">
                {req.reason}
              </p>

              {(req.managerNote || req.hrNote) && (
                <div className="text-[11px] text-stone-500 space-y-0.5">
                  {req.managerNote && <p>Manager: {req.managerNote}</p>}
                  {req.hrNote && <p>HR: {req.hrNote}</p>}
                </div>
              )}

              {canReview && (
                <div className="pt-2 border-t border-stone-100 flex flex-wrap items-center gap-2">
                  <input
                    type="text"
                    value={noteById[req.id] ?? ''}
                    onChange={(e) =>
                      setNoteById((prev) => ({ ...prev, [req.id]: e.target.value }))
                    }
                    placeholder="Catatan reviewer (opsional)..."
                    className="flex-1 min-w-[160px] h-8 px-2.5 text-xs border border-stone-200 rounded-lg"
                  />
                  <button
                    type="button"
                    onClick={() => handleDecision(req, 'approve')}
                    className="h-8 px-3 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
                  >
                    <Check className="w-3.5 h-3.5" />
                    Approve
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDecision(req, 'reject')}
                    className="h-8 px-3 rounded-lg bg-red-50 hover:bg-red-100 text-red-700 border border-red-200 text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                    Reject
                  </button>
                </div>
              )}
            </article>
          );
        })}
      </div>
    </div>
  );
}
