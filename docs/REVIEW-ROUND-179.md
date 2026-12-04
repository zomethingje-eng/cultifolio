# Round 179: Today has something to say each month

Built on track A on 3 December 2026, from the review hand-off's round 74 (batch 6; findings 74.1 to 74.11; the owner's
decision 7, mock 7). Each finding was read against the code first.

## What was done

1. **"This month at your plants' habitats", at the top of Today, above "By space" (74.1, 74.10; mock 7).** Under the
   heading, the month for the reader ("December for you."). One row a species grown: the name (linked to the species
   page's year), where it is kept ("Bench 2 · 3 plants"), then "June there: days 17.2 °C, nights 3.4 °C, rain 9 mm".
   - **The month** is the reader's, moved six months where the species page moves it ("Show in my months": the year can
     be moved, and the reader's hemisphere, from the site or else the first space with a position, is not the habitat's).
   - **A line under a row where the month is a turn** in the habitat's year, by rules the species page publishes: its
     driest month or its wettest (every month tied with it as printed); the first or the last month of its rains, where
     the rain rule reads a rainy season (not under 120 mm a year, nor with the rain spread over eight months or more).
     Each is a fact about a place; nothing says to water, dry off or rest.
   - **A species with no habitat climate is listed, with why:** "no habitat climate: not worked out yet", "…: a source did
     not answer when its page was built", "…: <the build's own reason>", "no species page under this name", "a hybrid: no
     habitat of its own"; sheets that did not answer are "not read: the reference did not answer", never none.
   - **Four rows, then "N more species"**, with how many of the rest have no month to show. Which four: those with a turn
     this month first, then the longest held (the earliest plant's acquisition), then by name.
   - **One source line at the foot:** "The median month across each habitat's grid cells, CHELSA V2.1, 1981–2010, as each
     species page gives it; each species page says the day its figures were read. Months are moved six for your
     hemisphere where the species page moves them. It says what the habitat is doing, not what to do."
   - **Worked out on the device** from the species sheets read by hash bucket (`$climate/habitat-month`,
     `HabitatMonths.svelte`): no request names a species.
   - Each row keeps room for its three lines from the first frame, so the figures arriving with the sheets move nothing
     under the card.
2. **A plant's own page gains the same line (74.4):** "This month at the habitat (June there): days 17.2 °C, nights
   3.4 °C, rain 9 mm." with its turn where there is one, its source, and "Its year at the habitat" linking the species
   page's `#year-readout`.
3. **Day one has a short list that ends (74.6):** on Today while no watering is recorded, "For day one, N things left of
   four; this list ends when they are done": a photograph of each plant ("3 of 5 without one"), a first measurement, the
   coldest it gets for each space ("2 of 3 without a floor"), a first backup (or sync). Each is ticked from the record
   and links where it is done; the list goes when all four are.
4. **The installed app opens on Today** when the device holds a collection, decided on the device before the front page
   is painted (app.html's first script: a launch is the front page with no query, no referrer and no history, in
   standalone display, on a device whose `cultifolio.hasMine` hint is set). The manifest keeps `"id": "/"` and
   `"start_url": "/"`, so installed copies stay the same app and the front page opens without a collection. It gains
   shortcuts: Today, Add a plant, My plants, Photo walk. Its launch colour is the pages' own (`theme_color` `#ffffff`;
   it was `#1d5c45`, the link green, seen only on the splash and the task switcher; 74.9). The script's CSP hash is
   updated in `svelte.config.js`.
5. **The cold-night bar only where a plant is not known to be indoors (74.2):** a growing plant in a space not marked
   indoors, or in no space (not known to be indoors; rule 2). A collection whose plants are all on windowsills has no
   cold-night bar; a night below a space's floor is still said for that space. The bar can be put away until a colder
   night is forecast (`cultifolio.frostAway`, the lowest night then forecast); Today offers "Put the cold-night bar away"
   and "Bring it back", and still lists every night.
   - **Under Today's forecast,** the plants in a space not marked indoors whose habitat's coldest night on record is above
     the forecast low, two figures side by side with their sources: "Forecast low 1.0 °C (2026-12-05, MET Norway)" and
     "coldest night on record at its habitat 2.1 °C (NASA POWER, 45 years at a typical spot in its range)", and "Neither
     says what a plant in a pot survives." A record low set aside by the build (sea cell, lapse) is not used.
6. **A space's position offered as the site (74.8):** with no site set and a space with coordinates, Today offers "Use
   Bench 2's position as my site".
