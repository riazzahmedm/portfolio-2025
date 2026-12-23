# Handmade hub — design

Status: approved by Riaz on 2026-12-22 (after the interactive mockup, `assets/hub-c-responsive-animated.html`).

## Why
Riaz felt the site "looks like another AI slop". On review the hub was the most template-like screen: six identical rounded cards, each with a small all-caps label, a ghost number (01-06, though the places are not a sequence) and an arrow button. His answer to "what should visitors feel?" was **handmade and personal**. This change starts with the hub; the rest of the site follows later.

## Goals
- The hub feels made by one person: each destination is an object from a bag, not a card.
- Keep what is already his: the dark page, the RIAZ stamp, the real content.
- Works at phone width first (he uses the app mostly on a phone), then tablet and desktop.
- One quiet animation per object, played once as it scrolls into view and again on hover or tap.

## Non-goals
- No change to the other pages in this batch (movies, blog, shop, art, places headers come later).
- No new routes. No Travel tag yet: that page does not exist; add its tag when `/travel` ships.
- No new dependency. Fonts come from `next/font/google` (already used).

## Anti-goals
- Not a skeuomorphic theme park: objects stay flat, with soft shadows and slight tilts.
- Nothing that hides a link. Every object is a real `<a>` (keyboard focus, visible focus ring).
- No motion for visitors who ask for reduced motion.

## Approaches considered
- **A. Paper and ink** (light pinboard): most handmade, but clashes with the dark site and the posters.
- **B. Sketchbook in the dark**: lowest risk and easy to roll out, but closest to today.
- **C. Things from my bag** (chosen): each place is an object. Least template-like, most personal. More work and each object must still read as tappable.

## Design (as approved)
Mapping of destination to object:

| Destination | Object | Animation on scroll-in; replays on hover/tap |
|---|---|---|
| Portfolio `/` | Sticky note ("Hi, I'm Riaz. I build apps & I make things.") | slaps down; corner peels on hover |
| Movies `/movies` | Cinema ticket with red "SEEN" stub (real film count) | count rolls up; stub lifts |
| Blog `/blog` | Polaroid (newest story's cover and title; links to the blog index, with "Blog:" read out to screen readers) | photo "develops"; sways on hover |
| Shop `/shop` | Receipt "THE SHOP" | prints line by line; curls on hover |
| Art `/art` | Round sticker with the RIAZ stamp | shine sweeps across |
| Been there `/places` | Passport page with a "BEEN THERE" stamp | stamp thuds down |

Layout: header ("dump of my bag —" in handwriting, "What are you here for?"), then the objects.
- Mobile (<560 px): 2-column desk; sticky note and ticket full width; polaroid+receipt and sticker+passport in pairs.
- Tablet (560-899 px): 6-column grid; sticky note and ticket share a row.
- Desktop (>=900 px): title column sticks on the left with the line "Six places on one desk. Pick something up.", objects spread on the right.

Type: Caveat Brush (titles), Caveat (handwriting notes), Playfair Display italic (sentences, already loaded), Space Mono (receipt and ticket small print, already loaded). Background (changed after the backgrounds mockup, Riaz's pick): a green cutting mat, `#2e5b45` with a ruler grid (bold line every 100 px, fine every 20 px) and a soft light from above; header text `#eaf5ec`, handwriting accent `#ffe08a`, sub-line `#bfdcc6`. The earlier dark paper (`#17110e`) is dropped for the hub only.

Cursor (site-wide, desktop mouse only, off on Blog, Movies and Admin as before): a small hand-drawn arrow (26x30 px, cream fill, dark outline) replaces the white dot and violet blob. It follows the pointer exactly, leans in over links and buttons, and dips while pressed.

## Decisions made without asking (calls to check)
- Real data where it is cheap: film count from the `logs` table and the latest blog post's cover and title; if the database is slow or fails the hub still renders: the ticket drops the number and the polaroid shows a drawn mountain. Revalidate hourly.
- The ticket subtitle reads "every film, and how it felt" (the stub already shows the count). Breakpoints (reviewer-tested): tablet layout from 700 px, desktop layout from 1180 px.
- Receipt lines are static text for now (no prices, to avoid inventing any).
- The hub remains a server component; animation is CSS plus a tiny client component using scroll position (an IntersectionObserver version failed to trigger the receipt in testing).
- `Been there` stays the label (matches the route and nav).

## Left to the builder
Exact spacing values, the focus-ring style, and the fallback look when the latest post has no cover photo (the lost-photo case).

## Objects made true to life (2026-12-23, supersedes the object descriptions above)

Riaz asked for each object to look like the real thing.

- Movies: a cinema ticket (cinema name, screen / row / seat) with a separate tear-off stub carrying the film count and a barcode.
- Blog: a Polaroid with a square print, a deep bottom border and the post title written there.
- Portfolio: a square Post-it with a glue strip and a curling corner.
- Shop: a thermal receipt torn at both ends, with item, total and barcode lines. No prices are invented.
- Art: a die-cut sticker with a peeling edge; the word ART is printed on it (no side label).
- Been there: a café stamp card with ten rings, seven inked, the eighth stamped as it appears. (It was a passport; that read too close to Destinations.) The receipt's sub-line reads Digital Art.
- Destinations (added the same day): an open passport, ARRIVAL and COMING SOON stamps. It is not a link until the travel map is built; a tap or hover only stamps it again. (It was a luggage tag for a short while.) The header says seven places.

Header copy (Riaz's pick, 2026-12-23): "you caught me mid-project" / "Poke around my desk." / "A bit of everything I like doing." / "pick anything up". It does not count the objects.
