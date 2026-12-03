# PUSH-SCRIPT FIX (Issues #45) — build/promote-fix-2, from main 3294b31, 2 Dec 2026

Tools and docs only: tools/promote.ps1, .github/workflows/checks.yml, this record, and the FIX ROUND A
exception record in docs/checkpoints/fix-a.md. No app file, no version change (stays praxis-v3.351).
Model: Opus 5.5 at default effort; gate praxis-reviewer on Sonnet.

## The two faults, as measured
1. A timed-out read. The old Get-Json already retried: six tries, 10 s apart, 30 s each (about 4 minutes), then threw,
   and the outer catch ended the run ("could not finish: The operation has timed out"). Measured: one timeout is
   survived (proof 4b); six in a row end the run (proof 4 OLD). So on 2 Dec one read failed six times running.
2. The list filtered by commit missed run #21. It no longer does: re-read 2 Dec just before 14:09, `head_sha=3294b31…` (full SHA) returns
   total_count 2 (#22 main, #21 build/fix-a), and the old script finds #21 today (proof 1 OLD). The miss is therefore
   simulated as recorded on 2 Dec (the filtered list answers `{"total_count":0,"workflow_runs":[]}`), proofs 5 and 6.

## The fix
- a. Get-Json retries a failed or timed-out read every 15 s until a deadline: the run-appears limit (-AppearMinutes,
  10) while finding the run, the run-finishes limit (-FinishMinutes, 75) for everything after; both count from the
  start of the wait, as before. Past it the script refuses and names the limit. A used-up rate limit waits for its
  reset, but not past the limit. The notes read stays informational (three tries, then skipped, as before).
- b. When the filtered list has no run, the workflow's unfiltered list (newest 100) is read and matched in the
  script: same commit, event push, and with -Branch the same branch. Once found, the run is followed by its id.
  The earlier-green lookup (a run that skipped its Windows job) gets the same fallback: same commit, push, conclusion
  success, not this run, and Real-Green unchanged.
- c. checks.yml `already-green`: the same filter test runs on the unfiltered list when the filtered list gave no real
  green run. Any failed read still fails the step (continue-on-error), so nothing is skipped.
- d. The Git helper prints an error record's message, not "$_": a blank git stderr line printed as
  "System.Management.Automation.RemoteException".
- Unchanged: green = the Windows job "checks" concluded success with step "Run every check" success; no force; both
  main checks; every refusal.

## Proof (read-only, -NoPush; old = `git show 3294b31:tools/promote.ps1`, md5 f7a62af9…; new md5 79014a59…)
| # | case | old | new |
|---|------|-----|-----|
| 1 | 3294b31 on build/fix-a (filter lists it today) | finds #21, would promote, exit 0 | same, exit 0 |
| 5 | 3294b31 on build/fix-a, filter misses (sim) | "no Checks run appeared … within 2 minutes", exit 1 | "the workflow's full list has run #21", green, would promote, exit 0 |
| 6 | 413442a any branch, filters miss (sim); newest #20 skipped its job | no run, exit 1 | #20 found, earlier-green fallback finds #19 real green; then REFUSED, main has moved, exit 1 |
| 2 | 90c1c28 | REFUSED, run #15 RED, exit 1 | same, exit 1 |
| 3 | e66c682 (no run at all) | REFUSED, no run within 2 minutes, exit 1 | REFUSED, run-appears limit (2 minutes) reached, exit 1 |
| 4 | 3294b31, first 6 reads time out (sim) | "could not finish: The operation has timed out", exit 2 | retries 6 times at 15 s, finds #21, would promote, exit 0 |
| 4b | 413442a on build/tooling, 1 read times out (sim) | retries, finds #19 (old already survived one) | — |
| 7 | 3294b31, every read times out, appear limit 1 min (sim) | — | REFUSED, "the run-appears limit (1 minutes) was reached while GitHub did not answer a read", exit 1 |

Limits shortened to 1–2 minutes in the no-run and simulated runs to save time and API calls (60 an hour
unauthenticated); the same flags were given to both scripts. The timeouts and the filter miss are simulated by a
wrapper that replaces Invoke-WebRequest for the run (session scratchpad, not committed).

- (d): the old helper on `git pushh` printed "System.Management.Automation.RemoteException" where git wrote a blank
  line; the new helper prints the blank line, as `cmd /c "git pushh 2>&1"` does.
- (c): the step's script, extracted from checks.yml and run in Git Bash against a stand-in gh: filtered miss + full
  list has a real green → `run=` set; both empty → not set; filtered has only a skip-run, full list a real green →
  set; full-list read fails → step exits 1, not set; filtered has a real green → set, full list never read;
  full list has a run that is not real green → not set. It has not run on GitHub yet: its first real run is this
  build's own push (main's run then shows whether `already-green` skipped).
- `tools/checks.ps1 -Only guard,self`: `CHECKS (only guard, self; not the full run): 4 of 4 passed, 0 failed`. The
  full run was not made here (tools only, by the brief); the branch's Checks run makes it at push.
- Push: per the brief, "push" runs the script committed on main today (the old one), unedited.

## Push (2 Dec 2026)
- Committed 2fa61e6 on `build/promote-fix-2` on Preston's "commit". On "push", the script committed on main at the
  time (3294b31's tools/promote.ps1, the old one, blob 22d3f9e3, md5 f7a62af9) ran unedited with
  `-Branch build/promote-fix-2`, 14:33:24–15:01:21. It pushed the branch (`* [new branch] 2fa61e6 -> build/promote-fix-2`),
  waited out the API rate limit (1113 s; the proofs had used the hour's 60 reads), and found run #23 by the filter.
- Checks run #23 (id 46964662994), build/promote-fix-2, push: success, `CHECKS: 46 of 46 passed, 0 failed`; its Windows
  job ran every check. Main moved: `3294b31..2fa61e6 -> main`, no force. `git ls-remote`: main == build/promote-fix-2
  == 2fa61e6.
- Main's run #24 (id 46969773699): `already-green` success, notice "Already green on this commit: run #23 … (found in
  the list filtered by commit)"; the Windows job skipped. The new full-list fallback was not needed and so is still
  unexercised on GitHub.
- No stray RemoteException line in this push's printout; the old script printed git's blank `remote:` lines as such.
- Netlify builds main from 2fa61e6 (no app change; still praxis-v3.351). The live site was not checked (this machine
  cannot reach it).
