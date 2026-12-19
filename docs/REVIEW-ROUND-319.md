# Round 319: the fixture index as a build writes it, and the photograph hosts answered the same in every run

18 to 19 December 2026. The coordinator's D76 (way A, decided 17 December), with the guard GATE-FAILURES owed since 17 December (D85), on one branch with round 332 (D126). Each part has its own commit.

## Part 1: the fixture index, written by the builder

### What was wrong

The fixture's index (fixtures/dossiers/index.json) had been kept by hand since before rounds 87 and 104. Round 311 added its `rd` with a one-field script, scripts/dev/r311-fixture-rd.ts. It held none of the figures a built index holds: `low`, `rec`, `rain`, `yr`, `night`, `group`, `life`. So no served fixture page printed a list's habitat figures, nor the similar-habitat strip's line (round 311's fifth run).

### What changed

- **scripts/dev/r319-fixture-index.ts** writes the index with the builder's own index step:
  - It copies the fixture's pages and its index to a scratch folder.
  - It runs `build-dossiers.ts --fixtures --index` there.
  - It brings back two things: the index, and the change stamp the step writes into each page (`changed`), so the index's `changed` is the page's own.
  - Nothing else the step writes is kept (products, manifest, browse files). The test server reads the index alone.
  - `--check` writes nothing.
- **What the index gained:**
  - `low`, `rec`, `rain`, `yr`, `night`, `group`, `life`, `syn`, `kew`, `changed` and `first`;
  - the thumbnails and credits the photograph rule chooses (Copiapoa cinerea's tile is its 1000, no longer its 900; Welwitschia mirabilis's is 800, no longer 700; both credited CC BY, grower0);
  - Copiapoa humilis's `near` list is the step's: Copiapoa cinerea alone, where it had been Copiapoa cinerea and Welwitschia mirabilis.
- **Hesperocyparis lusitanica's photographs.** Its three fixture photographs repeated Welwitschia mirabilis's ids 800 to 802. The step marks a photograph held by two species' pages and shows it on neither page, which would have left Hesperocyparis with 0 photographs. They are 850 to 852 now, a fixture slip mended in the fixture, not in the rule.
- **The pages.** Each of the five gained only `changed`, and Hesperocyparis its new photograph ids.
- **r319a** holds three things:
  1. The step writes the committed index byte for byte, and writes no page again.
  2. The habitat figures are on the pages with a climate, and on no other.
  3. No photograph is on two fixture pages.

### The tests it moved

The whole Chromium and phone pre-run on 695b8736 (18 December, 21:47 to 22:56 UTC, ten holds): 1,755 passed, 18 failed
in 12 tests, one passed on its retry. Each read:

- **Moved by the index, now proving the held state** (commit 17a94188):
  - r200b 1 and 2: the three habitat filters have ticks and say the 3 species with no figures; an address narrows to the
    two Copiapoas.
  - r202b 1 to 3: the night, care group and life form have ticks; /group counts (8 groups, 4 of 5 in none, cacti and
    succulents 1); an address narrows to Copiapoa cinerea.
  - r250b 1: every ready-made view is counted.
  - r87b 7: the list gives the record lows (two at 4.0 °C) and orders by them.
  - Each one's "not held" case, the test as it was, is held mounted in Chromium beside its round's unit test (the
    coordinator's (B) of 18 December: no coverage loss, and no test code in the served Worker): r200c (r200b 1 and 2),
    r202c (r202b 1 to 3), r250c (r250b 1) and r87b-low-not-held-mounted (r87b 7). Each reads the fixture index without
    the columns (tests/unit/helpers/index-of-before.ts), runs the page's own loader on it (`browseView`, /group's,
    a group's and /views' `load`) and mounts the page's own component with what it returns, so the sentence a reader
    sees is drawn from an index of before. What they do not hold, the server passing a missing column through to the
    component, is the loaders' unit tests' (r200a, r202a, r250a, r87a, r87c). Each spec's comment names its mounted test.
    A page.route could not serve it: the test server bundles the fixture index (dossiers.ts, `import.meta.glob`) and
    the pages render there.
