import { useState } from 'react';
import { Calendar, Receipt, Save, UserCheck, Wallet } from 'lucide-react';
import { formatIdr } from '../../../modules/hrm/domain/payrollCalculator';
import { EmployeeContract, HrmSubModule } from '../../../modules/hrm/domain/types';
import { HrmEmployee } from '../../../types/wms';

interface SelfServiceSubModuleProps {
  activeEmployee: HrmEmployee | null;
  contract: EmployeeContract | undefined;
  onUpdateContact: (next: {
    phone: string;
    emergencyContact: string;
    bankName: string;
    bankAccount: string;
  }) => void;
  onOpenSubModule: (sub: HrmSubModule) => void;
}

export function SelfServiceSubModule({
  activeEmployee,
  contract,
  onUpdateContact,
  onOpenSubModule,
}: SelfServiceSubModuleProps) {
  const [phone, setPhone] = useState(contract?.phone ?? '');
  const [emergencyContact, setEmergencyContact] = useState(contract?.emergencyContact ?? '');
  const [bankName, setBankName] = useState(contract?.bankName ?? 'BCA');
  const [bankAccount, setBankAccount] = useState(contract?.bankAccount ?? '');

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    onUpdateContact({
      phone: phone.trim(),
      emergencyContact: emergencyContact.trim(),
      bankName: bankName.trim(),
      bankAccount: bankAccount.trim(),
    });
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
      <div className="lg:col-span-7 bg-white border border-stone-200/90 rounded-2xl p-5 shadow-xs space-y-4">
        <div className="flex items-center gap-3 pb-3 border-b border-stone-100">
          <span className="w-10 h-10 rounded-xl bg-indigo-600 text-white flex items-center justify-center">
            <UserCheck className="w-5 h-5" />
          </span>
          <div>
            <h3 className="text-sm font-semibold text-stone-900">
              Employee Self-Service (ESS)
            </h3>
            <p className="text-xs text-stone-500">
              {activeEmployee?.fullName ?? 'Karyawan'} · {activeEmployee?.hrmid} ·{' '}
              {activeEmployee?.department}
            </p>
          </div>
        </div>

        <form onSubmit={handleSave} className="space-y-3 text-xs">
          <p className="text-[11px] text-stone-500">
            Data terbatas yang dapat diubah mandiri (gaji pokok, kontrak, dan jabatan dikunci oleh
            HR):
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label className="block space-y-1">
              <span className="font-medium text-stone-700">Nomor Telepon</span>
              <input
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="w-full h-9 px-3 border border-stone-200 rounded-lg font-mono"
              />
            </label>
            <label className="block space-y-1">
              <span className="font-medium text-stone-700">Kontak Darurat</span>
              <input
                value={emergencyContact}
                onChange={(e) => setEmergencyContact(e.target.value)}
                className="w-full h-9 px-3 border border-stone-200 rounded-lg font-mono"
              />
            </label>
            <label className="block space-y-1">
              <span className="font-medium text-stone-700">Nama Bank</span>
              <input
                value={bankName}
                onChange={(e) => setBankName(e.target.value)}
                className="w-full h-9 px-3 border border-stone-200 rounded-lg"
              />
            </label>
            <label className="block space-y-1">
              <span className="font-medium text-stone-700">Nomor Rekening</span>
              <input
                value={bankAccount}
                onChange={(e) => setBankAccount(e.target.value)}
                className="w-full h-9 px-3 border border-stone-200 rounded-lg font-mono"
              />
            </label>
          </div>
          <button
            type="submit"
            className="h-9 px-4 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white font-semibold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Save className="w-3.5 h-3.5" />
            Simpan Perubahan Pribadi
          </button>
        </form>
      </div>

      <div className="lg:col-span-5 space-y-3">
        <div className="bg-white border border-stone-200/90 rounded-2xl p-4 shadow-xs space-y-2">
          <p className="text-xs font-semibold text-stone-900">Ringkasan Hak &amp; Kompensasi</p>
          <div className="flex justify-between text-xs">
            <span className="text-stone-500">Status Kontrak</span>
            <span className="font-mono font-semibold">{contract?.contractType ?? 'PKWTT'}</span>
          </div>
          <div className="flex justify-between text-xs">
            <span className="text-stone-500">Saldo Cuti Tahunan</span>
            <span className="font-mono font-semibold text-indigo-700">
              {contract?.annualLeaveBalance ?? 12} hari
            </span>
          </div>
          <div className="flex justify-between text-xs">
            <span className="text-stone-500">Gaji Pokok Terdaftar</span>
            <span className="font-mono font-semibold text-emerald-700">
              {formatIdr(contract?.baseSalaryIdr ?? 5_500_000)}
            </span>
          </div>
        </div>

        <div className="bg-white border border-stone-200/90 rounded-2xl p-4 shadow-xs space-y-2">
          <p className="text-xs font-semibold text-stone-900 mb-2">Aksi Mandiri Cepat</p>
          <button
            type="button"
            onClick={() => onOpenSubModule('leave')}
            className="w-full h-9 px-3 rounded-lg border border-stone-200 hover:bg-stone-50 text-xs font-medium text-stone-800 flex items-center gap-2 cursor-pointer"
          >
            <Calendar className="w-4 h-4 text-indigo-600" />
            Ajukan Cuti / Lembur
          </button>
          <button
            type="button"
            onClick={() => onOpenSubModule('reimbursement')}
            className="w-full h-9 px-3 rounded-lg border border-stone-200 hover:bg-stone-50 text-xs font-medium text-stone-800 flex items-center gap-2 cursor-pointer"
          >
            <Receipt className="w-4 h-4 text-amber-600" />
            Ajukan Klaim Reimbursement
          </button>
          <button
            type="button"
            onClick={() => onOpenSubModule('payroll')}
            className="w-full h-9 px-3 rounded-lg border border-stone-200 hover:bg-stone-50 text-xs font-medium text-stone-800 flex items-center gap-2 cursor-pointer"
          >
            <Wallet className="w-4 h-4 text-emerald-600" />
            Lihat &amp; Cetak Slip Gaji Digital
          </button>
        </div>
      </div>
    </div>
  );
}
