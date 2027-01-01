# Round 459: why some plants stay rounded, said wherever it is claimed

From the reviewer's reading of round 457 live (1 January 2027).

- /about/how said that a plant with four places or more is shown exactly unless CITES lists it or a source says it is taken illegally from the wild. 17 plants are kept rounded for a third reason: CITES lists their genus for other populations, and it is not settled that no record of theirs stands there. Said there now, and in the read-me of the published dataset.
- **The check of the published file did not read those 17.** `scripts/dev/r375-zip-check.py` took a page's reason from the CITES line, few wild places and the hand list. Given a trial file of the 17 with their places as fine as stored, it looked at none of them; it reads all 17 now and fails on each. The export itself rounded them already, by the site's own rule.

tests/unit/r419a and r433c read the new sentence.
