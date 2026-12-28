import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowUpRight,
  Award,
  BarChart3,
  Briefcase,
  Calendar,
  Clock,
  CloudOff,
  GraduationCap,
  Receipt,
  RefreshCw,
  ShieldCheck,
  UserCheck,
  Users,
  Wallet,
} from 'lucide-react';
import {
  enqueueOfflineMutation,
  fetchHrmWorkspaceFromFirestore,
  readLocalHrmWorkspace,
  readOfflineQueue,
  saveHrmWorkspaceToFirestore,
  writeLocalHrmWorkspace,
  writeOfflineQueue,
} from '../../modules/hrm/data/hrmRepository';
import { canAccessSubModule, deriveDefaultHrmRole } from '../../modules/hrm/domain/rbac';
import {
  CandidateRecord,
  EmployeeContract,
  ExtendedAttendanceMeta,
  HrmRole,
  HrmSubModule,
  HrmWorkspaceState,
  LeaveRequest,
  OfflineMutation,
  OkrRecord,
  PayrollSettings,
  ReimbursementClaim,
} from '../../modules/hrm/domain/types';
import { HrmAttendanceRecord, HrmEmployee } from '../../types/wms';
import { AnalyticsSubModule } from './HRM/AnalyticsSubModule';
import { AttendanceSubModule } from './HRM/AttendanceSubModule';
import { CoreHrSubModule } from './HRM/CoreHrSubModule';
import { LearningSubModule } from './HRM/LearningSubModule';
import { LeaveSubModule } from './HRM/LeaveSubModule';
import { PayrollSubModule } from './HRM/PayrollSubModule';
import { PerformanceSubModule } from './HRM/PerformanceSubModule';
import { RecruitmentSubModule } from './HRM/RecruitmentSubModule';
import { ReimbursementSubModule } from './HRM/ReimbursementSubModule';
import { SelfServiceSubModule } from './HRM/SelfServiceSubModule';

interface HrmModuleProps {
  employees: HrmEmployee[];
  attendance: HrmAttendanceRecord[];
  isSignedIn: boolean;
  isAdmin?: boolean;
  onSaveEmployee: (emp: HrmEmployee) => Promise<void>;
  onDeleteEmployee: (id: string) => Promise<void>;
  onSaveAttendance: (rec: HrmAttendanceRecord) => Promise<void>;
  onNotify?: (type: 'success' | 'warning' | 'error' | 'info', title: string, desc?: string) => void;
}

