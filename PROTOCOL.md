# PROTOCOL.md — Praxis Wave Build Protocol

**Version:** 1.7
**Applies to:** every surface conversion and feature wave in praxis-app.
**Read this first, every wave. Obey it exactly. It overrides convenience, momentum, and your own judgment about what would be faster.**

> **Changes in v1.7** (QUICK SET, ruled 31 Dec 2026 and 1 Jan 2027):
> - §9: before "commit" this machine runs the build's quick set, with the named DATA SET for a DATA build; the full set runs on GitHub at "push".
> - §9: on a day main moved, the full set runs here once at the end of the day, gating nothing.
> - §9: Preston may give both words in one line, `commit and push`; every commit stop carries a STAGED TREE line to prove the commit by.
> - §9: a rig suite or harness that fails is run once more alone and that run decides, every case listed.

> **Changes in v1.6** (PREVIEW-ADDRESS, ruled 24 and 28 Dec 2026):
> - §8, §9: before "commit", a build's staged files go up on one preview address Preston opens on his phone (`tools/preview.ps1`). Its throwaway commit, on the branch `preview` only, is the one exception to "no commit before the word".

> **Changes in v1.5** (CHECK SPEED 1, ruled 27 Dec 2026):
> - §9: GitHub's Checks run is four parts side by side, and the job `checks` passes only when all four ran every check and passed. A red run is never run again to turn it green; its cause is found first.

