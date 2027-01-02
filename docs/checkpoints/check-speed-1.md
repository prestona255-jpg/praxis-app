# CHECK SPEED 1: GitHub's run in four parts (build/check-speed, from main 7f46df7, 27 Dec 2026)

Tools and docs only. No file a reader loads is touched and there is no version change (live stays praxis-v3.366).
Model: Opus 5.6 at medium effort, ultracode off. Gates: fix-red-team and praxis-reviewer, both on Sonnet.
Protocol docs found: CLAUDE.md, PROTOCOL.md, docs/FIX-PROTOCOL.md, docs/studio/lessons.md, docs/gate-design-note.md,
tools/rig/README.md, BETA.md and the seven .claude/agents files. Missing: none.
FIX-PROTOCOL asks for this file at Stage 0; PROTOCOL.md allows no edit before the go-ahead and wins, so it starts here.

## The ruling and its hard limit
Preston, 27 Dec 2026: GitHub's Checks run is split across four parallel Windows jobs that must all pass, before the
preview-address build. Each part runs its checks one at a time. The full set must still pass on the exact commit before
main moves; nothing drops or samples a check, or lets a flaky one count as a pass. tools/promote.ps1 is not edited, nor
the already-green job.

## The five forks
Forks 1 to 4 are the reviewing chat's picks under Preston's deferral of 26 Dec. Fork 5 was tapped by Preston on 27 Dec.
1. A. The joining job reads each part's numbers from its public notes; `checks: read` on that one job, nothing else.
2. A. A run started again with GitHub's re-run button is refused, and the refusal names the attempt. PROTOCOL.md 9 says a
   red run is never run again to turn it green, and that GitHub's own failures are recorded before any fresh run.
3. A. The table of seconds. It may change only the balance.
4. A. One uncounted Chrome start at the head of each part, its result printed. Never a check, never in a count.
5. A. BETA.md: three corrections, no new line (149 lines before and after).

## What was built
- tools/checks.ps1: one plan, made up front, drives the run, and what reported must equal what was planned. `-Part k -Of n`
  runs a part; `-List -Of n` prints the parts and runs nothing. With no argument it runs everything, as before.
  Two new self checks: `parts-exact` and `join-refuses` (80 checks become 82).
- tools/checks-seconds.txt: about how long each check takes (26 Dec, plugged in). Balance only.
- tools/checks-join.ps1: reads GitHub's record of the run and gives the one CHECKS: line. It says how many parts
  there must be; the workflow's matrix must agree, or it refuses.
- tools/checks-join-test.ps1: 53 saved records of a run, 5 good and 48 bad, each bad one refused for its own reason.
- .github/workflows/checks.yml: job `part` (a matrix of four, fail-fast off), then job `checks`, step `Run every check`,
  now the joining script. Those two names are what promote.ps1 (Real-Green) and already-green read as "every check ran and
  passed". The job runs no check itself, and the names stay true because it is success in no other case.

## Why !cancelled() is safe on the joining job
It lets the job run after a red part, so the run says why. It cannot make a red run pass:
1. The script refuses on two sources: GitHub's result for the parts together, and each part's own row in the record.
2. Even if it were wrong, a failed part makes the RUN conclude failure (no job is `continue-on-error`), and both readers
   look at the run's conclusion before they look for the job `checks`: tools/promote.ps1 lines 177 to 179 refuse
   `failure`, `cancelled` and anything but `success`, and Real-Green is first called on line 180; already-green's `pick`
   (checks.yml, `.conclusion == "success"`) drops such a run before its jobs are read.

## The path of the dry run and the push (from the code)
On the word push, the run on build/check-speed finds the dry run's commit already green: already-green looks at push runs
of the same commit on any branch, so the parts and the joining job are skipped and the run is success. promote.ps1 then
finds no real green job in that run (line 180), looks at earlier push runs of the commit (185 to 191) and says "run #A
skipped the Windows job; run #B ran every check". It is the path the -NoPush run of 26 Dec took on 7f46df7: "green -- run
#69 skipped the Windows job; run #68 (id 51977188269) ran every check on this commit and passed".