7. **A feed of /changes (74.7, 74.11):** `/changes.atom`, one entry a round, newest first: its reader sentence as the
   title, its lines as the content, linking the round on /changes and its full record. /changes links it in its head and
   in a line under its menu. A public file: no account, nothing kept about who reads it.

## Rule 5: the about pages' sentences this round made untrue

Changed in the same commit (the coordinator's ruling of 3 December 2026), in `/about/how`:

- The frost item, visible on the page: "when a frost is within the next 72 hours, or a night below the floor of one of
  your spaces." became "when a frost is within the next 72 hours while a plant is outside or in no space, or a night
  below the floor of one of your spaces; it can be put away until a colder night." "No notification is sent" stays true.
  After the rebase onto round 184 (4 December), whose round 178 had made it "a night colder than one of your spaces
  gets", the item came to 7,263 of r85a's 7,250 visible words on /about/how (main alone 7,245), so it was said shorter,
  every fact kept but the putting away (said in the key list, cultifolio.frostAway): "Frost shows on Today, and under the
  top bar on every page, when a frost is within the next 72 hours for a plant outside or in no space, or a night colder
  than one of your spaces gets. It is red only at or below freezing, and dated. No notification is sent: that would mean
  the server keeping a push address and a location for each device." 7,249 words; the budget left as it is.
- `#today-spaces`: "Frost comes first when the watch has something to say" gained ", with the outside plants whose
  habitat's record low is above the forecast low"; added: "Above the spaces, a card gives each species' habitat month
  now, from its species page, and says where that is the driest or wettest month or the start or end of the rains."
- The iPhone item, added: "With a collection, the installed app opens on Today; its shortcuts work where the system
  offers them (Android, desktop Chromium)."
- The key list gained `cultifolio.frostAway`: "the night's low the cold-night bar was put away at; it comes back for a
  colder night."
- The visible words stay under r85a's 7,250 (7,272 with the first wording; the frost item's longer sentences moved into
  the folded `#today-spaces`, no budget raised).

Left to track B (the layout): the feed link in every page's head
(`<link rel="alternate" type="application/atom+xml" title="Cultifolio: what changed" href="/changes.atom">`; /changes
has it already), "Feed" beside Changes in the footer, and a "Put away" button on the cold-night bar calling
`frost.putAway()` (Today has one already).

## Pushed back, or left

- **The day a figure was read (rule 1).** Mock 7's source line says "read 28 November 2026". The species sheets on the
  device hold the twelve months but not the day the dossier's climate was read, so the card cannot say it without
  guessing. It names the source and its years, and says each species page gives the day; carrying the day into the
  sheet needs the sheets built again, a corpus step, which is not track A's to run. Put to the coordinator.
- **"Near its wettest month" (mock 7, Conophytum).** No published rule says what "near" is; inventing one would be a
  guess (rule 3). Only the driest and wettest month (with ties) and the first and last month of the rains are said.
- **Manifest screenshots (74.5).** Not added: they are pictures of the app for the install sheet, and which pages and
  which collection they show is the owner's call; each would also go stale as rounds change the pages. Put to the owner.
- **The app badge (74.3)** and **Periodic Background Sync (74.2's later idea)** are not built: REVIEW.md's round 74 does
  not ask for them, and the second would change "No notification is sent".
- **"Let a not-due space still open on Today with 'I watered these today'" (74.6)** is not in REVIEW.md's round; not
  built.
- **The installed app's launch rule** reads the hint the layout keeps (`cultifolio.hasMine`), which a followed species
  alone also sets; such a grower opens on Today, which then says there are no growing plants and offers to add one.

## Tests

- `tests/unit/r179a-month-at-habitat.test.ts`: a northern reader in December reads a southern habitat's June and a
  northern one's December; a southern reader six months on; an equatorial habitat unmoved; the driest month says so and
  another month does not; the first and last month of the rains and the wettest; no rains read under 120 mm; no line
  says what to do; a turn first, then the longest held, four of twelve; the bar not drawn where every plant is indoors,
  put away until a colder night; the feed's entries, order, links and escaping; the manifest's shortcuts, id and colour;
  the launch rule first in app.html's script.
- `tests/e2e/r179b-month-at-habitat.spec.ts`: the card above By space, four rows of twelve and "8 more species", a
  species with no page said so, the source line, no request naming a species; a plant page's month line and its link;
  the installed app opening Today with a collection and the front page without; `/changes.atom` served and linked;
  a space's position offered as the site and taken.
- Moved: r91a (the launch colour).

On ac7a199: r179a and r179b FAILED (no card, no month line, no feed, no shortcuts, the front page at every launch).