const getTodayKey = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(
    d.getDate()
  ).padStart(2, '0')}`;
};

export function HrmModule({
  employees,
  attendance,
  isSignedIn,
  isAdmin = false,
  onSaveEmployee,
  onDeleteEmployee,
  onSaveAttendance,
  onNotify,
}: HrmModuleProps) {
  const [role, setRole] = useState<HrmRole>(() =>
    deriveDefaultHrmRole(isAdmin, employees[0]?.department ?? '')
  );
  const [activeSub, setActiveSub] = useState<HrmSubModule>('hub');
  const [workspace, setWorkspace] = useState<HrmWorkspaceState>(() => readLocalHrmWorkspace());
  const [offlineQueue, setOfflineQueue] = useState<OfflineMutation[]>(() => readOfflineQueue());
  const [isOnline, setIsOnline] = useState(() =>
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );
  const [syncing, setSyncing] = useState(false);

  const notify = useCallback(
    (type: 'success' | 'warning' | 'error' | 'info', title: string, desc?: string) => {
      if (onNotify) onNotify(type, title, desc);
    },
    [onNotify]
  );

  // Sync role when admin state resolves
  useEffect(() => {
    if (isAdmin) setRole('Admin');
  }, [isAdmin]);

  // Monitor online/offline transitions
  useEffect(() => {
    const onOnline = () => setIsOnline(true);
    const onOffline = () => setIsOnline(false);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, []);

  // Load extended HRM workspace from Firestore once signed in
  useEffect(() => {
    if (!isSignedIn) return;
    let mounted = true;
    void fetchHrmWorkspaceFromFirestore()
      .then((remote) => {
        if (!mounted || !remote) return;
        setWorkspace(remote);
        writeLocalHrmWorkspace(remote);
      })
      .catch((err) => {
        console.warn('HRM workspace remote load skipped:', err);
      });
    return () => {
      mounted = false;
    };
  }, [isSignedIn]);

  // Persist workspace mutations locally + sync Firestore / offline queue
  const commitWorkspace = useCallback(
    async (
      next: HrmWorkspaceState,
      mutation?: Omit<OfflineMutation, 'status' | 'createdAt'>
    ) => {
      const stamped: HrmWorkspaceState = { ...next, updatedAt: new Date().toISOString() };
      setWorkspace(stamped);
      writeLocalHrmWorkspace(stamped);

      if (!isSignedIn || !isOnline) {
        if (mutation) {
          setOfflineQueue((prev) => enqueueOfflineMutation(prev, mutation));
        }
        return;
      }

      try {
        const res = await saveHrmWorkspaceToFirestore(stamped);
        if (!res.synced && mutation) {
          setOfflineQueue((prev) => enqueueOfflineMutation(prev, mutation));
        }
      } catch (err) {
        console.warn('Queued HRM mutation offline:', err);
        if (mutation) {
          setOfflineQueue((prev) => enqueueOfflineMutation(prev, mutation));
        }
      }
    },
    [isSignedIn, isOnline]
  );

  const handleFlushQueue = async () => {
    if (!isSignedIn || !isOnline) {
      notify('warning', 'Tidak dapat sinkronisasi', 'Pastikan online dan login Google.');
      return;
    }
    setSyncing(true);
    try {
      const res = await saveHrmWorkspaceToFirestore(workspace);
      if (res.synced) {
        setOfflineQueue([]);
        writeOfflineQueue([]);
        notify('success', 'Sinkronisasi berhasil', 'Semua antrean HRM tersimpan di Firestore.');
      }
    } catch (err) {
      notify('error', 'Sinkronisasi gagal', err instanceof Error ? err.message : undefined);
    } finally {
      setSyncing(false);
    }
  };

  const todayKey = getTodayKey();
  const activeEmployee = employees[0] ?? null;

  const kpis = useMemo(() => {
    const presentToday = attendance.filter(
      (a) => a.dateKey === todayKey && (a.status === 'Present' || a.status === 'Late')
    ).length;
    const pendingLeaves = workspace.leaveRequests.filter(
      (l) => l.stage === 'Pending Manager' || l.stage === 'Pending HR'
    ).length;
    const pendingReimb = workspace.reimbursements.filter((r) => r.status === 'Pending').length;
    return {
      totalEmployees: employees.length,
      presentToday,
      pendingLeaves,
      pendingReimb,
      payrollStatus: workspace.payrollSettings.status,
    };
  }, [employees.length, attendance, todayKey, workspace]);

  const subModuleCards: Array<{
    id: HrmSubModule;
    title: string;
    desc: string;
    badge: string;
    icon: typeof Users;
    color: string;
  }> = [
    {
      id: 'core-hr',
      title: '1. Core HR',
      desc: 'Direktori, struktur organisasi, profil & kontrak',
      badge: `${employees.length} staf`,
      icon: Users,
      color: 'bg-indigo-600 text-white',
    },
    {
      id: 'attendance',
      title: '2. Time & Attendance',
      desc: 'Check-in GPS, mock guard, selfie & lembur',
      badge: `${kpis.presentToday} hadir`,
      icon: Clock,
      color: 'bg-cyan-600 text-white',
    },
    {
      id: 'leave',
      title: '3. Leave & Overtime',
      desc: 'Saldo cuti, deteksi bentrok & approval berjenjang',
      badge: `${kpis.pendingLeaves} pending`,
      icon: Calendar,
      color: 'bg-amber-600 text-white',
    },
    {
      id: 'payroll',
      title: '4. Payroll & Tax',
      desc: 'BPJS, PPh 21, lembur, THR, PDF & CSV bank',
      badge: kpis.payrollStatus,
      icon: Wallet,
      color: 'bg-emerald-600 text-white',
    },
    {
      id: 'reimbursement',
      title: '5. Reimbursement',
      desc: 'Klaim biaya, bukti foto & approval status',
      badge: `${kpis.pendingReimb} pending`,
      icon: Receipt,
      color: 'bg-orange-500 text-white',
    },
    {
      id: 'performance',
      title: '6. Performance & OKR',
      desc: 'KPI/OKR, 360° feedback & riwayat appraisal',
      badge: `${workspace.okrs.length} OKR`,
      icon: Award,
      color: 'bg-violet-600 text-white',
    },
    {
      id: 'recruitment',
      title: '7. Recruitment & Onboarding',
      desc: 'Lowongan, pipeline kandidat & checklist dokumen',
      badge: `${workspace.candidates.length} kandidat`,
      icon: Briefcase,
      color: 'bg-sky-600 text-white',
    },
    {
      id: 'learning',
      title: '8. Learning & Skill Graph',
      desc: 'Katalog pelatihan, progres modul & skill gap',
      badge: `${workspace.courses.length} modul`,
      icon: GraduationCap,
      color: 'bg-teal-600 text-white',
    },
    {
      id: 'analytics',
      title: '9. HR Analytics',
      desc: 'Tren absensi, turnover risk & biaya SDM',
      badge: 'Live chart',
      icon: BarChart3,
      color: 'bg-stone-800 text-white',
    },
    {
      id: 'ess',
      title: '10. Employee Self-Service',
      desc: 'Ubah kontak terbatas, slip gaji & ajuan mandiri',
      badge: 'ESS',
      icon: UserCheck,
      color: 'bg-rose-600 text-white',
    },
  ];

  const handleSaveContract = (contract: EmployeeContract) => {
    const exists = workspace.contracts.some((c) => c.employeeId === contract.employeeId);
    const contracts = exists
      ? workspace.contracts.map((c) => (c.employeeId === contract.employeeId ? contract : c))
      : [...workspace.contracts, contract];
    void commitWorkspace(
      { ...workspace, contracts },
      {
        idempotencyKey: `contract-${contract.employeeId}-${Date.now()}`,
        entity: 'contract',
        action: 'upsert',
        payloadSummary: `Kontrak ${contract.employeeId}`,
      }
    );
    notify('success', 'Data kontrak disimpan');
  };

  const handleCheckInOut = async (
    record: HrmAttendanceRecord,
    meta: ExtendedAttendanceMeta,
    idempotencyKey: string
  ) => {
    await onSaveAttendance(record);
    await commitWorkspace(
      {
        ...workspace,
        attendanceMeta: { ...workspace.attendanceMeta, [record.id]: meta },
      },
      {
        idempotencyKey,
        entity: 'attendance',
        action: 'upsert',
        payloadSummary: `${record.employeeName} (${meta.verifyStatus})`,
      }
    );
  };

  const handleSubmitLeave = (req: LeaveRequest) => {
    void commitWorkspace(
      { ...workspace, leaveRequests: [req, ...workspace.leaveRequests] },
      {
        idempotencyKey: req.idempotencyKey,
        entity: 'leave',
        action: 'upsert',
        payloadSummary: `${req.type} ${req.employeeName}`,
      }
    );
  };

  const handleUpdateLeave = (req: LeaveRequest) => {
    void commitWorkspace(
      {
        ...workspace,
        leaveRequests: workspace.leaveRequests.map((l) => (l.id === req.id ? req : l)),
      },
      {
        idempotencyKey: `leave-upd-${req.id}-${req.stage}`,
        entity: 'leave',
        action: 'upsert',
        payloadSummary: `${req.id} → ${req.stage}`,
      }
    );
  };

  const handleSubmitClaim = (claim: ReimbursementClaim) => {
    void commitWorkspace(
      { ...workspace, reimbursements: [claim, ...workspace.reimbursements] },
      {
        idempotencyKey: claim.idempotencyKey,
        entity: 'reimbursement',
        action: 'upsert',
        payloadSummary: `Klaim ${claim.employeeName}`,
      }
    );
  };

  const handleUpdateClaim = (claim: ReimbursementClaim) => {
    void commitWorkspace(
      {
        ...workspace,
        reimbursements: workspace.reimbursements.map((r) => (r.id === claim.id ? claim : r)),
      },
      {
        idempotencyKey: `rmb-upd-${claim.id}-${claim.status}`,
        entity: 'reimbursement',
        action: 'upsert',
        payloadSummary: `${claim.id} → ${claim.status}`,
      }
    );
  };

  const handleUpdatePayrollSettings = (next: PayrollSettings) => {
    void commitWorkspace(
      { ...workspace, payrollSettings: next },
      {
        idempotencyKey: `payroll-${next.periodKey}-${next.status}`,
        entity: 'payroll',
        action: 'upsert',
        payloadSummary: `Payroll ${next.periodKey}`,
      }
    );
  };

  const handleSaveOkr = (okr: OkrRecord) => {
    const exists = workspace.okrs.some((o) => o.id === okr.id);
    const okrs = exists
      ? workspace.okrs.map((o) => (o.id === okr.id ? okr : o))
      : [okr, ...workspace.okrs];
    void commitWorkspace({ ...workspace, okrs });
  };

  const handleSaveCandidate = (cand: CandidateRecord) => {
    const exists = workspace.candidates.some((c) => c.id === cand.id);
    const candidates = exists
      ? workspace.candidates.map((c) => (c.id === cand.id ? cand : c))
      : [cand, ...workspace.candidates];
    void commitWorkspace({ ...workspace, candidates });
  };

  const handleToggleOnboarding = (taskId: string) => {
    const onboardingTasks = workspace.onboardingTasks.map((t) =>
      t.id === taskId ? { ...t, completed: !t.completed } : t
    );
    void commitWorkspace({ ...workspace, onboardingTasks });
  };

  const handleAdvanceCourse = (courseId: string, delta: number) => {
    const courses = workspace.courses.map((c) =>
      c.id === courseId ? { ...c, completionPct: Math.min(100, c.completionPct + delta) } : c
    );
    void commitWorkspace({ ...workspace, courses });
  };

  return (
    <div className="space-y-4">
      {/* HRM Hub Top Header + RBAC Role Selector + Offline Queue */}
      <div className="bg-white border border-stone-200/90 rounded-2xl p-4 sm:p-5 shadow-xs flex flex-col xl:flex-row xl:items-center xl:justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          {activeSub !== 'hub' && (
            <button
              type="button"
              onClick={() => setActiveSub('hub')}
              className="w-9 h-9 rounded-xl border border-stone-200 hover:bg-stone-100 flex items-center justify-center shrink-0 cursor-pointer"
              aria-label="Kembali ke HRM Hub"
              title="Kembali ke HRM Hub"
            >
              <ArrowLeft className="w-4 h-4 text-stone-700" />
            </button>
          )}
          <span className="w-10 h-10 rounded-xl bg-indigo-600 text-white flex items-center justify-center shrink-0">
            <Users className="w-5 h-5" />
          </span>
          <div className="min-w-0">
            <h1 className="text-base sm:text-lg font-semibold tracking-tight text-stone-900">
              {activeSub === 'hub'
                ? 'HRM Hub — Human Resource Management'
                : subModuleCards.find((m) => m.id === activeSub)?.title ?? 'HRM'}
            </h1>
            <p className="text-xs text-stone-500">
              {isSignedIn ? 'Firestore Sync Aktif' : 'Mode Preview Lokal'} · Offline-first dengan
              idempotency queue
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {(!isOnline || offlineQueue.length > 0) && (
            <button
              type="button"
              onClick={handleFlushQueue}
              disabled={syncing || !isOnline || !isSignedIn}
              className="h-8 px-3 rounded-lg bg-amber-50 border border-amber-300 text-amber-900 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
            >
              {isOnline ? (
                <RefreshCw className={`w-3.5 h-3.5 ${syncing ? 'animate-spin' : ''}`} />
              ) : (
                <CloudOff className="w-3.5 h-3.5" />
              )}
              {isOnline
                ? `Sync Antrean (${offlineQueue.length})`
                : `Offline (${offlineQueue.length} antrean)`}
            </button>
          )}

          <div className="inline-flex items-center gap-1.5 px-2.5 h-8 rounded-lg border border-indigo-200 bg-indigo-50 text-indigo-800 text-xs">
            <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
            <span className="font-medium">RBAC:</span>
            <select
              value={role}
              onChange={(e) => setRole(e.target.value as HrmRole)}
              aria-label="Pilih role RBAC HRM"
              className="bg-transparent font-semibold focus:outline-none cursor-pointer"
            >
              <option value="Admin">Admin</option>
              <option value="HR">HR</option>
              <option value="Manager">Manager</option>
              <option value="Employee">Employee</option>
            </select>
          </div>
        </div>
      </div>

      {/* KPI Summary Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="bg-white border border-stone-200/90 rounded-2xl p-4 shadow-xs">
          <p className="text-xs text-stone-500">Total Karyawan</p>
          <p className="text-2xl font-semibold font-mono tabular-nums text-stone-900 mt-1">
            {kpis.totalEmployees}
          </p>
        </div>
        <div className="bg-white border border-stone-200/90 rounded-2xl p-4 shadow-xs">
          <p className="text-xs text-stone-500">Hadir Hari Ini</p>
          <p className="text-2xl font-semibold font-mono tabular-nums text-emerald-700 mt-1">
            {kpis.presentToday}
          </p>
        </div>
        <div className="bg-white border border-stone-200/90 rounded-2xl p-4 shadow-xs">
          <p className="text-xs text-stone-500">Cuti / Reimbursement Pending</p>
          <p className="text-2xl font-semibold font-mono tabular-nums text-amber-600 mt-1">
            {kpis.pendingLeaves + kpis.pendingReimb}
          </p>
          <p className="text-[11px] text-stone-400">
            {kpis.pendingLeaves} cuti · {kpis.pendingReimb} klaim
          </p>
        </div>
        <div className="bg-white border border-stone-200/90 rounded-2xl p-4 shadow-xs">
          <p className="text-xs text-stone-500">Status Payroll ({workspace.payrollSettings.periodKey})</p>
          <p className="text-2xl font-semibold text-indigo-700 mt-1">{kpis.payrollStatus}</p>
        </div>
      </div>

      {/* Main Hub Launcher Grid vs Sub-Module Content */}
      {activeSub === 'hub' ? (
        <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-3">
          {subModuleCards.map((mod) => {
            const Icon = mod.icon;
            const allowed = canAccessSubModule(role, mod.id);
            return (
              <button
                key={mod.id}
                type="button"
                disabled={!allowed}
                onClick={() => setActiveSub(mod.id)}
                className={`text-left p-4 rounded-2xl border bg-white shadow-xs transition-all flex flex-col justify-between gap-3 ${
                  allowed
                    ? 'border-stone-200/90 hover:border-indigo-400 hover:shadow-sm cursor-pointer'
                    : 'border-stone-200/60 opacity-45 cursor-not-allowed'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span
                    className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${mod.color}`}
                  >
                    <Icon className="w-4.5 h-4.5" />
                  </span>
                  <span className="text-[10px] font-mono font-semibold px-2 py-0.5 rounded bg-stone-100 text-stone-700">
                    {allowed ? mod.badge : 'Terkunci'}
                  </span>
                </div>
                <div>
                  <h2 className="text-xs font-semibold text-stone-900">{mod.title}</h2>
                  <p className="text-[11px] text-stone-500 mt-1 leading-snug">{mod.desc}</p>
                </div>
                <div className="pt-2 border-t border-stone-100 flex items-center justify-between text-[11px] font-medium text-indigo-700">
                  <span>{allowed ? 'Buka Modul' : `Akses terbatas (${role})`}</span>
                  <ArrowUpRight className="w-3.5 h-3.5" />
                </div>
              </button>
            );
          })}
        </section>
      ) : (
        <>
          {/* Compact Sub-Module Switcher Strip */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 wms-scroll">
            <button
              type="button"
              onClick={() => setActiveSub('hub')}
              className="px-3 py-1.5 text-xs font-semibold rounded-lg border border-stone-200 bg-white text-stone-700 hover:bg-stone-50 whitespace-nowrap shrink-0 cursor-pointer"
            >
              Semua Modul HRM
            </button>
            {subModuleCards
              .filter((m) => canAccessSubModule(role, m.id))
              .map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setActiveSub(m.id)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-lg whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                    activeSub === m.id
                      ? 'bg-indigo-600 text-white font-semibold'
                      : 'bg-white border border-stone-200 text-stone-600 hover:text-stone-900'
                  }`}
                >
                  {m.title}
                </button>
              ))}
          </div>

          {activeSub === 'core-hr' && (
            <CoreHrSubModule
              role={role}
              employees={employees}
              contracts={workspace.contracts}
              onSaveEmployee={onSaveEmployee}
              onDeleteEmployee={onDeleteEmployee}
              onSaveContract={handleSaveContract}
            />
          )}

          {activeSub === 'attendance' && (
            <AttendanceSubModule
              activeEmployee={activeEmployee}
              employees={employees}
              attendance={attendance}
              attendanceMeta={workspace.attendanceMeta}
              onCheckInOut={handleCheckInOut}
            />
          )}

          {activeSub === 'leave' && (
            <LeaveSubModule
              role={role}
              employees={employees}
              contracts={workspace.contracts}
              leaveRequests={workspace.leaveRequests}
              onSubmitLeave={handleSubmitLeave}
              onUpdateLeave={handleUpdateLeave}
              onNotify={notify}
            />
          )}

          {activeSub === 'payroll' && (
            <PayrollSubModule
              role={role}
              activeEmployeeId={activeEmployee?.id ?? ''}
              employees={employees}
              contracts={workspace.contracts}
              attendanceMeta={workspace.attendanceMeta}
              leaveRequests={workspace.leaveRequests}
              settings={workspace.payrollSettings}
              onUpdateSettings={handleUpdatePayrollSettings}
              onNotify={notify}
            />
          )}

          {activeSub === 'reimbursement' && (
            <ReimbursementSubModule
              role={role}
              employees={employees}
              claims={workspace.reimbursements}
              onSubmitClaim={handleSubmitClaim}
              onUpdateClaim={handleUpdateClaim}
              onNotify={notify}
            />
          )}

          {activeSub === 'performance' && (
            <PerformanceSubModule
              role={role}
              employees={employees}
              okrs={workspace.okrs}
              onSaveOkr={handleSaveOkr}
            />
          )}

          {activeSub === 'recruitment' && (
            <RecruitmentSubModule
              jobs={workspace.jobs}
              candidates={workspace.candidates}
              onboardingTasks={workspace.onboardingTasks}
              onSaveCandidate={handleSaveCandidate}
              onToggleOnboarding={handleToggleOnboarding}
            />
          )}

          {activeSub === 'learning' && (
            <LearningSubModule
              courses={workspace.courses}
              onAdvanceCourse={handleAdvanceCourse}
            />
          )}

          {activeSub === 'analytics' && (
            <AnalyticsSubModule
              employees={employees}
              attendance={attendance}
              contracts={workspace.contracts}
            />
          )}

          {activeSub === 'ess' && activeEmployee && (
            <SelfServiceSubModule
              activeEmployee={activeEmployee}
              contract={workspace.contracts.find((c) => c.employeeId === activeEmployee.id)}
              onUpdateContact={(next) => {
                const existing = workspace.contracts.find(
                  (c) => c.employeeId === activeEmployee.id
                );
                if (!existing) return;
                handleSaveContract({ ...existing, ...next });
              }}
              onOpenSubModule={(sub) => setActiveSub(sub)}
            />
          )}
        </>
      )}
    </div>
  );
}
