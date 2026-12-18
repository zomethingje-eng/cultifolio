# Round 318: the layout-shift audit's second pass, and the mends it ruled in (UX-5 session 2)

18 December 2026. On round 316b (506e145f, on round 321).

This round has two parts:
- the audit: `tests/e2e/r318a-shift-audit.spec.ts`, its "held" and "plain" tests; its table is in the UX hand-off's reports as `2026-12-18-r318-shift-audit.md`;
- the mends the coordinator ruled in on that table.

The wide header's trail and back link are round 331's, planned and not built. The front page, the catalogue and the species page are session 1's rows, listed for it; nothing here touches those pages. The growers page waits for the reviewer's choice between two mends.

## The mends

### 1. The phone header's More (`+layout.svelte`, CSS)

- **The fault:** on a phone, the server's page drew the bar's More disclosure (`details.bardet`, 37 px). Once started, the page replaces it with a button that phones hide, because the tab bar holds More. So the search icon moved 44 px right at 85 to 116 ms on every page.
- **The cause:** the rule that hides `.menubtn` on phones was outranked by `summary.menubtn { display: flex }`.
- **The mend:** the same media rule now hides `.bardet` as well.
- **Without scripts,** the tab bar's own More disclosure (`details.tabdet`) is drawn and opens the menu, so a reader without scripts keeps a way to More.
- **Test:** r318b 1, in every engine. With JS off, the bar's disclosure is not shown and the tab bar's is. The search icon stands at the same x before and after start.

### 2. Main as a flow root (`+layout.svelte`, CSS, site-wide)

- **The fault:** `main` had no top padding, so its first block's top margin fell through it and set main's own top. When a page changes its first block as it starts (My plants, a space), main's box moved 14 to 22 px. The browser then counted main's whole area as a shift: My plants 0.3355 at 1280, a space 0.0837.
- **What a reader saw** was a page being drawn (the content new), not a jump of content already read. 0.3355 is the browser's measure of a box, not a visible fault on the live site.
- **The mend:** `main { display: flow-root }`. The margin stays inside main, so main starts under the bar and its content stands where it stood.
- **Bottom of the page:** main's bottom padding (3rem) already kept a last block's margin from the footer.
- **A fault a reader would have seen, caught before the push** (the pre-push hold of 18 December, 17:51 UTC, r271b 1):
  - **What a reader would have seen:** on the front page at 900 px and wider, the hero card fell under the pitch instead of standing beside it.
  - **Cause:** the front page makes main a grid by `*:has(> section.frontpitch)`, of the same weight as the layout's scoped `main` (0,1,1), and the layout's sheet came later.
  - **Mend:** the flow root is set as `:global(:where(main))`, of no weight, so a page's own display for main wins in any order.
  - **What holds it:** r271b 1 (the hero beside the pitch), run with the front page's specs in all five projects.
  - **No other rule sets main's display.** The built CSS was searched (18 December, the mended build) for every rule that sets `display` with a selector naming `main` or `#main`, or an untargeted `*` or `:has(>`:
    `grep -ohE "[^{}]*\{[^}]*display:[^;}]*" .svelte-kit/cloudflare/_app/immutable/assets/*.css`, filtered for those selectors.
    - The search found the flow root, `:where(main){display:flow-root}`, and the front page's grid, `:has(>section.frontpitch){…display:grid}` from 900 px.
    - The other hits set the display of main's children (`#main>…`, `#main .rows`), not of main.
  - **The 46-page measure again, on the mended build** (18:44 UTC, r318y, flow-root against the block main was): 91 of its 92 readings are as in the first.
    - The one that changed is the front page at 1280 px: main is now its grid, so the measure's forced block undoes the grid and moves everything under the pitch.
    - The first measure read "same" there because the hero fault was in that build too, with main a flow root and not a grid.
    - By the coordinator's rule (the measure moved), the whole Chromium and phone suite ran again on 4e3b9853 (20:14 to 21:00 UTC): passed but for r225b 3 in part 2 (Checks).
- **Pages whose footer or last block moved: none.** The scan (r318y, hold A2 on 18 December) read 46 pages at 1280 and 390 px, flow-root against the block main was. It compared main's top, its first and last blocks' tops, the last block's bottom, the footer's top and the page's height.
  - On every page only main's own top changed: at 1280 from 78, 72, 70 or 68 to 56; at 390 from 68, 64 or 62 to 52. That is main's box starting under the bar, its content where it was.
  - Nothing else changed on any page.
  - Unchanged in full: /, /plants at 1280, /today, /growers/mine and the species page (their first block has no top margin).
