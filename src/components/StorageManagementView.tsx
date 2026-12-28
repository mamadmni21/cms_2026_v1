import { useState } from 'react';
import { getRackStats, RACK_BANKS } from '../data/warehouseLayout';
import { PartRecord, RackStatus } from '../types/wms';
import { WarehouseLayoutGrid } from './Dashboard/WarehouseLayoutGrid';

interface StorageManagementViewProps {
  rackMap: Record<string, RackStatus>;
  parts: PartRecord[];
  onUpdateRackStatus: (slotKey: string, status: RackStatus) => void;
  onRequestPart: (part: PartRecord) => void;
}

export function StorageManagementView({
  rackMap,
  parts,
  onUpdateRackStatus,
  onRequestPart,
}: StorageManagementViewProps) {
  const [selectedBank, setSelectedBank] = useState<'ALL' | string>('ALL');
  const stats = getRackStats(rackMap);

  return (
    <div className="space-y-4">
      {/* KPI strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="bg-white border border-stone-200 rounded-2xl p-4 shadow-xs">
          <p className="text-xs text-stone-500">Total Rack Slots</p>
          <p className="text-2xl font-semibold font-mono tabular-nums text-stone-900 mt-1">
            {stats.total}
          </p>
          <p className="text-[11px] text-stone-500 mt-0.5">24 lines · 17 rows</p>
        </div>
        <div className="bg-white border border-stone-200 rounded-2xl p-4 shadow-xs">
          <p className="text-xs text-stone-500">Full Racks</p>
          <p className="text-2xl font-semibold font-mono tabular-nums text-[#ea580c] mt-1">
            {stats.full}
          </p>
          <p className="text-[11px] text-stone-500 mt-0.5">{stats.fullPct}% of warehouse</p>
        </div>
        <div className="bg-white border border-stone-200 rounded-2xl p-4 shadow-xs">
          <p className="text-xs text-stone-500">Not Full (Partial)</p>
          <p className="text-2xl font-semibold font-mono tabular-nums text-amber-600 mt-1">
            {stats.partial}
          </p>
          <p className="text-[11px] text-stone-500 mt-0.5">{stats.partialPct}% of warehouse</p>
        </div>
        <div className="bg-white border border-stone-200 rounded-2xl p-4 shadow-xs">
          <p className="text-xs text-stone-500">Empty Available</p>
          <p className="text-2xl font-semibold font-mono tabular-nums text-stone-700 mt-1">
            {stats.empty}
          </p>
          <p className="text-[11px] text-stone-500 mt-0.5">{stats.emptyPct}% ready for check-in</p>
        </div>
      </div>

      {/* Expanded Rack Grid */}
      <section className="bg-white border border-stone-200 rounded-2xl p-5 shadow-xs space-y-4">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold text-stone-900">
              Storage Management & Rack Map
            </h2>
            <p className="text-xs text-stone-500 mt-0.5">
              Select a bin cell to change occupancy status or jump directly into the Part Requester
              System.
            </p>
          </div>

          <div className="inline-flex items-center p-1 bg-stone-100 border border-stone-200 rounded-lg overflow-x-auto">
            <button
              type="button"
              onClick={() => setSelectedBank('ALL')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                selectedBank === 'ALL'
                  ? 'bg-white text-stone-900 shadow-xs font-semibold'
                  : 'text-stone-600 hover:text-stone-900'
              }`}
            >
              All Zones
            </button>
            {RACK_BANKS.map((bank) => (
              <button
                key={bank.id}
                type="button"
                onClick={() => setSelectedBank(bank.id)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                  selectedBank === bank.id
                    ? 'bg-white text-stone-900 shadow-xs font-semibold'
                    : 'text-stone-600 hover:text-stone-900'
                }`}
              >
                {bank.label.split(' (')[0]}
              </button>
            ))}
          </div>
        </div>

        <WarehouseLayoutGrid
          rackMap={rackMap}
          parts={parts}
          activeBankId={selectedBank}
          onUpdateRackStatus={onUpdateRackStatus}
          onRequestPart={onRequestPart}
          compact={false}
        />
      </section>
    </div>
  );
}
