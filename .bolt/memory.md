# Project memory

## Product intent & audience

- **PriceWise**: product price comparison platform — compare product prices across stores.
- Core features: product listings, store-wise prices, comparison, search/filters, price history, comparison charts.
- Differentiators: Best Deal Finder (lowest price highlighted), price history, watchlist, price drop indicators, smart search.
- **Store reliability reviews** in product detail drawer: 1–5 star ratings, write/edit feedback, per-store averages.
- Auth: email/password via header account button; optional — visitors browse everything and read reviews. Signed-in users get private watchlist and review writes.
- Audience: deal-shopping consumers; auth is enhancement, not gate.

## Brand personality & voice

- Deal-focused, data-driven, helpful — savings made visually obvious (crossed-out highest price).
- Concise, commerce-oriented copy.

## Visual design & UX direction

- Vite + React + Tailwind + lucide-react icons only (per `.bolt/prompt`); `@/` path alias.
- Charts hand-built pure SVG (no chart library) — 30/60/90-day price history with today's price marked.
- Layout: hero + search, filter bar, product grid, watchlist tab with live count badge, product detail drawer, header account button.
- Product cards: best price highlighted, highest price struck through; "Lowest ever" / "Great deal" ribbons; green/red % drop badges vs yesterday.
- Detail drawer: store-by-store breakdown with colored price bars, stock badges, "View at store" buttons, "BEST" tag on cheapest store, plus reviews section.
- Reviews UX: interactive 1–5 star input, edit own review, average rating per store; read-only for signed-out users.
- Eye icon toggles watchlist.

## Decisions, constraints & rationale

- Stack: vite-react, `@/` alias, Supabase backend (stores, products, store prices, price history tables); auth-backed reviews migration (user, store, rating, text, timestamps).
- AuthContext manages session; sign-in/sign-up modal from header. Review writes restricted to authenticated users; reads open to all.
- Drawer receives `stores` prop from App to scope reviews per store.
- **Data-driven pricing (new)**: a database function runs on each page load, nudging each store's price by a small random margin and saving the day's snapshot into history. All stats — best deal, drop %, "lowest ever", 90-day chart — are computed live from database data; no hardcoded prices. Verified via refresh: 90 offers updated, today's snapshot saved.
- Seed data: 18 products, 8 categories, 5 stores (Shopzilla, TechMart, ValueHub, MetroDeals, PrimeCart), 90 offers, ~8,200 history points.
- Prior fixes: store list/filter loading; index-based access instead of `.at()` for typecheck compatibility.
- Build and typecheck pass.

## Open questions & assumptions

- Auth limited to email/password; social login / password reset not built.
- Review moderation/reporting flow undefined.
- Signed-out watchlist persistence scope (local vs session) unconfirmed; signed-in watchlist assumed server-persisted.
- "View at store" buttons remain placeholders — real store URLs unconfirmed.
- Currency/region for prices not specified.
- Random price shifts simulate market activity; real pricing feed/refresh cadence still needed.