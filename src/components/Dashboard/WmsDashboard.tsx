import {
  ArrowDown,
  ArrowRight,
  ArrowUp,
  ArrowUpRight,
  Boxes,
  ClipboardList,
  Database,
  Factory,
  Handshake,
  Landmark,
  Package,
  ShoppingCart,
  Users,
  Wallet,
} from 'lucide-react';
import { getRackStats } from '../../data/warehouseLayout';
import { MaterialRequest, PartRecord, RackStatus, TopNavSection } from '../../types/wms';
import { LowStockMeter, ProgressHistogram, Sparkline } from './Sparkline';
import { WarehouseIllustration } from './WarehouseIllustration';
import { WarehouseLayoutGrid } from './WarehouseLayoutGrid';

interface WmsDashboardProps {
  parts: PartRecord[];
  requests: MaterialRequest[];
  rackMap: Record<string, RackStatus>;
  employeeCount: number;
  crmPipelineValue: number;
  crmLeadCount: number;
  erpOrderCount: number;
  mesActiveCount: number;
  isSignedIn: boolean;
  showSeedSuiteButton?: boolean;
  seedingSuite?: boolean;
  onSeedSuite?: () => Promise<void>;
  onNavigate: (section: TopNavSection) => void;
  onUpdateRackStatus: (slotKey: string, status: RackStatus) => void;
  onRequestPart: (part: PartRecord) => void;
}

