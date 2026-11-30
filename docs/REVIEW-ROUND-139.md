# Round 139: a grower's report's format, a guide's files, the match and the counts (GROWERS round 33)

The growers' hand-off, its round 33, built in the clone on 29 November 2026 after round 138. Code and its tests only:
no page changes, so /changes has no line for it. Rounds 140 on post, check, show and count with it.

## Done

- **A grower's report** (`src/lib/growers/report.ts`): one JSON document from an allow-list (`ALLOWED`): format 1, the
  draft's id made on the device, kind (growing or loss), basis (record or memory), subject (plant or batch), the species'
  page key and accepted name, the day written, the setting (outdoors, greenhouse, cold frame, windowsill, under lights,
  indoors), the hemisphere, the site's Köppen class and USDA zone only for the three settings whose air is the site's,
  how raised, since (a month), a count, the status with the age in months on the day written, light, watering (the
  median gap and how many gaps, with three at least, and the months kept dry), the coldest night come through and the
  space's floor apart, flowering, round 138's medium, a loss's cause (the six words or the grower's own short word), the
  grower's words (plain text, 1,500 characters), a photograph's month and caption (80), and the licence, CC BY 4.0.
  `checkReport` refuses any other field, and any field out of its shape or limits, naming it; an empty object where a
  chip would be is refused, since a chip left out is absent. The grower's name is not in the document.
- **Built from the record** (`src/lib/growers/from-record.ts`): each chip read by a fixed rule, or left out: the setting
  by the space's kind (a shelf or tray lit for hours a day is under lights; a space whose kind says nothing is not
  guessed), how raised by the batch's method or the plant's source form and how it was taken, the watering gap by round
  120's rule. The plant's number, its town or coordinates, its source and price and its notes are never read into it.
- **The photograph** (`src/lib/growers/photo.ts`): a JPEG or WebP by its first bytes, 1.5 MB at most, refused when it
  holds any metadata block (a JPEG's APP1 to APP15 or a comment; a WebP's EXIF, XMP or ICC chunk). The device's
  re-encoding (the app's own photograph code, `src/lib/photo/process.ts`, used by the form of round 142) leaves
  none; the server (round 140) checks anyway.
- **Matching a report to a page** (`src/lib/growers/match.ts`, rule 3): by the key; else by the exact accepted name of one
  page; else by a synonym one page alone holds, shown "written as" it; else on no page (the grower's page and the desk).
- **The counts** (`src/lib/growers/counts.ts`): Setting, Medium, Watered, Longest held, Coldest night come through and
  Lost, each counting only the reports holding its field and saying how many; a tie shows every value tied; "N reports
  from M growers"; Helpful in no tile; shown from the third report (`SHOW_FROM`).
- **A guide** (`src/lib/growers/guide.ts`, `guides/`, `scripts/check-guides.ts`): a folder in the repo holding
  `guide.md`, its head checked field by field and refused naming the field, its body plain Markdown read by the site's
  own small reader: every character escaped before any is read, so HTML is shown as text and never run; links http(s)
  only, marked nofollow and ugc; pictures only from the guide's own folder; "Where I depart from the habitat, and why"
  set apart with a link to the species page, and warned of when missing, never refused. The most exact guide covers a
  species: one naming it, else its genus, else its family. No Markdown library was added (package.json is not changed).

## Tests

- r139a (unit, 18): a document taken; one extra field refused by name, one inside a field too; each field out of shape
  refused by name; the allow-list is the type's fields; a report from the record holds what it says and passes, holds no
  number, town, source, price or notes, and a chip left out is absent; the setting by rule; a photograph with EXIF refused
  and one without taken, a WebP likewise; a report by key, by name, by a synonym "written as", on none for a name nothing
  or two hold; species over genus over family; a guide's HTML as text, its link nofollow, emphasis never inside an
  address; the depart heading set apart or warned of; a head field it does not hold refused; the tiles at zero, one and
  many, a tie, Helpful in none. FAILED on ab59c84.

## Gate and deploy

With round 138's: see docs/REVIEW-ROUND-138.md, "Gate and deploy".