> **Changes in v1.4** (ruled 23 Dec 2026, written here 24 Dec, Issues #104):
> - §1, §2: **one recon pass, then build** (CLAUDE.md, "How we work"). BOX 1 is one read-only pass that runs Stage 0 and the plan's red-team together and brings every question back at once. Once Preston has answered, the build runs to the commit stop; it halts again only for a mechanical halt or a new fork. Where a HOLD below says otherwise, this rule wins.

> **Changes in v1.1** (learned from Wave 7):
> - BOX 1 now requires a **mockup-derived fidelity manifest** for any wave with a design target — enumerated from the file (never from memory), presented for Preston's approval at the HALT, and mapped against the build row-by-row (§2, §3).
> - §4: the **759 responsive reflow is a built deliverable**, not a verify-only afterthought — build it, then verify at true 390.
> - §9: **live-deployed-bundle verification** is required after push (fetch the deployed origin, not the local server), and byte reconciliation is done via `git diff --stat` (fully determined) rather than summed self-reports.

> **Changes in v1.3** (TOOLING, 2026-12-01):
> - §8, §9: a build is committed on `build/<name>`; "push" runs `tools/promote.ps1`, which pushes the branch, waits for its Checks run and moves main to the same commit only on green. One-room checks while working, the full checks once at the end. How to read a failed run without signing in.

> **Changes in v1.2** (canon update, 2026-09-03):
> - §9: named how the live-deployed-bundle verification is **discharged when the build machine cannot reach the origin** — it is never dropped and never claimed.

---

## 0. How this is invoked

Preston pastes a four-line wave header:

```
Read PROTOCOL.md and obey it exactly.
This wave's scope: [surfaces / files].
Out of scope this wave: [adjacent things to NOT touch].
Begin BOX 1. Do not proceed past the HALT.
```

The header carries no rules. All rules live in this file. If the header and this file conflict, this file wins. If scope is ambiguous or the declared anchors don't exist as described, HALT and ask before doing any recon. Do not guess.

---

## 1. The three-box rhythm

Every wave is three pastes, three boxes, in order. You never collapse two boxes into one turn.

- **BOX 1 — RECON → HALT.** One read-only pass: Stage 0 and the plan's red-team together, every question at once. Read, report, stop. Zero edits.
- **BOX 2 — BUILD → per-surface HOLD.** One surface at a time, each behind a PASS/FAIL gate.
- **BOX 3 — CLOSE-OUT.** Summary, decision log, version bump, commit on explicit instruction, live verify.

**There is one recon pass, not two** (v1.4). After Preston answers BOX 1 the build runs to the commit stop without another gate, unless a mechanical halt (CLAUDE.md) or a new fork stops it. So the per-surface HOLDs of §3 no longer stop the build: each surface's evidence and manifest map are gathered as it goes and presented at the commit stop, and a divergence that needs Preston's decision is a new fork. "commit" and "push" stay two separate words from Preston, which he may give in one line (§9).

A **HALT** is a full stop that ends your turn and waits for Preston. A **HOLD** is a checkpoint inside BOX 2 where you present one surface's evidence and wait for PASS before touching the next surface.

---

## 2. BOX 1 — Recon

Goal: prove you understand each surface before you change it. Output only, zero edits.

Per file in scope, report:
- Full path and current byte size.
- The exact anchors you'll edit — function name + approximate line, selector, or block — quoted from the file.
- Grep counts for every pattern you intend to add or remove.
- Confirmation the file sits in the current router path (`renderRoute()` in `views.js`, ~line 343), where relevant.
- Any drift you notice that this wave did NOT introduce → flag as a separate task. Do not fold it into this wave.

**Mockup-derived fidelity manifest — required for any surface that has a design/mockup file.** Fidelity means fidelity to the file, not to memory. For each such surface:
- **Read the actual mockup file the build targets** — the one in the repo (e.g. `design/…`). Not this document, not an earlier copy, not your recollection. If two candidate files exist (a zip vs. a prior export), HALT and ask which is the source of truth before enumerating. Never average them or pick one silently.
- **Enumerate every visible element the file defines**, top to bottom, as concrete numbered rows: each structural region + its layout (column / slide-over / grid / full-bleed); every control, button, tab, toggle, pill, chip, field, orb, FAB; every text element + its literal role/label (header, eyebrow, note, meta, caption); every distinct state the mockup shows (empty, flagged, active, seeded); the color/material intent per element (glass vs. solid ground, cyan vs. gold accent); and the type treatment (serif-italic vs. sans).
- **This numbered manifest, derived from the file, IS the fidelity contract for the wave.** It replaces any checklist written from memory. The build maps against it in BOX 2 (§3), and every divergence becomes a decision row for Preston — no divergence is decided silently during the build.
- **Present the full manifest in the BOX 1 HALT report — it is Preston's to review and approve *before* any build begins.** An unreviewed manifest can silently omit an element the mockup actually has, and that element then never becomes a `MISSING` row because the contract itself is blind to it. Preston's sign-off at the HALT is the only check against a blind contract. The manifest is a deliverable, not internal scratch.

Then, per surface, compute and state:
- **Expected byte delta** — your pre-computed estimate of the size change, with reasoning. This is what Preston verifies against later.
- The parse-check method you'll use (§7).

End BOX 1 with the literal line `HALT — awaiting go-ahead for BOX 2.` Nothing edited, nothing committed. Wait.

---

## 3. BOX 2 — Build

One surface at a time. For each surface, in order:

1. Make the edit.
2. Run the parse check (§7). Paste the **actual output**.
3. Report **actual byte delta** beside the **expected** from BOX 1. If they diverge materially, explain why before proceeding.
4. Run render verification (§4) — desktop AND mobile 390. Attach the artifact, not a narrative.
5. **Map the build to the fidelity manifest (§2), row by row.** Mark each row: `BUILT-EXACT` (cite the selector / computed proof), `DIVERGES` (state exactly how and why), `DEFERRED` (state why — e.g. no data-model field), or `MISSING` (in the mockup, not in the build). No row left unmarked. "Looks close" is not a mark.
6. Present a **PASS / FAIL** verdict for the surface with the evidence above.

**Every `DIVERGES`, `DEFERRED`, and `MISSING` row is a decision row for Preston at the HOLD** — and a `MISSING` element (present in the mockup, absent from the build) blocks PASS unless Preston reclassifies it as an accepted `DEFERRED`. A divergence discovered during the build and silently kept is a protocol violation — surface it, don't absorb it. (This is the exact failure Wave 7 hit: divergences appeared in the agent's narrative after the build instead of being ruled on up front.)

**FAIL → revert that surface immediately.** Do not proceed to the next surface. Report what failed and stop at a HOLD.

