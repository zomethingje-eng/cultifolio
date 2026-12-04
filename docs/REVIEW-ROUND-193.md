# Round 193: the editor's desk at scale

Built on track A on 4 December 2026, on track-a at e231f7e (main 91563a7 with batch 6, round 181 and round 183), with
rounds 185 to 191 beside it, from the review hand-off's round 65 (batch 8), its last part: the desk (findings 65.6,
65.13, 65.14 and 65.25). Rounds 187, 189 and 191 were the report, writing one, and after posting.

## What was done

1. **The desk a page at a time (65.6, 65.14).** Waiting, Flagged and the new Since tab list 50 at a time with their
   whole count ("Page 1 of 100 · 5,000 in all", Previous and Next), and the Worker reads the documents of that page
   alone: it read one for every waiting and flagged report in one request, which fails near a thousand. The Growers tab
   lists the first hundred found and says how many more ("find one by name"). The registry still lists its report rows
   in one object to build the lists; a test of 5,000 rows holds it.
2. **Each grower's reports by their own keys (65.6, 65.14).** `gr:<grower>:<report>` is written as a report is posted,
   and built once from the table for the reports posted before; a grower's list, their page and the redrawing of their
   cards read those keys, not the whole table. No call to the store asks for more than 128 keys, a Durable Object's most.
3. **The ceiling and the queue (65.6).** The 50,000 counts the reports waiting, held or live, so a report withdrawn or
   taken down gives its place back (it counted every report ever taken and never came down). A grower with none accepted
   may have three waiting; the fourth is refused, saying why, until one is read (a change of one is not another). Past
   2,000 waiting in all, a post that would wait is refused for now; an accepted grower's report, live at once, is not.
   New growers are counted by an IPv4 address's /24 as by an IPv6 /48 (`growersNet`): limits.ts said a /24 counted, and
   for IPv4 nothing did.
4. **Take down all of a grower's, and Block (65.6).** "Take down all…" in Growers, and Block… offers it ("Block, and take
   down every report of theirs that waits or is live?", with a reason, or "Block only"): Block set the grower's state
   alone and left their live reports up. One line of the log, "take-down-all · grower … · 2 reports · selling
   something" (rule 6); the cards go from the species pages.
5. **A report taken down and posted again waits (65.6).** Under the same draft it was live at once under a new address
   when its grower was accepted; it now waits to be read, whoever posts it.
6. **Since you last looked (65.13).** A tab of what went live or changed since the editor last marked it read, newest
   first: an accepted grower's reports and changes, which appear unread. A changed report shows "Before the change of
   <day>, as posted on <day>" with its earlier facts and words, read from the revisions the store already kept. The
   renames since are listed. "Mark all as read" is written to the log ("seen").