- **Pictures for the reviewer:** My plants and a space, at 1280 and 390, before and after, at rest.
- **Test:** r318b 2. On /plants and /places/ws at 1280 and 390, main's top is the bottom of what is above it.

### 3. Compare's credit (`compare/+page.svelte`)

- **The fault:** a compared photograph that failed after the columns were drawn lost its credit line, so every row under it rose 23 px (1280) or 41 px (390). This is r67v V10's class, which round 309 mended on the front page.
- **The mend:** the credit's room is kept. A `span.cred.gone` holds the same words, hidden (visibility), aria-hidden and with no link.
- **Tests:**
  - r318b 3: the first row does not move when the photographs fail late, at 1280 and 390;
  - r82u 14 now asserts no credit link and every credit hidden, where it asserted none in the DOM.

### 4. Today: "How Today decides" and the frost watch wait for day one's place

- **The fault:** day one's list (`DayOne`) is drawn once the last backup's reading (`backupReminder.since`) is in. GrowLayer reads it after the collection opens. The list stands under the stops, so it pushed "How Today decides" and the frost watch down 157 px at 390, after they were drawn.
- **The audit's "removed"** for those two was that move: they went below the 900 px fold, and Chromium reports a box left in view as empty.
- **The mend:**
  - those two sections, and the footer, wait for day one's place to be decided;
  - it is decided by the reading's answer, its failure (`backupReminder.sinceFailed`, set by GrowLayer's catch: one line), or a ceiling, `SINCE_CEILING_MS`, whichever comes first;
  - past the ceiling, day one's list is drawn at the page's foot for that visit (`.dayonefoot`, after "Also today"), where its arrival moves nothing above it.
