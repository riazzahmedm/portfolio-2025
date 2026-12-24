# Architecture

How the app is built. Read [`README.md`](../README.md) first for the map and [`AGENTS.md`](../AGENTS.md) for the rules. Where something could not be verified it is marked **(unverified)**.

## Shape of the system

```
Browser ──► Next.js (Vercel)
              ├─ pages / server components   read Supabase with the ANON key (public data)
              └─ API routes  /app/api/**      read with ANON, write with the SERVICE-ROLE key after isAdmin()
                      │
                      ├─ Supabase  Postgres tables + Storage buckets (blog-images, place-photos, shop-images)
                      ├─ TMDB      film search, details, where to watch (proxied through /api/tmdb/*)
                      └─ next/og   share-card images (/api/*-card/[id])

public/flythrough/ebc.html  ── a standalone SVG page (the trail map), served through a rewrite
```

- **All Supabase access is server-side.** There are no `NEXT_PUBLIC_` keys. The browser only talks to this app's own `/api/*` routes.
- **Row-level security is ON for every table with NO policies** (`supabase/full-schema.sql`), so the public (anon) key can read and write nothing, even if it leaks. The shared client in `lib/supabase.ts` therefore uses the **service-role key** (server only, never imported by a client component). The anon key is used only by `createAuthClient()` for customer sign-in, which goes through Supabase Auth and never touches the tables.
- **Who may do what is decided in the API routes**, not in the database: every write route calls `isAdmin()` first, and public reads add their own filters (for example published posts only). Never add a `using (true)` policy: the previous database had "Anon write" policies and tables with RLS off, which Supabase flagged as critical.
- Lists over 1000 rows are read in pages with `lib/fetch-all.ts` (PostgREST caps a response at 1000).

## Auth

### Admin (Riaz)
- `POST /api/auth/admin` checks `ADMIN_PASSWORD` (compared as hashes with `timingSafeEqual`), rate-limited to 10 tries per address per 15 minutes, then sets an `admin` cookie: `httpOnly`, `sameSite=strict`, `secure` in production, 30 days.
- The cookie value is `<expiresAtMs>.<HMAC-SHA256>`, signed with `ADMIN_COOKIE_SECRET` (`lib/admin-auth.ts`). `isAdmin()` verifies it.
- **Every write route calls `isAdmin()` first.** The UI also asks `GET /api/auth/admin` to decide whether to show admin buttons, but the server check is the real one.
- `/admin` is a password gate (`components/admin/PasswordGate.tsx`) over tabs: overview, shop, movies, places, blog, art.
- **Reaching the admin from the installed app** (which has no address bar): the RIAZ stamp in the Movies header (`components/movies/AmbientHeader.tsx`) links to `/admin?tab=movies`. Signed-out visitors who tap it just see the password gate. The nav bars also have a `+` that goes to the relevant admin tab once you are signed in.

### Shop customers
- Email one-time code through Supabase Auth (`/api/shop/auth/send-otp`, `verify-otp`). Rate-limited per email (1 a minute) and per address (10 an hour).
- The session lives in two `httpOnly` cookies, `shop-session` (access token) and `shop-refresh`. `lib/customer-auth.ts` refreshes an expired access token and updates the cookies when it can.

### Rate limiting
`lib/rate-limit.ts` is a fixed-window counter stored in the `rate_limits` table so it works across serverless instances. **Until that table exists it silently falls back to per-instance memory**, so nothing breaks before the SQL is run, but the limit is then weak. Whether the SQL has been run in production is **unverified**; see NEXT-STEPS.

## Data model

All tables live in the one Supabase project. [`supabase/full-schema.sql`](../supabase/full-schema.sql) creates everything in one go and can be re-run safely (`if not exists`). It replaces the older `supabase-schema.sql` and `supabase/migrations.sql`, which are history. When you add a column, add it to `full-schema.sql` too (as `alter table ... add column if not exists`), so a fresh database always matches the code.

