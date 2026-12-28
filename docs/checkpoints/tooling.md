# TOOLING — tests and workflow only (1 Dec 2026)

Model: Opus 5.5, default effort; the gate agent (praxis-reviewer) on Sonnet. Branch `build/tooling` from f71c378
(praxis-v3.350). Stage 0: `docs/checkpoints/tooling-recon.md`. Preston's GO with five conditions (one build).
No app file changed: nothing under js/, assets/, index.html or sw.js; no version change.

## What changed
- `.github/workflows/checks.yml`: runs on pushes to `main` and `build/**`. A first job, `already-green` (Ubuntu,
  seconds), skips the Windows job only when an earlier run proved the same commit (below).
- `tools/promote.ps1` (new): the push step. It pushes `build/<name>`, waits for the Checks run on that commit, then
  `git push origin <sha>:refs/heads/main` without force. It stops with main untouched when the run is red, cancelled or
  anything but success, when no run appears in 10 minutes, when the run is unfinished after 75 minutes, or when main has
  moved. `-Commit <sha> -NoPush` reads only.
- `tools/rig/motion.js` (new): the one reduced-motion switch, `motion('on' | 'off' | 'machine')`. It switches the
  stylesheets and also the app's own reads through `window.matchMedia`. It reads the machine's own setting from the
  real matchMedia before anything is forced, and `'machine'` puts every rule's text and the real matchMedia back.
  `driver.html` loads it before `core.js`.
- `tools/rig/scenarios/motion-switch.js` (new suite): the switch proves itself on whatever machine runs it.
- b2, b3, r2: their own copies are gone; each uses `motion()`. Their focus and close checks run forced on AND forced off
  on every machine, then a check that everything went back to the machine's own setting.
- `tools/checks.ps1`: the guard `guard one-motion-switch` (any other file under tools/rig/ that writes `.mediaText =`
  or replaces `matchMedia` fails it); `-Only <names>` (one-room checks; the last line reads `CHECKS (only ...)`);
  on GitHub, failing lines go up as error notes, capped as described below.
