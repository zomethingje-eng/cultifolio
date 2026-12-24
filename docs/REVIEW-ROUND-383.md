# Round 383: the site in a visitor's hands (24 December 2026)

Two outside reviews of the live site (23 December 2026) found its facts sound and its good parts hard to reach, most of all on a phone. Design's
reply 14 and the reviewer's reply 91 ruled on what to build. Four parts, made side by side as rounds 378 to 381 and joined here.

- **Round 378, a growing space beside its plants' habitats.** A table on each space's page: the plant, its habitat's figure with its span, and how
  far this space is from it. What cannot be compared stands last with its reason. My plants and Today lead with a plant's everyday name.
- **Round 379, the first screen of a phone.** The front page's plant stands straight after the search; a species page opens with its first quoted sentence, its
  source named, and Add under the six figures. The comparison box shows two marks on one line, with no red or green. The count of sentences written by AI is gone;
  the sentence under the search stays.
- **Round 380, whose months.** A reader who has not said where they grow is given the habitat's own months, its hemisphere named; before, they were read as
  northern. Compare gives every species its habitat's own months. A new plant's day starts empty. Where plants are saved, and what erases them, is said plainly.
- **Round 381, names, photographs and terms.** What Kew's World Checklist accepts within a species is "Includes", not another name for it. A photograph opens
  larger on the page with its credit, its licence and a link to its source. A dotted word opens its meaning in a sheet on a phone.
- **The offline install** lists 275 build files where it listed 267: eight more, every one the code of a page of the collection (r80u offline 2).
- **Pages older than Kew's list of parts** say what the list says once their Kew step has run again on this code.

- **After Design's reply 15 and the reviewer's reply 97:** the quotation is cut after a whole word; Add, Add to wanted, Compare, Sow seed and Share stand together
  under the six figures; each mark of the comparison box is named. GBIF's name that repeats the species' own is said as found, "Kew's checklist does not accept it", and
  not as its typical part. Safari's seven days are said as WebKit counts them. "Colder" is the word everywhere, where the box said "cooler".

Tests: r378a to r378d, r379a to r379e, r380a to r380d, r381a to r381d, r383a.

## A position in a quoted text (r383b)

The finished export was read back before it was sent anywhere. One of 73,372 pages, an orchid in Appendix II, quoted a Wikipedia sentence that gives a village's position to
six decimals. For a plant whose places are rounded, a position written out in the quotation is now left out and marked "[…]", on the page, in the page's data and in the export.
The export's own read-me said each species file was "exactly as the build wrote it"; it now says what is rounded and what is left out. The check of the export
(`scripts/dev/r375-zip-check.py`) counted region boxes, times of day, the weather grid's centres and other plants' own markers as finds; it now tells them apart, by field and by row.
A wider search, degrees and minutes and words such as latitude with it, read all 9,521 pages whose places are rounded and found no other.

## What GitHub's runs found (r379b 7)

GitHub's machines draw a page first in Liberation, which is as wide as an iPhone's Helvetica and Times; this PC draws it in Segoe UI and Georgia. In the first, lines at the top of a phone's
species page took a line more or fewer than in the web font, and the page below moved as it came:
- **The author** stood beside the plant's name or under it (33 px). On a phone it now has a line of its own.
- **"39 yearly lows · NASA POWER"** on the cold card took one line or two (16 px). The source has a line of its own, and each card's words keep two lines' room.
- **The verbs under "Add one to my plants"** went to a second row in WebKit on Linux (41 px). They are one row in any face while the text is the size the page was drawn for; a reader's larger text wraps them (kept on one row there, they made the page 532 px wide at 320, which GitHub's
  200% tests caught).

To find them all, every letter was set up to 2% of its size wider and narrower at seven widths, in Chromium and WebKit, on three pages. r379b 7 holds the parts above to that.

**What is left, and was there before this round.** A sentence can still take a line more in one face than in the other: the plant's own line, "How we know", the welcome's words, the line under the
comparison. It is one line of 16 to 22 px, once, on a first visit where the fonts are not kept yet. No layout can stop it on 73,000 pages of different words. How the faces load could
(`font-display: optional`: the first page stays in the face it was drawn in); that changes what a first visit looks like, so it is asked of Design. The test that nothing
moves as the page opens (r379b 6) therefore draws the page in one face throughout, so that any move it sees is of something that came late; that is what it is for. The comparison's own tests
(r379c 2 to 5) keep the web fonts: the room they check was measured in them, and in Segoe UI alone "a day of light" takes a line more than its room at 1,280 px.

**The other two failures were the tests'.** r379b 5 read "none for this plant yet" on a plant that other tests post reports on. r67h disclosure 4 asked for more than ten frames, and a busy runner's
WebKit drew ten; nothing had moved.
