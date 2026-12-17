# Round 305: the species page's places for DATA-1's rows, empty and invisible until a source is shown; Ecoregion after Group

17 December 2026. From the reviewer's reply 11 (parts 1, 4, 5 and 6) through the coordinator, who put this round before
the species page's split (round 299): a list source's rows are drawn by the page's server as markup and carry no
script, so they do not spend the first download's ceiling, and the places they need come first.

## What changed

Built on round 297's interface (a92ef4f3, the DATA-1 session's, its first commit here): `listSpots(sets, page)` gives
the markup for each of the page's eight spots, '' where the page draws nothing (`ListSpots`), and "What it grows on" as
four parts or null (`ListGround`). The page tells it what it knows (`ListPage`: Kew's life form as the page draws it,
and whether it has a photograph for the section's head) and knows no source. The six new spots' words stay 'not yet
drawn' in `LIST_SECTIONS` (the coordinator's ruling of 17 December): no build can show a card in a spot not yet seen
filled on a served page, and round 297 turns each word in the push that carries that spot's filled browser test.

| Id | Place | Drawn as |
|---|---|---|
| `what` | "What it is" | rows of the fact list, after Ecoregion (moved; below) |
| `wild` | "Where it grows wild" | lines after "Introduced in"; they rode with the ecoregion's line, above the map, until now |
| `life` | inside the Life form row of "What it is" | after Kew's words and their credit; the row alone where Kew gives none |
| `traits` | "What it is" | rows of the fact list between Life form and Group |
| `cold` | "How cold it gets" | under the four figures, in a wrapper that carries the reader's units (`data-units`, "metric" or "us", drawn by the server as the figures are), so the line holds both (`ls-c`, `ls-f`) and the stylesheet hides one, °C before any script |
| `names` | "Names & registers" | a row after the English names' source ("Common names in GRIN") |
| `asked` | the foot of "The record" | a closed disclosure, "Lists asked for this page" |
| `ground` | a new section, "What it grows on", after "Where it grows wild", before "Cultivation" | a photograph at its head (the page's), then lists.ts's lines and foot; its closed line and index fact as lists.ts words them, plain text the page escapes |

- **The one visible change: Ecoregion after Group** (the reviewer's reply 11, part 1). The fact list of "What it is" now
  reads Family, Described by, Native to, Life form, [traits], Group, Ecoregion, [what], Your plants. Ecoregion and the
  sources' rows of "What it is" were one value drawn before Life form; they are now drawn after Group. No fixture page
  has an Ecoregion and a Life form or Group together, so on the fixture corpus the move is seen only where a source's
  row is drawn (Hesperocyparis lusitanica: the row was before Life form and is after it).
- **Styles.** The rows carry the classes `ls-row`, `ls-lab`, `ls-cr`, `ls-fig`, `ls-asked`, `ls-c` and `ls-f`, styled by
  `src/lib/ui/lists.css` alone, not theme.css and not the page's scoped styles. This round makes it with a header
  comment only and imports it from the species page in one line; the DATA-1 session fills it in round 297. Empty, it
  adds nothing to the page: no file, no link.

- **Empty is nothing.** The page's server adds a spot's key to the page's data only when lists.ts gives it markup, so a
  page that takes no source is served the same data as before. Each of the four lines is one `{#if}` written on the
  line of what comes before it, so an empty one adds not even a space. "What it grows on" with no lines has no
  section, no index row and no tab.
- **The photograph** (`src/lib/ui/ref/ground-photo.ts`, drawn by the server): one its source does not mark cultivated
  (`captive === false`), never the page's own lead, ordered by heroOf's rules; captioned in the gallery's words ("Not
  marked cultivated (iNaturalist).") and its credit, every word escaped. It is asked at the gallery's `small` size, which
  the image host keeps for every showable photograph of a page (`pageWanted`). Beside the lines from 900 px, above them
  on a phone; its box (240 px, 4:3) is set by the page's stylesheet, never by the image.
- **Before the interface** the round's first two pushes read the spots through a stand-in type over `listsHtml`; the
  interface replaced it, and the page's markup for each spot is as it was then.
- **"What it grows on" is an open section, as "Where it grows wild" is, not a row** (the round's first push drew it as
  a row and r270a 2, which holds the six row sections, failed it). It keeps everything part 6 gives it: like "Where it
  grows wild" it closes on a phone and shows its closed line (`ListGround.closed`); it has its row in the
  desktop index with its fact (`ListGround.index`) and its tab, both drawn wherever the section is. What it does not do, as no open section
  does, is close from 900 px into a one-line row. The reason: the six rows are the Growing and Reference sections
  (Cultivation, From growers, Photographs, Related, Names & registers, Literature); the habitat's sections stay open on
  a desktop, and this one sits in the habitat's band, beside "Where it grows wild". The choice is the reviewer's to
  confirm; making it a row is one word in the page and a line in r270a 2.
- **Whether a photograph alone opens "What it grows on"** is lists.ts's (`GROUND_PHOTO_ALONE`, false by the
  coordinator's ruling of 17 December): lists.ts returns null or a `ListGround`, and the page draws the section exactly
  when it has one. A `ListGround` with no lines draws the photograph and the foot.
- **/changes:** one line, the Ecoregion row's new place.

## Weights

The species page's first download (scripts/check-bundle.mjs's measure, brotli at quality 4): 287,900 B on 27396b7d,
288,528 B here, +628 B; 8,432 B under the ceiling of 296,960 B (the first push, before the interface, was 288,394 B). A row's own markup counts toward no budget test (it is
HTML, not script); it travels twice in the HTML, drawn and in the page's data. The cost of that, measured on the
heaviest fixture page (Hesperocyparis lusitanica, the one that takes the fixture's two made-up rows, 315 and 343 B of
markup), served by this round's build: the page is 90,187 B raw, 88,765 B with both copies of both rows taken out, so
the rows cost 1,422 B raw (658 B drawn, 764 B in the data, where `<` is escaped); compressed, 291 B at brotli 11 and
498 B at gzip. Taking the rows out of the hydration data is a later question (the coordinator, 17 December).

