import { useState } from 'react';
import { ArrowRight, X } from 'lucide-react';
import {
  getAssignedPartForSlot,
  getSlotKey,
  RACK_BANKS,
  RACK_ROWS,
} from '../../data/warehouseLayout';
import { PartRecord, RackStatus } from '../../types/wms';

interface WarehouseLayoutGridProps {
  rackMap: Record<string, RackStatus>;
  parts: PartRecord[];
  activeBankId?: string | 'ALL';
  onUpdateRackStatus: (slotKey: string, status: RackStatus) => void;
  onRequestPart: (part: PartRecord) => void;
  compact?: boolean;
}

export function WarehouseLayoutGrid({
  rackMap,
  parts,
  activeBankId = 'ALL',
  onUpdateRackStatus,
  onRequestPart,
  compact = true,
}: WarehouseLayoutGridProps) {
  const [selectedSlot, setSelectedSlot] = useState<{ line: number; row: number } | null>(
    null
  );

  const visibleBanks =
    activeBankId === 'ALL'
      ? RACK_BANKS
      : RACK_BANKS.filter((b) => b.id === activeBankId);

  const cellSize = compact ? 'w-[18px] h-[16px] text-[8px]' : 'w-6 h-5 text-[10px]';

  const getCellStyle = (status: RackStatus) => {
    if (status === 'full') {
      return 'bg-[#ff6b35] text-white border-[#ea580c] hover:bg-[#ea580c]';
    }
    if (status === 'partial') {
      return 'bg-amber-400 text-stone-900 border-amber-500 hover:bg-amber-500';
    }
    return 'bg-stone-50 text-stone-400 border-stone-200 hover:bg-stone-200/70 hover:text-stone-700';
  };

  const selectedKey = selectedSlot
    ? getSlotKey(selectedSlot.line, selectedSlot.row)
    : null;
  const selectedStatus: RackStatus = selectedKey
    ? rackMap[selectedKey] ?? 'empty'
    : 'empty';
  const selectedPart = selectedSlot
    ? getAssignedPartForSlot(selectedSlot.line, selectedSlot.row, parts)
    : null;

  return (
    <div className="relative">
      <div className="overflow-x-auto wms-scroll pb-1">
        <div
          className={`flex items-start ${
            visibleBanks.length === 1 ? 'justify-start' : 'justify-between'
          } gap-6 min-w-max`}
        >
          {visibleBanks.map((bank) => (
            <div key={bank.id} className="space-y-1.5">
              {!compact && (
                <p className="text-[11px] font-semibold text-stone-600 mb-2">
                  {bank.label}
                </p>
              )}
              <div className="flex items-start gap-3">
                {bank.pairs.map(([lineA, lineB]) => (
                  <div key={`${lineA}-${lineB}`} className="flex flex-col items-center">
                    <span className="text-[10px] font-mono text-stone-500 mb-1.5 whitespace-nowrap">
                      L: {lineA}-{lineB}
                    </span>
                    <div className="flex flex-col gap-[3px]">
                      {Array.from({ length: RACK_ROWS }, (_, idx) => {
                        const row = idx + 1;
                        const keyA = getSlotKey(lineA, row);
                        const keyB = getSlotKey(lineB, row);
                        const statusA = rackMap[keyA] ?? 'empty';
                        const statusB = rackMap[keyB] ?? 'empty';
                        const isSelA =
                          selectedSlot?.line === lineA && selectedSlot?.row === row;
                        const isSelB =
                          selectedSlot?.line === lineB && selectedSlot?.row === row;

                        return (
                          <div key={row} className="flex items-center gap-[3px]">
                            <span className="text-[8px] font-mono text-stone-400 w-3 text-right select-none">
                              {row}
                            </span>
                            <button
                              type="button"
                              onClick={() => setSelectedSlot({ line: lineA, row })}
                              title={`${keyA} · ${statusA}`}
                              className={`${cellSize} rounded-[3px] border font-mono font-medium flex items-center justify-center transition-colors cursor-pointer ${getCellStyle(
                                statusA
                              )} ${isSelA ? 'ring-2 ring-stone-900 ring-offset-1' : ''}`}
                            >
                              {row}
                            </button>
                            <button
                              type="button"
                              onClick={() => setSelectedSlot({ line: lineB, row })}
                              title={`${keyB} · ${statusB}`}
                              className={`${cellSize} rounded-[3px] border font-mono font-medium flex items-center justify-center transition-colors cursor-pointer ${getCellStyle(
                                statusB
                              )} ${isSelB ? 'ring-2 ring-stone-900 ring-offset-1' : ''}`}
                            >
                              {row}
                            </button>
                            <span className="text-[8px] font-mono text-stone-400 w-3 text-left select-none">
                              {row}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Inline Rack Slot Inspector Modal */}
      {selectedSlot && selectedKey && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-stone-900/40 p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="bg-white border border-stone-200 rounded-xl shadow-xl max-w-sm w-full overflow-hidden">
            <div className="px-4 py-3 border-b border-stone-200 bg-stone-50 flex items-center justify-between">
              <div>
                <h4 className="text-sm font-semibold font-mono text-stone-900">
                  Bin {selectedKey}
                </h4>
                <p className="text-[11px] text-stone-500">
                  Line {selectedSlot.line} · Row {selectedSlot.row}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedSlot(null)}
                className="p-1 text-stone-400 hover:text-stone-700 rounded"
                aria-label="Close bin inspector"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-4 space-y-4 text-xs">
              <div>
                <span className="block text-[11px] font-semibold text-stone-500 mb-1.5">
                  Rack Occupancy Status
                </span>
                <div className="grid grid-cols-3 gap-2">
                  {(
                    [
                      { key: 'empty', label: 'Empty' },
                      { key: 'partial', label: 'Not Full' },
                      { key: 'full', label: 'Full' },
                    ] as const
                  ).map((opt) => {
                    const active = selectedStatus === opt.key;
                    const activeClass =
                      opt.key === 'full'
                        ? 'bg-[#ff6b35] text-white border-[#ea580c]'
                        : opt.key === 'partial'
                          ? 'bg-amber-400 text-stone-900 border-amber-500'
                          : 'bg-stone-800 text-white border-stone-900';

                    return (
                      <button
                        key={opt.key}
                        type="button"
                        onClick={() => onUpdateRackStatus(selectedKey, opt.key)}
                        className={`h-8 rounded-md border font-semibold transition-colors ${
                          active
                            ? activeClass
                            : 'bg-white text-stone-700 border-stone-200 hover:bg-stone-50'
                        }`}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {selectedPart && (
                <div className="p-3 rounded-lg bg-stone-50 border border-stone-200 space-y-1.5">
                  <span className="text-[10px] font-semibold uppercase tracking-wide text-stone-500">
                    Assigned Part
                  </span>
                  <p className="font-mono font-semibold text-stone-900">
                    {selectedPart.itemCode}
                  </p>
                  <p className="text-stone-700 leading-snug">{selectedPart.itemName}</p>
                  <div className="flex items-center justify-between pt-1 text-[11px] text-stone-500">
                    <span>{selectedPart.defaultLocation}</span>
                    <span className="font-mono tabular-nums font-semibold text-stone-800">
                      Stock: {selectedPart.currentStock} {selectedPart.unit}
                    </span>
                  </div>
                </div>
              )}
            </div>

            <div className="px-4 py-3 bg-stone-50 border-t border-stone-200 flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => setSelectedSlot(null)}
                className="h-8 px-3 text-xs font-medium text-stone-700 bg-white border border-stone-300 rounded-md hover:bg-stone-50"
              >
                Close
              </button>
              {selectedPart && (
                <button
                  type="button"
                  onClick={() => {
                    onRequestPart(selectedPart);
                    setSelectedSlot(null);
                  }}
                  className="h-8 px-3.5 inline-flex items-center gap-1.5 text-xs font-semibold text-white bg-[#0097a7] hover:bg-[#00838f] rounded-md transition-colors whitespace-nowrap"
                >
                  Request This Part
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
