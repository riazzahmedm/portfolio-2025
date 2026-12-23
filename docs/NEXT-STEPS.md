# Status and next steps

A handover for whoever (human or AI) works on this next. Written 2026-11-30, updated 2026-12-03. The code described as done is on `main`; see the incident below for what the live site can currently do. Read [`AGENTS.md`](../AGENTS.md) before changing anything, and [`ARCHITECTURE.md`](ARCHITECTURE.md) for how things work.

## INCIDENT (2026-12-03): the database was deleted, and the live site has no data

- **What happened.** The Supabase project **"Portfolio"** (ref `lbdclifolhxmvlzctltd`, created about 25 May 2026) lived in the **Doozylabs** organisation, which has two Owners. It was **deleted by the other Owner between about 30 Nov and 2 Dec 2026**. Evidence: its address stopped resolving; no pause or deletion email arrived (only a security notice on 1 Dec and a sign-in email on 25 Nov); the organisation's usage page still shows traffic and storage this billing cycle from a project that is no longer listed, and the day-by-day traffic chart stops after 30 Nov. Supabase treats deletion as permanent. A support request to restore it was recommended; the outcome is unknown.
- **What was lost.** Everything in that project: the movie log and Watch Later, lists, series progress, blog posts, art entries, shop products and orders, Been there places and visits, the customer accounts, and all uploaded images (blog, shop, place photos). **No copy was found** on the owner's machine, in the Internet Archive, in the live site's caches, or in earlier session logs. What survives: the schema (this repo), the Everest day texts (`public/flythrough/ebc.html`), and anything the owner can re-export (Letterboxd for movies, original art and photos).
- **State now.** A **new project "Portfolio"** (ref `wgnxebyvbbqcxnbwxojr`, in the **Riaz** organisation, owner only) was created on 2026-12-03 and set up with `supabase/full-schema.sql`. It was tested locally with the new keys: all data routes answer 200 with empty results, the public key reads and writes nothing, and the server key works. **It is empty**; content still has to be restored. The live site only works once the Vercel variables are updated **and** this code is deployed (the old code reads with the public key, which now sees nothing).
- **Restored so far (2026-12-03).** The **three blog posts** were rebuilt from copies that survived in earlier AI-session logs (full text and layout; the photos did not survive): *Cold Nights, Thin Air and a Rock at 17,600ft* (`everest-base-camp-2026`, accent `#8a97a8`, tags Nepal / Trekking / Himalayas / Adventure, published 15 Oct 2026), *Five Boys, Three Bikes and One Perfect Weekend* (`chikmagalur-2026`) and *Six Boys, One Sprained Leg and No Sleep on the Schedule* (`lonavala-matheran-2026`). The Everest text is the newest version found (it may differ slightly from the last edit made in the old admin). The recovered text lives in `~/Documents/MVP/portfolio-recovery/` (outside the repo) together with `PHOTOS-TO-UPLOAD.md`, the list of the **22 photos** (19 inside the posts, 3 covers) that must come back. The posts hide a missing photo instead of showing a broken icon. Upload each one under its exact old name with `node scripts/upload-blog-photo.mjs "<name>" <file>` (`--list` shows what is still missing), and it appears by itself. Still to restore: movies (Letterboxd), Watch Later, art, shop, Been there, lists, series.
- **Recovery plan.** Create a new project in the **Riaz** organisation (the owner is its only member) and follow [`NEW-DATABASE.md`](NEW-DATABASE.md): run `supabase/full-schema.sql`, set the email templates, put the three Supabase variables in `.env.local` and Vercel, redeploy, then re-import and re-enter content. The new setup is **secure by default** (RLS on, no policies, the server uses the service-role key; the old database had "Anon write" policies and tables with RLS off, which Supabase flagged as critical). `node scripts/backup-db.mjs` saves all data and photos; run it regularly.
- **Lessons.** Two Owners on one organisation, no two-factor authentication, no backups, and no copy of the data outside Supabase. Keep the project in an organisation only the owner belongs to, turn on 2FA, and back up weekly.

