import { Eye, Star, TrendingDown, Trophy } from 'lucide-react';
import { formatCurrency } from '@/lib/api';
import type { Offer, ProductWithPrices } from '@/lib/types';
import { DealBadge, PriceDropIndicator } from './Badges';

interface Props {
  row: ProductWithPrices;
  watched: boolean;
  onToggleWatch: (productId: string) => void;
  onOpen: (row: ProductWithPrices) => void;
}

export default function ProductCard({ row, watched, onToggleWatch, onOpen }: Props) {
  const best = row.bestPrice;
  const lowestEver = row.history.length ? Math.min(...row.history.map((h) => h.price)) : null;
  const isLowestEver = lowestEver !== null && best !== null && best <= lowestEver + 0.01;
  const bestOffer: Offer | null = row.offers.find((o) => o.price === best) ?? null;

  return (
    <div className="group flex flex-col overflow-hidden rounded-2xl bg-white shadow-sm ring-1 ring-slate-200 transition hover:shadow-lg hover:ring-slate-300">
      <button onClick={() => onOpen(row)} className="relative block h-44 w-full overflow-hidden text-left">
        <img
          src={row.product.image_url}
          alt={row.product.name}
          className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
          loading="lazy"
        />
        {isLowestEver && (
          <span className="absolute left-3 top-3 rounded-full bg-emerald-600 px-2.5 py-1 text-xs font-bold text-white shadow">
            Lowest ever
          </span>
        )}
        {row.atAllTimeLow && !isLowestEver && (
          <span className="absolute left-3 top-3 rounded-full bg-sky-600 px-2.5 py-1 text-xs font-bold text-white shadow">
            Great deal
          </span>
        )}
      </button>

      <div className="flex flex-1 flex-col gap-2 p-4">
        <div className="flex items-start justify-between gap-2">
          <button onClick={() => onOpen(row)} className="text-left">
            <p className="text-xs font-medium uppercase tracking-wide text-slate-400">{row.product.brand}</p>
            <h3 className="text-sm font-semibold text-slate-900 leading-snug">{row.product.name}</h3>
          </button>
          <button
            onClick={() => onToggleWatch(row.product.id)}
            aria-label={watched ? 'Remove from watchlist' : 'Add to watchlist'}
            className={`shrink-0 rounded-full p-2 transition ${
              watched ? 'bg-amber-100 text-amber-600' : 'bg-slate-100 text-slate-400 hover:text-slate-600'
            }`}
          >
            <Eye className="h-4 w-4" />
          </button>
        </div>

        {best !== null && (
          <div className="flex items-baseline gap-2">
            <span className="text-xl font-bold text-slate-900">{formatCurrency(best)}</span>
            {row.worstPrice !== null && row.worstPrice > best + 0.01 && (
              <span className="text-xs text-slate-400 line-through">{formatCurrency(row.worstPrice)}</span>
            )}
          </div>
        )}

        <div className="flex items-center gap-2">
          <PriceDropIndicator current={best} previous={row.prevBest} />
          {bestOffer && (
            <span className="flex items-center gap-1 text-xs text-slate-500">
              <span className="h-2 w-2 rounded-full" style={{ backgroundColor: bestOffer.store.color }} />
              at {bestOffer.store.name}
            </span>
          )}
        </div>

        <div className="mt-auto flex items-center justify-between pt-2">
          {bestOffer ? (
            <a
              href={bestOffer.url}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 rounded-lg bg-teal-700 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-teal-800"
            >
              <Trophy className="h-3.5 w-3.5" />
              Best deal
            </a>
          ) : (
            <span />
          )}
          <button
            onClick={() => onOpen(row)}
            className="text-xs font-semibold text-teal-700 hover:text-teal-900"
          >
            Compare {row.offers.length} stores
          </button>
        </div>

        {row.atAllTimeLow && (
          <div className="pt-1">
            <DealBadge label="Price dropped recently" />
          </div>
        )}
      </div>
    </div>
  );
}

export function StoreDot({ color }: { color: string }) {
  return <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: color }} />;
}

export function RatingStars({ rating }: { rating: number }) {
  return (
    <span className="inline-flex items-center gap-0.5 text-xs text-slate-500">
      <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
      {rating.toFixed(1)}
    </span>
  );
}
