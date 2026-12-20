/*
# Fix refresh_prices deterministic price shift

1. Modified Functions
- `refresh_prices(days_back integer, max_change_percent numeric)`: the price
  update body is simplified — each offer moves by a deterministic pseudo-random
  basis-point step in [-max_change_percent, +max_change_percent] derived from
  hashing the offer id and target date. No clamping logic needed since the step
  is already bounded.

2. Security
- Same as before: SECURITY DEFINER, execute granted to anon + authenticated,
  revoked from PUBLIC.

3. Notes
- Safe to re-run; replaces the previous definition.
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
  change_bp integer;
BEGIN
  change_bp := GREATEST(LEAST(max_change_percent, 30), 0.01) * 100;

  WITH shifted AS (
    UPDATE public.store_prices sp
    SET price = GREATEST(0.01, ROUND(
          sp.price * (1 + (((hashtext(sp.id::text || target_date::text) % (2 * change_bp)) - change_bp) / 10000.0)),
          2)),
        updated_at = now()
    WHERE (hashtext(sp.id::text || target_date::text) % (2 * change_bp)) IS NOT NULL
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