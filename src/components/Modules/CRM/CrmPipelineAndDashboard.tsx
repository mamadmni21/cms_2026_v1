import { useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BarChart3,
  Calendar,
  Plus,
  Trash2,
  TrendingUp,
} from 'lucide-react';
import { canDeleteRecords } from '../../../modules/crm/domain/crmEngine';
import {
  CrmDeal,
  CrmRole,
  CrmStageConfig,
  CrmWorkspaceState,
} from '../../../modules/crm/domain/types';

const formatUsd = (val: number) => `$${Math.round(val).toLocaleString('en-US')}`;

const STAGE_BG: Record<string, string> = {
  indigo: 'border-t-indigo-500',
  sky: 'border-t-sky-500',
  amber: 'border-t-amber-500',
  orange: 'border-t-orange-500',
  emerald: 'border-t-emerald-500',
  stone: 'border-t-stone-400',
  rose: 'border-t-rose-500',
  teal: 'border-t-teal-500',
};

interface CrmDashboardTabProps {
  state: CrmWorkspaceState;
  visibleDeals: CrmDeal[];
}

export function CrmDashboardTab({ state, visibleDeals }: CrmDashboardTabProps) {
  const analytics = useMemo(() => {
    const openDeals = visibleDeals.filter((d) => {
      const st = state.stages.find((s) => s.id === d.stageId);
      return !st?.isClosed;
    });
    const wonDeals = visibleDeals.filter((d) => state.stages.find((s) => s.id === d.stageId)?.isClosed === 'won');
    const lostDeals = visibleDeals.filter((d) => state.stages.find((s) => s.id === d.stageId)?.isClosed === 'lost');
    const activePipeline = openDeals.reduce((s, d) => s + d.value, 0);
    const weightedForecast = openDeals.reduce((s, d) => s + d.value * (d.probability / 100), 0);
    const wonValue = wonDeals.reduce((s, d) => s + d.value, 0);
    const closedCount = wonDeals.length + lostDeals.length;
    const winRate = closedCount > 0 ? Math.round((wonDeals.length / closedCount) * 100) : 0;
    const quota = Math.max(1, state.integrations.monthlyQuota || 250000);
    const quotaAttainment = Math.min(150, Math.round(((wonValue + weightedForecast) / quota) * 100));

    const activityCounts = { Call: 0, Email: 0, Meeting: 0, Note: 0 };
    for (const act of state.activities) {
      activityCounts[act.type] = (activityCounts[act.type] ?? 0) + 1;
    }

    const bySource = new Map<string, number>();
    for (const d of visibleDeals) {
      bySource.set(d.source, (bySource.get(d.source) ?? 0) + d.value);
    }

    return {
      activePipeline,
      weightedForecast,
      wonValue,
      wonCount: wonDeals.length,
      winRate,
      quota,
      quotaAttainment,
      activityCounts,
      bySource: Array.from(bySource.entries()).sort((a, b) => b[1] - a[1]),
      pendingTasks: state.tasks.filter((t) => !t.done).length,
      avgScore:
        visibleDeals.length > 0
          ? Math.round(visibleDeals.reduce((s, d) => s + d.leadScore, 0) / visibleDeals.length)
          : 0,
    };
  }, [state, visibleDeals]);

  const maxStageVal = Math.max(
    1,
    ...state.stages.map((st) =>
      visibleDeals.filter((d) => d.stageId === st.id).reduce((s, d) => s + d.value, 0)
    )
  );

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="bg-white border border-stone-200/90 rounded-2xl p-4 shadow-xs">
          <p className="text-xs text-stone-500">Active Pipeline</p>
          <p className="text-2xl font-semibold font-mono tabular-nums text-amber-700 mt-1">
            {formatUsd(analytics.activePipeline)}
          </p>
          <p className="text-[11px] text-stone-500 mt-0.5">Avg Lead Score: {analytics.avgScore}/100</p>
        </div>
        <div className="bg-white border border-stone-200/90 rounded-2xl p-4 shadow-xs">
          <p className="text-xs text-stone-500">Weighted Forecast</p>
          <p className="text-2xl font-semibold font-mono tabular-nums text-stone-900 mt-1">
            {formatUsd(analytics.weightedForecast)}
          </p>
          <p className="text-[11px] text-stone-500 mt-0.5">Probability-adjusted open deals</p>
        </div>
        <div className="bg-white border border-stone-200/90 rounded-2xl p-4 shadow-xs">
          <p className="text-xs text-stone-500">Win Rate &amp; Closed Won</p>
          <p className="text-2xl font-semibold font-mono tabular-nums text-emerald-700 mt-1">
            {analytics.winRate}%
          </p>
          <p className="text-[11px] font-mono text-stone-500 mt-0.5">
            {analytics.wonCount} won · {formatUsd(analytics.wonValue)}
          </p>
        </div>
        <div className="bg-white border border-stone-200/90 rounded-2xl p-4 shadow-xs">
          <p className="text-xs text-stone-500">Activity &amp; Follow-Ups</p>
          <p className="text-2xl font-semibold font-mono tabular-nums text-indigo-700 mt-1">
            {state.activities.length}
          </p>
          <p className="text-[11px] text-stone-500 mt-0.5">
            {analytics.pendingTasks} open tasks pending
          </p>
        </div>
      </div>

      {/* Forecast vs Quota */}
      <div className="bg-white border border-stone-200/90 rounded-2xl p-4 sm:p-5 shadow-xs space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <TrendingUp className="w-4 h-4 text-amber-600" />
            <h3 className="text-sm font-semibold text-stone-900">Forecast vs Target Quota</h3>
          </div>
          <span className="text-xs font-mono font-semibold text-stone-800">
            {formatUsd(analytics.wonValue + analytics.weightedForecast)} / {formatUsd(analytics.quota)}{' '}
            ({analytics.quotaAttainment}%)
          </span>
        </div>
        <div className="h-3 rounded-full bg-stone-100 overflow-hidden flex">
          <div
            className="h-full bg-emerald-600"
            style={{ width: `${Math.min(100, (analytics.wonValue / analytics.quota) * 100)}%` }}
            title={`Won: ${formatUsd(analytics.wonValue)}`}
          />
          <div
            className="h-full bg-amber-400"
            style={{
              width: `${Math.min(
                100 - Math.min(100, (analytics.wonValue / analytics.quota) * 100),
                (analytics.weightedForecast / analytics.quota) * 100
              )}%`,
            }}
            title={`Weighted Forecast: ${formatUsd(analytics.weightedForecast)}`}
          />
        </div>
        <div className="flex flex-wrap gap-4 text-[11px] text-stone-600">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-sm bg-emerald-600" /> Won: {formatUsd(analytics.wonValue)}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-sm bg-amber-400" /> Weighted Forecast: {formatUsd(analytics.weightedForecast)}
          </span>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Pipeline by Stage */}
        <div className="bg-white border border-stone-200/90 rounded-2xl p-4 sm:p-5 shadow-xs space-y-3">
          <h3 className="text-sm font-semibold text-stone-900 flex items-center gap-2">
            <BarChart3 className="w-4 h-4 text-amber-600" /> Pipeline by Stage
          </h3>
          <div className="space-y-2.5">
            {state.stages.map((st) => {
              const deals = visibleDeals.filter((d) => d.stageId === st.id);
              const val = deals.reduce((s, d) => s + d.value, 0);
              const pct = Math.round((val / maxStageVal) * 100);
              return (
                <div key={st.id} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-stone-700">
                      {st.label} <span className="text-stone-400">({deals.length})</span>
                    </span>
                    <span className="font-mono tabular-nums font-semibold text-stone-900">
                      {formatUsd(val)}
                    </span>
                  </div>
                  <div className="h-2 rounded-full bg-stone-100 overflow-hidden">
                    <div
                      className={`h-full rounded-full ${
                        st.isClosed === 'won'
                          ? 'bg-emerald-500'
                          : st.isClosed === 'lost'
                          ? 'bg-stone-400'
                          : 'bg-amber-500'
                      }`}
                      style={{ width: `${val > 0 ? Math.max(4, pct) : 0}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Activity Volume & Lead Sources */}
        <div className="bg-white border border-stone-200/90 rounded-2xl p-4 sm:p-5 shadow-xs space-y-4">
          <div>
            <h3 className="text-sm font-semibold text-stone-900 mb-2.5">Activity Volume</h3>
            <div className="grid grid-cols-4 gap-2">
              {Object.entries(analytics.activityCounts).map(([type, count]) => (
                <div key={type} className="p-2.5 rounded-xl bg-stone-50 border border-stone-200/80 text-center">
                  <p className="text-lg font-mono font-semibold text-stone-900">{count}</p>
                  <p className="text-[11px] text-stone-500">{type}</p>
                </div>
              ))}
            </div>
          </div>
          <div>
            <h3 className="text-sm font-semibold text-stone-900 mb-2">Pipeline Value by Source</h3>
            <div className="space-y-1.5">
              {analytics.bySource.map(([source, value]) => (
                <div key={source} className="flex items-center justify-between text-xs py-1 border-b border-stone-100 last:border-0">
                  <span className="text-stone-700">{source}</span>
                  <span className="font-mono font-semibold text-stone-900">{formatUsd(value)}</span>
                </div>
              ))}
              {analytics.bySource.length === 0 && (
                <p className="text-xs text-stone-400">No deals available yet.</p>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

interface CrmKanbanTabProps {
  stages: CrmStageConfig[];
  deals: CrmDeal[];
  accountsById: Map<string, string>;
  role: CrmRole;
  onOpenNewDeal: () => void;
  onMoveDeal: (dealId: string, newStageId: string) => void;
  onDeleteDeal: (deal: CrmDeal) => void;
}

export function CrmKanbanTab({
  stages,
  deals,
  accountsById,
  role,
  onOpenNewDeal,
  onMoveDeal,
  onDeleteDeal,
}: CrmKanbanTabProps) {
  const [draggingDealId, setDraggingDealId] = useState<string | null>(null);
  const [dragOverStage, setDragOverStage] = useState<string | null>(null);
  const allowDelete = canDeleteRecords(role);

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-xs text-stone-500">
          Drag deals between columns or use arrow buttons. Moving a deal recalculates probability,
          lead score, and runs active automation rules.
        </p>
        <button
          type="button"
          onClick={onOpenNewDeal}
          className="h-8 px-3 rounded-lg bg-amber-600 hover:bg-amber-700 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" /> New Deal
        </button>
      </div>

      <div className="flex gap-3 overflow-x-auto pb-3 wms-scroll">
        {stages.map((stage, stageIdx) => {
          const colDeals = deals.filter((d) => d.stageId === stage.id);
          const colTotal = colDeals.reduce((s, d) => s + d.value, 0);
          return (
            <div
              key={stage.id}
              onDragOver={(e) => {
                e.preventDefault();
                setDragOverStage(stage.id);
              }}
              onDragLeave={() => setDragOverStage((prev) => (prev === stage.id ? null : prev))}
              onDrop={(e) => {
                e.preventDefault();
                const id = draggingDealId || e.dataTransfer.getData('text/plain');
                if (id) onMoveDeal(id, stage.id);
                setDraggingDealId(null);
                setDragOverStage(null);
              }}
              className={`min-w-[260px] w-[260px] shrink-0 rounded-2xl border bg-stone-50/90 border-t-4 flex flex-col max-h-[640px] transition-colors ${
                STAGE_BG[stage.color] ?? 'border-t-stone-400'
              } ${dragOverStage === stage.id ? 'border-amber-400 bg-amber-50/50' : 'border-stone-200/90'}`}
            >
              <div className="p-3 border-b border-stone-200/70">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-stone-900 truncate">{stage.label}</span>
                  <span className="text-[11px] font-mono text-stone-500">
                    {colDeals.length} · {stage.probability}%
                  </span>
                </div>
                <p className="text-xs font-mono font-semibold text-stone-700 mt-0.5">
                  {formatUsd(colTotal)}
                </p>
              </div>

              <div className="p-2.5 space-y-2.5 overflow-y-auto flex-1">
                {colDeals.map((deal) => (
                  <div
                    key={deal.id}
                    draggable
                    onDragStart={(e) => {
                      setDraggingDealId(deal.id);
                      e.dataTransfer.setData('text/plain', deal.id);
                    }}
                    onDragEnd={() => {
                      setDraggingDealId(null);
                      setDragOverStage(null);
                    }}
                    className="bg-white border border-stone-200/90 rounded-xl p-3 shadow-xs space-y-2 cursor-grab active:cursor-grabbing hover:border-amber-300 transition-colors"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-stone-900 leading-snug">
                          {deal.title}
                        </p>
                        <p className="text-[11px] text-stone-500 truncate mt-0.5">
                          {accountsById.get(deal.accountId) ?? 'Account'}
                        </p>
                      </div>
                      <span
                        title="Lead Score"
                        className={`text-[10px] font-mono font-bold px-1.5 py-0.5 rounded border shrink-0 ${
                          deal.leadScore >= 75
                            ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                            : deal.leadScore >= 50
                            ? 'bg-amber-50 text-amber-800 border-amber-200'
                            : 'bg-stone-100 text-stone-600 border-stone-200'
                        }`}
                      >
                        {deal.leadScore}
                      </span>
                    </div>

                    <div className="flex items-center justify-between text-[11px]">
                      <span className="font-mono font-semibold text-stone-900">
                        {formatUsd(deal.value)}
                      </span>
                      <span className="text-stone-500 inline-flex items-center gap-1">
                        <Calendar className="w-3 h-3" /> {deal.expectedCloseDate}
                      </span>
                    </div>

                    <div className="pt-2 border-t border-stone-100 flex items-center justify-between gap-1">
                      <span className="text-[10px] text-stone-500 truncate">{deal.ownerName}</span>
                      <div className="inline-flex items-center gap-1">
                        {stageIdx > 0 && (
                          <button
                            type="button"
                            onClick={() => onMoveDeal(deal.id, stages[stageIdx - 1].id)}
                            className="p-1 rounded hover:bg-stone-100 text-stone-500 cursor-pointer"
                            title={`Move to ${stages[stageIdx - 1].label}`}
                            aria-label={`Move ${deal.title} back`}
                          >
                            <ArrowLeft className="w-3 h-3" />
                          </button>
                        )}
                        {stageIdx < stages.length - 1 && (
                          <button
                            type="button"
                            onClick={() => onMoveDeal(deal.id, stages[stageIdx + 1].id)}
                            className="p-1 rounded hover:bg-stone-100 text-stone-500 cursor-pointer"
                            title={`Move to ${stages[stageIdx + 1].label}`}
                            aria-label={`Move ${deal.title} forward`}
                          >
                            <ArrowRight className="w-3 h-3" />
                          </button>
                        )}
                        {allowDelete && (
                          <button
                            type="button"
                            onClick={() => onDeleteDeal(deal)}
                            className="p-1 rounded hover:bg-red-50 text-stone-400 hover:text-red-600 cursor-pointer"
                            aria-label={`Delete ${deal.title}`}
                          >
                            <Trash2 className="w-3 h-3" />
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
                {colDeals.length === 0 && (
                  <p className="text-[11px] text-stone-400 text-center py-6">Drop deals here</p>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
