import React, { useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, Search } from 'lucide-react';
import { PartRecord } from '../../types/wms';

interface ItemSearchPanelProps {
  parts: PartRecord[];
  selectedPartId: string | null;
  onSelectPart: (part: PartRecord) => void;
}

export function ItemSearchPanel({ parts, selectedPartId, onSelectPart }: ItemSearchPanelProps) {
  const [level1, setLevel1] = useState('ASSEMBLY BY HAND');
  const [level2, setLevel2] = useState('ALL');
  const [level3, setLevel3] = useState('ALL');
  const [itemCodeInput, setItemCodeInput] = useState('');
  const [mainLevelInput, setMainLevelInput] = useState('MCS');
  const [pageSize, setPageSize] = useState(5);
  const [page, setPage] = useState(1);

  // Active applied filters (updated immediately on dropdown change or SEARCH button)
  const [applied, setApplied] = useState({
    level1: 'ASSEMBLY BY HAND',
    level2: 'ALL',
    level3: 'ALL',
    itemCode: '',
    mainLevel: 'MCS',
  });

  const level1Options = useMemo(
    () => Array.from(new Set(parts.map((p) => p.level1))).sort(),
    [parts]
  );

  const level2Options = useMemo(() => {
    const filtered = level1 === 'ALL' ? parts : parts.filter((p) => p.level1 === level1);
    return Array.from(new Set(filtered.map((p) => p.level2))).sort();
  }, [parts, level1]);

  const level3Options = useMemo(() => {
    const filtered = parts.filter((p) => {
      if (level1 !== 'ALL' && p.level1 !== level1) return false;
      if (level2 !== 'ALL' && p.level2 !== level2) return false;
      return true;
    });
    return Array.from(new Set(filtered.map((p) => p.level3).filter(Boolean))).sort();
  }, [parts, level1, level2]);

  const filteredParts = useMemo(() => {
    const codeQuery = applied.itemCode.trim().toLowerCase();
    const mainQuery = applied.mainLevel.trim().toLowerCase();

    return parts.filter((part) => {
      if (applied.level1 !== 'ALL' && part.level1 !== applied.level1) return false;
      if (applied.level2 !== 'ALL' && part.level2 !== applied.level2) return false;
      if (applied.level3 !== 'ALL' && part.level3 !== applied.level3) return false;
      if (
        codeQuery &&
        !part.itemCode.toLowerCase().includes(codeQuery) &&
        !part.itemName.toLowerCase().includes(codeQuery)
      ) {
        return false;
      }
      if (mainQuery && !part.mainLevel.toLowerCase().includes(mainQuery)) return false;
      return true;
    });
  }, [parts, applied]);

  const totalPages = Math.max(1, Math.ceil(filteredParts.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const startIndex = (safePage - 1) * pageSize;
  const pageRows = filteredParts.slice(startIndex, startIndex + pageSize);

  const handleSearch = (e?: React.FormEvent) => {
    e?.preventDefault();
    setApplied({
      level1,
      level2,
      level3,
      itemCode: itemCodeInput,
      mainLevel: mainLevelInput,
    });
    setPage(1);
  };

  const handleReset = () => {
    setLevel1('ALL');
    setLevel2('ALL');
    setLevel3('ALL');
    setItemCodeInput('');
    setMainLevelInput('');
    setApplied({ level1: 'ALL', level2: 'ALL', level3: 'ALL', itemCode: '', mainLevel: '' });
    setPage(1);
  };

  const handleLevel1Change = (value: string) => {
    setLevel1(value);
    setLevel2('ALL');
    setLevel3('ALL');
    const inferredMain =
      value === 'ASSEMBLY BY HAND'
        ? 'MCS'
        : value === 'ELECTRICAL'
          ? 'ELC'
          : value === 'MECHANICAL'
            ? 'MEC'
            : value === 'PNEUMATIC'
              ? 'PNM'
              : '';
    setMainLevelInput(inferredMain);
    setApplied({
      level1: value,
      level2: 'ALL',
      level3: 'ALL',
      itemCode: itemCodeInput,
      mainLevel: inferredMain,
    });
    setPage(1);
  };

  const handleLevel2Change = (value: string) => {
    setLevel2(value);
    setLevel3('ALL');
    setApplied((prev) => ({ ...prev, level2: value, level3: 'ALL' }));
    setPage(1);
  };

  const handleLevel3Change = (value: string) => {
    setLevel3(value);
    setApplied((prev) => ({ ...prev, level3: value }));
    setPage(1);
  };

  return (
    <section className="bg-white border border-slate-200 rounded-lg shadow-xs flex flex-col flex-1 min-w-0">
      <div className="px-4 py-3 border-b border-slate-200 flex items-center justify-between gap-2">
        <h2 className="text-sm font-semibold text-slate-900 tracking-tight">Item Search</h2>
        <button
          type="button"
          onClick={handleReset}
          className="text-xs font-medium text-[#0097a7] hover:text-[#00838f] hover:underline whitespace-nowrap"
        >
          Show All SKUs
        </button>
      </div>

      <form onSubmit={handleSearch} className="p-4 space-y-3">
        {/* Cascading Levels */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
          <div>
            <label htmlFor="filter-level-1" className="block text-[11px] font-semibold text-slate-600 mb-1">
              Level 1
            </label>
            <select
              id="filter-level-1"
              value={level1}
              onChange={(e) => handleLevel1Change(e.target.value)}
              className="w-full h-9 px-2.5 text-xs bg-white border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#0097a7]/30 focus:border-[#0097a7]"
            >
              <option value="ALL">All Levels</option>
              {level1Options.map((opt) => (
                <option key={opt} value={opt}>
                  {opt}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="filter-level-2" className="block text-[11px] font-semibold text-slate-600 mb-1">
              Level 2
            </label>
            <select
              id="filter-level-2"
              value={level2}
              onChange={(e) => handleLevel2Change(e.target.value)}
              className="w-full h-9 px-2.5 text-xs bg-white border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#0097a7]/30 focus:border-[#0097a7]"
            >
              <option value="ALL">**ALL**</option>
              {level2Options.map((opt) => (
                <option key={opt} value={opt}>
                  {opt}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="filter-level-3" className="block text-[11px] font-semibold text-slate-600 mb-1">
              Level 3
            </label>
            <select
              id="filter-level-3"
              value={level3}
              onChange={(e) => handleLevel3Change(e.target.value)}
              className="w-full h-9 px-2.5 text-xs bg-white border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#0097a7]/30 focus:border-[#0097a7]"
            >
              <option value="ALL">**ALL**</option>
              {level3Options.map((opt) => (
                <option key={opt} value={opt}>
                  {opt}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Code & Main Level + Search button */}
        <div className="grid grid-cols-1 sm:grid-cols-[minmax(0,1.4fr)_minmax(0,0.8fr)_auto] gap-2.5 items-end">
          <div>
            <label htmlFor="filter-item-code" className="block text-[11px] font-semibold text-slate-600 mb-1">
              Search by Item Code / Name
            </label>
            <input
              id="filter-item-code"
              type="text"
              value={itemCodeInput}
              onChange={(e) => setItemCodeInput(e.target.value)}
              placeholder="e.g. MCSANY0001416"
              className="w-full h-9 px-2.5 text-xs font-mono bg-white border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#0097a7]/30 focus:border-[#0097a7]"
            />
          </div>

          <div>
            <label htmlFor="filter-main-level" className="block text-[11px] font-semibold text-slate-600 mb-1">
              Main Level
            </label>
            <input
              id="filter-main-level"
              type="text"
              value={mainLevelInput}
              onChange={(e) => setMainLevelInput(e.target.value.toUpperCase())}
              placeholder="MCS"
              className="w-full h-9 px-2.5 text-xs font-mono bg-slate-50 border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#0097a7]/30 focus:border-[#0097a7]"
            />
          </div>

          <button
            type="submit"
            className="h-9 px-4 inline-flex items-center justify-center gap-1.5 text-xs font-semibold text-white bg-[#0097a7] hover:bg-[#00838f] rounded-md transition-colors whitespace-nowrap shrink-0"
          >
            <Search className="w-3.5 h-3.5" />
            SEARCH
          </button>
        </div>
      </form>

      {/* Show entries bar */}
      <div className="px-4 pb-2 flex items-center justify-between gap-2 text-xs text-slate-600">
        <label className="inline-flex items-center gap-1.5">
          <span>Show</span>
          <select
            value={pageSize}
            onChange={(e) => {
              setPageSize(Number(e.target.value));
              setPage(1);
            }}
            className="h-7 px-1.5 bg-white border border-slate-300 rounded text-xs font-mono tabular-nums focus:outline-none focus:border-[#0097a7]"
          >
            <option value={2}>2</option>
            <option value={5}>5</option>
            <option value={8}>8</option>
            <option value={15}>15</option>
          </select>
          <span>entries</span>
        </label>
        <span className="text-[11px] text-slate-500 font-mono tabular-nums">
          {filteredParts.length} matching
        </span>
      </div>

      {/* Data Table */}
      <div className="px-4 overflow-x-auto wms-scroll flex-1">
        <table className="w-full text-left border-collapse border border-slate-200 text-xs">
          <thead>
            <tr className="bg-slate-50 text-slate-700 font-semibold border-b border-slate-200">
              <th className="py-2 px-2 border-r border-slate-200 w-9 text-center">No</th>
              <th className="py-2 px-2.5 border-r border-slate-200 whitespace-nowrap">Item Code</th>
              <th className="py-2 px-2.5 border-r border-slate-200 min-w-[160px]">Item Name</th>
              <th className="py-2 px-2 border-r border-slate-200 text-right whitespace-nowrap">Stock</th>
              <th className="py-2 px-2 text-center whitespace-nowrap">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200">
            {pageRows.length === 0 ? (
              <tr>
                <td colSpan={5} className="py-8 text-center text-slate-500">
                  No spare parts match your filter criteria.
                  <button
                    type="button"
                    onClick={handleReset}
                    className="ml-2 text-[#0097a7] font-medium hover:underline"
                  >
                    Clear filters
                  </button>
                </td>
              </tr>
            ) : (
              pageRows.map((part, idx) => {
                const isSelected = part.id === selectedPartId;
                const isLow = part.currentStock <= part.minStock;
                return (
                  <tr
                    key={part.id}
                    className={`transition-colors ${
                      isSelected ? 'bg-[#e0f7fa]/60' : 'hover:bg-slate-50'
                    }`}
                  >
                    <td className="py-2 px-2 border-r border-slate-200 text-center font-mono tabular-nums text-slate-500">
                      {startIndex + idx + 1}
                    </td>
                    <td className="py-2 px-2.5 border-r border-slate-200 font-mono font-medium text-slate-900 whitespace-nowrap">
                      {part.itemCode}
                    </td>
                    <td className="py-2 px-2.5 border-r border-slate-200 text-slate-700 leading-snug">
                      {part.itemName}
                    </td>
                    <td
                      className={`py-2 px-2 border-r border-slate-200 text-right font-mono tabular-nums font-semibold whitespace-nowrap ${
                        part.currentStock === 0
                          ? 'text-red-600'
                          : isLow
                            ? 'text-amber-600'
                            : 'text-slate-800'
                      }`}
                    >
                      {part.currentStock}
                    </td>
                    <td className="py-1.5 px-2 text-center">
                      <button
                        type="button"
                        onClick={() => onSelectPart(part)}
                        className="px-2.5 py-1 text-[11px] font-semibold text-white bg-red-600 hover:bg-red-700 rounded transition-colors whitespace-nowrap"
                      >
                        DETAIL
                      </button>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination Footer */}
      <div className="px-4 py-3 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600 mt-auto">
        <span className="tabular-nums">
          {filteredParts.length === 0
            ? 'Showing 0 entries'
            : `Showing ${startIndex + 1} to ${Math.min(startIndex + pageSize, filteredParts.length)} of ${filteredParts.length} entries`}
        </span>

        <div className="inline-flex items-center border border-slate-300 rounded-md overflow-hidden">
          <button
            type="button"
            disabled={safePage <= 1}
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            className="px-2.5 py-1 bg-white hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed border-r border-slate-300 inline-flex items-center gap-0.5"
          >
            <ChevronLeft className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Previous</span>
          </button>
          {Array.from({ length: totalPages }, (_, i) => i + 1)
            .slice(Math.max(0, safePage - 2), Math.min(totalPages, safePage + 2))
            .map((p) => (
              <button
                key={p}
                type="button"
                onClick={() => setPage(p)}
                className={`px-2.5 py-1 border-r border-slate-300 font-mono tabular-nums transition-colors ${
                  p === safePage
                    ? 'bg-[#0097a7] text-white font-semibold'
                    : 'bg-white text-slate-700 hover:bg-slate-50'
                }`}
              >
                {p}
              </button>
            ))}
          <button
            type="button"
            disabled={safePage >= totalPages}
            onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            className="px-2.5 py-1 bg-white hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed inline-flex items-center gap-0.5"
          >
            <span className="hidden sm:inline">Next</span>
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </section>
  );
}
