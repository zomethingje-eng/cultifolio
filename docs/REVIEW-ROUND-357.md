# Round 357: the new GBIF files read, and a trial of 500 pages

Parts 1 and 2 (the pass over the records' notes, for queued species and in parts) are in their commits' messages.

## Part 3: iNaturalist's photographs, and a download that leaves them out

A trial built 500 live pages from the new files. 303 of them hold iNaturalist photographs that came through GBIF's search
(species added since October), and the images' download was asked without iNaturalist's dataset. The builder replaced a
page's whole GBIF set with the file's, so all 5,176 of those photographs went, and 39 pages had none left. A file that
leaves a dataset out now replaces nothing of it: those photographs stay, before the file's own, 24 of GBIF's in all
(`gbifPhotosFromFile`; the loader carries the download's own `inat` mark, through the bulk cache too), and the page's
record says how many were kept and why. Test r357c. The same trial, asked offline of everything, left 26 pages pending
whose records GBIF's search answers: the pass over the corpus runs with `--offline-ask=power,gbif`.
