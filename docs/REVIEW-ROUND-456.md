# Round 456

- **A picture from a paper, read aloud.** Where the paper names no photographer the picture's text read "photograph From a paper by …". It reads "photograph from a paper by …" now, on the species page and in Compare, by one function (`photoAlt`). The reviewer's, reading round 454 live, 31 December 2026.
- **The published file's LICENSE.md** names open-access papers among the photographs' sources, and the field that names the paper and the figure (rule 1). Before January's version.
- **The published file is written one species at a time** (`scripts/zip-out.ts`). A trial of January's on 31 December stopped: 78,236 species held together passed 9 GB of memory.
- **It says how many files it holds.** A zip's ordinary end record counts to 65,535. December's holds 73,379 files and says 7,843, which some programs may read as damage; every file is in it. The large-archive records (ZIP64) are written now.
- **Tests:** r456a (3); r456b (3), the zip read back by the site's own reader and by its records; r454b reads the picture's text on the mounted page.
