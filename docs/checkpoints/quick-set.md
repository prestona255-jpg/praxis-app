# QUICK SET (built 1 Jan 2027 on 72fa0a4; tools and docs only, no version bump)

The quick set before "commit", the full set on GitHub at "push", and one more run alone for a suite or harness that fails.

## The rulings
- **31 Dec 2026.** Before a commit stop the laptop runs only a quick set. The full set runs on GitHub's four parts at the push, which
  `tools/promote.ps1` already waits for before it moves main. A failure there is fixed by a new commit on the same branch before main
  moves. A DATA build's quick set also holds a fixed, named DATA SET. On a day main moved, the full set runs once on the laptop at the
  end of the day, gating nothing. "commit" and "push" may come in one line once a commit stop has been read, with the commit proven
  equal to what was staged.
- **1 Jan 2027, the retry rule**, after Y5a's first push was refused by a test Y5a had not touched (run #76, y2b K8, the test's own
  timing): a rig suite or harness that fails is run once more alone, the alone run decides, and every such case is listed. It holds
  everywhere the checks script runs.
- **1 Jan 2027, with the go:** the one line "commit and push" holds for DATA builds too; r3, y2a and y4-resume join the DATA SET.
- **The hard limit.** The full set passes on the exact commit before main moves. A check that fails alone never passes. Nothing is
  dropped or sampled. A run that ends red is never run again to turn it green.

## The quick set
The rule is in PROTOCOL.md 9. In short: `parse,self,phone-gate` (and the guard, always), every name on the brief's `QUICK SET:` line,
every suite or harness whose own file the build adds or changes, and for a DATA build the DATA SET. Names are added, never dropped.
A brief carries one line, `QUICK SET: <names>`, and one word: DATA, LOOK-ONLY, TOOLS or DOCS.

**The DATA SET, 27 names, and why each group is in it:**
- Saving while a write cannot land: d1a, fb-1a, fb-1a-extras, rig-close, r3.
- Two devices, merges and wrong clocks: forgotten-merge-laptop, forgotten-merge-phone, forgotten-stale, forgotten-clock-ahead,
  forgotten-clock-behind, lens-return-sync-laptop, lens-return-sync-phone, y5-second-sync.
- What is sent, paid for and kept on the server: lost-send, y1a, y1b, y2a, y2b, y4-hold, y4-keep, y4-consent, y4-resume.
- The five harnesses, for deleting, exporting, size limits, lens data and the cloud merge: delete-test, export-test, ceiling-core-test,
  lens-data-test, fx1c-sim.

The check-speed chat chose the first 24 from each suite's own opening lines; Preston added r3, y2a and y4-resume on 1 Jan. It is his
to change. y4-read is not in it: a brief names it when a build touches the read.

**About how long**, from tools/checks-seconds.txt: parse, self and the phone gate about 6 minutes, the DATA SET about 23, and the
build's own suites on top. The full set has two figures: about 76 minutes, the sum of that table as it stood at 72fa0a4, and the
earlier 68, the brief's figure, from before Y5a (the same table without Y5a's five suites adds up to 67).

## One more run, alone
- A rig suite or harness that fails is run once more, by the same command, fresh, with the same time limit, after every other check
  of that run has finished. One at a time, in order. That run decides.
- Not run again: the guard, a parse check, a self check; a check that ran out of its time; and any check at all when more than three
  of one run failed. "One run" is one run of the script, so on GitHub the count is made in each part.
