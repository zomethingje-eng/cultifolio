# Round 239: a phone is sent the lighter lead photograph (8 December 2026)

The second review's round 86. On a phone the species page's lead was still the 500 px photograph as its source stored it:
round 206 made a quality-80 copy of each one (`q80/` on img.cultifolio.com) and left the page asking for the copy as made,
with `LEAD_PHONE_Q80` off "until every one is made". The review measured the live page at 5.2 to 6.3 s for its largest
paint on a slow phone, and 1.4 to 1.6 s with that one request answered by the `q80/` copy.

## What changed

- `LEAD_PHONE_Q80` is on (src/lib/core/img.ts). The species page's 500 px candidate in the lead's `srcset`, and the
  phone's preload (`media="(max-width: 640px)"`), name the `q80/` path when the lead is a JPEG, and the copy as made when
  it is not (`leadQ80` in src/lib/dossier/img-wanted.ts, the one list the page and the copy step read).
- The copy step asks a quality-80 copy that did not answer once more, and if any is still not made it says how many and
  ends "run this again" (code 3), which holds the upload as round 164's guard does for the copies themselves
  (scripts/img-lead.ts, scripts/img-copy.ts). Before, a copy not answered was only counted.
- The live check asks one species page's phone lead (the preload's address) and fails unless it answers 200 with an
  image type (scripts/live-check.mjs).
- /about/how#lead-q80: since 8 December 2026 the 500 px size a phone takes is made again the same way, for the lead and
  for the lead photographs shown at that size elsewhere; every other photograph is the copy as made. Before, it said a
  phone's size was the copy as made, which stops being true.
- /changes: round 239's entry. Round 206's line said the pages would use the lighter copies once every one was ready.

Rule 4: the same photograph, credit and licence at quality 80, as rounds 164 and 206 reasoned; nothing new is read.
Rule 5: the /about/how sentence above, read by r239a against the switch.

## The copies, before the switch

The 7 December img step logged "img (leads): 103071 wanted ... 0 left"; bulk/img/q80-done.txt held 103,079 lines. The
bucket proof (every `q80/` path the pages would ask, from the copy step's own list, against a listing of the bucket's
`q80/` prefix) is taken after the 8 December daily run and written below before the deploy.

Taken 8 December 2026 at 00:15 EST, after the gate (it ran beside the daily run) and before the deploy. The daily run's
img step: "104549 wanted, 103071 up before this run, 1474 up this run (1437 made at quality 80, 37 kept as they were;
406 MB to 121 MB), 4 with no copy yet, 0 not answered; 4 left". `rclone lsf r2img:cultifolio-img/q80 -R --files-only`:
104,553 files. Against it, `wantedOf` of round 239's code over the corpus as that run left it: 104,549 `q80/` paths
wanted, 104,545 in the bucket, 4 not there, and none of those four has a copy of its photograph up at all (bulk/img/
done.txt), so their pages asked for a file not there before round 239 as after it; 0 not there with the photograph's
copy up. The gate: 3,080 passed, 40 skipped, every test on its first try in every engine (1.6 h, merge9 at a60904ac).

## Measured

Profile: 390 x 844, DPR 3, slow 4G, CPU x4, a cold cache, Chromium (Playwright), on the owner's PC (16 threads) while the
8 December daily run was building. Lab figures, to be read as before and after. The page: /species/welwitschia-mirabilis,
whose largest paint is the lead, `inat/700229466/medium.jpg` (281 kB as made, 44 kB at quality 80).

- Before, the live page as served: largest paint 7,268, 7,196 and 6,240 ms.
- The same page with that one request answered by the `q80/` copy: 3,360, 3,648 and 4,204 ms.
- After the deploy (main bcc203f9, version 1bcd5a26, 8 December 2026; live check 26 of 26, the phone lead 200 at quality
  80), the page as served, the same profile, the PC idle: 4,104, 3,156 and 3,380 ms, the largest paint
  `q80/inat/700229466/medium.jpg`.

## Tests

- r239a (new): the switch is on; the page's markup takes `leadQ80`; the 500 px candidate and the phone preload name `q80/`
  for a JPEG lead and the copy as made for a PNG; the copy step's list holds every `q80/` path the page asks (the same
  `leadQ80`); a copy not answered is asked once more and counted; img-copy's code 3 line matches corpus-step's
  `UNFINISHED`; the live check asks the phone lead; /about/how says so. FAILED on bb75d37 (the switch off, no `leadQ80`).
- r206a follows the switch: q80 for a JPEG, the copy as made for a PNG.
- Runs: r239a, r206a, r164a, r111a, r70p, r238a, r102b and the changes tests.
