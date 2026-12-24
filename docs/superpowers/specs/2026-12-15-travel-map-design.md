# Travel map (`/travel`): design

Date: 2026-12-15. Status: draft for the owner's approval.
Reference mockup (working, throwaway, sample data): [`assets/travel-map-mockup.html`](assets/travel-map-mockup.html). Open it in a browser to see and feel the intended look and behaviour.

## Built on 24 December 2026

Approved and built. Riaz added: **Add place and Surprise me are for the admin only** (visitors get Replay and Logbook), and visitors see **month and year only** for journeys. The mockups named below hold exact dates, so they are git-ignored and stay on Riaz's laptop. As built: tables `travel_places` and `travel_journeys`, `lib/travel-core.ts`, `lib/travel.server.ts`, `app/api/travel/`, `app/travel/`, `components/travel/`. Differences from the older text below: 3D terrain is switched off only under reduced motion or on devices reporting 2 GB of memory or less, and there is no terrain toggle. Added the same day: **car**, **horse** and **scooter** as ways of travelling, each with its own drawing, and a signpost in place of the shared Hub button on this page. One journey counts a place once however often it returns there, and the names of the small stops appear only when zoomed close. The camera moves in by distance, not by way of travelling: a run of hops under 80 km touching three or more places is watched close up, and a place with two or more neighbours opens zoomed in. With journeys in more than one year, Replay offers All or a single year, and the logbook can be narrowed to a year the same way.

## Changes on 24 December 2026 (these replace anything below that disagrees)

