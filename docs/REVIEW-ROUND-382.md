# Round 382: the 888 most recorded species, read again from two downloads of their own

GBIF holds over 100,000 records under one of these species' keys, too many for the site's own download, so their pages were read through its search: 300 records for the
species and 300 in each of up to five regions, whatever each held. The reviewer's replies 91, 92, 96 and 98.

- **Which pages.** 870 whose own GBIF key is one of 891 left out of the download, and 18 that read such a key beside another, or with none of their own. All 73,372 stored
  pages were searched, by their own key and by every other key they read or are listed to read: no more were found. One of the 891 keys is read by no page.
- **767 read one record in forty,** taken by GBIF's own record number (`scripts/dev/r382-sample-request.ts`; DOI 10.15468/dl.tmcrj4). A page's other keys are taken from the
  site's own download at the same share.
- **121 read all the records in their native countries** (`scripts/dev/r382-native-request.ts`; DOI 10.15468/dl.3hpgay): the sample held under 1,168 of them in range. Their
  records are cut to the native range, and to the names Kew holds as the plant, before at most 2,000 are drawn, one to a grid cell first. Drawn before the cut, 76 of the 121
  had 1,168 in range; cut first, 105 have. On the 76 the average coldest night differs between the two orders by 1.1 °C at most. The other 16 have no more records to read.
- **What moved.** On the 868 pages with a figure before and after, the average coldest night by over 2 °C on 712, over 5 °C on 548, over 10 °C on 435. 884 had a
  climate before, and the same number after. No page lost its climate. *Encyclia stellata* lost
  its cold figure: the weather cell at its new place stands 1,009 m above it, over the 1,000 m the height correction allows, and the page says so. Counted on a trial build of all
  888 on this code, with none held and none left as it was.
- **Places, not records.** The bar counts records, and four sampled pages reach it on one plot's repeats while resting on fewer grid cells than before: *Dimerandra emarginata* 172 to 24,
  *Encyclia stellata* 23 to 7, *Quercus palustris* 617 to 169, *Bursera simaruba* 434 to 297. On the two orchids one dataset holds 99% of the sample. Put to the reviewer before they go up.
- **Only the plant's own names.** Of the 134,724 sampled records under the 18 pages' large names that the lists let in, 36 were filed under names Kew holds as another plant: the list's maker passed over a name that
  another page reads. It is mended, and those three pages' lines with it. The same gap stands in 60 other lines until the lists are made again.
- **What a page says.** The sample's words are the reviewer's. A page of either download says "the middle of the recorded places read here", and that its records were not checked
  for notes that say it was planted, on "How we know" and in the sheet.
- **The guard.** A reading by GBIF's search is not written where 15% of its records stand in the wrong region by GBIF's own counts, or where the middle of the open records is 500 km
  from the middle of all. It holds 830 of the 890 old readings. At a quarter it held 741, and 76 of the 149 it let through had moved by over 5 °C; at 15% it lets 60 through, 24 of which had.
  It judges only readings by regions, so none of the new ones. The build names every page it holds and leaves the old page, and a plan stops on it.

Tests: r382a, r382b, r382c, r382d.
