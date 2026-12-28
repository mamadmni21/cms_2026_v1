interface SparklineProps {
  values: number[];
  stroke?: string;
  className?: string;
}

export function Sparkline({
  values,
  stroke = '#ff6b35',
  className = 'w-24 h-11',
}: SparklineProps) {
  if (values.length < 2) return null;
  const width = 100;
  const height = 42;
  const min = Math.min(...values);
  const max = Math.max(...values);
  const range = Math.max(1, max - min);

  const coords = values.map((v, i) => {
    const x = (i / (values.length - 1)) * width;
    const y = height - 4 - ((v - min) / range) * (height - 10);
    return { x, y };
  });

  // Smooth cubic bezier path
  let d = `M ${coords[0].x.toFixed(2)} ${coords[0].y.toFixed(2)}`;
  for (let i = 0; i < coords.length - 1; i++) {
    const p0 = coords[i];
    const p1 = coords[i + 1];
    const cx = (p0.x + p1.x) / 2;
    d += ` C ${cx.toFixed(2)} ${p0.y.toFixed(2)}, ${cx.toFixed(2)} ${p1.y.toFixed(2)}, ${p1.x.toFixed(2)} ${p1.y.toFixed(2)}`;
  }

  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      className={className}
      fill="none"
      aria-hidden="true"
    >
      <path
        d={d}
        stroke={stroke}
        strokeWidth="1.9"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

interface LowStockMeterProps {
  value: number;
  max?: number;
}

export function LowStockMeter({ value, max = 50 }: LowStockMeterProps) {
  const ticks = 30;
  const activeCount = Math.min(
    ticks,
    Math.max(0, Math.round((Math.min(value, max) / max) * ticks))
  );

  return (
    <div className="w-full space-y-1.5">
      <div className="flex items-center justify-between text-[10px] font-mono tabular-nums text-stone-400">
        <span>0</span>
        <span>{Math.round(max / 2)}</span>
        <span>{max}</span>
      </div>
      <div className="grid grid-cols-[repeat(30,minmax(0,1fr))] gap-[3px] items-end h-7" aria-hidden="true">
        {Array.from({ length: ticks }, (_, idx) => {
          const active = idx < activeCount;
          return (
            <span
              key={idx}
              className={`h-full rounded-[1px] transition-colors ${
                active ? 'bg-[#ff6b35]' : 'bg-stone-200/80'
              }`}
            />
          );
        })}
      </div>
    </div>
  );
}

interface ProgressHistogramProps {
  emptyPct: number;
  fullPct: number;
  partialPct: number;
}

export function ProgressHistogram({
  emptyPct,
  fullPct,
  partialPct,
}: ProgressHistogramProps) {
  const emptyBars = [38, 62, 74, 48, 88, 66, 54, 78, 62, 46, 70, 58];
  const fullBars = [52, 84, 68, 42, 92, 60, 74, 88, 50, 76, 66, 48];
  const partialBars = [44, 66, 86, 58, 72, 90, 48, 64, 78, 54, 82, 60];

  return (
    <div className="space-y-3">
      <div className="grid grid-cols-3 gap-2">
        <div>
          <p className="text-xs font-semibold font-mono tabular-nums text-stone-900">
            {emptyPct}%
          </p>
          <p className="text-[11px] text-stone-500">Empty</p>
        </div>
        <div>
          <p className="text-xs font-semibold font-mono tabular-nums text-stone-900">
            {fullPct}%
          </p>
          <p className="text-[11px] text-stone-500">Full</p>
        </div>
        <div>
          <p className="text-xs font-semibold font-mono tabular-nums text-stone-900">
            {partialPct}%
          </p>
          <p className="text-[11px] text-stone-500">Not Full</p>
        </div>
      </div>

      <div className="grid grid-cols-3 gap-2 h-24 items-end">
        <div className="flex items-end gap-[2px] h-full">
          {emptyBars.map((h, i) => (
            <span
              key={i}
              style={{ height: `${h}%` }}
              className="flex-1 bg-stone-200/80 rounded-t-[1px]"
            />
          ))}
        </div>
        <div className="flex items-end gap-[2px] h-full">
          {fullBars.map((h, i) => (
            <span
              key={i}
              style={{ height: `${h}%` }}
              className="flex-1 bg-[#ff6b35]/85 rounded-t-[1px]"
            />
          ))}
        </div>
        <div className="flex items-end gap-[2px] h-full">
          {partialBars.map((h, i) => (
            <span
              key={i}
              style={{ height: `${h}%` }}
              className="flex-1 bg-amber-400/90 rounded-t-[1px]"
            />
          ))}
        </div>
      </div>
    </div>
  );
}
