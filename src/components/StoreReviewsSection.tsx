import { useEffect, useMemo, useState } from 'react';
import { Loader2, MessageSquareText, PenLine, Star, Trash2 } from 'lucide-react';
import { deleteReview, fetchReviews, saveReview, type ReviewWithAuthor } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import type { Store } from '@/lib/types';

function Stars({ value, className = '' }: { value: number; className?: string }) {
  return (
    <span className={`inline-flex items-center gap-0.5 ${className}`}>
      {[1, 2, 3, 4, 5].map((n) => (
        <Star key={n} className={`h-3.5 w-3.5 ${n <= value ? 'fill-amber-400 text-amber-400' : 'text-slate-300'}`} />
      ))}
    </span>
  );
}

interface Props {
  productId: string;
  stores: Store[];
}

export default function StoreReviewsSection({ productId, stores }: Props) {
  const { user } = useAuth();
  const [reviews, setReviews] = useState<ReviewWithAuthor[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [writing, setWriting] = useState(false);
  const [storeId, setStoreId] = useState('');
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [saveError, setSaveError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setLoadError(null);
    fetchReviews(productId).then(({ rows, error }) => {
      if (!active) return;
      if (error) setLoadError(error);
      setReviews(rows);
      setLoading(false);
    });
    return () => {
      active = false;
    };
  }, [productId]);

  const avgByStore = useMemo(() => {
    const map = new Map<string, { avg: number; count: number }>();
    for (const r of reviews) {
      const entry = map.get(r.store_id) ?? { avg: 0, count: 0 };
      const total = entry.avg * entry.count + r.rating;
      entry.count += 1;
      entry.avg = total / entry.count;
      map.set(r.store_id, entry);
    }
    return map;
  }, [reviews]);

  const myReview = useMemo(
    () => reviews.find((r) => user && r.user_id === user.id) ?? null,
    [reviews, user],
  );

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    if (!storeId) {
      setSaveError('Pick a store to review.');
      return;
    }
    setSaveError(null);
    setSaving(true);
    const { error } = await saveReview(productId, storeId, rating, comment);
    setSaving(false);
    if (error) {
      setSaveError(error);
      return;
    }
    setWriting(false);
    setComment('');
    const { rows, error: reloadError } = await fetchReviews(productId);
    if (!reloadError) setReviews(rows);
  }

  async function handleDelete() {
    if (!myReview) return;
    const ok = await deleteReview(productId, myReview.store_id);
    if (ok) setReviews((prev) => prev.filter((r) => r.id !== myReview.id));
  }

  return (
    <section>
      <div className="mb-3 flex items-center justify-between">
        <h3 className="text-sm font-bold text-slate-900">Store reliability reviews</h3>
        {user && !writing && (
          <button
            onClick={() => {
              setWriting(true);
              if (myReview) {
                setStoreId(myReview.store_id);
                setRating(myReview.rating);
                setComment(myReview.comment);
              }
            }}
            className="inline-flex items-center gap-1.5 rounded-lg bg-slate-100 px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-200"
          >
            <PenLine className="h-3.5 w-3.5" />
            {myReview ? 'Edit your review' : 'Write a review'}
          </button>
        )}
      </div>

      {stores.length > 0 && (
        <div className="mb-4 flex flex-wrap gap-2">
          {stores.map((s) => {
            const info = avgByStore.get(s.id);
            return (
              <span key={s.id} className="inline-flex items-center gap-1.5 rounded-full bg-slate-50 px-2.5 py-1 text-xs text-slate-600 ring-1 ring-slate-200">
                <span className="h-2 w-2 rounded-full" style={{ backgroundColor: s.color }} />
                {s.name}
                {info ? (
                  <span className="font-semibold text-slate-800">{info.avg.toFixed(1)}</span>
                ) : (
                  <span className="text-slate-400">no ratings</span>
                )}
              </span>
            );
          })}
        </div>
      )}

      {user && writing && (
        <form onSubmit={handleSave} className="mb-4 space-y-3 rounded-xl border border-teal-100 bg-teal-50/50 p-3">
          <div>
            <span className="mb-1 block text-xs font-medium text-slate-600">Store</span>
            <select
              value={storeId}
              onChange={(e) => setStoreId(e.target.value)}
              className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-teal-600"
            >
              <option value="">Choose a store...</option>
              {stores.map((s) => (
                <option key={s.id} value={s.id}>{s.name}</option>
              ))}
            </select>
          </div>
          <div>
            <span className="mb-1 block text-xs font-medium text-slate-600">Rating</span>
            <div className="flex items-center gap-1">
              {[1, 2, 3, 4, 5].map((n) => (
                <button key={n} type="button" onClick={() => setRating(n)} aria-label={`${n} star${n > 1 ? 's' : ''}`}>
                  <Star className={`h-6 w-6 transition ${n <= rating ? 'fill-amber-400 text-amber-400' : 'text-slate-300 hover:text-amber-300'}`} />
                </button>
              ))}
            </div>
          </div>
          <textarea
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            rows={3}
            maxLength={500}
            placeholder="How was this store's delivery, packaging and support?"
            className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-teal-600 focus:ring-2 focus:ring-teal-600/20"
          />
          {saveError && <p className="text-xs font-medium text-red-600">{saveError}</p>}
          <div className="flex gap-2">
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-1.5 rounded-lg bg-teal-700 px-4 py-2 text-xs font-semibold text-white transition hover:bg-teal-800 disabled:opacity-60"
            >
              {saving && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
              {myReview && myReview.store_id === storeId ? 'Update review' : 'Submit review'}
            </button>
            <button
              type="button"
              onClick={() => {
                setWriting(false);
                setSaveError(null);
              }}
              className="rounded-lg bg-slate-100 px-4 py-2 text-xs font-semibold text-slate-600 transition hover:bg-slate-200"
            >
              Cancel
            </button>
          </div>
        </form>
      )}

      {loading && (
        <p className="flex items-center gap-2 py-4 text-sm text-slate-500">
          <Loader2 className="h-4 w-4 animate-spin" /> Loading reviews...
        </p>
      )}

      {!loading && loadError && (
        <p className="rounded-lg bg-red-50 px-3 py-2 text-xs font-medium text-red-600">{loadError}</p>
      )}

      {!loading && !loadError && reviews.length === 0 && (
        <p className="flex items-center gap-2 py-3 text-sm text-slate-400">
          <MessageSquareText className="h-4 w-4" />
          No reviews yet. {user ? 'Be the first to share how reliable these stores are.' : 'Sign in to be the first to review.'}
        </p>
      )}

      {!loading && !loadError && reviews.length > 0 && (
        <ul className="space-y-2">
          {reviews.map((r) => {
            const store = stores.find((s) => s.id === r.store_id);
            const mine = user && r.user_id === user.id;
            return (
              <li key={r.id} className="rounded-xl border border-slate-100 bg-white p-3">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    {store && <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: store.color }} />}
                    <span className="text-sm font-semibold text-slate-800">{store?.name ?? 'Unknown store'}</span>
                    <Stars value={r.rating} />
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs text-slate-400">{new Date(r.created_at).toLocaleDateString()}</span>
                    {mine && (
                      <button onClick={handleDelete} aria-label="Delete my review" className="rounded p-1 text-slate-400 transition hover:bg-red-50 hover:text-red-500">
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                </div>
                {r.comment && <p className="mt-1.5 text-sm leading-relaxed text-slate-600">{r.comment}</p>}
                <p className="mt-1 text-xs text-slate-400">
                  {r.author_email ? r.author_email.split('@')[0] : 'Shopper'}{mine ? ' (you)' : ''}
                </p>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
