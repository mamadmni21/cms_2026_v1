import { useMemo, useState } from 'react';
import { Building2, FileText, Network, Plus, Search, Trash2, Users, X } from 'lucide-react';
import { formatIdr } from '../../../modules/hrm/domain/payrollCalculator';
import { getHrmPermissions } from '../../../modules/hrm/domain/rbac';
import { ContractType, EmployeeContract, HrmRole } from '../../../modules/hrm/domain/types';
import { DEPARTMENTS, EmployeeStatus, HrmEmployee } from '../../../types/wms';
import { ConfirmModal } from '../../ConfirmModal';

interface CoreHrSubModuleProps {
  role: HrmRole;
  employees: HrmEmployee[];
  contracts: EmployeeContract[];
  onSaveEmployee: (emp: HrmEmployee) => Promise<void>;
  onDeleteEmployee: (id: string) => Promise<void>;
  onSaveContract: (contract: EmployeeContract) => void;
}

export function CoreHrSubModule({
  role,
  employees,
  contracts,
  onSaveEmployee,
  onDeleteEmployee,
  onSaveContract,
}: CoreHrSubModuleProps) {
  const perms = getHrmPermissions(role);
  const [viewMode, setViewMode] = useState<'directory' | 'org'>('directory');
  const [searchQuery, setSearchQuery] = useState('');
  const [deptFilter, setDeptFilter] = useState('ALL');
  const [selectedEmp, setSelectedEmp] = useState<HrmEmployee | null>(null);
  const [showAddModal, setShowAddModal] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<HrmEmployee | null>(null);
  const [saving, setSaving] = useState(false);

  // Add Employee form state
  const [formHrmid, setFormHrmid] = useState('');
  const [formName, setFormName] = useState('');
  const [formDept, setFormDept] = useState<string>(DEPARTMENTS[0]);
  const [formPosition, setFormPosition] = useState('');
  const [formShift, setFormShift] = useState<HrmEmployee['shift']>('Office');
  const [formStatus, setFormStatus] = useState<EmployeeStatus>('Active');

  const contractMap = useMemo(() => {
    const map = new Map<string, EmployeeContract>();
    contracts.forEach((c) => map.set(c.employeeId, c));
    return map;
  }, [contracts]);

  const filtered = useMemo(() => {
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

  const groupedByDept = useMemo(() => {
    const map = new Map<string, HrmEmployee[]>();
    employees.forEach((emp) => {
      const list = map.get(emp.department) ?? [];
      list.push(emp);
      map.set(emp.department, list);
    });
    return Array.from(map.entries());
  }, [employees]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!perms.canManageCoreHr || !formHrmid.trim() || !formName.trim()) return;
    setSaving(true);
    try {
      const id = `EMP-${Date.now().toString(36).toUpperCase()}`;
      await onSaveEmployee({
        id,
        orgId: 'pt-stn',
        hrmid: formHrmid.trim(),
        fullName: formName.trim().toUpperCase(),
        department: formDept,
        position: formPosition.trim() || 'Staff',
        shift: formShift,
        status: formStatus,
        updatedAt: new Date().toISOString(),
        updatedBy: 'local',
      });
      onSaveContract({
        employeeId: id,
        contractType: 'PKWT',
        startDate: new Date().toISOString().slice(0, 10),
        endDate: '2027-12-31',
        baseSalaryIdr: 5_500_000,
        allowanceIdr: 750_000,
        bankName: 'BCA',
        bankAccount: '',
        npwp: '',
        bpjsHealthNo: '',
        bpjsTkNo: '',
        phone: '',
        emergencyContact: '',
        managerId: '',
        annualLeaveBalance: 12,
      });
      setShowAddModal(false);
      setFormHrmid('');
      setFormName('');
      setFormPosition('');
    } finally {
      setSaving(false);
    }
  };

  const selectedContract = selectedEmp ? contractMap.get(selectedEmp.id) : undefined;

  return (
    <div className="space-y-4">
      <div className="bg-white border border-stone-200/90 rounded-2xl p-4 shadow-xs flex flex-col md:flex-row md:items-center md:justify-between gap-3">
        <div className="flex items-center gap-1 p-1 bg-stone-100 rounded-xl w-fit">
          <button
            type="button"
            onClick={() => setViewMode('directory')}
            className={`px-3 py-1.5 text-xs font-semibold rounded-lg inline-flex items-center gap-1.5 cursor-pointer ${
              viewMode === 'directory' ? 'bg-white text-stone-900 shadow-xs' : 'text-stone-600'
            }`}
          >
            <Users className="w-3.5 h-3.5" />
            Direktori ({employees.length})
          </button>
          <button
            type="button"
            onClick={() => setViewMode('org')}
            className={`px-3 py-1.5 text-xs font-semibold rounded-lg inline-flex items-center gap-1.5 cursor-pointer ${
              viewMode === 'org' ? 'bg-white text-stone-900 shadow-xs' : 'text-stone-600'
            }`}
          >
            <Network className="w-3.5 h-3.5" />
            Struktur Organisasi
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {viewMode === 'directory' && (
            <>
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-stone-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Cari HRMID, nama, jabatan..."
                  className="h-8 pl-8 pr-3 text-xs border border-stone-200 rounded-lg bg-stone-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/30 w-52"
                />
              </div>
              <select
                value={deptFilter}
                onChange={(e) => setDeptFilter(e.target.value)}
                className="h-8 px-2.5 text-xs border border-stone-200 rounded-lg bg-stone-50"
                aria-label="Filter departemen"
              >
                <option value="ALL">Semua Departemen</option>
                {DEPARTMENTS.map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </select>
            </>
          )}
          {perms.canManageCoreHr && (
            <button
              type="button"
              onClick={() => setShowAddModal(true)}
              className="h-8 px-3 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              Tambah Karyawan
            </button>
          )}
        </div>
      </div>

      {viewMode === 'directory' ? (
        <div className="bg-white border border-stone-200/90 rounded-2xl shadow-xs overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead className="bg-stone-50 text-stone-600 border-b border-stone-200/80">
              <tr>
                <th className="py-2.5 px-4 font-semibold whitespace-nowrap">HRMID</th>
                <th className="py-2.5 px-4 font-semibold whitespace-nowrap">Nama</th>
                <th className="py-2.5 px-4 font-semibold whitespace-nowrap">Departemen</th>
                <th className="py-2.5 px-4 font-semibold whitespace-nowrap">Jabatan</th>
                <th className="py-2.5 px-4 font-semibold whitespace-nowrap">Kontrak</th>
                <th className="py-2.5 px-4 font-semibold whitespace-nowrap">Sisa Cuti</th>
                <th className="py-2.5 px-4 font-semibold whitespace-nowrap">Status</th>
                <th className="py-2.5 px-4 font-semibold text-right whitespace-nowrap">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {filtered.map((emp) => {
                const c = contractMap.get(emp.id);
                return (
                  <tr key={emp.id} className="hover:bg-stone-50/70">
                    <td className="py-2.5 px-4 font-mono tabular-nums text-stone-700 whitespace-nowrap">
                      {emp.hrmid}
                    </td>
                    <td className="py-2.5 px-4 font-semibold text-stone-900 whitespace-nowrap">
                      {emp.fullName}
                    </td>
                    <td className="py-2.5 px-4 text-stone-600 whitespace-nowrap">
                      {emp.department}
                    </td>
                    <td className="py-2.5 px-4 text-stone-700 whitespace-nowrap">{emp.position}</td>
                    <td className="py-2.5 px-4 whitespace-nowrap">
                      <span className="px-2 py-0.5 text-[11px] font-mono rounded bg-stone-100 border border-stone-200 text-stone-700">
                        {c?.contractType ?? 'PKWTT'}
                      </span>
                    </td>
                    <td className="py-2.5 px-4 font-mono tabular-nums text-stone-700 whitespace-nowrap">
                      {c?.annualLeaveBalance ?? 12} hari
                    </td>
                    <td className="py-2.5 px-4 whitespace-nowrap">
                      {perms.canManageCoreHr ? (
                        <select
                          value={emp.status}
                          onChange={(e) =>
                            onSaveEmployee({
                              ...emp,
                              status: e.target.value as EmployeeStatus,
                              updatedAt: new Date().toISOString(),
                            })
                          }
                          aria-label={`Status ${emp.fullName}`}
                          className={`text-[11px] font-semibold px-2 py-1 rounded border cursor-pointer ${
                            emp.status === 'Active'
                              ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                              : emp.status === 'On Leave'
                              ? 'bg-amber-50 text-amber-700 border-amber-200'
                              : 'bg-stone-100 text-stone-600 border-stone-200'
                          }`}
                        >
                          <option value="Active">Active</option>
                          <option value="On Leave">On Leave</option>
                          <option value="Inactive">Inactive</option>
                        </select>
                      ) : (
                        <span className="text-[11px] font-semibold px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 border border-emerald-200">
                          {emp.status}
                        </span>
                      )}
                    </td>
                    <td className="py-2.5 px-4 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => setSelectedEmp(emp)}
                          className="px-2 py-1 text-[11px] font-semibold rounded bg-indigo-50 text-indigo-700 border border-indigo-200 hover:bg-indigo-100 inline-flex items-center gap-1 cursor-pointer"
                        >
                          <FileText className="w-3 h-3" />
                          Profil
                        </button>
                        {perms.canManageCoreHr && (
                          <button
                            type="button"
                            onClick={() => setDeleteTarget(emp)}
                            className="p-1.5 text-stone-400 hover:text-red-600 rounded hover:bg-red-50 cursor-pointer"
                            aria-label={`Hapus ${emp.fullName}`}
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="bg-white border border-stone-200/90 rounded-2xl p-5 shadow-xs space-y-5">
          <div className="flex flex-col items-center">
            <div className="px-5 py-3 rounded-xl bg-stone-900 text-white text-center shadow-xs">
              <p className="text-[11px] font-mono text-stone-300">PT SEPUH TRISMATEK NUSA</p>
              <p className="text-sm font-semibold">Direksi &amp; Operasional Plant</p>
            </div>
            <div className="w-px h-5 bg-stone-300" />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-3">
            {groupedByDept.map(([dept, list]) => (
              <div
                key={dept}
                className="border border-stone-200 rounded-xl p-3 bg-stone-50/70 space-y-2"
              >
                <div className="flex items-center justify-between gap-2 pb-1.5 border-b border-stone-200">
                  <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-stone-900">
                    <Building2 className="w-3.5 h-3.5 text-indigo-600" />
                    {dept}
                  </span>
                  <span className="text-[11px] font-mono text-stone-500">{list.length}</span>
                </div>
                <div className="space-y-1.5">
                  {list.map((emp) => (
                    <button
                      key={emp.id}
                      type="button"
                      onClick={() => setSelectedEmp(emp)}
                      className="w-full text-left p-2 rounded-lg bg-white border border-stone-200/80 hover:border-indigo-300 transition-colors cursor-pointer"
                    >
                      <p className="text-xs font-semibold text-stone-900 truncate">
                        {emp.fullName}
                      </p>
                      <p className="text-[11px] text-stone-500 truncate">
                        {emp.position} · {emp.shift}
                      </p>
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Detail Profile & Contract Modal */}
      {selectedEmp && (
        <div
          className="fixed inset-0 z-50 bg-stone-900/40 backdrop-blur-[1px] flex items-center justify-center p-4"
          onClick={() => setSelectedEmp(null)}
        >
          <div
            className="bg-white border border-stone-200 rounded-2xl shadow-xl w-full max-w-lg overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-4 border-b border-stone-100 flex items-center justify-between">
              <div>
                <h3 className="text-sm font-semibold text-stone-900">{selectedEmp.fullName}</h3>
                <p className="text-[11px] text-stone-500 font-mono">
                  {selectedEmp.hrmid} · {selectedEmp.department} · {selectedEmp.position}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedEmp(null)}
                className="p-1 text-stone-400 hover:text-stone-700 cursor-pointer"
                aria-label="Tutup profil"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-5 space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div className="p-3 rounded-xl bg-stone-50 border border-stone-200/80">
                  <p className="text-[11px] text-stone-500">Jenis Kontrak</p>
                  {perms.canManageCoreHr ? (
                    <select
                      value={selectedContract?.contractType ?? 'PKWTT'}
                      onChange={(e) =>
                        onSaveContract({
                          ...(selectedContract ?? {
                            employeeId: selectedEmp.id,
                            startDate: '2025-01-01',
                            endDate: '',
                            baseSalaryIdr: 5_500_000,
                            allowanceIdr: 750_000,
                            bankName: 'BCA',
                            bankAccount: '',
                            npwp: '',
                            bpjsHealthNo: '',
                            bpjsTkNo: '',
                            phone: '',
                            emergencyContact: '',
                            managerId: '',
                            annualLeaveBalance: 12,
                          }),
                          contractType: e.target.value as ContractType,
                        })
                      }
                      className="mt-1 w-full h-8 px-2 border border-stone-200 rounded bg-white text-xs font-semibold"
                    >
                      <option value="PKWTT">PKWTT (Tetap)</option>
                      <option value="PKWT">PKWT (Kontrak)</option>
                      <option value="Probation">Probation</option>
                      <option value="Internship">Internship</option>
                    </select>
                  ) : (
                    <p className="font-semibold text-stone-900 mt-0.5">
                      {selectedContract?.contractType ?? 'PKWTT'}
                    </p>
                  )}
                </div>
                <div className="p-3 rounded-xl bg-stone-50 border border-stone-200/80">
                  <p className="text-[11px] text-stone-500">Mulai / Akhir Kontrak</p>
                  <p className="font-mono text-stone-900 mt-1">
                    {selectedContract?.startDate || '—'} → {selectedContract?.endDate || 'Tetap'}
                  </p>
                </div>
                <div className="p-3 rounded-xl bg-stone-50 border border-stone-200/80">
                  <p className="text-[11px] text-stone-500">Gaji Pokok / Tunjangan</p>
                  <p className="font-mono font-semibold text-stone-900 mt-1">
                    {perms.canViewPayrollAll
                      ? `${formatIdr(selectedContract?.baseSalaryIdr ?? 5_500_000)}`
                      : 'Terbatas (HR/Admin)'}
                  </p>
                  {perms.canViewPayrollAll && (
                    <p className="text-[10px] font-mono text-stone-500">
                      + {formatIdr(selectedContract?.allowanceIdr ?? 750_000)}
                    </p>
                  )}
                </div>
                <div className="p-3 rounded-xl bg-stone-50 border border-stone-200/80">
                  <p className="text-[11px] text-stone-500">Sisa Cuti Tahunan</p>
                  <p className="font-mono font-semibold text-indigo-700 mt-1">
                    {selectedContract?.annualLeaveBalance ?? 12} hari
                  </p>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3 text-[11px]">
                <div className="p-2.5 rounded-lg border border-stone-200">
                  <span className="text-stone-500 block">BPJS Kesehatan</span>
                  <span className="font-mono text-stone-800">
                    {selectedContract?.bpjsHealthNo || '—'}
                  </span>
                </div>
                <div className="p-2.5 rounded-lg border border-stone-200">
                  <span className="text-stone-500 block">BPJS Ketenagakerjaan</span>
                  <span className="font-mono text-stone-800">
                    {selectedContract?.bpjsTkNo || '—'}
                  </span>
                </div>
                <div className="p-2.5 rounded-lg border border-stone-200">
                  <span className="text-stone-500 block">Telepon</span>
                  <span className="font-mono text-stone-800">{selectedContract?.phone || '—'}</span>
                </div>
                <div className="p-2.5 rounded-lg border border-stone-200">
                  <span className="text-stone-500 block">Kontak Darurat</span>
                  <span className="font-mono text-stone-800">
                    {selectedContract?.emergencyContact || '—'}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Add Employee Modal */}
      {showAddModal && (
        <div
          className="fixed inset-0 z-50 bg-stone-900/40 flex items-center justify-center p-4"
          onClick={() => setShowAddModal(false)}
        >
          <div
            className="bg-white border border-stone-200 rounded-2xl shadow-xl w-full max-w-md overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-4 border-b border-stone-100 flex items-center justify-between">
              <h3 className="text-sm font-semibold text-stone-900">Tambah Karyawan Baru</h3>
              <button
                type="button"
                onClick={() => setShowAddModal(false)}
                className="p-1 text-stone-400 hover:text-stone-700 cursor-pointer"
                aria-label="Tutup modal"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleCreate} className="p-5 space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <label className="block space-y-1">
                  <span className="font-medium text-stone-700">HRMID</span>
                  <input
                    required
                    value={formHrmid}
                    onChange={(e) => setFormHrmid(e.target.value)}
                    placeholder="10001009"
                    className="w-full h-9 px-3 border border-stone-200 rounded-lg"
                  />
                </label>
                <label className="block space-y-1">
                  <span className="font-medium text-stone-700">Shift</span>
                  <select
                    value={formShift}
                    onChange={(e) => setFormShift(e.target.value as HrmEmployee['shift'])}
                    className="w-full h-9 px-2.5 border border-stone-200 rounded-lg bg-white"
                  >
                    <option value="Office">Office</option>
                    <option value="Shift 1">Shift 1</option>
                    <option value="Shift 2">Shift 2</option>
                    <option value="Shift 3">Shift 3</option>
                  </select>
                </label>
              </div>
              <label className="block space-y-1">
                <span className="font-medium text-stone-700">Nama Lengkap</span>
                <input
                  required
                  value={formName}
                  onChange={(e) => setFormName(e.target.value)}
                  placeholder="RAMA PRADANA"
                  className="w-full h-9 px-3 border border-stone-200 rounded-lg"
                />
              </label>
              <div className="grid grid-cols-2 gap-3">
                <label className="block space-y-1">
                  <span className="font-medium text-stone-700">Departemen</span>
                  <select
                    value={formDept}
                    onChange={(e) => setFormDept(e.target.value)}
                    className="w-full h-9 px-2.5 border border-stone-200 rounded-lg bg-white"
                  >
                    {DEPARTMENTS.map((d) => (
                      <option key={d} value={d}>
                        {d}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="block space-y-1">
                  <span className="font-medium text-stone-700">Status</span>
                  <select
                    value={formStatus}
                    onChange={(e) => setFormStatus(e.target.value as EmployeeStatus)}
                    className="w-full h-9 px-2.5 border border-stone-200 rounded-lg bg-white"
                  >
                    <option value="Active">Active</option>
                    <option value="On Leave">On Leave</option>
                    <option value="Inactive">Inactive</option>
                  </select>
                </label>
              </div>
              <label className="block space-y-1">
                <span className="font-medium text-stone-700">Jabatan</span>
                <input
                  required
                  value={formPosition}
                  onChange={(e) => setFormPosition(e.target.value)}
                  placeholder="Maintenance Engineer"
                  className="w-full h-9 px-3 border border-stone-200 rounded-lg"
                />
              </label>
              <div className="pt-2 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="h-9 px-4 rounded-lg border border-stone-200 font-medium cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="h-9 px-4 rounded-lg bg-indigo-600 text-white font-semibold cursor-pointer"
                >
                  {saving ? 'Menyimpan...' : 'Simpan'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Hapus Karyawan"
        message={
          deleteTarget
            ? `Hapus ${deleteTarget.fullName} (${deleteTarget.hrmid}) dari direktori?`
            : ''
        }
        confirmLabel="Hapus"
        tone="red"
        onConfirm={async () => {
          if (deleteTarget) await onDeleteEmployee(deleteTarget.id);
          setDeleteTarget(null);
        }}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
