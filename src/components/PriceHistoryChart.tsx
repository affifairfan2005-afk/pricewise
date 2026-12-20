import { useMemo, useState } from 'react';
import { formatCurrency } from '@/lib/api';
import type { PricePoint } from '@/lib/types';

const WINDOW_OPTIONS = [
  { label: '30D', days: 30 },
  { label: '60D', days: 60 },
  { label: '90D', days: 90 },
];

function buildPath(points: { x: number; y: number }[]): string {
  return points.map((p, i) => `${i === 0 ? 'M' : 'L'}${p.x.toFixed(2)},${p.y.toFixed(2)}`).join(' ');
}

export default function PriceHistoryChart({ history, currentPrice }: { history: PricePoint[]; currentPrice: number | null }) {
  const [days, setDays] = useState(90);

  const { path, area, min, max, points, latest } = useMemo(() => {
    const slice = history.slice(-days);
    const values = slice.map((h) => h.price);
    if (currentPrice !== null) values.push(currentPrice);
    const min = values.length ? Math.min(...values) : 0;
    const max = values.length ? Math.max(...values) : 1;
    const span = max - min || 1;

    const pts = slice.map((h, i) => ({
      x: (i / Math.max(slice.length - 1, 1)) * 700,
      y: 220 - ((h.price - min) / span) * 190 - 15,
    }));
    if (currentPrice !== null) {
      pts.push({ x: 700, y: 220 - ((currentPrice - min) / span) * 190 - 15 });
    }

    const line = buildPath(pts);
    const areaPath = pts.length
      ? `${line} L700,220 L0,220 Z`
      : '';
    return { path: line, area: areaPath, min, max, points: pts, latest: pts[pts.length - 1] ?? null };
  }, [history, days, currentPrice]);

  if (history.length === 0) {
    return <p className="text-sm text-slate-500">No price history available yet.</p>;
  }

  const dropped = currentPrice !== null && min < currentPrice * 0.995;

  return (
    <div>
      <div className="flex items-center justify-between mb-3">
        <div>
          <p className="text-sm font-medium text-slate-700">Lowest {days} days: {formatCurrency(min)}</p>
          <p className="text-sm text-slate-500">Highest {days} days: {formatCurrency(max)}</p>
        </div>
        <div className="flex gap-1 rounded-lg bg-slate-100 p-1">
          {WINDOW_OPTIONS.map((opt) => (
            <button
              key={opt.label}
              onClick={() => setDays(opt.days)}
              className={`px-3 py-1 text-xs font-semibold rounded-md transition-colors ${
                days === opt.days ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>
      <svg viewBox="0 0 720 240" className="w-full" role="img" aria-label="Price history chart">
        <defs>
          <linearGradient id="historyFill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={dropped ? '#10b981' : '#0f766e'} stopOpacity="0.25" />
            <stop offset="100%" stopColor={dropped ? '#10b981' : '#0f766e'} stopOpacity="0.02" />
          </linearGradient>
        </defs>
        {[0, 60, 120, 180].map((y) => (
          <line key={y} x1="0" y1={y + 20} x2="720" y2={y + 20} stroke="#e2e8f0" strokeWidth="1" />
        ))}
        <path d={area} fill="url(#historyFill)" />
        <path d={path} fill="none" stroke={dropped ? '#10b981' : '#0f766e'} strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round" />
        {latest && (
          <g>
            <circle cx={latest.x} cy={latest.y} r="5" fill={dropped ? '#10b981' : '#0f766e'} />
            <circle cx={latest.x} cy={latest.y} r="9" fill={dropped ? '#10b981' : '#0f766e'} opacity="0.2" />
          </g>
        )}
      </svg>
      <div className="flex justify-between text-xs text-slate-400 mt-1">
        <span>{history[Math.max(history.length - days, 0)]?.captured_on}</span>
        <span>Today</span>
      </div>
    </div>
  );
}