## Where things stand (the code)

| Module | State |
|---|---|
| Portfolio and case studies | Done. The loader is back to its original ~2.1 s intro (a quick change to 0.6 s was reverted at the owner's request); it plays on every visit |
| Shop | Working: cart, manual-UPI checkout, orders, coupons, bundles, stock reservation with a sweep, customer sign-in. **Not tested end to end after the latest audit changes** (see "Needs the owner") |
| Movies | Working: log, Watch Later, lists, series tracker, Wrapped, TMDB, Letterboxd import. New: **share cards** (see below) |
| Been there | Working and recently expanded: place page with edit and delete of visits, a header like the Watchlog's, one search bar with a Filters panel (Kind, When, How was it, City, View), the wishlist as a bookmark in the nav bar, a **By place** ranking, an **On this day** strip, a noisy gradient background |
| Blog | Working, with an optional per-post colour and an interactive flythrough card on the Everest Base Camp post |
| Art | Working |
| Everest flythrough | Working: Lukla town walk, a plane that lands on scroll, the trek with day cards, a 360-degree orbit of Everest and end credits about Base Camp, in the portfolio's fonts and the post's colour |
| Installable app (PWA) | Added: install from the hub (Chrome/Edge prompt, an Add to Home Screen hint on iPhone), an offline page, app icons and shortcuts. **Not yet tried on a real phone** (see "Needs the owner") |
| Share cards | Watch Later "I'm super hyped" card and a **Poster** card for watched titles (headline and colours follow the vibe), plus the older Classic story card |

Earlier work, for context: a security and quality audit (merged) upgraded Next.js, added shared rate limiting, and tightened several routes; the colour theme, share-copies-link and Hub back button changes for the blog are in.

## Needs the owner (an agent cannot do these alone)

- **Run once in Supabase → SQL Editor** (for "what stood out" on a movie log): `alter table public.logs add column if not exists standouts text[] default '{}';`

0a. **Shop customer sign-in needs email set up** (custom SMTP and a code in the template; see [`NEW-DATABASE.md`](NEW-DATABASE.md) section 3). Supabase's built-in sender cannot edit the message or reliably reach customers, and the old project's emails were the plain link version, so sign-in may never have worked for real customers. Test a full checkout before taking orders.
0. **Create the new database and bring the content back** (see the incident above and [`NEW-DATABASE.md`](NEW-DATABASE.md)). Nothing else on this list matters until the site has a database.
1. ~~Confirm the `rate_limits` SQL was run~~ Moot: `full-schema.sql` creates `rate_limits` along with everything else.
2. **Test a real customer checkout and a cancel** on the live shop (place an order, submit a UTR, then cancel one) and confirm stock and coupon uses are released.
3. **Test logging a cafe or restaurant visit with a photo** on the live site, from a phone (uploads, the `place-photos` bucket, the timeline thumbnail).
4. **A movie log's "favourite person" was lost on one title ("Scene") and needs restoring**; the owner has to say who it should be. (Detail was discussed in an earlier session; ask them.)
5. **Decide the share-card file size.** The Poster cards download as PNG, 1.1 to 1.7 MB. JPEG would be about 200 to 400 KB, using `jpeg-js` and `pngjs` (both already in `node_modules` indirectly but not declared). That needs `npm install`, which was blocked once; the owner said to leave it for now. `sharp` is not an option (it crashes on Vercel here). A no-dependency alternative is a smaller poster image and fewer sparks, for roughly 0.8 to 1 MB.
6. **Decide whether the Classic story card should drop the "RIAZ" name** the way the new cards did.

7. **Try the installable app on your phone** after the next deploy: open the site, install it (Chrome: menu, Install app; iPhone Safari: Share, Add to Home Screen), check the icon, that it opens on the hub, the long-press shortcuts, and the offline page (turn on airplane mode and open it).

## Known issues and tech debt

- **No `error.tsx`, `loading.tsx` or `global-error.tsx` anywhere.** A database outage shows Next's default error page.
- **No CI.** There is no `.github/workflows`. Type check, lint, tests and build run only by hand.
- **Thin tests.** Four files, all pure helpers (`places-core`, `pick`, `fetch-all`, `cover-accent`). The shop (pricing, coupons, stock) and the API routes have none.
- ~~No full database schema~~ **Fixed:** `supabase/full-schema.sql` creates every table (21), the three photo buckets, and locks them all. It was tested on a clean Postgres, twice (it is safe to re-run). It also adds columns that only ever existed in the old dashboard (`shop_products.sort_order`, `image_fit`, `image_position`, `shop_bundle_deals.category_id`, the `watchlist` table). Keep it in step with the code when you add columns.
- **Automatic backups.** `scripts/backup-db.mjs` exists and is untested against a live project (the first run will be on the new database). Make it automatic (a weekly scheduled job on the owner's Mac, or a private GitHub Action) once the new database is in place.
- **Sitemap** lists the static pages, case studies and posts but not place or movie detail pages. There is no RSS feed and no web manifest.
- **Unused dependency?** `heic-convert` is declared but nothing in `app/` or `lib/` imports it (not checked in `components/`). Confirm before removing.
- **Very large files:** `app/movies/wrapped/page.tsx` (~1700 lines), `components/movies/AdminForm.tsx` (~1200), `app/movies/page.tsx` (~1000). Split them when touching them.
- **Lint baseline:** about 70 warnings, no errors.
- **Flythrough rough edges:** the sand trail looks slightly ragged in the middle distance where it meets the Lukla lane; a dark, smooth hillside slab sits beyond the Kani gate; trees are placed at random (a `Math.random()` per load); it has only been tested for speed on one phone-width browser.
- **Share cards:** the Boring face's mouth reads as a small frown; fonts are fetched from Google when a card renders, so a font outage degrades the type.

## Backlog (roughly in the order worth doing)

**Safety nets (small, protect everything)**
1. Branded `error.tsx`, `global-error.tsx` and `loading.tsx` (skeletons for Movies and Been there).
2. A GitHub Action on push and pull request: `npx tsc --noEmit`, `npm run lint`, `npm test`, `npm run build`.
3. Tests for the shop (`lib/shop-pricing.ts`, `lib/shop-stock.ts`, coupon rules) and a smoke test for the share-card routes. Add each new test file to the `test` script in `package.json`.
4. Export the full schema into the repo and note it in the README.

**Site-wide**
5. Search across the whole site (a command palette or a hub search): movies, places, posts, art.
6. ~~Installable PWA~~ Done (manifest, icons, offline page, Install button, "Log a place" shortcut). Possible follow-ups: cache the app shell for faster launches, and a push-notification reminder to log a visit.
7. Blog: RSS, related posts, a share image per post; add place and movie pages to the sitemap.
8. Accessibility and performance pass (keyboard focus, contrast of the dim text on dark pages, a Lighthouse run, the weight of the big images and videos in `public/`).

**Modules**
9. Been there: spend and habits, a yearly Wrapped, a dish book (all must-order dishes in one list), a richer wishlist (who recommended it, a note, a priority), a calendar view, a share card for a visit. A map view needs coordinates, which are not stored.
10. Share cards for blog posts; a smaller file size (see above).
11. Flythrough: more terrain detail one place at a time (Namche's terraces, the suspension bridges, forests, glacier and moraine near Base Camp), audio, and generalising it so more treks can be added.

## Conventions worth knowing before you start

- Commit once at the end of a batch, with no `Co-Authored-By` trailer; push only when asked, after a production build.
- New SQL goes in `supabase/migrations.sql` and the owner runs it; the code must keep working before then.
- Look at UI changes in a browser at phone width before calling them done.

## Where the history lives

- Design specs and implementation plans: `docs/superpowers/specs/` and `docs/superpowers/plans/` (portfolio, hero redesign, shop in three plans, Been there).
- Git history is detailed: commit messages say what changed and why. `git log --oneline` is a readable changelog.
