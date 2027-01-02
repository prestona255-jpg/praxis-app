# PREVIEW-ADDRESS — a preview Preston can open before "commit"

PREVIEW-ADDRESS STARTED 28 Dec 2026. Branch `build/preview-address`, worktree `praxis-preview`, base 4e46ca2 (praxis-v3.366).
Tools and docs only: no file a reader loads changes, and `sw.js` is not bumped.

## The recon's short answer (24 Dec 2026, written against e3075be; `preview-recon.txt`, md5 f3b9c0c4226673622fc5858004c58cf7)
A preview before "commit" needs one fixed branch, `preview`, filled from the staged files, and two one-time hand steps (a Netlify branch
deploy, a Firebase domain). It uses the same accounts and cloud as the live site. Two traps had to be designed out: a phone keeps the
OLD build when a new one carries the same version, and a deep read started on a preview is run by the LIVE site's function.

## Rulings (Preston, 24 Dec 2026; R2 made stricter 28 Dec)
- R1: one fixed branch, `preview`, filled from a build's staged files; https://preview--praxis-reading.netlify.app. The throwaway
  commit is allowed there only, is never merged and never forced; its parent is the last preview commit.
- R2: the test account (prestonpraxistest) by default. Preston's main account only when the tool prints MAIN ACCOUNT ALLOWED. TEST
  ACCOUNT ONLY when the change against main touches js/, netlify/, firestore.rules, index.html, sw.js beyond its version line, and
  (28 Dec) vendor/, assets/marks.js or netlify.toml.
- R3: Yumi and photos are to work on a preview; deep reads are not. No paid deep read in this build.
- R4: a stamp page, and the staged diff's md5 (first 8) on the end of CACHE_VERSION in the deployed copy only.
- Taken as recommended: a preview at every commit stop of a build that changes a file a reader loads or a function; a failed preview does
  not hold the stop but is reported; one build, with a hard stop after Stage 0.

Preston's four one-time hand steps are done, on Preston's word (24 Dec); this build read none of them in a console: Netlify builds the
branch `preview` as a branch deploy; Firebase lists preview--praxis-reading.netlify.app; the browser API key has no website limit;
`PRAXIS_DEEP_READ_UIDS` is `none` for branch deploys. "Deep reads are off on previews" rests on that last one.

## Stage 0, 28 Dec 2026
- `tools/preview-address` (e3075be) had 0 commits past its base and no changed, untracked or ignored file; it was not on GitHub. Deleted.
- Main fetched with the ruled command: 4e46ca2. `refs/remotes/origin/main` read 4e46ca2 before and after.
- Preview commit a47704d3b5d8e9379fb0ef0dc6f54d47c324248c, no parent, tree a462cdee. Against main: `preview-stamp.html` +10, `sw.js` one
  line (`praxis-v3.366` to `praxis-v3.366-s0a`), nothing else. Pushed to `refs/heads/preview`, no force.
- `git ls-remote`: main 4e46ca2 before and after; `preview` absent before, a47704d after. The worktree's files, index, branch and `sw.js`:
  the same hashes before and after. Checks runs for a47704d: 0 (one GitHub read, 5:03 PM US Central).
- Not opened from this computer: curl gives 000, exit 56, for the preview and for the live site.
- **Sign-in on the preview address is PROVEN** (Preston, 28 Dec): after Google sign-in as the test account, `#profile` showed the invite
  gate ("Praxis is a small beta right now") with Sign out. The test account is not on `betaAllowlist` yet; that step is Preston's, owed.
- The chat read the preview's `sw.js` as praxis-v3.366-s0a, saw the stamp page load, and read the live site as still praxis-v3.366.
- **NOT WALKED** (moved to the commit stop by Preston's choice): the shelf count; one book search; one message to Yumi; the version on
  `#diag`. Nobody has seen a function answer on a preview.

## What was built
- `tools/preview.ps1`: the header says what it does, what it refuses and its exit codes. It reads a copy of the build's index, never the
  index itself, and prints a hash of the build's files, index, branch and commit from the start and the end of every run, refusals too.
- `tools/preview-test.ps1`, started by `tools/preview-test`: the check `harness preview-test`, one line in `$Harnesses`; the full set goes
  from 82 to 83. Five groups of cases side by side, each on its own made-up repo and origin under %TEMP%; no network.
- `tools/checks-seconds.txt` does not name the new check, so it counts as 1 second when GitHub's four parts are evened out (it takes
  80 to 150 here; its limit is 300). It is still in exactly one part. Give it its real seconds at the next refresh of that file.