**PASS → HOLD.** Present the evidence and the manifest map, wait for Preston's go-ahead, then move to the next surface. **One question maximum per HOLD.**

**Judgment clause:** if the parse check surfaces a pre-existing error the current surface did not introduce (matches drift flagged in BOX 1), do NOT auto-revert a clean edit. Flag it, keep the clean edit, note it for a separate task.

---

## 4. Render verification — desktop + mobile, as artifact

"I checked the render" is never accepted. You produce evidence.

Mechanism: drive the **Claude_Preview MCP** against the **PowerShell HttpListener** static server. **Seed representative state first** — enough real data that every element and every mockup state (empty, seeded, flagged, active) actually populates. An unseeded surface renders false-empty and proves nothing. For each surface:

- **Desktop pass:** load the surface, capture a screenshot or assert on the rendered DOM — a specific selector present, expected text, or expected computed style.
- **Mobile pass — a BUILT deliverable, not a verify-only afterthought, and its own named step:** **build the responsive reflow at the 759 breakpoint** in the same wave/commit, then verify at **true 390** (CDP width emulation, real `clientWidth=390`). A surface does not PASS until the reflow is built and the 390 render is green. Rendering at 390 on an inherited layout without building the reflow is **not** a pass — Wave 7 slid through on a layout that happened to work, which was luck, not instruction.

On any re-render after a fix, fully clear SW registrations + caches (→0) and reload before capturing.

If the Preview MCP or the server is unreachable, that is a **FAIL** for the surface. Say so plainly. Never declare PASS on an unverified render.

---

## 5. Autonomy contract — what you decide vs. what stops the build

During BOX 2, you decide every **reversible, local implementation question yourself** and log it in the BOX 3 decision log. You do NOT stop to ask about: variable names, edit ordering within a surface, whitespace, which equivalent selector to target, how to structure a helper, minor refactors that don't cross the HALT list. Deciding these and moving is the job. Stopping to ask about them is the failure.

You HALT — full stop, end turn, wait — **only** for items on the HALT list (§6). Nothing else earns a stop.

Note the boundary with §3: a *fidelity divergence* from the mockup is never a silent local decision — it is always surfaced as a decision row at the HOLD. Deciding how to implement a row is yours; deciding whether to depart from the mockup is Preston's.

---

## 6. THE HALT LIST (load-bearing — the whole protocol rests here)

Stop and wait for Preston before doing any of the following. No exceptions, no "it was obviously fine."

