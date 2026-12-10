# Round 249: the sources list's details join their units (10 December 2026)

Rounds 247 and 248 went live as version 60441fcd. Read on the live copiapoa-cinerea after it: 80 figures joined to
their units; 6 plain. One is the hardiness tile's large figure (a plain space on purpose, round 246); four are in the
page's data, not drawn; one is drawn: the list of sources at the foot of the page prints the daily extremes' stored
detail, "lapse-corrected -109 m at 6.5 °C/km", as the builder wrote it.

- src/lib/ui/ref/src-words.ts: `unitJoin`, a stored line's figures joined to their units and nothing else (srcWords
  also puts separators in counts, which the sources list does not).
- src/lib/ui/Provenance.svelte: each source's detail passes through it.

Test: tests/unit/r249a-sources-units.test.ts renders the sources list with the live page's stored detail. On df83d55d:
FAILED (no unitJoin; "6.5 °C/km" with the plain space).

## Gate a: stopped (three tap targets inside growers' reports)

Gate a stopped at 12:28 UTC with r247b failing in the phone and WebKit phone projects on /species/copiapoa-cinerea and
/genus/copiapoa: the posting specs that ran before it had left reports there, and three targets drawn only with reports
were under 44 px: "Helpful" (87x34), the growers' chip in the species' line ("3 reports ›", 78x30) and a genus page's
species link under its reports line (108x29). Round 247's gate never drew them (its order put r247b before the posts).
Each takes `.hit` now (Helpful.svelte, the species page's #growers-chip, GenusReports.svelte). Checked in one run: a
temporary spec posted five reports on Copiapoa cinerea, and r247b, with a temporary count, measured the species page
with three Helpful buttons and the chip and the genus page with its link, in both phone engines: 11 passed. The
temporary files are gone; r247b is unchanged and now passes with reports or without. Site code changed, so the full
gate runs again.

## Gate b: ran to its end, one real failure (two tap areas met)

Gate b ran to its end: 3,775 passed. r81u phone 5 failed both tries in both phone projects: in landscape (750 x 342)
the species' line wraps, and the growers' chip's new area (`.hit`, 44 px) reached up over a "You grow" plant number, so
a finger 18 px under the number pressed "#s-growers". The plant numbers' links take `z-index: 1` in the coarse block,
so where the two areas meet the number keeps its own, as r81u asks; the chip keeps its area everywhere else. After it:
r81u and r247b in both phone projects, 20 passed. Site code changed, so gate c is a full gate.

r82u 14 in desktop WebKit timed out on its first try (its poll that every heading photograph is complete, line 281) and
passed on its retry; under the rule of 9 December it ran 20 times in WebKit, two at once: 20 of 20. A first sighting as
a retry-pass (round 206's was a fault in the page, fixed then), logged in docs/GATE-FAILURES.md.

## Gate c: clean

Gate c ran to its end on 10 December 2026: 3,778 passed, every test first time in every engine; the deploy may go
ahead.