export function WmsDashboard({
  parts,
  requests,
  rackMap,
  employeeCount,
  crmPipelineValue,
  crmLeadCount,
  erpOrderCount,
  mesActiveCount,
  isSignedIn,
  showSeedSuiteButton = false,
  seedingSuite = false,
  onSeedSuite,
  onNavigate,
  onUpdateRackStatus,
  onRequestPart,
}: WmsDashboardProps) {
  const totalStockUnits = parts.reduce((acc, p) => acc + p.currentStock, 0);
  const lowStockCount = parts.filter((p) => p.currentStock <= p.minStock).length;
  const totalCheckoutUnits = requests.reduce((acc, r) => acc + r.totalQuantity, 0);
  const pendingRequests = requests.filter((r) => r.status === 'Pending').length;
  const dispatchedUnits = requests
    .filter((r) => r.status === 'Issued' || r.status === 'Approved')
    .reduce((acc, r) => acc + r.totalQuantity, 0);
  const totalCheckInUnits = parts.reduce((acc, p) => acc + p.minStock * 2 + p.currentStock, 0);

  const rackStats = getRackStats(rackMap);

  const stockSeries = [18, 22, 19, 28, 24, 32, 27, 36, 30, 38];
  const checkoutSeries = [12, 18, 15, 22, 26, 23, 29, 25, 34, 31];
  const checkinSeries = [20, 25, 22, 31, 29, 36, 32, 41, 35, 38];

  const moduleLaunchers: Array<{
    id: TopNavSection;
    code: string;
    title: string;
    desc: string;
    metric: string;
    icon: typeof Boxes;
    badgeBg: string;
    borderHover: string;
  }> = [
    {
      id: 'storage',
      code: 'WMS',
      title: 'Warehouse Management',
      desc: 'Rack layout & bin occupancy',
      metric: `${rackStats.used}/${rackStats.total} bins`,
      icon: Boxes,
      badgeBg: 'bg-[#ff6b35] text-white',
      borderHover: 'hover:border-[#ff6b35]/60',
    },
    {
      id: 'requester',
      code: 'PRS',
      title: 'Part Requester',
      desc: 'Material cart & requisitions',
      metric: `${pendingRequests} pending`,
      icon: ClipboardList,
      badgeBg: 'bg-[#0097a7] text-white',
      borderHover: 'hover:border-[#0097a7]/60',
    },
    {
      id: 'hrm',
      code: 'HRM',
      title: 'Human Resources',
      desc: 'Directory, shifts & attendance',
      metric: `${employeeCount} staff`,
      icon: Users,
      badgeBg: 'bg-indigo-600 text-white',
      borderHover: 'hover:border-indigo-400',
    },
    {
      id: 'crm',
      code: 'CRM',
      title: 'Customer Relations',
      desc: 'Kanban pipeline, contacts & automation',
      metric: `$${Math.round(crmPipelineValue / 1000)}k · ${crmLeadCount} leads`,
      icon: Handshake,
      badgeBg: 'bg-amber-600 text-white',
      borderHover: 'hover:border-amber-400',
    },
    {
      id: 'finance',
      code: 'FIN',
      title: 'Finance & Accounting',
      desc: 'Cash flow, AR/AP invoices & budgets',
      metric: 'Ledger & AR/AP',
      icon: Wallet,
      badgeBg: 'bg-teal-700 text-white',
      borderHover: 'hover:border-teal-400',
    },
    {
      id: 'purchasing',
      code: 'PRC',
      title: 'Purchasing',
      desc: 'PR approvals, POs & vendors',
      metric: 'Procurement',
      icon: ShoppingCart,
      badgeBg: 'bg-rose-600 text-white',
      borderHover: 'hover:border-rose-400',
    },
    {
      id: 'erp',
      code: 'ERP',
      title: 'Resource Planning',
      desc: 'Purchase & sales orders',
      metric: `${erpOrderCount} orders`,
      icon: Landmark,
      badgeBg: 'bg-emerald-600 text-white',
      borderHover: 'hover:border-emerald-400',
    },
    {
      id: 'mes',
      code: 'MES',
      title: 'Manufacturing Exec.',
      desc: 'Work orders & QC progress',
      metric: `${mesActiveCount} active WOs`,
      icon: Factory,
      badgeBg: 'bg-sky-600 text-white',
      borderHover: 'hover:border-sky-400',
    },
  ];

  return (
    <div className="space-y-4">
      {/* Main Company Management Module Launcher */}
      <section className="bg-white border border-stone-200/90 rounded-2xl p-4 sm:p-5 shadow-xs space-y-3.5">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
          <div>
            <h2 className="text-sm font-semibold text-stone-900">Company Modules</h2>
            <p className="text-xs text-stone-500">
              Launch any PT Sepuh Trismatek Nusa department workspace from one command center.
            </p>
          </div>
          {isSignedIn && showSeedSuiteButton && onSeedSuite && (
            <button
              type="button"
              onClick={onSeedSuite}
              disabled={seedingSuite}
              className="h-8 px-3 rounded-lg bg-stone-900 hover:bg-stone-800 disabled:bg-stone-400 text-white text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer transition-colors"
            >
              <Database className="w-3.5 h-3.5" />
              {seedingSuite ? 'Saving to Firestore...' : 'Save Sample Suite Data to Firestore'}
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
          {moduleLaunchers.map((mod) => {
            const Icon = mod.icon;
            return (
              <button
                key={mod.id}
                type="button"
                onClick={() => onNavigate(mod.id)}
                className={`group text-left p-3 rounded-xl border border-stone-200/90 bg-stone-50/50 hover:bg-white hover:shadow-sm transition-all flex flex-col justify-between gap-3 cursor-pointer ${mod.borderHover}`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span
                    className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 ${mod.badgeBg}`}
                  >
                    <Icon className="w-4.5 h-4.5" />
                  </span>
                  <span className="text-[11px] font-mono font-bold text-stone-500 group-hover:text-stone-900">
                    {mod.code}
                  </span>
                </div>
                <div>
                  <p className="text-xs font-semibold text-stone-900 leading-snug">{mod.title}</p>
                  <p className="text-[11px] text-stone-500 mt-0.5 leading-snug">{mod.desc}</p>
                </div>
                <div className="pt-2 border-t border-stone-200/70 flex items-center justify-between text-[11px]">
                  <span className="font-mono tabular-nums font-semibold text-stone-700">
                    {mod.metric}
                  </span>
                  <ArrowUpRight className="w-3.5 h-3.5 text-stone-400 group-hover:text-stone-800 transition-colors" />
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Upper Band: Headline + KPI Cards flanking Isometric Warehouse */}
      <div className="grid grid-cols-1 lg:grid-cols-[260px_minmax(0,1fr)_260px] gap-4 items-stretch">
        {/* Left Column: Title + 2 KPI Cards */}
        <div className="flex flex-col gap-3 min-w-0">
          <div className="pb-1">
            <h1 className="text-2xl sm:text-[26px] font-semibold leading-tight tracking-tight text-stone-900">
              Trixula Operations Suite
            </h1>
            <p className="text-xs text-stone-500 mt-1.5 leading-relaxed">
              Live WMS overview paired with Part Requester, HRM, CRM, ERP, and MES modules.
            </p>
            <button
              type="button"
              onClick={() => onNavigate('requester')}
              className="mt-3 h-8 px-3.5 inline-flex items-center gap-1.5 text-xs font-semibold text-white bg-[#0097a7] hover:bg-[#00838f] rounded-lg transition-colors whitespace-nowrap shadow-xs cursor-pointer"
            >
              <ClipboardList className="w-3.5 h-3.5" />
              Open Part Requester
            </button>
          </div>

          {/* Product Stock Card */}
          <div className="bg-white border border-stone-200/90 rounded-2xl p-4 shadow-xs flex flex-col justify-between gap-2.5">
            <div className="flex items-center justify-between">
              <span className="w-7 h-7 rounded-full bg-[#ff6b35] text-white flex items-center justify-center shrink-0">
                <Package className="w-3.5 h-3.5" />
              </span>
              <button
                type="button"
                onClick={() => onNavigate('products')}
                className="p-1 text-stone-400 hover:text-stone-800 rounded transition-colors"
                title="View Products"
                aria-label="Open Products"
              >
                <ArrowUpRight className="w-4 h-4" />
              </button>
            </div>
            <div>
              <p className="text-xs text-stone-500">Product Stock</p>
              <div className="flex items-end justify-between gap-2 mt-0.5">
                <p className="text-xl font-semibold font-mono tabular-nums text-stone-900">
                  {totalStockUnits.toLocaleString()}{' '}
                  <span className="text-xs font-sans font-normal text-stone-500">Units</span>
                </p>
                <Sparkline values={stockSeries} className="w-20 h-9 shrink-0" />
              </div>
              <p className="text-[11px] text-stone-500 mt-1.5">
                <span className="text-emerald-700 font-semibold font-mono tabular-nums">
                  {parts.length} SKUs
                </span>{' '}
                · active inventory
              </p>
            </div>
          </div>

          {/* Total Checkout Card */}
          <div className="bg-white border border-stone-200/90 rounded-2xl p-4 shadow-xs flex flex-col justify-between gap-2.5">
            <div className="flex items-center justify-between">
              <span className="w-7 h-7 rounded-full bg-[#ff6b35] text-white flex items-center justify-center shrink-0">
                <ArrowUp className="w-3.5 h-3.5" />
              </span>
              <button
                type="button"
                onClick={() => onNavigate('history')}
                className="p-1 text-stone-400 hover:text-stone-800 rounded transition-colors"
                title="View Request History"
                aria-label="Open History"
              >
                <ArrowUpRight className="w-4 h-4" />
              </button>
            </div>
            <div>
              <p className="text-xs text-stone-500">Total Checkout</p>
              <div className="flex items-end justify-between gap-2 mt-0.5">
                <p className="text-xl font-semibold font-mono tabular-nums text-stone-900">
                  {totalCheckoutUnits.toLocaleString()}
                </p>
                <Sparkline values={checkoutSeries} stroke="#f97316" className="w-20 h-9 shrink-0" />
              </div>
              <p className="text-[11px] text-stone-500 mt-1.5">
                <span className="text-emerald-700 font-semibold font-mono tabular-nums">
                  {requests.length} req
                </span>{' '}
                · submitted requests
              </p>
            </div>
          </div>
        </div>

        {/* Center Stage: Architectural Isometric Warehouse */}
        <div className="flex items-center justify-center min-h-[260px] lg:min-h-0 px-2">
          <WarehouseIllustration />
        </div>

        {/* Right Column: Check-in & Low Stock Cards */}
        <div className="flex flex-col justify-center gap-3 min-w-0">
          {/* Total Check-in Card */}
          <div className="bg-white border border-stone-200/90 rounded-2xl p-4 shadow-xs flex flex-col justify-between gap-2.5">
            <div className="flex items-center justify-between">
              <span className="w-7 h-7 rounded-full bg-[#ff6b35] text-white flex items-center justify-center shrink-0">
                <ArrowDown className="w-3.5 h-3.5" />
              </span>
              <button
                type="button"
                onClick={() => onNavigate('products')}
                className="p-1 text-stone-400 hover:text-stone-800 rounded transition-colors"
                title="View Products"
                aria-label="Open Inventory Stock In"
              >
                <ArrowUpRight className="w-4 h-4" />
              </button>
            </div>
            <div>
              <p className="text-xs text-stone-500">Total Capacity</p>
              <div className="flex items-end justify-between gap-2 mt-0.5">
                <p className="text-xl font-semibold font-mono tabular-nums text-stone-900">
                  {totalCheckInUnits.toLocaleString()}
                </p>
                <Sparkline values={checkinSeries} className="w-20 h-9 shrink-0" />
              </div>
              <p className="text-[11px] text-stone-500 mt-1.5">
                <span className="text-emerald-700 font-semibold font-mono tabular-nums">
                  {rackStats.total} bins
                </span>{' '}
                · mapped storage slots
              </p>
            </div>
          </div>

          {/* Low Stock Item Card */}
          <div className="bg-white border border-stone-200/90 rounded-2xl p-4 shadow-xs flex flex-col justify-between gap-3">
            <div className="flex items-center justify-between">
              <p className="text-xs font-medium text-stone-600">Low Stock Item</p>
              <button
                type="button"
                onClick={() => onNavigate('products')}
                className="p-1 text-stone-400 hover:text-stone-800 rounded transition-colors"
                title="Inspect Low Stock"
                aria-label="Open Low Stock Items"
              >
                <ArrowUpRight className="w-4 h-4" />
              </button>
            </div>
            <div>
              <p className="text-xl font-semibold font-mono tabular-nums text-stone-900">
                {lowStockCount}{' '}
                <span className="text-xs font-sans font-normal text-stone-500">
                  {lowStockCount === 1 ? 'Product' : 'Products'}
                </span>
              </p>
              <p className="text-[11px] text-stone-500 mt-0.5">At or below min threshold</p>
            </div>
            <LowStockMeter value={lowStockCount} max={Math.max(16, parts.length)} />
          </div>
        </div>
      </div>

      {/* Lower Band: Summary Progress + Warehouse Summary + Interactive Warehouse Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 xl:grid-cols-[235px_225px_minmax(0,1fr)] gap-4 items-stretch">
        {/* Summary Progress Card */}
        <section className="lg:col-span-5 xl:col-span-1 bg-white border border-stone-200/90 rounded-2xl p-4 shadow-xs flex flex-col justify-between gap-4">
          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold text-stone-900">Summary progress</h2>
              <button
                type="button"
                onClick={() => onNavigate('storage')}
                className="p-1 text-stone-400 hover:text-stone-800 rounded"
                aria-label="Open Storage Layout"
              >
                <ArrowUpRight className="w-4 h-4" />
              </button>
            </div>
            <div className="flex items-center gap-3 text-[11px] text-stone-600 flex-wrap">
              <span className="inline-flex items-center gap-1">
                <span className="w-2.5 h-2.5 rounded-full bg-[#ff6b35]" /> Full
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="w-2.5 h-2.5 rounded-full bg-amber-400" /> Not Full
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="w-2.5 h-2.5 rounded-full bg-stone-200 border border-stone-300" />{' '}
                Empty
              </span>
            </div>
          </div>

          <ProgressHistogram
            emptyPct={rackStats.emptyPct}
            fullPct={rackStats.fullPct}
            partialPct={rackStats.partialPct}
          />
        </section>

        {/* Warehouse Summary Card */}
        <section className="lg:col-span-7 xl:col-span-1 bg-white border border-stone-200/90 rounded-2xl p-4 shadow-xs flex flex-col justify-between gap-3">
          <div>
            <h2 className="text-sm font-semibold text-stone-900 mb-3">Warehouse Summary</h2>
            <dl className="space-y-2 text-xs">
              <div className="flex items-center justify-between gap-2">
                <dt className="text-stone-500">Pending requests</dt>
                <dd className="font-mono tabular-nums font-medium text-stone-900">
                  {pendingRequests}
                </dd>
              </div>
              <div className="flex items-center justify-between gap-2">
                <dt className="text-stone-500">Items dispatched</dt>
                <dd className="font-mono tabular-nums font-medium text-stone-900">
                  {dispatchedUnits}
                </dd>
              </div>
              <div className="flex items-center justify-between gap-2">
                <dt className="text-stone-500">Low stock alerts</dt>
                <dd className="font-mono tabular-nums font-medium text-[#ea580c]">
                  {lowStockCount}
                </dd>
              </div>
              <div className="flex items-center justify-between gap-2">
                <dt className="text-stone-500">Inventory products</dt>
                <dd>
                  <button
                    type="button"
                    onClick={() => onNavigate('products')}
                    className="text-[#00838f] font-medium hover:underline"
                  >
                    View
                  </button>
                </dd>
              </div>

              <div className="border-t border-stone-100 my-2 pt-2 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <dt className="text-stone-500">Zones</dt>
                  <dd className="font-mono tabular-nums font-medium text-stone-900">3</dd>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <dt className="text-stone-500">Lines</dt>
                  <dd className="font-mono tabular-nums font-medium text-stone-900">24</dd>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <dt className="text-stone-500">Total units</dt>
                  <dd className="font-mono tabular-nums font-medium text-stone-900">
                    {totalStockUnits.toLocaleString()}
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <dt className="text-stone-500">Available spaces</dt>
                  <dd className="font-mono tabular-nums font-medium text-stone-900">
                    {rackStats.empty}
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <dt className="text-stone-500">Locations used</dt>
                  <dd className="font-mono tabular-nums font-medium text-stone-900">
                    {rackStats.used}
                  </dd>
                </div>
              </div>
            </dl>
          </div>

          <button
            type="button"
            onClick={() => onNavigate('storage')}
            className="pt-2 border-t border-stone-100 flex items-center justify-between text-xs font-semibold text-stone-800 hover:text-[#ea580c] transition-colors"
          >
            <span>View All</span>
            <span className="w-6 h-6 rounded-full bg-[#ff6b35] text-white flex items-center justify-center">
              <ArrowRight className="w-3.5 h-3.5" />
            </span>
          </button>
        </section>

        {/* Warehouse Layout Matrix Card */}
        <section className="lg:col-span-12 xl:col-span-1 bg-white border border-stone-200/90 rounded-2xl p-4 shadow-xs min-w-0 flex flex-col gap-3">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
            <div>
              <h2 className="text-sm font-semibold text-stone-900">Warehouse layout</h2>
              <p className="text-[11px] text-stone-500">
                Click any rack slot to inspect its assigned part or update occupancy.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-4 text-[11px] text-stone-600">
              <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
                <span className="w-4 h-1 rounded-full bg-[#ff6b35]" /> Rack is Full
              </span>
              <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
                <span className="w-4 h-1 rounded-full bg-stone-200 border border-stone-300" /> Empty
                Rack
              </span>
              <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
                <span className="w-4 h-1 rounded-full bg-amber-400" /> Rack Not Full
              </span>
              <span className="font-mono text-stone-500 whitespace-nowrap">
                <strong className="text-stone-800">L</strong> : Line
              </span>
            </div>
          </div>

          <WarehouseLayoutGrid
            rackMap={rackMap}
            parts={parts}
            onUpdateRackStatus={onUpdateRackStatus}
            onRequestPart={onRequestPart}
            compact
          />
        </section>
      </div>
    </div>
  );
}
