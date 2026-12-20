import { ArrowDownRight, ArrowUpRight, Minus } from 'lucide-react';

export function DealBadge({ label }: { label: string }) {
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700 ring-1 ring-inset ring-emerald-200">
      {label}
    </span>
  );
}

export function PriceDropIndicator({ current, previous }: { current: number | null; previous: number | null }) {
  if (current === null || previous === null || previous === 0) {
    return <span className="text-xs text-slate-400">—</span>;
  }
  if (current < previous - 0.01) {
    const pct = (((previous - current) / previous) * 100).toFixed(1);
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-xs font-semibold text-emerald-700">
        <ArrowDownRight className="h-3.5 w-3.5" />
        {pct}%
      </span>
    );
  }
  if (current > previous + 0.01) {
    const pct = (((current - previous) / previous) * 100).toFixed(1);
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-red-50 px-2 py-0.5 text-xs font-semibold text-red-600">
        <ArrowUpRight className="h-3.5 w-3.5" />
        {pct}%
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-500">
      <Minus className="h-3.5 w-3.5" />
      0%
    </span>
  );
}

export function StockBadge({ inStock }: { inStock: boolean }) {
  return inStock ? (
    <span className="inline-flex items-center rounded-full bg-emerald-50 px-2 py-0.5 text-xs font-medium text-emerald-700 ring-1 ring-inset ring-emerald-200">
      In stock
    </span>
  ) : (
    <span className="inline-flex items-center rounded-full bg-amber-50 px-2 py-0.5 text-xs font-medium text-amber-700 ring-1 ring-inset ring-amber-200">
      Out of stock
    </span>
  );
}