1. **Byte-locked foundation files.** Any change to `lumen-amber.css` (locked at **11,953 B**, MD5 `631bc2aa…` since L1.2b — re-baselined from 12,662 B by the flat pass, ruling A as amended, 2026-10-29; from 14,966 B at L1.1 by Preston's F2 ruling, 2026-10-27) or `marks.js` (locked at **10,255 B**). If a wave appears to require touching these, HALT and say why. *(lumen-amber re-baselined 14,681 → 14,966 B at R-POLISH B3: AES-1 dropped the `var(--mk-glow)` read at `:177` so mark glows resolve to one gold app-wide — a single ruled line, authorised by Preston at the B3 Stage-0 rulings, recorded here at the ship commit as ruled. `marks.js` itself was NOT touched.)*
2. **Yumi covenant.** Anything touching the covenant path — `assembleContextData` lines **222–226**, Yumi's **cyan-only** color, the **never-summarizes** behavior. The covenant is a constraint, not a decision. Never bypass it, never "improve" it, never let another surface's change alter it.
3. **The six load-bearing principles.** Any change that would violate: (1) Yumi never summarizes books; (2) Notebook is structurally private; (3) one Book Artifact per user per book; (4) stars de-emphasized, no follower counts as primary UI; (5) no asymmetric knowledge; (6) Knowledge Arcs are intersectional by design. (Canonical articulation + enforcement seams: `docs/PRINCIPLES.md`.)
4. **Dependencies and syntax floor.** Any new dependency of any kind. Any ES5-or-later syntax entering client JS (§7 — the floor is ES3).
5. **Scope.** Anything beyond the surfaces declared in this wave's header, or anything named in `Out of scope this wave`.

---

## 7. Locked conventions (the constraints you build under)

- **Client JS is ES3 only.** `var` and `function` only. String concatenation only — no template literals. No `const`, `let`, arrow functions, `class`, or any modern syntax. Reaching for ES5+ is a HALT (§6.4).
- **CSS lives in `assets/components.css`, per surface.** No inline style injection, no new stylesheets.
- **Git staging is explicit-file only.** Name every file in the `git add`. Never `git add .`, never `git add -A`.
- **Parse check = cscript JScript.** That is the sanctioned parse verification. Paste its real output. **Node.js is blocked on the Windows work machine by IT policy** — do not propose `node` or `npm` as a parse or pre-flight step there. If a stage genuinely needs Node, HALT and ask which workaround Preston wants: live Netlify deploy as the parse check, move to Mac at `~/Desktop/Projects/praxis-app`, or accept the cscript harness's known fragility.
- **Router:** `renderRoute()` in `views.js` (~line 343).
- **Version bump:** state the current `CACHE_VERSION` in BOX 1 recon and increment it by one on ship (e.g. v3.160 → v3.161). Do not hard-code a version from an older prompt — confirm HEAD first.

---

## 8. Verifiability — no claim stands on its own word

Every factual claim in every box carries independent evidence: a byte size, a grep count, parse output, a render artifact, or a commit hash. "I did X" with no attached evidence is treated as **not done**.

**Commit discipline:** `Awaiting go-ahead`, or any close-out that ends without a commit, means **nothing is committed** — the work is still in the working tree. A commit is real only when you report its **hash**. No hash = not committed. Preston's word `commit` comes before you commit, and you confirm with the hash. The one exception (Preston, 24 Dec 2026) is the throwaway commit `tools/preview.ps1` makes and pushes on the branch `preview`, which is never merged and never forced. `push` is a separate word (or part of the one line `commit and push`, §9), and it means the push routine in §9: the branch first, main only after a green Checks run.

---

## 9. BOX 3 — Close-out

- One-paragraph summary of what shipped this wave.
- **Decision log:** every autonomous call you made in BOX 2 (§5), plus every divergence Preston ruled on (§3), one line each.
- **Byte reconciliation:** report final **absolute** byte size per touched file. The canonical wave delta is `git diff --stat <base-hash>..<head-hash>` — fully determined by the commit, not by summed self-reports. Use it.
- New version number.
- **Checks: the quick set before "commit", the full set at "push" (ruled 31 Dec 2026).** While building, run only what you touched: `powershell -NoProfile -ExecutionPolicy Bypass -File tools/checks.ps1 -Only <names>` (rig suites, harness ids, `parse`, `self`; comma-separated). Before the commit stop run the build's QUICK SET once, with nothing else running on the machine, and paste its last line, which reads `CHECKS (only ...; not the full run)`, its `AGAIN ALONE:` line, and how many minutes it took: `powershell -NoProfile -ExecutionPolicy Bypass -File tools/checks.ps1 -Only parse,self,phone-gate,<names>` (the guard always runs). `<names>` is all of these, and nothing is left out of it: (1) every name on the `QUICK SET:` line of the build's brief; (2) every rig suite whose own file under `tools/rig/scenarios/` the build adds or changes, and every harness in `$Harnesses` whose own file or folder it adds or changes, read from `git diff --cached --name-only origin/main`, whose lines under `tools/` are pasted beside the command; (3) for a DATA build, the DATA SET: `d1a,fb-1a,fb-1a-extras,rig-close,r3,forgotten-merge-laptop,forgotten-merge-phone,forgotten-stale,forgotten-clock-ahead,forgotten-clock-behind,lens-return-sync-laptop,lens-return-sync-phone,lost-send,y1a,y1b,y2a,y2b,y4-hold,y4-keep,y4-consent,y4-resume,y5-second-sync,delete-test,export-test,ceiling-core-test,lens-data-test,fx1c-sim`. A build is DATA when its brief says so and, when the brief says nothing, whenever its staged files include anything under `js/` or `netlify/`, `sw.js` or `firestore.rules`; a LOOK-ONLY build (CLAUDE.md), a tools-only build and a docs-only build are not. Names may be added to a quick set and are never dropped. A new suite that checks saving, syncing, two devices, or what is sent to or kept on the server joins the DATA SET in the build that adds it. Any check of the quick set that ends FAIL holds the commit stop as a failed full run did: one that failed twice (the one-more-run bullet below), and also one that fails and is not run again; one that failed first and passed alone ends PASS and does not hold it. The full set is not run on this machine before a commit; `tools/checks.ps1` with no arguments is still the full set here, and is run at the end of the day (the end-of-day bullet below), when GitHub's run cannot be read, or when Preston asks. What this gives up is written in `docs/checkpoints/quick-set.md`.
- **The end-of-day full run (ruled 31 Dec 2026).** On a day main moved, the last thing run on this machine is the full set on main's own commit. Preston starts it with the words `full run` when he is done for the day; it gates nothing and no one waits on it. Do: `git fetch origin`; bring the worktree `C:\Users\pallen\Desktop\praxis-full` to origin/main, detached (make it the first time with `git worktree add --detach`); with nothing else running, the laptop plugged in and awake and the Claude app left open, run `powershell -NoProfile -ExecutionPolicy Bypass -File tools/checks.ps1` there; save all it prints, under a first line that gives the commit's full sha and the start time, to `Downloads\praxis-full-run.txt`, replacing the last one. The first report of the next build quotes that file's first line, its `CHECKS:` line and its `AGAIN ALONE:` line, or says that there is none or that the run did not finish. A check that ends FAIL there, or any check named on its `AGAIN ALONE:` line, is a finding: GitHub passed that same commit, so the two machines disagree, and its failing lines go to the chat, its cause looked for, before the next build's commit stop. The run itself is never started again to turn it green. It changes nothing on main and no build waits for it.
- **One more run, alone (ruled 1 Jan 2027).** In every run of `tools/checks.ps1` (a part on GitHub, a quick set, the full set) a rig suite or a harness that fails is run once more, alone, after the run's other checks have finished, and that run decides. Failing again, it fails. Passing, it passes, and the run names it on its `AGAIN ALONE:` line with the failing lines of its first run; on GitHub it is also a note titled `Praxis again alone`, which `tools/promote.ps1` prints with the run's other notes. Not run again: the guard, a parse check, a self check; a check that ran out of its time; and, when more than three checks of one run failed (counted in each part on GitHub), any of them. This is not a second run of a red run: a run that ends red is still never run again (the bullet "A red run is never run again", below). Every check named on an `AGAIN ALONE:` line is named in the build's report and given to the chat with its failing lines; its cause is looked for and written on the Issues list before the next build's commit stop. It does not hold the build it was seen in. On GitHub each part already runs its checks one at a time, so "alone" there is a plain second try; the listing and the Issue are what stand against a real fault that only shows some of the time. Why the rule: one fault, a test with a fixed wait failing on a slow machine, stopped work four times (y3 on 26 Dec 2026, y4-talk and fix-a on 29 and 30 Dec, y2b on 1 Jan 2027).
- **The staged diff and the preview, before "commit".** With the build staged, write `<build>-staged-diff.txt` to Preston's Downloads folder (at the commit stop, not staged), from Git Bash in the build's folder: `git diff --cached > <file>`. Then, when the build changes a file a reader loads or a function (not a tools-only or docs-only build), run `powershell -NoProfile -ExecutionPolicy Bypass -File tools/preview.ps1 -Worktree <the build's folder> -Diff <that file>` and paste the block it prints: `PREVIEW ADDRESS:`, `STAMP:`, `VERSION ON THE PHONE:` and `ACCOUNT:`. It shows what is staged, so staging anything more means doing both again. A failed preview does not hold the commit stop, but the report says `PREVIEW: failed` and why. Deep reads are off on previews.
- Await the word `commit`. On it: commit **on the build branch** `build/<name>` with explicit-file staging, and report the **hash**. Every commit-stop report carries the line `STAGED TREE: <id>`, the id `git write-tree` prints for what is staged. Preston may give both words in one line, `commit and push` (ruled 31 Dec 2026), once a commit stop has been reported: commit, then print `git rev-parse HEAD^{tree}`; only when it is the same id as that commit stop's STAGED TREE, go straight on to the push below; when it differs, stop before the push and report both ids.
- **Push = the branch first, main only after green.** Await the separate word `push`, or the one line `commit and push` (the bullet above). On it run `powershell -NoProfile -ExecutionPolicy Bypass -File tools/promote.ps1 -Branch build/<name>`. It pushes the branch, waits for the Checks run on that exact commit, and on green moves main with `git push origin <sha>:refs/heads/main` (never forced). It **stops with main untouched** when the run is red or cancelled, when no run appears within 10 minutes, or when main has moved (rebase the branch on main and push again). Report the run number, the run's `CHECKS:` line (the script prints it) and what main points at (`main == <hash>`). Red: report the failing lines it printed and stop; main is untouched. Find the cause first (the next bullet). The fix is a new commit on the same branch, never a second run of the same commit: make the fix, run the quick set again with every check that failed added by name, bring the new staged diff, await `commit`, then `push` again, and the script waits for the run on the new commit. Main only ever moves to a commit whose own run was green. Green or red, paste every note titled `Praxis again alone` that the script printed. Say there was none only when all four `Praxis part` notes were printed too; otherwise read the notes of the run that ran the parts. Main's own Checks run then sees the commit already passed and skips the Windows jobs; it trusts only an earlier push run of the same commit whose job `checks` passed, which it does only when that run's four parts ran every check and passed (`tools/checks-join.ps1`).
- **A red run is never run again to turn it green; its cause is found first.** If the cause was GitHub itself and not a check, the record says so before any fresh run. When the parts run again under GitHub's re-run button, `tools/checks-join.ps1` refuses them and names the attempt. ("Re-run all jobs" on a commit that already has a real green run skips the parts, as any later run of that commit does.)
- **Reading a failed run, from this machine, without signing in.** GitHub's run is four jobs, `part 1 of 4` to `part 4 of 4`, then `checks`. On a red run, each part writes its failed checks' failing lines as error notes (first failing lines first; GitHub keeps 10 error notes a step, so 9 checks a part get a note), its own count as the note `Praxis part`, and every check's seconds as `Praxis seconds`. A check that failed first and passed alone is the note `Praxis again alone`, on a green run too. The job `checks` writes the `CHECKS:` line with every reason it refused, and `Praxis parts as read`. Anyone can read the notes: `tools/promote.ps1 -Commit <sha> -NoPush` prints them, or `curl.exe -s -H "User-Agent: praxis" https://api.github.com/repos/<owner>/<repo>/check-runs/<job id>/annotations` (each job has its own id, in `.../actions/runs/<run id>/jobs`). The full job log needs a signed-in account with admin rights (the API answers 403 to anyone else); **never use Preston's stored login or any credential to read it.**
- **Live verification (deployed bundle, after push):** the local preview browser is scoped to the local dev server — verifying `localhost` proves nothing about the deploy. Confirm on the **live origin**: fetch the deployed URL directly (WebFetch) to confirm `CACHE_VERSION` shipped, then render the live site (SW + caches cleared → re-registered) to confirm each surface carries its atmosphere on the deployed bundle. **No hash + no live confirm = not shipped.** **If the build machine cannot reach the origin** — measured, not assumed (`curl -s -o /dev/null -w "%{http_code}" https://praxis-reading.netlify.app/sw.js` → `000`, exit 56 from this box, re-confirmed 2026-09-03) — the requirement is **discharged by Preston on device, from a click-path the executor writes into the checkpoint** (hard-refresh, the exact CACHE_VERSION to confirm, the taps, the pass condition). It is never dropped and never claimed. See `docs/FIX-PROTOCOL.md` §1 Stage 2.

---

*Edit this file in one place. When a rule changes, change it here, bump the version at the top, commit it. The rigor lives in the repo, not in anyone's memory.*