## Checked

- **Empty is exact but for the move, measured by a probe** (not a standing test): the base (27396b7d) and this round
  built and served side by side (`wrangler dev`, the fixture corpus, fresh state each); every fixture species page,
  metric and US units, compared without Svelte's hydration comments and build names. Copiapoa cinerea, Refusia testii
  and Welwitschia mirabilis are the same in every byte. Cinerea is the case of every page on the live site today (no
  page holds an ecoregion tally yet, round 283): its first draft here had one space where main had two between two rows
  of the fact list, the whitespace the ecoregion's old place left; an empty `{@html ''}` kept at that place, and the
  ecoregion drawn at the end of the Group line with no whitespace of its own, make it exact. Copiapoa humilis (an
  ecoregion, no Life form or Group) differs only in that whitespace, which moves with the row: main has one space before
  the row and three after, this round three before and one after. It cannot be the same on both kinds of page: main's
  rows are separated by whitespace the template fixes, and a row moved past two empty rows leaves their whitespace on the
  other side (worked through on small templates rendered by Svelte's server compiler: no placing of the row gives both
  cinerea's and humilis's bytes). Between a `dl`'s rows whitespace draws nothing; once it is collapsed, humilis is the
  same in every byte. Hesperocyparis lusitanica is the same once its two rows are cut from both (the row of "What it is"
  before Life form there, after it here; the line of "Where it grows wild" after the ecoregion's there, after
  "Introduced in" here), but for its page data, where the line moved from `ecoHtml` to `wildRows`. The probe also caught
  a first draft that put a second space between two links of the section index; the spots were then written onto the
  lines before them.
- `tests/unit/r305a-list-spots.test.ts` (11): no key for an empty spot on any fixture page, with no read, a read that
  names no source and the fixture's read, nor for the '' and null lists.ts gives; given markup, each spot is handed on
  as given and "What it grows on" gets its photograph first, then its lines and foot, and with no lines the photograph
  and foot; the fixture's wild line in its own value; what the page tells lists.ts (`ListPage`); the photograph's
  rules, its address in pageWanted, its escaping; and the reviewer's budget (reply 11, part 4): on the fixture's read, no
  row over 600 B of markup and a page's rows under 3 kB (today 315 and 343 B, 658 B together). On 27396b7d the file
  FAILED at its import (no ground-photo.ts).