## Words left as they are, for build 2
tools/promote.ps1 is not edited here and still says "the Windows job": the comments on lines 9, 79 and 183, and the
printed lines 192 and 193. The already-green job says it in its comment and in three printed lines ("The Windows job is
skipped" in the note and in the summary, "the Windows job runs"). Loose, not wrong: the job it names is now the one that joins four.

## Known limits
- The seconds are this laptop's; GitHub's differ a little. A wrong number costs minutes, never a check.
- The parts were cut by an estimate: 15 minutes each, about 17 for the run against 61. UNPROVEN until the dry run.
- A re-run is refused when the parts run again. When the commit already has a real green run, "Re-run all jobs" skips the parts, as
  any later run of that commit does. A push of the same commit to another build branch also still starts a fresh run, as before.
- The joining script waits up to 5 minutes for a part's notes, so a part that dies without notes makes a red run
  5 minutes longer.
- How long a note GitHub keeps is not documented where I looked. A seconds note is under 1,000 characters.
- If GitHub's record stays cut short or contradicts itself, a green run is refused. That costs a new commit, never a pass.
- promote.ps1 now reads six jobs' notes instead of two. Against GitHub's 60 reads an hour without signing in, the red
  rehearsal, the dry run and the push should not be followed too closely. Running out delays or refuses; it cannot promote.
- Only the dry run proves the joining script's own reading of GitHub: the token, the addresses and `checks: read`.
- `checks.ps1 -Only b2 b3` (a space where a comma belongs) used to run b2 and ignore b3; it now stops with exit 1.
- docs/gate-design-note.md:142 quotes the old "25 minutes" words. It is a dated note and stays.

## Reviews of the build (27 Dec, both before the full run)
fix-red-team: no BLOCK, no way found for the joining job to pass over a failed, missing or foreign part. One should-fix:
some conditions of the joining script could be deleted with every saved case still as wanted. Answered with 13 more cases
(40 become 53), and checks.ps1 fails when the test has fewer than 53. Also taken: a job list whose count disagrees
(with all four parts in it) and a part whose steps are not listed yet are read again before they are refused; the re-run wording; three wrong lines in this file.
praxis-reviewer: HOLD on a blank line at the end of this file, the missing "Changes in v1.5" words in PROTOCOL.md and the
re-run wording; nothing wrong in the logic. All three done. On the changes: fix-red-team CLEAR, praxis-reviewer PASS.

## Proofs
a. Parts exact, n=4 on this tree: 82 checks, 82 different, none in two parts; the names are the full list's. The same
   with the table deleted, with a line for `rig no-such-check`, and with lines that cannot be read. With one suite added
   and one removed: 82 of 82, `rig zz-new` in, `rig y3` out. n=1 is the full list in order. Broken copies: a part that
   drops `rig y3` reads '"rig y3" is in no part'; one that doubles it, '"rig y3" is in part 1 and part 2'; a plan that
   misses a suite, 'the plan has 75 ...; the tree has 76'. All FAIL self parts-exact.
b. The list with no -Part against the names main's script printed on 26 Dec, line by line: the 80, in order, plus
   `self parts-exact` and `self join-refuses`. `-Only parse,kit-test,r1-test` on the old and the new script: identical
   output. Bad arguments (part 0, part 5 of 4, no -Of, a word, with -Only) all stop with exit 2.
c. On a small copy with 5 suites, `motion-switch` broken: part 4 printed `PART 4 OF 4: 12 of 13 passed, 1 failed (...);
   NOT the full run` and exited 1. The four real parts joined: `CHECKS: 45 of 45 passed, 0 failed`, exit 0; with the
   broken part 4: `CHECKS: 44 of 45 passed, 1 failed`, exit 1. PRAXIS_PROVE_RED: exit 1. With the rig's launcher gone the
   first start printed FAILED and changed no count; the real suites then failed by themselves.
d. The joining script on 53 saved records: 53 of 53. Copies of it with one condition taken out each fail the test by
   their own cases (the exit code always 0; the conclusion, the step, the attempt, GitHub's own result, the names, the
   fingerprint, the sum, a fifth or doubled part, saved replies on GitHub, a final no forgotten, and the six the red-team
   named).
e. tools/promote.ps1 md5 b23bbfcf220f8efe8fdb60023a972121 before and after. The already-green job: no line changed (its
   text hashes the same in both versions). In permissions, one block added, on the job `checks` only:
   `contents: read`, `actions: read`, `checks: read`.
f. The full local run on the final files: `CHECKS: 82 of 82 passed, 0 failed`, exit 0, 66 minutes
   (27 Dec 2026, laptop on power, one run). The md5 of the four tools files and checks.yml is the same before and after it.

## Rehearsal and push (28 Dec 2026)
Read from GitHub's public API on 29 Dec 2026 (times in UTC); the lines marked "session" are what the build's session printed, which
GitHub does not hold.
- Run #70 (id 52398146421), the throwaway commit 18aa35c on build/check-speed-red, 22:21:46 to 22:38:54, 17.1 min: failure. Part 1
  "20 of 21 passed, 1 failed -- failed: harness kit-test" (broken on purpose); parts 2, 3 and 4 passed; the job `checks` failed with
  `CHECKS: 81 of 82 passed, 1 failed` and four REFUSED lines, each naming part 1 or the parts together. Session: promote.ps1
  -NoPush "REFUSED -- run #70 is RED".
- Run #71 (id 52398146564), commit 4e46ca2 on build/check-speed-dry, 22:21:46 to 22:39:10, 17.4 min: success. Parts 1 to 4 took
  16.9, 16.9, 16.6 and 16.2 min, the joining 0.3. `CHECKS: 82 of 82 passed, 0 failed`.
- Run #72 (id 52401448631), 4e46ca2 on build/check-speed, 10 s, and run #73 (id 52401628135), 4e46ca2 on main, 11 s: success, the parts
  and the joining job skipped, as the dry run's commit was already green. Session: "PROMOTE: green -- run #72 skipped the Windows
  job; run #71 (id 52398146564) ran every check on this commit and passed", then "PROMOTE: DONE -- main is 4e46ca2".
