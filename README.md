# Riaz Ahmed — portfolio and personal sites

One Next.js app that holds Riaz's portfolio and several personal "modules". Live at https://riazz.vercel.app (Vercel, deployed from `main`).

> **Working on this repo as an AI agent?** Read [`AGENTS.md`](AGENTS.md) first (rules, conventions, gotchas), then [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md) (how it is built) and [`docs/NEXT-STEPS.md`](docs/NEXT-STEPS.md) (what is done, what is open).

## What is in it

| Module | Route | What it is |
|---|---|---|
| Portfolio | `/`, `/work/[slug]` | The home page (hero, projects, experience, skills, contact) and a case-study page per project |
| Hub | `/hub` | A launcher page linking to every module |
| Shop | `/shop` | Original digital-art prints: cart, checkout with manual UPI payment, orders, customer sign-in by email code |
| Movies | `/movies` (+ `/movies/[id]`, `/lists`, `/tracker`, `/wrapped`) | The watch log, Watch Later, curated lists, series progress, a yearly "Wrapped", Instagram story share cards |
| Been there | `/places` (+ `/places/[id]`) | A timeline of cafes, restaurants, street food, activities and theatre visits, with a wishlist, search, filters and a By place view |
| Destinations | `/travel` | A paper atlas globe of places visited and wished for, with a logbook of journeys and a replay |
| Blog | `/blog` ("Field Notes") | Stories written in an admin editor; a post can carry an interactive trail map |
| Art | `/art` | A gallery of digital art |
| Trail map | `/flythrough/ebc` | A hand-drawn map of the Everest Base Camp trek that draws itself as you scroll (a standalone page in `public/`, not React) |
| Installable app | any page | The site installs as an app (Chrome, Edge, and Add to Home Screen on iPhone); it opens on the hub, with shortcuts such as "Log a place" |
| Admin | `/admin` | Password-gated dashboard: overview, shop, movies, places, blog, art |

Reading is public everywhere. **Writing is admin-only** (one password, a signed cookie).

## Stack

- **Next.js 16** (App Router) and **React 19**, TypeScript, Tailwind 4 (tokens mostly in `app/globals.css`, much styling is inline)
- **Supabase** (Postgres + Storage) for all data. Every Supabase call is server-side, in API routes and server components; there are no `NEXT_PUBLIC_` keys
- **TMDB** for film metadata, **framer-motion** and **lenis** for motion, **next/og** for the share-card images
- Hosted on **Vercel**. Payments are manual UPI (the customer pays, then submits the UTR; the admin confirms)

> This is a newer Next.js than most training data covers. Before using an unfamiliar API, read the matching guide in `node_modules/next/dist/docs/`.

## Run it locally

```bash
npm install
cp .env.example .env.local   # then fill the values (names and meanings below)
npm run dev                  # http://localhost:3000
```

Port 3000 may be taken by another project on the same machine. Use another port: `npm run dev -- -p 3100`.

### Environment variables

| Name | Needed for |
|---|---|
| `SUPABASE_URL` | Supabase project URL (all data) |
| `SUPABASE_ANON_KEY` | Public reads and customer sign-in |
| `SUPABASE_SERVICE_ROLE_KEY` | Every admin write and server-only tables (never sent to the browser) |
| `ADMIN_PASSWORD` | The admin login |
| `ADMIN_COOKIE_SECRET` | Signs the admin session cookie |
| `TMDB_API_KEY` (and optional `TMDB_BASE_URL`) | Movie search, details, providers |
| `NEXT_PUBLIC_SITE_URL` | Canonical URLs (falls back to the Vercel production URL) |
| `NEXT_DEV_ORIGINS` | Optional, comma-separated extra dev origins |

The real values live in `.env.local` (git-ignored) and in the Vercel project settings. Never commit them or print them in logs.

### Database

The whole database is created by one file, [`supabase/full-schema.sql`](supabase/full-schema.sql), run in the **Supabase SQL editor** on an empty project. Step by step: [`docs/NEW-DATABASE.md`](docs/NEW-DATABASE.md). Every table has row-level security on and **no policies**, so the public key can read and write nothing; the app uses the service-role key on the server. (`supabase-schema.sql` and `supabase/migrations.sql` are the older incremental files, kept as history.) `node scripts/backup-db.mjs` saves all data and photos to your computer.

## Scripts

| Command | What it does |
|---|---|
| `npm run dev` | Dev server |
| `npm run build` / `npm start` | Production build and server. Run a build before pushing any server-side change |
| `npm run lint` | ESLint (about 70 warnings are the accepted baseline; there should be 0 errors) |
| `npm test` | Node's built-in test runner over an **explicit list of files** in `package.json`; a new test file must be added to that list |
| `npx tsc --noEmit` | Type check |

## Project layout

```
app/                  routes: pages and API routes (app/api/**)
components/           UI by module: movies, places, blog, shop, art, admin, sections (home page), ui (shared)
lib/                  server helpers, types and pure logic (the *.test.ts files test the pure parts)
public/               static files, including the standalone trail map (public/flythrough/)
supabase/             migrations.sql (hand-run SQL)
docs/superpowers/     design specs and implementation plans written for earlier features
```

## More

- [`AGENTS.md`](AGENTS.md): rules and gotchas for anyone (human or AI) changing the code
- [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md): data model, auth, patterns, and a section per module
- [`docs/NEW-DATABASE.md`](docs/NEW-DATABASE.md): how to create a new database from scratch
- [`docs/NEXT-STEPS.md`](docs/NEXT-STEPS.md): current status, open items and the backlog
- [`docs/superpowers/`](docs/superpowers/): the original specs and plans (shop, hero redesign, Been there)
