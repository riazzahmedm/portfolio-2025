-- ════════════════════════════════════════════════════════════════════════════════════════════════
-- Full database setup for the portfolio app. Run ONCE, in Supabase → SQL Editor → New query,
-- on a NEW, EMPTY project. It is safe to run again (everything is "if not exists").
--
-- SECURITY MODEL (read this before changing anything)
--   • Row-level security is ON for every table and there are NO policies. The public (anon) key can read and
--     write NOTHING, even if it leaks.
--   • The app reaches the data only from the server, with the service-role key (lib/supabase.ts). Who may read
--     or write what is decided in the API routes (isAdmin() for writes, filters like "published only" for reads).
--   • The anon key is used only for customer sign-in (email code), which goes through Supabase Auth, not tables.
--   • Never add a "using (true)" policy. The previous project had "Anon write" policies and tables without RLS,
--     and Supabase flagged it as a critical issue.
--
-- Replaces the older supabase-schema.sql and supabase/migrations.sql, which are kept only as history.
-- ════════════════════════════════════════════════════════════════════════════════════════════════


-- ── Places (shared by Been there and Movies' theatres) ────────────────────────────────────────────
create table if not exists public.places (
  id            uuid primary key default gen_random_uuid(),
  kind          text not null,                 -- 'theatre' | 'cafe' | 'restaurant' | 'street-food' | 'activity'
  name          text not null,
  city          text,
  area          text,
  address       text,
  maps_url      text,
  lat           double precision,
  lng           double precision,
  wishlisted_at timestamptz,                   -- set while the place is on the Been there wishlist
  created_at    timestamptz not null default now()
);
-- the same place is never saved twice (case-insensitive on name and city)
create unique index if not exists places_unique_idx on public.places (kind, lower(name), lower(coalesce(city, '')));
create index if not exists places_kind_city_idx on public.places (kind, city);

create table if not exists public.place_visits (
  id             uuid primary key default gen_random_uuid(),
  place_id       uuid not null references public.places(id) on delete cascade,
  visited_on     date not null,
  timing         text,                         -- 'morning' | 'afternoon' | 'evening' | 'night'
  vibe           text,                         -- 'loved' | 'good' | 'okay' | 'meh' | 'never'
  note           text,
  photos         text[] not null default '{}',
  spend_per_head integer,                      -- whole rupees
  must_order     text[] not null default '{}',
  created_at     timestamptz not null default now()
);
create index if not exists place_visits_place_idx on public.place_visits (place_id, visited_on desc);


-- ── Movies: the watch log ─────────────────────────────────────────────────────────────────────────
create table if not exists public.logs (
  id              uuid primary key default gen_random_uuid(),

  type            text not null check (type in ('movie', 'series', 'episode')),
  source          text default 'manual' check (source in ('manual', 'letterboxd')),

  tmdb_id         integer,
  title           text not null,
  poster_url      text,
  backdrop_url    text,
  year            integer,

  vibe            text check (vibe in ('masterpiece','loved','solid','fine','painful')),
  review          text,
  watched_on      date not null default current_date,
  platform        text,
  favorite_person jsonb,                       -- { id, name, role, profile_url }
  draws           text[] default '{}',
  season          integer,
  episode         integer,
  episode_title   text,
  status          text default 'watched' check (status in ('watched','watching','dropped')),
  tags            text[] default '{}',
  rewatch         boolean default false,

  -- theatre visits
  place_id        uuid references public.places(id) on delete set null,
  screen_format   text,                        -- 'imax', '4dx', ...
  seating         text,                        -- older field, no longer used
  theatre_vibe    text,                        -- how the theatre was (same keys as place_visits.vibe)
  theatre_timing  text,                        -- 'morning' | 'afternoon' | 'evening' | 'night'

  -- TMDB metadata (for insights)
  genres               text[]   default '{}',
  runtime              integer,
  original_language    text,
  origin_country       text[]   default '{}',
  tmdb_rating          numeric(3,1),
  tmdb_vote_count      integer,
  tmdb_popularity      numeric(10,3),
  director             text,
  cast_names           text[]   default '{}',
  keywords             text[]   default '{}',
  collection           text,
  certification        text,
  tagline              text,
  overview             text,
  imdb_id              text,
  budget               bigint,
  revenue              bigint,
  networks             text[]   default '{}',
  production_companies text[]   default '{}',

  created_at      timestamptz default now()
);
-- what stood out after watching (added later, so existing projects need this line run once)
alter table public.logs add column if not exists standouts text[] default '{}';

create index if not exists logs_place_idx on public.logs (place_id);
create index if not exists logs_watched_on_idx on public.logs (watched_on desc);
create index if not exists logs_tmdb_idx on public.logs (tmdb_id);

-- Watch Later
create table if not exists public.watchlist (
  id           uuid primary key default gen_random_uuid(),
  tmdb_id      integer unique,                 -- the API upserts on this
  type         text not null default 'movie' check (type in ('movie', 'series')),
  title        text not null,
  poster_url   text,
  backdrop_url text,
  year         integer,
  overview     text,
  genres       text[] not null default '{}',
  tmdb_rating  numeric(3,1),
  added_at     timestamptz not null default now()
);
create index if not exists watchlist_added_idx on public.watchlist (added_at desc);

-- Curated lists
create table if not exists public.movie_lists (
  id          uuid primary key default gen_random_uuid(),
  title       text not null,
  slug        text unique not null,
  description text,
  is_public   boolean default true,
  created_at  timestamptz default now()
);
create table if not exists public.movie_list_items (
  id          uuid primary key default gen_random_uuid(),
  list_id     uuid references public.movie_lists(id) on delete cascade not null,
  log_id      uuid,                            -- optional soft link to a logs row (no foreign key on purpose)
  tmdb_id     integer,
  title       text not null,
  poster_url  text,
  type        text,                            -- 'movie' | 'series'
  year        integer,
  note        text,
  rank        integer default 0,
  created_at  timestamptz default now()
);
create index if not exists movie_list_items_list_id_idx on public.movie_list_items (list_id);
create index if not exists movie_list_items_rank_idx    on public.movie_list_items (list_id, rank);

-- Series progress
create table if not exists public.series_progress (
  id               uuid primary key default gen_random_uuid(),
  tmdb_id          integer not null unique,
  title            text not null,
  poster_url       text,
  current_season   integer default 1,
  current_episode  integer default 0,
  status           text default 'watching',    -- 'watching' | 'on_hold' | 'dropped' | 'completed'
  total_seasons    integer,
  total_episodes   integer,
  notes            text,
  last_updated     timestamptz default now(),
  created_at       timestamptz default now()
);


-- ── Blog ──────────────────────────────────────────────────────────────────────────────────────────
create table if not exists public.blog_posts (
  id           uuid primary key default gen_random_uuid(),
  title        text not null,
  slug         text not null unique,
  excerpt      text,
  cover_image  text,
  accent       text,                           -- optional hand-picked colour '#rrggbb'; empty = read it from the cover
  content      jsonb not null default '[]',    -- a list of blocks: text (markdown), image, video, html (admin-only)
  tags         text[] default '{}',
  published    boolean default false,
  published_at timestamptz,
  created_at   timestamptz default now(),
  updated_at   timestamptz default now()
);


-- ── Shop ──────────────────────────────────────────────────────────────────────────────────────────
create table if not exists public.shop_categories (
  id         uuid primary key default gen_random_uuid(),
  name       text not null,
  slug       text not null unique,
  position   integer not null default 0,
  created_at timestamptz default now()
);

create table if not exists public.shop_tags (
  id         uuid primary key default gen_random_uuid(),
  name       text not null,
  slug       text not null unique,
  created_at timestamptz default now()
);

create table if not exists public.shop_products (
  id             uuid primary key default gen_random_uuid(),
  category_id    uuid references public.shop_categories(id) on delete set null,
  name           text not null,
  description    text,
  images         text[] not null default '{}',
  is_active      boolean not null default true,
  image_fit      text not null default 'cover'  check (image_fit in ('cover', 'contain')),
  image_position text not null default 'center' check (image_position in ('top', 'center', 'bottom')),
  sort_order     integer not null default 0,
  created_at     timestamptz default now()
);

create table if not exists public.shop_product_tags (
  product_id uuid references public.shop_products(id) on delete cascade,
  tag_id     uuid references public.shop_tags(id) on delete cascade,
  primary key (product_id, tag_id)
);

create table if not exists public.shop_variants (
  id         uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.shop_products(id) on delete cascade,
  size       text not null,
  price      numeric(10,2) not null,
  stock_qty  integer not null default 0,
  created_at timestamptz default now()
);

create table if not exists public.shop_orders (
  id               uuid primary key default gen_random_uuid(),
  customer_id      uuid references auth.users(id),
  status           text not null default 'pending_payment'
                     check (status in ('pending_payment','payment_submitted','confirmed','shipped','delivered','cancelled')),
  payment_status   text not null default 'unpaid'
                     check (payment_status in ('unpaid','submitted','verified')),
  shipping_address jsonb not null,
  subtotal         numeric(10,2) not null,
  discount_amount  numeric(10,2) not null default 0,
  total            numeric(10,2) not null,
  coupon_code      text,
  utr_reference    text,
  notes            text,
  created_at       timestamptz default now()
);

create table if not exists public.shop_order_items (
  id           uuid primary key default gen_random_uuid(),
  order_id     uuid not null references public.shop_orders(id) on delete cascade,
  variant_id   uuid references public.shop_variants(id) on delete set null,
  product_name text not null,
  size         text not null,
  price        numeric(10,2) not null,
  quantity     integer not null
);

create table if not exists public.shop_bundle_deals (
  id          uuid primary key default gen_random_uuid(),
  name        text not null,
  min_qty     integer not null,
  price       numeric(10,2) not null,
  is_active   boolean not null default true,
  category_id uuid references public.shop_categories(id) on delete set null,
  created_at  timestamptz default now()
);

create table if not exists public.shop_coupons (
  id               uuid primary key default gen_random_uuid(),
  code             text not null unique,
  type             text not null check (type in ('percentage','flat')),
  value            numeric(10,2) not null,
  min_order_amount numeric(10,2) not null default 0,
  max_uses         integer,
  uses_count       integer not null default 0,
  expires_at       timestamptz,
  is_active        boolean not null default true,
  created_at       timestamptz default now()
);

create table if not exists public.shop_settings (
  key   text primary key,
  value text not null
);
insert into public.shop_settings (key, value) values
  ('upi_id',           ''),
  ('qr_code_url',      ''),
  ('store_name',       'Riaz Ahmed Art'),
  ('store_tagline',    'Original digital art — stickers, posters & more'),
  ('artist_photo_url', '')
on conflict (key) do nothing;

create table if not exists public.shop_events (
  id         uuid primary key default gen_random_uuid(),
  type       text not null
               check (type in ('page_view','add_to_cart','checkout_started','payment_submitted','order_completed')),
  session_id text not null,
  user_id    uuid references auth.users(id),
  metadata   jsonb not null default '{}',
  created_at timestamptz default now()
);


-- ── Art gallery ───────────────────────────────────────────────────────────────────────────────────
create table if not exists public.art_pieces (
  id           uuid primary key default gen_random_uuid(),
  title        text not null default 'Untitled',
  caption      text,
  image_url    text not null,
  width        integer,
  height       integer,
  tags         text[] not null default '{}',
  product_id   uuid references public.shop_products(id) on delete set null,
  sort_order   integer not null default 0,
  is_published boolean not null default true,
  created_at   timestamptz not null default now()
);
create index if not exists art_pieces_order_idx on public.art_pieces (sort_order, created_at desc);


-- ── Rate limits (login, email codes, public event endpoints) ──────────────────────────────────────
create table if not exists public.rate_limits (
  key          text primary key,
  hits         integer not null default 0,
  window_start timestamptz not null default now()
);


-- ── Travel map (/travel): places on the globe and the journeys between them ──────────────────────
create table if not exists public.travel_places (
  id         uuid primary key default gen_random_uuid(),
  name       text not null,
  country    text,
  lat        double precision not null check (lat between -90 and 90),
  lng        double precision not null check (lng between -180 and 180),
  status     text not null default 'wishlist' check (status in ('visited', 'wishlist', 'via')),   -- via = passed through
  visited_on date,
  note       text,
  photos     text[] not null default '{}',                                                     -- in place-photos/travel/
  blog_slug  text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create unique index if not exists travel_places_unique_idx on public.travel_places (lower(name), lower(coalesce(country, '')));

-- legs: [{ "from": place id, "to": place id, "mode": "flight|bus|train|foot|heli", "on": "YYYY-MM-DD" }]
create table if not exists public.travel_journeys (
  id           uuid primary key default gen_random_uuid(),
  title        text,
  travelled_on date not null,
  legs         jsonb not null default '[]',
  created_at   timestamptz not null default now()
);
-- Locked here too, so this block is safe to run on its own
alter table public.travel_places   enable row level security;
alter table public.travel_journeys enable row level security;


-- ── Photo buckets (public: anyone with a link can SEE a file; only the server can add or remove) ──
insert into storage.buckets (id, name, public) values
  ('blog-images',  'blog-images',  true),
  ('shop-images',  'shop-images',  true),
  ('place-photos', 'place-photos', true)
on conflict (id) do nothing;


-- ── Lock every table: row-level security ON, no policies ──────────────────────────────────────────
do $$
declare t record;
begin
  for t in select tablename from pg_tables where schemaname = 'public' loop
    execute format('alter table public.%I enable row level security', t.tablename);
  end loop;
end $$;

-- Check (run after the script): every row should say rls_on = true and policies = 0.
--   select c.relname as table_name, c.relrowsecurity as rls_on,
--          (select count(*) from pg_policies p where p.schemaname = 'public' and p.tablename = c.relname) as policies
--   from pg_class c join pg_namespace n on n.oid = c.relnamespace
--   where n.nspname = 'public' and c.relkind = 'r' order by 1;
