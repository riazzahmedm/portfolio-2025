# The watchlog as a cinema

Approved by Riaz from a mockup on 2026-12-23. Step two of the app-wide handmade redesign (the hub was step one).

## Approaches
- **Each page takes the world of its hub object (chosen).** More work per page; the pages stop looking like a template.
- Change only headers, fonts and buttons. Quick, but the template underneath stays.

## What it is
- A red curtain and a lit marquee with the film count and the stamp (still the way into the admin). On Watch Later the marquee reads "Coming soon".
- Every film is a lobby card with a ticket stub: title, where it was watched, date, release year, favourite person, and the vibe stamped across the tear line.
- Each place a film was watched has its own stub colour: theatre gold, Netflix red, Apple TV+ black, Prime blue, Hotstar indigo, MUBI teal, YouTube white. Unofficial copies and entries with no platform get plain cream and say nothing.
- Search, filters, type tickets, calendar, Watch Later, Now watching and On this day are restyled to match. Every control and action is kept.

## Added the same day
Riaz asked for a theatre lettering and for the remaining screens. Marquee titles use Limelight. The single-film page, Lists, one list, the series tracker, the film popup and the add dialogs follow the same look. Wrapped takes the colours, lettering and marquee but keeps its layout, and its share card is unchanged.

## Not in this step
The admin log and edit forms.

## Changes after Riaz looked (same day)
- No count badge on Watch Later.
- All / Movies / Series are frames on a strip of film, not more tickets.
- The stand-out performance's face sits large on the tear line.
- "Award Buzz" removed from what drew me (no entry used it).
- New "what stood out after watching" picks on add and edit, shown on the film page. Needs the `standouts` column: the one `alter table` line in `supabase/full-schema.sql`. Until it is run, saving works with nothing picked and names the missing line otherwise.
