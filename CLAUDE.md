# Praxis — build agent guide

## Session rules (read first, every session)

- IMPORTANT: Read BETA.md (repo root) first. It leads on the first beta's SCOPE,
  BUILD ORDER and OPEN BLOCKERS. Where BOARD.md, docs/studio/sequence.md,
  docs/launch-runway.md, docs/studio/LAUNCH-STATUS.md or BUILD_STATE.md disagree
  with it on those three things, BETA.md wins and the other file is corrected in
  the same commit. How a build is RUN is unchanged: PROTOCOL.md and
  docs/FIX-PROTOCOL.md still govern. (Added 2026-11-23, Preston's ruling.)
- IMPORTANT: Read PROTOCOL.md before any wave or build work. It governs
  all build discipline. If this file and PROTOCOL.md ever disagree,
  PROTOCOL.md wins for build process.
- IMPORTANT: Load docs/FIX-PROTOCOL.md every session — the standing fix &
  build discipline (v1.3) for any staged code change; its invariants are
  enforced by the hooks/pre-commit gate.
- Run `sh tools/ground-truth` at session start to confirm the fix-infra is live
  (agents, hook armed, protocol version, HEAD) before any build work.
- Before answering ANY planning, status, or roadmap question, use the
  praxis-recon agent to establish ground truth from the repo. Never
  answer from memory of past sessions or from docs alone.
- After any build completes and BEFORE any commit, use the
  praxis-reviewer agent to grade the work. Its verdict gates the commit.
  - Both of the above — and every other gate agent — are barred by DEFAULT in a
    session whose system prompt carries the AgentTool bar. The bar is CONDITIONAL
    and one sentence in Preston's go-ahead lifts it; see § Verification, "THE
    SESSION BAR ON AGENTS IS CONDITIONAL." Ask before the work, not at the gate.
- Docs ride with the diff: if this session's work contradicts any
  committed doc (this file, BUILD_STATE, docs/checkpoints), correct that
  doc in the SAME commit — never "separately later."
- Known correction: there is NO parse-check-views.js harness in this
  repo. The sanctioned JS parse check is cscript JScript on isolated
  functions. (Remove any contrary claim found elsewhere in this file.)
- BOARD.md at the repo root is the coverage board — one row per
  surface. Any wave that changes a cell (Amber, mobile, states,
  logged-out) updates BOARD.md in the SAME commit.

## Lessons — the seams (read before any wave)

Almost every failure this project has hit came from a seam, not from
syntax. Guard the seams:

- VISUAL GATE: computed styles never prove a look. A wave that changes
  what a surface *looks like* is not done until settled screenshots
  render at 1280 + true 390 AND Preston's eyes pass it. (W8 Lane A
  "verified" by computed style, then needed a second commit for the skin.)
