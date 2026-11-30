# Round 145: a name Kew changed, a problem with a page, and Corrections (GROWERS round 44)

The growers' hand-off, its round 44, built in the clone on 30 November 2026 after round 144.

## Done

- **A name Kew changed** (44 a; `src/lib/core/name-change.ts`): where Kew has changed the name of a plant the grower
  holds, the plant's page says it in one line, "Kew now accepts *Copiapoa oldname* as *Copiapoa cinerea* (Kew's file of
  2026-06-04)", with two answers the same size, "Use the accepted name" and "Keep the name on my label". Nothing happens
  until one is pressed. Use files the plant under the accepted name as "File it under" did (the name it came under kept
  as received, a line in its timeline). Keep is kept with the plant (the setting `name-kept-<id>`, `pair`), for that
  change alone: a later change asks again. The line under the name ("GBIF's name for …", "File it under …") stays either
  way. Today's "Also today" lists such plants once ("Kew changed the name of 2 of your plants"), each linking its page's
  notice; a plant leaves the list when answered, and "Seen" takes the list away (`names-seen`).
- **Only by rule** (rule 3): the plant's key leads to a page Kew heads with another name (a copy of that page's sheet
  filed under GBIF's name for the plant's own key), or its name is one the reference holds as an exact synonym (a merged
  page's copy). Both are read from the hash groups a plant's page and Today read anyway, so no name is sent to find them.
  Not announced: a copy of another key (a homonym), a name with no copy of its own (still found by "Is it an older
  name?" when pressed), a cross or a cultivar filed under its genus; Today leaves out a plant that died or was given away.
- **Report a problem with this page** (44 b; `src/lib/ui/ref/PageProblem.svelte`, `/api/problem`): under "Cite this
  page", a short form: which part (the name, the climate, the map, a photograph, the literature, something else), what
  is wrong (500 characters, counted as typed) and where the reader read otherwise (200, optional). No key and no name;
  counted per address a day as a flag is (10), and at most 5,000 waiting. It goes to the editor's desk, a new
  "Problems" tab: not yet checked first, the source as the reader wrote it, shown as text and never as a link; "Checked…"
  with what was found and done, written to the desk's log. Nothing a reader sends changes a figure.
- **Corrections** (`/about/corrections`, `corrections/corrections.json`, `src/lib/corrections.ts`): the public end of the
  log. A dated list the editor keeps as a file in the repo, newest first: the page, what was wrong, whose error it was
  (the source's, named, or this site's) and what was done (reported to the source; fixed in round N; left, with the
  reason). An entry that does not hold is refused by the unit test and left out of the page. The list starts empty on
  30 November 2026, and says so, with: a problem not yet looked at is not yet checked, which is not the same as none.
  Linked from the about pages' row, and in the sitemap with the browse entrance pages.
- /about/how (`#name-change`, `#report-problem`, `#problem-sent` in "What is sent", and the growers' line there brought
  up to date with round 143), /about/formats (the two setting records), /changes.

## Calls made, said so they can be reversed

- **Only the two cases the sheets answer are announced.** An exact synonym with no copy of its own would need the
  plant's name sent to the search; the app sends a name only when the grower presses "Is it an older name?", so that
  stays the way to it.
- **"Today lists such plants once"** is read as one list of them, each until answered, and "Seen" for the whole list;
  only a later change brings a plant back.
- **The problem form is shown only while the editor's desk is open** (`EDITOR_KEY_HASH` set): until then nobody would
  read what was sent. The Corrections page is live at once.
- **No past corrections are entered.** The round records hold every change made before; the page links /changes for
  them rather than retelling them as entries nobody checked as such.

## Tests

- r145a (unit, 8): a key leading to a page Kew heads with another name; another key, or none, not; an exact synonym;
  a homonym of another key not; a page under the plant's own name and no copy not; a subspecies read at its species;
  Keep for that change alone; a problem counted per address and refused past the limit, waiting as not yet checked,
  checked into the log, the counts swept; every entry of corrections.json holds; each field refused by name; newest
  first. FAILED on 5dd35f4.
- r145b (browser, 4): the notice, nothing renamed until pressed, Keep kept across a reload, Use files it there with the
  old name received; Today's list, the plant under its page's own name not in it, Seen kept; the form's limits, a part
  required, sent, on the desk as not yet checked with the source as text, the server's limits, the page unchanged;
  Corrections from the about row, its words, in the sitemap. FAILED on 5dd35f4.
- Moved: r87p and r87rec (the newest rounds on /changes), the fold rules' hash (`pair`).

## Gate and deploy

With round 141's: see docs/REVIEW-ROUND-141.md, "Gate and deploy".
