import { ExternalLink, Eye, EyeOff, Package, ShoppingBasket, X } from 'lucide-react';
import { formatCurrency } from '@/lib/api';
import type { ProductWithPrices, Store } from '@/lib/types';
import PriceHistoryChart from './PriceHistoryChart';
import { PriceDropIndicator, StockBadge } from './Badges';
import StoreReviewsSection from './StoreReviewsSection';

interface Props {
  row: ProductWithPrices;
  stores: Store[];
  watched: boolean;
  onToggleWatch: (productId: string) => void;
  onClose: () => void;
}

export default function ProductDetailDrawer({ row, stores, watched, onToggleWatch, onClose }: Props) {
  const { product, offers, bestPrice, worstPrice, avgPrice } = row;
  const best = offers[0] ?? null;

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <div className="absolute inset-0 bg-slate-900/50 backdrop-blur-sm" onClick={onClose} />
      <aside className="relative flex h-full w-full max-w-xl flex-col overflow-y-auto bg-white shadow-2xl">
        <div className="sticky top-0 z-10 flex items-start justify-between gap-3 border-b border-slate-100 bg-white/95 p-4 backdrop-blur">
          <div>
            <p className="text-xs font-medium uppercase tracking-wide text-slate-400">{product.brand} · {product.category}</p>
            <h2 className="text-lg font-bold text-slate-900">{product.name}</h2>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => onToggleWatch(product.id)}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold transition ${
                watched ? 'bg-amber-100 text-amber-700 hover:bg-amber-200' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              {watched ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              {watched ? 'Watching' : 'Watch'}
            </button>
            <button onClick={onClose} aria-label="Close" className="rounded-lg p-2 text-slate-500 hover:bg-slate-100">
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        <div className="space-y-6 p-4">
          <img src={product.image_url} alt={product.name} className="h-52 w-full rounded-xl object-cover" />
          <p className="text-sm leading-relaxed text-slate-600">{product.description}</p>

          <div className="grid grid-cols-3 gap-3">
            <div className="rounded-xl bg-emerald-50 p-3 ring-1 ring-emerald-100">
              <p className="text-xs font-medium text-emerald-700">Best price</p>
              <p className="text-lg font-bold text-emerald-800">{formatCurrency(bestPrice)}</p>
            </div>
            <div className="rounded-xl bg-slate-50 p-3 ring-1 ring-slate-100">
              <p className="text-xs font-medium text-slate-500">Average</p>
              <p className="text-lg font-bold text-slate-800">{formatCurrency(avgPrice === null ? null : Math.round(avgPrice))}</p>
            </div>
            <div className="rounded-xl bg-slate-50 p-3 ring-1 ring-slate-100">
              <p className="text-xs font-medium text-slate-500">Highest</p>
              <p className="text-lg font-bold text-slate-800">{formatCurrency(worstPrice)}</p>
            </div>
          </div>

          <section>
            <h3 className="mb-3 text-sm font-bold text-slate-900">Price history</h3>
            <div className="rounded-xl border border-slate-100 p-3">
              <PriceHistoryChart history={row.history} currentPrice={bestPrice} />
            </div>
          </section>

          <section>
            <h3 className="mb-3 text-sm font-bold text-slate-900">Store comparison</h3>
            <div className="space-y-2">
              {offers.map((offer) => {
                const isBest = best !== null && offer.price === best.price;
                const width = worstPrice && worstPrice > 0 ? (offer.price / worstPrice) * 100 : 100;
                return (
                  <div
                    key={offer.store.id}
                    className={`rounded-xl border p-3 transition ${
                      isBest ? 'border-emerald-300 bg-emerald-50/60' : 'border-slate-100 bg-white'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-3">
                      <div className="flex items-center gap-2">
                        <span className="h-3 w-3 rounded-full" style={{ backgroundColor: offer.store.color }} />
                        <span className="text-sm font-semibold text-slate-800">{offer.store.name}</span>
                        {isBest && (
                          <span className="rounded-full bg-emerald-600 px-2 py-0.5 text-[10px] font-bold text-white">BEST</span>
                        )}
                      </div>
                      <div className="flex items-center gap-2">
                        <PriceDropIndicator current={offer.price} previous={row.prevBest} />
                        <span className="text-sm font-bold text-slate-900">{formatCurrency(offer.price)}</span>
                      </div>
                    </div>
                    <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
                      <div
                        className="h-full rounded-full transition-all"
                        style={{ width: `${width}%`, backgroundColor: offer.store.color }}
                      />
                    </div>
                    <div className="mt-2 flex items-center justify-between">
                      <StockBadge inStock={offer.inStock} />
                      {offer.url && (
                        <a
                          href={offer.url}
                          target="_blank"
                          rel="noreferrer"
                          className={`inline-flex items-center gap-1 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                            offer.inStock
                              ? 'bg-teal-700 text-white hover:bg-teal-800'
                              : 'pointer-events-none bg-slate-100 text-slate-400'
                          }`}
                        >
                          <ExternalLink className="h-3.5 w-3.5" />
                          {offer.inStock ? 'View at store' : 'Unavailable'}
                        </a>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          <StoreReviewsSection productId={product.id} stores={stores} />

          <section>
            <h3 className="mb-3 text-sm font-bold text-slate-900">Specifications</h3>
            <dl className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {Object.entries(product.specs ?? {}).map(([key, value]) => (
                <div key={key} className="rounded-lg bg-slate-50 px-3 py-2">
                  <dt className="text-xs font-medium text-slate-500">{key}</dt>
                  <dd className="text-sm font-semibold text-slate-800">{value}</dd>
                </div>
              ))}
            </dl>
          </section>

          <div className="flex items-center gap-4 rounded-xl bg-slate-50 p-3 text-xs text-slate-500">
            <span className="inline-flex items-center gap-1.5"><ShoppingBasket className="h-4 w-4" /> {row.inStockOffers.length} of {offers.length} stores in stock</span>
            <span className="inline-flex items-center gap-1.5"><Package className="h-4 w-4" /> Prices updated daily</span>
          </div>
        </div>
      </aside>
    </div>
  );
}