- **Before this round** GrowLayer's catch left `since` undefined and said nothing, so a failed reading would have held the sections for ever. The failure mark ends that wait.
- **Who reads `since`, unchanged by the mark** (none of them reads `sinceFailed`):
  - DayOne, its condition and its "backed up" item;
  - GrowLayer's own derived line;
  - `src/lib/ui/Today.svelte` (the front page's Today panel);
  - the backup page, which reads it again itself;
  - My plants' backup lines;
  - the import page's "back up first".
- **The ceiling, measured:** 600 ms. Today was loaded in the phone project, ten loads each, on this round's build (hold A1, 18 December, 09:48 UTC), timed from the collection's opening to day one's list drawn:

  | Plants, CPU | Loads (ms, sorted) | Median | Slowest |
  |---|---|---|---|
  | 421, ×4 | 79 79 81 81 82 84 86 95 105 388 | 84 | 388 |
  | 421, ×1 | 19 24 25 26 31 31 32 37 43 79 | 31 | 79 |
  | 2, ×4 | 28 28 29 30 34 34 37 46 48 279 | 34 | 279 |
  | 2, ×1 | 0 0 0 0 0 0 11 16 16 17 | 0 | 17 |

  The slowest of the 40 is 388 ms (a first load). 600 ms is above it by half as much again, and is the ceiling round 316 measured for the plant page's sheet. A phone slower than the four-times throttle gets day one's list at the foot, which moves nothing.
- **Tests:**
  - r318b 4: the reading fails; the frost watch and "How Today decides" are drawn, and no day-one list.
  - r318b 5: the reading held 4 s; the sections are drawn at the ceiling, before the reading answers. Day one's list comes at the foot, under the frost watch, and neither section moved from where it was first drawn.
  - r318b 6: the reading quick, at 390 and 1280; day one's list is in its place, and the two sections are drawn where they stay.

### 5. My plants' two columns from the first paint (`plants/+page.svelte`, the layout, app.html)

- **The fault:** at 1100 px and wider, My plants draws two columns (round 274) once the collection opens with two plants or more. Until then the head spans the row, so "Add a plant" and the menu moved from the row's right to the left column (x 1012 to 93, y 101 to 149).
- **The mend:**
  - a hint of the kind the device already keeps: `cultifolio.plants2` = 1 while the collection holds two plants or more (the same count as the columns, `collection.accessions.length >= 2`);
  - it is written and cleared in the layout's effect beside `hasMine`, `growing` and `syncLink`, so a collection that falls under two clears it; never from the example collection (the effect returns there first);
  - app.html reads it before the first paint into `html[data-plants2]`, and the CSP hash in svelte.config.js is the new line's;
  - My plants draws its two columns while the collection is still opening (`.mp.held`) where that mark is set.
- **Nothing else changes:** no new IndexedDB store, no change to DB_V, FOLD_RULES or BACKUP_V.
- **A wrong hint ends in the right layout** once the collection opens:
  - it says two or more, the collection holds one: the move is today's distance the other way (r318b 8);
  - it says two or more, the collection holds none: the first visit's page, one column (r318b 9);
  - no hint, two plants (a first visit, or a device from before this round): drawn as before (r318b 10).
- **Tests:**
  - r318b 7: the hint right; "Add a plant" first drawn where it stays;
  - r318b 11: a hint left from two plants is cleared once the collection is read holding one;
  - r280b: app.html sets `data-plants2` from its key and from no other.
- **Where the device's keys are listed, and what was found:**
  - /about/privacy lists every key, and lists this one beside `cultifolio.growing`;
  - r62h-storage-keys-by-store and r61w-about-seams check the list against the code and pass;
  - app.html's first-paint script reads it, as above;
  - **the lock:** no code clears a hint when the collection is locked or sealed, and the lock screen is drawn after the page starts. So `growing`, `syncLink` and `hasMine` already shape the first paint under a lock, behind the lock screen once it is drawn. `plants2` is treated the same: it holds no name or count, only "two or more";
  - **no "forget this device" exists;**
  - backup and restore do not touch the hints: a restore changes the collection, and the layout's effect writes the hints anew.
- **Round 322** (640c30ba, on the train) adds a mark to the `.mpmain` div of the same file. This round's edit is on the `.mp` div above it and in the CSS, apart from that line.

### 6. Growers: the list of the grower's plants held from the first paint (layout A; `growers/+page.svelte`, the layout, app.html)

- **The ruling:** the reviewer's reply 39, part 4, chose layout A: the grower's plants first, then "Or from memory", with the room held exactly. The owner allowed the second hint key it needs.
- **The fault:** "From one of your plants" (a lead line, one row for each growing plant up to eight, then "And N more" past eight) was drawn only once the page had started and the collection had opened. Everything under it fell by its height: CLS 0.0431 at 1280 and 0.0918 at 390. A device with no plant drew "No plant in your record on this device…" at the start, with the same effect.
- **The mend:**
  - `cultifolio.growingN`, the number of growing plants from 1 to 9. It is capped as the page caps its rows: a count over eight writes 9, which draws eight rows and the "more" line, as the page does;
  - it is written and cleared in the layout's effect beside `plants2`. It is removed when none grows, and never written from the example collection (the effect returns there first);
  - app.html reads it before the first paint into `html[data-growing-n]`, taking only `1` to `9`; anything else sets nothing. The CSP hash in svelte.config.js is the new line's;
  - the page's server-drawn HTML carries a held room: hidden, `inert`, `aria-hidden`, with no link. CSS shows as many rows as the count says, the lead with them, and the "more" line at 9. With no count, it shows the room of the line said for none. The page's own list replaces it once the page has started; with a count, once the collection has opened too, so a grower never sees the "none" line first.
- **Nothing else changes:** no new IndexedDB store, no change to DB_V, FOLD_RULES or BACKUP_V.
- **A wrong count ends in the right page**, and every move is no more than the page made before this round (the whole block, which nothing held):
  - too high (5 for two plants) and too low (1 for three): the right list at rest, the count put right (r318b 13, 14);
  - no count, two plants (a first visit, or a device from before this round): no more than before, and the count written (r318b 15);
  - a count left with none growing: the line said for none at rest, and the count cleared (r318b 16).
- **Tests:**
  - r318b 12: the count right, for two plants and for eleven (written as 9); the form is first drawn where it stays;
  - r318b 13 to 18 on the built site, and r318c mounted (below);
  - r280b: app.html sets `data-growing-n` from its own key, 1 to 9 only;
  - r62h (the example collection): neither `plants2` nor `growingN` is written.
- **Where the device's keys are listed:** /about/privacy names it beside `plants2`, and r62h-storage-keys-by-store and r61w-about-seams pass. No other list of the device's keys was found in src, docs or tests; the search was for every file naming `cultifolio.plants2` or `cultifolio.syncLink`.
- **The room's end, by rule** (the coordinator's ruling, 18 December). Neither case is left open:
  - **Sealed until the passcode** (round ninety-nine: the collection encrypted under the lock's passcode, so it opens only when it is given). The stored lock says so before the first paint (`cultifolio.lock`, an existing key, its `sealed: true`), and app.html sets `html[data-sealed]`. The held room is then the room of the line the page says under the lock today ("No plant in your record on this device…"), and the page draws that line at its start. Nothing moves under the lock screen, and the list comes after the passcode, the grower's own act (r318b 17, in phone and phone-webkit, and in the desktop engines).
  - **An app lock without encryption** is an ordinary visit: the collection opens under the lock screen as on any visit.
  - **Storage refused** (`collection.failed`): the room gives way at once to the page's ordinary words.
  - **Not opened by the ceiling** (`OPEN_CEILING_MS` from the page's start): the room gives way to the page's ordinary words, then to the list when the collection opens. Each move is no more than the block the page moved before this round (r318b 18, the database's opening held 4 s).
  - **The ceiling's figure:** 1000 ms, from the measure below.
  - **A sealed device with another unlocked tab open,** where a reload takes the key from it: the collection opens and the list comes under a held "none" room. That is a move no more than the block, as before this round.
- **The held room's height** (the runs of 18 December, 16:17 and 16:41 UTC). The form moved at start:
  - 7 px with no count, in phone, phone-webkit and WebKit (r318b 16 and 17: 307 then 314);
  - 3 px with a count of 2, in phone-webkit and WebKit only (r318b 12: 351 then 354); Chromium drew it where it stays.

  It is the case the reviewer's fixed-heights rule exists for.
  - **The 7 px:** the held room's list (`ul.mine`), empty with no count, kept its margins, which stood 7 px off the line said for none. A first mend (the held lines given the drawn lines' links) did not change it (the second run). The list is now not drawn unless the count says rows.
  - **The 3 px:** measured element by element in WebKit (r318y boxes, the third run, 16:52 UTC). The held room's rows stood 25.5 px against the drawn 24, its italic `<i>` 20 px high against the drawn 21. The room is drawn before the italic face has come, and WebKit's stand-in italic made the line taller. The held rows' names are now upright (the room is never seen). Checked on 61dbbc8b (17:39 UTC): r318b 12, 16 and 17 in phone-webkit and WebKit, 6 of 6; nothing a reader sees changed, so the reviewer's four pictures stand.
  - r318b 12, 16 and 17 hold it, run in phone, phone-webkit and desktop WebKit.
- **The ceiling's figure** (r318y open, 18 December, 16:41 UTC): from the page's start (`html[data-ready]`) to the collection open on /growers, 20 visits each.

  | Project | 2 plants | 421 plants |
  |---|---|---|
  | phone (Chromium) | median 14 ms, max 42 | median 16 ms, max 43 |
  | phone, CPU ×4 | median 72 ms, max 121 | median 106 ms, max 165 |
  | phone-webkit | median 253 ms, max 280 | median 254 ms, max 269 |

  `OPEN_CEILING_MS` is 1000 ms: over three times the slowest open seen, and short enough that a collection that has not opened gives the room back within a second.
- **The lock and the count:** `growingN` is not cleared under a lock, as `growing` and `plants2` are not. Unlike `plants2` it holds a number, at most 9, of plants growing; no name, species or place. That is what the owner allowed.

## The reviewer's reading (reply 45, 18 December, 17:03 UTC)

The pictures are read and the round may board, subject to the WebKit run owed on the two mends.
- **The blank room:** yes.
- **The 1,000 ms ceiling:** yes.
- **His offered improvement, not taken here:** draw the lead line "From one of your plants…" from the first paint where the count says plants are coming, and hold only the rows blank.
  - It would be one condition on the hint already read, but it changes what the first paint draws, so the pictures would be read again before the push.
  - Where the count is stale (no plant growing now) or the ceiling passes, the lead line would be drawn and then replaced by "No plant in your record on this device…", a sentence that comes and goes.
  - Left for a later round, with those two cases decided.
- **For round 328's plan (not this round's):** its real-Safari probe times this open.

## With round 331, and apart (18 December)

Under the owner's rule D126 this round's holds ran from a tree that held round 331 too (cultifolio-r331), three times on 18 December.
- The first run's measurement was stopped by round 331's prerender fault (the build's `500 /about`), at 15:39 UTC.
- The third run (16:52 UTC) showed round 331's trail still cut at 1280 px, its fourth fault in three runs.

So, by the coordinator's rule, this round's holds went back to cultifolio-r318 alone with its own mends (the held list, the upright names, the 1000 ms ceiling, the tests), and round 331 follows a day later.

## Not mended here

- **The wide header's trail:** round 331.
- **Session 1's rows.**

## Checks

### The growers room held, apart from the server's state (r318c)

On the e2e server /growers reads first once any report the run posted is live (round 273), so r318b 12 to 18 skip in that state, with the reason.
- **No project is free of posting tests:** phone runs @phone specs that post (r241b, r273b and others), and webkit runs every spec not marked otherwise.
- **The coordinator's ruling:** the same things are held by a mounted test where no server state reaches. `tests/unit/r318c-growers-mounted.test.ts` mounts the page with `reports: 0`, sets the hints on `<html>` before the page's module loads, as app.html does, and opens the collection when the test says. It runs in every hook and in GitHub's checks.
- **What it holds:**
  1. The count right.
  2. No count, none growing.
  3. A count left with none growing.
  4. Sealed under the lock, past the ceiling.
  5. Not open by the ceiling.
  6. The reading layout (a report live): the collection's opening moves nothing on the page.
  7. The reading layout with "Pick one of my plants" opened first: the form's disclosure under it stays.
- **Results:** 7 of 7 (18:49 UTC).
- **Checked to fail:** with the held room taken out (`held` always false), tests 1 and 7 FAILED (the form 38 px down when the rows came: 252 -> 290, and 506 -> 544). Tests 2 to 6 passed so, as they should: with no count, under the lock and past the ceiling, the page before this round drew the same line in the same place.
- **The reading layout's pictures** (the whole page at first paint and at rest, 390 and 1280, and the opened disclosure held and at rest) go to the reviewer with round 331's.

### The runs of 18 December

- **On 650244e7** (rebased onto e9d11213), 17:46 to 18:34 UTC: svelte-check 0 errors, the build, offline 262; the cold pass 9 of 9; Firefox part 2 passed 127 of 127.
  - Four failures: r271b 1 (the hero, above), r316b 18 (its plant not injected, mended), and r318b 16 and 18 (a report live, the skip above).
  - Also r318b 1 in Firefox (below).
- **The mended tree, rebased onto 463f080c as 4e3b9853** (19:51 to 21:00 UTC):
  - the build and svelte-check, 0 errors; offline 262;
  - WebKit list shard 3, passed;
  - the whole Chromium and phone suite: 325, 314, 307, 298, 322 and 306 passed, and one failure, r225b 3 (below).
  - Before the rebase, on the same mends: the four specs in chromium and phone (91 passed) and in firefox, and WebKit shards 1 and 2.
- **r318b 1, Firefox:** three waits that never ended in its no-script context, each mended in turn (docs/GATE-FAILURES.md):
  - the config's storage state;
  - a blank first page;
  - an evaluate in the page's own world, which Firefox never returns with scripts off.
  - After the mends: 10 of 10 in Firefox and 8 of 8 in the other four projects (21:30 UTC).
- **r318b 3, WebKit at 1280:** no animation frame came while the held photographs left the first screen empty. Shown by a 2 s probe: no frame 5 of 5 in webkit at 1280, and a frame in every other project and width.
  - Mended: the test reads layout without waiting on a frame.
  - 40 of 40 in five projects.
- **r225b 3, chromium:** not this round's.
  - **Three builds of main's display** (`:where` flow-root, the old scoped flow-root, none): in print every build is identical, the last L7163 label 57 px inside its page.
  - **On screen,** round 311's late line "Habitat figures: …" moved the sheet 62.4 px between the test's two reads.
  - **Mended:** the test reads both at one moment; 10 of 10, and r225b's file in all five projects, 11 of 11.
  - The late line's move is round 332's (the coordinator's yes).
- **r318c:** 7 of 7, and checked to fail (above).
- **Rebased onto 14d8f5e2 (round 333) as 7e637338, 19 December** (the coordinator, 00:05 UTC):
  - the build and svelte-check, 0 errors; offline 262;
  - the round's specs and those of the pages it touches (28 files with r225b and r247b): WebKit and phone-WebKit 115, 153 and 77 passed; Chromium and phone 354 passed; r318a, r225b, r271b and r247b in Firefox, 34 passed (00:26 to 01:04 UTC).
- **The pre-push hook refused the first push (01:11 UTC):** r85q-sleeps, the house rule on fixed sleeps in browser specs. r318a had added four: three in the audit's measures and one in r318b 17, with no reason on the line; main already holds the eight the rule allows.
  - Each is now a wait for a state: the audit's three wait for the page gone quiet (`goneQuiet`, 0.5, 1 and 1.5 s with nothing asked, then two frames); r318b 17 waits for the line said for none under the lock, the state the ceiling leaves, then two frames.
  - After the mend: r85q-sleeps 2 of 2; r318a in chromium and phone, 118 passed; r318b 17 three times each in webkit, phone-webkit and firefox, 9 passed (01:17 to 01:23 UTC).
  - The cause behind it was a hand-kept list of house-rule units, without r85q-sleeps; none of 18 December's runs ran the whole unit suite after r318a's last changes. From now on (the coordinator, 19 December) the house-rule units before a push are every tests/unit/r85*.test.ts, run by that glob.
