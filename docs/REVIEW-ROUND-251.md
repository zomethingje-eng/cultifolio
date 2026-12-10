# Round 251: two faults in the ready-made views, read on the live page (10 December 2026)

Round 250 went live as version e90cf2e5. Read on the live /views at 21:50 UTC:

1. **"Not counted" said of the care group.** "Care group carnivorous plant, 672 species. Not counted: 50,016 with no
   care group in the index." A species in no care group is in none: an answer, not a figure the index lacks. Only the
   four filters on a habitat figure (record low, coldest month's night, rain a year, season) now say how many species
   they cannot place, as /about/how#ready-views and round 250's record state (src/routes/views/+page.server.ts,
   `FIGURES`).
2. **A view of no species.** "Orchids of wet, freezing winters" gave 0 of 66,372. Each other orchid view tried gave 0 to
   30, in bands chosen only to make a count. It is replaced by the cacti and succulents of the season of little rain
   (the fog deserts; 218 species live, Copiapoa's own habitat), `arid-little-rain`.

Test: tests/unit/r250a-views-random.test.ts, the carnivorous view says nothing not counted, and the new view counts the
fog-desert succulent. On 158ab368: FAILED (`[{ key: 'group', n: 1 }]`).

## Gate

Gate a ran to its end on 10 December 2026: 3,801 passed, every test first time in every engine; the deploy may go ahead.
