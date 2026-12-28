import { useRef, useState } from 'react';
import {
  AlertTriangle,
  Camera,
  CheckCircle2,
  Clock,
  LogIn,
  LogOut,
  MapPin,
  ShieldCheck,
} from 'lucide-react';
import { compressImageForFirestore } from '../../../lib/imageUtils';
import { AttendanceVerifyStatus, ExtendedAttendanceMeta } from '../../../modules/hrm/domain/types';
import { HrmAttendanceRecord, HrmEmployee } from '../../../types/wms';

interface AttendanceSubModuleProps {
  activeEmployee: HrmEmployee | null;
  employees: HrmEmployee[];
  attendance: HrmAttendanceRecord[];
  attendanceMeta: Record<string, ExtendedAttendanceMeta>;
  onCheckInOut: (
    record: HrmAttendanceRecord,
    meta: ExtendedAttendanceMeta,
    idempotencyKey: string
  ) => Promise<void>;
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

export function AttendanceSubModule({
  activeEmployee,
  employees,
  attendance,
  attendanceMeta,
  onCheckInOut,
}: AttendanceSubModuleProps) {
  const [selectedEmpId, setSelectedEmpId] = useState(activeEmployee?.id ?? employees[0]?.id ?? '');
  const [gpsStatus, setGpsStatus] = useState<{
    lat: number | null;
    lng: number | null;
    accuracy: number | null;
    verify: AttendanceVerifyStatus;
    note: string;
  }>({ lat: null, lng: null, accuracy: null, verify: 'No GPS', note: 'Belum mengambil lokasi GPS.' });
  const [selfieUrl, setSelfieUrl] = useState('');
  const [overtimeHours, setOvertimeHours] = useState(0);
  const [busy, setBusy] = useState(false);
  const fileRef = useRef<HTMLInputElement | null>(null);

  const todayKey = getTodayKey();
  const targetEmp = employees.find((e) => e.id === selectedEmpId) ?? activeEmployee ?? employees[0];
  const existingToday = targetEmp
    ? attendance.find((a) => a.employeeId === targetEmp.id && a.dateKey === todayKey)
    : undefined;

  const handleCaptureGps = () => {
    if (!navigator.geolocation) {
      setGpsStatus({
        lat: null,
        lng: null,
        accuracy: null,
        verify: 'No GPS',
        note: 'Browser tidak mendukung Geolocation.',
      });
      return;
    }

    setGpsStatus((prev) => ({ ...prev, note: 'Mengambil koordinat GPS...' }));
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const { latitude, longitude, accuracy } = pos.coords;
        // Simple mock-location / spoof heuristic for browser client
        const isSuspicious = accuracy > 5000 || accuracy === 0 || (latitude === 0 && longitude === 0);
        setGpsStatus({
          lat: Number(latitude.toFixed(6)),
          lng: Number(longitude.toFixed(6)),
          accuracy: Math.round(accuracy),
          verify: isSuspicious ? 'Mock Suspected' : 'Verified',
          note: isSuspicious
            ? `Akurasi mencurigakan (${Math.round(accuracy)}m) — ditandai untuk tinjauan HR.`
            : `Lokasi terverifikasi (±${Math.round(accuracy)}m).`,
        });
      },
      (err) => {
        setGpsStatus({
          lat: null,
          lng: null,
          accuracy: null,
          verify: 'No GPS',
          note: `Izin lokasi ditolak / gagal: ${err.message}`,
        });
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  const handleSelfieUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const encoded = await compressImageForFirestore(file, 65000, 360);
      setSelfieUrl(encoded.dataUrl);
    } catch {
      // keep previous preview
    }
  };

  const submitPunch = async (kind: 'in' | 'out') => {
    if (!targetEmp || busy) return;
    setBusy(true);
    try {
      const nowTime = getNowTime();
      const id = existingToday?.id ?? `ATT-${todayKey}-${targetEmp.hrmid}`;
      const record: HrmAttendanceRecord = {
        id,
        orgId: 'pt-stn',
        employeeId: targetEmp.id,
        hrmid: targetEmp.hrmid,
        employeeName: targetEmp.fullName,
        department: targetEmp.department,
        dateKey: todayKey,
        checkInTime: kind === 'in' ? existingToday?.checkInTime || nowTime : existingToday?.checkInTime || nowTime,
        checkOutTime: kind === 'out' ? nowTime : existingToday?.checkOutTime || '',
        status: existingToday?.status === 'Late' ? 'Late' : nowTime > '08:15' && kind === 'in' ? 'Late' : 'Present',
        createdBy: existingToday?.createdBy || 'local',
        updatedAt: new Date().toISOString(),
      };
      const meta: ExtendedAttendanceMeta = {
        attendanceId: id,
        latitude: gpsStatus.lat ?? attendanceMeta[id]?.latitude ?? null,
        longitude: gpsStatus.lng ?? attendanceMeta[id]?.longitude ?? null,
        accuracyMeters: gpsStatus.accuracy ?? attendanceMeta[id]?.accuracyMeters ?? null,
        selfieDataUrl: selfieUrl || attendanceMeta[id]?.selfieDataUrl || '',
        verifyStatus: gpsStatus.lat !== null ? gpsStatus.verify : attendanceMeta[id]?.verifyStatus ?? 'No GPS',
        overtimeHours: Math.max(0, Number(overtimeHours) || 0),
        deviceNote: gpsStatus.note,
      };
      await onCheckInOut(record, meta, `att-${id}-${kind}-${todayKey}`);
    } finally {
      setBusy(false);
    }
  };

