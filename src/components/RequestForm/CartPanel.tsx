import { Send, Trash2, XCircle } from 'lucide-react';
import { CartItem } from '../../types/wms';

interface CartPanelProps {
  items: CartItem[];
  selectedIds: string[];
  onToggleRow: (cartId: string) => void;
  onToggleAll: () => void;
  onDeleteSelected: () => void;
  onSubmitRequest: () => void;
  onCancelOrLogout: () => void;
  submitting: boolean;
}

export function CartPanel({
  items,
  selectedIds,
  onToggleRow,
  onToggleAll,
  onDeleteSelected,
  onSubmitRequest,
  onCancelOrLogout,
  submitting,
}: CartPanelProps) {
  const allChecked = items.length > 0 && selectedIds.length === items.length;

  return (
    <section className="bg-white border border-slate-200 rounded-lg shadow-xs overflow-hidden">
      <div className="px-4 py-3 border-b border-slate-200 bg-slate-50 flex items-center justify-between gap-2">
        <h2 className="text-sm font-semibold text-[#00838f]">Select Material / Part</h2>
        <span className="text-xs text-slate-500 font-mono tabular-nums">
          {items.length} {items.length === 1 ? 'item' : 'items'} queued
        </span>
      </div>

      <div className="p-4 overflow-x-auto wms-scroll">
        <table className="w-full text-left border-collapse border border-slate-200 text-xs">
          <thead>
            <tr className="bg-slate-50 text-slate-700 font-semibold border-b border-slate-200">
              <th className="py-2.5 px-2.5 border-r border-slate-200 w-9 text-center">
                <input
                  type="checkbox"
                  checked={allChecked}
                  disabled={items.length === 0}
                  onChange={onToggleAll}
                  aria-label="Select all cart items"
                  className="rounded border-slate-300 text-[#0097a7] focus:ring-[#0097a7]"
                />
              </th>
              <th className="py-2.5 px-3 border-r border-slate-200 whitespace-nowrap">Item Code</th>
              <th className="py-2.5 px-3 border-r border-slate-200 min-w-[200px]">Item Name</th>
              <th className="py-2.5 px-3 border-r border-slate-200 whitespace-nowrap">Item Color</th>
              <th className="py-2.5 px-3 border-r border-slate-200 text-right whitespace-nowrap">
                Quantity
              </th>
              <th className="py-2.5 px-3 border-r border-slate-200 whitespace-nowrap">Item Unit</th>
              <th className="py-2.5 px-3 border-r border-slate-200 min-w-[120px]">Reason</th>
              <th className="py-2.5 px-3 border-r border-slate-200 whitespace-nowrap">
                Factory Area
              </th>
              <th className="py-2.5 px-3 whitespace-nowrap">Warehouse Location</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200">
            {items.length === 0 ? (
              <tr>
                <td colSpan={9} className="py-8 text-center text-slate-500">
                  No materials added yet. Choose an item from Item Search, confirm quantity and
                  reason, and click <span className="font-semibold text-emerald-700">ADD TO CART</span>.
                </td>
              </tr>
            ) : (
              items.map((item) => {
                const checked = selectedIds.includes(item.cartId);
                return (
                  <tr
                    key={item.cartId}
                    className={`transition-colors ${
                      checked ? 'bg-red-50/60' : 'hover:bg-slate-50'
                    }`}
                  >
                    <td className="py-2.5 px-2.5 border-r border-slate-200 text-center">
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => onToggleRow(item.cartId)}
                        aria-label={`Select ${item.itemCode}`}
                        className="rounded border-slate-300 text-[#0097a7] focus:ring-[#0097a7]"
                      />
                    </td>
                    <td className="py-2.5 px-3 border-r border-slate-200 font-mono font-medium text-slate-900 whitespace-nowrap">
                      {item.itemCode}
                    </td>
                    <td className="py-2.5 px-3 border-r border-slate-200 font-medium text-slate-800">
                      {item.itemName}
                    </td>
                    <td className="py-2.5 px-3 border-r border-slate-200 font-mono text-slate-700 whitespace-nowrap">
                      {item.itemColor}
                    </td>
                    <td className="py-2.5 px-3 border-r border-slate-200 text-right font-mono tabular-nums font-semibold text-slate-900">
                      {item.quantity}
                    </td>
                    <td className="py-2.5 px-3 border-r border-slate-200 font-mono text-slate-700 whitespace-nowrap">
                      {item.unit}
                    </td>
                    <td className="py-2.5 px-3 border-r border-slate-200 text-slate-700">
                      {item.reason}
                    </td>
                    <td className="py-2.5 px-3 border-r border-slate-200 font-mono text-slate-700 whitespace-nowrap">
                      {item.factoryArea}
                    </td>
                    <td className="py-2.5 px-3 text-slate-700 whitespace-nowrap">
                      {item.warehouseLocation}
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* Footer count & action buttons */}
      <div className="px-4 py-3 border-t border-slate-200 bg-slate-50 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <span className="text-xs font-medium text-slate-700 tabular-nums">
          {items.length === 0
            ? 'Showing 0 to 0 of 0 entries'
            : `Showing 1 to ${items.length} of ${items.length} entries`}
        </span>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={selectedIds.length === 0}
            onClick={onDeleteSelected}
            className="h-9 px-4 inline-flex items-center gap-1.5 text-xs font-semibold text-white bg-red-600 hover:bg-red-700 disabled:bg-red-300 disabled:cursor-not-allowed rounded-md transition-colors whitespace-nowrap"
          >
            <Trash2 className="w-3.5 h-3.5" />
            Delete Selected Items
          </button>

          <button
            type="button"
            disabled={items.length === 0 || submitting}
            onClick={onSubmitRequest}
            className="h-9 px-5 inline-flex items-center gap-1.5 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 disabled:bg-emerald-300 disabled:cursor-not-allowed rounded-md transition-colors whitespace-nowrap"
          >
            <Send className="w-3.5 h-3.5" />
            {submitting ? 'Submitting...' : 'Request'}
          </button>

          <button
            type="button"
            onClick={onCancelOrLogout}
            className="h-9 px-4 inline-flex items-center gap-1.5 text-xs font-semibold text-slate-950 bg-amber-400 hover:bg-amber-500 rounded-md transition-colors whitespace-nowrap"
          >
            <XCircle className="w-3.5 h-3.5" />
            Cancel or LogOUT
          </button>
        </div>
      </div>
    </section>
  );
}
