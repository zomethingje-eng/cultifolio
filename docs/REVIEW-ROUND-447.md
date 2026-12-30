# Round 447: one photograph of Welwitschia, and more of what a page holds

30 December 2026. The owner looked at the live site and asked for two things.

Round 446 went live at 16:11 UTC on 30 December: main 7cd8b93a, version 274e9b6a-8278-4673-81a7-4138a21adf61, live check 27 of 27, GitHub's strict pass with no retry. The lists' read 2026-12-30-85274bda followed at 16:12 UTC, 256 files, 0 differences. The reviewer read it live: it stands.

1. **One photograph.** The front page showed iNaturalist's 145086665, chosen by eye (round 371), by a constant of its own; the species page led by rule with a close view of a planted one's leaves. The photograph is now the page's lead on the hand list (`corrections/hand-list.json`, listed on /about/corrections with its reason), and the front page shows the page's lead with no choice of its own, so the two cannot differ again. Its credit is as it was: Thibaud Aronson, CC BY-SA 4.0, not marked cultivated.
2. **What a page holds.** The front page's words said the climate and no more. A second line, from 641 px, names the rest and how many sources the site reads (the footer's own count). On a phone it is not drawn, so the search box stays on the first screen; the table of what a page holds is further down there as before.

**Before the deploy:** the `img` step on this commit, since the photograph's large sizes were never copied (it was no lead) and the pages ask for them. The index's tile follows with the next index.

**Tests:** r371a 4 (its page's lead and the front page's are one) and r447a (the line, its count, a phone without it). On 7cd8b93a: r371a 4 FAILED and r447a 1 FAILED; r447a 2 holds the phone's page as it is. r176b counts seven photographs on the hand list, and r428b scrolls to the row it presses: the search box stands lower on a desktop.
