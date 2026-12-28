import React, { useMemo, useRef, useState } from 'react';
import { Download, Eye, Paperclip, Search, Upload, X } from 'lucide-react';
import { MaterialRequest, RequestStatus } from '../types/wms';
import { formatBytes } from '../lib/imageUtils';

interface HistoryTabProps {
  requests: MaterialRequest[];
  isAdmin: boolean;
  isSignedIn: boolean;
  onLoadRequestDetails: (requestId: string) => Promise<void>;
  onUpdateStatus: (requestId: string, status: RequestStatus, notes: string) => Promise<void>;
  onUploadAttachment: (requestId: string, file: File) => Promise<void>;
}

const STATUS_OPTIONS: Array<'ALL' | RequestStatus> = [
  'ALL',
  'Pending',
  'Approved',
  'Issued',
  'Rejected',
];

const statusTextStyle = (status: RequestStatus) => {
  switch (status) {
    case 'Approved':
      return 'text-teal-800 bg-teal-50 border-teal-200';
    case 'Issued':
      return 'text-emerald-800 bg-emerald-50 border-emerald-200';
    case 'Rejected':
      return 'text-red-800 bg-red-50 border-red-200';
    default:
      return 'text-amber-800 bg-amber-50 border-amber-200';
  }
};

export function HistoryTab({
  requests,
  isAdmin,
  isSignedIn,
  onLoadRequestDetails,
  onUpdateStatus,
  onUploadAttachment,
}: HistoryTabProps) {
  const [searchId, setSearchId] = useState('');
  const [statusFilter, setStatusFilter] = useState<'ALL' | RequestStatus>('ALL');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [loadingDetails, setLoadingDetails] = useState(false);
  const [statusDraft, setStatusDraft] = useState<RequestStatus>('Pending');
  const [notesDraft, setNotesDraft] = useState('');
  const [savingStatus, setSavingStatus] = useState(false);
  const [uploadingFile, setUploadingFile] = useState(false);
  const fileRef = useRef<HTMLInputElement | null>(null);

  const selectedRequest = useMemo(
    () => requests.find((r) => r.id === selectedId) ?? null,
    [requests, selectedId]
  );

  const filteredRequests = useMemo(() => {
    const q = searchId.trim().toLowerCase();
    return requests.filter((req) => {
      if (statusFilter !== 'ALL' && req.status !== statusFilter) return false;
      if (
        q &&
        !req.requestId.toLowerCase().includes(q) &&
        !req.requesterName.toLowerCase().includes(q) &&
        !req.requesterHrmid.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [requests, searchId, statusFilter]);

  const handleOpenDetails = async (req: MaterialRequest) => {
    setSelectedId(req.id);
    setStatusDraft(req.status);
    setNotesDraft(req.notes);
    if (isSignedIn && req.items.length === 0) {
      setLoadingDetails(true);
      try {
        await onLoadRequestDetails(req.id);
      } finally {
        setLoadingDetails(false);
      }
    }
  };

  const handleSaveStatus = async () => {
    if (!selectedRequest) return;
    setSavingStatus(true);
    try {
      await onUpdateStatus(selectedRequest.id, statusDraft, notesDraft);
    } finally {
      setSavingStatus(false);
    }
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !selectedRequest) return;
    setUploadingFile(true);
    try {
      await onUploadAttachment(selectedRequest.id, file);
    } finally {
      setUploadingFile(false);
    }
  };

  const formatDateTime = (iso: string) => {
    try {
      const d = new Date(iso);
      return d.toLocaleString('en-GB', {
        year: 'numeric',
        month: 'short',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
      });
    } catch {
      return iso;
    }
  };

  const canChangeStatus = !isSignedIn || isAdmin;

  return (
    <div className="space-y-4">
      <section className="bg-white border border-slate-200 rounded-lg shadow-xs overflow-hidden">
        <div className="px-4 py-3.5 border-b border-slate-200 flex flex-col md:flex-row md:items-center md:justify-between gap-3">
          <div>
            <h2 className="text-sm font-semibold text-slate-900">Material Request History</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Track submitted spare part requests, status transitions, and attached documentation.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchId}
                onChange={(e) => setSearchId(e.target.value)}
                placeholder="Search Request ID or HRMID..."
                className="h-9 pl-8 pr-3 text-xs font-mono bg-white border border-slate-300 rounded-md w-full sm:w-56 focus:outline-none focus:ring-2 focus:ring-[#0097a7]/30 focus:border-[#0097a7]"
              />
            </div>

            <div className="inline-flex items-center p-1 bg-slate-100 border border-slate-200 rounded-md overflow-x-auto">
              {STATUS_OPTIONS.map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => setStatusFilter(st)}
                  className={`px-2.5 py-1 text-xs font-medium rounded transition-colors whitespace-nowrap ${
                    statusFilter === st
                      ? 'bg-white text-[#00838f] shadow-xs font-semibold'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {st === 'ALL' ? 'All' : st}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="overflow-x-auto wms-scroll">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-50 text-slate-700 font-semibold border-b border-slate-200">
                <th className="py-2.5 px-4 whitespace-nowrap">Request ID</th>
                <th className="py-2.5 px-4 whitespace-nowrap">Date / Time</th>
                <th className="py-2.5 px-4 min-w-[180px]">Requester</th>
                <th className="py-2.5 px-4 text-right whitespace-nowrap">Total Items</th>
                <th className="py-2.5 px-4 whitespace-nowrap">Warehouse Location</th>
                <th className="py-2.5 px-4 whitespace-nowrap">Status</th>
                <th className="py-2.5 px-4 text-center whitespace-nowrap">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {filteredRequests.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-10 text-center text-slate-500">
                    No material requests found matching the current filter.
                  </td>
                </tr>
              ) : (
                filteredRequests.map((req) => (
                  <tr key={req.id} className="hover:bg-slate-50 transition-colors">
                    <td className="py-2.5 px-4 font-mono font-semibold text-[#00838f] whitespace-nowrap">
                      {req.requestId}
                    </td>
                    <td className="py-2.5 px-4 font-mono tabular-nums text-slate-600 whitespace-nowrap">
                      {formatDateTime(req.createdAt)}
                    </td>
                    <td className="py-2.5 px-4">
                      <div className="font-medium text-slate-900">{req.requesterName}</div>
                      <div className="text-[11px] font-mono text-slate-500">
                        {req.requesterHrmid} · {req.requesterDept}
                      </div>
                    </td>
                    <td className="py-2.5 px-4 text-right font-mono tabular-nums text-slate-800 whitespace-nowrap">
                      {req.totalItems} SKU ({req.totalQuantity} qty)
                    </td>
                    <td className="py-2.5 px-4 text-slate-700 whitespace-nowrap">
                      {req.warehouseLocation}
                    </td>
                    <td className="py-2.5 px-4 whitespace-nowrap">
                      <span
                        className={`inline-block px-2 py-0.5 text-[11px] font-semibold border rounded ${statusTextStyle(
                          req.status
                        )}`}
                      >
                        {req.status}
                      </span>
                    </td>
                    <td className="py-2.5 px-4 text-center">
                      <button
                        type="button"
                        onClick={() => handleOpenDetails(req)}
                        className="h-7 px-3 inline-flex items-center gap-1.5 text-[11px] font-semibold text-white bg-[#0097a7] hover:bg-[#00838f] rounded transition-colors whitespace-nowrap"
                      >
                        <Eye className="w-3 h-3" />
                        View Details
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <div className="px-4 py-2.5 bg-slate-50 border-t border-slate-200 text-xs text-slate-600 tabular-nums">
          Showing {filteredRequests.length} of {requests.length} requests
        </div>
      </section>

      {/* Request Details Modal */}
      {selectedRequest && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="bg-white border border-slate-200 rounded-lg shadow-xl max-w-3xl w-full max-h-[90vh] flex flex-col overflow-hidden">
            <div className="px-5 py-3.5 bg-[#0097a7] text-white flex items-center justify-between gap-3">
              <div>
                <h3 className="text-sm font-semibold font-mono">{selectedRequest.requestId}</h3>
                <p className="text-xs text-white/85">
                  {selectedRequest.requesterName} ({selectedRequest.requesterHrmid}) ·{' '}
                  {selectedRequest.requesterDept}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedId(null)}
                className="p-1.5 rounded hover:bg-white/15"
                aria-label="Close details"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 overflow-y-auto space-y-5 flex-1">
              {/* Summary Strip */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs border-b border-slate-200 pb-4">
                <div>
                  <span className="block text-[11px] text-slate-500">Submitted</span>
                  <span className="font-mono font-medium text-slate-900">
                    {formatDateTime(selectedRequest.createdAt)}
                  </span>
                </div>
                <div>
                  <span className="block text-[11px] text-slate-500">Warehouse</span>
                  <span className="font-medium text-slate-900">
                    {selectedRequest.warehouseLocation}
                  </span>
                </div>
                <div>
                  <span className="block text-[11px] text-slate-500">Factory Area</span>
                  <span className="font-mono font-medium text-slate-900">
                    {selectedRequest.factoryArea}
                  </span>
                </div>
                <div>
                  <span className="block text-[11px] text-slate-500">Status</span>
                  <span
                    className={`inline-block mt-0.5 px-2 py-0.5 text-[11px] font-semibold border rounded ${statusTextStyle(
                      selectedRequest.status
                    )}`}
                  >
                    {selectedRequest.status}
                  </span>
                </div>
              </div>

              {/* Line Items Table */}
              <div>
                <h4 className="text-xs font-semibold text-slate-900 mb-2">Requested Materials</h4>
                {loadingDetails ? (
                  <p className="text-xs text-slate-500 py-4">Loading line items from Firestore...</p>
                ) : (
                  <div className="overflow-x-auto border border-slate-200 rounded-md">
                    <table className="w-full text-left border-collapse text-xs">
                      <thead>
                        <tr className="bg-slate-50 text-slate-700 font-semibold border-b border-slate-200">
                          <th className="py-2 px-3">Item Code</th>
                          <th className="py-2 px-3">Item Name</th>
                          <th className="py-2 px-3">Color</th>
                          <th className="py-2 px-3 text-right">Qty</th>
                          <th className="py-2 px-3">Unit</th>
                          <th className="py-2 px-3">Reason</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-200">
                        {selectedRequest.items.map((item) => (
                          <tr key={item.id}>
                            <td className="py-2 px-3 font-mono font-medium text-slate-900 whitespace-nowrap">
                              {item.itemCode}
                            </td>
                            <td className="py-2 px-3 text-slate-700">{item.itemName}</td>
                            <td className="py-2 px-3 font-mono text-slate-600">{item.itemColor}</td>
                            <td className="py-2 px-3 text-right font-mono tabular-nums font-semibold">
                              {item.quantity}
                            </td>
                            <td className="py-2 px-3 font-mono text-slate-600">{item.unit}</td>
                            <td className="py-2 px-3 text-slate-600">{item.reason}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>

              {/* Supporting Files & Photos (saved in Firestore) */}
              <div>
                <div className="flex items-center justify-between gap-2 mb-2">
                  <h4 className="text-xs font-semibold text-slate-900 inline-flex items-center gap-1.5">
                    <Paperclip className="w-3.5 h-3.5 text-[#0097a7]" />
                    Supporting Files & Photos
                  </h4>
                  <div>
                    <input
                      ref={fileRef}
                      type="file"
                      accept="image/jpeg,image/png,image/webp,application/pdf,text/plain"
                      className="hidden"
                      onChange={handleFileChange}
                    />
                    <button
                      type="button"
                      disabled={uploadingFile}
                      onClick={() => fileRef.current?.click()}
                      className="h-7 px-2.5 inline-flex items-center gap-1 text-[11px] font-medium text-[#00838f] bg-[#e0f7fa] hover:bg-cyan-100 border border-[#0097a7]/30 rounded transition-colors"
                    >
                      <Upload className="w-3 h-3" />
                      {uploadingFile ? 'Uploading...' : 'Attach File / Photo'}
                    </button>
                  </div>
                </div>

                {(selectedRequest.files ?? []).length === 0 ? (
                  <p className="text-xs text-slate-500 border border-dashed border-slate-300 rounded-md p-3">
                    No files attached yet. Upload JPG, PNG, WebP, PDF, or TXT (stored securely in
                    Firestore).
                  </p>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {(selectedRequest.files ?? []).map((file) => (
                      <div
                        key={file.id}
                        className="flex items-center gap-3 p-2.5 border border-slate-200 rounded-md bg-slate-50"
                      >
                        {file.mimeType.startsWith('image/') ? (
                          <img
                            src={file.dataUrl}
                            alt={file.fileName}
                            referrerPolicy="no-referrer"
                            className="w-11 h-11 rounded object-cover border border-slate-200 shrink-0"
                          />
                        ) : (
                          <div className="w-11 h-11 rounded bg-white border border-slate-200 flex items-center justify-center font-mono text-[10px] font-semibold text-slate-600 shrink-0">
                            {file.mimeType === 'application/pdf' ? 'PDF' : 'TXT'}
                          </div>
                        )}
                        <div className="min-w-0 flex-1">
                          <p className="text-xs font-medium text-slate-800 truncate">
                            {file.fileName}
                          </p>
                          <p className="text-[11px] text-slate-500 font-mono">
                            {formatBytes(file.sizeBytes)}
                          </p>
                        </div>
                        <a
                          href={file.dataUrl}
                          download={file.fileName}
                          className="p-1.5 text-[#00838f] hover:bg-white rounded border border-transparent hover:border-slate-200"
                          title="Download file"
                        >
                          <Download className="w-4 h-4" />
                        </a>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Status & Notes Update */}
              <div className="pt-3 border-t border-slate-200 grid grid-cols-1 sm:grid-cols-[180px_minmax(0,1fr)] gap-3">
                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                    Update Status
                  </label>
                  <select
                    value={statusDraft}
                    disabled={!canChangeStatus}
                    onChange={(e) => setStatusDraft(e.target.value as RequestStatus)}
                    className="w-full h-9 px-2.5 text-xs bg-white border border-slate-300 rounded-md disabled:bg-slate-100 focus:outline-none focus:border-[#0097a7]"
                  >
                    <option value="Pending">Pending</option>
                    <option value="Approved">Approved</option>
                    <option value="Issued">Issued</option>
                    <option value="Rejected">Rejected</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                    Warehouse Notes
                  </label>
                  <input
                    type="text"
                    value={notesDraft}
                    onChange={(e) => setNotesDraft(e.target.value)}
                    placeholder="Approval remarks or issuing bin location..."
                    className="w-full h-9 px-2.5 text-xs bg-white border border-slate-300 rounded-md focus:outline-none focus:border-[#0097a7]"
                  />
                </div>
              </div>
            </div>

            <div className="px-5 py-3 bg-slate-50 border-t border-slate-200 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setSelectedId(null)}
                className="h-9 px-4 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-md hover:bg-slate-50"
              >
                Close
              </button>
              <button
                type="button"
                disabled={savingStatus}
                onClick={handleSaveStatus}
                className="h-9 px-4 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 rounded-md"
              >
                {savingStatus ? 'Saving...' : 'Save Changes'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
