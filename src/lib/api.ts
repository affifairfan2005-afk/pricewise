import { supabase } from './supabase';
import type { PricePoint, Product, ProductWithPrices, Review, Store, StorePrice } from './types';

export function formatCurrency(value: number | null): string {
  if (value === null || Number.isNaN(value)) return '—';
  return value.toLocaleString('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 });
}

function computeRow(product: Product, prices: StorePrice[], stores: Map<string, Store>, history: PricePoint[]): ProductWithPrices {
  const offers = prices
    .filter((p) => p.product_id === product.id)
    .map((p) => {
      const store = stores.get(p.store_id);
      return store
        ? { store, price: p.price, inStock: p.in_stock, url: p.url, updatedAt: p.updated_at }
        : null;
    })
    .filter((o): o is NonNullable<typeof o> => o !== null)
    .sort((a, b) => a.price - b.price);

  const inStockOffers = offers.filter((o) => o.inStock);
  const available = inStockOffers.length > 0 ? inStockOffers : offers;

  const bestPrice = available.length ? Math.min(...available.map((o) => o.price)) : null;
  const worstPrice = available.length ? Math.max(...available.map((o) => o.price)) : null;
  const avgPrice = available.length
    ? available.reduce((sum, o) => sum + o.price, 0) / available.length
    : null;

  const cheapest = offers.length
    ? Math.min(...offers.map((o) => o.price))
    : null;
  const sortedHistory = [...history].sort((a, b) => a.captured_on.localeCompare(b.captured_on));
  const allTimeLow = sortedHistory.length ? Math.min(...sortedHistory.map((h) => h.price)) : null;

  // Today's cheapest vs. yesterday's cheapest drives the drop indicator.
  const today = sortedHistory[sortedHistory.length - 1]?.price ?? cheapest;
  const yesterday = sortedHistory[sortedHistory.length - 2]?.price ?? today;
  const prevBest = cheapest !== null ? Math.min(yesterday, cheapest) : null;
  const atAllTimeLow = cheapest !== null && allTimeLow !== null && cheapest <= allTimeLow + 0.01;

  return {
    product,
    offers,
    bestPrice,
    worstPrice,
    avgPrice,
    history: sortedHistory,
    prevBest,
    atAllTimeLow,
    inStockOffers,
  };
}

async function fetchAllHistory(): Promise<{ data: { product_id: string; price: number; captured_on: string }[]; error: string | null }> {
  const all: { product_id: string; price: number; captured_on: string }[] = [];
  const pageSize = 1000;
  for (let from = 0; ; from += pageSize) {
    const { data, error } = await supabase
      .from('price_history')
      .select('product_id, price, captured_on')
      .order('id')
      .range(from, from + pageSize - 1);
    if (error) return { data: [], error: error.message };
    all.push(...(data as typeof all));
    if (!data || data.length < pageSize) break;
  }
  return { data: all, error: null };
}

export async function fetchProducts(): Promise<{ rows: ProductWithPrices[]; stores: Store[]; error: string | null }> {
  const [productsRes, pricesRes, storesRes, historyRes] = await Promise.all([
    supabase.from('products').select('*').order('name'),
    supabase.from('store_prices').select('*'),
    supabase.from('stores').select('*').order('name'),
    fetchAllHistory(),
  ]);

  const firstError = productsRes.error?.message ?? pricesRes.error?.message ?? storesRes.error?.message ?? historyRes.error;
  if (firstError) return { rows: [], stores: [], error: firstError };

  const stores = new Map<string, Store>((storesRes.data as Store[]).map((s) => [s.id, s]));
  const minByProductDate = new Map<string, Map<string, number>>();
  for (const h of historyRes.data) {
    const byDate = minByProductDate.get(h.product_id) ?? new Map<string, number>();
    const price = Number(h.price);
    const prev = byDate.get(h.captured_on);
    byDate.set(h.captured_on, prev === undefined ? price : Math.min(prev, price));
    minByProductDate.set(h.product_id, byDate);
  }
  const historyByProduct = new Map<string, PricePoint[]>();
  for (const [pid, byDate] of minByProductDate) {
    historyByProduct.set(pid, Array.from(byDate, ([captured_on, price]) => ({ captured_on, price })));
  }
  const prices = (pricesRes.data as StorePrice[]).map((p) => ({ ...p, price: Number(p.price) }));

  const rows = (productsRes.data as Product[]).map((product) =>
    computeRow(product, prices, stores, historyByProduct.get(product.id) ?? []),
  );
  return { rows, stores: storesRes.data as Store[], error: null };
}

export async function refreshPrices(): Promise<void> {
  const { error } = await supabase.rpc('refresh_prices');
  if (error) return;
}

export async function fetchWatchlist(): Promise<string[]> {
  const { data, error } = await supabase.from('watchlist').select('product_id');
  if (error) return [];
  return (data as { product_id: string }[]).map((w) => w.product_id);
}

export async function addToWatchlist(productId: string): Promise<boolean> {
  const { error } = await supabase.from('watchlist').insert({ product_id: productId });
  if (error) return false;
  return true;
}

export async function removeFromWatchlist(productId: string): Promise<boolean> {
  const { error } = await supabase.from('watchlist').delete().eq('product_id', productId);
  if (error) return false;
  return true;
}

export interface ReviewWithAuthor extends Review {
  author_email: string;
}

export async function fetchReviews(productId: string): Promise<{ rows: ReviewWithAuthor[]; error: string | null }> {
  const { data, error } = await supabase
    .from('reviews')
    .select('id, product_id, store_id, user_id, rating, comment, created_at')
    .eq('product_id', productId)
    .order('created_at', { ascending: false });
  if (error) return { rows: [], error: error.message };
  const rows = ((data ?? []) as Review[]).map((r) => ({
    ...r,
    rating: Number(r.rating),
    author_email: 'Shopper',
  }));
  return { rows, error: null };
}

export async function saveReview(
  productId: string,
  storeId: string,
  rating: number,
  comment: string,
): Promise<{ error: string | null }> {
  const { error } = await supabase
    .from('reviews')
    .upsert({ product_id: productId, store_id: storeId, rating, comment: comment.trim() }, { onConflict: 'product_id,store_id,user_id' });
  if (error) return { error: error.message };
  return { error: null };
}

export async function deleteReview(productId: string, storeId: string): Promise<boolean> {
  const { error } = await supabase
    .from('reviews')
    .delete()
    .eq('product_id', productId)
    .eq('store_id', storeId);
  if (error) return false;
  return true;
}