- **Visibility (owner's answer):** everything is public. Visitors see visited and wishlist places at their exact pins. Writing stays admin-only.
- **Look (owner's answer):** a hand-inked **paper atlas globe**, not the night globe. Reference: [`assets/travel-atlas-mockup.html`](assets/travel-atlas-mockup.html), approved.
  - Parchment land, washed sea with an inked coastline, sepia hill shading with real 3D terrain, graticule, a ship and two sea creatures, a compass that turns with the map. The globe sits on the hub's cutting mat.
  - Visited: a red postmark. Wishlist: a pencil ring with "?". The card is an index card with a taped photo. Filters are bookmark tabs; actions are ticket-stub buttons. Replay draws a dotted ink route.
  - Fonts: IM Fell English for titles, Caveat for handwriting. Page title "Destinations", as on the hub passport.
- **Basemap:** OpenFreeMap vector tiles with our own style (no key; attribution shown), plus Terrarium elevation tiles. This settles the CARTO licence question.
- **Close-up limits:** terrain exaggeration 1.15, maximum zoom 11 and pitch 62. Closer than that the camera ends up inside the mountains.
- **Hub:** the passport in `components/hub/HubDesk.tsx` becomes the link to `/travel` and loses its "Coming soon" stamp (there is no `app/hub` tile to add).
- **Conventions:** the system cursor, like every other page.

## Journeys (added 24 December 2026)

Riaz sent his travel list (December 2025 to October 2026) and asked to see it on the atlas. Reference: [`assets/travel-atlas-journeys-mockup.html`](assets/travel-atlas-journeys-mockup.html).

- **Controls (chosen 24 December):** the "travel kit" drawn objects (film reel, journal, die, map pin) for the bottom row, with no glow behind them (labels have a thin ink outline). Riaz turned down a signpost, passport stamps, a compass menu, a departures board and pen notes.
- **Title and filters (chosen 24 December):** the title "Destinations" is the front of a folded map (creased paper, dotted route, ✕, slight tilt). The filters All, Been and To go are a drawn globe, boot and paper plane. These replace the bookmark tabs.
- **Vehicles:** hand-drawn, animated, turned to face the way they travel.
- **What it adds:** journeys (date, from, to, way of travelling) drawn as routes: flight, bus or road, train, on foot or horse, helicopter. A logbook lists them; tapping one draws it with a moving vehicle. Replay plays all of them in order. This replaces the "no route lines" non-goal below.
- **Places come from journeys:** a place card shows how often Riaz arrived there. Bengaluru, Delhi, Neral and Pheriche are treated as passed through (a dot, not counted as visited).
- **Sources:** Riaz's list, with exact dates and extra legs for Chikmagalur, Lonavala and Everest from the three published blog posts.
- **If approved:** it needs a second table (journeys and their legs) and admin controls to add a journey.
- **Open:** dated journeys show a visitor Riaz's routine (which city he leaves from and when he is away). Options: exact dates, month only, or journeys private.

## Intent and the why
Riaz wants every place he has been, and every place he wants to go, marked on one interactive 3D map on his site. It should feel made, not templated: a dark globe you can spin and zoom into real terrain, where visited places glow, wishlist places pulse like beacons, and **marking a wishlist place as visited is a small ceremony** (the Riaz stamp lands, the pin fills, the camera flies in). It is partly a personal record of where he has been, partly something to show off. The data (the old database) was lost once; this is part of rebuilding the site into something he is proud of.

## Goals
- One page, `/travel`, linked from the hub (`/hub`), showing all places on a 3D globe that opens into real 3D terrain when zoomed in.
- Two states per place: **visited** and **wishlist**. Filter: All / Visited / Wishlist.
- Interactions: tap a place for its card (name, country, note, date, photos); **Mark as visited** on wishlist places (stamp animation + fly-in); **Replay my travels** (visited places appear in date order with the year behind them); **Surprise me** (flies to a random wishlist place); counters (visited, wishlist, countries).
- Admin can add a place by **searching a name or tapping the map** (both), edit it, delete it, switch it between wishlist and visited, and attach photos.
- Visitors can only look. Everything that writes is admin-only (route check **and** hidden controls), as everywhere else on the site.

## Non-goals
- No trip hierarchy or route lines. A place may carry an optional free-text **trip** label and an optional **blog post** slug; nothing more.
- No scratch-off fog (built and tried in the mockup; the owner preferred the plain night globe). No clustering logic required for the first version unless the map is unusable at ~150 points (builder's call).
- No Google Maps, no paid map services, no API keys the owner has to buy.
- No offline mode, no multi-user, no public submissions.

## Anti-goals (a failure even if it technically works)
- It looks like a stock map widget or a generic "pins on a map" template.
- It is slow or janky on the owner's phone (he uses the site mostly on a phone), or the page crashes on a phone with no WebGL/terrain support.
- A visitor can write anything, or a map/geocoding key or the service-role key reaches the browser.

## Constraints (from this repo; see `AGENTS.md`)
- Next.js 16 App Router; read the matching guide in `node_modules/next/dist/docs/` before using unfamiliar APIs. All Supabase access is server-side (service role in `lib/supabase.ts`); RLS stays on with **no policies**.
- New table goes into `supabase/full-schema.sql` (idempotent) and the owner runs it by hand; the app must degrade with a plain message that names the missing SQL if the table is absent (see `lib/places-feed.server.ts`).
- No `sharp` in request paths; compress photos in the browser (`lib/compress-image.ts`) and upload through the existing image-upload helper (`lib/image-upload.server.ts`).
- UI conventions: dark by default, tokens in `app/globals.css`, Oswald / Space Mono / Playfair, `NavBack`/`ScrollNav` bar, card actions as round `gc-btn`, edit forms in a bottom sheet (`components/places/EditSheet.tsx`), `sonner` toasts, `ConfirmModal` for deletes, respect `prefers-reduced-motion`, phone width first.
- **Ask the owner before `npm install`.** This feature needs one dependency, `maplibre-gl`. Load it only on `/travel` (dynamic import, client only).
- Add every new `*.test.ts` to the explicit list in `package.json`; keep tested code free of the `@/` alias and framework imports (put pure logic in `lib/travel-core.ts`).
- Run `npm run build` before any push; push only when the owner says so. No `Co-Authored-By` lines.
- Add the new table to `scripts/backup-db.mjs` (`TABLES`) and mention it in `docs/NEW-DATABASE.md`/`docs/BACKUPS.md` (the weekly backup must include it).

## Approaches considered
| Approach | Verdict |
|---|---|
| **A. MapLibre GL: globe projection plus 3D terrain** (free, open source, no key) | **Chosen by the owner.** Real, zoomable, tiltable terrain (Everest in 3D); one dependency. Cost: terrain is heavy on weak phones, so provide a flat-globe fallback. |
| B. Stylised globe in three.js (already vendored) | Matches the flythrough but cannot zoom into real places. Rejected. |
| C. Cesium | Realistic but 3 MB+ and token-based. Rejected. |
| D. Mapbox | Prettiest ready styles but needs a token and billing card. Rejected. |

Also tried and dropped by the owner: a trips-with-stops model, and a "scratch-off fog" layer (heatmap trick, in the mockup history).

## The design

### Data
One new table, `travel_places`:
- `id uuid pk`, `name text not null`, `country text`, `lat double precision not null`, `lng double precision not null` (valid ranges enforced), `status text not null check in ('wishlist','visited') default 'wishlist'`, `visited_on date` (null for wishlist; may be null for a visited place whose date is unknown), `note text`, `photos text[] not null default '{}'`, `trip text`, `blog_slug text`, `created_at`, `updated_at`.
- A place is unique by lower(name) + lower(country) (same pattern as `places`). RLS on, no policies.
- Photos go to the existing public `place-photos` bucket under a `travel/` prefix (no new bucket).

### API (all under `app/api/travel/`)
- `GET /api/travel` public: every place, newest first. `POST` admin: create (validate and sanitise input; clamp lengths; reject bad coordinates).
- `PATCH`/`DELETE /api/travel/[id]` admin: edit (including the wishlist to visited switch, which sets `visited_on`, default today) and delete.
- `POST /api/travel/upload` admin: photo upload through the existing helper.
- `GET /api/travel/geocode?q=` admin only: server-side proxy to OpenStreetMap Nominatim for place search. Search on Enter/button (not as-you-type), one request at a time, identifying User-Agent for the site (never the owner's personal details), small result list. The browser never talks to Nominatim directly.

### The page `/travel`
- Server component loads places; a client map component (MapLibre, loaded dynamically, `ssr: false`) draws them.
- Basemap: dark vector style plus free terrain (AWS Terrarium elevation tiles) and hillshade, with the globe projection, as in the mockup. The mockup used CARTO's dark style; **the builder confirms the licence fits a personal site that also has a shop, or substitutes a free dark style (for example OpenFreeMap) without changing the look.**
- Visible UI as in the mockup: title and three counters, All/Visited/Wishlist chips, a dock with Replay / Surprise me / Add a place, a place card (bottom right on desktop, bottom sheet on phone), the stamp animation, a replay HUD (big year behind the place name). Visited = lime glowing dot, wishlist = lavender pulsing ring; slow auto-spin until the first touch.
- The stamp: use the real Riaz stamp (`public/shop-logo.png`) or the mockup's SVG, whichever looks better; keep the thud and screen shake, skipped under `prefers-reduced-motion`.
- Admin only: Add a place (search or tap the map, then a bottom sheet with name, country, note, status, date, photos, trip, blog slug), Edit and Delete on the card, **Mark as visited**. Visitors see the card without those buttons.
- Phones: if WebGL or terrain is unavailable, or the device is weak, fall back to the flat globe (no terrain, no auto-spin) rather than failing; show a plain message if the map cannot start at all.

### Hub and admin
- Add a **Travel** tile to `app/hub/page.tsx` in the existing hub pattern (pick an accent consistent with the others; Movies and Been there use lavender).
- Admin controls live on the page itself (like Been there); no new admin tab is required.

### Starting data
Seed (with the owner's confirmation, editable afterwards): Everest Base Camp, Lukla, Chikmagalur, Lonavala and Matheran as visited (dates from the blog posts), so the map is not empty on day one. Everything else the owner adds himself.

### Tests and verification
- Pure logic in `lib/travel-core.ts` with tests: validation and sanitising of input, counters (visited, wishlist, countries), replay ordering (visited places by date; undated first, labelled "earlier"), search filtering, Surprise-me selection from wishlist only.
- Verify on a phone-width viewport and a desktop viewport: map loads, card, mark visited, replay, admin versus visitor, no console errors, build passes.

## Left to the builder
Clustering threshold, exact accent colour for the hub tile, the stamp asset, handling places that cross the antimeridian when computing view bounds, exact card and sheet layout details, Nominatim result formatting, and the basemap licence check above.

## Calls made after the builder check (the owner can overrule any of these)
- **Dependency:** step 0 of the plan asks the owner to approve `npm install maplibre-gl` before anything else is built.
- **Basemap:** the dark look is kept. If CARTO's terms do not fit, use a free dark vector style (OpenFreeMap or a style written for it) plus Terrarium terrain; attribution is shown on the map. A plain flat basemap is acceptable only as a last resort.
- **Weak devices:** terrain is switched off (flat globe, no auto-spin) when WebGL is missing, `prefers-reduced-motion` is set, `navigator.deviceMemory` is 4 GB or less, or `hardwareConcurrency` is 4 or less. A small "3D terrain" toggle on the page lets anyone change it. No performance budget beyond "pans and flies smoothly on the owner's phone".
- **Seed data:** a one-off idempotent script (`scripts/seed-travel.mjs`, service role, upsert on name and country) adds Everest Base Camp, Lukla, Chikmagalur, Lonavala and Matheran as visited, with dates from the published blog posts. The owner confirms the list before it runs. It is not part of `full-schema.sql`. There is no link to the Been there `places` table; the two are separate.
- **Nominatim:** admin only; User-Agent `riazz-portfolio-travel-map/1.0 (+https://riazz.vercel.app)` (site only, no personal details); one request per second per admin via `lib/rate-limit.ts`. Tapping the map also calls `/reverse` to pre-fill name and country; the owner can edit them, and a failed lookup leaves the fields blank.
- **Duplicates:** the unique index is on `(lower(name), lower(coalesce(country, '')))`. Adding a duplicate says "Already on your map" and flies to the existing place; a second visit is a note edit on the same row.
- **Photos:** at most 8 per place, compressed in the browser first. Removing a photo, or deleting a place, deletes its files from storage (best effort).
- **Mark as visited:** the date is set to today silently so the stamp plays without a prompt; the date is editable afterwards from the card's Edit.
