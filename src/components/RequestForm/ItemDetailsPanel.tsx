import React, { useEffect, useRef, useState } from 'react';
import { ImagePlus, ShoppingCart } from 'lucide-react';
import { FACTORY_AREAS, PartRecord, WAREHOUSE_LOCATIONS, WMS_LIMITS } from '../../types/wms';
import { PartSchematic } from '../PartSchematic';

interface ItemDetailsPanelProps {
  part: PartRecord | null;
  partPhotoUrl?: string;
  onAddToCart: (payload: {
    part: PartRecord;
    itemColor: string;
    quantity: number;
    reason: string;
    warehouseLocation: string;
    factoryArea: string;
  }) => void;
  onUploadPartPhoto: (part: PartRecord, file: File) => Promise<void>;
  onWarn: (title: string, description?: string) => void;
}

export function ItemDetailsPanel({
  part,
  partPhotoUrl,
  onAddToCart,
  onUploadPartPhoto,
  onWarn,
}: ItemDetailsPanelProps) {
  const [itemColor, setItemColor] = useState('ANY');
  const [quantity, setQuantity] = useState(1);
  const [stockLocation, setStockLocation] = useState<string>(WAREHOUSE_LOCATIONS[0]);
  const [factoryArea, setFactoryArea] = useState<string>(FACTORY_AREAS[0]);
  const [reason, setReason] = useState('');
  const [uploading, setUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!part) return;
    setItemColor(part.colors[0] ?? 'ANY');
    setQuantity(part.currentStock > 0 ? 1 : 0);
    setStockLocation(part.defaultLocation || WAREHOUSE_LOCATIONS[0]);
    setFactoryArea(part.defaultFactory || FACTORY_AREAS[0]);
    setReason('');
  }, [part?.id]);

  const handlePhotoSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !part) return;
    setUploading(true);
    try {
      await onUploadPartPhoto(part, file);
    } finally {
      setUploading(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!part) {
      onWarn('No item selected', 'Select an item using the red DETAIL button in Item Search.');
      return;
    }
    if (part.currentStock <= 0) {
      onWarn('Out of stock', `${part.itemCode} currently has 0 stock available.`);
      return;
    }
    if (!Number.isFinite(quantity) || quantity < 1) {
      onWarn('Invalid quantity', 'Enter a quantity of at least 1.');
      return;
    }
    if (quantity > part.currentStock) {
      onWarn(
        'Quantity exceeds stock',
        `Maximum available stock for ${part.itemCode} is ${part.currentStock} ${part.unit}.`
      );
      return;
    }
    const cleanReason = reason.trim();
    if (!cleanReason) {
      onWarn('Reason required', 'Provide a brief reason for requesting this material.');
      return;
    }

    onAddToCart({
      part,
      itemColor,
      quantity: Math.floor(quantity),
      reason: cleanReason.slice(0, WMS_LIMITS.REASON_MAX),
      warehouseLocation: stockLocation,
      factoryArea,
    });
    setQuantity(1);
    setReason('');
  };

  return (
    <section className="bg-white border border-slate-200 rounded-lg shadow-xs flex flex-col flex-1 min-w-0">
      <div className="px-4 py-3 border-b border-slate-200 flex items-center justify-between gap-2">
        <h2 className="text-sm font-semibold text-slate-900 tracking-tight">Item Details</h2>
        {part && (
          <span className="text-[11px] font-mono tabular-nums text-slate-600">
            Avail:{' '}
            <strong
              className={
                part.currentStock === 0
                  ? 'text-red-600'
                  : part.currentStock <= part.minStock
                    ? 'text-amber-600'
                    : 'text-emerald-700'
              }
            >
              {part.currentStock} {part.unit}
            </strong>
          </span>
        )}
      </div>

      {!part ? (
        <div className="p-8 flex-1 flex flex-col items-center justify-center text-center text-slate-500">
          <p className="text-sm font-medium text-slate-700">No part selected</p>
          <p className="text-xs mt-1 max-w-[240px]">
            Click the red <span className="font-semibold text-red-600">DETAIL</span> button on any
            row in Item Search to load specifications and request stock.
          </p>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="p-4 flex-1 flex flex-col gap-4">
          <div className="grid grid-cols-1 sm:grid-cols-[minmax(0,1fr)_150px] gap-4 items-start">
            {/* Fields Column */}
            <div className="space-y-2.5">
              <div className="grid grid-cols-[92px_minmax(0,1fr)] items-center gap-2">
                <label className="text-[11px] font-semibold text-slate-600">Item Code</label>
                <input
                  type="text"
                  readOnly
                  value={part.itemCode}
                  className="h-8 px-2.5 text-xs font-mono font-medium bg-slate-50 border border-slate-300 rounded-md text-slate-800"
                />
              </div>

              <div className="grid grid-cols-[92px_minmax(0,1fr)] items-start gap-2">
                <label className="text-[11px] font-semibold text-slate-600 pt-1.5">Item Name</label>
                <textarea
                  readOnly
                  rows={2}
                  value={part.itemName}
                  className="px-2.5 py-1.5 text-xs bg-slate-50 border border-slate-300 rounded-md text-slate-800 resize-none leading-snug"
                />
              </div>

              <div className="grid grid-cols-[92px_minmax(0,1fr)] items-center gap-2">
                <label htmlFor="detail-color" className="text-[11px] font-semibold text-slate-600">
                  Item Color
                </label>
                <select
                  id="detail-color"
                  value={itemColor}
                  onChange={(e) => setItemColor(e.target.value)}
                  className="h-8 px-2.5 text-xs bg-white border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#0097a7]/30 focus:border-[#0097a7]"
                >
                  {part.colors.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-[92px_minmax(0,1fr)] items-center gap-2">
                <label className="text-[11px] font-semibold text-slate-600">Item Unit</label>
                <input
                  type="text"
                  readOnly
                  value={part.unit}
                  className="h-8 px-2.5 text-xs font-mono bg-slate-50 border border-slate-300 rounded-md text-slate-800"
                />
              </div>

              <div className="grid grid-cols-[92px_minmax(0,1fr)] items-center gap-2">
                <label htmlFor="detail-qty" className="text-[11px] font-semibold text-slate-600">
                  Quantity
                </label>
                <input
                  id="detail-qty"
                  type="number"
                  min={1}
                  max={Math.max(1, part.currentStock)}
                  value={quantity}
                  onChange={(e) => setQuantity(Number(e.target.value))}
                  className="h-8 px-2.5 text-xs font-mono tabular-nums bg-white border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#0097a7]/30 focus:border-[#0097a7]"
                />
              </div>

              <div className="grid grid-cols-[92px_minmax(0,1fr)] items-center gap-2">
                <label htmlFor="detail-location" className="text-[11px] font-semibold text-slate-600">
                  Stock Loc
                </label>
                <select
                  id="detail-location"
                  value={stockLocation}
                  onChange={(e) => setStockLocation(e.target.value)}
                  className="h-8 px-2.5 text-xs bg-white border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#0097a7]/30 focus:border-[#0097a7]"
                >
                  {WAREHOUSE_LOCATIONS.map((loc) => (
                    <option key={loc} value={loc}>
                      {loc}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-[92px_minmax(0,1fr)] items-center gap-2">
                <label htmlFor="detail-factory" className="text-[11px] font-semibold text-slate-600">
                  Factory
                </label>
                <select
                  id="detail-factory"
                  value={factoryArea}
                  onChange={(e) => setFactoryArea(e.target.value)}
                  className="h-8 px-2.5 text-xs bg-white border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#0097a7]/30 focus:border-[#0097a7]"
                >
                  {FACTORY_AREAS.map((area) => (
                    <option key={area} value={area}>
                      {area}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-[92px_minmax(0,1fr)] items-start gap-2">
                <label htmlFor="detail-reason" className="text-[11px] font-semibold text-slate-600 pt-1.5">
                  Reason
                </label>
                <textarea
                  id="detail-reason"
                  rows={2}
                  maxLength={WMS_LIMITS.REASON_MAX}
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  placeholder="e.g. baru / preventive replacement"
                  className="px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-md resize-none focus:outline-none focus:ring-2 focus:ring-[#0097a7]/30 focus:border-[#0097a7]"
                />
              </div>
            </div>

            {/* Part Photo Preview & Upload */}
            <div className="flex flex-col items-center gap-2">
              <div className="w-full h-[144px] sm:w-[150px] sm:h-[150px]">
                <PartSchematic
                  iconKey={part.iconKey}
                  itemCode={part.itemCode}
                  photoUrl={partPhotoUrl}
                  alt={part.itemName}
                />
              </div>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                className="hidden"
                onChange={handlePhotoSelect}
              />
              <button
                type="button"
                disabled={uploading}
                onClick={() => fileInputRef.current?.click()}
                className="w-full sm:w-[150px] h-8 px-2 inline-flex items-center justify-center gap-1.5 text-[11px] font-medium text-slate-700 bg-slate-50 hover:bg-slate-100 border border-slate-300 rounded-md transition-colors disabled:opacity-60 whitespace-nowrap"
              >
                <ImagePlus className="w-3.5 h-3.5 text-[#0097a7]" />
                {uploading ? 'Saving...' : partPhotoUrl ? 'Replace Photo' : 'Upload Photo'}
              </button>
              <span className="text-[10px] text-slate-400 text-center leading-tight">
                {part.level1} · {part.level2}
              </span>
            </div>
          </div>

          <div className="mt-auto pt-2 border-t border-slate-100 flex items-center justify-between gap-2">
            <button
              type="submit"
              disabled={part.currentStock <= 0}
              className="h-9 px-4 inline-flex items-center gap-2 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 disabled:bg-slate-300 disabled:cursor-not-allowed rounded-md transition-colors whitespace-nowrap"
            >
              <ShoppingCart className="w-3.5 h-3.5" />
              ADD TO CART
            </button>
            <span className="text-[11px] text-slate-500 truncate">
              Min stock: <strong className="font-mono tabular-nums">{part.minStock}</strong>
            </span>
          </div>
        </form>
      )}
    </section>
  );
}
