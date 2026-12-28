Y2B STARTED 2026-12-15

# Y2b, keep the reading — build report

Model: Opus 5.5. Branch `build/y2b-keep-the-reading`, cut from origin/main 6c4c3c6 (Y2a, praxis-v3.356).
Version: praxis-v3.357. Lane: full. A DATA build (BETA.md build sizes). Stage 0: docs/checkpoints/y2b-keep-the-reading-recon.md
(with Preston's rulings F1–F8 of 15 Dec and the fix-red-team recon gate, section 11).

## What it does

1. **The reading is kept.** When a deep read on #deepread ends with Result OK, the page calls `deepReadKeep(run)`
   (js/deep-read.js). It keeps one reading: `{ id, ranAt, ms, books: [{ id, title, author, know }], map: { groups:
   [{ id, name, asks, books }], alone, movement, weight, open }, answers: [{ q, text, how }], lenses: [{ name, source,
   said, notes, books, ideas, thin, tie, q, shown }], counts }`. Book n of the map and the lenses is `books[n-1]`. The
   answers are kept exactly as typed. A lens's notes are kept by the notes' own entry ids. The counts are the copied
   report's. The record uses objects and flat lists only, because Firestore refuses an array inside an array.
   - **Where:** `state.userLensOffers[uid].readings`, the reader's own `/userLensOffers/{uid}` document (ruled F1).
     It goes through `markLensOffersDirty` and `saveState`, which writes the cloud copy through
     `saveLensOffersToFirestore` behind its load latch. The rules are unchanged.
   - **How many:** the newest five by date (`lensReadingsKeep`, js/state.js, ruled F2).
   - **What is not kept:** a read that fails, is ended, closed or reloaded, or whose reader signs out or changes
     account before the end (the keep checks that the signed-in uid is the run's, ruled F6). Step 2's close readings
     are not kept (ruled F7).
   - **The size guard:** if the document would pass 700 KB (measured with D1a's `d1aUtf8`), nothing is kept and the
     page says so.
   - **On #deepread:** the page shows "Kept readings": the last kept reading with its local date and time, after a
     reload too. A book no longer on the shelf keeps its title and author and is marked "(no longer on your shelf)"
     (ruled F3).
   - **Export:** "Your data" carries the readings, because export writes `buildUserLensOffersDoc` (ruled F5).
2. **How a note arrived.** Every way a note is saved stamps the new field `how` with `typed`, `spoken`, `photo` or
   `shared`: the way the note's words FIRST arrived (ruled 15 Dec). Old notes stay unmarked, and nothing guesses.
   - **Survives:** the field survives an edit (`updateNotebookEntryBody` writes body and updatedAt only) and a sync
     (`buildUserNotebookDoc` and the sign-in merge copy whole entries).
   - **The Capture sheet:** the sheet's code changes for the stamp only (ruled F4). Every changed line is listed below.
3. **Kept awake, and catching up (ruled 15 Dec):**
   - **The screen lock:** the page asks the browser to keep the screen on when Run is tapped (the Screen Wake Lock API).
     It asks again whenever the page returns to the front during a read, and lets go when the read ends, fails or
     pauses. A browser without the lock, or one that refuses it, still runs the read; the copied report says which.
   - **Time in the back:** it is left out of the 6-minute limit while a reply may be waiting (`deepReadAwayMs`).
   - **Back in front:** every request waiting for its next pickup asks at once.
   - **A reply the server no longer holds** (410 `deep_read_expired`, 404 `deep_read_no_job`): this is the named error
     `deep_read_reply_gone`. The read pauses at that step and says why in plain words. It offers "Run step N again"
     (the same request once more, a new paid request) and "End the read" (it keeps nothing). Nothing is sent without a
     tap (ruled F8). The pause lives inside `deepReadAsk`, so the step-2 pool holds without change, and a sibling's
     failure ends a waiting request.

Untouched: js/yumi-brain.js, the three instruction texts, netlify/functions, the Capture sheet's look and behaviour,
the consent sheet, lens cards, the monthly limit. What the deep read sends to the model is byte for byte v3.356's
(K9).

## The nine ways a note is saved, and the stamp each writes

| # | Way | Where | Stamp |
|---|---|---|---|
| 1 | Capture sheet, Note way | views.js `capCommit` -> `captureNote(..., true, prevHow)` | `typed` |
| 2 | Capture sheet, Voice way (a transcript lands in an empty field) | mic `onResult` sets the way; commit as 1 | `spoken` (dictated then switched to Note, or typed on after: still `spoken`) |
| 3 | Capture sheet, Photo way (photos attached) | `capCommit` image path, after IndexedDB | `photo` |
| 4 | Text shared from another app | `capHandleShareTarget` sets the way; commit as 1 | `shared` |
| 5 | A split's parts | `capAcceptSplit` -> `captureNote(..., st.snap.how)` | the original's way (unmarked if the original is) |
| 6 | A split undone (the note filed again) | `capUndoSplit` -> `captureNote(..., us.snap.how)` | the original's way |
| 7 | Book page, Add marginalia | `openMarginaliaEditor` new note | `typed` |
| 8 | First-run note | intros.js `doNote` -> `captureNote(..., false, 'typed')` | `typed` |
| 9 | Journal editor (no caller today) | `openJournalEditor` | `typed` |

Rulings applied in the Capture sheet:
- **The first way wins.** The way is set only when the field was empty, so typed first and then dictation added stays
  `typed`.
- **Later typing doesn't change it.** A later typed edit never changes the way.
- **Photo is a note with a photo attached.** Photos attached make the note `photo`: no path reads a note's text out
  of a photo today, so `photo` means it came through the Photo way.
- **Undo keeps the way.** The single-note Undo puts the words back with their way.
- **Drafts keep the way.** A restored draft keeps the way it was saved with. A draft saved before this build has none,
  and its note stays unmarked.

### Every changed line of the Capture sheet's code (js/views.js, the CAPTURE DOOR block)

```
+var capHow = null;        // Y2b: the way the field's words first arrived (typed/spoken/shared); null = empty field, '' = not known
capLoadDraft:     +    capHow = (typeof d.how === 'string') ? d.how : '';   // Y2b: a restored draft keeps its way
capSaveDraftNow:  -  nbDraftSave(u.uid, capEl('capField').value, capRegister, CAP_DRAFT_KEY);
                  +  nbDraftSave(u.uid, capEl('capField').value, capRegister, CAP_DRAFT_KEY, capHow);   // Y2b: capHow
capFinishCommit:  -function capFinishCommit(prevBody, prevRegister, tgt, body) {
                  +function capFinishCommit(prevBody, prevRegister, tgt, body, prevHow) {
                  -  capLastFiled = { localId: filedId, id: filedId, prevBody: prevBody, prevRegister: prevRegister };
                  +  capLastFiled = { ..., prevRegister: prevRegister, prevHow: prevHow };   // Y2b: prevHow
                  +  capHow = null;   // Y2b
capCommit:        -    f.value = ''; capAutogrow(); capClearStaged(); capLoadDraft();
                  +    f.value = ''; capHow = null; capAutogrow(); capClearStaged(); capLoadDraft();   // Y2b: capHow
                  -  var prevBody = f.value, prevRegister = capRegister, tgt = capTarget;
                  +  var prevBody = f.value, prevRegister = capRegister, tgt = capTarget, prevHow = capHow;   // Y2b: prevHow
                  -    captureNote(capRegister, body, tgt.key, [], true); // noNav: never leave the route
                  +    captureNote(capRegister, body, tgt.key, [], true, prevHow); // noNav: never leave the route; Y2b: the way
                  -    capFinishCommit(prevBody, prevRegister, tgt, body);          (twice)
                  +    capFinishCommit(prevBody, prevRegister, tgt, body, prevHow);  (twice)
                  -    captureNote(capRegister, body, tgt.key, clean, true); // noNav
                  +    captureNote(capRegister, body, tgt.key, clean, true, 'photo'); // noNav; Y2b: the Photo way
capUndo:          +  capHow = (lf.prevHow === undefined) ? null : lf.prevHow;   // Y2b: the undone note's words keep their way
capOfferSplit:    -    capSplitState.snap = { register: parent.register, body: parent.body, targetKey: capEntryTargetKey(parent) };
                  +    capSplitState.snap = { ..., targetKey: capEntryTargetKey(parent), how: parent.how };   // Y2b: how
capAcceptSplit:   -    captureNote(st.children[i].register, body, st.children[i].targetKey, [], true); // noNav; sole writer
                  +    captureNote(st.children[i].register, body, st.children[i].targetKey, [], true, st.snap.how); // ...; Y2b
capUndoSplit:     -    captureNote(us.snap.register, us.snap.body, us.snap.targetKey, [], true); // sole writer, new id
                  +    captureNote(us.snap.register, us.snap.body, us.snap.targetKey, [], true, us.snap.how); // ...; Y2b
initCaptureDoor:  -        if (ff) { ff.value = ''; capAutogrow(); }
  (account reset) +        if (ff) { ff.value = ''; capHow = null; capAutogrow(); }   // Y2b: capHow
  (field input)   -  field.addEventListener('input', function () { capAutogrow(); capScheduleDraftSave(); });
                  +  field.addEventListener('input', function () { if (!capTrim(field.value)) { capHow = null; } else if (capHow === null) { capHow = 'typed'; } capAutogrow(); capScheduleDraftSave(); });   // Y2b
  (mic onResult)  -        if (t) { field.value = ... }
                  +        if (t) { if (!capTrim(field.value)) { capHow = 'spoken'; } field.value = ... }   // Y2b: capHow
capHandleShareTarget: +  if (!capTrim(f.value)) { capHow = 'shared'; }   // Y2b
```

Every line above sets, clears or passes the way. None changes what the sheet shows, when it files, where it files or
what it files. The Capture, sync, Shelf and book-details suites pass with their own files unedited (below). Outside the
sheet: `captureNote` gains a sixth argument and writes `how` only for the four values; `nbDraftSave` keeps `how` in the
draft only for the four values; the journal and marginalia editors write `how: 'typed'`; intros.js passes
`(..., false, 'typed')` (its noNav was undefined, so it behaves the same).

## The known limit of F1, carried to D1c

**An older app.** An older copy of the app (v3.356, until it takes the update) saves the lens-offers document with its
four keys and no `readings`, which takes the readings out of the cloud. The device that kept them puts every reading
back, byte for byte, at its next load: the merge sends back any reading the cloud lacks (K10). Until then, a third
device does not see them.

**Two current devices (red-team N2).** The same happens between two devices both on v3.357. The document is saved
whole (`.set`) and the merge runs only at sign-in. Device B keeps a reading while device A is already loaded. A's next
save of the document (an offer decision, or its own keep) carries no B reading, so it takes B's reading out of the
cloud. B puts it back at its next load, if B still holds it. This is the BR-04 family (two devices overwriting each
other) and is carried to **D1c** (a re-read on return to the front and a check of the cloud's copy before each save),
not fixed here.

**Key order.** In the real Firestore a map's keys may come back in a different order, so "byte for byte" there means
the same fields and values.

## Red-team on the finished diff (§9, deep)

No BLOCK. Notes, and what was done:

| # | Note | Done |
|---|---|---|
| N1 | A throw inside the keep (or the report text) after Result OK would leave the page busy: the tick running, the screen lock held, Run dead | The keep and the report text are caught in the page's OK handler; a throw ends the read with "Not kept: …". `saveState` throwing inside the keep counts as kept-on-the-way (the reading is in the state). Proof: K8 "a throw inside the keep" and broken copy B15 |
| N2 | Two current devices can take each other's readings out of the cloud, not only an older app | Written above as the residual carried to D1c |
| N3 | A device clock behind the five kept would keep a reading that is trimmed at once while the page says "Kept" | The keep checks its own reading is among the five; if not, nothing changes and the page says "Not kept: this reading is dated before the five already kept". Proof: K8 "a clock 400 days behind" and broken copy B16. Residual: a reading made on a clock far AHEAD sorts as the newest and stays among the five until five readings dated later than it exist; later correct reads still keep, so until then it holds one of the five places. Recorded, not fixed |
| N4 | A step in the back never times out page-side; the server's 15 minutes bounds it and shows as the pause | Intended (ruled 15 Dec). Stated in the y2b header and here |
| N5 | The step-2 pause paths had no rig check | Added: K8 "two step-2 replies gone" (only those two sent again, on the tap; the other five groups run on) |
| N6 | A Photo note is `photo` even when its words were spoken or shared first | **Ruled by Preston (15 Dec 2026): a Photo-way note keeps the stamp `photo` whatever way its words arrived. Confirmed as built.** |

## The proof

Rig suite **y2b** (tools/rig/scenarios/y2b.js, fixture tools/rig/fixtures/y2b/y2b-fixtures.js): the model and the
server are simulated. The real Netlify function files run in the device through server-sim.js, and every read is
started from #deepread's own Run button. No paid call is made.

- **This build:** `HEAD: 72 / 72 passed, 0 failed`.
- **Failing first:** on a git archive of origin/main 6c4c3c6, `origin/main 6c4c3c6: 20 / 72 passed, 52 failed`.
  The 20 that pass there are controls that hold on both builds. Each sits beside a check that fails on 6c4c3c6, or is
  caught by a broken copy:
  - K0 setup (2).
  - Two copies of an empty list agree (K1 cloud = device, K2 reload, K2 second device, K4 cloud, K10, K11).
  - The offers untouched; a second reader and a signed-out visitor see nothing; the rules text unchanged.
  - Nothing kept on a reload mid-read; old notes unmarked (2); books and old notes field for field (2).
  - Nothing sent by itself while paused (6c4c3c6 neither pauses nor re-sends); the send hash (K9); no page errors.
- **Measured:**
  - **What is sent:** the K1 read's request bodies, sorted, are `183986:2436120815` (length:FNV-1a) on BOTH 6c4c3c6
    and this build, so what the deep read sends to the model is byte for byte unchanged.
  - **The lens-offers document with five readings on the 144-book shelf:** **118,208 B**, with one reading at
    23,516 B. That is 930,368 B under Firestore's 1,048,576 B limit (11.3% used), and under D1a's 700 KB line.

### Broken copies (each is one change to this build's tree; suite y2b run against it)

| Copy | The break | y2b | Caught by |
|---|---|---|---|
| B1 | the keep returns at once | 49/72 | K1, K2, K4 … (23) |
| B2 | answers kept trimmed | 71/72 | K1 answers byte for byte |
| B3 | no cap (99 kept) | 67/72 | K4 sixth read (and the "of 5" lines) |
| B4 | time in the back counted | 71/72 | K8 seven minutes in the back |
| B5 | no at-once ask | 67/72 | K8 hidden then shown, the gone pauses |
| B6 | a lost reply re-sent without a tap | 66/72 | K8 nothing sent by itself, the pauses |
| B7 | screen lock not let go at the end | 67/72 | K8 lock let go (end, failure, refused, absent) |
| B8 | Capture field way overwritten by typing | 68/72 | K6 dictated-then-switched, edit, cloud, sync |
| B9 | merge does not send back what the cloud lacks | 71/72 | K10 |
| B10 | an array inside an array in the reading | 71/72 | K1 no nested array |
| B11 | split parts lose the way | 71/72 | K6 split |
| B12 | no "no longer on your shelf" mark | 71/72 | K11 |
| B13 | a restored draft loses its way | 71/72 | K6 restored draft |
| B14 | the pause does not name deep_read_reply_gone | 71/72 | K8 plain words |
| B15 | the keep's catch removed | 69/72 | K8 throw inside the keep, K8 clock, Z page error |
| B16 | the clock check removed | 71/72 | K8 clock 400 days behind |

Every copy changed exactly one line; the script refuses a break that did not apply.

### The other suites, their files unedited

On this build: y1a 66/66, y1b 78/78, y2a 61/61, capture-circle 259/259, fb-1a 99/99, fb-1a-extras 20/20,
b2 231/231, b3 270/270, d1a 82/82.

Two checks failed once and were fixed in the APP code, not in their suites:
- **y1a Y8** ("no room links to #deepread"): it matched the page's own `'#deepread'` in the repaint test, which only
  READ the hash. The repaint now tests whether the page is on screen (`.deepread-run`).
- **y2a A2** ("the Will send line, after the result"): the kept and screen lines had gone between the Result line and
  the Will send line. They now come after the Will send line.

No check in any existing suite was changed.

### Bytes (blob, LF; measured before and after)

| File | Before | After | Delta |
|---|---|---|---|
| js/deep-read.js | 71,612 | 91,959 | +20,347 |
| js/state.js | 224,459 | 225,477 | +1,018 |
| js/integrations.js | 303,515 | 304,348 | +833 |
| js/views.js | 1,581,287 | 1,582,828 | +1,541 |
| js/intros.js | 40,602 | 40,652 | +50 |
| sw.js | 6,983 | 6,983 | +0 (v3.356 -> v3.357, equal length) |
| BETA.md | 16,121 | 16,390 | +269 |
| tools/rig/scenarios/y2b.js | new | 46,698 | |
| tools/rig/fixtures/y2b/y2b-fixtures.js | new | 5,290 | |

The Stage 0 estimate (app code +14 to 17 KB) ran low, as estimates do. js/deep-read.js is +20.3 KB; about a fifth of
its added lines are comments (4.7 KB of 22.4 KB, measured), and the rest is the keep, the kept-reading view, the pause,
the lock and the red-team hardening. `lensReadingsKeep` sits in state.js beside
`lensOffersDoc`, so the sign-in merge and the keep share one rule.

Other gates:
- **Parse:** `tools/parse-check` (cscript) PARSE OK on deep-read.js, state.js, integrations.js, views.js and intros.js.
- **ES3:** the scan of the added app lines finds only comment words ("let go"), and the one backtick comment was
  rewritten.
- **Foundations md5:** lumen-amber 631bc2aa… and marks 772886c0…, unchanged.
- **Out of scope, untouched:** js/yumi-brain.js, the instruction texts and netlify/functions are untouched (y1b Z10
  hashes yumi-brain).

## What no rig shows, and Preston's click-path after the push

- **The rules.** The rig's fake cloud does not enforce the Firestore rules. The rules text is unchanged (K3) and needs
  no deploy.
- **A real iPhone's lock and its screen lock.** The rig drives `visibilitychange` and a stand-in screen lock.
- **The click-path:** on his phone, open #deepread on praxisreader.com (v3.357 after "Reload" on the update banner).
  1. Type the three answers and tap Run.
  2. During step 1, lock the phone for one minute.
  3. Unlock: the page asks at once and carries on (the status moves on to step 2 within seconds).
  4. When it ends, the copied report reads "Kept on your account: this reading (1 of 5 kept)", plus "Screen kept on:
     yes" in Safari, or in the installed app on iOS 18.4 and later.
  5. Reload: "Kept readings" shows the reading with its date and time.
  6. Optional: lock the phone for 16 minutes during a step. On unlock the page pauses, names deep_read_reply_gone in
     plain words and offers "Run step N again" or "End the read".

## The full checks (once, at the end)

`powershell -NoProfile -ExecutionPolicy Bypass -File tools/checks.ps1` on the final tree: **`CHECKS: 52 of 52 passed,
0 failed`**. That is Y2a's 51 plus the new y2b, picked up by itself; y2b ran 72 / 72 in it.

## Before commit (15 Dec 2026)

Staged by name, NOT committed:
- BETA.md
- docs/checkpoints/y2a-book-descriptions.md (the Y2a push record, riding as ruled)
- docs/checkpoints/y2b-keep-the-reading-recon.md
- docs/checkpoints/y2b-keep-the-reading.md
- js/deep-read.js, js/integrations.js, js/intros.js, js/state.js, js/views.js, sw.js
- tools/rig/fixtures/y2b/y2b-fixtures.js, tools/rig/scenarios/y2b.js

The full staged diff: C:\Users\pallen\Downloads\y2b-keep-the-reading-staged-diff.txt (not staged). Commit on Preston's
word "commit"; push is its own word (tools/promote.ps1 -Branch build/y2b-keep-the-reading, unedited).

## The capHow check (Preston, 15 Dec 2026, before the commit)

Every place in the app that empties the Capture field (`capField`, js/views.js only; no other file touches it) or sets
its value by code. A value set by code never fires an input event; only the reader's own typing does, and the field's
input listener (views.js:29588) sets null when the field is emptied and `typed` when words arrive into an empty field.

| Line | Where | What it does to the field | capHow |
|---|---|---|---|
| 28728 | `capLoadDraft` (from `capOpen`, and from the account-mismatch branch of `capCommit`) | sets it to the saved draft | set to the draft's way, or `''` (not known) for a draft from before Y2b |
| 29003 | `capFinishCommit` (both commit paths, text and photo) | empties it | reset to null (:29005) |
| 29047 | `capCommit`, account mismatch | empties it, then `capLoadDraft` | reset to null, then the draft's way if any |
| 29132 | `capUndo` | puts the undone note's words back | set to the undone note's way (`prevHow`) |
| 29561 | `initCaptureDoor`, account reset (the auth listener) | empties it | reset to null |
| 29702 | `initCaptureDoor`, mic `onResult` | appends the transcript | `spoken` if the field was empty, else unchanged |
| 29770 | `capHandleShareTarget` | appends the shared text | `shared` if the field was empty, else unchanged |

These never write the field's value: `capClose` (it keeps the text and saves it as a draft), `capOpen` (only through
`capLoadDraft`, and only when a draft exists), `capSetMode` (a way change keeps the text), `capClearStaged` (photos
only), `capKindClose`, `capFold`, `capOfferSplit`, `capAcceptSplit`, `capCancelSplit`, `capUndoSplit` and
`nbDraftClear` (the stored draft, not the field). No place leaves capHow holding an old way over a field emptied by
code. Nothing changed in the code; no new check was needed.

## The push (15 Dec 2026) — recorded after the commit; rides the next build
- "commit" (Preston): ec449e3 on build/y2b-keep-the-reading, praxis-v3.357, 12 files, +1,440 / -50, subject em-dash
  intact, committed blobs CR=0.
- "push" (Preston) ran `tools/promote.ps1 -Branch build/y2b-keep-the-reading`, unedited: branch run **#38**
  (id 49604685768) green, `CHECKS: 52 of 52 passed, 0 failed` (commit ec449e3, praxis-v3.357, sw.js LF); main moved
  6c4c3c6 -> ec449e3, never forced: `PROMOTE: DONE -- main is ec449e3… (run #38 green)`.
  `git ls-remote`: main = build/y2b-keep-the-reading = ec449e3.
- Live check from this machine: the origin is unreachable (`curl` -> 000, exit 56, praxisreader.com). Discharged by
  Preston on device: the click-path in "What no rig shows" above.