7. **Names (65.13).** An accepted grower's every new name waits for the editor, and the cards keep the old one until it
   is accepted (only a name that read as another accepted grower's waited). A grower not yet accepted is read with their
   first report, name and all, and renames at once. A name that reads as a guide's author is marked on the card and in
   Growers ("the same name as a guide's author"), unless the guide names that grower as its author.
8. **The card (65.14).** It says "From their record" or "From memory" and, from a record, its log's span ("Their record:
   log from Apr 2019 to Dec 2026 · 1,204 waterings"). An act on a report (Accept, Take down, Keep, a photograph's)
   changes its own card and count without reading the desk again; the Log tab reads it afresh. Keys: j and k for the next
   and the previous card, a to accept the one in hand (Keep on Flagged), said above the list.
9. **"a slip, please correct" (65.14).** A seventh reason, for a slip or a test post. Its author sees it on the plant's
   page and on My reports with "Correct it", which opens the report as posted; posted again, it waits to be read.
10. **Trusting photographs (65.14).** Each photograph the editor accepts is counted on its grower; from the third, a
    waiting photograph's card offers "Trust the next ones". The editor decides: nothing is trusted by count alone.
11. **The hold (65.25).** A web address is any word of letters, digits or dashes, a dot and two or more lower-case
    letters, then a slash or the word's end: "bit.ly/3xYz", "t.me/seedsale", "cactus-seeds.ru", "example.eu" are held
    (eighteen endings were). "e.g.", "3.5 cm", "var. columna-alba" and a sentence run on without its space ("winter.Then")
    are not. A phone number is held only where its run of nine digits or more begins with +, holds a bracket, a run of
    five digits or the 3-3-4 shape; plant numbers ("2026-0012 2026-0013") and temperature steps ("5 10 15 20 25 30 35 40
    45") are not (both were held). An email address is said as one before the web address in it.

## Rule 5: the about pages' sentences this round made untrue

`/about/how` (r85a's visible words unchanged at 7,249: all in the folded rules of From growers):

- "A held grower's reports wait again; a blocked grower's are refused." became "A held grower's reports wait again; a
  blocked grower's are refused. A report the editor took down waits again if posted again, and a grower with none
  accepted may have 3 waiting at most."
- `#names`: "A new name that reads as another accepted grower's (the same letters, whatever their case or form) waits for
  the editor, and the cards keep the old one until then." became "An accepted grower's new name waits for the editor, as
  does any name that reads as another accepted grower's (the same letters, whatever their case or form), and the cards
  keep the old one until then."
- The limits: "… 50,000 reports in all. The daily ones lift at midnight UTC; the total counts every report the server has
  taken, withdrawn and taken-down ones included, and does not lift." became "… 50,000 reports waiting or live in all, and
  2,000 waiting for the editor. The daily ones lift at midnight UTC; a report withdrawn or taken down gives its place
  back. New growers are counted by address and by network (an IPv4 /24 or an IPv6 /48, four times as many)."

`/about/posting`: the list of reasons gains "a slip, please correct", and after "You are shown which." one sentence: "A
report sent back as a slip is yours to correct and post again; it then waits to be read." (r193a reads the three lists of
reasons, the server's, the desk's and this one, as one.)

## Pushed back, or left

- **Cap the growers one address may ever have waiting (65.6).** Not built as asked: it needs an address kept past two
  days, and /about/how says addresses are kept for counting only, two days at most. In its place the two caps above: three
  waiting for a grower with none accepted, and 2,000 waiting in all, which bound the queue whatever the addresses.
- **Trust a grower's photographs after N accepted (65.14).** Offered to the editor at three, not done by count: /about/how
  and the posting terms say every photograph waits until the editor trusts the grower's.
- **Warn when a cold figure is far below the habitat's record low (65.14).** Left: the desk would read each species'
  dossier for each card. A later round, if the editor finds the figures need it.
- **Test the desk with 5,000 waiting rows before the Show HN (65.6).** Done at the registry with 5,000 rows (r193a 1);
  a load test on the live Worker is the owner's to run or not.
- **The public lists.** `/growers/reports` (paged since round 191) and the front page still read the registry's list of
  every live report in one object; each species' cards are in their own object. Measured at no scale yet: there are no
  reports.

## For the owner

- **"a slip, please correct" is a new reason in the posting terms' list**, the one the editor may take a report down
  for and its author may answer. The terms' page says so in the same commit; his to keep or take out.
- **Every new name of an accepted grower now waits for the editor.** More for the desk to read; the finding's reason is
  that "signed" is what rule 7 rests on.
- **The figures:** three waiting for a grower with none accepted, 2,000 waiting in all, the trust offer at three
  photographs. Each is one line in `src/lib/growers/limits.ts`.

## Tests

- `tests/unit/r193a-the-desk.test.ts`: 5,000 waiting list as 50 with their count, and no call asks the store for more
  than 128 keys; take down all, one log line with how many; the ceiling given back by a withdrawal and a take-down,
  three waiting for a new grower, the queue's figure; a report taken down and posted again waits; an accepted grower's
  new name waits; since you last looked, and marking it read; each grower's reports from their own keys, older ones
  found; the photographs accepted counted; the IPv4 /24; the hold on 65.25's samples; one list of reasons. On 91563a7 +
  e231f7e: FAILED, each. 13 of 13.
- `tests/e2e/r193b-the-desk.spec.ts`: the basis on a card, a card clicked and "a" pressed accepting it without the desk
  read again, an accepted grower's change under Since you last looked with its earlier words, Mark all as read; Block
  taking down both of a grower's live reports, gone from the species' object, the log's line; a slip corrected from My
  reports and posted again, waiting. Each posts, on Hesperocyparis lusitanica, so Chromium only. On 91563a7 + e231f7e:
  FAILED, each. 3 of 3 first time.
- Moved: r140a "ten posts or changes a day" (one draft changed ten times, since a grower with none accepted has three
  waiting at most); r169a's post carrying a new name (held for an accepted grower, then accepted by the editor).
- Run alone: the unit tests of the growers' server, the desk and the about pages (47 files); svelte-check 0 errors.
  The browser tests that post or open the desk (r140b to r193b and smoke-2, Chromium and phone, two workers): 61 passed;
  r161a 1 failed, as in round 189's run, while another file posted to Copiapoa cinerea, whose reports it clears first;
  3 of 3 alone. In the whole suite it runs in its own file order, as before these rounds. The
  gate waits for the coordinator's slot.
