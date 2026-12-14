# UX-3 round 110, item B: what a page costs to load (14 December 2026, 00:38 UTC)

A measurement. Nothing is changed on its strength; the owner decides.

## How it was measured

- **The load:** a cold load of each page in Chromium 153 (a new browser context, nothing cached), against
  https://cultifolio.com as live (round 260, version a6f330b1).
- **The bytes:** as transferred, each response's encoded body and its headers (Playwright's `request.sizes()`).
- **When:** counted after the network went quiet, plus 3 s.
- **The script:** scripts/dev/r110b-page-cost.mjs (run it again with `--page /species/<slug>`).
- **The phone:** 390 × 844, as a touch phone.
- **The desktop:** 1280 × 800.

## The table

Each cell is the number of requests, then KB transferred.

| Page | Width | Requests | KB in all | The page | Script | Styles | Fonts | Photographs | Data |
|---|---|---:|---:|---|---|---|---|---|---|
| / | phone | 102 | 804 | 1, 27.5 | 90, 273.5 | 2, 18.0 | 2, 155.9 | 7, 329.0 | 0 |
| / | desktop | 103 | 816 | 1, 27.5 | 90, 273.6 | 2, 17.9 | 3, 167.6 | 7, 329.1 | 0 |
| /species/acer-palmatum | phone | 120 | 704 | 1, 64.6 | 111, 391.1 | 3, 29.6 | 3, 184.0 | 1, 34.5 | 1, 0.3 |
| /species/acer-palmatum | desktop | 150 | 2,458 | 1, 64.7 | 111, 391.7 | 3, 29.6 | 4, 195.9 | 30, 1,775.8 | 1, 0.3 |

- **Hosts:** cultifolio.com and img.cultifolio.com only.
- **Cookies:** none set.
- **Failures:** no request failed.

## The five largest scripts

As transferred; each script's role is read from its contents.

| Script | KB | What it is | Loaded on |
|---|---:|---|---|
| nodes/69.CgnFVo_y.js | 103 | The species page itself: its sections, Growing it's panels, the growers' counts, the country names | the species page |
| nodes/13.D4qcVj81.js | 24.8 | The home page itself: its search, Your species | the home page |
| chunks/DUJSw1r4.js | 23.2 | Svelte's runtime | every page |
| chunks/m1c7Aa5c.js | 21.0 | The collection's code: reading the vault and its keys | every page |
| nodes/0.D_y9ynFP.js | 19.5 | The site's frame: the bar, the compare tray, the home-screen sheet, the example's banner | every page |

## What deferring could save

- **Photographs: the one large saving.**
  - On desktop the species page fetches 23 photographs on first view that are far below it: the photo grid's 8 at
    about 6,800 px down and the related species' 15 at about 7,700 px down. All are marked `loading="eager"`.
  - That is about 1.6 MB of the page's 2.46 MB. On a phone the same page fetches one photograph.
  - Marking them `loading="lazy"` would take the desktop cold load to about 0.85 MB, with nothing lost to a reader
    who scrolls: the browser fetches each as it comes near.
  - Caution: the round 219 and 256 fixes held a photograph's box at its height so a tap is not lost (r219b, r256d).
    A lazy photograph keeps its box, so those hold; any change runs their tests in every engine.
- **The collection's code (21 KB):** not a candidate. Every page opens the collection at once, to show Your species
  and the bar's counts, so it is used before a reader acts.
- **Script in all:** 90 to 111 files. HTTP/2 makes the count cheap, and the total of 274 to 392 KB is mostly the page's
  own code. Nothing else large waits on a reader's act.
- **Fonts:** 156 to 196 KB, the site's faces as served.

The owner decides on the photographs. If taken, it is a small change with its own tests: no photograph below the
first screen fetched on a cold load at 1280 × 800, and the tap tests of rounds 219 and 256 in every engine.