## The test can fail: 14 broken copies of the tool, 28 Dec 2026 (each run through `-Tool`; 72 cases on the real one)
| Broken copy | Failed by |
|---|---|
| no check of the diff file | staged files moved on; edits not staged |
| the parent left out | its one parent is the last preview commit |
| js/ off the account list | a js/ file turns the account line |
| the tool writes to the build's index | the build is unchanged (every run) |
| no secret names | .env.live, .pem, .key, service-account |
| no .gitignore check | an ignored file, added by force |
| a second version line let through | the version line twice; set again lower down |
| no refusal of another branch's preview | another branch's preview |
| vendor/ off the account list | a change to vendor/lib.js |
| sw.js not compared | sw.js beyond its version line |
| the change measured against the branch, not main | js/ already committed on the branch; main has a js/ fix this build lacks |
| the change measured from where the branch left main | main has a js/ fix this build lacks |
| the first name sent to git bare | an ignored file that sorts first, on a UTF-8 console |
| .gitignore read from the disk, not the staged files | an ignored file, its rule taken out by an edit that is not staged |

## The two reviews (28 Dec 2026, on the staged tree), and what was done
`fix-red-team`, three that blocked, each reproduced, each fixed:
1. The test counted git's own files as the build's when %TEMP% is a short path, as on GitHub's machines (RUNNER~1). `.git` is now left out
   by name. Group 1 run with %TEMP% set to a short path: 18 of 18.
2. On a UTF-8 console the .gitignore check missed the first added file. Fixed, with a case.
3. A build behind main got MAIN ACCOUNT ALLOWED although main held a js/ fix it lacked. R2 says "against main", so the staged tree is now
   compared with main as it is, which can only be stricter. A case added.
Also fixed: the .gitignore check now reads the STAGED rules (a case added); a run whose build changed during the push says whether the push
landed. The tool as first staged fails the three new cases. `praxis-reviewer` held on wording only: two older lines in CLAUDE.md
(only main ships; nothing pushed before "push") and one in y1-deep-read-engine.md now name the preview; refused runs now print both hashes.
Second pass on the fixed tree: `fix-red-team` clean; `praxis-reviewer` held on one sentence more (the exception in CLAUDE.md must cover "push" too), fixed in its own words.
**Not decided here, for Preston:** a new `_redirects` or `_headers` file, or a new page at the root, is not on R2's list, so it gets MAIN
ACCOUNT ALLOWED (reproduced by the red-team with `_redirects` and a root page).

## Known limits
- netlify.app is blocked on school wifi, and this computer cannot open the site: Preston's phone is the only check that a preview works.
- Anyone with the link can open a preview, and the staged files are on public GitHub, before "commit".
- One address: a second build's preview replaces the first, and only with `-Replace`.
- A preview uses the live accounts and cloud. What it saves is saved for real.
- The stamp shows what is deployed; `#diag` shows what the phone is running.
- The tool says the push landed. It cannot say Netlify built it.
- The secret check reads file NAMES, not what is in them.

## The phone path at the commit stop (Preston; mobile data or home wifi)
0. OWED FIRST: in the Firebase console, Firestore, add the test account to `betaAllowlist`.
1. On the preview tab, signed in as prestonpraxistest: open Shelf. PASS: the same number of books that account shows on the live site.
2. Find a book: search one title. PASS: results show. Do not add it.
3. Send Yumi one short message. PASS: she answers. (One small paid call.)
4. `#diag`. PASS before a reload: praxis-v3.366-s0a.
5. The bar "A new version of Praxis is ready" shows; tap Reload, then open `#diag` again. PASS: the new name from the report,
   praxis-v3.366- and eight characters.
If step 4 already shows the new name (a fresh tab loads the newest copy), the Reload bar was not tested: say so.
Do not open Lenses (a first visit can start a paid quick read) and do not start a deep read.

## Owed push records
Neither the check-speed-1 record nor the lens-sky-return record was found as an uncommitted change in any worktree. Neither rides here.

## The full checks run (28 Dec 2026, once, on this laptop)
`CHECKS: 83 of 83 passed, 0 failed`, exit 0; preview-test 72 of 72 in 81.9 s. The only edit after it is this section. The block of the first
real preview is in the commit-stop report: it names the md5 of the staged diff, so it cannot sit inside it.

## Push (29 Dec 2026)
Read from GitHub's public API on 29 Dec 2026 (times in UTC). Run #74 (id 52586154119), commit 31eec42 on build/preview-address, 18:29:51 to
18:47:20, 17.5 min: success, `CHECKS: 83 of 83 passed, 0 failed`, the four parts 17.0, 16.0, 16.8 and 16.0 min; preview-test passed on
GitHub's machine in 33.0 s (part 1). Run #75 (id 52589478431), the same commit on main, 9 s, its parts skipped. Main moved from
4e46ca2 (run #73) to 31eec42.
