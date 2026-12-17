# Round 306: a refused package source does not fail the gate

17 December 2026. A tooling round; the app is not changed.

## What happened

Round 301's gate on be189cdf (run 50063683620) lost one shard of 18, Firefox 2 of 3, in the step "A tar that reads
zips", before any test ran: `apt-get update` was answered 403 by packages.microsoft.com (the runner image
ubuntu-26.04 20261129.15.1 carries that source; "is no longer signed") on all three tries. The other 17 shards passed
the same step. It is the third loss of a gate to this step (rounds 283 and 264 on 16 December, docs/GATE-FAILURES.md,
NETWORK); round 264 made the step ask three times, which does not help when the source that refuses is not the one
that holds the package.

## The change

In `.github/workflows/gate.yml` and `checks.yml` the install of libarchive-tools is no longer chained on the update
ending clean. `apt-get update` may fail (its line is printed); the install is tried on the package lists there are,
three times as before, and the step still fails if bsdtar cannot be had. Nothing else in either workflow moves.

## The test

`tests/unit/r306a-apt-soft.test.ts` reads the step in both files. On a0491991: FAILED.

## What this does not show

That a runner whose update fails then installs: the fault cannot be made to order. The first gate that meets the 403
again shows it, and its log will hold the line "apt-get update did not end clean".
