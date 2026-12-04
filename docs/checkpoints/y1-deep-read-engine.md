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
   value `<uid1>,<uid2>`, scope Functions, the same value in every deploy context → Create. Before the push: functions
   read variables at deploy.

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
