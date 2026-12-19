# Round 338: Kew's README is read whatever the shell, and says so when it cannot be

19 December 2026. Asked by the coordinator. The branch stands on main 7af9da76.

## The fault

`wcvpFileDay` (scripts/bulk-load.ts) gives the day of Kew's files, from README_WCVP.xlsx's "Extracted:" line. It read
the workbook's shared strings by spawning whichever `tar` came first on PATH. Round 333 added a licence check to the
same read: the load stops if the README states a licence other than the one the site names.

- Under Git Bash, the first `tar` is GNU tar, which reads `C:\...` as a remote host and fails.
- When the read failed, the function took wcvp_names.csv's own day without a word, and round 333's licence check never
  ran.
- From PowerShell, Windows' tar (bsdtar) comes first and the read worked, so a daily run started there was right.

## What changed

- `wcvpFileDay` reads the workbook in Node with fflate (`unzipSync` of `xl/sharedStrings.xml` alone), already a
  dependency of the repo. No new package, and no tar for this read.
- A README that cannot be read (not a workbook, or no shared strings) puts one line in the log: it could not be read,
  why, that Kew's licence is not checked, and that the names file's day is taken.
- A README read whole with no "Extracted:" day also puts a line in the log. Its licence is still checked.
- The licence check is unchanged: another licence, or none, stops the load (round 333).

## Tests

tests/unit/r338a-wcvp-readme.test.ts, each on a made-up folder of its own:

1. **The shell.** With no Windows tar on PATH (GNU tar first where Git's is installed, as here, then an empty folder),
   the README's day is read (4 June 2026, not the names file's 1 July), and a README with another licence still stops
   the load.
2. **The logged line.** A README that is not a workbook: exactly one line in the log, naming README_WCVP.xlsx, saying it
   could not be read, that Kew's licence is not checked, and that wcvp_names.csv's own day is taken. The names file's
   day is returned.

Both failed on main's bulk-load.ts:
1. expected '2026-07-01' to be '2026-06-04';
2. expected [] to have a length of 1.

Both pass on the round, beside round 333's r333b (7 of 7).

## Left as it is: the occurrence readers

The GBIF occurrence readers in the same file still spawn tar by name (`streamMember`, :96; the archive listing,
`members`, :107). Read on main, they do not fail silently:

- every archive read awaits the child's exit and throws on a non-zero one ("reading <member> of <file> failed (exit N);
  is the archive complete?");
- a read with no rows throws ("no occurrence rows read from …");
- the listing uses execSync, which throws.

So under Git Bash they stop the build with an error rather than build pages with no records. The daily run starts from
a PowerShell tab, where Windows' tar comes first. A streaming read of a multi-gigabyte zip without tar would be a larger
change; the coordinator decided (19 December) that it is not needed: a loud stop breaks no rule.

## Checks

All on 19 December, under the PC lease, from PowerShell:

- r338a on main's bulk-load.ts: 2 failed, as above. On the round: r338a and r333b, 7 passed.
- The house rules (every tests/unit/r85*.test.ts by that glob, with r74, r69p-disclosure-list, r109a and
  r63h-qa-removed), and every unit test that imports scripts/bulk-load.ts (r333b, r338a, r79d-gbif-forms,
  r80x-download-day, r92a-flowering-gbif): 45 files, 351 tests passed.
- No page or browser spec reads this code: the change is in a build script, and nothing a reader sees changes, so no
  line in src/lib/changes/rounds.ts.
- The push hook runs svelte-kit sync, svelte-check and the unit suite.
