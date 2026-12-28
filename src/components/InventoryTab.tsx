import React, { useMemo, useRef, useState } from 'react';
import { Database, ImagePlus, Minus, Plus, Search, X } from 'lucide-react';
import {
  FACTORY_AREAS,
  ITEM_UNITS,
  MaterialRequest,
  PartRecord,
  WAREHOUSE_LOCATIONS,
  WMS_LIMITS,
} from '../types/wms';
import { PartSchematic } from './PartSchematic';

interface InventoryTabProps {
  parts: PartRecord[];
  partPhotos: Record<string, string>;
  requests: MaterialRequest[];
  isSignedIn: boolean;
  isAdmin: boolean;
  firestoreSeeded: boolean;
  onAdjustStock: (part: PartRecord, delta: number, note: string) => Promise<void>;
  onAddPart: (part: Omit<PartRecord, 'id' | 'orgId' | 'updatedAt' | 'updatedBy'>) => Promise<void>;
  onUploadPartPhoto: (part: PartRecord, file: File) => Promise<void>;
  onSeedFirestore: () => Promise<void>;
}

export function InventoryTab({
  parts,
  partPhotos,
  requests,
  isSignedIn,
  isAdmin,
  firestoreSeeded,
  onAdjustStock,
  onAddPart,
  onUploadPartPhoto,
  onSeedFirestore,
}: InventoryTabProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [onlyLowStock, setOnlyLowStock] = useState(false);
  const [adjustQtyByPart, setAdjustQtyByPart] = useState<Record<string, number>>({});
  const [showAddModal, setShowAddModal] = useState(false);
  const [seeding, setSeeding] = useState(false);
  const [newPart, setNewPart] = useState({
    itemCode: '',
    itemName: '',
    mainLevel: 'MCS',
    level1: 'ASSEMBLY BY HAND',
    level2: 'TOOLING',
    level3: 'GENERAL',
    colorsText: 'ANY, BLACK',
    unit: 'PC',
    currentStock: 10,
    minStock: 5,
    defaultLocation: WAREHOUSE_LOCATIONS[0] as string,
    defaultFactory: FACTORY_AREAS[0] as string,
    iconKey: 'generic',
  });
  const photoInputRef = useRef<HTMLInputElement | null>(null);
  const [photoTargetPart, setPhotoTargetPart] = useState<PartRecord | null>(null);

  const kpis = useMemo(() => {
    const lowStock = parts.filter((p) => p.currentStock <= p.minStock).length;
    const pendingReqs = requests.filter((r) => r.status === 'Pending').length;
    const outgoingQty = requests
      .filter((r) => r.status === 'Pending' || r.status === 'Approved')
      .reduce((acc, r) => acc + r.totalQuantity, 0);
    return { totalSkus: parts.length, lowStock, pendingReqs, outgoingQty };
  }, [parts, requests]);

  const filteredParts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return parts.filter((p) => {
      if (onlyLowStock && p.currentStock > p.minStock) return false;
      if (
        q &&
        !p.itemCode.toLowerCase().includes(q) &&
        !p.itemName.toLowerCase().includes(q) &&
        !p.level1.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [parts, searchQuery, onlyLowStock]);

  const canManageInventory = !isSignedIn || isAdmin;

  const handleCreatePart = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanCode = newPart.itemCode.trim().toUpperCase();
    if (!WMS_LIMITS.ITEM_CODE_PATTERN.test(cleanCode) || cleanCode.length < 2) return;
    const colors = newPart.colorsText
      .split(',')
      .map((s) => s.trim().toUpperCase())
      .filter(Boolean)
      .slice(0, WMS_LIMITS.COLORS_MAX);

    await onAddPart({
      itemCode: cleanCode,
      itemName: newPart.itemName.trim().toUpperCase(),
      mainLevel: newPart.mainLevel.trim().toUpperCase(),
      level1: newPart.level1.trim().toUpperCase(),
      level2: newPart.level2.trim().toUpperCase(),
      level3: newPart.level3.trim().toUpperCase(),
      colors: colors.length > 0 ? colors : ['ANY'],
      unit: newPart.unit,
      currentStock: Math.max(0, Number(newPart.currentStock) || 0),
      minStock: Math.max(0, Number(newPart.minStock) || 0),
      defaultLocation: newPart.defaultLocation,
      defaultFactory: newPart.defaultFactory,
      hasPhoto: false,
      iconKey: newPart.iconKey,
    });

    setShowAddModal(false);
    setNewPart({
      itemCode: '',
      itemName: '',
      mainLevel: 'MCS',
      level1: 'ASSEMBLY BY HAND',
      level2: 'TOOLING',
      level3: 'GENERAL',
      colorsText: 'ANY, BLACK',
      unit: 'PC',
      currentStock: 10,
      minStock: 5,
      defaultLocation: WAREHOUSE_LOCATIONS[0],
      defaultFactory: FACTORY_AREAS[0],
      iconKey: 'generic',
    });
  };

  const handleSeedClick = async () => {
    setSeeding(true);
    try {
      await onSeedFirestore();
    } finally {
      setSeeding(false);
    }
  };

  return (
    <div className="space-y-4">
      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="bg-white border border-slate-200 rounded-lg p-4 shadow-xs">
          <p className="text-xs font-medium text-slate-500">Total SKUs</p>
          <p className="text-2xl font-bold font-mono tabular-nums text-slate-900 mt-1">
            {kpis.totalSkus}
          </p>
          <p className="text-[11px] text-slate-500 mt-1">Active catalog items</p>
        </div>
        <div className="bg-white border border-slate-200 rounded-lg p-4 shadow-xs">
          <p className="text-xs font-medium text-slate-500">Low Stock Items</p>
          <p className="text-2xl font-bold font-mono tabular-nums text-red-600 mt-1">
            {kpis.lowStock}
          </p>
          <p className="text-[11px] text-slate-500 mt-1">At or below min threshold</p>
        </div>
        <div className="bg-white border border-slate-200 rounded-lg p-4 shadow-xs">
          <p className="text-xs font-medium text-slate-500">Pending Requests</p>
          <p className="text-2xl font-bold font-mono tabular-nums text-amber-600 mt-1">
            {kpis.pendingReqs}
          </p>
          <p className="text-[11px] text-slate-500 mt-1">Awaiting warehouse review</p>
        </div>
        <div className="bg-white border border-slate-200 rounded-lg p-4 shadow-xs">
          <p className="text-xs font-medium text-slate-500">Outgoing Items</p>
          <p className="text-2xl font-bold font-mono tabular-nums text-[#00838f] mt-1">
            {kpis.outgoingQty}
          </p>
          <p className="text-[11px] text-slate-500 mt-1">Pending & approved units</p>
        </div>
      </div>

      {/* Main Inventory Table */}
      <section className="bg-white border border-slate-200 rounded-lg shadow-xs overflow-hidden">
        <div className="px-4 py-3.5 border-b border-slate-200 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
          <div>
            <h2 className="text-sm font-semibold text-slate-900">Inventory Control & Stock Ledger</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Perform Stock In / Stock Out adjustments, attach part photos, or register new SKUs.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Filter SKU or name..."
                className="h-9 pl-8 pr-3 text-xs bg-white border border-slate-300 rounded-md w-48 focus:outline-none focus:border-[#0097a7]"
              />
            </div>

            <button
              type="button"
              onClick={() => setOnlyLowStock((v) => !v)}
              className={`h-9 px-3 text-xs font-medium rounded-md border transition-colors whitespace-nowrap ${
                onlyLowStock
                  ? 'bg-red-50 border-red-300 text-red-700'
                  : 'bg-white border-slate-300 text-slate-700 hover:bg-slate-50'
              }`}
            >
              Low Stock Only
            </button>

            {isSignedIn && isAdmin && !firestoreSeeded && (
              <button
                type="button"
                disabled={seeding}
                onClick={handleSeedClick}
                className="h-9 px-3 inline-flex items-center gap-1.5 text-xs font-semibold text-[#00838f] bg-[#e0f7fa] hover:bg-cyan-100 border border-[#0097a7]/30 rounded-md whitespace-nowrap"
              >
                <Database className="w-3.5 h-3.5" />
                {seeding ? 'Seeding...' : 'Seed Catalog to Firestore'}
              </button>
            )}

            <button
              type="button"
              disabled={!canManageInventory}
              onClick={() => setShowAddModal(true)}
              className="h-9 px-3.5 inline-flex items-center gap-1.5 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 disabled:bg-slate-300 rounded-md transition-colors whitespace-nowrap"
            >
              <Plus className="w-3.5 h-3.5" />
              Add New Part
            </button>
          </div>
        </div>

        <input
          ref={photoInputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          className="hidden"
          onChange={async (e) => {
            const file = e.target.files?.[0];
            e.target.value = '';
            if (!file || !photoTargetPart) return;
            await onUploadPartPhoto(photoTargetPart, file);
            setPhotoTargetPart(null);
          }}
        />

        <div className="overflow-x-auto wms-scroll">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-50 text-slate-700 font-semibold border-b border-slate-200">
                <th className="py-2.5 px-3 w-14">Photo</th>
                <th className="py-2.5 px-3 whitespace-nowrap">Item Code</th>
                <th className="py-2.5 px-3 min-w-[200px]">Item Name / Category</th>
                <th className="py-2.5 px-3 whitespace-nowrap">Location</th>
                <th className="py-2.5 px-3 text-right whitespace-nowrap">Stock / Min</th>
                <th className="py-2.5 px-3 whitespace-nowrap">Status</th>
                <th className="py-2.5 px-3 text-right whitespace-nowrap">Quick Adjust</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {filteredParts.map((part) => {
                const isLow = part.currentStock <= part.minStock;
                const step = Math.max(1, adjustQtyByPart[part.id] ?? 1);
                return (
                  <tr key={part.id} className="hover:bg-slate-50 transition-colors">
                    <td className="py-2 px-3">
                      <button
                        type="button"
                        onClick={() => {
                          setPhotoTargetPart(part);
                          photoInputRef.current?.click();
                        }}
                        className="w-11 h-11 block rounded overflow-hidden group relative"
                        title="Upload or replace part photo"
                      >
                        <PartSchematic
                          iconKey={part.iconKey}
                          itemCode={part.itemCode}
                          photoUrl={partPhotos[part.id]}
                          alt={part.itemName}
                        />
                        <span className="absolute inset-0 bg-slate-900/50 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity">
                          <ImagePlus className="w-4 h-4 text-white" />
                        </span>
                      </button>
                    </td>
                    <td className="py-2 px-3 font-mono font-semibold text-slate-900 whitespace-nowrap">
                      {part.itemCode}
                    </td>
                    <td className="py-2 px-3">
                      <div className="font-medium text-slate-800">{part.itemName}</div>
                      <div className="text-[11px] text-slate-500">
                        {part.level1} · {part.level2} · {part.level3}
                      </div>
                    </td>
                    <td className="py-2 px-3 text-slate-600 whitespace-nowrap">
                      {part.defaultLocation}
                    </td>
                    <td className="py-2 px-3 text-right font-mono tabular-nums whitespace-nowrap">
                      <span
                        className={`font-semibold ${
                          part.currentStock === 0
                            ? 'text-red-600'
                            : isLow
                              ? 'text-amber-600'
                              : 'text-slate-900'
                        }`}
                      >
                        {part.currentStock}
                      </span>
                      <span className="text-slate-400">
                        {' '}
                        / {part.minStock} {part.unit}
                      </span>
                    </td>
                    <td className="py-2 px-3 whitespace-nowrap">
                      <span
                        className={`text-[11px] font-semibold px-2 py-0.5 rounded border ${
                          part.currentStock === 0
                            ? 'text-red-800 bg-red-50 border-red-200'
                            : isLow
                              ? 'text-amber-800 bg-amber-50 border-amber-200'
                              : 'text-emerald-800 bg-emerald-50 border-emerald-200'
                        }`}
                      >
                        {part.currentStock === 0 ? 'Out of Stock' : isLow ? 'Low Stock' : 'Healthy'}
                      </span>
                    </td>
                    <td className="py-2 px-3 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1.5">
                        <input
                          type="number"
                          min={1}
                          max={999}
                          value={step}
                          onChange={(e) =>
                            setAdjustQtyByPart((prev) => ({
                              ...prev,
                              [part.id]: Math.max(1, Number(e.target.value) || 1),
                            }))
                          }
                          aria-label={`Adjustment quantity for ${part.itemCode}`}
                          className="w-12 h-7 px-1.5 text-center font-mono tabular-nums border border-slate-300 rounded text-xs"
                        />
                        <button
                          type="button"
                          disabled={!canManageInventory}
                          onClick={() => onAdjustStock(part, step, 'Manual Stock In')}
                          className="h-7 px-2 inline-flex items-center gap-1 text-[11px] font-semibold text-white bg-emerald-600 hover:bg-emerald-700 disabled:bg-slate-300 rounded"
                          title="Stock In"
                        >
                          <Plus className="w-3 h-3" />
                          In
                        </button>
                        <button
                          type="button"
                          disabled={!canManageInventory || part.currentStock === 0}
                          onClick={() => onAdjustStock(part, -step, 'Manual Stock Out')}
                          className="h-7 px-2 inline-flex items-center gap-1 text-[11px] font-semibold text-white bg-red-600 hover:bg-red-700 disabled:bg-slate-300 rounded"
                          title="Stock Out"
                        >
                          <Minus className="w-3 h-3" />
                          Out
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      {/* Add New Part Modal */}
      {showAddModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4"
          role="dialog"
          aria-modal="true"
        >
          <form
            onSubmit={handleCreatePart}
            className="bg-white border border-slate-200 rounded-lg shadow-xl max-w-lg w-full overflow-hidden"
          >
            <div className="px-5 py-3.5 bg-[#0097a7] text-white flex items-center justify-between">
              <h3 className="text-sm font-semibold">Add New Warehouse Part</h3>
              <button
                type="button"
                onClick={() => setShowAddModal(false)}
                className="p-1 rounded hover:bg-white/15"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-5 grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div>
                <label className="block font-semibold text-slate-600 mb-1">Item Code *</label>
                <input
                  required
                  value={newPart.itemCode}
                  onChange={(e) => setNewPart((p) => ({ ...p, itemCode: e.target.value.toUpperCase() }))}
                  placeholder="MCSANY0005001"
                  className="w-full h-9 px-2.5 font-mono border border-slate-300 rounded-md"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-600 mb-1">Main Level *</label>
                <input
                  required
                  value={newPart.mainLevel}
                  onChange={(e) => setNewPart((p) => ({ ...p, mainLevel: e.target.value.toUpperCase() }))}
                  placeholder="MCS"
                  className="w-full h-9 px-2.5 font-mono border border-slate-300 rounded-md"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block font-semibold text-slate-600 mb-1">Item Name *</label>
                <input
                  required
                  value={newPart.itemName}
                  onChange={(e) => setNewPart((p) => ({ ...p, itemName: e.target.value }))}
                  placeholder="HYDRAULIC CHECK VALVE G1/2"
                  className="w-full h-9 px-2.5 border border-slate-300 rounded-md"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-600 mb-1">Level 1 *</label>
                <input
                  required
                  value={newPart.level1}
                  onChange={(e) => setNewPart((p) => ({ ...p, level1: e.target.value }))}
                  className="w-full h-9 px-2.5 border border-slate-300 rounded-md"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-600 mb-1">Level 2 *</label>
                <input
                  required
                  value={newPart.level2}
                  onChange={(e) => setNewPart((p) => ({ ...p, level2: e.target.value }))}
                  className="w-full h-9 px-2.5 border border-slate-300 rounded-md"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-600 mb-1">Level 3</label>
                <input
                  value={newPart.level3}
                  onChange={(e) => setNewPart((p) => ({ ...p, level3: e.target.value }))}
                  className="w-full h-9 px-2.5 border border-slate-300 rounded-md"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-600 mb-1">Colors (comma-sep)</label>
                <input
                  value={newPart.colorsText}
                  onChange={(e) => setNewPart((p) => ({ ...p, colorsText: e.target.value }))}
                  className="w-full h-9 px-2.5 font-mono border border-slate-300 rounded-md"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-600 mb-1">Unit</label>
                <select
                  value={newPart.unit}
                  onChange={(e) => setNewPart((p) => ({ ...p, unit: e.target.value }))}
                  className="w-full h-9 px-2.5 bg-white border border-slate-300 rounded-md"
                >
                  {ITEM_UNITS.map((u) => (
                    <option key={u} value={u}>
                      {u}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block font-semibold text-slate-600 mb-1">Icon Schematic</label>
                <select
                  value={newPart.iconKey}
                  onChange={(e) => setNewPart((p) => ({ ...p, iconKey: e.target.value }))}
                  className="w-full h-9 px-2.5 bg-white border border-slate-300 rounded-md"
                >
                  <option value="generic">Generic</option>
                  <option value="flange">Flange</option>
                  <option value="die_set">Die Set</option>
                  <option value="fan_cap">Fan Cap</option>
                  <option value="bearing">Bearing</option>
                  <option value="motor">Motor</option>
                  <option value="sensor">Sensor</option>
                  <option value="valve">Valve</option>
                  <option value="cylinder">Cylinder</option>
                </select>
              </div>
              <div>
                <label className="block font-semibold text-slate-600 mb-1">Initial Stock</label>
                <input
                  type="number"
                  min={0}
                  value={newPart.currentStock}
                  onChange={(e) => setNewPart((p) => ({ ...p, currentStock: Number(e.target.value) }))}
                  className="w-full h-9 px-2.5 font-mono tabular-nums border border-slate-300 rounded-md"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-600 mb-1">Min Stock Alert</label>
                <input
                  type="number"
                  min={0}
                  value={newPart.minStock}
                  onChange={(e) => setNewPart((p) => ({ ...p, minStock: Number(e.target.value) }))}
                  className="w-full h-9 px-2.5 font-mono tabular-nums border border-slate-300 rounded-md"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-600 mb-1">Default Warehouse</label>
                <select
                  value={newPart.defaultLocation}
                  onChange={(e) => setNewPart((p) => ({ ...p, defaultLocation: e.target.value }))}
                  className="w-full h-9 px-2.5 bg-white border border-slate-300 rounded-md"
                >
                  {WAREHOUSE_LOCATIONS.map((l) => (
                    <option key={l} value={l}>
                      {l}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block font-semibold text-slate-600 mb-1">Default Factory</label>
                <select
                  value={newPart.defaultFactory}
                  onChange={(e) => setNewPart((p) => ({ ...p, defaultFactory: e.target.value }))}
                  className="w-full h-9 px-2.5 bg-white border border-slate-300 rounded-md"
                >
                  {FACTORY_AREAS.map((f) => (
                    <option key={f} value={f}>
                      {f}
                    </option>
                  ))}
                </select>
              </div>
            </div>
            <div className="px-5 py-3 bg-slate-50 border-t border-slate-200 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowAddModal(false)}
                className="h-9 px-4 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-md"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="h-9 px-4 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-md"
              >
                Save Part
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