- **Moved by the index, the same proof:**
  - r87u 6: the order line now offers the record low and the night beside A–Z.
  - r87c 2: the rail's first list is now a habitat filter's, so the test reads Native to's list by its heading.
  - r311b 2: one tile on Copiapoa cinerea's page prints a figure, so its strip has its line; the test's own note
    (round 311) foresaw this move.
  - smoke-2 595: Welwitschia's tile photograph is 800, no longer 700 (the photograph rule's choice in the built index).
    The test owns its failure route (it aborts every outside host), so the photograph still fails there as it asserts.
- **Read with a browser, and found real faults** (each a probe of round 332's, on the stand-in and with the photographs
  routed to fail):
  - **r260b-region 1:** Namibia's first plant at 854 px against a 844 px screen, loaded or failed alike. The index's two
    new orders made the phone's order line three lines tall. Mended in round 332 (the order folded under 900 px).
  - **r241b 3, phone:** with the lead photograph loaded, a tap on the photographs pill met the credit's 44 px tap area,
    placed against the whole photograph. A live fault, made its own round: round 336 (pushed 19 December, 187be05c).
  - **r208b 8:** passed on its retry: the letter heading 21 px apart with and without JavaScript. GATE-FAILURES' LATE
    DRAW of round 271, made round 339 by the coordinator.
  - **r87b 7's moved expectation** first read "4.0 °C" with a plain space; the page writes the figure and its unit apart
    by a no-break space (U+00A0). Mended in the same commit; it passed in Chromium, Firefox and WebKit.

## Part 2: the photograph hosts, answered

### What was wrong

GATE-FAILURES' NETWORK cause: r305c in the train's unit run, and r67v V10 in two whole e2e runs, both 17 December. The fixture's photographs are addresses on the real hosts, and the suite's stand-in refused them at once. The refusal still landed before or after the first paint as the run's timing had it. A failed photograph is drawn otherwise than a loaded one, so a test's outcome hung on that timing.

### What changed (the coordinator's condition 1: one place)

**scripts/dev/no-internet.mjs** answers the four photograph hosts with one fixed photograph: img.cultifolio.com, inaturalist-open-data.s3.amazonaws.com, static.inaturalist.org and upload.wikimedia.org.
- **The photograph:** tests/e2e/fixtures/photograph-4x3.jpg, 800 × 600, 4,317 bytes, for every address.
- **https:** answered through the CONNECT tunnel under a certificate the stand-in makes at start. Its key is a throwaway P-256 key, never written to disk. The browsers take it on `ignoreHTTPSErrors: true` in playwright.config.ts.
- **Every other host** is refused at once, as before.
- **A spec's own page.route** answers before the proxy is asked.
- **No spec file changes** for the guard, so no import rule was needed.

Checked by curl:
- photograph hosts, over http and https: 200 and 4,317 bytes;
- another host: refused;
- without accepting the certificate: refused.

r319b passed 14 of 14 in all five projects (18 December, 21:45 UTC):
1. The lead photograph is the stand-in's: a 200 of 4,317 bytes, drawn 4:3, not failed.
2. The same holds in a context a spec makes itself.
3. Another host is refused within 5 s.
4. A spec's routed failure is drawn as failed.

The first run failed tests 1 and 2 in Chromium, Firefox and WebKit, 6 of 14. They asked `naturalWidth` for 800; with `srcset` the browser reports the width scaled by the chosen candidate's density, 736 at 1280 px. The test now reads the shape and the answer's own bytes.

### Condition 2: budgets

- No spec counts transferred image bytes, so the fixed photograph enters no figure.
- r83w weight 1 reads the HTML by `request.get`. Its tests 2 and 3 answer photographs with their own pixel.
- r208b counts requests for code chunks, not bytes.
- **BUDGET_SPECS:** r62a-interface, r63v-first-screen, r67h-budget, r67h-offline, r80u-offline, r81u-offline, r85u-plants-cls and r156b-first-screen. None counts image bytes.
  - r80u-offline counts the worker's install, from its own origin; outside hosts never pass its proxy.
  - r156b now measures with the photograph loaded, into the box the page already held.
- No ceiling was touched.

### Condition 3: failure paths

Every spec that asserts a failed or missing photograph owns its failure route. None asserted it without one.

