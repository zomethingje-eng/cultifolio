# Round 217: citable, and able to outlive its owner

The review hand-off's round 83 (findings 83.1 to 83.4), built on track A on 5 December 2026, on main at aa8ce09.
Round 215 was the gate's (5bfc165, a78a0f5), so this is 217.

## What was found

- **83.1, the citation:** `/about/data` cites the reference by a corpus id that changes every day, and no versioned copy
  with a DOI exists. The export (`npm run export`) put the derived figures under CC BY 4.0 in its `LICENSE.md`, though
  they rest partly on GBIF records under CC BY-NC. The hand-off's rule check: nothing is released under a licence until
  the owner's written answer is in the repository. Do not deposit.
- **83.2, the way in:** no architecture page; a README of long paragraphs whose layout list named 8 of 20 folders under
  `src/lib`; `docs/DEPLOY.md` 2,451 lines with no short checklist.
- **83.3, NOTICE:** it said the scripts are MIT "so that the corpus build can be reused without AGPL obligations", but
  the build imports AGPL modules under `src/`.
- **83.4, SECURITY.md:** it said the collection is kept unencrypted on the device, but since round 99 Settings offers
  to encrypt it.

## What was done

- **`docs/ARCHITECTURE.md`** (about two pages): a species page from sources to screen, the collection's log, fold and
  vault, sync and backup, From growers, where the rest lives, the round numbers and the seven rules, and how to build a
  few species end to end. Every path it names is checked to be there (r217a 1).
- **`docs/METHOD.md`** (about two pages): what a record is, how a cell is chosen, what the percentiles are, the cold
  figures, and what is left out, in the words of `/about/how`, which it says is right where they differ.
- **README** cut from 60 long-paragraph lines to a short page: what it is, how to run it, where to read more. Its
  sentence (r198a), its "anyone who grows plants at home" sentence (r74) and no owner's name (r196a) kept.
- **`docs/DEPLOY-CHECKLIST.md`** (about 100 lines): once, every release, every day, the Worker's settings, and what to do
  if something is wrong. `docs/DEPLOY.md` stays whole as the reference and says so in its first lines, because the
  scripts print its section numbers ("DEPLOY.md section 5", section 6) and four tests read it. Moving it would have
  changed messages in `corpus-step.mjs`, `deploy-versions.mjs` and others for no reader's gain.
- **NOTICE** now says the scripts' own files are MIT, that most of them, the corpus build among them, import modules
  under `src/`, which are AGPL, and so running the build runs AGPL code. This is the hand-off's third option, the one
  that needs no relicensing. The first option (offering those modules under MIT too) is the owner's to choose.
- **SECURITY.md** now gives both states, in `/about/how#sealed`'s words: unencrypted by default (the lock a screen, and
  reading the storage out of scope); with "Encrypt the collection on this device" on, the encrypted parts, what stays in
  the clear by design, and that a short passcode found offline is out of scope; a backup is not encrypted in either.
- **The licence question, held open (rule 4):**
  - The export's `LICENSE.md` states no licence for the derived figures until the owner's written answer is in the
    repository, and says why. Each source's part keeps its own licence as before.
  - `npm run export -- --licence <SPDX> --answer <file>` states one only when the answer file is there; it refuses
    otherwise (`derivedTermsFrom`).
  - The bundle gains a `CITATION.cff` for the dataset, with a licence only once decided.
  - `/about/data`'s sentence, which said the export puts the derived figures under CC BY 4.0, now says it states none
    yet and why (rule 5).
  - `docs/DEPOSIT.md` holds the owner's question and the steps for after the answer.
  - Nothing was deposited.
- **`CITATION.cff`** at the top cites the software (AGPL-3.0-only, as package.json says). Its author is "Cultifolio", not
  the owner's name, since the site names him by initials alone (round 196); the owner may add his name.
- **/changes** entry 217 (the data page's sentence is what a reader sees change).

## Not done, and why

- The deposit itself, the DOIs on `/about/data` and in "Cite this page": they wait on the owner's answer.
- Comments that name rounds are not rewritten in bulk (83.2's fix 4 says not to). Commit subjects stay in the house
  style, which is the owner's.
- A linter, a formatter, an `.editorconfig`, an `engines` field or an `.nvmrc` (83.2's seen): package.json is the
  owner's, and the others change no behaviour. Left for the owner.

## For the owner

1. **The licence question** in `docs/DEPOSIT.md`: may figures derived partly from CC BY-NC records be released under an
   open licence, or should a deposited copy be rebuilt without them? Your written answer, committed, is what lets the
   export state a licence and a deposit go ahead.
2. **NOTICE:** keep the true sentence as now, or offer the imported modules under MIT too (an SPDX line in each).
3. **CITATION.cff's author:** "Cultifolio" now; your name if you want it there.

## Tests

- `tests/unit/r217a-outlive.test.ts`: the documents are there and short, every path they name is there, NOTICE and
  SECURITY.md are true of the code (the lock's rounds and the shortest passcode imported, not copied), the export
  states no licence without an answer file and does with one, the command line refuses a licence without one,
  `/about/data` says so, and CITATION.cff cites the software under package.json's licence.
- Moved: `tests/unit/export.test.ts` (the bundle's files now include `CITATION.cff`), `tests/unit/r62w-words.test.ts`
  (the SYNC_OPEN sentence is read in the checklist and the map of the review files in ARCHITECTURE.md, where they now
  are).

## Runs

- r217a: 11 of 11. On aa8ce09, in a worktree made for it, 11 of 11 FAILED.
- The tests that read the changed documents (export, r62w, r74-growers, r80o, r84a, r85a, r85q source-text, r87p,
  r195a, r196a, r198a, with r217a): 158 of 158.
- svelte-check: 0 errors in 2,265 files (two warnings, older, on the plant page's separators).
- The whole unit suite: 7,299 passed and 12 skipped; one failed, r83p, because track-a's node_modules predated main's
  package round (wrangler 4.155.0 against the lock's 4.171.0, undici 7.30.1 against 7.30.2). After `npm ci`: r83p 3 of
  3, esbuild 0.28.2, wrangler 4.171.0 and workerd 1.20261201.1 load. `npm ci` held back esbuild's and workerd's install
  scripts (npm's allowScripts); both run without them.
- The browser files that draw /changes and the about pages (r87p-pages, r87rec-changes, r198b-finding) in Chromium, no
  retry: 14 of 14. No other engine was run: the change is to documents, one sentence of /about/data and one /changes
  entry, and the PC was kept clear for the daily run.