- TIER VERIFICATION RUNS AGAINST PRESTON'S REAL CSS VIEWPORT, NOT PHYSICAL
  RESOLUTION. **His is 1360 CSS px** (`window.innerWidth`; display scaling makes
  it far narrower than the monitor's pixel count). A headless measurement at
  1920/2560 does not prove the owner ever sees the thing — it proves a viewport
  he does not have. Before verifying ANY tier or breakpoint work: confirm which
  media queries actually match at 1360 (`window.matchMedia(...).matches` plus a
  CSSOM sweep), and measure there FIRST; wider widths are corroboration, never
  the proof. (R-POLISH B4, 2026-07-20: About XL and Arcs XL were built, gated
  and shipped entirely on 1920/2560 evidence — both trigger at `min-width:1600`,
  so **neither ever fired on Preston's machine.** Everything reported was true
  and none of it was reachable. Caught only by his felt pass. Corollary proven in
  the same fix: the XL caps could not simply be lowered — at 1360 they would
  have overflowed the layout viewport by 263px (About) and 215px (Arcs), so the
  band needed its own measure treatment, not a threshold nudge.)
- FELT-DELTA CLAUSE (ratified 2026-07-20, in force from B-M): every VISUAL slice
  states its **owner-visible before/after at Preston's viewports — 1360 desktop,
  390 mobile — BEFORE build**, and closes only on his side-by-side confirmation.
  A slice with **no statable owner-visible delta is not a visual slice**: reclassify
  it as compliance / infrastructure and do NOT queue a felt pass for it (B4-FIX's
  measure widening is the type case — it moved a metric, not a felt look, and was
  closed as floor-compliance honestly). The felt pass judges the STATED delta and
  nothing else; if you cannot name what he will see change, you have not scoped a
  visual slice.
- OWNER-VIEWPORT PRIMACY (ratified 2026-07-20): Preston's felt verdict **outranks
  occupancy / measure / any computed metric.** Metrics are FLOORS a slice must
  clear, never OUTCOMES it can claim. "89.8% occupancy, 71.9ch" is a passed floor,
  not a shipped look. Never report a metric as if it were the felt result.
- CAPTURE PROVENANCE (ratified 2026-07-20): every verification capture is taken
  **fresh and dated.** Identical captures reused across builds are STALE EVIDENCE
  and prove nothing — a screenshot or measurement must be re-taken against the
  current bytes, at the stated viewport, with its date recorded. (The whole class
  of gate finding this round was a *claim outliving its code*; a reused capture is
  the same failure wearing a picture.)
- MOCKUP FIRST: a signed-off mockup is committed to design/ BEFORE its
  build prompt runs — it is the spec. (W9/W10 build prompts blocked on
  mockups that lived only in chat.)
- COPY IS A CONTRACT: never ship copy promising behavior that isn't
  built. When touching a surface, grep its copy for promises. (About told
  users each room "introduces itself in Yumi's voice" for weeks with no
  such code.)
- DOC = POINTER, LIVE FILE = SOURCE: when a committed doc and the code
  disagree, build against the code and fix the doc in the SAME commit.
  (CLAUDE.md's --grad values didn't match theme.css.)
- AUTH-GATED WRITES: any HOLD report touching signed-in writes must state
  "persistence unverified — rig is signed out" and list Preston's exact
  live-smoke steps. "Fully real" without that line overstates.
- SCREENSHOTS: force-settle reveal animations before capture; note dpr.
  DOM geometry corroborates; neither alone suffices. (W9 stance screen
  shot blank mid-animation, nearly read as a bug.)
- THE FORK RULE: architecture forks, scope additions, and design-comp
  changes surface at a HOLD for Preston's call; mechanical determinations
  are carried silently.
- FORK-VERBATIM (ratified 2026-07-20, hard rule): any fork a RECON NAMES
  reaches Preston verbatim in the fork report — never resolved in a code
  comment, never silently absorbed by the build. (FX-1, 2026-07-20: the
  recon §1 named the add-vs-add+delete guard fork; the build shipped
  add-only and buried the decision in a comment; the red-team caught it as
  a claims-outliving-code BLOCK. A recon-named fork on a data-loss-tier fix
  is Preston's call, always.)
- NAME THE REFERENCE SURFACE: a brief that says "the existing register" names
  nothing — it points at whatever the executor finds first, which may be a
  register already ruled wrong. Every brief names the surface by its selector:
  "the register `.shelf-manage-sheet` uses," never "the existing register."
  (MERGE ROUND, 2026-09-01: the merge panel was built on the legacy dark slab
  and shipped at **1.19:1** on its own title — because "reuse the existing
  register" resolved to the exact register D10 had corrected from `--surface-2`
  to `--card-2` three commits earlier the same day, at v3.287, on the sibling
  panel in the same file. v3.292 then re-measured 26 text elements to 0 below
  4.5:1 — the whole correction was already available and was pointed away from
  by four words.)
- HOIST, NEVER COPY HALF: when a new caller needs behaviour that lives inside a
  closure, hoist the closure into ONE reachable function with one set of callers
  and enumerate every path through it. Two implementations of one close is the
  bug. (MERGE ROUND, 2026-09-01→02: v3.291's reveal helper copied
  `classList.remove` out of a closure-local `closeManageSheet` and left behind
  the `body.overflow:hidden` lock, the bound Escape handler and
  `aria-expanded="true"` — measured `hidden` on all three chips. v3.292 fixed it
  by hoisting to one `closeShelfManageSheet(returnFocus)` and tabling all five
  close paths through it.)
- THE INSTRUMENT SETTLES IT, NOT MORE REASONING: when two hypotheses are live and
  an instrument can discriminate between them, build the instrument before
  arguing further. This binds the agent and Preston equally. (#diag, 2026-09-02:
  two weeks of reasoning about 192-vs-148 ranked stranded pointers above an
  account split — confidently, and wrongly. The on-screen report answered it in
  ten lines on the first tap: a different uid.)

## Project
Praxis: vanilla-JS theory-publishing platform with an AI persona, Yumi. Pure static site on Netlify; Firebase/Firestore backend. Live: praxis-reading.netlify.app. Work on `main` by default. Use worktrees only for parallel lanes, and only via the Worktree & Merge Protocol below — never freehand.

## How we work
- **ONE RECON PASS, THEN BUILD** (ruled 23 Dec 2026). A build opens with one read-only recon pass that runs Stage 0
  and the plan's red-team together and brings back every question at once. After Preston answers, the build runs to
  the commit stop without another gate, unless a mechanical halt or a new fork stops it. "commit" and "push" stay
  two separate words from Preston, which he may give in one line, "commit and push" (PROTOCOL.md §9).
- **LOOK-ONLY BUILDS** (ruled 23 Dec 2026). For a LOOK-ONLY build, a PASS from `.claude/agents/praxis-reviewer.md`
  stands in for the chat's diff read; a DATA build still brings the staged diff to the chat.

Two tools: a Claude chat is the design partner and brief author; you (Claude Code) are the executor. Engineering mode — lead with the conclusion, work in staged briefs with PASS/FAIL checkpoints, never bundle unrelated changes into one commit.

## MODEL LAW v2 — ratified 2026-07-16 · SONNET CHECKS · OPUS EXECUTES · FABLE DESIGNS

**This supersedes the prior two-axis "agents sonnet / deep rounds Opus" law.** Every build prompt /
handoff states its model explicitly, every time.

1. **SONNET CHECKS.** Gate agents — `fix-red-team`, `praxis-reviewer`, `repo-mapper`, `praxis-recon` —
   run **Sonnet, frontmatter-pinned, regardless of the driver/session model.** Measurement and
   verification do not need the deeper model; the evidence standard is identical either way.
2. **OPUS EXECUTES.** Build sessions — any session executing **already-ruled** work: banded slices, fix
   sessions, sweeps, close-outs — run **Opus 5.6** (Preston's word of 21 Dec 2026; it was Opus 4.8). The gate
   agents keep their pinned model (1).
3. **FABLE DESIGNS.** Deep rounds carrying **substantial UNRULED judgment** run **Fable 5 at DEFAULT
   (high) effort — never ultracode or max on Fable.** Named Fable rounds: **R-ARC Wave C · R10
   Connections · R11 Social-Discovery**, and future rounds matching the profile.

**THE TEST:** how much unruled judgment will the session exercise?

**RIDERS:** model switches happen only at **session boundaries via handoff docs**, never mid-slice; **every
handoff states its model explicitly**; Fable is budgeted as its **own weekly bucket** — ~one Fable deep
round per window.

**Agent frontmatter (the SONNET-CHECKS implementation):** `praxis-reviewer` · `praxis-recon` · `studio-scan`
· `repo-mapper` = `sonnet`; **`studio-mockup` = `sonnet`** (Preston 2026-07-15 — builds against a *locked*
decisions list, i.e. ruled work, not unruled design judgment). ⚠ Inside a `Workflow`, omitting `model`
inherits the SESSION model, not frontmatter — pin gate agents explicitly there.
**FOLLOW-ON — PARTLY DISCHARGED (re-verified 2026-09-01):** the `fix-red-team` half is **CLOSED** — its live
frontmatter now reads `model: sonnet`, so the v2 pin is satisfied and the old "still `inherit`" text was stale.
**Still open:** `fix-implementer` remains `model: inherit` (`.claude/agents/fix-implementer.md`) — it is
invoke-only on `catastrophic` dual-builds, so it is low-traffic but not harmless: under `inherit`, a dual-build
dispatched from an Opus session runs BOTH implementers on Opus, and the divergence-diff that is the entire
point of dual-build then compares two same-model patches. Align it in a config commit, not a docs commit.
(Historical: in Slice 4 the red-team ran under Opus/`inherit` and caught two real BLOCKs; v2 pins it Sonnet
regardless.) Frontmatter census 2026-09-01 — `fix-red-team` · `praxis-recon` · `praxis-reviewer` ·
`repo-mapper` · `studio-mockup` · `studio-scan` = `sonnet`; `fix-implementer` = `inherit`, the only one.

## Conventions — hard rules
- `var` and `function` only. No `const`, `let`, arrow functions, `class`, or template literals.
- String concatenation, not template strings. Callback-style `.then()` chains.
- CSS variables only — no new hardcoded hex (the code already uses `var(--token)` in SVG fills).
- localStorage only via the `ls(key, default)` / `sv(key, value)` wrappers.

## File load order
state → tradition-forms-arc → arc-constellation → integrations → yumi-brain → deep-read → arcs → voice-input → yumi-ui → spotlight → writing-canvas → views → talk → import-capture → app
(tradition-forms-arc loads before arc-constellation, which depends on it; both load before views. deep-read (Y1a,
4 Dec 2026) loads after yumi-brain, whose aiProxyRequest it uses, and before views, whose router calls it. talk (Y4a, 24 Dec
2026) loads after views, whose helpers it uses; views calls it only from inside functions.)

## Environment & deploy
- Node is blocked on the Windows machine — never run `npm` or `node`. The standard parse harness is `tools/parse-check` (cscript JScript, ES3, `new Function()`; run `cscript //nologo //E:jscript tools/parse-check <file.js>`): it neutralizes reserved-word method names (`.catch`/`.delete`/`.finally`) so promise-using files DO parse; ES5+ *syntax* (arrow, `const`, `let`, backtick) still fails — correct, since Praxis is ES3-only. It checks syntax, not runtime, so still live-verify integrations.js, yumi-brain.js, and sw.js on the deploy as a backstop.
- Every push to `main` is checked by a machine: the Checks workflow (`.github/workflows/checks.yml`) runs `tools/checks.ps1` on four GitHub Windows machines side by side, each with its own part of the full set (every check in exactly one part): the parse check on every served script, every cscript harness and every rig suite. A last job, `checks`, passes only when all four parts ran and passed (`tools/checks-join.ps1`), and prints the one `CHECKS:` line. Before any commit gate that stages a served file or a file under `tools/`, run the build's QUICK SET and paste its last line, which reads `CHECKS (only ...; not the full run)`; PROTOCOL.md §9 says exactly what is in it (ruled 31 Dec 2026). The full set is not run on this machine before a commit: it runs on GitHub at the push, on the exact commit, and main does not move until that run is green. `powershell -NoProfile -ExecutionPolicy Bypass -File tools/checks.ps1` with no arguments is still the full set here: it runs at the end of a day on which main moved (PROTOCOL.md §9), when GitHub's run cannot be read, and when Preston asks. The workflow reports after the push; it does not stop Netlify. A red run is fixed by a new commit on the same branch, before main moves and before the next build starts, and is never run again to turn it green: its cause is found first (PROTOCOL.md §9). One thing inside a run is not that: a rig suite or harness that fails is run once more alone, and that run decides (PROTOCOL.md §9, ruled 1 Jan 2027).
- Deploy = commit on a build branch, then main moved to that commit ONLY after its Checks run is green (TOOLING,
  1 Dec 2026). A build is committed on `build/<name>`. Preston's one word "push" runs
  `powershell -NoProfile -ExecutionPolicy Bypass -File tools/promote.ps1 -Branch build/<name>`: it pushes the branch,
  waits for the Checks run on that exact commit, and on green moves main with `git push origin <sha>:refs/heads/main`
  (never forced). On a red run, a cancelled run, no run in 10 minutes, or a main that has moved, it stops, main is
  untouched, and the session reports the failing lines it printed. The proof of a push is the run number, its CHECKS
  line, and main == the commit. Netlify builds main, and one other branch: `preview`, which `tools/preview.ps1` fills
  from a build's staged files so Preston can open them on his phone before "commit"
  (https://preview--praxis-reading.netlify.app; PROTOCOL.md 9). Sign-in works there because Firebase lists that one host;
  no other branch is deployed or listed, and there is no Drop. While working, run only the suites you touched
  (`tools/checks.ps1 -Only <names>`); before the commit gate run the QUICK SET (PROTOCOL.md §9) and paste its
  `CHECKS (only ...)` line and its `AGAIN ALONE:` line. The full set runs on GitHub at the push. Verify live behavior on praxis-reading.netlify.app AFTER main moves.
- Commit subjects use an em-dash (—).
- Every JS change after a CACHE_VERSION bump needs its own bump, or the service worker serves a stale bundle. An already-open tab keeps the old SW until the user accepts the "new version ready — Reload" banner.

## Verification — non-negotiable
- INTERACTIVE-CONTROL SWEEP: any build that restructures a surface's DOM must
  fire every interactive control on that surface live and table the evidence
  before its review gates — observing the control's OWN state (text/disabled/
  aria) as well as global DOM/route/state. "Delta list exhaustive" claims do not
  substitute. (Created DWF-1, 2026-07-15, after DW-POLISH shipped TWO dead
  controls past an "exhaustive" delta list: the Edit panel orphaned ≤1199, then
  the marginalia ✎. Own-state is load-bearing in BOTH directions — a global-only
  probe scored the wired "Fix this book" as dead (its effect is `disabled=true` +
  "Looking up…" on itself), and `.bk-showall` never changes its own text, only
  its `inDom`. Probe both, or the gate manufactures phantoms and misses real ones.)
- NEVER `--amend` while agent subprocesses are or were live in the repo. Pathspec
  checkout (`git checkout <sha> -- <path>`) writes the LIVE INDEX even under
  `--work-tree`, and `--amend` commits the INDEX, not your diff. Reviewers measure
  via `git show <sha>:<path>` or a scratch clone ONLY. (DWF-1, 2026-07-15: a
  read-only `praxis-reviewer` used a pathspec checkout to measure CRLF sizes, which
  reset the live index to base for two files; the next `--amend` committed that index
  and silently REVERTED a shipped fix while its own commit message said "docs-only".
  The reviewer then HELD on a regression its own tooling caused. Parse, grep and byte
  deltas all passed — they read the working tree. Only `git diff <base>..HEAD --stat`
  saw it. Verify the tree after ANY amend; prefer a new commit.)
- A FIX MUST PROVE ITS CALL SITE EXECUTES, NOT MERELY THAT THE LINE EXISTS.
  Editing a function is not shipping a behavior. Before any fix that changes a
  function's body is claimed done, trace that function UP to a real entry point —
  a listener, a route, a lifecycle hook — and record the chain. `grep -c '<fn>('`
  == 1 means the only occurrence is the DEFINITION: zero callers, dead code.
  Corroborate with `git log -S '<fn>('`, which shows every commit where the
  occurrence COUNT changed; if the count never rose above 1, the function has
  never had a caller. (COVERS, 2026-08-29: v3.279 shipped its cover-candidate fix
  into `scanClassify` (views.js:8016) — a batch pairer with no caller since birth
  at v3.260. The line was real, the comment was accurate, the parse gate was
  green, and the behavior never changed on a single device. The live twin,
  `scanResolveAndFill`, kept omitting the key for two more versions. This is the
  claims-outliving-code family, wearing a shipped diff instead of a stale doc.)
- T3 PROVES THE CALL SITE EXECUTES. IT DOES NOT PROVE THE RESULT IS VISIBLE.
  Any proof of a UI mount MUST include a `getBoundingClientRect()` and a
  PIXELS-VISIBLE measurement at the target viewport. Existence in the DOM is not the
  claim; a user seeing it is. `querySelectorAll('.thing').length > 0` proves a node
  was created, which is a different sentence from "the reader can see it."
  (MERGE ROUND, 2026-09-02 — the specimen: the merge surface shipped with a PASSED
  T3 trace and ZERO VISIBLE PIXELS. `openLibraryCleanup` ran, mounted its panel, and
  returned; the panel landed in `#shelf-editor-host` at the END of the shelf's
  content column, measured 1146px below the fold on a 6-book library and 4408px on a
  136-book one, at 390×664, with the Manage sheet still open over it and
  `elementFromPoint` returning `.shelf-manage-backdrop`. Every Stage-2 proof I ran
  asserted node COUNTS and passed. Preston found it in under a day on device, where
  it read as a dead control. Its two sibling chips only looked fine because they end
  with an input `.focus()` and iOS scrolls a focused input into view — an incidental
  scroll, not a decision, and one that would have vanished the moment either panel
  stopped opening with a focused input.)
- THE SESSION BAR ON AGENTS IS CONDITIONAL, AND THE LIFT IS ASKED FOR BEFORE THE BUILD.
  Any round that will need FIX-PROTOCOL §9 — or §1#8's recon-reviewer gate — carries
  "run fix-red-team on this" in Preston's go-ahead; that one sentence satisfies the bar's
  own `unless` clause and EVERY gate agent runs normally (`fix-red-team` / `praxis-recon`
  / `praxis-reviewer` / `repo-mapper`). Ask BEFORE the build, never at the HALT: asking
  at the gate means the work is already built and the red-team arrives a session late.
  **HALT-tier is the consequence of an UNLIFTED bar, not of the bar.** A round that
  reaches its commit gate with the lift never asked for HALTs, names the unrun gate, and
  waits for Preston's ruling — never silently absorbed, never substituted with an inline
  pass. (COVERS, 2026-08-29: named at the HALT and ruled acceptable for that round only —
  a two-line property assignment mirroring an existing guard — explicitly NOT as
  precedent.)
  - **THE VERIFICATION BEHIND IT (2026-09-01).** The instruction reads "Do not call the
    AgentTool **unless the user requested it**." The exemption lives in the bar's own
    text. It is not a permission, a settings `deny`, or a broken agent registration —
    verified 2026-09-01: no deny rule in `.claude/settings.local.json` or
    `~/.claude/settings.json`, no managed-settings directory, and `fix-red-team` healthy
    at `model: sonnet`. The gate is therefore barred BY DEFAULT, never ABSOLUTELY.
  - **THE COST OF NOT ASKING, TALLIED.** The gate went unrun on **4 occasions across 3
    rounds** before anyone tested whether the bar could be lifted: COVERS 2026-08-29
    (`docs/checkpoints/covers-diagnosis.md:112` — §9 performed inline, ruled acceptable
    that round only); R-FIRSTSHELF-DUPES Stage 2 (`firstshelf-dupes.md:94`) and again on
    its second diff (`firstshelf-dupes.md:535` — "the bar applies to the whole session");
    and T13/T14 STALE-DRAFT (`stale-draft.md:338`, which correctly ruled the COVERS
    precedent spent). Every one was named honestly and none was silently absorbed — the
    discipline held. What failed is that all four read the bar as a wall and never read
    its second clause.
- CLAIMING ABSENCE REQUIRES PROOF: "X doesn't exist" must cite the exhaustive search
  that would have found it (`git log -S`, full-corpus grep with ESCAPED patterns),
  not a narrow grep. Bitten twice: v3.209's "the hole cannot exist by construction,
  at any data shape" (the void mode merely INVERTED — reproduced at 220px), and
  DWF-1's MARG-EDIT framing ("no edit-existing path anywhere" — delete and
  same-session update both existed). An unescaped `.` in a grep is a wildcard, which
  is how `pen.textContent` matched `open.textContent` and manufactured a phantom.
- FIXTURES REPRODUCE THE LIVE DATA SHAPE — INCLUDING BLANKS, DUPLICATES AND STALE IDS.
  A passed proof is evidence about its FIXTURE until the device agrees; when a device
  finding contradicts a passed proof, suspect the fixture FIRST. Build fixture records
  through the app's own writer, never by hand. (Three this week, each TRUE on its fixture
  and WRONG on the shelf: the surface==census equivalence, whose fixture had every record
  live (MERGE ROUND, 2026-09-02); the undo fingerprint, whose fixture merges never
  tripped it (UNDO INDEPENDENCE, 2026-09-03); and the evidence matcher, whose fixture
  gave every entry a distinct quote when `addEvidence` writes none — that one hid a §9
  BLOCK from my own pass, and the real path silently misattributed one reader's passage
  to the wrong book while reporting success.)
- "BOTH READERS AGREE" IS NOT "BOTH READERS SEE EVERYTHING." Two code paths that skip
  the same records agree perfectly and see nothing. An equivalence proof must include the
  cases each path would SKIP. (MERGE ROUND, 2026-09-02: the census counts `ids.length`
  while the shelf and the sweep skip records with no `state.books` entry. The fixture had
  none, so the two agreed — and would have agreed on stranded entries too, by both
  skipping them.)
- CONFIRM THE UID BEFORE ANY CROSS-SURFACE OR CROSS-SESSION COMPARISON. Any diagnostic
  that reads user data prints the uid it BOUND *and* the SIGNED-IN uid, and refuses to
  proceed if they differ. (#diag, 2026-09-02: two weeks of reasoning about 192-vs-148
  dissolved the moment a report printed a different uid. `firstshelf-dupes-census.js:76`
  falls back to the sole key of `state.userBooks`, silently binding the whole census to
  whichever account is in the store; it printed a uid and nobody compared it to the
  signed-in one. That fallback is still in the script — a `.js` file, out of scope for
  the docs commit that recorded this.)
- RE-RENDER AFTER MUTATION, OR THE READER CONCLUDES IT FAILED. Any surface that mutates
  shelf data re-renders the shelf on return, and the proof measures the RENDERED count
  after the mutation, not the stored one (the check already lives here — "Counts must
  match data", § Live Forensic Smoke Test). (MERGE ROUND, 2026-09-02: six merges
  persisted correctly and the shelf went on showing 148 and two Overstorys until a full
  app restart. Correct data, stale screen, and a reader who reasonably concludes the
  merge did nothing.)
- A DIAGNOSTIC THAT NEEDS A CONSOLE DOES NOT EXIST FOR A PHONE-ONLY USER. Diagnostics
  render ON SCREEN in the app, reachable from the PWA. This is a different rule from
  "UI-driven > function-call" (§ Live Forensic Smoke Test), which governs how the AGENT
  verifies; this governs how a report reaches Preston. (#diag, 2026-09-02: two rounds
  stalled on "paste this into the console" for a reader whose laptop is
  district-filtered. The `#diag` route — on screen, five-tap gesture, copy button,
  v3.293 — resolved in one paste what console snippets could not in two days.)
- Open every task with Stage 0 recon: read the files, confirm anchors, report stats, then STOP for go-ahead.
- Byte deltas are measured before AND after — never back-derived. Report grep counts. (Git stores text blobs as LF though the working tree is CRLF, so the autocrlf warning is cosmetic; prove "no EOL flip" with a small diff stat, not the warning.)
  - CAVEAT — the diffstat test is NECESSARY BUT NOT SUFFICIENT, and was over-trusted until DW-STP2 (2026-07-14). With `core.autocrlf=true` the clean filter normalizes CRLF→LF **before every comparison git makes** (diff, numstat, staging), so a pure EOL flip of otherwise-unchanged lines is **structurally invisible** to it — a small diffstat reads small either way. It proves the CONTENT change is surgical; it cannot prove EOL held. For the EOL question use `git ls-files --eol` (compare `i/` vs `w/`), or a scratch-clone checkout. And note the practical floor: when every blob is already LF (`git show HEAD:<f> | tr -cd '\r' | wc -c` == 0 — true across this repo), a working-tree flip is **immaterial to what commits**, because the blob is LF regardless and any fresh checkout re-materializes CRLF regardless.
- Commit and push are two separate words from Preston: never commit until he sends "commit", which commits on the build branch, and never push until he sends "push", which runs `tools/promote.ps1`. He may send both in one line, "commit and push", after a commit stop; the commit is then proven to hold exactly what was staged before the push runs (PROTOCOL.md §9, ruled 31 Dec 2026). Then prove it: commit hash, the subject (`git log -1 --format=%s`, em-dash intact), and `HEAD == origin/main`. The one exception (Preston, 24 Dec 2026): `tools/preview.ps1` makes and pushes a throwaway commit on the branch `preview`, and only there, before either word; it is never merged and never forced.
- "I did X" is never proof on its own — show the diff/grep/count.
- THE SHARED RIG LIVES IN `tools/rig/` (RIG-1, 2026-11-23). It loads the real app into several devices over
  one fake cloud and drives behaviour scenarios; the build chat and Claude Code run the same files. Here (no
  Python): `powershell -NoProfile -ExecutionPolicy Bypass -File tools/rig/run.ps1 -Suite <name> -Tree . -Label <text> -Out <log>`
  — exit 0 clean, 1 a check failed or the run stopped, 2 no RIG-DONE. Every build that adds scenarios adds
  them as one suite file in `tools/rig/scenarios/` and they stay; later builds re-run them. `tools/rig/README.md`
  is the contract (launcher ↔ page, how to add a suite, what a suite must imitate, what no rig can show).

## Where the work stands (read first, every session)
- For the run to the first beta, read `BETA.md` at the repo root before this section:
  scope, build order and open blockers live there (added 2026-11-23).
- Current status, every stage's real state, and the open work live in `docs/Checklist and Roadmap/BUILD_STATE.md` — read it first. It is the single canonical tracker, updated per-substage in the same commit that finalizes each checkpoint. (The old `Praxis_Build_Checklist.html` and `Praxis_Roadmap.html` were deleted — they stored state in localStorage, not git, and drifted; recover the old blobs at SHAs `c0ddfe5` and `40de91f` if needed.)
- The locked 9.6 design and stage scope live in `docs/PRAXIS_9_6_AND_VISUAL_UPLIFT.md` — the source of truth the build briefs are written against.
- For any sub-theory work, also read `docs/knowledge-arcs/knowledge-arcs-subtheory-pivot.md`.

## Visual / UI work — read the design spec first

Before any UI, styling, layout, or constellation work, read `docs/design-spec.md`
and conform to its tokens and rules. It is the code-derived visual source of truth
(tokens, per-component rules, and the constellation spec). The mockup and screenshots
are cross-checks; the spec is canonical. When live disagrees with the spec, live is
the drift — conform live toward the spec, staged and live-verified, never a bulk swing.

## After a stage
Record the stage as claimed-done with its evidence (byte deltas, grep, commit hash, live check) — but leave the PASS stamp to Preston.

## Plan-file execution protocol (added June 2026)

This protocol is the DEFAULT for all build work — not a Stage 10
special. Stages are authored into a plan file (docs/<stage>-plan.md);
"Execute <substage> from <plan file>" is the trigger, and the
discipline below governs every build task, plan-file or ad-hoc:

- Read the named substage's section fully before any action. The plan
  file is authoritative for scope; this file is authoritative for
  conventions. Conflict = halt and ask.
- Run the substage's Stage 0 recon first, write findings to
  docs/checkpoints/<substage>-recon.md. If the plan marks a DECISION
  GATE, halt after recon and wait.
- Build slice by slice in the plan's order. After each slice, self-verify
  the mechanical gates and append results to
  docs/checkpoints/<substage>.md. Proceed only if ALL pass.
- MECHANICAL HALT CONDITIONS (stop immediately, write the failure to the
  checkpoint file, await Preston):
  - any parse check FAILs (`tools/parse-check` cscript harness — now parses
    promise files via method-name neutralization; else full-diff / live-verify)
  - a byte delta falls outside the plan's stated expected band
  - a grep count does not match the plan's stated expectation
  - any tracked file is dirty that the slice did not intend to touch
  - the diffstat suggests an EOL flip (whole-file change)
  - any genuine ambiguity about what the plan means
- Never bundle slices. Never proceed past a FAIL "because the fix is
  obvious." Never trust your own narrative over computed evidence.
- Commit/push only on Preston's exact words (but for a preview, PROTOCOL.md 9). After push, wait for the
  Netlify build, then open https://praxis-reading.netlify.app in the
  browser, hard-refresh, confirm the new CACHE_VERSION in DevTools, and
  run EVERY pass-check in the substage plan yourself. The human
  provisions the test account and its connected browser session ONCE;
  the executor seeds all data and runs all checks within it, after
  confirming account identity (email + empty/expected state) before any
  write. If no test session is connected, requesting one is the only
  verification step that may be handed to the human — an auth limitation
  is never a reason to hand a check to the human; it is a reason to use
  the test session. Evidence standard: live-DOM structural proof is the
  hard PASS/FAIL evidence; screenshots corroborate, embedded as repo
  files when the tooling exposes a path, else recorded as session IDs
  with descriptions. A pass-check without recorded evidence is
  UNVERIFIED, and a substage cannot be declared complete with any
  UNVERIFIED check. Human-only gates, the complete list — hand the human
  nothing else: (1) commit/push authorization by exact words; (2) design
  comp-gates, visual judgment on live screenshots; (3) real-data
  verification only where test data cannot represent the case, presented
  as a single named check with a click-path.
- End every substage with the report file complete: slice table (parse,
  bytes, greps), live-verify results, screenshots, honest residuals.
  Then STOP. Preston does his eyes-on check and decides what's next.
  Do not start the next substage unprompted.

## Worktree & Merge Protocol

Use git worktrees to run parallel builds that touch DIFFERENT files.
Rule: two lanes may run concurrently ONLY if they share zero files.
Same-file work (anything editing views.js) stays in ONE worktree,
sequential. Usual collision points: components.css, views.js,
sw.js CACHE_VERSION.

### Create a lane (from a clean, current main)
git worktree add ../praxis-<lane> -b <lane>-lane
One worktree per lane; open each in its own session. Build, verify,
and commit inside it. Never push a lane branch to its own live
deploy — only main ships to the live site (the branch `preview` is filled by `tools/preview.ps1` alone).

### Merge a lane back — GUARDED, run WITH the human
Never merge onto main directly. Rebase the lane onto main FIRST so
conflicts surface in the lane, never on main.
0. RECON (read-only): confirm main + ../praxis-<lane> are clean
   (git status); report both HEADs; list files differing between
   <lane> and main. STOP — one question: proceed?
1. REBASE: git checkout <lane>; git rebase main. For EACH conflict,
   show the hunk, propose a resolution, and WAIT for human ok before
   writing it. CACHE_VERSION → take the higher number. One at a time.
2. RE-VERIFY the lane: re-run that build's pass-checks (diffs, grep
   counts, parse/computed-style). FAIL → git rebase --abort, report,
   STOP.
