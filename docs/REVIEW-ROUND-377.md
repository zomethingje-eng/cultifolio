# Round 377: Appendix III and undecided listings rounded too, and a test over the repository (23 December 2026)

After the reviewer's replies 94 and 95.

- **Who is rounded.** A plant in CITES Appendix III, and one whose listing is not decided, has its positions rounded to a tenth of a degree as those in Appendix I and II have
  (`roundedFor`, `src/lib/core/cites-points.ts`): 1,149 pages more, 108 of them Conophytum and 696 Euphorbia. "Not asked" rounds nothing.
- **The page says which case it is** (`roundedWords`); /about/how and /about/formats give the rule.
- **"Listed in Appendix II at least".** A cactus whose genus the Appendices draw narrower than Kew does is listed on either reading, by its family. 16 Pelecyphora say so, where
  they said "Not decided". The other 306 undecided pages have no wider listing that covers them.
- **The repository is held to the rule** (`tests/unit/r377a-no-fine-listed.test.ts`): no file in it gives such a plant's position more finely. A failure names the file and the line, never the position.
- **The deposit's file** is read back by `scripts/dev/r375-zip-check.py`, which reads the listing and the fine positions from the stored pages and prints counts only. On the file of
  24 December: 9,521 listed or undecided, none finer than a tenth.

Tests: r178a, r180a, r377a, r87k.