| Module | Tables | Notes |
|---|---|---|
| Movies | `logs`, `watchlist`, `movie_lists`, `movie_list_items`, `series_progress` | `logs` is the watch log (see Movies below). `watchlist` is "Watch Later". `movie_lists.is_public`; `movie_list_items` has `rank` for ordered lists; `series_progress` is unique per `tmdb_id` with a status of watching, on hold, dropped or completed |
| Been there | `places`, `place_visits` (+ `logs` for theatre visits) | `places` is shared with Movies (a theatre is a place). `place_visits`: date, timing, vibe, note, `photos text[]`, `spend_per_head` (whole rupees), `must_order text[]`. A place is unique by kind, lower(name), lower(city) |
| Blog | `blog_posts` | Has an optional `accent` (`#rrggbb`) |
| Destinations | `travel_places`, `travel_journeys` | A journey's `legs` are JSON: from and to place ids, how, and the day |
| Art | `art_pieces` | Ordered by `sort_order`, then `created_at` |
| Shop | `shop_products`, `shop_variants`, `shop_categories`, `shop_tags`, `shop_product_tags`, `shop_orders`, `shop_order_items`, `shop_coupons`, `shop_bundle_deals`, `shop_settings`, `shop_events` | Order status: `pending_payment`, `payment_submitted`, `confirmed`, `shipped`, `delivered`, `cancelled`. Payment status: `unpaid`, `submitted`, `verified` (`lib/shop.types.ts`) |
| Infra | `rate_limits` | `key`, `hits`, `window_start` |

**Storage buckets:** `blog-images`, `shop-images`, `place-photos` (public; `place-photos` is created by the SQL block). Where Art images are stored is **unverified**.

## Patterns used across modules

- **Rollout-safe SQL.** New columns and tables are added by hand-run SQL. Code that reads a new column catches the "missing table or column" error and falls back to the old shape (`visitsNotReady()` in `lib/places-core.ts`, `placesNotReady()` in `lib/movies-select.ts`). Writes that need the new SQL return a plain 503 that names the SQL block.
- **Pure logic in `lib/*-core.ts`.** `lib/places-core.ts` imports nothing and is unit-tested (`lib/places-core.test.ts`). Put testable rules (sorting, grouping, search matching, ranking, "on this day", sanitising input) there.
- **Input sanitising.** Write routes whitelist and trim fields (`sanitizeVisit`, `sanitizePlace`) and never spread the request body into a query.
- **Tap-to-reveal actions.** `components/movies/useTapReveal.ts`: hover on a mouse, tap on touch.
- **Theming.** Dark by default. `lib/theme.tsx` toggles a `light` class on `<html>` and stores the choice in `localStorage`. The blog has its own `data-theme` and a per-post colour: `components/blog/AccentScope.tsx` sets `--pa-dark-rgb` / `--pa-light-rgb` from the post's `accent`, or from the cover photo when none is set.
- **Smooth scroll** is `lenis` (`components/providers/SmoothScroll.tsx`).
- **Redirects, rewrites, headers** are in `next.config.ts`: legacy URLs redirect to a section, `/flythrough/ebc` rewrites to the static page, and production sends the security headers (development drops `X-Frame-Options` so the preview frame works).
- **SEO.** `app/sitemap.ts` (revalidated hourly: static routes, case studies, published posts; **place and movie detail pages are not listed**), `app/robots.ts`, `app/opengraph-image.tsx`, and JSON-LD on blog posts.

## Modules

### Movies (`/movies`)
- **The log (`logs`).** Type (movie, series, episode), TMDB id, title, poster, year, a **vibe** (`masterpiece` "This is Cinema", `loved`, `solid` "Mid", `fine` "Boring", `painful`), review, watched date, platform, plus for theatre visits the place, screen format, and a separate theatre vibe and time of day. Series logs carry season and episode.
- **Pages.** The grid with search and a filter panel and an "On this day" strip; a detail page; `/movies/lists` and `/lists/[slug]` (curated, ordered lists); `/movies/tracker` (series progress); `/movies/wrapped` (a yearly recap, the largest file in the repo, about 1700 lines).
- **Watch Later** (`watchlist`) shows where each title streams (`/api/watchlist/providers`).
- **TMDB** is only called through `/api/tmdb/*`, guarded by `lib/tmdb-guard.ts`. A Letterboxd export is restored with `scripts/restore-letterboxd.mjs`.
- **Share cards.** See "Share cards" below.

