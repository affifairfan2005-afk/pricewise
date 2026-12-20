/*
# Add user accounts support: reviews table + per-user watchlist

1. New Tables
- `reviews`: user feedback about store reliability for a product.
  - `id` (uuid, primary key)
  - `product_id` (uuid, not null -> products.id, cascade)
  - `store_id` (uuid, not null -> stores.id, cascade)
  - `user_id` (uuid, not null, defaults to the authenticated user -> auth.users, cascade)
  - `rating` (integer 1-5, not null)
  - `comment` (text, not null default '')
  - `created_at` (timestamp)
  - one review per user per product+store (unique index).

2. Modified Tables
- `watchlist`: added `user_id` (uuid, nullable, defaults to the authenticated user -> auth.users, cascade)
  so signed-in users keep a private watchlist while anonymous visitors keep the shared demo watchlist.
  Existing rows are untouched.

3. Security
- RLS stays enabled on both tables.
- `reviews`: everyone can read; only signed-in users can insert/update/delete their own rows
  (insert is checked against auth.uid() = user_id).
- `watchlist`: anonymous visitors keep access to rows with no owner (user_id is null);
  signed-in users only see and delete rows they own.
- Grants: SELECT on reviews to anon+authenticated; INSERT/UPDATE/DELETE to authenticated.

4. Notes
- No existing columns or rows are dropped or altered beyond the additive user_id column.
*/

CREATE TABLE IF NOT EXISTS reviews (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id uuid NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  store_id uuid NOT NULL REFERENCES stores(id) ON DELETE CASCADE,
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  rating integer NOT NULL CHECK (rating >= 1 AND rating <= 5),
  comment text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (product_id, store_id, user_id)
);

CREATE INDEX IF NOT EXISTS idx_reviews_product ON reviews(product_id);

ALTER TABLE reviews ENABLE ROW LEVEL SECURITY;

GRANT SELECT ON reviews TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON reviews TO authenticated;

DROP POLICY IF EXISTS "Public read reviews" ON reviews;
CREATE POLICY "Public read reviews" ON reviews
FOR SELECT TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "Users insert own reviews" ON reviews;
CREATE POLICY "Users insert own reviews" ON reviews
FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users update own reviews" ON reviews;
CREATE POLICY "Users update own reviews" ON reviews
FOR UPDATE TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users delete own reviews" ON reviews;
CREATE POLICY "Users delete own reviews" ON reviews
FOR DELETE TO authenticated USING (auth.uid() = user_id);

ALTER TABLE watchlist ADD COLUMN IF NOT EXISTS user_id uuid DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE;

DROP POLICY IF EXISTS "Public read watchlist" ON watchlist;
DROP POLICY IF EXISTS "Public insert watchlist" ON watchlist;
DROP POLICY IF EXISTS "Public delete watchlist" ON watchlist;

DROP POLICY IF EXISTS "Anon read ownless watchlist" ON watchlist;
CREATE POLICY "Anon read ownless watchlist" ON watchlist
FOR SELECT TO anon USING (user_id IS NULL);

DROP POLICY IF EXISTS "Anon insert ownless watchlist" ON watchlist;
CREATE POLICY "Anon insert ownless watchlist" ON watchlist
FOR INSERT TO anon WITH CHECK (user_id IS NULL);

DROP POLICY IF EXISTS "Anon delete ownless watchlist" ON watchlist;
CREATE POLICY "Anon delete ownless watchlist" ON watchlist
FOR DELETE TO anon USING (user_id IS NULL);

DROP POLICY IF EXISTS "Users read own watchlist" ON watchlist;
CREATE POLICY "Users read own watchlist" ON watchlist
FOR SELECT TO authenticated USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users insert own watchlist" ON watchlist;
CREATE POLICY "Users insert own watchlist" ON watchlist
FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users delete own watchlist" ON watchlist;
CREATE POLICY "Users delete own watchlist" ON watchlist
FOR DELETE TO authenticated USING (auth.uid() = user_id);