# Round 328: a probe of the front page in a real Safari while its photographs are pending

19 December 2026. Session 1's plan, taken by the coordinator; the branch stands on main 59f51fc7. Nothing a reader sees
changes, so there is no /changes line.

## Why

Found on 18 December while round 309 was being mended. In Playwright's WebKit (its Windows build), at 1280 × 900 the
front page:

- painted nothing;
- ran no animation frame;
- answered no scroll;
- could not be screenshotted

for as long as its four photographs above the fold were held. Its first paint came 11.1 s after a 10 s hold. At 390 px,
and in Chromium at both widths, frames ran. Main and round 309 behaved alike.

The coordinator decided (18 December) that round 328 reads it in GitHub's Linux WebKit and, if possible, in a real Safari.
If it holds there, the front page's first paint must stop waiting on the photographs, held by a WebKit paint test at
1280. This is to be done before first readers (16 January 2027).

The reviewer named GitHub's macOS runners as the way to reach a real Safari (reply 38, 5). Reply 45 asked that the same
probe time /growers in Safari, from its start to the collection's open: round 318's 1,000 ms ceiling rests on 280 ms,
read in Playwright's WebKit.

## What the round adds

Nothing the site serves changes. Three files, and this record:

- **`.github/workflows/safari-probe.yml`**: two jobs, started by hand only (`workflow_dispatch`, with a choice of both,
  `safari` or `linux-webkit`). There is no push or pull_request trigger, so no gate, branch or deploy waits on it.
  - Standard runners only. The repository is public, so this costs nothing.
  - No secret is read, nothing is written to the site, its storage or the repository, and there is no artifact. Every
    reading goes to the log and the run's summary (the coordinator, 19 December). If C below calls for the page's mend,
    the reviewer's pictures come from the PC's WebKit as usual.
  - **`safari`** (`macos-latest`) builds the site and starts the gate's own test server (the fixture corpus, offline, on
    127.0.0.1:4173), enables `safaridriver`, and runs the probe. A last step takes away the probe's pf rules whatever
    happened.
  - **`linux-webkit`** (`ubuntu-latest`) runs r328p in Playwright's WebKit with `R328_PROBE=1`, and copies its lines to
    the summary.