### Been there (`/places`)
- Design and decisions: [`docs/superpowers/specs/2026-11-10-been-there-design.md`](superpowers/specs/2026-11-10-been-there-design.md) and the plan beside it. Read the spec's "Calls made after the builder check" section.
- **Timeline** = `place_visits` merged with theatre movie logs (`platform = 'theatre'` and a place), newest first, grouped by month. `GET /api/places/timeline` takes `kind`, `timing`, `vibe`, `city`, `q`, `cursor`, `limit`; the server loads everything and filters in memory, then pages by a cursor.
- **Other reads:** `/api/places/ranking` (one row per place, most visited first), `/api/places/on-this-day` (the browser sends its own date), `/api/places/wishlist`, `/api/places/[id]/detail`.
- **Writes** (admin): visits (`/api/places/visits`, `/visits/[id]` for edit and delete), places, wishlist, photo upload. A place leaves the wishlist when its first visit is logged. Theatre rows are read-only here: edit their theatre details through the sheet, delete the movie log from Movies.
- **UI.** A café diary, styled by `app/places/places.css` under `.diary`. `components/places/PlacesBrowser.tsx` is the page: the stamp card (`StampCard`, one stamp per place), search, filters (Kind, When, How, City), "By date" notebook pages (`Timeline`) or "By place" punch cards (`Punches`), and "To try" sticky notes (`Wishlist`). Edit and delete use `EditSheet` and `ConfirmModal`; `PlaceVisits` gives the place page the same controls.
- **Photos** are compressed in the browser (`lib/place-photos.ts`, `lib/compress-image.ts`) and uploaded to the `place-photos` bucket.
- **Ordering rule** inside a day: night, evening, afternoon, morning, then visits with no time of day.

### Blog ("Field Notes", `/blog`)
- Posts are in `blog_posts`; the body is a list of content blocks (`ContentBlock` in `lib/blog.types.ts`: markdown, video embeds, and a **raw HTML block that is rendered as-is, so it must stay admin-only**), drawn by `components/blog/BlockRenderer.tsx`; the editor is `components/blog/AdminForm.tsx` (`/blog/admin`). Images go to the `blog-images` bucket.
- A post can show a **trail map card**: `lib/blog-extras.ts` maps a post slug to its page, and `components/blog/FlythroughCard.tsx` renders it.

### Shop (`/shop`)
- Prints with variants (sizes), categories, tags, bundle deals and coupons; pricing rules in `lib/shop-pricing.ts`.
- **Checkout is manual UPI.** The customer gets an order, pays to the UPI id in `shop_settings`, and submits the UTR on `/shop/checkout/payment`; the admin verifies it and moves the order along.
- **Stock is reserved when the order is created.** `lib/shop-stock.ts` releases it on cancel. `POST /api/admin/shop/orders/sweep` cancels unpaid orders older than N hours (default 48) and gives back stock and coupon uses.
- `shop_events` collects storefront analytics (`/api/shop/events`, rate-limited); `/api/admin/shop/analytics` reads it.

### Art (`/art`)
`art_pieces` rows, a gallery with a viewer, a background colour sampled from each piece's image (`lib/art-color.ts`), managed in the admin Art tab.

### Portfolio (`/`) and case studies (`/work/[slug]`)
The home page sections are in `components/sections/` and fed from `lib/data.ts` (`PROJECTS` and the rest). `lib/work.ts` adds the long-form brief and build notes per project; `generateStaticParams` pre-renders the case-study pages. To add a project, add it to `PROJECTS` and give it an entry in `DETAILS` in `lib/work.ts`.

### Destinations (`/travel`)
A full-screen MapLibre globe styled as a paper atlas, with OpenFreeMap tiles (no key) and AWS Terrarium elevation.

