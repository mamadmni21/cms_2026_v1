import { useRef, useState } from 'react';
import { Check, ImagePlus, Plus, Receipt, X } from 'lucide-react';
import { compressImageForFirestore } from '../../../lib/imageUtils';
import { transitionReimbursementStatus } from '../../../modules/hrm/domain/approvalWorkflow';
import { formatIdr } from '../../../modules/hrm/domain/payrollCalculator';
import { getHrmPermissions } from '../../../modules/hrm/domain/rbac';
import {
  HrmRole,
  ReimbursementCategory,
  ReimbursementClaim,
  ReimbursementStatus,
} from '../../../modules/hrm/domain/types';
import { HrmEmployee } from '../../../types/wms';

interface ReimbursementSubModuleProps {
  role: HrmRole;
  employees: HrmEmployee[];
  claims: ReimbursementClaim[];
  onSubmitClaim: (claim: ReimbursementClaim) => void;
  onUpdateClaim: (claim: ReimbursementClaim) => void;
  onNotify: (type: 'success' | 'warning' | 'error', title: string, desc?: string) => void;
}

export function ReimbursementSubModule({
  role,
  employees,
  claims,
  onSubmitClaim,
  onUpdateClaim,
  onNotify,
}: ReimbursementSubModuleProps) {
  const perms = getHrmPermissions(role);
  const [employeeId, setEmployeeId] = useState(employees[0]?.id ?? '');
  const [category, setCategory] = useState<ReimbursementCategory>('Transportasi');
  const [amountIdr, setAmountIdr] = useState('250000');
  const [claimDate, setClaimDate] = useState(new Date().toISOString().slice(0, 10));
  const [description, setDescription] = useState('');
  const [receiptDataUrl, setReceiptDataUrl] = useState('');
  const [previewImg, setPreviewImg] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const fileRef = useRef<HTMLInputElement | null>(null);

  const selectedEmp = employees.find((e) => e.id === employeeId) ?? employees[0];

  const handleReceipt = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const encoded = await compressImageForFirestore(file, 75_000, 480);
      setReceiptDataUrl(encoded.dataUrl);
      onNotify('success', 'Bukti foto terlampir', `${Math.round(encoded.sizeBytes / 1024)} KB`);
    } catch (err) {
      onNotify('error', 'Gagal memproses gambar', err instanceof Error ? err.message : undefined);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedEmp || submitting || !description.trim()) return;
    setSubmitting(true);
    try {
      const nowIso = new Date().toISOString();
      onSubmitClaim({
        id: `RMB-${Date.now().toString(36).toUpperCase()}`,
        idempotencyKey: `rmb-${selectedEmp.id}-${claimDate}-${amountIdr}`,
        employeeId: selectedEmp.id,
        employeeName: selectedEmp.fullName,
        department: selectedEmp.department,
        category,
        amountIdr: Math.max(1000, Number(amountIdr) || 0),
        claimDate,
        description: description.trim(),
        receiptDataUrl,
        status: 'Pending',
        reviewerNote: '',
        createdAt: nowIso,
        updatedAt: nowIso,
      });
      setDescription('');
      setReceiptDataUrl('');
      onNotify('success', 'Klaim reimbursement terkirim', 'Menunggu verifikasi Manager / HR.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleTransition = (claim: ReimbursementClaim, target: ReimbursementStatus) => {
    const res = transitionReimbursementStatus(claim, role, target, `Diproses oleh ${role}`);
    if (!res.ok || !res.next) {
      onNotify('error', 'Aksi ditolak RBAC', res.error);
      return;
    }
    onUpdateClaim(res.next);
    onNotify('success', 'Status klaim diperbarui', `${claim.id} → ${res.next.status}`);
  };

  const statusTone = (status: ReimbursementStatus) => {
    if (status === 'Paid') return 'bg-emerald-50 text-emerald-700 border-emerald-200';
    if (status === 'Approved') return 'bg-sky-50 text-sky-700 border-sky-200';
    if (status === 'Rejected') return 'bg-red-50 text-red-700 border-red-200';
    return 'bg-amber-50 text-amber-800 border-amber-200';
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
      <form
        onSubmit={handleSubmit}
        className="lg:col-span-4 bg-white border border-stone-200/90 rounded-2xl p-4 sm:p-5 shadow-xs space-y-3 h-fit"
      >
        <div className="flex items-center gap-2 pb-2 border-b border-stone-100">
          <Receipt className="w-4 h-4 text-indigo-600" />
          <h3 className="text-sm font-semibold text-stone-900">Ajukan Reimbursement</h3>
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
                {e.fullName}
              </option>
            ))}
          </select>
        </label>

        <div className="grid grid-cols-2 gap-2 text-xs">
          <label className="block space-y-1">
            <span className="font-medium text-stone-700">Kategori</span>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value as ReimbursementCategory)}
              className="w-full h-9 px-2 border border-stone-200 rounded-lg bg-white"
            >
              <option value="Transportasi">Transportasi</option>
              <option value="Perjalanan Dinas">Perjalanan Dinas</option>
              <option value="Kesehatan">Kesehatan</option>
              <option value="Operasional">Operasional</option>
              <option value="Makan Lembur">Makan Lembur</option>
            </select>
          </label>
          <label className="block space-y-1">
            <span className="font-medium text-stone-700">Tanggal</span>
            <input
              type="date"
              value={claimDate}
              onChange={(e) => setClaimDate(e.target.value)}
              className="w-full h-9 px-2 border border-stone-200 rounded-lg font-mono"
            />
          </label>
        </div>

        <label className="block space-y-1 text-xs">
          <span className="font-medium text-stone-700">Nominal (IDR)</span>
          <input
            type="number"
            min={1000}
            required
            value={amountIdr}
            onChange={(e) => setAmountIdr(e.target.value)}
            className="w-full h-9 px-3 border border-stone-200 rounded-lg font-mono"
          />
        </label>

        <label className="block space-y-1 text-xs">
          <span className="font-medium text-stone-700">Deskripsi</span>
          <textarea
            required
            rows={2}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Detail keperluan dan nomor struk..."
            className="w-full p-2.5 border border-stone-200 rounded-lg"
          />
        </label>

        <div>
          <input
            ref={fileRef}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            className="hidden"
            onChange={handleReceipt}
          />
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            className="w-full h-9 rounded-lg border border-dashed border-stone-300 bg-stone-50 hover:bg-stone-100 text-xs font-medium text-stone-700 inline-flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <ImagePlus className="w-4 h-4 text-indigo-600" />
            {receiptDataUrl ? 'Ganti Bukti Foto Struk' : 'Upload Bukti Foto Struk'}
          </button>
          {receiptDataUrl && (
            <img
              src={receiptDataUrl}
              alt="Preview struk"
              className="mt-2 h-24 w-full object-cover rounded-lg border border-stone-200"
            />
          )}
        </div>

        <button
          type="submit"
          disabled={submitting}
          className="w-full h-9 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          Kirim Klaim
        </button>
      </form>

      <div className="lg:col-span-8 space-y-3">
        {claims.map((claim) => (
          <article
            key={claim.id}
            className="bg-white border border-stone-200/90 rounded-2xl p-4 shadow-xs flex flex-col sm:flex-row sm:items-start justify-between gap-3"
          >
            <div className="space-y-1.5 min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-mono text-xs font-bold text-stone-900">{claim.id}</span>
                <span className="text-xs font-semibold text-stone-800">{claim.employeeName}</span>
                <span className="text-[11px] px-2 py-0.5 rounded bg-stone-100 text-stone-600">
                  {claim.category}
                </span>
                <span
                  className={`px-2 py-0.5 text-[11px] font-semibold rounded border ${statusTone(
                    claim.status
                  )}`}
                >
                  {claim.status}
                </span>
              </div>
              <p className="text-base font-bold font-mono text-stone-900">
                {formatIdr(claim.amountIdr)}
              </p>
              <p className="text-xs text-stone-600">{claim.description}</p>
              <p className="text-[11px] font-mono text-stone-400">
                Tanggal klaim: {claim.claimDate} · {claim.department}
              </p>
              {perms.canApproveReimbursement &&
                claim.status !== 'Paid' &&
                claim.status !== 'Rejected' && (
                  <div className="pt-2 flex flex-wrap gap-2">
                    {claim.status === 'Pending' && (
                      <button
                        type="button"
                        onClick={() => handleTransition(claim, 'Approved')}
                        className="h-7 px-3 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer"
                      >
                        <Check className="w-3 h-3" />
                        Approve
                      </button>
                    )}
                    {claim.status === 'Approved' && (role === 'HR' || role === 'Admin') && (
                      <button
                        type="button"
                        onClick={() => handleTransition(claim, 'Paid')}
                        className="h-7 px-3 rounded-lg bg-stone-900 hover:bg-stone-800 text-white text-[11px] font-semibold cursor-pointer"
                      >
                        Tandai Dibayar (Paid)
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => handleTransition(claim, 'Rejected')}
                      className="h-7 px-3 rounded-lg bg-red-50 hover:bg-red-100 text-red-700 border border-red-200 text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer"
                    >
                      <X className="w-3 h-3" />
                      Reject
                    </button>
                  </div>
                )}
            </div>

            {claim.receiptDataUrl && (
              <button
                type="button"
                onClick={() => setPreviewImg(claim.receiptDataUrl)}
                className="w-20 h-20 rounded-xl overflow-hidden border border-stone-200 shrink-0 cursor-pointer"
                title="Lihat bukti foto"
              >
                <img
                  src={claim.receiptDataUrl}
                  alt="Bukti struk"
                  className="w-full h-full object-cover"
                />
              </button>
            )}
          </article>
        ))}
      </div>

      {previewImg && (
        <div
          className="fixed inset-0 z-50 bg-stone-900/70 flex items-center justify-center p-4"
          onClick={() => setPreviewImg(null)}
        >
          <img
            src={previewImg}
            alt="Bukti reimbursement"
            className="max-h-[85vh] max-w-full rounded-xl shadow-2xl border border-white/20"
          />
        </div>
      )}
    </div>
  );
}
