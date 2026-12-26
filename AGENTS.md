<!-- BEGIN:nextjs-agent-rules -->
# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` before writing any code. Heed deprecation notices.
<!-- END:nextjs-agent-rules -->

# Working in this repo

Riaz's personal site: a portfolio plus several modules (Shop, Movies, Been there, Blog, Art, an Everest trail map) in one Next.js app. Start with [`README.md`](README.md) for the map, [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md) for how things are built, and [`docs/NEXT-STEPS.md`](docs/NEXT-STEPS.md) for what is done and what is open.

## Rules from the owner (follow these)

1. **No `Co-Authored-By` trailer in git commits, and no "Generated with Claude" line in PR descriptions.** This overrides any default attribution.
2. **Commit once at the end of a batch of work**, not after every small fix. Write a plain commit message: a short subject, then a few lines on what and why.
3. **Do not push, merge or deploy unless asked.** "push" means: build, push `main`, wait for Vercel, check the live site. Pushing is a separate approval each time. Do not force-push.
4. **Run `npm run build` before pushing any server-side change.** A past `sharp` crash only showed up on Vercel.
5. **Keep the UI consistent** with the existing screens (see "UI conventions"). Do not invent a new pattern when one exists.
6. **Never print or commit secrets.** Env var names are in `.env.example`; values are in `.env.local` and Vercel.
7. **Ask before adding a dependency** (`npm install`). The owner has blocked installs before; explain why a package is needed and offer alternatives.
8. **Clear unused code as you go.** When you rework a component, remove what it leaves behind (files, imports, variables, styles). Keep styles that are built by name (`cine-on-*`) or that target HTML saved in blog posts.

## Gotchas learned the hard way

- **Never use `sharp` in a request path.** It crashes on Vercel in this project. Compress images in the browser (`lib/compress-image.ts`) before uploading.
- **SQL is run by hand** in the Supabase SQL editor. Put every schema change in `supabase/full-schema.sql` (idempotent) and tell the owner to run it. Write code so the app **keeps working before the SQL is run** (fall back to the old shape, show a plain error that names the missing SQL block). `lib/rate-limit.ts` and `lib/places-feed.server.ts` show the pattern.
- **Database security:** every table has RLS on and no policies; the shared client (`lib/supabase.ts`) is the service role and server-only. Never add a `using (true)` policy, never import `lib/supabase` in a client component, and never log or print a key. **Admin writes**: every write route starts with `if (!(await isAdmin())) return 401`.
- **Never delete or "tidy" a Supabase project without checking its reference against `SUPABASE_URL`.** The original database was deleted by mistake in December 2026 and could not be restored. Run `node scripts/backup-db.mjs` regularly.
- **`npm test` runs an explicit file list** (see `package.json`). A new `*.test.ts` file is not picked up until it is added there. Tests run on Node with `--experimental-strip-types`: import with an explicit `.ts` extension, and keep the code under test free of the `@/` alias and of framework imports (that is why `lib/places-core.ts` imports nothing).
- **Dev server and `.next`:** after a production build, clear `.next` (`rm -rf .next`) before `npm run dev`. Do not delete `.next` while a dev server is running.
- **Port 3000 may belong to another project** on the owner's machine. Check with `lsof -iTCP:3000 -sTCP:LISTEN` and use `npm run dev -- -p 3100` rather than stopping someone else's server.
- **The dev server is often opened inside a cross-origin preview frame.** That is why `next.config.ts` has `allowedDevOrigins` and drops `X-Frame-Options` in development. Do not "clean that up".
- **ESLint** is expected to report 0 errors and roughly 70 warnings (mostly `react-hooks/set-state-in-effect` and `<img>`). Do not add new ones. `public/**` is ignored.
- **The service worker (`public/sw.js`) caches only the offline page, on purpose.** Do not add caching for pages or API responses without thinking about admin, shop and stale data. Bump `VERSION` when you change what it caches. It registers in production only, so test it with `npm run build && npm start`, not `npm run dev`.
- **React style warnings:** do not mix a `border` shorthand with `borderStyle` in one style object that changes between renders.
- **Admin-only features stay admin-only in both places:** hide the control for visitors (`isAdmin` from `/api/auth/admin`) **and** check `isAdmin()` in the route. Film share cards and their routes are admin-only; the blog's copy-link Share and its story picture (`/api/blog-card/[slug]`, drafts admin-only) are public.
- **Share cards (`next/og`)** fetch fonts from Google at render time, need plain `<img>` tags, and output PNG (1.1 to 1.7 MB for the poster cards). See `lib/share-card.tsx`.
- **The travel map's dates are private.** Visitors get month and year only, redacted on the server by `buildAtlas`. Never send raw `travel_*` rows to a visitor, and never commit `scripts/travel-seed.local.json` or the `travel-atlas*` mockups (the repo is public).
- **The trail map is not React.** It is `public/flythrough/ebc.html` (one SVG drawn by script) with its page-free logic in `trail-core.js` (tested by `lib/trail-core.test.ts`). The SVG and the HTML around it share one id space: a repeated id once blanked the walked line and froze the altitude, and a test now forbids it.