  const totalOvertime = Object.values(attendanceMeta).reduce(
    (sum, m) => sum + (m.overtimeHours || 0),
    0
  );

  return (
    <div className="space-y-4">
      {/* Live Check-In / Check-Out Guard Panel */}
      <div className="bg-white border border-stone-200/90 rounded-2xl p-4 sm:p-5 shadow-xs grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-7 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-semibold text-stone-900">
                Presensi Harian (GPS + Mock Guard + Selfie)
              </h3>
              <p className="text-xs text-stone-500">
                Tanggal {todayKey} · Rekap lembur tercatat:{' '}
                <strong className="font-mono text-stone-800">{totalOvertime} jam</strong>
              </p>
            </div>
            <select
              value={targetEmp?.id ?? ''}
              onChange={(e) => setSelectedEmpId(e.target.value)}
              className="h-8 px-2.5 text-xs border border-stone-200 rounded-lg bg-stone-50 font-medium"
              aria-label="Pilih karyawan untuk presensi"
            >
              {employees.map((e) => (
                <option key={e.id} value={e.id}>
                  {e.fullName} ({e.shift})
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            <div className="p-3 rounded-xl border border-stone-200 bg-stone-50/70 space-y-2">
              <div className="flex items-center justify-between">
                <span className="font-semibold text-stone-700 inline-flex items-center gap-1.5">
                  <MapPin className="w-3.5 h-3.5 text-indigo-600" />
                  Validasi Lokasi GPS
                </span>
                <span
                  className={`px-2 py-0.5 text-[10px] font-semibold rounded border ${
                    gpsStatus.verify === 'Verified'
                      ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                      : gpsStatus.verify === 'Mock Suspected'
                      ? 'bg-red-50 text-red-700 border-red-200'
                      : 'bg-stone-100 text-stone-600 border-stone-200'
                  }`}
                >
                  {gpsStatus.verify}
                </span>
              </div>
              <p className="text-[11px] text-stone-600 leading-snug">{gpsStatus.note}</p>
              {gpsStatus.lat !== null && (
                <p className="font-mono text-[11px] text-stone-700">
                  {gpsStatus.lat}, {gpsStatus.lng} (±{gpsStatus.accuracy}m)
                </p>
              )}
              <button
                type="button"
                onClick={handleCaptureGps}
                className="h-8 px-3 rounded-lg bg-white border border-stone-300 hover:bg-stone-100 text-stone-800 text-xs font-semibold cursor-pointer"
              >
                Ambil Koordinat GPS
              </button>
            </div>

            <div className="p-3 rounded-xl border border-stone-200 bg-stone-50/70 space-y-2">
              <span className="font-semibold text-stone-700 inline-flex items-center gap-1.5">
                <Camera className="w-3.5 h-3.5 text-indigo-600" />
                Verifikasi Selfie / Wajah
              </span>
              <input
                ref={fileRef}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                capture="user"
                className="hidden"
                onChange={handleSelfieUpload}
              />
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-lg border border-stone-200 bg-white overflow-hidden flex items-center justify-center shrink-0">
                  {selfieUrl ? (
                    <img src={selfieUrl} alt="Selfie" className="w-full h-full object-cover" />
                  ) : (
                    <Camera className="w-4 h-4 text-stone-400" />
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => fileRef.current?.click()}
                  className="h-8 px-3 rounded-lg bg-white border border-stone-300 hover:bg-stone-100 text-stone-800 text-xs font-semibold cursor-pointer"
                >
                  {selfieUrl ? 'Ganti Selfie' : 'Ambil Selfie'}
                </button>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-1">
            <label className="inline-flex items-center gap-2 text-xs text-stone-600">
              <span>Lembur (jam):</span>
              <input
                type="number"
                min={0}
                max={12}
                value={overtimeHours}
                onChange={(e) => setOvertimeHours(Number(e.target.value))}
                className="w-16 h-8 px-2 border border-stone-200 rounded-lg font-mono text-stone-900"
              />
            </label>
            <button
              type="button"
              disabled={busy || !targetEmp}
              onClick={() => submitPunch('in')}
              className="h-9 px-4 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
            >
              <LogIn className="w-3.5 h-3.5" />
              Check In
            </button>
            <button
              type="button"
              disabled={busy || !targetEmp || !existingToday}
              onClick={() => submitPunch('out')}
              className="h-9 px-4 rounded-lg bg-stone-900 hover:bg-stone-800 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-40"
            >
              <LogOut className="w-3.5 h-3.5" />
              Check Out
            </button>
          </div>
        </div>

        <div className="lg:col-span-5 bg-stone-50/80 border border-stone-200 rounded-xl p-4 flex flex-col justify-between gap-3">
          <div>
            <p className="text-xs font-semibold text-stone-900">Jadwal &amp; Status Hari Ini</p>
            <p className="text-[11px] text-stone-500 mt-0.5">
              {targetEmp?.fullName} · {targetEmp?.shift} · {targetEmp?.department}
            </p>
          </div>
          <div className="grid grid-cols-2 gap-2 text-xs">
            <div className="p-2.5 rounded-lg bg-white border border-stone-200">
              <span className="text-[11px] text-stone-500 block">Jam Masuk</span>
              <span className="font-mono font-semibold text-stone-900">
                {existingToday?.checkInTime || '—'}
              </span>
            </div>
            <div className="p-2.5 rounded-lg bg-white border border-stone-200">
              <span className="text-[11px] text-stone-500 block">Jam Pulang</span>
              <span className="font-mono font-semibold text-stone-900">
                {existingToday?.checkOutTime || '—'}
              </span>
            </div>
          </div>
          <div className="text-[11px] text-stone-600 flex items-center gap-1.5">
            <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>
              Setiap mutasi presensi menggunakan <strong>idempotencyKey</strong> agar aman saat
              offline.
            </span>
          </div>
        </div>
      </div>

      {/* Attendance Log Table */}
      <div className="bg-white border border-stone-200/90 rounded-2xl shadow-xs overflow-x-auto">
        <div className="px-4 py-3 border-b border-stone-200/80 flex items-center gap-2">
          <Clock className="w-4 h-4 text-indigo-600" />
          <h3 className="text-xs font-semibold text-stone-900">
            Log Kehadiran &amp; Lembur ({attendance.length})
          </h3>
        </div>
        <table className="w-full text-xs text-left">
          <thead className="bg-stone-50 text-stone-600 border-b border-stone-200/80">
            <tr>
              <th className="py-2.5 px-4 font-semibold">Tanggal</th>
              <th className="py-2.5 px-4 font-semibold">Karyawan</th>
              <th className="py-2.5 px-4 font-semibold">Masuk / Pulang</th>
              <th className="py-2.5 px-4 font-semibold">Status</th>
              <th className="py-2.5 px-4 font-semibold">GPS Guard</th>
              <th className="py-2.5 px-4 font-semibold text-right">Lembur</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-stone-100">
            {attendance.map((rec) => {
              const meta = attendanceMeta[rec.id];
              return (
                <tr key={rec.id} className="hover:bg-stone-50/70">
                  <td className="py-2.5 px-4 font-mono tabular-nums whitespace-nowrap">
                    {rec.dateKey}
                  </td>
                  <td className="py-2.5 px-4 whitespace-nowrap">
                    <span className="font-semibold text-stone-900">{rec.employeeName}</span>
                    <span className="block text-[10px] text-stone-500">{rec.department}</span>
                  </td>
                  <td className="py-2.5 px-4 font-mono tabular-nums whitespace-nowrap">
                    {rec.checkInTime || '—'} / {rec.checkOutTime || '—'}
                  </td>
                  <td className="py-2.5 px-4 whitespace-nowrap">
                    <span
                      className={`px-2 py-0.5 text-[11px] font-semibold rounded border ${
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
                  <td className="py-2.5 px-4 whitespace-nowrap">
                    {meta?.verifyStatus === 'Verified' ? (
                      <span className="inline-flex items-center gap-1 text-[11px] text-emerald-700 font-medium">
                        <CheckCircle2 className="w-3.5 h-3.5" /> Verified
                      </span>
                    ) : meta?.verifyStatus === 'Mock Suspected' ? (
                      <span className="inline-flex items-center gap-1 text-[11px] text-red-700 font-medium">
                        <AlertTriangle className="w-3.5 h-3.5" /> Mock Guard
                      </span>
                    ) : (
                      <span className="text-[11px] text-stone-400">—</span>
                    )}
                  </td>
                  <td className="py-2.5 px-4 font-mono tabular-nums text-right whitespace-nowrap">
                    {meta?.overtimeHours ? `${meta.overtimeHours} jam` : '—'}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