- **One read:** `GET /api/travel` returns places and journeys through `buildAtlas` (`lib/travel-core.ts`), which cuts every date down to the month for visitors. It is never cached, because the answer depends on the cookie.
- **Admin only:** Add place, Surprise me, editing, adding and deleting journeys, photo upload (`place-photos/travel/`) and place search (a proxy to OpenStreetMap's Nominatim, one request a second).
- **Split:** `components/travel/atlas-map.ts` draws on the map (pins, routes, the moving vehicles, the camera); `TravelAtlas.tsx` owns the buttons, logbook, cards and forms.
- **Before the SQL is run** the page shows an empty globe, and tells the admin what to run.

### Everest Base Camp trail map (`/flythrough/ebc`)
A standalone page, `public/flythrough/ebc.html`: one SVG drawn by script, no libraries. The address keeps its old name so existing links still work (it replaced a three.js flythrough, which is in git history).
- **Scroll maps to the walk.** `trail-core.js` turns the scroll fraction into the current stop, altitude and day card; the walk ends at 0.83 and the rest pulls back to the whole trail, a helicopter home and the trip numbers.
- **Content is data at the top of the script:** `route` (GPS waypoints), `stops` (days, altitudes, notes, photos from `blog-images`) and `peaks`. Mountains, contours and forests are drawings placed for effect, not survey data.
- **Theme** follows the blog's `localStorage['blog-theme']`, else the device. Reduced motion turns off the easing and the stamp thud.
- **Link preview** is `ebc-preview.jpg` (800x499). Linked from the blog post (a card) and from the sitemap.

### Share cards
- `lib/share-card.tsx` draws the ember card (glow, sparks, a tilted poster, a headline, a two-line caption, a footer) with `next/og` at 1080x1920.
- `/api/hype-card/[id]` (Watch Later, "I'm super hyped") and `/api/watched-card/[id]` (a watched log, headline and colours by vibe) use it. `/api/story-card/[id]` is the older "classic" card with its own layout.
- **Share cards are an admin tool.** The Share buttons (Movies log cards, Watch Later cards, the Wrapped page) only render for the admin, and the three `/api/*-card/[id]` routes return 401 without the admin cookie (a render fetches fonts and draws a large image, so it is not open to anyone). The blog's Share icon is different: it copies a link and is for readers.
- `components/movies/StoryCardModal.tsx` is the share sheet (preview, Download, Share; a Classic / Poster switch for logs).
- Output is PNG; the poster cards are large (see NEXT-STEPS).

### Installable app (PWA)
- **Manifest:** `app/manifest.ts` (served at `/manifest.webmanifest`). The installed app opens on `/hub`, is `standalone` and portrait, and has three long-press shortcuts: Log a place (`/admin?tab=places`), Been there and Watchlog.
- **Icons:** `public/icons/icon-192.png`, `icon-512.png` and `icon-maskable-512.png`, plus `app/apple-icon.png` (Next links it automatically). They are the Riaz stamp (`public/shop-logo.png`) on the site's near-black. Regenerate with `node scripts/generate-icons.mjs` (uses `sharp` locally only).
- **Service worker:** `public/sw.js`, registered in production only by `components/providers/RegisterServiceWorker.tsx`. It is deliberately tiny: page loads go to the network, and only if that fails does it show `public/offline.html`. **It caches nothing else**, so admin, shop and API responses are never stored or served stale. To change the offline page, edit it and bump `VERSION` in `sw.js`. `next.config.ts` serves `/sw.js` with `Cache-Control: no-cache`.
- **Installing:** the site can be installed from the browser's own menu (or Share, then Add to Home Screen, on iPhone). The hub shows no install prompt.
- `app/layout.tsx` exports `viewport` (theme colour `#050505`, dark colour scheme) and `appleWebApp` metadata.

## Deploy
Vercel builds `main`. Set the env vars from `.env.example` in the Vercel project. After pushing, wait for the deploy and check the live URL (for example a changed API route or share card). There is **no CI** yet.
