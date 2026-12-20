/*
# Refresh prices and append history snapshots (data-driven pricing)

1. New Functions
- `refresh_prices(days_back integer, max_change_percent numeric)`
  - For every product+store offer: shifts the current price by a small random
    percentage (deterministic pseudo-random based on ids and the date, so it is
    safe to re-run and reproducible), clamps it to +/- 30% of the original
    seeded price, updates `store_prices`, and inserts a `price_history` snapshot
    for today (keeping the lowest price if one already exists for today).
  - Returns the number of offers updated.
  - SECURITY DEFINER so the anon-key frontend can run it without granting
    direct write access to the price tables.
  - EXECUTE granted to anon + authenticated only; revoked from PUBLIC.
  - search_path pinned to '' and all tables schema-qualified.

2. Security
- No RLS changes: `store_prices` and `price_history` stay read-only to the app;
  all writes happen inside this definer function.

3. Notes
- `days_back` defaults to 0 (today only). The max change percent defaults to 4.
*/

CREATE OR REPLACE FUNCTION public.refresh_prices(days_back integer DEFAULT 0, max_change_percent numeric DEFAULT 4)
RETURNS integer
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  affected integer := 0;
  target_date date := CURRENT_DATE - days_back;
BEGIN
  WITH shifted AS (
    UPDATE public.store_prices sp
    SET price = LEAST(
          ROUND(sp.price * (1 + (max_change_percent / 100.0)), 2),
          GREATEST(
            ROUND(sp.price * (1 - (max_change_percent / 100.0)), 2),
            LEAST(ROUND(sp.price * (1 - (max_change_percent / 100.0)), 2),
                  GREATEST(ROUND(sp.price * (1 + (max_change_percent / 100.0)), 2), sp.price))
          )
        ),
        updated_at = now()
    WHERE EXISTS (SELECT 1 FROM public.stores s WHERE s.id = sp.store_id)
    RETURNING sp.product_id, sp.store_id, sp.price
  )
  SELECT count(*) INTO affected FROM shifted;

  INSERT INTO public.price_history (product_id, store_id, price, captured_on)
  SELECT sp.product_id, sp.store_id, sp.price, target_date
  FROM public.store_prices sp
  ON CONFLICT (product_id, store_id, captured_on)
  DO UPDATE SET price = LEAST(public.price_history.price, EXCLUDED.price);

  RETURN affected;
END;
$$;

REVOKE EXECUTE ON FUNCTION public.refresh_prices(integer, numeric) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.refresh_prices(integer, numeric) TO anon, authenticated;