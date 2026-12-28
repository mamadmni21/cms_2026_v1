import { useState } from 'react';
import { Boxes, ClipboardList, History } from 'lucide-react';
import { getRackStats, RACK_BANKS } from '../data/warehouseLayout';
import { PartRecord, RackStatus, TopNavSection } from '../types/wms';
import { WarehouseLayoutGrid } from './Dashboard/WarehouseLayoutGrid';

interface StorageManagementViewProps {
  rackMap: Record<string, RackStatus>;
  parts: PartRecord[];
  onUpdateRackStatus: (slotKey: string, status: RackStatus) => void;
  onRequestPart: (part: PartRecord) => void;
  onNavigate?: (section: TopNavSection) => void;
}

export function StorageManagementView({
  rackMap,
  parts,
  onUpdateRackStatus,
  onRequestPart,
  onNavigate,
}: StorageManagementViewProps) {
  const [selectedBank, setSelectedBank] = useState<'ALL' | string>('ALL');
  const stats = getRackStats(rackMap);

  return (
    <div className="space-y-4">
      {onNavigate && (
        <div className="bg-white border border-stone-200/90 rounded-2xl p-2 shadow-xs flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            className="px-3 py-1.5 text-xs font-semibold rounded-lg bg-[#ff6b35] text-white inline-flex items-center gap-1.5 whitespace-nowrap"
          >
            <Boxes className="w-3.5 h-3.5" />
            Rack Map
          </button>
          <button
            type="button"
            onClick={() => onNavigate('products')}
            className="px-3 py-1.5 text-xs font-medium rounded-lg text-stone-700 hover:bg-stone-100 inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer transition-colors"
          >
            <Boxes className="w-3.5 h-3.5 text-stone-500" />
            Products &amp; Stock
          </button>
          <button
            type="button"
            onClick={() => onNavigate('history')}
            className="px-3 py-1.5 text-xs font-medium rounded-lg text-stone-700 hover:bg-stone-100 inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer transition-colors"
          >
            <History className="w-3.5 h-3.5 text-stone-500" />
            Request History
          </button>
          <button
            type="button"
            onClick={() => onNavigate('requester')}
            className="px-3 py-1.5 text-xs font-medium rounded-lg text-[#00838f] hover:bg-cyan-50 inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer transition-colors ml-auto"
          >
            <ClipboardList className="w-3.5 h-3.5" />
            Open Part Requester
          </button>
        </div>
      )}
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
