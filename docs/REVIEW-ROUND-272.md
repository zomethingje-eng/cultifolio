# Round 272: "Where you grow" set on the plant's page

UX-5 5.1 and amendment 8 (board 28's first frames). UX-5 session 2, from main da54ee79; plan in docs/PLAN-272.md.

## What a reader sees

Before: Greenhouse, windowsill and under lights each linked to `/places` (`GrowingPanels.svelte:161`, `:181`, `:219`,
`YearPanel.svelte:443`), which opened on "No spaces yet" and a form for a name, a kind and a parent. Nothing led back
to the plant.

Now one sheet, "Where you grow", opens on the plant's page from each of those links, at the kind the link names:

1. **First view.** "Pick one. Each asks one or two figures, then shows this plant's habitat beside it." A reader who
   has a location or spaces sees them first under "Yours", as rows to pick; the four kinds follow under "Another
   place", each saying what it asks. Picking one of the reader's own shows it at once, with no form.
2. **By kind**, the least `lens-spaces.ts` needs, with nothing guessed:
   - Outdoors: "Use my location", or "Or find a place" with Find (the same `/api/place` ask as Today and Settings),
     with the hint "For this comparison, only the one-degree square around it is asked of this site." and Settings'
     own words on what is kept and sent.
   - A greenhouse or cold frame: a Greenhouse / Cold frame choice (amendment 8), "Lowest temperature inside", and "Its
     coldest, unheated" (the preset) or "Held there by a heater". One line says an unheated one's lowest temperature is
     also used by the frost watch and can start a "Forecast colder than …" bar (amendment 8; the layout's
     `frostFloors` takes every space with a floor not held by a heater, not indoors, with no coordinates of its own).
   - A windowsill: "Coldest it gets at the plant" ("The lowest a thermometer by the pot has read."), or the light pair,
     "Light at the plant · if you have measured it" in µmol/m²/s and its hours; the hint ends as amendment 8 has it.
   - Under lights: "Hours the lamp is on", and the optional reading, with the hint as written.
   - No name is asked: the space is named for its kind ("Greenhouse", "Cold frame", "Windowsill", "Lights"), with the
     first free number if that name is taken, and the foot says "Saved as a space named “{name}”. Rename it under My
     plants › Spaces." Save reads "Save and compare" and is disabled until the kind's least is met; a figure out of
     range says why.
3. **After saving** the sheet closes, the year section opens (on a phone, where it was closed) with that place under
   "Compare with", the comparison card and chart show it, and focus lands on "Compare with". A toast: "Saved: {name},
   {what was entered}." with Undo, which removes the space just made, or puts back the location that was there.
4. `/places` and Settings are as they were; a space made here is an ordinary space there.

The comparison's lines are the live card's own; a missing figure is asked for, as before (amendment 8: board 28's
"Light: not entered" is not built).

## Decisions

- **Under lights saves as a shelf, a greenhouse or cold frame as that kind** (5.1's two calls). Neither breaks anything:
  `viewOfPath` reads a greenhouse and a cold frame as Greenhouse by kind, and a shelf as Under lights when hours of
  light are set on it. Cleared, its hours make it a windowsill, by the existing rule (amendment 8).
- **A lamp is its hours alone.** `lens-bus`'s `lampOf` and the plant page's comparison card (`CompareCard.svelte`) asked
  for a reading of the light beside the hours before they read a space as under lights; `viewOfKind` and 5.1's table
  ask for the hours only ("With the hours alone you get the habitat's day length and the lamp table"). With both, a
  shelf saved from the sheet with its hours alone read as a windowsill. Both now read the hours alone. A space that
  had hours and no reading before this round now opens Under lights instead of Windowsill; its lines were the
  windowsill's light line, which asked for the reading, so nothing it showed is lost.
- **The foot's sync words** (amendment 3). The location is a setting on the device, which sync does not carry; spaces
  are in the collection, which it does. So the first view's foot says "Kept on this device, with no account. A space goes
  to your other devices only if you turn on sync.", and Outdoors' foot "Kept on this device, with no account.", rather
  than one "unless you turn on sync" over both. Reversible; say if the shorter form is wanted.
- **The sheet is loaded on demand.** The species page's first download is at its ceiling (296,960 B). The links call
  `openWhere` in `lens-bus` (a bus: a count and a kind); Growing it's panels, loaded after the page is drawn, host the
  sheet and load its chunk on the first ask. A link pressed before the panels are there goes where it points (Spaces,
  or Cultivation), as it does without scripts. The sheet is mounted once on the page's body, so it opens whichever
  section is closed. Written into the sheet rather than imported: the place search (TownSearch, shared with Today and
  Settings, split into a chunk of its own listed in every page's entry) and the store's opener.
- **It opens once the collection is open** (at most 2 s): the reader's spaces are listed above the four kinds, and a
  list drawn as the collection opened would move the row under a finger (D15).

## The species page's first download

Measured like for like (a detached main worktree beside this one; where node_modules sits moves the figure ~11 B):
main 296,805 B, this round 297,013 B. The real growth is about 50 B (lens-bus's bus, 61 raw bytes; the page node 13).
The rest is brotli on changed chunk-hash names: the layout's node reads 63 B heavier with 1 raw byte changed, and
HabitatLine's chunk 58 B with 5. So the ceiling moves by about ±100 B with no change of content, and this round waits
for the room round 269 frees (session 1 asked for 250 B for 272; tool:
species-weights.mjs, per-file brotli-4 weights, in the session's scratchpad).

## Rule 5

- /about/how #lens-spaces and #lens-plant: a space is under lights with its hours of light set on itself (was "its light
  and hours"); a reading is not needed.
- /about/how #growing-panels: the "Add a …" links open "Where you grow"; the sentence saying a town cannot be found by
  name there is gone (the sheet's Outdoors finds one).
- /about/how #where-you-grow, new: the sheet, what each kind asks, the name, what is saved, Undo.
- /about/privacy: a place typed in the sheet's Find is asked of `/api/place` as on Today and Settings.

## Tests

- r272a (unit): each kind's least and its refusals; the name; the record and the comparison it lands in, the lamp by its
  hours alone; the toast's words; openWhere asks nothing with no host; no static import of the sheet outside its folder.
  FAILED on da54ee79 (no where-save.ts, no openWhere; lampOf asked for a reading). Its first draft also read lens-bus
  and GrowingPanels as text for the dynamic import; r85q (no new code-shaped source assertions) refused that, so r272b 1
  proves it by behaviour instead.
- r272b (e2e): no script the species page fetched holds the sheet until the first ask, and then one does (Playwright's
  request log: the page's own resource timings stop at 250 entries, which Chromium's species page passes, so that
  first try found nothing new); a windowsill set in the sheet on a phone with the sections closed, shown on the year, undone; under
  lights with the hours alone; a cold frame held by a heater and the first view's own spaces; Escape; Outdoors by a
  place found by name, undone. FAILED on da54ee79 (the links went to /places).

After the rebase on main 7a858a9c (rounds 269 and 264): YearPanel's "Set your location to compare." opens the sheet at
Outdoors and "Add {KIND_WORD[lens]} to compare." at that kind, each still a link (to Growing it's Outdoors panel, to
/places) where the sheet is not mounted; round 269's compare row opens the sheet at its first view, and is still a link
to Cultivation without it (r272b 6, new; FAILED on 7a858a9c, the row went to #s-cultivation); r126b 1 reads the new
words; r265b 7 (round 265's "the compare row lands on Cultivation") now has the compare row open the sheet, and its
second-tap check (a closed section opens again on a link with the address unchanged) is made on "The record", the same rule. The changelog's date-first order is round 269's now; this round's copy of it was dropped at the rebase.

Run on this machine, 16 December, on the build of this branch (PW_SKIP_BUILD, its own port): r272b in chromium and
phone 7/7; r272b with the plan's list (r126b, r127b, r128b, r129b, r130b, r148b, r107b, r265b, r69p-alerts, r70p-alerts,
r73p-toast, r210b) in chromium and phone 62/62, and in webkit, phone-webkit and firefox 111/111. The unit suite 8,333
passed (12 skipped); svelte-check 0 errors. Words found on the way: "place" for a town (r74: "Or find a town", "Add
another"), a 67-word /about/how sentence split (r84a, r86w), the frost watch's ask given its reason (r85u), and the
module script moved below the instance script so r210a 4 reads the panels' words where it did.

Shots and heights: ux-handoff\shots\ux5\272-*.png and 272-heights.md (390 px and 1,280 px, light and dark).
