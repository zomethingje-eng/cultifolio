# Round 407: the plants first on a genus and a region, Compare's months, the phone's bar in sight (25 December 2026)

**Live 25 December 2026, 23:34 UTC** (6:34 pm Eastern): main 0ef5ebd5, version 719c101b-3552-4660-814e-97fc8d2704b4, live check 27 of 27, corpus 21e0746c5f955fb3 unchanged. GitHub's strict pass, 18 jobs, no retry.

Design's reply 22, its items 3, 4 and 5. (Items 1 and 2, the growers' report form, are round 406.)

## Genus and region pages

On a phone the regions, and a grower's own collection, stood between the opening paragraph and the plants: the first photograph was past the first screen on a genus.

- **The order now:** the heading and its counts, the opening paragraph, the plants with their filters at their head, the regions, then the reader's own collection. A region has no opening paragraph: its counts are followed by the plants.
- **One line over the plants** goes to the regions: "Where it is native ↓" on a genus, "The regions around it ↓" (or "in it", or both) on a region. It is a link to a part of the page, so it needs no script.
- **The lens stands under the plants it filters.** "Yours" and "Not yours" now take the reader up to them, where a line says that they are narrowed, with "Show all". The line is on a family's page too, whose order is as it was.
- **What comes late moves nothing over it:** the lens is under the regions, and the count of growers' reports, which arrives last, is under the lens.

The top of the first photograph at 390 px, on the tests' fixtures:

| Page | Before | After | Before, for a grower | After, for a grower |
| --- | --- | --- | --- | --- |
| Genus Copiapoa | 968 px | 745 px | 1,189 px | 745 px |
| Chile North | 829 px | 690 px | 1,050 px | 690 px |
| Namibia | 783 px | 669 px | 1,004 px | 669 px |
| Southern Africa | 984 px | 697 px | 1,205 px | 697 px |

The bar's top is at 787 px on that screen. At 1280 px the genus went from 552 to 523 px (741 to 523 for a grower).

## Compare's months

- **One choice for the whole page,** "My months" or "Each habitat's own months": the table's seasons, wettest and driest months, the working of the figures, both charts and both tables turn together, each habitat by its own hemisphere and by the species page's rule. Each chart and table says which months it is drawn in.
- **It stands over the charts,** not over the table: on a phone the five leading figures fill the first screen (Design's reply 6, held by r369b 2). The line over the table says whose months the page is in, and its "Change" goes to the choice.
- **It is remembered.** The species page kept no such choice: it opened in the reader's months every time. A choice made in its year panel or on Compare is now kept on the device (`cultifolio.months`), and Compare opens in it. The species page still opens in the reader's months.
- **From the first paint:** Compare is sent the hemisphere cookie again, which it lost in round 380, but only while the reader's own months are chosen. There is no new cookie.
- **Where nobody has said where they grow,** it is in each habitat's own months, and "My months" asks first, as on a species page.

## A fault found on the way

Where a wet winter has nights below freezing, the sentence named each freezing month as the month after it: "below freezing in February, March and January" for December to February. The months were counted from 1 and read as counted from 0. It is on species pages (the rain rule's reading) and on Compare, and is right in both now. The page's figures and charts were not touched by it. Counted over all 73,367 pages on 25 December 2026: 2,537 of the 55,771 with a climate read so.

## The phone's bar

It stays in sight on the way down a page. The hiding, what followed it (the Compare pill's slide, the focus helper's measure of a bar on its way) and its motion are removed. Sheets, the pill, the select bar and messages stand over it, as they did while it showed.

"Remove", under a comparison on a phone, was broken over two lines beside a long name. It stands on one.

The misnamed freezing months are on /about/corrections (the reviewer's reply 106). They began in round 72, 16 October 2026 (7de1c533). Checked with it: no other sentence reads months counted from 1 as from 0 (every call of `monthNames` and every month list read), and the words were on the species page and on Compare alone, not in the feed, the page's description, the share card or the labels.

**Found by GitHub's gate (r87b 6, the iPhone engine).** After "Yours" the page scrolls up, and the species left, one the grower grows, came under the resting pointer: the site fetches a link's page ahead of a press, so the species was named to the server without one. While the results are narrowed to the grower's own species or the others, nothing in them is fetched ahead, nor in the lens. A reader who rested the pointer on a tile after "Yours" could have done the same before this round.

**A fault of round 401, found by GitHub's gate** (r401b 2 failed, then passed on its retry). "Keep, and stop offering", under a sheet's update on My plants, wrote nothing until the update's code had loaded, so a page left in that moment offered the undo again. The offer is now ended in the press itself (`endUpdate`), and the next visit clears the old values if this one did not. The test holds the code back, so it fails every time on 9c0fe1ce.

**A second old fault, found by the gate's next run** (r82u 6 in Firefox failed, then passed on its retry; GitHub's own positions were not kept). A species page opened at a section marked the section before it: the page lands clear of the top bar's height at that moment, and the mark is judged by its height now, so a bar taller while its type loads left the heading below the line for good. Forced so, it failed in Chromium, Firefox and WebKit. The section the page was sent to is now marked while its heading stands in the window's upper third (`landed`). r82u 6b holds it.

## For /changes

- A genus's and a region's page show the plants right after the opening lines, then the regions, then your own collection. A line above the plants takes you to the regions.
- Compare draws its charts, its tables and its seasons in your months or in each habitat's own, as you choose, and opens in the months you last chose.
- On a phone the bar at the foot of the screen stays in sight.
- Where a habitat's rainy winter has freezing nights, the page named each freezing month as the month after it. It names the right months now.

## Left

- Whether a species page should also open in the months last chosen. It opens in the reader's own, as before.

## Tests

`tests/unit/r407a-whose-months.test.ts` (four), `tests/e2e/r407b-genus-region.spec.ts` (five), `r407c-compare-months.spec.ts` (four) and `r407d-bar.spec.ts` (four, on a phone). Changed with what they read: r380b 5, r380a 4, r225a 2, r62w (the reader's latitude), r72f (the months of frost), r63h phone 4, r87b 6, r82u 14's comment, r82o 1 and r70p (the cookies), smoke-3's hemisphere cookie. On a0e3518d, read from its code and not run there: each file's header says what fails.
