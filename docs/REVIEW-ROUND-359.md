# Round 359: "Set it beside where you grow", and one cold figure in both places

21 December 2026. App. No corpus step; the storage version is unchanged.

**The fault.** A reader's windowsill was set beside three different habitat figures: the cold floor on a plant's own page,
the coolest month's average night in the year, and either in the line after a plant is added. A light with no hours was
taken as 12 hours of it. A room's temperature at night, typed for want of a thermometer, was called the windowsill's.

## What changed

1. **The box** (`src/lib/ui/ref/SetBeside.svelte`), in the compare row's place: four choices, each opening the "Where you
   grow" sheet at its kind; what is saved is answered in the box and the page stays where it is. The answer's room is kept
   from the first paint: every sentence the box can hold is laid unseen in the answer's cell, at this page's figures and a
   name of 24 characters (a longer name is said as its kind). With scripts off each choice links to Cultivation.
2. **One set of sentences** (`src/lib/core/beside.ts`), read by the box, the plant's own page (its "Beside its habitat"
   card and its Cold line) and the line after a plant is added. The coldest at the plant is set beside the average coldest night of the year, the
   Cold card's own mean; a room at night beside the coldest month's average nightly low; with no yearly lows both figures are given,
   no difference, and why. The difference is that of the two figures printed, in either unit.
3. **`floorRoom`** on a space: its `floorC` is the room's at night. Set in the sheet or the space's form. Optional and
   additive: absent means the coldest at the plant.
   Changed when the rounds were joined: the room is kept only on a device that has used the box (`data-beside`, set in
   app.html before the first paint from `cultifolio.beside`). On any other the box is as tall as its two lines, where the unseen
   sentences had left a phone about 150 px of blank; the first answer makes its room, once a device.
4. **Light** in lux or µmol/m²/s, saved with or without its hours, compared only with them. A lamp's reading is taken in
   µmol/m²/s only, since the factor from lux (0.0185) is for sunlight.

Today's cold alert is unchanged: it stays on the space's floor and the forecast.

## Older versions and the mark

A round-86 build's own log module folds a space with `floorRoom`, refuses nothing and keeps the field (r359a 6), so sync
and backups carry it. Two limits: an older version shows the figure without the room's words; and one that changes the
figure leaves the mark as it was.

## Left as they were

- The year's "Compare with" and Growing it's panels keep their month-by-month lines, which use the cold floor and the
  coolest month; only the room's label is new in them.
- The species page's own line on a space ("Your …: coldest it gets …, over this habitat's cold floor") still uses the cold
  floor and does not know the mark. The page was being changed elsewhere.
- A space's own page still works its day's light at 12 hours where none are given, and says so.

## Tests

r359a (unit) and r359 (browser) are new; on 56bb479e every test of both failed. r107a, r107b, r130b, r183a, r265b, r269b,
r270b, r272a, r272b, r309c and smoke-1 held the old row, sentences or rules, and each says what replaced them.