- A suite that `tools/rig/run.ps1` ended at its own limit (900 s, shorter than the script's 1000) ran out of its time too.
- It stays one record. Passed alone: it passes, "failed first, passed alone", with both runs' seconds added. Failed again: it fails,
  "failed twice", and holds the failing lines of both.
- Every run prints `AGAIN ALONE: <names>` with the first failing lines under it, or `AGAIN ALONE: none`, just before its last line. On GitHub
  each is also a note, `Praxis again alone`, and its summary row says so.

**What it is for.** One fault, a test with a fixed wait on a slow machine, stopped work four times: y3 on 26 Dec, y4-talk and fix-a on
29 and 30 Dec, y2b on 1 Jan.

**What it costs.** On GitHub a part already runs one check at a time, so the second run is a plain second try. A real fault that
shows one time in three would now stop one push in nine, not one in three. Against that: every case is listed with its failing
lines; each becomes an Issue before the next build's commit stop; a check out of time is not tried again; and more than three
failures are not tried again. The rule has not yet been seen at work on GitHub itself, only in the self check, in two
runs by hand on a throwaway copy (a suite broken for good failed twice; a harness broken once passed alone), and in one part run here
with GitHub's marks on, before the commit stop.

**Known limits** (the red team's findings 8, 9 and 10):
- A second run that hangs can take up to 15 minutes. Three in one part can pass GitHub's 45-minute limit for a part. What is seen
  then: that part is cancelled at 45 minutes, the run is red, and the part has no notes, so nothing says which checks failed.
- `tools/promote.ps1` prints the notes of the run it waited for. When that run skipped its parts because an earlier run had passed,
  any `Praxis again alone` note is on the earlier run. So "there was none" is said only when all four `Praxis part` notes were printed.
- GitHub's note for a check that failed twice is held to 40 lines and 6,000 characters, the first run's lines first. A long first
  failure can push the second run's lines out of the note. They are still in the job's own log.
- If the second-run step itself breaks (a log file that cannot be moved, say), the script ends "could not finish", exit 2: red, with
  no notes, not even for the first failures. They are in the job's log.
- `self again-alone` has no line in the timing table, so the parts count it as 1 second; it takes about half a minute.

**What holds a commit stop.** Any check of the quick set that ends FAIL: one that failed twice, and also one that fails and is not run
again (the guard, a parse check, a self check, out of time, or more than three failures).

## The self check
`self again-alone` runs `tools/checks-again-test.ps1`: 13 cases on made-up checks in a made-up tree, with a byte-for-byte copy of the
script. It counts from the made-up checks themselves how often and in what order they ran. About half a minute here. It was run on 13
copies of the script, each broken in one way, and failed on every one: no second run; no limit of three; a harness out of time run
again; a suite out of time run again; a parse check run again; a self check run again; the note under another name; the exit code from the first runs; the
second run at once and not at the end; the first log left in place; the limit not counting a parse check; the seconds not added; a
second failure taken as a pass.

## What the quick set gives up
1. The second machine before main moves. A suite the build did not change now runs once before the push lands, on GitHub, where before
   it also ran here. The end-of-day run gives that second look back, after the fact. y3's fault of 25 Dec showed on this laptop when it
   ran alone and hid when the laptop was busy (docs/checkpoints/lens-sky-return.md).
2. A failure in the full set now shows after the commit, about 17 minutes into the push. So a branch can carry a fix commit, and
   main's history can hold a commit whose own run was red, under a tip that was green.
3. The commit stop no longer carries a full-set line. "commit" no longer means that everything passed.
4. When GitHub cannot be read there is no local proof. The plain full run is the fallback.
5. A break in a shared file, in a room the build did not name, is found at the push and not before the commit. The phone gate still
   opens every room here first.

## The end-of-day full run
It gives back the second machine. Preston says `full run` when he is done for the day; the steps are in PROTOCOL.md 9. The result is
kept in `Downloads\praxis-full-run.txt`. A check that fails there, or one named on its AGAIN ALONE line, means the two machines
disagree about a commit GitHub passed. It is a finding to look into before the next build's commit stop, never a reason to run again.

## "commit and push" in one line
Every commit stop carries `STAGED TREE: <id>`, the id of exactly what was staged. After the commit, `git rev-parse HEAD^{tree}` must print
the same id, which proves that the commit holds that and nothing else; only then does the push start. Either word alone still works as
before.

## The parked work
Check speed 3 sits uncommitted in `C:\Users\pallen\Desktop\praxis-checks`, and this build changed nothing there. Saved on 1 Jan: its
patch, `Downloads\check-speed-3-parked.patch` (66,185 bytes, md5 3da5832608a5a376f5d317f1c686fbce), and its three untracked files in
`Downloads\check-speed-3-parked\`.
- Carried here: the push records of check speed 1 (runs #70 to #73) and of the preview address (runs #74 and #75).
- Not carried: the lens sky's push record. Y5a had already added a shorter one, so it does not apply. The fuller one, with the run
  ids, the times, run #69 and the two commits, is in the saved patch.
- The rest stays parked. The y4-talk fix goes to the tests-only build, made again on the file as it then stands. Check speed 3 is taken
  up only on Preston's word.
- The saved patch will not apply cleanly after this build, because both change CLAUDE.md, PROTOCOL.md and tools/checks.ps1. It is a
  reference to rebuild from.

## The cap
Ruled 1 Jan 2027: after this build and one tests-only build, no more speed or tooling builds until Preston's dad has read.

## Not done here
- No app file, no version bump, no change to what any check checks.
- No fix to any test's wait: the tests-only build (Issues #109, #132, #138, #139, #140, #142).
- No change to how GitHub starts or joins the parts, to what counts as green, or to tools/promote.ps1.
- No refresh of the whole timing table: the five y5 suites and preview-test only, from run #77. y5-sky-evening was already 160.
- No full run here before this build's commit or push, and no side-by-side run.
- No script for the end-of-day run.
- Nothing of Y5b.
