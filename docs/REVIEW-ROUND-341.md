# Round 341: why the magnifier's first tap on /browse sometimes opened no sheet

19 December 2026. The fault left open by round 337 (docs/REVIEW-ROUND-337.md, "The dropped tap: open"; GATE-FAILURES'
row for it): in phone-webkit, now and then the first tap on the top bar's magnifier on /browse opened no search sheet.
r273b 2 met it 1 time in 60 at six WebKit workers, and round 335's gate once. The branch stands on round-337
(3e16cfe0), because it changes r337a. Nothing in the page changes; no /changes entry.

## The cause

The collection opens after the page's ready mark. On /browse, `html[data-ready]` is set once the page's late parts have
hydrated (round 299), and `html[data-collection=open]` comes later, when the collection has been read. The collection
then draws its own late parts on /browse: PinButton's "Pin this view", PinnedViews and the Lens. When that happens
between a tap's press and its release, WebKit sends the release to the page under the sticky top bar.

A probe (not kept) logged, from the page's start, every press, release, click, focus and scroll; the sheet's class; the
history calls; and, at the press and the release, the element at the tap point and the top bar's box. One of its drops,
phone-webkit at six WebKit workers, on round 337's code:

```
2893 pointerdown svg.                      y=300
2895   mousedown at 300,25: elementFromPoint svg.; bar top=0.0 h=52.0 sticky, pointer-events auto, not inert;
       html: js, ready, arrived
2925 mouseup a.s1ddtqkr                    (a link of the browse list)
2931   mouseup at 300,25: elementFromPoint svg.; bar top=0.0 h=52.0 sticky, pointer-events auto, not inert;
       html: js, ready, arrived, collection=open
2931 click div. prevented=false            (the press's and the release's common ancestor)
```

The bar never moved, and at the release the element at the tap point was still the magnifier's icon. WebKit dispatched
the release to the link beneath it all the same. So the click went to their common ancestor, the magnifier's handler
never ran (the probe's own lines in the layout, at the magnifier's click and at each step of opening, are absent from
every drop), and no sheet opened and none closed. So the scroll event at 300 that round 337 read as the hold putting
the page back was not the hold; what sends it is not shown, and the page did not move. All four drops the probe logged had this form (press on the magnifier, release on a browse-list link, click on
a div).

The proof, 1,800 runs of the probe at six WebKit workers:

| The tap | Drops |
|---|---|
| right after `html[data-ready]`, as r273b 2 taps | 4 of 720 |
| after `html[data-collection=open]` | 0 of 1,080 (by chance, about 1 time in 400 at 4 in 720) |

Kind: ENGINE (WebKit's hit test of a release under a sticky bar while the page lays out late parts).

## What changed

r273b 2 and r337a wait for `html[data-collection=open]` before their first tap, as the suite's specs already do
before they count what a load did (68 waits of this form).

The page is not changed:
- The bar does not move, and the misrouted release is WebKit's.
- Opening the sheet on the press would open it whenever a scroll starts on the magnifier.
- A reader would have to tap within the same few tens of milliseconds as the collection opens, in the first second of
  a load, in WebKit.

Not done here: other specs that tap the sticky top bar or the tab bar right after `ready()` on a page whose collection
draws late parts can meet the same release. None has been seen to; the next sighting of a dropped tap on a bar is read
against this round, and a second cause seen gets a guard (the owner's rule of 6 December).

## Also mended: the test server's certificate

The five-engine run below first stopped before any test ran: "Process from config.webServer was not able to start",
ERR_OSSL_ASN1_ILLEGAL_PADDING, from createSecureContext in scripts/dev/no-internet.mjs (round 319's stand-in for the
photograph hosts). Its throwaway certificate takes a random 8-byte serial with only the sign bit cleared; a 0 first byte
before one under 0x80 is a padded INTEGER, which OpenSSL refuses. That is 1 start in 256: of 20,000 certificates made
by the code as it was, 75 failed (78 expected); with the serial's first byte kept from 0, none. Every gate starts this
server, so since round 319 a gate could fail at its start with no test run. Its own commit; only the tests' server
changes.

## Checks

- Before the rebase onto c73c5249 (the test files and the layout the same there): r273b 2 120 of 120 and r337a 120 of
  120, phone-webkit at six WebKit workers.
- On c73c5249 with both commits, five engines at PW_WORKERS=2, PW_WEBKIT_WORKERS=1, PW_FIREFOX_WORKERS=1: r273b,
  r337a, r319b (the stand-in's own spec) and BUDGET_SPECS (r62a, r63v first screen, r67h budget and offline, r80u and
  r81u offline, r85u, r156b): 75 passed.
- The offline install gains nothing: no page, script or asset the site serves changes.
