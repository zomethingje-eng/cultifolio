# Round 143: after a loss, Helpful, and the words that open posting (GROWERS rounds 39, 40 and 41)

The growers' hand-off, its rounds 39 to 41, built in the clone on 29 November 2026 on rounds 138 to 142. With this round
on the site, the about pages and the posting terms say everything posting does; posting itself opens only when the owner
sets the editor's secret on the Worker (round 140's record has the command), after he has had the terms looked at.

## Done

- **After a loss** (39, `src/lib/growers/LossOffer.svelte`): under a plant that died (its death line, or no longer held as
  died or failed) and a batch that failed or lost plants, after the death is recorded and never in its way: "Recorded:
  died 2026-11-20.", "Write up what happened?", "What killed a plant is the hardest knowledge to find. Yours would sit on
  the species page.", and "Write it up" beside "Not now", the same size. Asked once: either answer is kept with the record
  (`report-<id>`, `declined` or the report's address), and the offer stays in the plant's menu ("Write up what happened")
  and on the batch's page. Shown only while posting is open. Round 142's loss form chooses a cause only where the death
  line's own cause is exactly one of the six; otherwise none.
- **Helpful** (40, `src/lib/growers/Helpful.svelte`): on a card and a report's page, "Helpful", then "Helpful · 12" once
  above zero; pressed, it is filled, and pressing again takes the mark back. Anyone may press it, with no key and no name.
  Once per reader: a random reader's id made at the first press, kept in the collection's record (the setting `reader`: `who`, with
  the reports it marked), so it syncs and one reader on two devices counts once; neither the grower's key nor the vault's.
  No button on a grower's own report (its count shown plain). The count is exact, kept in the species' object (round 140).
  It is in no tile, never the default order, and a report hidden by flags keeps it.
- **The about pages** (41): /about/how gains "From growers" (a summary, and in full: what a report and a guide are, "from
  their record" and "from memory", the allow-list and the never-list printed from the code that applies them, the photograph
  drawn again and checked, what waits and what appears at once, what the editor reads for, flags and when a report is
  hidden, Helpful's number and what it is not, a grower's page and Recognised, no comments and why, the limits printed from
  their module (`src/lib/growers/limits.ts`, which the server's `caps.ts` re-exports), the licence, changing and
  withdrawing). "What the site knows about you" opens "There is no sign-up, no email, no password, no analytics and no
  tracking." and lists what posting, Helpful and a flag send and what the server keeps, and that nothing joins a grower to
  a sync vault. "Words the app uses" gains grower's report, guide, medium and its mineral share, From growers, Helpful,
  Recognised and the editor. /about/formats lists the `reader` and `report-<id>` setting records.
- **The posting terms** (`/about/posting`): short, in the site's own voice: your own experience; CC BY 4.0, credited "©
  your name, CC BY 4.0", only a photograph you took; only what you preview is sent, never the never-list; the editor's six
  reasons; changing and withdrawing, and what a lost collection means; one grower's account, followed at the reader's own
  judgment. The owner should have it looked at before posting opens.
- **The footer** names Growers and Guides.

## The rule, proposed for CLAUDE.md as the seventh (the owner's to accept)

> 7. What a grower says is the grower's. A report or a guide is signed, dated and shown with its basis. It is never merged
> into the habitat's figures. A count across growers shows how many it counts. The site calls no grower an expert.

Accepted by the owner as written on 30 November 2026 and added to CLAUDE.md as the seventh rule (CLAUDE.md is not in git).

## Calls made, said so they can be reversed

- **/about/how's budget of visible words rises to 7,100** (from 6,800): the section's head and summary, the privacy lines
  and seven glossary words are each read without a tap.
- **"Posting opens once the editor has opened posting"** is said on /about/how, a prerendered page, so the sentence stays
  true before and after the secret is set; the species page and the form say whether posting is open now.
- **/changes gains no line yet:** the reader sees nothing of rounds 138 to 143's growers' pages until posting opens; that
  deploy adds the line.

## Found in the clone, and fixed

- **Helpful's second press was refused** ("which reader?"): the reader's id was kept in the field `id` of the setting
  record `reader`, but a record's `id` is its own name in the log, so the record read back `id: "reader"` and the second
  press sent that. The reader's id is now the field `who`. Likewise the report's kind, written as `kind` (a record's own
  too), was never kept: it is `reportKind`. Neither had reached the site. The fold rules' hash re-recorded under 8 again.

## Tests

- r143b (browser, 3): Helpful marks and a second press takes the mark back, the count following; after a death the offer,
  "Not now" as wide as "Write it up", the loss form with the death recorded and its cause chosen, "Not now" remembered
  across a reload; /about/how's allow-list and limits from the code, the posting terms. FAILED on ab59c84.
- Moved: the disclosure list (50 folds on /about/how), r85a's budget, the fold rules' hash (the `reader` and `report-<id>`
  settings' fields), r80u's install ceiling (212: the collection pages' new modules).

## Gate and deploy

With round 141's: see docs/REVIEW-ROUND-141.md, "Gate and deploy".
