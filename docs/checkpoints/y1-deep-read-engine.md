Y1 DEEP READ ENGINE STARTED 2026-12-04

# Y1 — The deep read engine, dark — Stage 0 (read only)

Model: Opus 5.5, default effort. Lane FULL (proxy + paid calls): reviewer and red-team lifted by the brief
("Reviewer and red-team"). Stage 0 changed no app, test or tool file. It cut the branch and wrote this file.

## Pre-checks (all three PASS)
1. `git fetch origin` clean. Tracked tree clean (`git status --porcelain --untracked-files=no` empty); 120 untracked
   entries, the long-standing set (design/, docs drafts, scratch diffs), none touched. Branch at start:
   `build/capture-circle-push-record` @ 6b912a7.
2. `git merge-base --is-ancestor 6b912a7 origin/main` → exit 0 (origin/main IS 6b912a7). `git branch --no-merged
   origin/main` does not list `build/capture-circle` (lists only old claude/*, audit-hold-22nov, mockup branches).
3. `C:\Users\pallen\Downloads\y1-yumi-instructions.md`: 11,910 bytes, SHA-256
   b0b5dcdfead82b49a5aed7a95fa5451545f103adb39a33dcb98b900f3069fcbc — both match.

## a. Protocol files, branch, versions
- Found: CLAUDE.md, BETA.md, PROTOCOL.md (v1.3), docs/FIX-PROTOCOL.md (v1.4), .claude/agents/{fix-red-team,
  praxis-reviewer, praxis-recon, repo-mapper, studio-mockup, studio-scan} = `model: sonnet`, fix-implementer =
  `inherit`. Missing: none. `sh tools/ground-truth`: HEAD 6b912a7, hook ARMED (core.hooksPath = hooks).
- Branch `build/y1-deep-read` cut from origin/main, HEAD 6b912a7f12e3. Its upstream was UNSET on purpose
  (git set origin/main as upstream on creation; unset so no bare `git push` can aim at main).
- origin/main after fetch: 6b912a7f12e361cc2f848a0a03e4c99aef3e4a6c. Local main: f71c378a5a8a (stale, untouched).
- sw.js on origin/main: `praxis-v3.353` → this build ships `praxis-v3.354` (final commit only).
- BETA.md has NO row for Y1 or "Deeper Yumi" beyond F2 ("in design, its own chat"; build order puts R4, R5 next).
  A Y1 row lands in this build's commit (BETA.md: "A feature joins the first launch only by getting a row here").

## b. Today's lens read
- Prompts: `LENS_GEN_SYSTEM` yumi-brain.js:881 (one-call, kept for lxAskToRead + say-back); `LENS2_SYSTEM` :928
  (the two-step read, every lens read since v3.326).
- Gather: `gatherLensLibraryMetadata()` :982 — per book title, author, genre, category (`lensBookCategory` :1054);
  kept names (userThemes), offered names (`lensOfferNamesForPrompt`, state.js:2889: open + later + declined),
  values (`profile.values`). titleToId never serialized.
- **The 240-book cap**: `VALUE_RETROFIT_MAX = 240` yumi-brain.js:1793, applied in the gather at :1043 by
  `prioritizeValueBooks` :1799 (movedMe / valueMarks first, then cut to 240).
- Message: `buildLensGenUserMessage` :1088 (`N. "Title" by Author [Category]` + kept / offered / values lines);
  `buildLensNamesMessage` :1227; `buildLensReadingMessage` :1235.
- Calls (all `claude-sonnet-4-6` through `aiProxyFetch` :111 → `/.netlify/functions/claude-proxy`):
  `generateLensNames` :1246 max_tokens 400 · `generateLensReading` :1278 max_tokens 600 · `generateLenses` :1164
  max_tokens 800 · `generateLensReReading` :1200 max_tokens 600. No thinking, no effort, no streaming, no
  client timeout on lens calls.
- Eval: `evalLensNames` :1641, `evalLensResponse` :1512, `evalLensReading` :1701; reader-claim list
  `LENS_VOICE_LINT` :1385 via `lensVoiceHit` :1475; value collision `nameCollidesWith` :1330 (whole-word
  containment); lens collision `sameLens`/`lensTwinOf` :1495/:1503 (same name ignoring case, or ≥2/3 books shared);
  `isBlockedLensName` :1317.
- Trigger: `lensRunGeneration(uid)` views.js:30256 — checks the yes (`isYumiYesGranted`) and the floor
  (`lensShelfCount` ≥ `LENS_OFFER_FLOOR` 5, state.js:2838), then NAMES → `evalLensNames` → `createLensOffers` →
  `markLensRead`. Called by `maybeAutoLensRead` views.js:30386 (from the Lenses page :30461 and Home/sky :31698,
  under `mayAutoReRead` state.js — never-read, or ≥5 books / ≥10% moved and ≥24 h), the "Ask Yumi again" button
  :30418, and the hand's 'ask' :31602. READING per offer: views.js:30349.
- Measured times (docs/checkpoints/l4.md): v3.317 three 504s at 30.09 / 30.58 / 30.22 s; v3.318 200s at 22.8–30.3 s;
  two-step NAMES 5.48 s, READING 7.31 s (Netlify log, 16 Nov).

## c. What is saved today, and what Y1 writes (nothing)
- `/userLensOffers/{uid}` = `{ offers: {<id>: {name, lead, close, q, reading, bookIds, leftOuts, themes, said[],
  names, clauses, state open|later|declined, round, look, createdAt, decidedAt}}, lastReadAt, lastReadBookCount }`
  (state.js:2825–2870; load integrations.js:2695, save :2811). What the reader said rides `said[]` (≤4, ≤500 chars).
- Kept lenses: `state.userThemes` (name, bookIds, look, keptAt …) → /userThemes. Values: `profile.values`.
- Device writes in the lens path: `yumiMarkLensNamesSent` yumi-brain.js:1129 writes
  `praxis_yumi_lensnames_sent_<uid>` (sv). **The deep read must not call `generateLens*` or this stamp.**
- Y1 READS: userBooks bookIds, books, notebookEntries, userThemes, lens offers, profile.values/yes/readsAlong.
  Y1 WRITES: none — no state mutation, no saveState/mark*Dirty, no sv(), no Firestore. Proof #8 asserts it.

## d. The proxy
- netlify/functions/claude-proxy.js (6,207 B): shared secret (PRAXIS_CLIENT_KEY) → `ceiling.enforce` (counts) →
  1 MiB body cap → `ALLOWED_MODELS = {'claude-sonnet-4-6'}` :27 (else 400 `model_not_allowed`) →
  `MAX_OUTPUT_TOKENS = 4096` :30 clamp → plain non-streaming `fetch` to api.anthropic.com, `anthropic-version
  2023-06-01`. Lambda-compatible `exports.handler`.
- Daily count: lib/ceiling.js `enforce` — verifies the Firebase ID token (RS256, no dependency), allowlist
  `betaAllowlist/{uid|email}` (403 `not_listed`), Firestore `aiUsage/{uid} = {day, count}` via the service
  account, count-before-forward, cap `PRAXIS_AI_DAILY_CAP` (default 300) with `PRAXIS_AI_CAP_OVERRIDES`; 429
  `daily_limit`. `enforce` returns null on admit and does NOT hand back the uid — the deep-read gate needs it
  (exported `verifyClaims` gives it without a second implementation).
- Monthly deep-read count (fix build 2, not built). CORRECTED after the recon gate (finding 1): it cannot ride
  `aiUsage/{uid}` as written, because ceiling.js:253-254 writes a day roll as an `update` with NO updateMask, which
  replaces the whole document — the monthly fields would be erased every UTC midnight. Either a separate server-only
  doc (`deepReadUsage/{uid} = { month: 'YYYY-MM', runs }`, a pure decision in ceiling-core.js beside `decide`, counted
  at a deep read's first step) or `_writeUsage` given an updateMask (which also touches shelf-vision.js, the other
  caller of `enforce`). A separate doc needs a client delete rule like aiUsage's so account deletion can remove it.

## e. Time (the blocker — FORK 1)
- Config: no netlify.toml; no per-function timeout set anywhere.
- Host docs (read 4 Dec 2026, docs.netlify.com/build/functions/configuration): synchronous limit 60 s, not
  configurable; background functions 15 min, empty 202 to the caller, retried after 1 and 3 min on error, 256 KB
  payload; streaming: 60 s on the Functions API page but "10 second execution limit" on the Lambda-compatibility
  page (the docs contradict); edge functions 50 ms CPU, 40 s response-header timeout, body duration unstated.
  Lambda compatibility mode is deprecated (no deploys after 1 Jul 2027).
- Measured on THIS site: every cut-off was at ~30 s (30.09, 30.22, 30.30 [a 200], 30.58 s). The site's real
  synchronous ceiling is ~30 s, not the docs' 60.
- Streams today: no.
- Opus 5.5 cannot have thinking turned off (effort is the only lever). Step 1 for 150–260 books returns 2.5–4k
  tokens of JSON plus thinking; at any plausible speed that is 1–3 minutes. **A deep-read step does not fit a
  synchronous call on this host.** Options are in FORK 1 below. I do not choose alone.

## f. The data
- Per book: title ✓, author ✓, category ✓ (`lensBookCategory`), description ✓ (`book.description`, '' default,
  state.js:407), status ✓ (`normalizeStatus`, absent → 'reading'), date added ~ (`book.addedAt` is the CATALOG
  record's first entry, state.js:18–20, not a per-shelf date; per-shelf add dates do not exist — FORK 8), moved me ✓
  (`movedMe`), note count — computed (FORK 4).
- Descriptions in the test library: **NOT MEASURED.** The browser pane refused both praxisreader.com and
  praxis-reading.netlify.app from this machine, and no export of prestonpraxistest's shelf is in the repo. The
  test page's "what will be sent" line counts it on first open; that is the measurement.
- Switches that decide a note Yumi may read (all of them, today): the one yes (`profile.yumiYes === 'granted'`,
  state.js:1454, also enforced in aiProxyRequest); the master switch `profile.yumiReadsAlong !== false`; per note
  `isPrivate !== true`; `register !== 'journal'`; non-blank body (`_visibleEntriesForScan` yumi-brain.js:2856). Y1
  adds `e.userId === uid` (the substrate does not check it; lxNotesOn does). The substrate also caps to the 20
  newest, each cut to 240 chars, and What Yumi Sees says so (views.js:23284–23306) — FORK 3.
- Saved passages: **cannot be told apart.** Every note goes through `captureNote` views.js:5259 (or the journal /
  marginalia editors :5612, :21528); none records a source. A photo note stores `images[]` beside a body the reader
  typed (views.js:29058) — no OCR text. Nothing marks a paste. FORK 5.

## g. Sizes (estimates; tokens on the Opus 4.7+ tokenizer, ~3.3 chars/token)
- Description trim: whitespace collapsed, tags stripped, cut at 400 chars on a word boundary, "…" appended when cut.
- Per-book line in steps 1–2: ~150 tokens (≈120 chars of fields + ≤400 description).

| step | in (150 books) | in (260) | out incl. thinking | max_tokens | effort | requests |
|---|---|---|---|---|---|---|
| 1 map | ~24k | ~40k | 3–4k JSON + thinking ≈ 8–14k | 32,000 | medium | 1 |
| 2 group | 6–9k each | same | ~1.6k JSON + thinking ≈ 4–7k each | 16,000 | medium | 6–12, **3 at once** |
| 3 propose | ~20k | ~30k | ~2k JSON + thinking ≈ 8–14k | 32,000 | high | 1 |

- All steps: `model: claude-opus-5-5`, `thinking: {type:"adaptive"}` (cannot be disabled on Opus 5.5), display
  omitted (default), `output_config.effort` as above (Opus 5.5 defaults to medium, so it is set explicitly), no
  temperature (400 on this model), no prefill (400), streaming per FORK 1.
- Cost per run at $4 / $20 per million: 150 books ≈ 110k in / 70k out ≈ $1.85; 260 books ≈ 170k in / 100k out ≈
  $2.70. Re-asks add one step's cost each. A run is 1 + groups + 1 ≈ 8–14 calls against the daily 300.
- Proxy deep-read output limit: 32,000 (deep-read requests only; every other request keeps 4,096).

## h. The splitter (code, not Yumi)
Rule: an answer splits at (1) every line break, and (2) after a run of `.` `!` `?` (with any closing quote or
bracket) that is followed by whitespace — unless the word before it is a known abbreviation (e.g, i.e, etc, vs, mr,
mrs, ms, dr, st, no) or a single letter. Each piece is the exact substring with only its outer whitespace left
off; a piece with no letter or digit is dropped; ids a<q>.<k> from 1. Nothing is corrected or joined.
- A1 "I want to be surprised. Mostly I look for teh feeling that someone else has thought my thoughts before me!
  Also history, theology and books about cities." → a1.1 "I want to be surprised." · a1.2 "Mostly I look for teh
  feeling that someone else has thought my thoughts before me!" · a1.3 "Also history, theology and books about
  cities."
- A2 "That forgiveness isnt weakness. e.g. my dad never forgave anyone and it cost him; i chose different" →
  a2.1 "That forgiveness isnt weakness." · a2.2 "e.g. my dad never forgave anyone and it cost him; i chose different"
- A3 "I'm a nurse on nights\nI read on my breaks... mostly poetry lol\n\nmy kids are 4 and 7" → a3.1 "I'm a nurse on
  nights" · a3.2 "I read on my breaks..." · a3.3 "mostly poetry lol" · a3.4 "my kids are 4 and 7"

## i. A live deep read before origin/main moves
No. Netlify builds main only (no branch or preview deploys), Firebase sign-in allows only the listed hosts, and
Node is blocked here, so this branch's proxy cannot run anywhere before main moves. The one paid live read on
prestonpraxistest can only follow a push — which is the case for FORK 2.

## j. The test page
Route `#deepread`, hidden (no link from any room), drawn by renderRoute in views.js from a new
`renderDeepReadPage()`; existing tokens and classes only. Signed out → the existing sign-in prompt. The engine in a
NEW file `js/deep-read.js`, loaded after yumi-brain.js (it uses `aiProxyRequest`, `nameCollidesWith`,
`lensVoiceHit`, `normalizeLensTitle`, `lensKeptThemes`, `lensOfferList`), so yumi-brain.js stays byte-unchanged
and "today's lens read is unchanged" is provable by a zero diff. Adds one `<script>` to index.html, one precache
line to sw.js, the file to the CLAUDE.md load order and to tools/checks.ps1's parse list. (FORK 10.)

## k. One build or two, and the forks (verbatim for Preston)
**FORK 1 — how a 1–3 minute step reaches the reader.** Measured ceiling ~30 s; a step needs 1–3 min.
  - A. Background function (`deep-read-background`) makes the Anthropic call; it writes the reply to a server-only
    Firestore doc (`deepReadReplies/{uid}`, one at a time, no client rule — the client cannot read it), and the
    client polls claude-proxy, which returns the reply and deletes the doc (stale after 1 h). Real time. Costs: a
    transient cloud write (against the letter of "saves nothing" — a ruled exception), never-throw discipline
    (Netlify retries a thrown background function = a second paid call), 256 KB request cap (≈400+ books with
    descriptions would need a shorter trim — a named error, not a silent cut).
  - B. Message Batches: three sync calls (create, poll, fetch); no Praxis store at all; 50% cheaper; but each step
    waits minutes to (rarely) hours — unusable for Y2's conversation.
  - C. Edge function streaming the reply: 40 s header timeout is met by the stream's first event, but how long a
    streamed body may run is unstated; the ceiling (Node crypto) would need a second Deno implementation.
  - D. Synchronous calls, smaller steps: cannot fit — step 1 alone exceeds 30 s at 150+ books.
  **Recommendation: A.** Only A is both real-time and documented.
**FORK 2 — one build or two.** **Recommendation: two.** Y1a: the proxy gate (PRAXIS_DEEP_READ_UIDS, Opus 5.5 for
  marked requests, the raised limit) and FORK 1's transport, pushed; then the one paid live read measures Opus 5.5's
  real step times. Y1b: the engine, the checks, the test page and the rig suite, with token limits set from that
  measurement. One build means the live read can only happen after the whole engine is pushed unmeasured.
**FORK 3 — which notes.** (a) every note Yumi may see, full text (the brief's "exact text"); What Yumi Sees then
  under-states what a deep read sends — copy fixed by the build that opens it to readers (only listed uids can run
  it in Y1); or (b) today's substrate: the 20 newest, each cut to 240. **Recommendation: (a).**
**FORK 4 — a book's note count.** Count only notes Yumi may see, or all notes (which tells Yumi private / Journal
  writing exists). **Recommendation: only notes Yumi may see.**
**FORK 5 — saved passages.** The data cannot tell them apart. **Recommendation:** no note is marked in Y1; the note
  shape carries the mark from one predicate that returns false today, and proof 2 tests the marking on a fixture.
**FORK 6 — apostrophes.** "A quotation mark of any kind" would drop "Freire's" or "hooks’". **Recommendation:**
  ' and ’ between two letters are apostrophes, not quotation marks; every other ' " “ ” ‘ ’ « » „ ‚ ‹ › drops.
**FORK 7 — the collision set.** The brief names kept, set aside and turned down; today's read also excludes OPEN
  offers. **Recommendation:** include open offers in both the input names and the drop check, as today.
**FORK 8 — "date added".** No per-shelf date exists. **Recommendation:** `book.addedAt`, else the id's timestamp
  (mergeRecordAge's rule), else omitted.
**FORK 9 — BETA.md.** Y1 has no row and the order says R4, R5 next. A row is added in this build's commit;
  **Preston places it.**
**FORK 10 — the engine's file.** **Recommendation:** new js/deep-read.js (yumi-brain.js byte-unchanged).

Proxy design (any fork-1 option): the deep-read mark is a body field the proxy strips before forwarding; for a
marked request the proxy verifies the token and checks the uid against PRAXIS_DEEP_READ_UIDS BEFORE
`ceiling.enforce` counts, so a refused request is never counted (403 `deep_read_not_listed`; variable unset → 503
`deep_read_unconfigured`); only then may `model` be `claude-opus-5-5` and max_tokens reach 32,000. An unmarked
request is byte-for-byte today's path (Sonnet only, 4,096).

## l. The environment variable and the two uids (Preston)
1. The uids: Firebase console → project → Authentication → Users → the "User UID" column, one row for
   prestona255@gmail.com and one for prestonpraxistest@gmail.com. (Or, signed in on each, the on-screen `#diag`
   report prints the uid.)
2. Netlify → the site → Site configuration → Environment variables → Add a variable → Key
   `PRAXIS_DEEP_READ_UIDS`, value `<uid1>,<uid2>` (comma, no spaces), scope Functions, same value for all deploy
   contexts → Create. Set it before the push: functions pick up variables at deploy.
3. Note: the Lambda-compatibility page says all environment variables together may not exceed 4 KB, and
   PRAXIS_SA_KEY is a whole service-account JSON (typically ~2.3 KB). The new variable is ~60 bytes; if a deploy
   reports that limit, this is why. (Not measured: the variables' sizes are not visible from here.)

## Recon reviewer gate (FIX-PROTOCOL §1#8)
Not yet run. It runs on this file after Preston's go, before any line is written.

HALT — awaiting Preston's go (and rulings on FORKS 1–10).

---

# Y1a — the long-step path, dark (built 4 Dec 2026 on 6b912a7, praxis-v3.354)

Ruled by Preston, 4 Dec 2026 (the GO for Y1a, rulings 1–10). Model: Opus 5.5, default effort. Branch
`build/y1-deep-read`. Staged, NOT committed. This section is the build report; Stage 0 above is unchanged except §d,
corrected after the recon gate.

## The recon gate (FIX-PROTOCOL §1#8) — fix-red-team on Stage 0
2 BLOCK, 4 NOTE; neither BLOCK needed a ruling. (1) §d's monthly count could not ride `aiUsage/{uid}` (a day roll
replaces the whole doc) — Y1a builds no monthly count; §d corrected above. (2) Polls through claude-proxy would be
counted by `ceiling.enforce` — ruling 1 already forbade it; the build answers a pickup BEFORE the ceiling. Notes taken:
size-check before parse on the marked path; firestore.rules has no match and no wildcard, so a new collection is
denied to every client with NO rules change (not a STOP); checks.ps1 picks up js/*.js and rig suites by itself
(Netlify functions are not parse-checked — the rig runs them instead); the ~30 s ceiling confirmed.

## What was built
| file | what | bytes (LF) |
|---|---|---|
| netlify/functions/claude-proxy.js | one require + one door before `ceiling.enforce` (`deepRead.handle`); null for every unmarked request | 6,075 → 6,581 (+506) |
| netlify/functions/lib/deep-read-core.js | NEW, pure ES3: who may (PRAXIS_DEEP_READ_UIDS, fail closed), what may be asked (Opus 5.5, ≤32,000, six keys), job id / owner / 15-min stale, the held doc's only fields, the streamed-reply reader | 12,648 |
| netlify/functions/lib/deep-read.js | NEW, Node glue: the door (start / pickup), the held job on Firestore REST via the service account, the signed background call, runJob, the sweep | 16,257 |
| netlify/functions/deep-read-background.js | NEW, the background function (15 min, 202 at once); never throws | 855 |
| netlify/functions/deep-read-sweep.mjs + netlify.toml | NEW, the scheduled sweep (every 5 min) — the repo's FIRST netlify.toml, holding only that schedule | 693 + 257 |
| js/deep-read.js | NEW: the three instruction texts (generated from the file), `deepReadSendStep`, the #deepread timing page | 28,673 |
| js/views.js | the #deepread route (beside #diag) + `tabbarTabFor` lists it (no tab lit) | +289 |
| index.html · sw.js | the script tag after yumi-brain.js · precache line + `praxis-v3.353` → `praxis-v3.354` | +41 · +80 |
| BETA.md · CLAUDE.md | the Y1 row (+ two edits, below) · the load-order line | +655 · +137 |
| tools/rig/scenarios/y1a.js + tools/rig/fixtures/y1/server-sim.js + y1-yumi-instructions.md (copy, sha256 b0b5dcdf…) | the proof | 26,736 + 13,707 + 11,910 |
Diff vs 6b912a7: 16 files (with this report), 1,643 insertions / 7 deletions before this section.
`js/yumi-brain.js` byte-unchanged (blob e06a56c2 on both). firestore.rules untouched. Foundations: lumen-amber
11,953 B md5 631bc2aa…, marks.js 772886c0… — unchanged.

## The flow (ruling 1, as built)
Client `deepReadSendStep` (consent gate in aiProxyRequest, size checked first) → claude-proxy `handle()`: over
240,000 B → 413 `deep_read_too_large` (nothing counted, no call) → token → PRAXIS_DEEP_READ_UIDS (unset/empty 503
`deep_read_unconfigured`, unlisted 403 `deep_read_not_listed`, neither counted) → shape (Opus 5.5 only, max_tokens
≤ 32,000, only model/max_tokens/system/messages/thinking adaptive/output_config.effort) → `ceiling.enforce` (the ONE
count; allowlist, ghost doc, daily limit) → sweep → held doc `deepReadJobs/<uid>__<32 hex>` `{status:'queued',
createdAt}` → background call signed (HMAC-SHA256 under the service account's private key over the job id and the
exact request) → 202 `{job}`. Background: signature → job queued and fresh → claim queued→running under an
updateTime precondition → stream from Anthropic (13-min abort) → write ONLY `{status, reply, stop, inTok, outTok,
cacheRead, cacheWrite, ms}` (or `{status:'error', code, …usage}`), exists:true so a swept job is not revived.
Pickup: same uid gate, NO ceiling call; owner only (`drOwns`: the part after `uid__` must be exactly the random
part); done/error/expired handed over and deleted. Client: max_tokens → `deep_read_cut_off`, refusal →
`deep_read_refusal`, empty → `deep_read_empty`, other stops → `deep_read_stopped`, two passing 502/503/504 tolerated,
the third ends it.

## Decisions made in the build (for Preston's read)
- D1 The 220-book sample: the repo holds only ~27 clean distinct fixture books (tools/rig/scenarios/r2.js,
  tools/r2-test, the rig's shelf books), not 220. They are cycled to 220 entries; statuses, dates, "moved me" and
  note counts are made up by rule; no descriptions exist in the fixtures, so none is sent. The timing therefore
  measures a shelf with NO descriptions (smaller input than a real shelf; output size is the driver of time).
  No reader data. The step-1 user message layout is Y1a's own, provisional (Y1b owns the real one).
- D2 The 15-minute rule needed a clock, so a scheduled function: `deep-read-sweep.mjs` in the newer function style
  (the only style Netlify documents a netlify.toml schedule for without a package), plus a sweep at every start.
  This adds the site's FIRST netlify.toml, holding only `[functions."deep-read-sweep"] schedule = "*/5 * * * *"`.
- D3 The held doc also carries `createdAt` and `startedAt` (the 15-minute rule needs a clock) and `ms` (server time
  of the model call) beside the reply, usage and status. Nothing else can be written (`drDocFields` whitelist).
- D4 A marked request with a non-Opus model now gets an uncounted 400 `model_not_allowed` from the deep-read door
  (before: the ordinary path, counted). Stricter, uncounted.
- D5 BETA.md, two edits beyond the Y1 row (the reviewer asks that both reach you): the page was already at 150 lines
  ("keep under 150"), so lines 6 and 7 (two dated order rulings) were joined onto one line; and the CC row's status,
  stale since 3 Dec, now reads "pushed 8d5be34, branch run #28 green (47 of 47), live as praxis-v3.353" (from
  capture-circle.md:177–180). There are no Scan rows in BETA.md, so "ahead of the Scan builds" has nothing to sit
  before; the row sits after CC, before R4.

## The proof — rig suite y1a (the real function files, fakes only at the network edge)
- On origin/main 6b912a7: **0 / 13 passed, 13 failed, then STOPPED in [Y1]** (the first draft of the suite read
  6 / 21, 15 failed, STOPPED in [Y3]; its six passes were the controls that must pass on both: today's lens call, the
  ordinary Opus refusal, the daily limit).
- On this build: **66 / 66 passed, 0 failed** (Y0–Y8: the gate, today's lens call body-for-body, start/background/
  pickup, held fields, owner, lookalike owner, retries, forged signature, leftovers, named errors, the client end to
  end, nothing saved on the device or the rig's cloud, the three texts 2,701 / 2,386 / 5,560 character for
  character, the hidden page).
- Mutations, each in a scratch copy: the owner check removed + the retry guard removed (no status check, no
  updateTime precondition) → FAIL "a retried invocation … no second model call" (got still-in-a-model-call, 2 calls),
  FAIL "pickup by a different uid" (200); pickups made to count → FAIL "pickups never moved the daily count" (4 vs 2)
  and FAIL Y6 "counted once" (2 vs 1); the old, looser owner check → FAIL the lookalike-uid check (200, "not yours").
- Full `tools/checks.ps1` on the final bytes (11:14–11:4x, once): **`CHECKS: 49 of 49 passed, 0 failed`** — every existing harness and suite at its count (fx1c 72, delete 58, export 58, ceiling-core 36, lens-data 101, lens-eval 68, r1 88, r3 68, r2-test 116, lc2 76, kit 10; rig b2 231, b3 270, capture-circle 259, d1a 82, fb-1a 99, fb-1a-extras 20, fix-a 51, motion-switch 12, r2 158, r3 32), plus parse js/deep-read.js and rig y1a 66/66.

## Gates
- Reviewer (praxis-reviewer, Sonnet): HOLD on the report only (this section was not yet written; the reviewer read
  Stage 0) and the two BETA.md edits (D5). Code: ES3 PASS, parse PASS, scope PASS, yumi-brain unchanged PASS, sw.js
  PASS, load order PASS, proof coverage PASS, COPY IS A CONTRACT PASS. Asked for the unverified list (below).
- Red-team (fix-red-team, Sonnet, deep): no BLOCK. NOTES, handled: (1) `drOwns` let uid `a` claim uid `a_`'s job
  → FIXED (exact random part), proven by a new check that fails on the old code; (2) a passing 502/503/504 on pickup
  abandoned a running job → FIXED (two tolerated, the third a named error), proven; (3) the background URL came from
  the Host header first → FIXED (Netlify's URL variable first), proven; nit: a non-ASCII signature threw inside the
  never-throw guard → FIXED (byte lengths compared first). Recorded as residuals: (4)–(5) below.

## Residuals (named, not absorbed)
- R1 A start is counted before the held doc and the background call exist: a store failure (503) or a background
  start failure (502, doc deleted) after the count burns one of the day's calls with no model call. Fails safe.
- R2 If the background's final write fails, the job stays "running" until it is 15 minutes old, then expires (410);
  the paid reply is lost. If a pickup's answer is lost after the delete, a second pickup reads 404. Y1b's engine
  should treat both as a named error for the step (it does: `deep_read_no_job` / `deep_read_expired`).
- R3 A deleted reader's held reply lingers up to 15 minutes (server-only; no client can read it; account deletion
  cannot remove it because there is no client rule).
- R4 Older drift noticed, not fixed: `/js/intros.js` is loaded by index.html but not in sw.js's precache list.

## UNVERIFIED — the rig is a browser with fakes; none of this has run on Netlify, Firestore or Anthropic
- The Node runtime: fetch streaming (`res.body.getReader`, `TextDecoder`), node crypto HMAC / timingSafeEqual /
  randomBytes, and the function bundler (the .mjs sweep's default import of a CommonJS lib).
- netlify.toml: that a file holding only the functions block leaves the UI's build and publish settings alone, and
  that the schedule appears in the Functions tab (scheduled functions run only on the published deploy).
- Firestore REST: commit preconditions (409 / 404 / 400 FAILED_PRECONDITION), updateMask, runQuery on `createdAt`,
  default deny on `deepReadJobs` (read from firestore.rules, not tested).
- The background call: proxy → `/.netlify/functions/deep-read-background` on the same site, 202, `event.body` plain.
- Anthropic: `claude-opus-5-5`, `thinking: {type:'adaptive'}`, `output_config.effort` and the streamed event shapes
  with `anthropic-version: 2023-06-01`.
- The start path makes about eight sequential network calls inside the ~30 s synchronous function; no timing taken.
- Persistence: the rig is signed out of real Firebase. No paid call was made by this build.

## Before the push (Preston) — PRAXIS_DEEP_READ_UIDS
1. Firebase console → the project → Authentication → Users → "User UID" for prestona255@gmail.com and for
   prestonpraxistest@gmail.com (or each account's on-screen `#diag` report).
2. Netlify → the site → Site configuration → Environment variables → Add a variable: key `PRAXIS_DEEP_READ_UIDS`,
   value `<uid1>,<uid2>`, scope Functions, the same value in every deploy context (changed 24 Dec: see 3) → Create. Before the push: functions
   read variables at deploy.
3. Since 24 Dec 2026 the value for branch deploys is `none` (set by Preston, on Preston's word): deep reads are off on previews, because `netlify/functions/lib/deep-read.js:157` sends the background call to the site's main address, so one started on a preview would be run by the LIVE site's function (Issues #117).

## After the push (Preston, one tap) — the measurement
Open https://praxisreader.com/#deepread signed in as a listed account that has given Yumi the one yes; hard-refresh;
confirm praxis-v3.354; tap **Run step 1** once; wait (the line counts seconds); tap **Copy** and paste the report back.
PASS: "Result: OK", a stop reason of end_turn, seconds and tokens shown. A refusal line names why. Then: Netlify →
Functions shows `deep-read-sweep` scheduled and `deep-read-background` invoked once; the build log shows the deploy
used the UI's build settings.

## Minutes (wall clock, from file and log times)
Stage 0 ~10:26–10:41 (≈15) · recon gate + design + host docs 10:42–10:53 (≈11) · build 10:53–10:58 (≈5) · proof,
failing-first and mutations 10:58–11:06 (≈8) · reviewer + red-team 11:07–11:10 (≈3, in parallel) · fixes + re-proof
11:10–11:14 (≈4) · full checks from 11:14.

## The push (4 Dec 2026) — recorded after the commit, not yet committed
- "commit" (Preston): e8869b1 on build/y1-deep-read, subject em-dash intact, 16 files, 1,987 / 7, blobs CR=0, sw.js
  praxis-v3.354. The commit hook passed (its ES3 notes were on rig code only).
- "push" (Preston) ran `tools/promote.ps1 -Branch build/y1-deep-read`, unedited. The first run pushed the branch at
  12:20:37 and watched run **#32** (id 47396699366) until 12:31, when the session ended under it; main untouched
  (6b912a7). The same script was run again: branch "Everything up-to-date"; run #32 completed **success** with
  `CHECKS: 49 of 49 passed, 0 failed` (commit e8869b1, praxis-v3.354, sw.js LF); main moved 6b912a7 -> e8869b1, a
  fast-forward, never forced: `PROMOTE: DONE -- main is e8869b1… (run #32 green)`. `git ls-remote`: main =
  build/y1-deep-read = e8869b1.
- Live check from this machine: the origin is unreachable (`curl` -> 000, exit 56, for praxisreader.com and
  praxis-reading.netlify.app). Discharged by Preston on device: the "After the push" click-path above.

---

# Y1b — the deep read engine and its test page, dark — Stage 0 (read only)

Started 4 Dec 2026. Model: Opus 5.5, default effort. Lane FULL: reviewer and red-team lifted by the brief ("Reviewer
and red-team"). Stage 0 changed no app, test or tool file; it cut the branch and wrote this section.

## Pre-checks (all PASS)
- `git fetch origin` clean. Tracked changes: only this file (the Y1a push record, +12 lines). Branch at start
  `build/y1-deep-read` @ e8869b1. `git merge-base --is-ancestor e8869b1 origin/main` → exit 0 (origin/main IS e8869b1).

## a. Protocol files, branch
- Found: CLAUDE.md, BETA.md, PROTOCOL.md (v1.3), docs/FIX-PROTOCOL.md (v1.4); .claude/agents fix-red-team,
  praxis-reviewer, praxis-recon, repo-mapper, studio-mockup, studio-scan = `model: sonnet`, fix-implementer = `inherit`.
  Missing: none. `sh tools/ground-truth`: HEAD e8869b1, hook ARMED, exit 0.
- Branch `build/y1b-deep-read-engine` cut from origin/main, HEAD e8869b17b36c, upstream UNSET (as Y1a).
  origin/main = e8869b17b36c9febca2adc011cc1c9e140f5d7a3. sw.js `praxis-v3.354` → this build `praxis-v3.355`.
- BETA.md's Y1 row still reads "Y1a built … Y1b not started"; its status is corrected in this build's commit.

## b. Anchors moved since Y1a
- js/yumi-brain.js, js/state.js, js/integrations.js: unchanged since Stage 0 (no commit touches them after 5af246b).
  Every yumi-brain / state anchor in Stage 0 holds (re-grepped: `_visibleEntriesForScan` :2856, `nameCollidesWith`
  :1330, `lensVoiceHit` :1475, `sameLens` / `lensTwinOf` :1495 / :1503, `evalLensNames` :1641, `isYumiYesGranted`
  state.js:1454, `lensOfferList` :2873, `lensKeptThemes` :2896, `lensAgainstList` :2909, `normalizeStatus` :463).
- js/views.js: Y1a added 6 lines at :908, so every Stage-0 views.js anchor past it is +6: `lensRunGeneration` 30256 →
  **30262**, `maybeAutoLensRead` 30386 → **30392**, `lxNotesOn` → **30236**, What Yumi sees' notes row 23284 → **23290**,
  `captureNote` 5259 → **5265**, `mergeRecordAge` **10657**.
- Y1a's own files (new anchors for this build): js/deep-read.js `DEEP_READ_WAIT_MS` :132 (14 min → 6), `deepReadSendStep`
  :173, `deepReadWaitFor` :206, the timing page `renderDeepReadPage` :359 (replaced); netlify/functions/lib/deep-read.js
  `handle` :151, `_pickup` :211 (deletes at :218); deep-read-core.js `drMarkOf` :67 (ops start / pickup), `drPickup` :132
  (`del: true` on done / error at :137 / :142).

## c. The rule for which notes Yumi may see (exact)
A note is sent, and counted on its book, only when ALL of these hold — today's code, no new switch:
1. the signed-in reader has given the one yes (`isYumiYesGranted`, state.js:1454; also enforced inside
   `aiProxyRequest`, yumi-brain.js:77 — without it nothing is sent at all);
2. the master switch is not off: `profile.yumiReadsAlong !== false` (the gate in `assembleContextData`,
   yumi-brain.js:392). Off → no notes at all; the books still go;
3. the note is the reader's: `e.userId === uid` (as `lxNotesOn` views.js:30236 and What Yumi sees' Journal count; the
   substrate itself does not check it);
4. `e.isPrivate !== true` and `e.register !== 'journal'` (the covenant filter, `_visibleEntriesForScan`
   yumi-brain.js:2856–2866);
5. `e.body` is a string that is not blank after trimming (same place).
Then, unlike the substrate: no cap of 20 and no cut to 240 — every such note, full text (Stage 0 FORK 3a, ruled).
No note carries a "saved passage" mark (FORK 5). Images are never sent; a photo-only note (blank body) is not a note
here. The engine reads `state.notebookEntries` directly and calls nothing that writes.

## d. Description trim, and the estimate for a 220-book shelf with descriptions and notes
**Trim (proposed, Stage 0's rule kept):** tags stripped, whitespace collapsed, cut at 400 characters on a word
boundary with "…" appended when cut; an empty result is "no description" and counted.
**Measured basis (Y1a, 4 Dec, live):** step 1 on 220 books, no descriptions: 33,922 characters of system + message
(measured here with the real `deepReadSampleStep1Message`: 31,221 + 2,701) → **14,065 tokens in** (≈2.4 chars a
token for that dense list), **6,869 out**, 55.0 s model, 60.5 s tap to reply, $0.19.
**Assumptions (not measured):** every book has a description near the 400 cap (~115 tokens at ~3.3 chars/token for
prose); 9 groups averaging ~30 books (books in more than one group); 100 notes Yumi may see, ~300 characters each;
output speed ~125 tokens/s as measured; ~6 s of start + polling overhead a request.

| step | requests | input tokens | output (thinking incl.) | seconds | cost at $4 / $20 per M |
|---|---|---|---|---|---|
| 1 map (medium) | 1 | ~40k | 7–10k | ~65–90 | $0.30–0.36 |
| 2 read (medium), 3 at once | ~9 | ~7k each, ~63k | 3–6k each, ~40k | ~35–55 each; ~3 waves ≈ 2–3 min | ~$1.05 |
| 3 propose (high) | 1 | ~30–40k | 8–15k | ~70–130 | $0.28–0.46 |
| **whole run** | **~11** (+ any re-asks) | **~140k** | **~60k** | **~5–7 min tap to lenses** | **~$1.75 (range $1.3–2.5)** |

Step 2's output is the largest unknown. A run is ~11 counts against the daily 300. Worst case per request: 32,000
tokens out ≈ 4.3 min, inside the new 6-minute limit.

## e. Does step 1 fit under 240,000 bytes?
**Yes.** ~142 bytes of fields a book line (measured) + ~385 bytes of trimmed description ≈ **530 bytes a book** →
220 books ≈ **120 KB** with the system text and wrapper. It stops fitting at about **450 books** if every book has a
full 400-character description (≈1,600 books with none). Over the cap the page says so before any call
(`deep_read_too_large`, checked on the device first, then on the server). Step 3 (≈ list + map + nine readings + the
linked notes, full text) is ~100–130 KB on the same shelf; a reader with many very long notes could pass the cap there —
the same named error, never a silent cut.

## f. Forks for Preston (numbered options, recommendation first)
**FORK 1 — a note on more than one book.** (A) it is listed once (one id) under every shelf book it names, and counted
on each; (B) only under its first book. **Recommend A.**
**FORK 2 — a note Yumi may see that is on no shelf book** (Inbox, or its book removed). Step 2 is the only step that
receives notes by book, and step 3 receives only the notes step 2 linked, so such a note has no place in any request.
(A) not sent; the "what will be sent" line counts it separately ("N notes, M on no book, not sent"); (B) give step 3 an
extra "notes on no book" block — a change to what step 3 is given. **Recommend A.**
**FORK 3 — what a re-ask sends.** (A) the same request again, unchanged; (B) the same request plus Yumi's failed reply
and one line naming what failed (a two-turn message, twice the input). **Recommend A** (the instruction texts stay
character for character; no new wording to Yumi).
**FORK 4 — "unreadable" vs "valid JSON".** The brief lists valid JSON as a step-1 check (one re-ask) and also names an
"unreadable reply" as an immediate error. (A) a reply that is not the asked-for JSON is a failed check: one re-ask, then
`deep_read_step<N>_bad_reply`; a cut-off, refusal, timeout, broken stream or empty reply is an immediate named error, no
re-ask; (B) any unparseable reply is an immediate error. **Recommend A.**
**FORK 5 — the 6 minutes.** (A) per request — each `deepReadSendStep` call, the unit the 14 minutes it replaces
governed; (B) per step, so step 2's ~9 requests share one 6-minute budget (likely to fire on a big shelf). **Recommend A.**
Decisions I will carry (mechanical, listed so they are not buried): a held error is also kept until the confirm (one rule
for every reply); an expired job is still deleted at pickup; a shelf id with no book record is skipped and counted; a
book in two groups keeps the idea from its first group in step 1's order; the open-offer / kept / later / declined twin
test is today's `lensTwinOf` (same name, or ≥ 2/3 of the books shared) on book ids mapped from the numbers, and the value
test is today's `nameCollidesWith`; today's blocklist of genre names is NOT added (the brief's drop list is explicit);
offers and kept lenses are read straight from `state` without the `ensure*` helpers, so not even an in-memory default is
written. y1a checks that change with the confirm: "Y3 the doc is gone after pickup" and "Y3 a second pickup finds
nothing" (both become: held until confirm; a second pickup returns the same reply; gone after confirm).

## Preston's GO (4 Dec 2026) — rulings
Forks 1–5: all A. Accepted: the five-part note rule (c), the 400-character trim, a held error also waits for the
confirm, the named y1a checks change. Changed: today's genre blocklist (`LENS_GEN_BLOCKLIST` / `isBlockedLensName`,
read where it lives) IS a step 3 drop rule, with its own fixture; one surrounding markdown code fence is stripped before
a reply is judged not valid JSON, with a fixture accepted without a re-ask. Added: the "what will be sent" line counts,
separately, the notes left out as private, as Journal entries, and as on no shelf book (counts only).

## Recon reviewer gate (FIX-PROTOCOL §1#8) — fix-red-team on this section
0 hard BLOCK on anchors (every one resolves; aiProxyRequest's consent check is :87, the function :77). Findings:
- B1 the blocklist — already resolved by Preston's change above.
- B2 more y1a checks change than §f named. Full list: Y3 :147 "the doc is gone after pickup", Y3 :149 "a second pickup
  finds nothing", Y5 :176 / :177 / :178 (each asserts no held job right after a raw pickup), and every Y8 check (the
  timing page this build replaces). Y6 :194 "nothing left held" stays as written and passes only because the client now
  confirms. Comments at y1a.js:12, :15 and lib/deep-read.js:26–28 go stale and are corrected.
- B3 the cloud-load latches: today's lens read refuses to run before `lensOffersLoaded` (state.js:3125), and
  `booksLoaded`, `notebookLoaded`, `themesLoaded` exist (integrations.js:56–70). Taken: the engine refuses to start,
  with a named error and no call, until all four are true.
- Notes taken: N1 the client confirms on receipt of a done OR error reply and never fails a step because a confirm
  failed (the sweep is the fallback: a reply is then held up to ~20 min); N2 the run binds the uid from the signed-in
  Firebase user and refuses when it differs from `getCurrentUser().uid`; N3 an over-size step 2 or step 3 request is a
  hard stop (`deep_read_too_large`), never a cut; N4 a repeated shelf id is sent once, a book with no title is sent as
  (no title); `getProfile` heals values in place, so values are read with the pure `valueNamesFromArr` on the stored
  array; offers are read with no state filter (open / later / declined / anything else all count, as
  `lensAgainstList`). N5 (the server's 13-minute upstream limit outlives a 6-minute client) left as is: the brief keeps
  the server's limits.

---

# Y1b — the build (4–5 Dec 2026, on e8869b1, praxis-v3.355)

Model: Opus 5.5, default effort. Branch `build/y1b-deep-read-engine`. Staged, NOT committed. This file's Y1a push
record (uncommitted since Y1a) rides this commit.

## What changed
| file | what | bytes (LF, e8869b1 → now) |
|---|---|---|
| js/deep-read.js | the engine (`deepReadGather`, `deepReadSplit`, `deepReadRun` with the step 1/2/3 checks, `deepReadPool` three at a time), `deepReadSendStep` waits 6 min (was 14) and confirms every reply it picks up (a confirm that hangs is given up after 20 s), the `#deepread` test page replacing the timing page (the sample shelf removed); the three instruction texts byte-identical (11,566 B block, `cmp`) | 28,673 → 67,487 |
| netlify/functions/lib/deep-read-core.js | op `confirm` in the mark; `drPickup` leaves a done or error reply in place; new `drConfirm` (owner already checked; queued/running → 409 untouched; stale → 410 + delete; finished → 200 + delete) | 12,648 → 14,016 |
| netlify/functions/lib/deep-read.js | `_pickup` hoisted into `_held(…, decide)` used by pickup and confirm (one owner rule, no ceiling call); doc comments | 16,257 → 16,803 |
| js/views.js | the route comment only ("timing page" → "test page") | +2 |
| sw.js | `praxis-v3.354` → `praxis-v3.355` (+0) and the deep-read precache comment (+9) | 6,974 → 6,983 |
| BETA.md | the Y1 row: wording (deleted at the confirm) and status; still 150 lines | 15,369 → 15,518 |
| tools/rig/scenarios/y1a.js | the checks the confirm and the new page change (below); 66 checks as before | 26,736 → 27,029 |
| tools/rig/fixtures/y1/server-sim.js | `W.responder` (answer by request), `W.failConfirms`, `W.hangConfirms`; unused by y1a | 13,707 → 14,358 |
| tools/rig/scenarios/y1b.js · tools/rig/fixtures/y1/y1b-fixtures.js | NEW: the proof | 25,280 · 13,403 |
`js/yumi-brain.js`, state.js, integrations.js, claude-proxy.js, firestore.rules: no diff. Foundations: lumen-amber md5
631bc2aa…, marks.js 772886c0… — unchanged. ES3: no const / let / => / class / backtick in js/deep-read.js; parse OK.

## How the engine reads the rulings (decisions, for Preston's read)
- Notes: the five-part rule exactly (c); Journal is counted before private; a note on several shelf books is listed
  once under each and counted on each (FORK 1); a note on no shelf book is not sent and counted (FORK 2); the line
  also counts private, Journal and no-shelf-book notes (counts only).
- Re-ask: the same request unchanged, once (FORK 3). Not valid JSON → one re-ask, after one surrounding code fence is
  stripped (FORK 4 + the ruling); cut-off, refusal, timeout, broken stream, empty → the named error at once.
- 6 minutes per request (FORK 5). A run never starts until the four load latches are open, the signed-in Firebase uid
  equals `getCurrentUser().uid`, and the shelf has five books (each a named error, no call).
- Step 3 drop rules, in this order: no name · over seven words · today's blocklist (`isBlockedLensName`, read where it
  lives, deep-read.js `deepReadCheckStep3`) · source neither said nor books · a book number not given · under two
  real books · said / notes / ideas not a list · a thought id not given · said empty when source is said · a note id
  not given · an idea for a thin book · an idea not exactly step 2's (first group's) idea · tie missing or over 160 ·
  question over 110 or without a final ? · a quotation mark in tie or question (' and ’ between two letters are
  apostrophes) · a reader-claim phrase (`lensVoiceHit`) in name, tie or question · the name collides with a declared
  value (`nameCollidesWith`) · the same lens (`lensTwinOf`: same name, or ≥ 2/3 of the books) as a kept, open,
  set-aside or turned-down lens · then over eight. Thin lists recomputed from step 1; the first five shown.
- Step 1: a number not on the shelf is taken out of its group and recorded (the group still needs two real books);
  a group id that is not a short plain id, or repeats one, becomes g<k> and is recorded (red-team N2).
- Step 2: when one group fails, no sibling asks again, nothing new starts, and the error is returned only when every
  request already in flight has settled, so the report counts every paid request (red-team N5).

## The proof
- **rig y1b on this build: 78 / 78 passed, 0 failed.** Z1 260 books sent once each (the repeated and the stale id
  skipped; descriptions one line, tags stripped, 400 on a word boundary; a description cannot forge a book line);
  Z2 private / Journal / another reader's / blank notes in no request and no count, a no-book note not sent, reads-along
  off sends none; Z3 step 1 re-ask once, twice = `deep_read_step1_bad_reply`, cut-off = `deep_read_cut_off` with
  `map === null` and its cost, not JSON re-asked, a fenced reply accepted without a re-ask, bad numbers taken out,
  forged / repeated group ids renamed; Z4 nine groups never more than three requests outstanding (counted from the
  device's own start and confirm calls), book 29 keeps g1's idea, a dropped book re-asked once, twice = the named error,
  a book number sent as text fails, a note id not given fails, a failed group returns with nothing outstanding and
  every paid request in the report; Z5 one fixture per drop rule (20, reasons matched word for word), three clean
  lenses kept (Freire's and hooks’s kept), nine lenses → eight, five shown, three held; Z6 the splitter (exact slices,
  the Stage 0 examples, "teh" kept); Z7 the confirm (409 while running; held after pickup; a second pickup the same
  reply; another uid / unlisted / no token refused; the owner's confirm deletes; neither moves the daily count; a lost
  or hanging confirm never fails the step; an error is confirmed too); Z8 `DEEP_READ_WAIT_MS` 360000 and a step still
  unanswered after 6 minutes (clock moved) ends `deep_read_timeout` at step 1; Z9 a full run leaves localStorage, the
  shelf, notes, lenses, offers and profile byte-identical and writes nothing to the rig's cloud, no Sonnet call, no
  lens-names stamp; Z10 js/yumi-brain.js = e8869b1's (length 188,248, FNV-1a 1161173887 — computed independently in
  cscript and in the browser); Z11 the test page (the three questions, the sent line word for word, Show = no call,
  Run shows lenses / drops / counts / per-step and total seconds, tokens and cost, HTML from a reply and a note shown as
  text with no element made, Copy, an unlisted account told so).
- **Failing first** on the origin/main tree (e8869b1): 3 / 9 passed, 6 failed, then STOPPED in [Z2] (the passes are the
  file load, the fixture write and "no secret note sent" — nothing was sent at all).
- **Mutants**, each a scratch copy: A (private notes let through, blocklist off, pool of four) → 9 FAIL on exactly those
  checks; B (pickup deletes again, fence not stripped) → 8 FAIL (Z3 fence, Z5 nine, Z7 ×6); C (14-minute wait) → Z8
  FAIL then stopped; D (group ids not cleaned, pool rejects at once) → 2 FAIL (Z3 ids, Z4 nothing outstanding).
- **rig y1a: 66 / 66** (count kept). Changed, as the recon gate named: Y3 :149 "the reply is still held after pickup,
  until the app confirms" (was "the doc is gone after pickup") and :151 "a second pickup before the confirm returns
  the same reply" (was "finds nothing"); Y5 `runOne` confirms after its pickup, so :176–:178 keep their values and
  :176's label says "after the confirm"; Y8 re-targeted to the test page (no link, Run on screen, Show makes no call,
  a shelf under five makes no call, an unlisted account told so, no page error). Y6 :194 "nothing left held" is
  unchanged and passes only because the client now confirms. The y1a header comments were updated.
- **Full `tools/checks.ps1`** on the final bytes: **`CHECKS: 50 of 50 passed, 0 failed`** (5 Dec, after every fix; 49 before plus rig y1b). Every harness and suite at its count: fx1c 72, delete 58, export 58, ceiling-core 36, lens-data 101, lens-eval 68, r1 88, r3 68, r2-test 116, lc2 76, kit 10; rig _template 1, b2 231, b3 270, capture-circle 259, d1a 82, fb-1a 99, fb-1a-extras 20, fix-a 51, motion-switch 12, r2 158, r3 32, y1a 66, y1b 78.

## Gates
- Recon gate (fix-red-team): above.
- Reviewer (praxis-reviewer, Sonnet): HOLD on one finding, FIXED: my Y8 rewrite had turned `\\s` into `\s` in y1a's
  "no room links to #deepread" regex (a weaker check, unnamed) — restored byte for byte from e8869b1:229, y1a re-run
  66/66. NITs: a stale "picked up" in lib/deep-read.js's write comment — FIXED ("confirmed"); the page's cost words are
  a projection (below); sw.js changed two lines (the version, the precache comment); duplicate group ids — FIXED with
  N2. Otherwise PASS: ES3, parse, foundations, texts, EOL (i/lf w/lf), saves nothing, notes rule, honest empty states,
  existing classes only, rig evidence.
- Red-team (fix-red-team, Sonnet, deep): no BLOCK; held on all five attack lines (notes, wrong account, cut-off as
  empty, hidden instructions, HTML). NOTEs: N1 = the reviewer's regex (FIXED); N2 a group id from step 1 went bare into
  step 2's message — FIXED (renamed unless a short plain id, proved Z3); N3 step 2 accepted "4" for 4 — FIXED (proved
  Z4); N5 a failed group let siblings re-ask and the report undercount — FIXED (proved Z4); N6 a hanging confirm could
  hold a step forever — FIXED (20 s, proved Z7); N7 the no-lenses line now says the run ended at step N — FIXED;
  N4 and N8 are residuals below.

## Residuals (named, not absorbed)
- R1 (red-team N4) the step 3 prompt also asks for: at most four ideas, ideas only for the lens's own books, at most two
  lenses from the books alone, said empty when source is books. None is in the brief's drop list, so none is checked.
- R2 A malformed confirm (unparseable body or a misspelt op) falls into claude-proxy's ordinary, counted path — the same
  as Y1a's pickup; the app never sends one.
- R3 An unconfirmed reply (a lost or hanging confirm, or a page closed mid-run) stays held, server-only, until the
  15-minute rule and the 5-minute sweep: up to ~20 minutes (was: until pickup).
- R4 The server's 13-minute upstream limit outlives the app's 6 minutes: a request the app gave up on keeps running and
  is counted (the brief keeps the server's limits).
- R5 After a failed run the page is free again only when nothing of that run is in flight (fixed by N5), but a second
  Run can then start while a background model call of the first is still finishing on the server.
- R6 The page's words "About 11 paid requests, roughly $1.30 to $2.50 for a shelf of 220 books" are Stage 0's
  projection (groups + 2 requests, plus re-asks), not a measurement; Preston's run measures it.
- R7 The test page reuses #diag's classes: on a phone the text runs to the screen's edge and the answer boxes are tall
  (the class's own height). Hidden page; not a designed surface; no felt pass asked for.

## What was not checked
- Nothing ran on Netlify, Firestore or Anthropic: the rig runs the real function files with fakes at the network edge.
  No paid call was made. Real reply quality, real step times and the real 6-minute path are Preston's run.
- Persistence: nothing is saved by design; the rig is signed out of real Firebase.
- Screenshots (5 Dec 16:4x, dpr 1, local static server, SIGNED OUT — the page with the questions, the boxes and "Sign in
  first.", no reader data): 1360 × 900 and 390 × 844, kept out of the commit. The answer boxes are 16 px on the phone.

## After the push (Preston)
Open https://praxisreader.com/#deepread signed in as a listed account with the one yes; hard-refresh; confirm
praxis-v3.355. Check the line (books, descriptions, notes, the left-out counts); tap **Show what would be sent** (no
call) and skim it; type the three answers; tap **Run** once and wait (the line counts seconds by step; about 11 of the
day's 300 calls); tap **Copy** and paste the report back. PASS: "Result: OK" or a named error with its step; the
lenses with their sources, words and books; seconds, tokens and cost per step and in total.

## Minutes (wall clock)
Stage 0 4 Dec ~16:20–16:43 (≈23) · recon gate + rulings recorded ~16:44–16:50 (≈6) · build 16:50–16:59 (≈9) · rig
suites, failing-first and mutants 16:59–17:10 (≈11) · (stopped overnight) · 5 Dec: version, BETA, screenshots
16:45–16:51 (≈6) · reviewer + red-team in parallel ≈4 · fixes + new proofs + re-runs 16:51–16:59 (≈8) · full checks
from 17:00.

## The push (6 Dec 2026) — recorded in the next build's commit (Y2a), as Y1a's was
- "commit" (Preston): b8d524c on build/y1b-deep-read-engine, praxis-v3.355.
- "push" (Preston) ran `tools/promote.ps1 -Branch build/y1b-deep-read-engine`, unedited: branch run **#34**
  (id 47664460470) green, every check run; main moved e8869b1 -> b8d524c, a fast-forward, never forced; main's own run
  #35 (id 47667724384) skipped the Windows job ("Already green on this commit: run #34 ... ran every check and
  passed"). Re-read 6 Dec from GitHub with `tools/promote.ps1 -Commit b8d524c -NoPush` (read-only, main untouched) and
  `git ls-remote`: main = build/y1b-deep-read-engine = b8d524c. A green run carries no notes, so its CHECKS line is
  not readable from here without signing in; the local full run on the same bytes read `CHECKS: 50 of 50 passed, 0
  failed` (The proof, above).
- Live check from this machine: the origin is unreachable (as for Y1a). Discharged by Preston on device: "After the
  push (Preston)" above. His run of 6 Dec on his own shelf (144 books, 47 thin) is what ruled Y2a.