- **smoke-2,** "removing asks twice; a species photograph that fails to load…", routed its failure at line 268 but ran with the service worker on. In WebKit the worker sends photographs past `page.route` (smoke-2's own note, round 65).
  - Before this round those photographs reached the stand-in and failed anyway; now they would load.
  - It now runs under `serviceWorkers: 'block'`, in a describe of its own, as the file's other outside-host tests do.
  - This was the one silent loss found.
- **r309e:** its four failing-late tests route each photograph held, then 404 (line 54); its pair test routes 404 for one address (line 92). Both unaffected.
- **r320a:** both tests route the lead held, then 404 (line 42). Unaffected.
- **The others with their own failure routes,** all blocking the worker:
  - r271b 7 and 8;
  - r316a 6;
  - r81u-a11y 5;
  - r80u-layout 11;
  - r85m 3;
  - r86w 4;
  - r87p 5;
  - r67p P7;
  - r82u 14;
  - r63fv front 2;
  - r67h-engines 2;
  - smoke-2 589;
  - r214d 1;
  - r319b 4.
- **smoke-3 1171** routes a photograph that never answers. Its box is held and it reads attributes only, so the bypass is harmless.

### Condition 4: what the specs that read photographs now prove

- **Unrouted specs whose assertions hold either way,** now on the loaded branch:
  - r186b 5 (the hero's width);
  - r85u-frame W8 (a photograph or its placeholder);
  - smoke-3 1233 (each tile loaded or its placeholder, the row within 4 px);
  - r61w phone 54;
  - r156b 1, 1b and 2;
  - r206b 3 and 5;
  - r87pd 4;
  - r62a 61-5.
- **The stand-in's 800 × 600 is landscape,** so the lead never takes `.tall`. No spec reads `.tall`, and no spec proves the upright path, which is as before.
- **Natural size, currentSrc, srcset and the q80 address:** every spec but r319b answers with its own route or reads the grower's own photographs. So none of them now proves anything about the stand-in's photograph:
  - r62bw:27;
  - r62w:84;
  - r76p:41 and strip 2;
  - r63fv:24;
  - r309e:96;
  - r82u:304;
  - r87p:105;
  - r64w:90;
  - smoke-1:364;
  - r208b 3:152;
  - r86m 2 and 2b;
  - smoke-2:640.

### Condition 5: replaced

Condition 5 asked for the whole suite in all five projects on the PC. The coordinator withdrew it as worded on 19 December
and replaced it with the following. The whole suite runs in Chromium and the phone. In Firefox, WebKit and the iPhone in
WebKit, the new and changed specs and the specs of the pages the two rounds touch run, plus smoke-1 to smoke-4. Round 319
changes the harness every spec runs through (the no-internet stand-in and the photograph guard), and the smoke specs
cover every page type, so a harness fault shows there first. GitHub's full gate is then the five-engine whole run.

## Checks

Round 319's and round 332's commits, together on 187be05c (D126), were checked as one. The counts are in round 332's
record, "Checks".
- **Chromium and the phone, the whole suite:** 1,885 passed and 3 failed, in 2 tests, neither of them round 319's:
  - r208b 8, the LATE DRAW made round 339;
  - r87p 3, round 332's reader line out of order, mended.
- **Firefox, WebKit and the iPhone in WebKit:** smoke-1 to smoke-4 and the changed and touched specs, under the
  stand-in: 666 passed, and 3 failed, all of them that same r87p 3. No harness fault showed, and nothing passed on its
  retry.
- **r319a and r319b:** r319b passed 14 of 14 in all five projects on 18 December. Both passed again in the runs above.
- **The first push (19 December, refused at 10:42 UTC) was refused by the hook's unit suite:** r63c's stamp test
  read Copiapoa cinerea's fixture page as unstamped, and the builder's index step now stamps every fixture page
  (`changed`). Its helper now drops the stamp, so every test in the file starts from the page as it was. Passed on main
  and failed on the branch before the mend; folded into this round's fixture-index commit.
- **The mounted "not held" tests:** r200c, r202c, r250c and r87b-low-not-held-mounted run in the unit suite, which the
  push hook runs.
