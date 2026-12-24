# Round 382: the 888 most recorded species, read again from three downloads of their own

GBIF holds over 100,000 records under one of these species' keys, too many for the site's own download, so their pages were read through its search: 300 records for the
species and 300 in each of up to five regions, whatever each held. The reviewer's replies 91, 92, 96, 98 and 99.

- **Which pages.** 870 whose own GBIF key is one of 891 left out of the download, and 18 that read such a key beside another, or with none of their own. All 73,372 stored
  pages were searched, by their own key and by every other key they read or are listed to read: no more were found. One of the 891 keys is read by no page.
- **763 read one record in forty,** taken by GBIF's own record number (`scripts/dev/r382-sample-request.ts`; DOI 10.15468/dl.tmcrj4). A page's other keys are taken from the
  site's own download at the same share.
- **121 read all the records in their native countries** (`scripts/dev/r382-native-request.ts`; DOI 10.15468/dl.3hpgay): the sample held under 1,168 of them in range. Their
  records are cut to the native range, and to the names Kew holds as the plant, before at most 2,000 are drawn, one to a grid cell first. Drawn before the cut, 76 of the 121
  had 1,168 in range; cut first, 105 have. On the 76 the average coldest night differs between the two orders by 1.1 °C at most. The other 16 have no more records to read.
- **Four read all of GBIF's records** (`scripts/dev/r382-four-request.ts`; DOI 10.15468/dl.jfueyy, 488,179 records). The bar counts records, not places: these four reach it in the sample on
  repeats at the same few spots. Cut to the native range and drawn one to a grid cell first, as the 121 are, their grid cells were, on the old page, from the sample and now: *Bursera simaruba*
  434, 297, 1,386; *Dimerandra emarginata* 172, 24, 265; *Encyclia stellata* 23, 7, 24; *Quercus palustris* 617, 169, 1,623.
- **What moved.** On the 869 pages with a figure before and after, the average coldest night by over 2 °C on 713, over 5 °C on 548, over 10 °C on 435. 884 had a climate before, and the
  same 884 after; no page lost its cold figure, and *Dimerandra emarginata* gained one. Counted on a trial build of all 888 on this code, with none held and none left as it was.
- **Only the plant's own names.** Of the 134,724 sampled records under the 18 pages' large names that the lists let in, 36 were filed under names Kew holds as another plant: the list's maker passed over a name that
  another page reads. It is mended, and those three pages' lines with it. The same gap stands in 60 other lines, whose pages are read again in a round of their own.
- **Names that could not be placed.** 2,376 more were under names Kew does not hold, or that could not be matched to it. Over one in twenty of a page's records on four, where they are left out before the draw: *Anchusa arvensis*
  663 of 3,585, *Sanguisorba minor* 941 of 13,837, *Leontodon saxatilis* 153 of 2,908, *Lycopodium annotinum* 301 of 5,333. On the other 14 they are 318, at most 0.8% of a page's, and are read. The page's record says how many there are.
- **What a page says.** The sample's words are the reviewer's. A page of any of the three says "the middle of the recorded places read here", and that its records were not checked
  for notes that say it was planted, on "How we know" and in the sheet.
- **The guard.** A reading by GBIF's search is not written where 15% of its records stand in the wrong region by GBIF's own counts, or where the middle of the open records is 500 km
  from the middle of all. It holds 830 of the 890 old readings. At a quarter it held 741, and 76 of the 149 it let through had moved by over 5 °C; at 15% it lets 60 through, 24 of which had.
  It judges only readings by regions, so none of the new ones. The build names every page it holds and leaves the old page, and a plan stops on it.
- **The guard on places.** A page is held too, whatever it is read from, where its new reading has under three quarters of the grid cells of the one it replaces. A page with no climate before, or one read from areas,
  is no comparison. It holds none of the 888; the nearest is *Ranunculus ficaria*, at 81%. Held means looked at: `--let-through <page ids>` writes a page that was, and the log says so.

Tests: r382a, r382b, r382c, r382d, r382e.
