# Round 453

**A photograph for more of the pages without one.** The owner's yes of 31 December 2026 (UTC). 17,380 of 78,236 species pages hold no photograph, and 23 more hold only photographs the site does not show. His rule: a living plant first; nothing licensed for non-commercial use only.

**Faults that passed photographs over.**
- A page whose stored photographs are all held back, because another page holds the same ones, was read as having its photographs, and iNaturalist and Commons were not asked again. Only what is shown counts now.
- iNaturalist answering with a species and that species' own subspecies was read as two different plants, and nothing was taken. It is one answer now.
- A herbarium's scan filed in GBIF as an observation was taken for a photograph and then not shown, so the page counted as having one. It is left out at once now. Two more addresses are known as herbaria's (Meise's second, Berlin's).
- A page with no GBIF key of its own reads its records under the keys of its names in Kew's checklist, and was never asked for their photographs. It is now, by the same keys.

**The Smithsonian's photographs of living plants** (`src/lib/dossier/field-photos.ts`). GBIF holds them in the dataset of the National Museum of Natural History's herbarium, beside its sheets. One is taken for a page that shows none after that, when all of these hold:
- the picture's own licence is CC0, and it names who took it;
- its description calls it a photograph of the plant, by a name of the page's own;
- it is not a specimen, a drawing, pollen or a picture taken under a microscope.

All of those found were looked at. The microscope pictures are left out by rule. One sawn stem and two photographs of dried fruit are on the hand list (`corrections/hand-list.json`).

**Pressed plants shown as photographs.** Some files on Commons came from a herbarium's record and say so only in their source. A source that names a GBIF record is asked of GBIF, and one GBIF holds as a preserved specimen is not shown. Three more museums' record addresses are read as a specimen's (Paris, Kew, London). Two in New Zealand are not: they hold photographs of living plants at the same addresses as their sheets. Every file left out was looked at, and one, a living plant whose uploader named a sheet, is kept. A record GBIF does not answer for is left as it was and asked again.

**Newer photographs in GBIF.** The 16,108 pages without one that have a GBIF key were asked again, 100 a request: GBIF has gained open photographs since the download the site reads. Each page's first was looked at, and three pictures are on the hand list (two dried leaves, one garden sign).

**Each day.** The daily run asks GBIF for the photographs of pages still without one, after iNaturalist. A page GBIF's download has answered for is not asked again until the next download.

**Counted before it was built in** (31 December, nothing written).
- GBIF: 362 pages gain photographs of the living plant, 235 of them pages with no GBIF key, whose plants GBIF holds under an older name.
- The Smithsonian: about 50 pages more.
- Commons: 61 files on 54 pages are sheets and go. On 46 of those pages one stood first, and 31 are left with no photograph. The source of every file that leads a page was read (17,000 of the 80,843 files held).
- Commons again, after the round was committed: all 80,843 have now been read. 83 files on 67 pages are sheets and go, and 33 pages are left with no photograph. The list the fill reads holds these and the files that name a GBIF record, 121 in all.

**Tests.** r453a and r453b, unit: FAILED before. r301c, r69m, r79m, r110b, r71f and r176b follow the change.
