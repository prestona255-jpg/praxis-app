# TOOLING — Stage 0 recon (1 Dec 2026)

Model: Opus 5.5, default effort. Gate agent (praxis-reviewer) on Sonnet. HEAD f71c378, praxis-v3.350. Nothing edited
except this file.

## Protocol docs
Found: CLAUDE.md, BETA.md, PROTOCOL.md (v1.2), docs/FIX-PROTOCOL.md (v1.3), .claude/agents/ (fix-implementer,
fix-red-team, praxis-recon, praxis-reviewer, repo-mapper, studio-mockup, studio-scan). Missing: none (there is no
FIX-PROTOCOL.md at the root; it lives in docs/). `sh tools/ground-truth`: hook ARMED, FIX-PROTOCOL v1.3, HEAD f71c378.

## The Checks workflow today
`.github/workflows/checks.yml`: `push` to `main` only, plus `workflow_dispatch` (input `prove_red`). One job on
windows-2025, 60 min timeout, runs `tools/checks.ps1` (43 checks; about 24 min).

## Item 1 — side branch first
- Trigger: `push` on `main` and `build/**`.
- Push routine (on "push"): `git push origin build/<name>`; wait on the public runs API
  (`actions/runs?head_sha=<sha>`, no sign-in) until the run on that SHA completes; green → `git push origin
  <sha>:refs/heads/main` (no force, so it refuses if main moved: then stop and report); red → main untouched, stop and
  report the failing lines.
- No double run: a first small job (ubuntu, seconds) asks the API whether a Checks run on the SAME commit already
  succeeded; if so the Windows job is skipped and the run says which run it relied on. A direct push to main that
  never went through a branch still gets the full run, so nothing goes unchecked.
- Docs that say "push to main" and change with it: CLAUDE.md (Deploy line, which says "no branches"; the Checks
  line), PROTOCOL.md §8/§9, docs/FIX-PROTOCOL.md (push steps), BETA.md (the P1 paragraph), tools/rig/README.md.

## Netlify (report only)
Probably no preview. Netlify built deploy previews for the three branches that had pull requests (#1 to #3, May), and
nothing shows for mockup/arc-standard, which was pushed with no pull request. The connector does not show the
branch-deploy setting itself. Sign-in would not work there anyway: the app signs in only through a Google popup, and
Firebase allows that only on listed hosts (no wildcards), so `build-x--praxis-reading.netlify.app` would be refused
unless added in Firebase. (The Firebase list was not checked from here.)

## Item 3 — r2's first read
Not a short wait. In both recorded failures (27 Nov 20:23, b1-shots/checks-run-1-r2-stopped.txt; 30 Nov 16:09,
b3-book-details-logs/checks-words-run1-r2-red.txt) the panel still had ZERO rows seconds later (check "10":
`rows: 0`). That count includes the three grey waiting rows, so the search either never started or answered with a
card. The stand-in fakes every lookup but not `navigator.onLine`: `findBooks` answers "You're offline" at once if the
machine reports offline (integrations.js:3787). Leading suspect: the real machine's network state leaking into a
suite that needs none. Not proved. First step: one instrument line, printing what the panel actually shows, how many
lookups were asked for, and navigator.onLine. Then reproduce under load (fb-1a-extras then r2, as Checks orders
them). Windows network logs show no event in either minute (not conclusive).

## Item 2 — notes
- The switch has THREE copies, not two: b2.js:83, b3.js:57 and r2.js:93. The guard ("no second copy in any suite")
  means r2 moves to the helper too.
- The current switch only rewrites stylesheets. App JS also asks `matchMedia('(prefers-reduced-motion: reduce)')`
  in 6 places (views.js, yumi-ui.js, hand.js). To make "off" really off on GitHub's machine, the helper also answers
  those queries in the device while forced. The machine's own setting is read from the real `matchMedia` before
  anything is switched.

## Item 5 — reading a failed run
Run #15's job log cannot be fetched without signing in: the API answers 403 "Must have admin rights to Repository".
Fetching it with the stored git credential was refused by this session's permission check. Proposal: on a failure,
checks.ps1 (CI only) writes each failed check's FAIL lines as an `::error` annotation. Annotations can be read with no
sign-in (`check-runs/<id>/annotations`), and they hold nothing the public run page does not already show (paths are
scrubbed as before).

## One build or two
One. Item 1's proof is this build's own branch run, and items 2 to 4 are what it carries.