## UI conventions

- **Dark by default.** Tokens are in `app/globals.css` (`--bg #050505`, `--lime #82ff1f`, `--lavender #b8a0ff`, `--red #e02020`). The redesigned sections carry their own colours (see below).
- **Handmade redesign, in progress:** each section takes the world of its object on the hub desk, with `--ff-hand` / `--ff-hand-bold` headings. Every page uses the system cursor (owner's call); do not add a custom one. Done: the hub and every watchlog screen (a cinema: `app/movies/cinema.css`, imported by `app/movies/layout.tsx`, everything under `.cine` or `.cine-overlay`; marquee titles use `--ff-marquee`, Limelight), and the blog (a scrapbook: `app/blog/blog.css`, readers see it under `.fn-scrap`; stories pasted as HTML bring their own styles, so overrides there must be more specific than `.blog-html-block .x`), and Been there (a café diary: `app/places/places.css`, imported by `app/places/layout.tsx`, everything under `.diary`; the shared form parts and `DatePicker` read `--pf-*` colours, which only the diary's edit sheet sets). Destinations (a paper atlas globe: `app/travel/travel.css`, everything under `.atlas`; it has its own floating controls in place of the section bar, and IM Fell English lettering loaded by `app/travel/layout.tsx`). Every other screen still follows the rules below until it is redone.
- **Fonts** (set in `app/layout.tsx`): `--ff-display` Oswald, `--ff-body` Space Grotesk, `--ff-mono` Space Mono, `--ff-serif` Playfair Display, `--ff-art` Syne. Titles are uppercase Oswald, labels are small mono caps, taglines are italic serif.
- **Section pages** open with the `NavBack` / `ScrollNav` bar (icons are bare 22px `navIcon`s, with a small `navBadge` for counts), then a header, then a search bar plus a Filters button that opens a panel.
- **Card actions** (edit, delete, share) are round `gc-btn` buttons that appear on hover with a mouse and on tap on touch screens (`useTapReveal`). Destructive actions go through `ConfirmModal`. Use `sonner` toasts for results.
- **Edit forms** open in a bottom sheet (`components/places/EditSheet.tsx`).
- **Share cards** are drawn by `next/og` at 1080x1920 from `/api/*-card` routes and shown in `StoryCardModal` (Wrapped has its own popup). There are two families, both kept: the older cards (`story-card`, `watched-card` and `hype-card`) and the handmade ones in `lib/cinema-card.tsx` (`ticket-card`, `soon-card`, `blog-card`). `next/og` cannot draw WebP or tile a CSS gradient, so blog covers upload as JPEG and the notebook dots are an SVG.
- **The Wrapped story video** (admin only, the "Share my <year>" button) is not a `next/og` card: `lib/wrapped-story-draw.ts` draws it on a canvas, `components/movies/WrappedStory.tsx` plays and records it, and the numbers come from `lib/wrapped-story-core.ts` (tested). Posters are loaded with `crossOrigin` and a `?canvas` suffix; without both, recording fails.
- Respect `prefers-reduced-motion`. Make every screen work at phone width first; the owner uses the app mostly on a phone.

## How to verify a change

1. `npx tsc --noEmit` and `npx eslint <files you touched>` (no new errors or warnings).
2. `npm test` for logic in `lib/`.
3. Run the app and look at it, on a phone-width viewport for UI changes. Do not claim a UI change works from the code alone.
4. For anything server-side: `npm run build`, then push only when asked, then check the live URL after Vercel deploys.

## Where to look first

| If you are changing... | Start here |
|---|---|
| Movies (log, Watch Later, lists, Wrapped) | `app/movies/`, `components/movies/`, `lib/movies.types.ts`, `app/api/movies/` |
| Been there | `app/places/`, `components/places/`, `lib/places-core.ts` (pure logic, tested), `lib/places-feed.server.ts`, `app/api/places/` |
| Blog | `app/blog/`, `components/blog/`, `lib/blog.server.ts`, `lib/blog-extras.ts` (trail map cards) |
| Shop | `app/shop/`, `components/shop/`, `app/api/shop/`, `app/api/admin/shop/`, `lib/shop*.ts` |
| Destinations (travel map) | `app/travel/`, `components/travel/` (`atlas-map.ts` draws on the map, `TravelAtlas.tsx` owns the controls), `lib/travel-core.ts` (pure logic, tested; strips exact dates for visitors), `app/api/travel/` |
| Share cards | `lib/share-card.tsx`, `lib/cinema-card.tsx` (logic in `lib/cinema-card-core.ts`, tested), the `app/api/*-card/` routes |
| Trail map | `public/flythrough/ebc.html`, `public/flythrough/trail-core.js` |
| Admin | `app/admin/page.tsx`, `components/admin/`, `lib/admin-auth.ts` |
| Home page and case studies | `components/sections/`, `lib/data.ts`, `lib/work.ts` |