- `tests/e2e/r305b-list-spots-empty.spec.ts` (6, @phone): on every fixture page, nothing of the new spots in the HTML
  as sent or on the page; the Life form row ends with Kew's words; and 3, the fact list's order on every fixture page,
  with the source's row after Life form on Hesperocyparis. Run on 27396b7d's build in Chromium: 1 and 2 passed there,
  3 FAILED (the row 4th, Life form 5th).
- `r291d 3` now finds the wild line in `wildRows` and `ecoHtml` as round 277 wrote it.
- `tests/unit/r305c-spots-mounted.test.ts` (18): the species page mounted (every spot sits in the page's own file, none
  in a component that mounts alone) with the data its load gives for Copiapoa cinerea, each spot set on that data as
  the page's server sets it, empty and filled, at 390 and 1,280 px: each where the design puts it (the table above), and
  every heading, summary, label, paragraph and figure before it and above it on the screen where it was, each page read
  once it is still (fonts in, two reads 300 ms apart agreeing: in the first whole run 6 of the 16 read the page while
  its late lines were still arriving, 30 to 50 px apart at the top, and passed alone). Checked to fail: the traits rows
  drawn before Life form FAILED both widths. And the order with all three rows no fixture page has together: Copiapoa
  cinerea (Life form, Group) mounted with an Ecoregion row as the server draws it, with and without a source's rows, at
  both widths: Family, Described by, Native to, Life form, [traits], Group, Ecoregion, [what]. Checked to fail: the
  ecoregion put back before Life form FAILED both widths.
- **Found by the mount: the fact list rebalances.** From 860 px "What it is"'s rows flow in two balanced columns
  (round 270), so any row added there (`life` lengthens one, `traits` and `what` add some) moves rows between the
  columns and the "Habitat in brief" beside them, as round 291's rows of "What it is" do on the live site today. The
  mount holds the list there by its rows' order, not their positions. Whether a source's row may rebalance the list is
  the reviewer's to say; keeping the columns as they are would mean the sources' rows below the columns, not in them.
- `r109a`: the count of places that ask a photograph at a size is 16 (the photograph above; its size is pageWanted's).
- `r69p`: "Lists asked for this page" is on the disclosure list, marked not reached: no fixture page draws it until a
  card is shown.
- Under the lease: svelte-check 0 errors; r305a, r305c, r297d, r291*, r270a, r109a and r69p; r305b, r291c, r277c
  and r270's specs in Chromium on desktop and phone. The whole unit suite before the push (the hook runs nothing while
  the corpus lock is held).
- On the train (42e5122f, 17 December, the whole unit suite beside other sessions' work): r305c's "life ... at 390 px"
  FAILED once, every element above the spot 52 px apart between its two mounts, and passed ten minutes later. The
  cause, found with a probe: the mount answers its own origin alone, so the page's lead photograph was asked of
  img.cultifolio.com over the network; when it fails the page draws its placeholder, 52 px shorter at 390 px, 65 to
  250 ms after the mount on a quiet PC and later under load. r305c now answers every request that leaves the mount's
  origin itself and waits for the photograph's end state before it reads; its last test holds that answer back 1.5 s
  in one mount and FAILED by the same 52 px with the wait taken out (run). The helper's `ORIGIN` is exported for it.
  Seen in passing, not changed: a lead photograph that fails on the live page moves the page up 52 px at 390 px.

## Not yet

- The filled spots on a served page, in every engine: a positions spec with lists.ts's own markup for a fixture card
  of each id at 390 and 1,280 px, the photograph's place, and r69p pressing "Lists asked for this page". Written here
  as one commit on the branch spots-297 (stacked on this round, no gate), failing by design until round 297's markup
  exists; round 297 carries it, and its strict pass there turns each spot's word to 'drawn'.