3. MERGE: git checkout main; git merge <lane> (expect clean
   fast-forward). Show git diff --stat. STOP for the human's exact
   commit words — do NOT push yet.
4. SHIP + LIVE-VERIFY: on exact words, commit via git commit -F
   (UTF-8 file, em-dash, verify %s before push), push; drive
   SKIP_WAITING; hard-refresh the live URL; re-run live PASS checks
   on the merged result. Report PASS/FAIL per check. Regression →
   report, never paper over.
5. CLEANUP on confirm: git worktree remove ../praxis-<lane>;
   git branch -d <lane>.

### Always
- Merge ONE lane at a time → re-verify → ship → next (single live
  deploy can't verify two branches at once).
- Never accept "done" without a diff, grep count, or computed-style
  readout. One question per step. Ambiguity → STOP and ask.

## Design canon — full-app redesign (mobile + desktop) — added June 2026

The single source of truth for the full-app responsive restyle (global shell, Home,
Shelf, Arcs, Account, Book detail, Arc/constellation, Notebook). **Governance order:**
this canon > the two reference mockups (`design/praxis-design-canon.html`,
`design/praxis-profile-galaxy-mockup.html`) > everything else. Where this canon names
a supersession of `docs/design-spec.md` (§5), this canon wins **for this build**;
elsewhere design-spec.md and the mockups still stand. The mockups are
**layout/style references only** — never copy their approximate hexes or their sample
text (arc names, marginalia, the 112/2/7/2 stats, book titles); wire the real tokens (§1)
and pull all content from live state.

### 1. Tokens — wire these real `theme.css` / `lumen-amber.css` vars (never hardcode a hex here)

`theme.css` and `lumen-amber.css` are the canonical source for token VALUES — do NOT restate
hex literals in this doc. (The prior hardcoded list drifted from the live tree — none of its
literals matched live CSS; the R0 recon carries the verified resolved snapshot. See
`docs/studio/recon/r0-recon.md` §1.2–§1.4.) Live values resolve through a **primitive →
semantic → `[data-ground="dark"]`** layer, so no single literal can capture a token: wire the
token by NAME and read its value from `theme.css` (or the recon report's Stage-1 snapshot).

- **Fonts (ONE typeface since LOOK-1a, 17 Dec 2026 — `assets/fonts`, OFL, precached):** every role is DM Sans.
  `--font-display` (and its alias `--font-serif`) = `"DM Sans", -apple-system, sans-serif` (titles, the reader's words);
  `--font-body` = `"DM Sans", -apple-system, …, sans-serif` (body, nav, buttons);
  `--font-mono` = `"DM Sans", -apple-system, sans-serif` (eyebrows, labels, meta). DM Sans ships 400/500/600/700
  (the 700 is real, never synthesised). **No italics** except Yumi's own words and the reader's own emphasis in their own writing.
  Fraunces and DM Mono files stay, unused. The size ladder, `--type-scale` and the corners: `docs/design-spec.md`
  "Lettering and shapes (LOOK-1a)". (These stacks match the live `:root` in `theme.css`.)
- **Moods (LOOK-1b, 19 Dec 2026): Day and Evening.** Evening replaced Night and is the first mood (stored as `night`).
  `:root` holds Day's values; `html:not([data-mood="day"])` overrides only Evening's list (since LOOK-1c, 22 Dec
  2026: the dark brown page, its surfaces, lettering, lines and gold ink, Yumi's panel, the light and shadows; the sky's
  colour, the foot, the band's fade). Never add another set of colours, never read `prefers-color-scheme`. A room on a
  fixed light ground (Arcs, an open arc, the sub-theory draft and workshop) keeps Day's list in both moods. On a phone
  the sky band sits behind each room's title: solid to 12px under the title block, then a 64px fade; no lettering on the
  fade. `docs/design-spec.md` "Evening and the sky (LOOK-1b)".
- **Surfaces:** `--surface` (card fill) · `--surface-2` (lighter card) · `--color-surface`
  (page fill / mobile panels) · `--bg` · `--bg-2` · `--sunk` · `--glass` / `--glass-2` /
  `--glass-spotlight` (translucent chrome fills).
- **Page ground:** the viewport-fixed `body::before` radial gradient — keep the anchoring;
  value lives in `theme.css`.
- **Inks:** `--ink` · `--ink-2` · `--ink-3` · `--ink-4` (primary → tertiary text) ·
  `--br-deep` · `--text-on-dark` (text on dark / gradient fills).
- **Gold:** `--gold` · `--gold-light` · `--gold-text` · `--wordmark`.
- **Primary gradient:** `--grad` (primary buttons, avatar, gradient-clip "theory."). Use the
  token, not the mockups' approximate angle/stops.
- **Lines / accents:** `--border` · `--line-2` · `--wash` · `--river` · `--marginalia-color`
  (teal) · `--danger`.
- **Radii:** `--radius-sm` · `--radius-md` · `--radius-lg` · `--radius-xl` · `--radius-pill`.
- No new hardcoded hex: reuse the nearest token, or add one to theme.css with a comment —
  never inline a literal in components.css (or in this doc).

### 2. Build guardrails (scope of this redesign)

- ES3 client only (`var`/`function`, `for`-loops not `.map`/`.filter`, string concat,
  two-arg `.then`). No libraries. No data-model / state / routing / auth / Yumi / proxy
  changes (computed display-only aggregation like §4-G's counts is allowed).
- Reuse existing tokens and class names; **ADD rules, don't rewrite the load-bearing
  ones.** No token/var renames, no CSS-architecture restructure.
- **Nav, hamburger menu, and any dropdown/overlay chrome stay SOLID** — no
  `backdrop-filter`/`blur`, and no `filter`/`transform` on any ancestor of an
  absolutely/fixed-positioned child that can overflow it (this is the iOS nav bug), at
  every width.

### 3. Breakpoint discipline — DESKTOP-FIRST (load-bearing)

The CSS is **desktop-first**: base rules (no media query) ARE the desktop layout; the
only `@media (min-width:760px)` block today is the nav pill; `@media (max-width:…)`
blocks step *down* for narrower widths. A base-rule edit therefore hits **both** widths.

- **Net-new desktop-only change → wrap it in `@media (min-width:760px)`.**
- **Net-new mobile-only change → put it in `@media (max-width:759px)`** (the main mobile
  block is the `MOBILE BREAKPOINT (<760px)` section, components.css ~line 4049).
- **Edit a shared base rule ONLY when both widths want the identical value.** Otherwise
  split: base + a compensating mobile override, or a desktop-only min-width block.
- **Leave the legacy `@media (max-width:720px)` blocks alone** (arcs-create, arc-card,
  subtheory-layout) and the `max-width:499px` / `max-width:1099px` shelf-grid steps — do
  not restructure them; add at 759 unless a screen you are already reworking owns one.
- 760 is the mobile↔desktop divide. Every stage: verify at **390** (device-mode) and
  **~1280**, and confirm the OTHER width is byte-for-byte undisturbed.

### 4. Resolved design decisions (A–J)

- **A — Nav blur removed.** Nav/menu/overlay chrome carries a SOLID fill, no
  `backdrop-filter`, no blur, at every width. (Live desktop nav's `blur(8px)` +
  translucent `--glass` is the drift to fix.)
- **B — Nav active = gold underline.** A 2px `--gold` underline marks the active link,
  not a wash-fill pill. Reserve the underline's space (transparent border) so toggling
  active never shifts layout. Desktop links are `--font-mono`, uppercase, ~12px,
  letter-spacing ~.13em.
- **C — Keep the ⌘K search, restyle quiet.** The wired nav search (spotlight.js) stays;
  make it visually recessed/quiet so it does not compete with wordmark + links + avatar.
  Desktop only (hidden on the mobile bar, as today).
- **D — Shared primitives are ADDITIVE.** Add primitive classes (primary gradient button,
  ghost, quiet, card surface, segmented control, mono eyebrow, status dot, Yumi FAB). Do
  NOT rewrite the existing per-surface classes (`home-cta-*`, `shelf-new-book`,
  `book-detail-*`); adopt the primitives only where a stage's markup is already touched.
- **E — Shelf toolbar decluttered.** One primary `+ Add a book` (gradient) +
  `Covers|List` segmented + **quiet chips** for Scan shelf / Bulk add / Resolve covers +
  the search. Restructure `renderShelf` markup so the 4 near-equal header buttons become
  1 primary + 3 chips.
- **F — Arcs grid = 1-up mobile / 3-up desktop.** Follows the mockup (overrides the
  brief's "2-up mobile"). Applies to both "Your arcs" and the examples section.
- **G — Arc card = thumb + title + description + mono meta line.** A single constellation
  thumbnail, the title, the description, and a mono meta line with **computed counts**
  ("N books · M sub-theories · K marginalia"). Counts are **display-only** aggregation in
  `renderArcsPage` — no data-model change. **Drop the 5 cover thumbnails.**
- **H — Constellation Layers + legend OUT OF SCOPE.** Restyle the existing constellation
  chrome (the Connect/Reset/Layers chips, the legend text) **visually only**. Do NOT
  rebuild Layers into toggle switches, do NOT change the legend's item set/semantics, do
  NOT touch the mark renderer / drift / "the question" label.
- **I — Book-detail mobile reorder.** At ≤759: cover → title → author → meta → primary
  `Add to an arc` → secondary pair `[Send to sub-theory | Add marginalia]` → quiet
  `Mark as finished` → artifact card, via DOM/CSS `order`. ~~Desktop stays two-column
  (cover + action stack left; title + artifact right).~~ "Add to an arc" is the standalone
  primary; the paired secondaries are Send-to-sub-theory + Add-marginalia. (Fix #2's
  picker `scrollIntoView` is already shipped — verify, don't rebuild.)
  - **STALE — the desktop clause only (2026-07-15, DW-POLISH, Preston's ruling).** The
    struck sentence describes an arrangement that was **never built**: live, the actions
    are in the rail and the artifact sits under the thinking in the content column. It
    also never governed: R7 shipped `.bk-cols` two-column, DW-3 re-read §4-I as
    "content|rail two-column intent" (components.css), and DW-POLISH built the felt-passed
    mockup. **The mobile clause above stands** (BD2/MW-3 shipped it; `mobile: native`).
    Note the desktop canon (`docs/studio/praxis-desktop-canon.md`) has **no §4-I at all** —
    it is D1–D6 + application/chip law. Cite the felt-diagnosis spec and the surface's
    mockup, never a §4-I desktop pattern.
- **J — Home CTA + width.** Home actions stack on mobile (≤759, flex-column),
  side-by-side on desktop. Standardize centered-content `max-width` to 1080 only where a
  stage already touches that surface; don't churn untouched widths.

### 5. Supersession vs `docs/design-spec.md` (A / B / H)

For this build only, this canon overrides these design-spec points:
- **A → supersedes** design-spec B.1's nav `backdrop-filter:blur(8px)` and the nav entry
  of the A.5 "blur invariant." Nav is now solid / no-blur. (The spotlight modal blur(14px)
  is out of this build's scope and untouched; the constellation control-bar blur belongs
  to the deferred §4-H constellation work, not this build.)
- **B → supersedes** design-spec B.1's active-link treatment: gold underline, not the
  wash-fill pill.
- **H → scope carve-out (not a value override):** design-spec C.3/C.4 (Layers as toggle
  switches, 5-item legend, slow drift, "the question" center label, book-evidence layer)
  remain the canonical *future* target for the constellation but are **explicitly
  deferred** here. This build restyles existing constellation chrome without regressing
  those behaviors and without partially implementing them.
- Everywhere else, `docs/design-spec.md` and the mockups continue to apply.

### 6. Cache + the two fixes

- One commit per stage, all **local**; nothing is pushed until Preston's exact "push" (but for a preview, PROTOCOL.md 9). When a
  stage ships a code change, bump the service worker cache once at the final push: read the
  current `CACHE_VERSION` in `sw.js` at commit time and increment it by exactly one — never
  target a hardcoded version number.
- The two functional fixes (Arcs "Your arcs" list; picker `scrollIntoView`) are already
  shipped earlier — they are **verify-only**, not build. Fix #1's card *styling* to §4-G
  is the one residual, folded into the Arcs stage.

### 7. THE GROUND SPECTRUM (canonized at the R5 Arcs close, 2026-07-10)

The light-to-amber ground law — ratified by Preston's felt pass on the R5 Arcs build
(mockup `f4be5c2`; shipped `27b4878`, v3.189). It supersedes any earlier "amber never as a
panel in a light page" phrasing: the field-stage carve-out is now understood as PART OF the
spectrum, not an exception to it.

**You WORK in the light; you ENTER finished thinking in the amber.**

- **Light** = working surfaces (Shelf, Home, Notebook, the Arcs list).
- The **arc interior warms** — warm-dim chrome (head, faces seg, control-bar, rail) + the
  warm-dim Read face. Dark ink is kept: **warm-dim never inverts polarity.**
- The **field is the deep-warm constellation stage**, feathered into the interior (cognac →
  warm-brown → parchment at the rim) — **never a hard dark panel in a light page.**
- **Full amber** = full-viewport reading rooms at true thresholds ONLY (the visitor's
  published lens; R6's immersive published read inherits this).

The order: **light list → warm-dim arc interior → deep-warm field stage → full-amber visitor
room.** (R5 also retired the mockup's 3-way Read-ground toggle — a felt instrument only;
warm-dim shipped fixed as the Read default. The mockup's `PROPOSED:` note resolves to this law.)

## Live Forensic Smoke Test — MANDATORY before any "done" or ship

**Why this exists.** Data-layer checks ("I called the function and it returned" / "I wrote the doc and
read it back") are necessary but **not sufficient**. Render regressions, CSS bleed across surfaces,
broken hover/affordances, dead buttons, and data duplication/orphaning are **invisible** to
function-level verification — they only surface when you drive the real rendered UI a human touches.
The Notebook v3.112 ship passed a "9/9" data-layer check and still shipped a dead Create button, a dead
Yumi chat, a broken Arcs List view, lost hover affordances, and a duplicated shelf — all of which a
60-second UI pass catches instantly. **If a human can't see it or click it, it isn't done.**

### Verification-safety rules (always, no exceptions)
- **UI-driven > function-call.** Prove behavior by clicking/typing through the rendered app, not by
  invoking functions in the console. A green function-level check is a precondition, never the proof.
- **Never run destructive verification on a real user account.** No clearing its `localStorage`, no
  forced auth-merges, no write/delete cycles on `prestona255` (or any real account). Use a **fresh
  throwaway Firebase account** for all write/behavior tests. (Destructive verification on the real
  account is the suspected cause of the v3.112 shelf-duplication damage.)
- **Back up before any recovery write** to a real account — export the relevant Firestore docs to a
  local JSON file first, so the action is reversible.
- **Counts must match data.** On every data-bearing surface, the rendered count must equal the stored
  count (this is how you catch duplication and orphaning).
- **Console must be clean** on every surface you check.

### When to run
- **FULL smoke test before every final acceptance gate / ship.**
- **Any change touching `views.js` or shared CSS (`components.css` / `theme.css`)** automatically
  triggers, at minimum, a render check of **Shelf + Arcs (List & Web) + Notebook + a console scan** —
  because the stylesheet is global and a single over-broad selector bleeds across surfaces (exactly how
  the notebook epic broke the Arcs List view from a notebook-only change).

### The surface checklist (drive each, signed in, on representative data)
- **Home** — hero + "open the constellation" render; no console errors.
- **Shelf** — books render **once each (no duplicates)**, covers correct, read-status chips present;
  Covers + List views both render; add/scan/bulk controls present. **Rendered count == stored count.**
- **Arcs — List** — arcs render; each arc's sub-theories render as a **proper list (NOT blown-up book
  covers)**; descriptions intact.
- **Arcs — Web / constellation** — glyphs + links render; no crash.
- **Sub-theory** — **hover a sub-theory card reveals its action affordances (unlink, etc.) and they
  click**; the sub-theory detail opens (evidence rail + register/publish controls present).
- **Notebook (the spread, Alt 1)** — tabs + counts correct; **writeline grows with content (type past
  one line — nothing is clipped or unreachable)**; capture in each register (marginalia / journal /
  question) routes correctly (by-kind visibility; bookless → Inbox); **gather → Choose an arc → Create
  produces a real sub-theory** with the gathered notes as evidence (verify end-to-end **by clicking**);
  master "Yumi reads along" switch + "What Yumi sees" present and reflect state.
- **Yumi** — chat opens and a message **round-trips**; if the endpoint is gated or down, it must **fail
  gracefully with the expected message**, not a generic crash.
- **Logged-out** — protected pages (Notebook, Arcs) render a sign-in prompt with **no crash**.

Record each surface as **PASS/FAIL with the actual observed evidence** (rendered values, console
output, screenshots where useful). **A single FAIL blocks "done."**

## Operational notes

- Z-INDEX LEDGER (consult before adding stacked chrome): Yumi Bloom 9999
  · app modals/pickers 10021 (the kit card too) · the kit's small pop-up
  10022 (over a kit card; B3) · intro panels 10005 · intro summon 9990 ·
  intro journey 10060.
- RENDER RIG: clear the service worker + caches before verifying any edit
  (the SW precaches index.html/components.css, so stale files serve
  otherwise); reset per-surface seen-flags when testing first-run flows.

## Studio Protocol (added July 2026)

How Praxis gets built now: a repeatable loop, one surface at a time, tracked in
`docs/studio`. The Builder (`docs/studio/builder.html`) is a generated view of it.

- THE LOOP — **scan → shape → build → close.** scan = the `studio-scan` agent
  audits ONE surface through the seven lenses and drafts a round brief; shape =
  forks resolved with Preston + the surface mockup reconstructed against Universal;
  build = a staged Claude Code build under FIX-PROTOCOL discipline, one commit;
  close = a round closes ONLY on Preston's felt pass.
- THE SEVEN LENSES (every scan): code health · data/state integrity · performance ·
  accessibility · UX/interaction · canon fidelity (against Universal + the gilding
  law) · product gaps.
- `docs/studio` IS THE STUDIO'S TRUTH — the markdown is the record: `sequence.md`
  (the build sequence) + one `<slug>.md` per surface (census facts + Decisions,
  Gap ledger, Round history, Next). The defect audit maps what's BROKEN; the studio
  loop maps what's MISSING; both file here.
- THE BUILDER IS A GENERATED VIEW — `docs/studio/builder.html`, emitted by
  `tools/studio-build` (run `sh tools/studio-build`). Never hand-edit it; edit the
  markdown and regenerate.
- THE OVERNIGHT QUEUE — `docs/studio/overnight.md` is the source of truth for small,
  single-surface, revert-safe fixes that run unattended overnight (committed, never
  pushed; Preston pushes after the morning felt pass); it carries the three-bucket
  intake rubric (OVERNIGHT / ROUND GAP / PROGRAM) and the item schema. The Builder's
  Overnight panel is its generated view.

Two standing rules — they join the existing session rituals:
- SESSION-START — before any studio, build, or roadmap work, read
  `docs/studio/sequence.md` for the current build state (alongside
  `sh tools/ground-truth`).
- CURRENCY — every round close and every studio-relevant build MUST update the
  surface markdown + `sequence.md` and re-run `tools/studio-build`. Automatic, not
  optional — the Builder drifts the moment the markdown moves without a regenerate.
- BUILDER CADENCE (Preston 2026-07-18, permanent) — regen the Builder ONLY at PUSH
  POINTS and session close, never on intermediate local-only commits (note "builder
  deferred to push" in those). **For a data-write slice, the FINAL LOCAL commit that
  awaits Preston's push word IS the push point — the Builder regen rides that commit**
  (the HALT is for the push, not for the regen). "Never on local-only commits" scopes
  to INTERMEDIATE commits only.

A round closes ONLY on Preston's felt pass — computed styles and green gates are
necessary, never sufficient (the VISUAL GATE lesson).

- THE SEQUENCE IS A LIVING PLAN, NOT A LOG. At every round close (and any build
  that materially changes direction), re-evaluate `docs/studio/sequence.md` — not
  just append: promote gaps that proved severe, demote or retire work that closed
  or lost relevance, keep `## Now` to the 3 truest next moves, move completed items
  to Shipped, and record a one-line rationale for any reordering under `## Re-plan
  log` (dated). Then regenerate the Builder. The Builder's front sections must
  always reflect the CURRENT direction, not the direction as of install.
- GUARDRAIL — THE AGENT ADAPTS, PRESTON STEERS. Re-ordering WITHIN Now/Next on
  fresh evidence is autonomous (with a dated rationale). But any re-plan that (a)
  changes the launch spine, (b) retires an item outright, or (c) contradicts a
  decision Preston made is NEVER applied silently — it is written as `PROPOSED:` in
  the Re-plan log and rendered as a flagged, distinct entry at the top of the
  Builder's sequence page for Preston to confirm or reject. The plan adapts to
  reality; the direction stays his.
