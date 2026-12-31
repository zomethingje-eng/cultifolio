# Round 454

**One picture from an open-access paper, for a page with no other photograph.** The owner's yes of 31 December 2026 (UTC) to building it; the rule is the reviewer's replies 150 to 152. The owner's yes to a named photographer who is not an author, within reply 151's limits, is of the same day, as is the yes to going live once Design has answered and GitHub's full check passes.

**The rule.** A picture is taken when all of these hold:
1. the paper's own licence is CC BY or CC0, read in the paper;
2. the caption names the plant for that picture, by the page's name or one Kew counts as it, its author compared;
3. a photographer it names who is not one of its authors is only named ("Photo by X"), and the paper's licence makes no exception for the picture; one shown by permission, by courtesy, reproduced from elsewhere, under ©, or from a book, website, agency or institution is left out; one is taken down at once if its photographer asks;
4. it is at least 240 pixels wide, and is one photograph of the living plant, with no other panel in it and no face that can be recognised, and nothing is painted out;
5. it was looked at, and the day is kept;
6. its credit gives who took it, or says the paper names no one; then the authors, journal, year and licence, and in the sheet the title, the figure and a link to the paper;
7. the place the paper gives lies in Kew's native regions, or the page says the plant was cultivated; with none given, only a paper on the plant's own classification or flora, or one on that one plant that gives a voucher or where it was collected and says the picture is of it; and the page says "The paper does not say where this plant grew.";
8. the paper is not retracted, nor corrected on that figure or name.

A page whose positions are shown rounded takes none (`paperRefused`, at every index), since the credit links a paper that may name a place. Pictures already on such a page go at the next index.

**How they were found.** 9,997 pages that show no photograph, are not rounded and are not filled by round 453 were searched for in the captions of open-access papers (Europe PMC's search; the papers' text from PubMed Central's open archive). 4,795 papers were read; 834 pages have a caption that may be a photograph. The figures were fetched from the archive, and the larger file from the publisher where it offers one. Where both were held they were compared: one of 55 differed, a different figure under the same number, and was left out.

**How many.** 136 pictures on 136 pages. The reviewer read the first 50 one by one (reply 151; 49 stay, one went, its paper being on a region Kew does not give the plant), then ten that raised a doubt (nine taken) and ten drawn at random (reply 152); the rest were taken by the same rules. All were looked at on the same day. Every one is shown whole in its box, scaled down to fit and never up (Design's reply 40): a cut could take the figure's letter or its scale bar, and no rule can say where on a picture those stand.

**From reply 152.** Nothing under 240 pixels wide: three pictures were left out for it (their publishers' sites refuse automated reading, so no larger file was had), one came from its publisher at over a thousand, and for *Lepidium naufragorum* the same paper's picture of the whole plant is taken in place of a narrow one of its flowers. Four pictures are of a variety or subspecies that Kew accepts beside others, and say which. "Previously published" is no bar where the earlier paper is CC BY itself: two pictures of *Solanum* are taken so, both earlier papers read as CC BY 4.0. Where the paper gives no place for the plant shown, the page says so; a specimen's number alone is not a place.

**How they are kept.** `corrections/paper-photos.json`, one record a picture; it names a Kew region, never a place. `scripts/paper-photos.ts` cuts each from its figure (`bulk/papers/`) at the widths a page asks. The photograph copy puts them in the site's bucket from this PC and asks no host. `--index` puts each on its page, so a page built again keeps its own, and takes off what the list drops. The index's shortcut now reads the lists in `corrections/`.

**On the page.** Any other photograph of the plant comes first; a page that holds only a paper's picture is still asked of GBIF each day. It counts as a photograph in the filters. In the sheet a line names the figure and the paper, the paper's own name for the plant where it differs, and what it says of the plant shown ("in a pot"), that the paper counts it under a name Kew keeps apart, or that it does not say where the plant grew, and "Is this the wrong plant? Tell us" is there as for any photograph.

**Going live.** The code first, then the corpus: the version before refuses a page whose photograph has `paper` as its source.

**Tests.** r454a, unit; r454b, the species page mounted whole at 390 and 1,280 px. Neither the list nor the source existed before.
