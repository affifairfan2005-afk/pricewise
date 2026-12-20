import { useEffect, useMemo, useState } from 'react';
import { Eye, Filter, Loader2, LogIn, LogOut, PackageSearch, Search, SlidersHorizontal, Tag } from 'lucide-react';
import { addToWatchlist, fetchProducts, fetchWatchlist, refreshPrices, removeFromWatchlist } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import type { Filters, ProductWithPrices, SortKey, Store } from '@/lib/types';
import ProductCard from '@/components/ProductCard';
import ProductDetailDrawer from '@/components/ProductDetailDrawer';
import AuthModal from '@/components/AuthModal';

const SORT_OPTIONS: { key: SortKey; label: string }[] = [
  { key: 'best-value', label: 'Best value' },
  { key: 'drop', label: 'Biggest drop' },
  { key: 'price-low', label: 'Price: low to high' },
  { key: 'price-high', label: 'Price: high to low' },
  { key: 'name', label: 'Name A-Z' },
];

export default function App() {
  const { user, signOut, loading: authLoading } = useAuth();
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [rows, setRows] = useState<ProductWithPrices[]>([]);
  const [stores, setStores] = useState<Store[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [watched, setWatched] = useState<Set<string>>(new Set());
  const [selected, setSelected] = useState<ProductWithPrices | null>(null);
  const [showFilters, setShowFilters] = useState(false);
  const [filters, setFilters] = useState<Filters>({
    query: '',
    category: 'All',
    storeId: 'all',
    onlyDeals: false,
    inStockOnly: false,
    sort: 'best-value',
  });
  const [view, setView] = useState<'browse' | 'watchlist'>('browse');

  useEffect(() => {
    refreshPrices().finally(() => {
      fetchProducts().then(({ rows, stores, error }) => {
        if (error) setLoadError(error);
        setRows(rows);
        setStores(stores);
        setLoading(false);
      });
    });
    fetchWatchlist().then((ids) => setWatched(new Set(ids)));
  }, []);

  const categories = useMemo(
    () => ['All', ...Array.from(new Set(rows.map((r) => r.product.category))).sort()],
    [rows],
  );

  function toggleWatch(productId: string) {
    if (!user) {
      setShowAuthModal(true);
      return;
    }
    if (watched.has(productId)) {
      setWatched((prev) => {
        const next = new Set(prev);
        next.delete(productId);
        return next;
      });
      removeFromWatchlist(productId);
    } else {
      setWatched((prev) => new Set(prev).add(productId));
      addToWatchlist(productId);
    }
  }

  function openProduct(row: ProductWithPrices) {
    setSelected(row);
  }

  const visibleRows = useMemo(() => {
    const query = filters.query.trim().toLowerCase();
    let list = rows.filter((row) => {
      const p = row.product;
      if (filters.category !== 'All' && p.category !== filters.category) return false;
      if (filters.storeId !== 'all' && !row.offers.some((o) => o.store.id === filters.storeId)) return false;
      if (filters.inStockOnly && row.inStockOffers.length === 0) return false;
      if (filters.onlyDeals && !(row.prevBest !== null && row.bestPrice !== null && row.bestPrice < row.prevBest - 0.01)) return false;
      if (query && !(`${p.name} ${p.brand} ${p.category}`.toLowerCase().includes(query))) return false;
      return true;
    });

    if (view === 'watchlist') list = list.filter((r) => watched.has(r.product.id));

    return [...list].sort((a, b) => {
      switch (filters.sort) {
        case 'price-low':
          return (a.bestPrice ?? Infinity) - (b.bestPrice ?? Infinity);
        case 'price-high':
          return (b.bestPrice ?? -Infinity) - (a.bestPrice ?? -Infinity);
        case 'name':
          return a.product.name.localeCompare(b.product.name);
        case 'drop': {
          const drop = (r: ProductWithPrices) =>
            r.prevBest && r.bestPrice ? (r.prevBest - r.bestPrice) / r.prevBest : -Infinity;
          return drop(b) - drop(a);
        }
        default:
          return (b.bestPrice ?? 0) - (a.bestPrice ?? 0) || a.product.name.localeCompare(b.product.name);
      }
    });
  }, [rows, filters, view, watched]);

  const watchedCount = useMemo(
    () => rows.filter((r) => watched.has(r.product.id)).length,
    [rows, watched],
  );

  return (
    <div className="min-h-screen bg-slate-50">
      <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/90 backdrop-blur">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3">
          <div className="flex items-center gap-2">
            <Tag className="h-6 w-6 text-teal-700" />
            <span className="text-lg font-bold tracking-tight text-slate-900">PriceWise</span>
          </div>
          <div className="hidden flex-1 max-w-xl md:block">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                value={filters.query}
                onChange={(e) => setFilters({ ...filters, query: e.target.value })}
                placeholder="Search products, brands, categories..."
                className="w-full rounded-full border border-slate-200 bg-slate-50 py-2 pl-10 pr-4 text-sm outline-none transition focus:border-teal-600 focus:bg-white focus:ring-2 focus:ring-teal-600/20"
              />
            </div>
          </div>
          <nav className="flex items-center gap-1">
            <button
              onClick={() => setView('browse')}
              className={`rounded-lg px-3 py-2 text-sm font-medium transition ${view === 'browse' ? 'bg-teal-50 text-teal-800' : 'text-slate-600 hover:bg-slate-100'}`}
            >
              Browse
            </button>
            <button
              onClick={() => setView('watchlist')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium transition ${view === 'watchlist' ? 'bg-teal-50 text-teal-800' : 'text-slate-600 hover:bg-slate-100'}`}
            >
              <Eye className="h-4 w-4" />
              Watchlist
              {watchedCount > 0 && (
                <span className="rounded-full bg-amber-400 px-1.5 text-xs font-bold text-amber-900">{watchedCount}</span>
              )}
            </button>
            {authLoading ? (
              <span className="px-2"><Loader2 className="h-4 w-4 animate-spin text-slate-400" /></span>
            ) : user ? (
              <div className="flex items-center gap-2">
                <span className="hidden max-w-32 truncate rounded-lg bg-slate-100 px-2.5 py-2 text-xs font-medium text-slate-600 sm:block">
                  {user.email}
                </span>
                <button
                  onClick={() => signOut()}
                  className="inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium text-slate-600 transition hover:bg-slate-100"
                >
                  <LogOut className="h-4 w-4" />
                  <span className="hidden sm:inline">Sign out</span>
                </button>
              </div>
            ) : (
              <button
                onClick={() => setShowAuthModal(true)}
                className="inline-flex items-center gap-1.5 rounded-lg bg-teal-700 px-3.5 py-2 text-sm font-semibold text-white transition hover:bg-teal-800"
              >
                <LogIn className="h-4 w-4" />
                Sign in
              </button>
            )}
          </nav>
        </div>
        <div className="md:hidden px-4 pb-3">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              value={filters.query}
              onChange={(e) => setFilters({ ...filters, query: e.target.value })}
              placeholder="Search products..."
              className="w-full rounded-full border border-slate-200 bg-slate-50 py-2 pl-10 pr-4 text-sm outline-none focus:border-teal-600 focus:bg-white"
            />
          </div>
        </div>
      </header>

      <section className="bg-gradient-to-br from-teal-800 via-teal-700 to-emerald-600 text-white">
        <div className="mx-auto max-w-7xl px-4 py-12 sm:py-16">
          <h1 className="max-w-2xl text-3xl font-extrabold leading-tight sm:text-4xl">
            Never overpay again.
          </h1>
          <p className="mt-3 max-w-xl text-teal-50">
            We track prices across {stores.length} trusted stores every day, highlight the lowest price available and show you
            exactly when a deal is worth grabbing.
          </p>
          <div className="mt-6 flex flex-wrap gap-6 text-sm">
            <div>
              <p className="text-2xl font-bold">{rows.length}</p>
              <p className="text-teal-100">Products tracked</p>
            </div>
            <div>
              <p className="text-2xl font-bold">{rows.filter((r) => r.atAllTimeLow).length}</p>
              <p className="text-teal-100">At lowest-ever price</p>
            </div>
            <div>
              <p className="text-2xl font-bold">{stores.length}</p>
              <p className="text-teal-100">Stores compared</p>
            </div>
          </div>
        </div>
      </section>

      <main className="mx-auto max-w-7xl px-4 py-6">
        <div className="mb-5 flex flex-wrap items-center gap-2">
          <button
            onClick={() => setShowFilters((s) => !s)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-700 shadow-sm transition hover:bg-slate-50"
          >
            <SlidersHorizontal className="h-4 w-4" />
            Filters
            <Filter className="h-3 w-3 text-slate-400" />
          </button>
          <select
            value={filters.category}
            onChange={(e) => setFilters({ ...filters, category: e.target.value })}
            className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 shadow-sm outline-none focus:border-teal-600"
          >
            {categories.map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
          <select
            value={filters.sort}
            onChange={(e) => setFilters({ ...filters, sort: e.target.value as SortKey })}
            className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 shadow-sm outline-none focus:border-teal-600"
          >
            {SORT_OPTIONS.map((o) => (
              <option key={o.key} value={o.key}>{o.label}</option>
            ))}
          </select>
          <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 shadow-sm">
            <input
              type="checkbox"
              checked={filters.onlyDeals}
              onChange={(e) => setFilters({ ...filters, onlyDeals: e.target.checked })}
              className="h-4 w-4 accent-teal-700"
            />
            Price drops only
          </label>
          <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 shadow-sm">
            <input
              type="checkbox"
              checked={filters.inStockOnly}
              onChange={(e) => setFilters({ ...filters, inStockOnly: e.target.checked })}
              className="h-4 w-4 accent-teal-700"
            />
            In stock
          </label>
          {showFilters && (
            <select
              value={filters.storeId}
              onChange={(e) => setFilters({ ...filters, storeId: e.target.value })}
              className="rounded-lg border border-teal-300 bg-teal-50 px-3 py-2 text-sm font-medium text-teal-900 shadow-sm outline-none"
            >
              <option value="all">All stores</option>
              {stores.map((s) => (
                <option key={s.id} value={s.id}>{s.name}</option>
              ))}
            </select>
          )}
          <span className="ml-auto text-sm text-slate-500">
            {visibleRows.length} product{visibleRows.length === 1 ? '' : 's'}
          </span>
        </div>

        {loading && (
          <div className="flex items-center justify-center gap-2 py-24 text-slate-500">
            <Loader2 className="h-5 w-5 animate-spin" />
            Loading prices...
          </div>
        )}

        {!loading && loadError && (
          <div className="rounded-xl border border-red-200 bg-red-50 p-6 text-center">
            <p className="font-semibold text-red-700">Could not load prices</p>
            <p className="mt-1 text-sm text-red-600">{loadError}</p>
            <button
              onClick={() => window.location.reload()}
              className="mt-3 rounded-lg bg-red-600 px-4 py-2 text-sm font-semibold text-white hover:bg-red-700"
            >
              Retry
            </button>
          </div>
        )}

        {!loading && !loadError && visibleRows.length === 0 && (
          <div className="flex flex-col items-center gap-2 py-24 text-center text-slate-500">
            <PackageSearch className="h-10 w-10 text-slate-300" />
            <p className="font-medium">
              {view === 'watchlist' ? 'Your watchlist is empty.' : 'No products match your filters.'}
            </p>
            <p className="text-sm">
              {view === 'watchlist'
                ? 'Tap the eye icon on any product to track its price.'
                : 'Try a different search or clear a filter.'}
            </p>
          </div>
        )}

        {!loading && !loadError && visibleRows.length > 0 && (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {visibleRows.map((row) => (
              <ProductCard
                key={row.product.id}
                row={row}
                watched={watched.has(row.product.id)}
                onToggleWatch={toggleWatch}
                onOpen={openProduct}
              />
            ))}
          </div>
        )}
      </main>

      <footer className="border-t border-slate-200 bg-white py-8 text-center text-sm text-slate-400">
        PriceWise · comparing prices across {stores.map((s) => s.name).join(', ')} — updated daily.
      </footer>

      {selected && (
        <ProductDetailDrawer
          row={selected}
          stores={stores}
          watched={watched.has(selected.product.id)}
          onToggleWatch={toggleWatch}
          onClose={() => setSelected(null)}
        />
      )}

      {showAuthModal && <AuthModal onClose={() => setShowAuthModal(false)} />}
    </div>
  );
}
