# Round 161: From growers, seen from the first screen and set beside the habitat (the look hand-off's 55)

Built in the clone on 1 December 2026 with rounds 154 to 160. The growers' hand-off's rounds 36 and 38 change in the
places named; everything else in them stands, and so does rule 7.

## Done

- **Where it sits:** after Cultivation, in the "Growing it" act (round 157).
- **Seen from the first screen:** with at least one live report or a guide that covers the species, a chip at the right
  end of the trail: "3 growers' reports ›" ("3 reports ›" on a phone; "1 grower's report" for one), "· 1 guide" where a
  guide covers it, either half alone. Live reports only. It goes to the section, and is in the HTML the server sends.
  Cultivation's foot says "3 growers' reports on what they do ›" where there are any.
- **Nothing yet, and the relatives:** where other species of the genus hold live reports, the slim card says "No report
  on this species yet. N reports on other *Genus*, each on its own species' page. See them ›", to the reports list held
  to that genus (`/growers/reports?genus=`, new). Counted from the registry's list against the genus's row of the index;
  none of their cards, counts or words is on the page (rule 7).
- **Set beside the habitat:** from the third report, the tiles are cards; Watered, Medium and Coldest night come through
  each carry the habitat's own line under a rule: "Habitat: 72 mm of rain a year; fog and dew are not measured",
  "Habitat: soil pH and texture not read yet", "Habitat: record low 4.0 °C in 39 years". Under them: "N reports from G
  growers. Counts of what growers posted, set beside the habitat's figures. Neither changes the other." No line is drawn
  between the two, and on a page with no climate no habitat line is drawn (rules 3 and 7).
- **The evidence on a card:** a report from the record may carry three counts from the plant's record on the day it was
  written, waterings, repots and photographs, each only where it is one or more; the card reads "From their record: 2
  years · 4 waterings · 1 repot · 3 photographs". **The report format's version is 2**; a report of version 1, posted
  before, is still taken and shows no line. On the form the counts are one chip; a tap leaves them out. A report from
  memory has none. /about/how (#report-evidence), the allow-list it prints, and /about/posting's "Only what you preview
  is sent" say so.
- **The head's words:** "What people who grow it have recorded and written. Each entry is one grower's, signed and dated.
  The site writes none of it, and nothing here changes the habitat's figures." Not "Nothing here is generated": the site
  cannot know how a grower wrote, and a card's title is put together by rule.
- **The reader's own notes** left the top of Cultivation: one dashed row at the foot of From growers, "Your own notes ·
  only you see these, on this device · none yet" and "Write a note"; with a note, its first lines and "Edit". Kept on the
  device, in no count and in no served HTML. The plant's page keeps its notes block as it was.
- **On a phone:** two cards, then "All 3 reports ›"; three on a desktop, as built.

## Calls made, said so they can be reversed

- **"1 grower's report"** for one, where the hand-off gives the plural.
- **The counts need format 2,** rather than being let into format 1: a reader of the format can tell which reports
  could carry them.

## Tests

- r161a (browser): the head's words; no chip with no report; the notes row at the section's foot and not in the served
  HTML; three reports give the chip at both widths, Cultivation's pointer, the three habitat lines and the line under
  them, no "so", "therefore", "should" or "needs"; two cards on a phone; a relative's reports pointed to, never shown,
  and the list held to the genus. FAILED on d4e6736.
- r161b (unit): the counts by rule, up to the day written; none left out; left out by the grower; refused in format 1,
  from memory, empty or nought; a format-1 report taken with no line; the card's words. FAILED on d4e6736.
- Moved: r139a (the allow-list holds `evidence`).

## Gate and deploy

With rounds 154 to 160: see docs/REVIEW-ROUND-154.md.