- **`scripts/dev/safari-probe.mjs`**: real Safari over W3C WebDriver, spoken with `fetch` (Node's built-ins only; no
  package, and package.json untouched).
  - **The hold.** Real Safari has no request routing, so the probe holds the photographs' host (img.cultifolio.com) with
    pf, on the runner only, in its own anchor (com.apple/r328):
    - **slowed:** a dummynet pipe delays every packet to the host's addresses by 8 s;
    - **stalled:** every packet to them is dropped, and the rule is lifted after 30 s. This shows whether WebKit gives up
      waiting on its own.

    Each hold is checked first with a plain request from the runner.
  - **What it reads,** at 1280 × 900 and 390 × 844, under each hold and under none:
    - how long each WebDriver command takes to come back;
    - screenshots at about 1, 3 and 6 s: whether each comes back, and in how long. No image is kept;
    - first-contentful-paint;
    - animation frames, counted from the first read;
    - each photograph's state and resource timing. A transfer of 0 bytes is the cache, and such a hold is not a reading.

    It asks for `pageLoadStrategy: 'none'`, so that navigate answers at once. If Safari refuses that, the summary says so
    and navigate waits for the load event.
  - **Then /growers.** One plant is written as the tests write one (the vault's write contract). After a visit to /plants
    writes the device's hints, /growers is opened ten times in a same-origin frame. Each time is taken from the frame's
    own start to `html[data-collection=open]`, to about 4 ms.
- **`tests/e2e/r328p-held-photographs.spec.ts`**: the PC's probe as a spec.
  - The photographs are held by a route, then refused (404): 10 s at 1280 and at 390, and 30 s at 1280.
  - Frames are counted from the page's first script. Screenshots at 1, 3 and 6 s, with a 3 s limit each; then
    first-contentful-paint.
  - It asserts nothing about the page. Each reading is printed as one line beginning "r328p ".
  - **It skips itself unless `R328_PROBE` is set,** which only safari-probe.yml sets. The gate names no grep and the config
    has no tag that would leave it out, so the skip is the file's own, with its reason.

## What the readings decide (C)

- **Safari paints with the photographs pending:** what D112 found is Playwright's Windows WebKit alone. A GATE-FAILURES
  note follows, so that a test needing a frame on / at 1280 in WebKit holds no photograph. No page change.
- **Safari holds its paint too:** the mend is the page's. The first paint must not wait on the photographs: for example
  the hero's text first, or boxes drawn so that WebKit counts the screen as drawn. Held by a WebKit paint test at 1280,
  with pictures for the reviewer.
- **Linux WebKit and Windows WebKit disagree:** the gate's runner is Linux, so its WebKit decides the tests, and the
  record says so.
- **The /growers times:** set against the 1,000 ms ceiling. Any open over it goes to the reviewer.

## Before it runs

- **The owner's yes** (asked by the coordinator, 19 December). The macOS job runs sudo pf and dummynet rules on GitHub's
  runner only.
- **Where it can be run from.** A `workflow_dispatch` job can be started only once its file is on main, and only by the
  owner in GitHub's Actions tab: no session holds a write token. So the files ride a train first, and the owner presses
  Run after its deploy.
- **What is not known:**
  - whether `safaridriver` on the hosted image needs more than `--enable`;
  - whether the dummynet delay holds a TLS connection as a slow host does. The stalled hold is the surer of the two.

  If Safari cannot be driven there, the fallback is the owner's own Mac, with the same script and the Network Link
  Conditioner.

## Checks (on the PC, under the lease)

On round-328's tree (59f51fc7 plus these files), built, in one hold under the lease that ended at 16:31 UTC on
19 December 2026:

- **As the gate runs it** (no `R328_PROBE`): r328p in Chromium, phone, WebKit and Firefox is 9 skipped, none run. That is
  three tests in each desktop project; it is not tagged for the phone projects.
- **As the probe** (`R328_PROBE=1`, Playwright's WebKit on the PC, Windows), it reproduces D112:
  - **1280 px, held 10 s:** no first paint and no frame at 4.1 and 7.2 s, and the screenshots failed at their 3 s limit.
    First-contentful-paint came at 10.1 s, once the photographs were refused, with 300 frames by 15 s.
  - **1280 px, held 30 s:** no first paint and no frame through 10.3 s. First-contentful-paint came at 30.1 s. WebKit has
    no timeout of its own under 30 s.
  - **390 px, held 10 s:** first-contentful-paint at 0.37 s, with frames running throughout (201 by 4 s). The screenshots
    still failed at their 3 s limit while the photographs were held: Playwright's WebKit screenshot waits on more than the
    paint.
- **The probe script** parses (`node --check`). It needs Safari, so it was not run on the PC.
- **The workflow** has `workflow_dispatch` as its only trigger. It has no upload step and reads no secret. No YAML parser is
  installed on the PC, so it was read by eye, top-level keys and indents; GitHub reads it when it reaches main.
- **svelte-check:** 0 errors (6 warnings, as on main).
- **The house rules:** r85*, r74, r69p, r109a, r63h, r67h, r267a, r306a, r87p, r87rec and r102b: 56 files, 754 passed,
  1 skipped.
- **The unit tests that read every spec, workflow or dev script:** 11 files. r214a 3 (a read before ready) first failed
  on r328p's goto. The probe reads the page before it has started on purpose, so its goto is marked as the rule asks.
  After that: 11 files, 673 passed.

## The run (19 December 2026)

Run 50529738832 on c73c5249 (main after train 1220c), started by the owner, 19:27 to 19:52 UTC (14:27 to 14:52 Eastern). Both jobs succeeded.

### B: GitHub's Linux WebKit (Playwright), read from the job's log

- **1280 px, photographs held 10 s:** no frame and no paint while held. The screenshots at 1, 3 and 6 s timed out at their 3 s limit. First-contentful-paint came at 10.1 s, once the hold ended, with 227 frames by the end.
- **1280 px, held 30 s:** no frame before; first-contentful-paint at 30.1 s.
- **390 px, held 10 s:** first-contentful-paint at 0.6 s, with frames running throughout (186 by 4 s). The screenshots still timed out, as on the PC: Playwright's WebKit screenshot waits on more than the paint.

Linux agrees with Windows, so the gate's WebKit holds its paint too.

### A: real Safari (macOS)

The probe wrote its readings to the job's summary alone. GitHub's API serves no summary, and a signed-out page shows neither the summary nor the log, so the owner pasted the summary. The coordinator's reading of the paste is in ux-handoff\reports\2026-12-19-r328-safari-summary.md:

| Width, hold | first-contentful-paint | the photographs answered |
|---|---:|---|
| 1280, none | 635 ms | 27 to 64 ms |
| 1280, slowed (8 s a packet) | 24,904 ms | at 24.2 and 24.5 s |
| 1280, stalled (dropped, lifted at 30 s) | only after the lift; WebDriver calls hung 145 to 303 s | not within the read |
| 390, none | 650 ms | 135 to 185 ms |
| 390, slowed | 1,259 ms | not yet at 6 s |
| 390, stalled | 845 ms | after the lift |

- At 1280, real Safari's first paint waits for the photographs, in both holds. At 390 it paints in about a second whatever the hold. This is what WebKit did on Windows and on Linux.
- The frame counter read null in every Safari reading.
- The /growers timing (reply 45) did not run: "404 no such window" at its first script, after the stalled hold had hung the driver. Round 318's 1,000 ms ceiling still rests on Playwright's WebKit alone.

### What C decides

Safari holds its paint too, so **the mend is the page's**: at desktop width, the first paint must not wait on the photographs. That is its own round, 345, before 16 January:
- first, find the cause: the photograph boxes, a font, or the layout waiting on image sizes;
- then the mend, held by a WebKit paint test at 1280 (first-contentful-paint under 2 s with the photographs held 10 s);
- before and after pictures for the reviewer.
Linux and Windows WebKit agree, so the gate can hold the paint test.

### The probe, mended for its next run (this commit, on round-344)

- **The readings go to the log as well** (`| tee -a "$GITHUB_STEP_SUMMARY"`, with `pipefail`), so the API can read a run.
- **The frame counter keeps its count on `<html>`** (data-r328-frames, data-r328-last, data-r328-from), not on `window`, and every state read starts it if the document has none. A global set by a script is not seen by a later one if the first script ran on the document the navigation replaced (the 'none' strategy answers before the commit), or in another script world than the page's. Checked in a browser for one counter across reads. rAF itself could not be counted there, because the browser pane was hidden.
- **/growers runs first**, on a fresh Safari, with the normal load strategy. It makes the first window current before its first script and prints each step's answer or error, so a failure names its step.
- `node --check` passes. The probe needs Safari, so it was not run on the PC. The next run is the owner's to start.
