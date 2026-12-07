# Round 216: no spec reads the page before it has started (7 December 2026)

The coordinator's decision on 7 December, after round 214's backlog: r214a's scan counted a goto followed by a tap, not by
a read. smoke-4:133 showed the gap. It went to each of nine routes, saw the tab bar visible, and read "#tabbar a" named
Today before the page had started. Round 214's fallback `<details>` in the tab bar holds the early menu, so Today was
there twice. This round extends the guard to reads, fixes the real places and marks the deliberate ones.

## The rule

- A read that does not retry reads whatever is there when it runs: `textContent`, `innerText`, `inputValue`,
  `getAttribute`, `boundingBox`, `isVisible` and its kin, `allTextContents`, `evaluate`, `$eval`, `screenshot`,
  `count()`. After a goto, the test waits with `ready(page)` before any of them.
- A wait is `ready(…)`, its mark `data-ready`, or another mark the app sets on `<html>` once it has started
  (`html[data-collection…]`, `html[data-worker…]`).
- `expect(locator).toHave…` retries, but it is not a wait for the start. The coordinator's brief counted it as one;
  smoke-4:133 is the case against it: `expect(#tabbar).toBeVisible()` passed on the server's tab bar, before the start.
  Counting assertions as waits, the scan finds 20 places; counting only the start, 45, then 42 with the app's marks.
  All 42 were dealt with, and one the scan cannot see (r73p front 2, below), in this round, so there is no baseline.
- A goto may be marked: `// the server's HTML, on purpose: <why>` for a read of what the server sent (a meta tag, the
  canonical link, the structured data, a preload's address), and `// before the start, on purpose: <why>` for a page
  that never starts.

## What was done

- `ready(page)` after the goto at 33 places in 13 files:
  - smoke-3: 13, among them a helper's goto inside an `if` (`syncNow`, now braced);
  - smoke-2: 6; smoke-1: 3; smoke-4: 2;
  - one each in r208b, r62a, r73p-first-visit, r73p-front, r75g, r83w, r84e, r85u and r87pd.
  - r85u (fonts held, the CPU slowed) and r87pd (a photograph held, `domcontentloaded`) keep their goto's options and
    then wait: the start needs neither the fonts nor the photograph.
- Marked as the server's HTML, 6: r188b's canonical link and its structured data; r82o's content-security meta;
  smoke-3's lead photograph's address against the preload and two description metas.
- Marked as before the start, 3: r87u 1, whose scripts are refused on purpose so the page stays as the server drew it.
- Marked as JavaScript off, 1: r73p front 2, whose context a helper makes without JavaScript (`phone(…, false)`), which
  the scan cannot see. It was given a wait first and timed out in two engines.
- r214a (`tests/unit/r214a-ready-guard.test.ts`):
  - `unready(src, 'read')` beside the taps' scan;
  - part 3 has six cases (smoke-4:133's shape among them) and every spec held to none;
  - the wait now includes the app's `<html>` marks;
  - the marks are named in the scan.
  - On c56b2232: 3 FAILED in 16 files.

## Runs

The 16 changed specs in chromium, phone, webkit, phone-webkit and firefox with no retry (PW_WORKERS 2, WebKit and
Firefox 1): 593 passed, 8 failed, 2 skipped (27.8 min).
- r73p 1 in all five engines: the wait named `page` after `grower.page.goto`, a slip of the edit. It now waits on
  `grower.page`.
- r73p front 2 in chromium and firefox: JavaScript off through a helper, so the page never starts. Marked, not waited.
  The first fix of it also took front 3's wait away (the same line); front 3 failed once in chromium, and its wait is
  back.
- r85u A16f at 375 px (phone): CLS 0.0237 against 0.01, a shift of the rows (0.0195), once. Alone six times 6 of 6,
  each 0.0042, the same as before this round: LOAD.
  - The one sighting, recorded as the coordinator asks (7 December): at 375 px only, under five engines' load, the
    rows (`UL.rows`) shifted 0.0195 beside the usual 0.0042 of the search icon and the switch. If a gate meets it again,
    it is a real LATE DRAW to chase, not load.
Then: r73p-first-visit and r73p-front in the five engines 19 passed, then r73p-front 9 of 9; r85u 375 six of six;
r214a 487 of 487.
