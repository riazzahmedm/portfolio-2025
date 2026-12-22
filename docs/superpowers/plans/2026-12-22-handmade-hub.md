# Handmade Hub Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace the six identical cards on `/hub` with six handmade "objects from a bag" (sticky note, cinema ticket, polaroid, receipt, sticker, passport page), each with one quiet animation, responsive from phone to desktop.

**Architecture:** `app/hub/page.tsx` stays a server component that loads two real values (film count, latest blog post) with safe fallbacks and passes them to a client component, `HubDesk`, which renders the objects and plays each animation once when it scrolls into view. Styling is one plain CSS file with container queries; pure logic (count easing, data fallbacks) lives in `lib/hub-core.ts` so it is unit tested.

**Tech Stack:** Next.js 16 (App Router, read `node_modules/next/dist/docs/` before using `revalidate`), React 19, `next/font/google` (add Caveat, Caveat Brush), `next/image`, Supabase service client via `lib/supabase.ts`, `node --test` with `--experimental-strip-types`.

**Spec:** `docs/superpowers/specs/2026-12-22-handmade-hub-design.md`. Reference mockup (copy, behaviour and CSS source of truth): `.superpowers/brainstorm/18695-1797962198/content/hub-c-responsive-animated-v2.html` (gitignored; copy it to `docs/superpowers/specs/assets/hub-c-responsive-animated.html` in Task 1 so it travels with the repo).

## Global Constraints

- No `Co-Authored-By` trailer in commits; no "Generated with Claude" line anywhere (AGENTS.md rule 1).
- Commit **once**, at the end of the batch (Task 5). Do not push, merge or deploy.
- No new dependency (`npm install` is not needed; fonts come from `next/font/google`).
- Never import `lib/supabase` in a client component. `HubDesk` receives plain props only.
- Every destination is a real `<a>` via `next/link` with a visible `:focus-visible` ring. Routes: `/`, `/movies`, `/blog`, `/shop`, `/art`, `/places`. No Travel tag (page does not exist yet).
- Respect `prefers-reduced-motion`: objects appear with no animation.
- Page must render and be fully readable with JavaScript disabled or slow: hidden "before animation" states apply only after the client sets `data-ready="true"` on the desk.
- The hub stays dark in both site themes (explicit colours, not `--bg`/`--surface` tokens). Palette: page `#17110e`, text `#f2e9d8`, handwriting accent `#e9b872`, sticky `#f2dc6b`, ticket `#ead9b3`, ticket stub `#c7452a`, passport `#efe3c8`, stamp blue `#2a4a8c`.
- Fonts: `--ff-hand` = Caveat (500, 700), `--ff-hand-bold` = Caveat Brush (400). Keep `--ff-serif` (Playfair italic) and `--ff-mono` (Space Mono).
- Phone first. Container-query breakpoints on the desk's own width: mobile < 560 px (2 columns), tablet 560–899 px (6 columns), desktop >= 900 px (title column + 6-column desk).
- Copy is fixed: eyebrow "dump of my bag —", title "What are you here for?", desktop line "Seven places on one desk. Pick something up." must say **Six** (there are six objects), hint "↘ tap anything". Sticky: "Hi, I'm Riaz. I build apps & I make things." with "↳ Portfolio". Ticket: "WATCHLOG · ADMIT ONE", "Movies", "films, and how they felt", stub "SEEN". Receipt: "THE SHOP", lines PRINTS / STICKERS / POSTERS each with "—", "thank you!". Sticker label "Art". Passport: "Been there", "cafés, chai & theatres", stamp text "BEEN THERE".
- Revalidate the hub hourly: `export const revalidate = 3600` on `app/hub/page.tsx`.

## Review Focus

1. Films count fails to load (Supabase slow or error) or is 0: the page must still render; the ticket omits the number and the "SEEN" stub shows a heart instead. Test: `normalizeHubData` with `films: null` and `films: 0`.
2. Latest blog post has no cover, or the cover URL 404s (the lost-photo case): the polaroid shows the drawn mountain, never a broken-image icon. Test: `normalizeHubData` with `cover_image: null`; component uses `onError` to switch to the fallback.
3. Latest post title is very long: polaroid caption clamps to two lines and never grows the polaroid.
4. JavaScript off or hydration late: all six objects are visible and tappable (no object stays clipped or transparent).
5. Reduced motion on: no animation runs and the film count shows its final number immediately.

---

### Task 1: Fonts and the mockup asset

