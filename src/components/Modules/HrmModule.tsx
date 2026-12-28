import { useMemo, useState } from 'react';
import {
  Clock,
  LogIn,
  LogOut,
  Plus,
  Search,
  Trash2,
  UserCheck,
  Users,
  X,
} from 'lucide-react';
import {
  DEPARTMENTS,
  EmployeeStatus,
  HrmAttendanceRecord,
  HrmEmployee,
} from '../../types/wms';
import { ConfirmModal } from '../ConfirmModal';

interface HrmModuleProps {
  employees: HrmEmployee[];
  attendance: HrmAttendanceRecord[];
  isSignedIn: boolean;
  onSaveEmployee: (emp: HrmEmployee) => Promise<void>;
  onDeleteEmployee: (id: string) => Promise<void>;
  onSaveAttendance: (rec: HrmAttendanceRecord) => Promise<void>;
}

const getTodayKey = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(
    d.getDate()
  ).padStart(2, '0')}`;
};

const getNowTime = () => {
  const d = new Date();
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
};

export function HrmModule({
  employees,
  attendance,
  isSignedIn,
  onSaveEmployee,
  onDeleteEmployee,
  onSaveAttendance,
}: HrmModuleProps) {
  const [subTab, setSubTab] = useState<'employees' | 'attendance'>('employees');
  const [searchQuery, setSearchQuery] = useState('');
  const [deptFilter, setDeptFilter] = useState('ALL');
  const [showAddModal, setShowAddModal] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<HrmEmployee | null>(null);
  const [saving, setSaving] = useState(false);

  const [formHrmid, setFormHrmid] = useState('');
  const [formName, setFormName] = useState('');
  const [formDept, setFormDept] = useState<string>(DEPARTMENTS[0]);
  const [formPosition, setFormPosition] = useState('');
  const [formShift, setFormShift] = useState<HrmEmployee['shift']>('Office');
  const [formStatus, setFormStatus] = useState<EmployeeStatus>('Active');

  const todayKey = getTodayKey();

  const stats = useMemo(() => {
    const active = employees.filter((e) => e.status === 'Active').length;
    const onLeave = employees.filter((e) => e.status === 'On Leave').length;
    const presentToday = attendance.filter(
      (a) => a.dateKey === todayKey && (a.status === 'Present' || a.status === 'Late')
    ).length;
    return { total: employees.length, active, onLeave, presentToday };
  }, [employees, attendance, todayKey]);

  const filteredEmployees = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return employees.filter((emp) => {
      if (deptFilter !== 'ALL' && emp.department !== deptFilter) return false;
      if (!q) return true;
      return (
        emp.hrmid.toLowerCase().includes(q) ||
        emp.fullName.toLowerCase().includes(q) ||
        emp.position.toLowerCase().includes(q) ||
        emp.department.toLowerCase().includes(q)
      );
    });
  }, [employees, searchQuery, deptFilter]);

  const todayAttendanceMap = useMemo(() => {
    const map = new Map<string, HrmAttendanceRecord>();
    attendance
      .filter((a) => a.dateKey === todayKey)
      .forEach((rec) => map.set(rec.employeeId, rec));
    return map;
  }, [attendance, todayKey]);

  const filteredAttendance = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return attendance
      .filter((rec) => {
        if (deptFilter !== 'ALL' && rec.department !== deptFilter) return false;
        if (!q) return true;
        return (
          rec.hrmid.toLowerCase().includes(q) ||
          rec.employeeName.toLowerCase().includes(q) ||
          rec.department.toLowerCase().includes(q)
        );
      })
      .sort((a, b) => (a.dateKey < b.dateKey ? 1 : a.dateKey > b.dateKey ? -1 : 0));
  }, [attendance, searchQuery, deptFilter]);

  const handleCreateEmployee = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formHrmid.trim() || !formName.trim() || !formPosition.trim()) return;
    setSaving(true);
    try {
      const cleanId = `EMP-${Date.now().toString(36).toUpperCase()}`;
      await onSaveEmployee({
        id: cleanId,
        orgId: 'pt-stn',
        hrmid: formHrmid.trim(),
        fullName: formName.trim().toUpperCase(),
        department: formDept,
        position: formPosition.trim(),
        shift: formShift,
        status: formStatus,
        updatedAt: new Date().toISOString(),
        updatedBy: 'local',
      });
      setShowAddModal(false);
      setFormHrmid('');
      setFormName('');
      setFormPosition('');
      setFormShift('Office');
      setFormStatus('Active');
    } finally {
      setSaving(false);
    }
  };

  const handleQuickCheckIn = async (emp: HrmEmployee) => {
    const existing = todayAttendanceMap.get(emp.id);
    const nowTime = getNowTime();
    const rec: HrmAttendanceRecord = {
      id: existing?.id ?? `ATT-${todayKey}-${emp.hrmid}`,
      orgId: 'pt-stn',
      employeeId: emp.id,
      hrmid: emp.hrmid,
      employeeName: emp.fullName,
      department: emp.department,
      dateKey: todayKey,
      checkInTime: existing?.checkInTime || nowTime,
      checkOutTime: existing?.checkOutTime || '',
      status: existing?.status === 'Late' ? 'Late' : nowTime > '08:15' ? 'Late' : 'Present',
      createdBy: existing?.createdBy || 'local',
      updatedAt: new Date().toISOString(),
    };
    await onSaveAttendance(rec);
  };

  const handleQuickCheckOut = async (emp: HrmEmployee) => {
    const existing = todayAttendanceMap.get(emp.id);
    if (!existing) return;
    await onSaveAttendance({
      ...existing,
      checkOutTime: getNowTime(),
      updatedAt: new Date().toISOString(),
    });
  };

  const statusTone = (status: EmployeeStatus) => {
    if (status === 'Active') return 'bg-emerald-50 text-emerald-700 border-emerald-200';
    if (status === 'On Leave') return 'bg-amber-50 text-amber-700 border-amber-200';
    return 'bg-stone-100 text-stone-600 border-stone-200';
  };

  return (
    <div className="space-y-4">
      {/* Header Banner */}
      <div className="bg-white border border-stone-200/90 rounded-2xl p-4 sm:p-5 shadow-xs flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <span className="w-10 h-10 rounded-xl bg-indigo-600 text-white flex items-center justify-center shrink-0">
            <Users className="w-5 h-5" />
          </span>
          <div className="min-w-0">
            <h1 className="text-lg font-semibold tracking-tight text-stone-900">
              Human Resources Management (HRM)
            </h1>
            <p className="text-xs text-stone-500">
              Employee directory, shift schedules, and daily attendance tracking
              {isSignedIn ? ' · synced to Firestore' : ' · local preview mode'}.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setShowAddModal(true)}
          className="h-9 px-3.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer transition-colors"
        >
          <Plus className="w-4 h-4" />
          Add Employee
        </button>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="bg-white border border-stone-200/90 rounded-2xl p-4 shadow-xs">
          <p className="text-xs text-stone-500">Total Employees</p>
          <p className="text-2xl font-semibold font-mono tabular-nums text-stone-900 mt-1">
            {stats.total}
          </p>
        </div>
        <div className="bg-white border border-stone-200/90 rounded-2xl p-4 shadow-xs">
          <p className="text-xs text-stone-500">Active Workforce</p>
          <p className="text-2xl font-semibold font-mono tabular-nums text-emerald-700 mt-1">
            {stats.active}
          </p>
        </div>
        <div className="bg-white border border-stone-200/90 rounded-2xl p-4 shadow-xs">
          <p className="text-xs text-stone-500">On Leave</p>
          <p className="text-2xl font-semibold font-mono tabular-nums text-amber-600 mt-1">
            {stats.onLeave}
          </p>
        </div>
        <div className="bg-white border border-stone-200/90 rounded-2xl p-4 shadow-xs">
          <p className="text-xs text-stone-500">Present Today</p>
          <p className="text-2xl font-semibold font-mono tabular-nums text-indigo-700 mt-1">
            {stats.presentToday}
          </p>
        </div>
      </div>

      {/* Controls & Sub-Tabs */}
      <div className="bg-white border border-stone-200/90 rounded-2xl shadow-xs overflow-hidden">
        <div className="p-3 sm:p-4 border-b border-stone-200/80 flex flex-col md:flex-row md:items-center md:justify-between gap-3">
          <div className="flex items-center gap-1 p-1 bg-stone-100 rounded-xl w-fit">
            <button
              type="button"
              onClick={() => setSubTab('employees')}
              className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap inline-flex items-center gap-1.5 cursor-pointer ${
                subTab === 'employees'
                  ? 'bg-white text-stone-900 shadow-xs'
                  : 'text-stone-600 hover:text-stone-900'
              }`}
            >
              <UserCheck className="w-3.5 h-3.5" />
              Employees ({employees.length})
            </button>
            <button
              type="button"
              onClick={() => setSubTab('attendance')}
              className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap inline-flex items-center gap-1.5 cursor-pointer ${
                subTab === 'attendance'
                  ? 'bg-white text-stone-900 shadow-xs'
                  : 'text-stone-600 hover:text-stone-900'
              }`}
            >
              <Clock className="w-3.5 h-3.5" />
              Attendance Log ({attendance.length})
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-stone-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search HRMID, name, role..."
                className="h-8 pl-8 pr-3 text-xs border border-stone-200 rounded-lg bg-stone-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/30 w-52"
              />
            </div>
            <select
              value={deptFilter}
              onChange={(e) => setDeptFilter(e.target.value)}
              className="h-8 px-2.5 text-xs border border-stone-200 rounded-lg bg-stone-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/30"
              aria-label="Filter by department"
            >
              <option value="ALL">All Departments</option>
              {DEPARTMENTS.map((dept) => (
                <option key={dept} value={dept}>
                  {dept}
                </option>
              ))}
            </select>
          </div>
        </div>

        {subTab === 'employees' ? (
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="bg-stone-50 text-stone-600 border-b border-stone-200/80">
                <tr>
                  <th className="py-2.5 px-4 font-semibold whitespace-nowrap">HRMID</th>
                  <th className="py-2.5 px-4 font-semibold whitespace-nowrap">Full Name</th>
                  <th className="py-2.5 px-4 font-semibold whitespace-nowrap">Department</th>
                  <th className="py-2.5 px-4 font-semibold whitespace-nowrap">Position</th>
                  <th className="py-2.5 px-4 font-semibold whitespace-nowrap">Shift</th>
                  <th className="py-2.5 px-4 font-semibold whitespace-nowrap">Status</th>
                  <th className="py-2.5 px-4 font-semibold whitespace-nowrap">Today Attendance</th>
                  <th className="py-2.5 px-4 font-semibold text-right whitespace-nowrap">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100">
                {filteredEmployees.map((emp) => {
                  const att = todayAttendanceMap.get(emp.id);
                  return (
                    <tr key={emp.id} className="hover:bg-stone-50/70 transition-colors">
                      <td className="py-2.5 px-4 font-mono tabular-nums text-stone-700 whitespace-nowrap">
                        {emp.hrmid}
                      </td>
                      <td className="py-2.5 px-4 font-medium text-stone-900 whitespace-nowrap">
                        {emp.fullName}
                      </td>
                      <td className="py-2.5 px-4 text-stone-600 whitespace-nowrap">
                        {emp.department}
                      </td>
                      <td className="py-2.5 px-4 text-stone-700 whitespace-nowrap">
                        {emp.position}
                      </td>
                      <td className="py-2.5 px-4 text-stone-600 whitespace-nowrap">{emp.shift}</td>
                      <td className="py-2.5 px-4 whitespace-nowrap">
                        <select
                          value={emp.status}
                          onChange={(e) =>
                            onSaveEmployee({
                              ...emp,
                              status: e.target.value as EmployeeStatus,
                              updatedAt: new Date().toISOString(),
                            })
                          }
                          aria-label={`Status for ${emp.fullName}`}
                          className={`text-[11px] font-semibold px-2 py-1 rounded-md border cursor-pointer focus:outline-none ${statusTone(
                            emp.status
                          )}`}
                        >
                          <option value="Active">Active</option>
                          <option value="On Leave">On Leave</option>
                          <option value="Inactive">Inactive</option>
                        </select>
                      </td>
                      <td className="py-2.5 px-4 whitespace-nowrap">
                        {att?.checkInTime ? (
                          <div className="inline-flex items-center gap-2">
                            <span className="font-mono tabular-nums text-[11px] text-emerald-700 font-medium">
                              In {att.checkInTime}
                              {att.checkOutTime ? ` · Out ${att.checkOutTime}` : ''}
                            </span>
                            {!att.checkOutTime && (
                              <button
                                type="button"
                                onClick={() => handleQuickCheckOut(emp)}
                                className="px-2 py-0.5 text-[11px] font-semibold rounded bg-stone-100 hover:bg-stone-200 text-stone-700 inline-flex items-center gap-1 cursor-pointer"
                              >
                                <LogOut className="w-3 h-3" />
                                Out
                              </button>
                            )}
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => handleQuickCheckIn(emp)}
                            className="px-2.5 py-1 text-[11px] font-semibold rounded-md bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 inline-flex items-center gap-1 cursor-pointer"
                          >
                            <LogIn className="w-3 h-3" />
                            Check In
                          </button>
                        )}
                      </td>
                      <td className="py-2.5 px-4 text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(emp)}
                          className="p-1.5 text-stone-400 hover:text-red-600 rounded-lg hover:bg-red-50 transition-colors cursor-pointer"
                          aria-label={`Remove ${emp.fullName}`}
                          title="Remove employee"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    </tr>
                  );
                })}
                {filteredEmployees.length === 0 && (
                  <tr>
                    <td colSpan={8} className="py-10 text-center text-stone-500">
                      No employees match the current filter.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="bg-stone-50 text-stone-600 border-b border-stone-200/80">
                <tr>
                  <th className="py-2.5 px-4 font-semibold whitespace-nowrap">Date</th>
                  <th className="py-2.5 px-4 font-semibold whitespace-nowrap">HRMID</th>
                  <th className="py-2.5 px-4 font-semibold whitespace-nowrap">Employee</th>
                  <th className="py-2.5 px-4 font-semibold whitespace-nowrap">Department</th>
                  <th className="py-2.5 px-4 font-semibold whitespace-nowrap">Check In</th>
                  <th className="py-2.5 px-4 font-semibold whitespace-nowrap">Check Out</th>
                  <th className="py-2.5 px-4 font-semibold whitespace-nowrap">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100">
                {filteredAttendance.map((rec) => (
                  <tr key={rec.id} className="hover:bg-stone-50/70 transition-colors">
                    <td className="py-2.5 px-4 font-mono tabular-nums text-stone-700 whitespace-nowrap">
                      {rec.dateKey}
                    </td>
                    <td className="py-2.5 px-4 font-mono tabular-nums text-stone-600 whitespace-nowrap">
                      {rec.hrmid}
                    </td>
                    <td className="py-2.5 px-4 font-medium text-stone-900 whitespace-nowrap">
                      {rec.employeeName}
                    </td>
                    <td className="py-2.5 px-4 text-stone-600 whitespace-nowrap">
                      {rec.department}
                    </td>
                    <td className="py-2.5 px-4 font-mono tabular-nums text-stone-700 whitespace-nowrap">
                      {rec.checkInTime || '—'}
                    </td>
                    <td className="py-2.5 px-4 font-mono tabular-nums text-stone-700 whitespace-nowrap">
                      {rec.checkOutTime || '—'}
                    </td>
                    <td className="py-2.5 px-4 whitespace-nowrap">
                      <span
                        className={`inline-block px-2 py-0.5 text-[11px] font-semibold rounded-md border ${
                          rec.status === 'Present'
                            ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                            : rec.status === 'Late'
                            ? 'bg-amber-50 text-amber-700 border-amber-200'
                            : 'bg-stone-100 text-stone-600 border-stone-200'
                        }`}
                      >
                        {rec.status}
                      </span>
                    </td>
                  </tr>
                ))}
                {filteredAttendance.length === 0 && (
                  <tr>
                    <td colSpan={7} className="py-10 text-center text-stone-500">
                      No attendance records found.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Add Employee Modal */}
      {showAddModal && (
        <div
          className="fixed inset-0 z-50 bg-stone-900/40 backdrop-blur-[1px] flex items-center justify-center p-4"
          onClick={() => setShowAddModal(false)}
        >
          <div
            className="bg-white border border-stone-200 rounded-2xl shadow-xl w-full max-w-md overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-4 border-b border-stone-100 flex items-center justify-between">
              <h2 className="text-sm font-semibold text-stone-900">Add Employee</h2>
              <button
                type="button"
                onClick={() => setShowAddModal(false)}
                className="p-1 text-stone-400 hover:text-stone-700 rounded cursor-pointer"
                aria-label="Close modal"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleCreateEmployee} className="p-5 space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <label className="block space-y-1">
                  <span className="font-medium text-stone-700">HRMID</span>
                  <input
                    required
                    value={formHrmid}
                    onChange={(e) => setFormHrmid(e.target.value)}
                    placeholder="10001009"
                    className="w-full h-9 px-3 border border-stone-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500/30"
                  />
                </label>
                <label className="block space-y-1">
                  <span className="font-medium text-stone-700">Shift</span>
                  <select
                    value={formShift}
                    onChange={(e) => setFormShift(e.target.value as HrmEmployee['shift'])}
                    className="w-full h-9 px-2.5 border border-stone-200 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/30"
                  >
                    <option value="Office">Office</option>
                    <option value="Shift 1">Shift 1</option>
                    <option value="Shift 2">Shift 2</option>
                    <option value="Shift 3">Shift 3</option>
                  </select>
                </label>
              </div>
              <label className="block space-y-1">
                <span className="font-medium text-stone-700">Full Name</span>
                <input
                  required
                  value={formName}
                  onChange={(e) => setFormName(e.target.value)}
                  placeholder="RAMA PRADANA"
                  className="w-full h-9 px-3 border border-stone-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500/30"
                />
              </label>
              <div className="grid grid-cols-2 gap-3">
                <label className="block space-y-1">
                  <span className="font-medium text-stone-700">Department</span>
                  <select
                    value={formDept}
                    onChange={(e) => setFormDept(e.target.value)}
                    className="w-full h-9 px-2.5 border border-stone-200 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/30"
                  >
                    {DEPARTMENTS.map((dept) => (
                      <option key={dept} value={dept}>
                        {dept}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="block space-y-1">
                  <span className="font-medium text-stone-700">Status</span>
                  <select
                    value={formStatus}
                    onChange={(e) => setFormStatus(e.target.value as EmployeeStatus)}
                    className="w-full h-9 px-2.5 border border-stone-200 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/30"
                  >
                    <option value="Active">Active</option>
                    <option value="On Leave">On Leave</option>
                    <option value="Inactive">Inactive</option>
                  </select>
                </label>
              </div>
              <label className="block space-y-1">
                <span className="font-medium text-stone-700">Position</span>
                <input
                  required
                  value={formPosition}
                  onChange={(e) => setFormPosition(e.target.value)}
                  placeholder="Maintenance Engineer"
                  className="w-full h-9 px-3 border border-stone-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500/30"
                />
              </label>
              <div className="pt-3 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="h-9 px-4 rounded-lg border border-stone-200 text-stone-700 font-medium hover:bg-stone-50 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="h-9 px-4 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white font-semibold disabled:opacity-60 cursor-pointer"
                >
                  {saving ? 'Saving...' : 'Save Employee'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Remove Employee"
        message={
          deleteTarget
            ? `Remove ${deleteTarget.fullName} (${deleteTarget.hrmid}) from the directory?`
            : ''
        }
        confirmLabel="Remove"
        tone="red"
        onConfirm={async () => {
          if (deleteTarget) {
            await onDeleteEmployee(deleteTarget.id);
          }
          setDeleteTarget(null);
        }}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
