# Round 317: the source-text counter reads every form of path

17 December 2026. The coordinator's ruling D65.

## Why

r85q-source-text counts the tests that read the app's source for a line of code. A file's count may fall but never rise, and a file not listed may hold none. The counter counted only a path written as a literal. So these went unseen:
- a path in a variable, whether a loop over a list of files or a walk of a folder;
- a `new URL('../../src/…')` path.

Round 311 met it: a test reading three pages' markup through a variable path passed the count, which is exactly the thing the rule exists to stop.

## What changed

- `pathsOf` resolves a `readFileSync` argument to the paths it names:
  - a literal;
  - `new URL('../../src/…')`;
  - a name bound by the same line's (or the line above's) `for (const f of [literals])`;
  - `for (const f of files('src' | 'scripts'))`;
  - a name given a string literal in the file.
- What counts as code is unchanged: a .ts, .svelte, .mjs or .js file under src/ or scripts/, never an about page, or a walk of either folder.
- A path the counter cannot resolve, in an assertion whose expected text reads as code, now FAILS the suite naming its line. The only way past is a mark beside it with its reason: `// source-text: not code, <reason>`. There are five such marks today:
  - r253a-change-check:96: the builder's output in a scratch folder (index-moves.txt).
  - r73h-harness:36: the browser specs under tests/e2e.
  - r79f-about-how:63, 64, 65: PAGE is the about/how page, a written promise.

## The count

- Before: 151. After: 156.
- The five lines below were there all along; the counter was blind to them. Their files' ceilings are set to the count the mended counter finds. That corrects the measure. It does not raise a ceiling to let a new source reading in, which stays ruled out.
- Each of the five is owed to be made behavioural, in a tidy round after 16 January. The round each test came from:

| Line | Reads | Test's round |
|---|---|---|
| r180a-cites-points-sheet:115 | four files for `habitatLatOf(` | 180 |
| r195a-scan:76 | every file of src for an import of jsqr | 195 |
| r213a-registry-days:25 | src/lib/server/growers.ts (by `new URL`) for the day's file name | 213 |
| r69m-corpus:144 | four builder files for the tail build's words | 69 |
| r80x-own-text:65 | five loaders for `ownText(` | 80 |

## Tests

- r85q-source-text gains two kinds of test:
  - Every unresolved read is marked.
  - A test file written for the counter alone, in a scratch folder. Each of the five forms is counted (literal, `new URL`, a `for` over literals, a walk, a const string); an unresolved path is named; a marked one and an about page are not.
- On 3f5bea0e the old counter, run over that same file, counted only the literal (line 2) of the five forms and had no notion of an unresolved path, so the test FAILED (run on 17 December).
- Run: r85q-source-text, r253a, r73h, r79f: 4 files passed.