**Files:**
- Modify: `app/layout.tsx` (imports line 2, font constants near line 36, `<html className>` line 87)
- Create: `docs/superpowers/specs/assets/hub-c-responsive-animated.html` (copy of the mockup named above)

**Interfaces:**
- Produces: CSS variables `--ff-hand` (Caveat) and `--ff-hand-bold` (Caveat Brush) available on every page.

- [ ] **Step 1:** Import `Caveat` and `Caveat_Brush` from `next/font/google`; declare `caveat` (`weight: ['500','700']`, `variable: '--ff-hand'`, `subsets: ['latin']`, `display: 'swap'`) and `caveatBrush` (`weight: '400'`, `variable: '--ff-hand-bold'`, same other options); append both `.variable` classes to the `<html>` className.
- [ ] **Step 2:** Copy the mockup file into `docs/superpowers/specs/assets/`.
- [ ] **Step 3:** Run `npx tsc --noEmit`. Expected: no errors.

### Task 2: Hub logic (tested)

**Files:**
- Create: `lib/hub-core.ts` (imports nothing: no `@/` alias, no framework)
- Test: `lib/hub-core.test.ts`
- Modify: `package.json` (add `lib/hub-core.test.ts` to the `test` script's file list)

**Interfaces:**
- Produces:
  - `export type HubPost = { slug: string; title: string; cover: string | null }`
  - `export type HubData = { films: number | null; post: HubPost | null }`
  - `export function normalizeHubData(raw: { films?: number | null; post?: { slug?: string | null; title?: string | null; cover_image?: string | null } | null }): HubData` — `films` becomes `null` unless it is a finite integer > 0; `post` becomes `null` unless it has a non-empty `slug` and `title`; `cover` is the trimmed `cover_image` or `null` when empty or whitespace.
  - `export function countAt(to: number, progress: number): number` — eased (ease-out cubic) integer from 0 at `progress <= 0` to exactly `to` at `progress >= 1`; clamps both ends; never exceeds `to`.

- [ ] **Step 1: Write the failing tests** in `lib/hub-core.test.ts` (`node:test`, import with `.ts` extension): `normalizeHubData` returns `films: null` for `null`, `0`, `-3`, `NaN`, `undefined`, and `811` for `811`; returns `post: null` when slug or title is missing or blank; maps a blank-string `cover_image` and `null` to `cover: null`; keeps a real URL. `countAt(811, 0) === 0`, `countAt(811, 1) === 811`, `countAt(811, 2) === 811`, `countAt(811, -1) === 0`, and `countAt(811, 0.5)` is strictly between 0 and 811 and greater than 405 (ease-out).
- [ ] **Step 2:** Run `npm test`. Expected: the new file FAILS (module not found).
- [ ] **Step 3:** Implement `lib/hub-core.ts` per the signatures above.
- [ ] **Step 4:** Run `npm test`. Expected: all tests PASS, including the pre-existing files.

### Task 3: Hub data (server)

**Files:**
- Create: `lib/hub.server.ts`

**Interfaces:**
- Consumes: `normalizeHubData`, `HubData` from `lib/hub-core.ts`; `supabase` from `lib/supabase.ts`; `getPublishedPostList` from `lib/blog.server.ts`.
- Produces: `export async function getHubData(): Promise<HubData>` — never throws.

- [ ] **Step 1: Implement `getHubData`:** film count via `supabase.from('logs').select('id', { count: 'exact', head: true })` (the `logs` table holds the movie log; confirm the exact filter in `app/api/movies/route.ts` so the count equals what `/movies` shows as "Movies", i.e. excludes series and episodes); latest post is the first item of `getPublishedPostList()`; run both with `Promise.allSettled`, treat a rejected or errored result as `null`, return `normalizeHubData(...)`. Add a one-line comment that the hub must never fail to render.
- [ ] **Step 2:** Run `npx tsc --noEmit`. Expected: no errors.

### Task 4: HubDesk component and styles

**Files:**
- Create: `components/hub/HubDesk.tsx` (`'use client'`), `components/hub/hub.css`
- Modify: `app/hub/page.tsx`

**Interfaces:**
- Consumes: `HubData`, `countAt` from `lib/hub-core.ts`.
- Produces: `export default function HubDesk({ data }: { data: HubData })` rendering the header and the six objects in this DOM order: sticky (Portfolio), ticket (Movies), polaroid (Blog), receipt (Shop), sticker (Art), passport (Been there). Wrapper `<div className="hubx" data-ready>`; every object is `<Link className="hubx-obj hubx-<kind>" href=...>` with `style={{ '--d': '<seconds>' }}` stagger delays 0, .15, .3, .45, .6, .75.

- [ ] **Step 1: Port the mockup's CSS** from the reference file into `components/hub/hub.css`, every selector prefixed `hubx-` / scoped under `.hubx`, `font-size` unit `--u` and container queries kept (`container-type: inline-size` on `.hubx`). Replace font families with `var(--ff-hand-bold)`, `var(--ff-hand)`, `var(--ff-serif)`, `var(--ff-mono)`, `var(--ff-display)`. Gate every "before" state (`opacity`, `clip-path`, `filter`, stamp scale) behind `.hubx[data-ready="true"] .hubx-obj:not(.in)`, and keep `@media (prefers-reduced-motion: reduce)` neutralising all animation and transitions and showing the final state. Hover animations only inside `@media (hover: hover)`, and replay on `:focus-visible` too. Add `:focus-visible { outline: 3px solid #e9b872; outline-offset: 4px }` on `.hubx-obj`. Polaroid caption: `-webkit-line-clamp: 2`.
- [ ] **Step 2: Implement `HubDesk`:** start with `data-ready` absent, set it to `"true"` in a `useEffect`; reveal objects with a scroll/resize check (`getBoundingClientRect` vs the viewport, throttled with `requestAnimationFrame`) that adds class `in` after each object's `--d` delay — not `IntersectionObserver` (it failed to trigger the receipt in the mockup); under reduced motion add `in` to all immediately and show the final count. Ticket number: `countAt(films, k)` driven by `requestAnimationFrame` over 1.6 s when `films` is not null; when `films` is null render "films, and how they felt" without a number and a "♥" in the stub. Polaroid: `next/image` with `fill` and `sizes` when `post.cover` exists, else the drawn mountain (CSS shapes from the mockup); `onError` switches to the mountain; caption is `post.title`, link goes to `/blog/${post.slug}`; with no post it links to `/blog` with caption "Field notes". Art sticker uses `<img src="/shop-logo.png" alt="">`-equivalent via `next/image` (`width`/`height` from the file; confirm the file exists in `public/`, else the existing stamp asset the movies header uses).
- [ ] **Step 3: Update `app/hub/page.tsx`:** keep `metadata`, `InstallApp`, and add `export const revalidate = 3600`; make the page `async`, `const data = await getHubData()`, render `<HubDesk data={data} />` then `<InstallApp />`; remove the old `CARDS` array and `<style>` block entirely. Background `#17110e` with the paper-grain data-URI from the mockup, `min-height: 100dvh`.
- [ ] **Step 4:** Run `npx tsc --noEmit` and `npx eslint app/hub components/hub lib/hub-core.ts lib/hub.server.ts`. Expected: 0 errors, no new warnings.

### Task 5: Verify in the browser, then commit

**Files:** none new.

- [ ] **Step 1:** Run `lsof -iTCP:3000 -sTCP:LISTEN`; if taken use `npm run dev -- -p 3100` (clear `.next` first if a production build exists). Start with `preview_start`, not Bash.
- [ ] **Step 2:** Open `/hub` at 390 px, 768 px and 1280 px wide. Expected at each: six objects, no horizontal scroll, titles legible, receipt prints, count rolls to the real total, stamp thuds, tag-free. Take a screenshot of each size.
- [ ] **Step 3:** Failure paths. With JavaScript disabled (or `data-ready` removed in devtools) all six objects are visible. With `prefers-reduced-motion: reduce` emulated, nothing animates and the count shows the final number. Temporarily make `getHubData` return `{ films: null, post: null }` and confirm the ticket and polaroid fallbacks look right; revert that edit.
- [ ] **Step 4:** Tab through the page: each object shows the focus ring; Enter follows its link to the correct route.
- [ ] **Step 5:** Run `npm test`, `npx tsc --noEmit`, `npm run build`. Expected: all pass, build succeeds.
- [ ] **Step 6: Commit once** (include the two spec docs, the earlier travel-map spec and assets, the plan, mockup asset, code): subject "Rebuild the hub as handmade objects", a few plain lines on what and why. No co-author line.

---
**Spec deviation to confirm:** the spec said the film count falls back to a fixed value; the plan omits the number instead (a made-up count would be wrong). Update the spec's "Decisions" bullet to match when executing.
