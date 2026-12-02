# Round 162: asking at good moments, the door, and a report shared (the look hand-off's 56)

Built in the clone on 1 December 2026 with rounds 154 to 161.

## Done

- **The door:** a plant's page, and a batch's, gains one visible row where it has no report: "Grower's report: none yet ·
  Write one". With a report, the row is as round 142 made it (its state in words, "Change it" and "Withdraw it"). The
  menu's entry stays.
- **Three more moments,** beside the loss (round 143), each one quiet line on the record's page, after the record is
  saved and never in its way, with "Not now" as large as the offer and remembered with the record (the setting
  `moment-<id>-<moment>`):
  - the first flowering recorded: "First flowering recorded. Write up how you grew it to here?";
  - a plant held a year, and five: "A year with this plant. Write up what you have learned?", "Five years with this
    plant. …";
  - a batch's first germination recorded: "First germination recorded. Write up how you sowed them?".
  One at a time, the flowering first; none once the record has a report; shown only while posting is open. Worked out on
  the device: nothing is sent and nothing is counted. No cheer and no thanks in advance. /about/how (#report-moments)
  says when the app asks.
- **A report shared:** a live report's page has its sharing title, the card's title by rule and "a grower's report", and
  its description, the grower's own words cut at a sentence's end near 160 characters with "© name, CC BY 4.0" (the
  title's words where there are none). A waiting, withdrawn or taken-down report has neither.

## Not done, said

- **A report's own card image** (the species' share card's way, with the photograph where one is live): not built this
  round. A shared report previews with the site's card, as before. Rule 4 also asks a photograph's credit wherever it
  is shown, and a social preview shows none; drawing the credit onto the image is the way, and it is the next step.

## Tests

- r162a (browser): the door's row and its link; a year with the plant offered once, "Not now" as large and remembered
  across a reload, no request sent; a first flowering offered first. FAILED on d4e6736.
- r162b (unit): the sharing title by rule; short words whole with the credit; long words cut at a sentence's end; no
  words, the title. FAILED on d4e6736.

## Gate and deploy

With rounds 154 to 161: see docs/REVIEW-ROUND-154.md.
