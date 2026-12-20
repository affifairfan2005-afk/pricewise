/*
# PriceWise schema: products, stores, offers and price history

1. New Tables
- `stores`: partner shops (name, slug, logo color, rating).
- `products`: catalog items (name, brand, category, description, image url, specs).
- `store_prices`: current price of a product at a store, plus in-stock flag and a link.
- `price_history`: dated price snapshots per product+store, used for history chart and drop indicator.
- `watchlist`: single-tenant saved products (no sign-in in this app).

2. Relationships
- `store_prices.product_id` -> `products.id` (cascade).
- `store_prices.store_id` -> `stores.id` (cascade).
- `price_history.product_id`/`store_id` -> same parents (cascade).
- `watchlist.product_id` -> `products.id` (cascade). Unique per product.

3. Security
- RLS enabled on all five tables.
- No sign-in screen exists, so all policies target `anon, authenticated` and the
  catalog data is intentionally public/shared. Watchlist is public in this
  single-tenant demo (USING true), documented here.
- Grants: SELECT on catalog tables for anon+authenticated; watchlist gets full CRUD.

4. Notes
- All statements are idempotent (IF NOT EXISTS / DROP POLICY IF EXISTS).
*/

CREATE TABLE IF NOT EXISTS stores (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL UNIQUE,
  slug text NOT NULL UNIQUE,
  color text NOT NULL DEFAULT '#0f766e',
  rating numeric(2,1) NOT NULL DEFAULT 4.0,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS products (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  brand text NOT NULL,
  category text NOT NULL,
  description text NOT NULL DEFAULT '',
  image_url text NOT NULL DEFAULT '',
  specs jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS store_prices (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id uuid NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  store_id uuid NOT NULL REFERENCES stores(id) ON DELETE CASCADE,
  price numeric(10,2) NOT NULL,
  in_stock boolean NOT NULL DEFAULT true,
  url text NOT NULL DEFAULT '',
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (product_id, store_id)
);

CREATE TABLE IF NOT EXISTS price_history (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id uuid NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  store_id uuid NOT NULL REFERENCES stores(id) ON DELETE CASCADE,
  price numeric(10,2) NOT NULL,
  captured_on date NOT NULL,
  UNIQUE (product_id, store_id, captured_on)
);

CREATE TABLE IF NOT EXISTS watchlist (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id uuid NOT NULL UNIQUE REFERENCES products(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_products_category ON products(category);
CREATE INDEX IF NOT EXISTS idx_products_name ON products(name);
CREATE INDEX IF NOT EXISTS idx_store_prices_product ON store_prices(product_id);
CREATE INDEX IF NOT EXISTS idx_price_history_product ON price_history(product_id);

ALTER TABLE stores ENABLE ROW LEVEL SECURITY;
ALTER TABLE products ENABLE ROW LEVEL SECURITY;
ALTER TABLE store_prices ENABLE ROW LEVEL SECURITY;
ALTER TABLE price_history ENABLE ROW LEVEL SECURITY;
ALTER TABLE watchlist ENABLE ROW LEVEL SECURITY;

GRANT SELECT ON stores, products, store_prices, price_history TO anon, authenticated;
GRANT SELECT, INSERT, DELETE ON watchlist TO anon, authenticated;

DROP POLICY IF EXISTS "Public read stores" ON stores;
CREATE POLICY "Public read stores" ON stores FOR SELECT TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "Public read products" ON products;
CREATE POLICY "Public read products" ON products FOR SELECT TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "Public read store_prices" ON store_prices;
CREATE POLICY "Public read store_prices" ON store_prices FOR SELECT TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "Public read price_history" ON price_history;
CREATE POLICY "Public read price_history" ON price_history FOR SELECT TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "Public read watchlist" ON watchlist;
CREATE POLICY "Public read watchlist" ON watchlist FOR SELECT TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "Public insert watchlist" ON watchlist;
CREATE POLICY "Public insert watchlist" ON watchlist FOR INSERT TO anon, authenticated WITH CHECK (true);

DROP POLICY IF EXISTS "Public delete watchlist" ON watchlist;
CREATE POLICY "Public delete watchlist" ON watchlist FOR DELETE TO anon, authenticated USING (true);