- `tools/rig/run.ps1`: optional `-MachineReducedMotion` (Chrome's `--force-prefers-reduced-motion`), so this laptop
  can answer as GitHub's machine does. Checks never passes it.
- r2: a diagnostic line at the "teach" step; the stand-in now fakes the online signal too (scenario 7 switches it
  through the stand-in instead of redefining `navigator.onLine`).
- Docs: CLAUDE.md (the Deploy line), PROTOCOL.md 1.3 (§8, §9), docs/FIX-PROTOCOL.md 1.4 (the push steps), BETA.md (the
  P1 paragraph), tools/rig/README.md; the b3 push record (run #16) in docs/checkpoints/b3-book-details.md.

## Proof
Logs stay local, in the session scratchpad (`after/`, `before/`, `breaks/`, `attempt1/`, `attempt2-checks.txt`,
`promote-*.txt`); their result lines are quoted here.

### Condition 1: the promote script refuses (fail first; nothing pushed)
`tools/promote.ps1 -Commit 90c1c28 -NoPush`, exit 1:
```
PROMOTE: run #15 (id 46669989070, main, push) completed, conclusion failure
  [checks failure] Praxis checks: CHECKS: 42 of 43 passed, 1 failed -- failed: rig b3
PROMOTE: REFUSED -- run #15 is RED (conclusion failure)
PROMOTE: main untouched.
```
The other stop reasons, read-only: a commit with no run (a dangling commit, never pushed, `-AppearMinutes 0`):
`REFUSED -- no Checks run appeared for 4970978 within 0 minutes`; b6e53b9 (run #14 green) with main since moved:
`green -- run #14 ran every check and passed` then `REFUSED -- main has moved: origin main is f71c378, which is not
an ancestor of b6e53b9`. f71c378 (run #16 green, main there): `would promote f71c378`, exit 0. origin/main read
f71c378 before and after every call. NOT proven on a real run: the cancelled branch (no Checks run was ever
cancelled); its code path is the same `conclusion` test as red.

### Condition 2: what the skip trusts
The `already-green` job lists runs of checks.yml on the exact `head_sha` with `status=success`, keeps those with
`event == "push"` (a "prove red" run is a hand-started `workflow_dispatch`, so it never counts) and `conclusion ==
"success"` (a cancelled run is "cancelled"), not this run itself; then for each it reads the run's jobs and counts it
only when the job named `checks` concluded `success` AND its step "Run every check" concluded `success`. A run that
skipped the Windows job has that job `skipped` with no step run, so it never counts. Any API error skips nothing (the
step is `continue-on-error` and the Windows job runs whenever no run id came out). `tools/promote.ps1` applies the same
test before it moves main.

### Condition 3: one switch, no app files
- The guard, `checks.ps1 -Only guard`: clean `PASS  guard one-motion-switch | the switch is in tools/rig/motion.js
  only`; with b2's old switch copied into `tools/rig/scenarios/zz-second-copy.js`: `FAIL  guard one-motion-switch |
  a second copy: tools/rig/scenarios/zz-second-copy.js:4`; the copy removed: PASS. Run on a copy of HEAD's tree it
  names the three copies this build removed: `b2.js:87; b3.js:60; r2.js:97`.
- The helper, suite `motion-switch`: 12 / 12 on this laptop (reduced motion off) and 12 / 12 with
  `-MachineReducedMotion` (Chrome answering as GitHub's machine: reduced motion on). Broken on purpose, one at a time:
  ON does not take: `FAIL M1 on: the switch took` (got css false, js false); OFF does not take: `FAIL M2 off: the switch
  took` (got css true, js true); restore does not take: `FAIL M3 machine: every rule back, the real matchMedia, ...`
  (got own "0 of 47", real false) and `FAIL M4`. The break undone (motion.js byte-identical to the fixed copy):
  `12 / 12 passed, 0 failed`.
- The app's direct reads: seven in the code; six are read when called (views.js scanRM, capPrefersReduced, the route
  fade and two more; yumi-ui.js) and answer the forced setting (M1, M2 check scanRM and capPrefersReduced); hand.js
  reads once at load, before any suite can switch.
- KNOWN LIMIT, not solved (two attempts, then stopped): a `<style>` the page adds after load has its rules found and
  rewritten, but Chrome was not seen to restyle its elements after the switch (a probe kept its old width; waiting two
  frames, and putting a style element in and out, did not change it). The app's own sheets do switch. M5 checks the
  rewrite only, and says so.

### b2, b3, r2: totals and every name that changed (removed: none)
| suite | before (HEAD, attempt 2) | after (this machine) |
|---|---|---|
| b2 | 183 / 183 | 187 / 187 |
| b3 | 262 / 262 | 270 / 270 |
| r2 | 144 / 144 | 145 / 145 |

- b2, renamed (2): "P9 390 day|night reduced motion off again: every rule back, the page as it was before" →
  "P9 390 day|night reduced motion back to the machine's own: every rule back, the real matchMedia" (now also checks
  the real matchMedia is back). Added (4): "P9 390 day|night with reduced motion off: Find a book open: nothing of the
  head seen above the sheet" and "... with reduced motion off: Done closes it and the focus is on the plus ...".
  Unchanged names, stronger want: the two "with reduced motion on" lines now require the stylesheets AND the app's
  own read to answer reduced motion (before: the stylesheets only).
- b3, renamed (30), all in P2, P4, P6 at 390/1360, day/night: ", reduced motion as this machine has it: <check>" →
  ", reduced motion off: <check>" for every behaviour line (P2 the pop-up closes ..., P4 Done / Escape / the three
  pulls, P6 the flower: 22 lines), and "... as this machine has it: every rule back, the motion setting the machine's
  own" → "... reduced motion off: the switch took" (8 lines). That pass now runs forced OFF on every machine, so GitHub
  proves "off" too. Added (8): "P2|P4 <width> <mood>: reduced motion back to the machine's own: every rule back, the
  real matchMedia" (what the old "every rule back" line checked, plus the real matchMedia).
- r2, renamed (1): "b reduced motion off again: every rule back, the page as it was before" → "b reduced motion back to
  the machine's own: every rule back, the real matchMedia". Added (1): "b with reduced motion off: Done closes it; the
  pill takes the focus".

### Condition 4: r2 (Issues #37) -- HARDENED, CAUSE NOT PROVEN
- The diagnostic line came first: at the "teach" step every run prints what the panel shows, the lookups asked for and
  the online signal.
- Attempt 1 (Checks order, fb-1a-extras then r2, three times, on a clean copy of HEAD plus the line): r2 144 / 144 three
  times; every line `{"rows":3,"wait":0,"card":null,"asked":{"ol":1,"gb":0,"rb":0},"onLine":true,"q":"teach"}`.
- Attempt 2 (the whole old Checks run, in its own order, on that copy): `CHECKS: 43 of 43 passed, 0 failed`, the same
  line. Not reproduced; stopped trying, as ruled.
- So, as ruled: the diagnostic line stays, and the stand-in fakes the online signal too (`navigator.onLine` answers the
  stand-in's `online` switch, true unless scenario 7 turns it off; the line also prints the machine's own signal as
  `machineOnLine`). No wait was lengthened. Not called fixed: the failure (two in about 30 Checks runs, both on this
  laptop) was never seen here again, and its cause is not proven. If it comes back, the line names it.
- Ten runs in a row on the new code: r2 145 / 145, ten times, each line
  `{"rows":3,"wait":0,"card":null,"line":null,"ways":0,"asked":{"ol":1,"gb":0,"rb":0},"onLine":true,"machineOnLine":true,"q":"teach"}`.

### b2, b3, r2 as GitHub's machine (reduced motion on), before the push
`run.ps1 -MachineReducedMotion` on this laptop:
| suite | HEAD (f71c378) | this build |
|---|---|---|
| b2 | 183 / 183 | run 1: 184 / 187 (3 FAIL, below); runs 2, 3, 4: 187 / 187 |
| b3 | 262 / 262 | run 1: 267 / 270 (3 FAIL, below); run 2: 270 / 270 |
| r2 | -- | 145 / 145 |

Run 1's failures, not seen again:
- b2: "P9 390 day: Find a book open: nothing of the head seen above the sheet" (got the head's h1 and Manage button),
  "P9 390 day: the tab bar hidden, ..." (got tabbar visible), and the same head line in "390 day with reduced motion
  on". That pass runs straight after "390 night" has gone through on, off and back, so this build can't be ruled out
  from these runs alone; three later runs were green.
- b3: three "P5 the words for ..." lines (the tap on Remove found nothing at its centre). P5-words runs before any
  forcing (only setup's `motion('machine')`, which puts the rules' own text back and changes nothing on a fresh page),
  so it is unlikely to be this build's; run 2 was green.
OPEN, NOT PROVEN EITHER WAY: whether run 1 was the simulation's chance or something this build does. GitHub's own run on
`build/tooling` is the real test.

### Condition 5: failed-run notes
GitHub keeps 10 error notes a step and 50 notes of every kind a job. checks.ps1 writes one error note per failed check,
in the order the checks ran, holding its FAIL lines with their got/want lines, its STOPPED and page-error lines, or its
crash line (else its last 12 lines). Each note holds at most 40 lines and 6,000 characters and says how many were left
out. 9 checks get a note; the 9th also says how many more failed checks have no note of their own; the 10th note is
the CHECKS line. Tried on a scratch copy with 11 served scripts broken on purpose, run as GitHub (`GITHUB_ACTIONS=true`):
exactly 10 `::error` lines, the 9th ending `... and 3 more failed check(s) with no note of their own`. The line picker
was run on the logged red r2 run: it kept all 27 failing lines (8 FAIL blocks, the STOPPED line, the page-error lines).
Reading notes needs no sign-in: run #15's notes were read with no login
(`GET .../check-runs/142722263707/annotations`); its full job log answers 403 "Must have admin rights" to anyone not
signed in, and no stored login was used. The command, for any later session, is in PROTOCOL.md §9.

### Full checks, once, at the end (1 Dec 17:55-18:20, this tree)
`CHECKS: 45 of 45 passed, 0 failed` (HEAD's 43, plus `guard one-motion-switch` and `rig motion-switch`): b2 187 / 187,
b3 270 / 270, r2 145 / 145, motion-switch 12 / 12, r3 32 / 32, d1a 82 / 82, fb-1a 99 / 99, fb-1a-extras 20 / 20, every
parse, every harness, the three self checks.

### Gate
praxis-reviewer (Sonnet), asked one thing above all: did any check get weaker. Verdict PASS WITH NOTES. It found no
check weakened and no path that moves main without a real green run, confirmed the rename list and counts, and called
the M5 relabel honest. Its notes: (1) FIX-PROTOCOL.md still said `commit and push` in two places: fixed here, now
`commit` then the separate word `push`. CLAUDE.md's "Never commit or push until Preston sends the exact words 'commit
and push'" sentence was first left alone (the brief allowed only its Deploy line); on Preston's ruling of 1 Dec it now
says commit and push are two separate words ("commit" commits on the build branch, "push" runs tools/promote.ps1).
(2) `-Only` with a bad name prints "CHECKS: could not finish: ...", exit 2, like the script's existing could-not-finish
line; never a pass line. (3) It did not re-run the rig; the totals above are from the logs.

### Not checked
- The side-branch routine end to end: its proof is this build's own push (Checks on `build/tooling`, then main).
- The skip job on GitHub: it runs for the first time on that push (main's run should report "Already green").
- Netlify branch deploys: the setting could not be read (report only, Stage 0).
- A cancelled run through promote.ps1 (none exists to point it at).
- The live site: no app file changed and this machine cannot reach it.

### Minutes (1 Dec; the rig runs one at a time, so building went on beside the long runs)
r2 line and the two repro attempts 47 (12:40-13:27); the helper and moving b2, b3, r2 onto it 10; the M5 restyle
question 12 (two attempts, then stopped); checks.ps1 (guard, -Only, notes) 20; workflow, promote.ps1 and its proofs
15; docs 15; proof runs (breaks, one-room, as GitHub, r2 ten times) 76 (13:36-14:52); the session stopped 14:52-17:26
(no work); the as-GitHub re-runs 28; full checks 25 with the reviewer beside it (4); report and staging 10.

## Push (1 Dec 2026, on Preston's "push"): the routine's first real run
- Committed e064dd7 on `build/tooling` on Preston's "commit" (18 files, 854 insertions, 115 deletions).
- `tools/promote.ps1 -Branch build/tooling` pushed the branch (origin `build/tooling` = e064dd7), then STOPPED before
  waiting: "PROMOTE: could not finish: remote:", main untouched (f71c378). CAUSE: under Windows PowerShell 5.1 with
  ErrorActionPreference Stop, `2>&1` turns git's ordinary stderr lines ("remote: ...", "Everything up-to-date") into a
  terminating error. Reproduced on the committed script and fixed (`Git` runs with ErrorActionPreference Continue; the
  exit code alone decides): committed version `THREW: Everything up-to-date`, fixed version `exit 0`, on a dry-run push.
  The read-only checks before the push had passed because their fetch used --quiet. The fix is NOT in e064dd7; it rides
  the next commit, with this record.
- The branch's run: Checks run #17 (id 46779728066), build/tooling, e064dd7: success, `CHECKS: 45 of 45 passed, 0
  failed`. So GitHub's real reduced-motion machine passed b2 187/187 and b3 270/270 with this build's forced on and
  off passes.
- On green, the fixed script (run from the working tree) moved main: `f71c378..e064dd7 e064dd7 -> main`, not forced;
  `git ls-remote`: main == build/tooling == e064dd7.
- Main's own run: Checks run #18 (id 46783205930), main, e064dd7: success. Its `already-green` job's note: "Already
  green on this commit: run #17 (id 46779728066) ran every check and passed. The Windows job is skipped." Job `checks`:
  skipped. One full run for the commit, not two.
- Netlify builds main from e064dd7; no app file changed (still praxis-v3.350). The live site was not checked (this
  machine cannot reach it).

## Push of the promote.ps1 fix (1 Dec 2026, on Preston's "push"; recorded in FIX ROUND A)
- Committed 413442a on `build/tooling` on Preston's "commit": the `Git` helper's stderr fix and this file's first push
  record (2 files, 24 insertions).
- `tools/promote.ps1 -Branch build/tooling`, the committed script, start to finish, unedited: pushed the branch
  (`e064dd7..413442a -> build/tooling`) and waited without stopping this time.
- The branch's run: Checks run #19 (id 46790196206), build/tooling, 413442a: success, `CHECKS: 45 of 45 passed, 0
  failed`. The script then moved main: `e064dd7..413442a -> main`, not forced; `PROMOTE: DONE -- main is 413442a...`,
  exit 0; `git ls-remote`: main == build/tooling == 413442a.
- Main's own run: Checks run #20 (id 46793381870), main, 413442a: success. Its `already-green` note: "Already green on
  this commit: run #19 (id 46790196206) ran every check and passed. The Windows job is skipped." Job `checks`: skipped.
- Ruled afterwards (FIX ROUND A brief): the first push of e064dd7 moved main with an uncommitted copy of the fixed
  script. That is no longer allowed: if promote.ps1 fails or behaves unexpectedly, stop and report with main untouched
  (docs/FIX-PROTOCOL.md, Stage 2).
