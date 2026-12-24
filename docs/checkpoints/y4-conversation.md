# Y4 the conversation and its consent sheet: recon and plan (box 1)

24 Dec 2026. READ ONLY pass. Worktree `praxis-y4`, branch `build/y4-conversation`, cut from origin/main
`e3075be` (lost-send build 2, `praxis-v3.363`): confirmed. Next version `praxis-v3.364`. No app code written,
nothing committed or pushed. File and line numbers are on e3075be. "Estimate" marks what was not measured.
No rig suite was run in this pass.

## Protocol docs and agent files
Found, all: CLAUDE.md, PROTOCOL.md (v1.4), BETA.md, docs/FIX-PROTOCOL.md (v1.4), docs/studio/lessons.md,
docs/studio/acceptance-card.md. Agent files: fix-implementer, fix-red-team, praxis-recon, praxis-reviewer,
repo-mapper, studio-mockup, studio-scan. Missing: none.
Drift seen: praxis-recon.md and praxis-reviewer.md expect lumen-amber.css at 14,681 bytes (locked file is 11,953);
FIX-PROTOCOL Stage 2 names `docs/LAUNCH-STATUS.md` (it is in docs/studio/); BETA.md:74 says lost-send build 2 is
not pushed. GitHub issues #102 and #103 could not be opened from here (404 unsigned); sized from code and records.

## Where the design lives (not in the repo)
The Voice room is in no file and no commit of this repo. It is in Preston's private artifacts:
- "Praxis: deeper Yumi, typed version" (4 Dec): the room as ruled: three dashes, soft light, flower at its
  centre, one field at the foot. THE SPEC for this plan.
- "Praxis voice room" (a later prototype, same evening): a different drawing: whole-screen sky, a ring, live
  captions. Not followed.
- "Praxis: Yumi's deep reading (design)": the 24 and 27 Nov rulings. "Praxis: consent, privacy page and terms".
CLAUDE.md MOCKUP FIRST: the drawing must be committed to design/ before the build that follows it.

## Where the ruled items and the repo (or the drawings) disagree
| Ruled | What disagrees |
|---|---|
| Engine unchanged (brief, A) | The 24 Nov design has steps 1 and 2 run WHILE the reader talks. `deepReadRun` takes all three answers at its start (deep-read.js:1066, :1100), so unchanged it can only start after the last one. Question 2 |
| 4 one nudge under 8 words | Agrees with the drawing |
| 6 her sentences state no fact about the reader | The drawing's sample say-backs do ("What I hear is that you read to find language for things you already carry") |
| 9 sheet for the deep read only | The drawing's sheet omits things that are sent, and says "stop any time in What Yumi sees" |
| 10 no monthly limit yet | The drawing's door and its error card both speak of the month. That wording must not ship |
| 8 quick-offer card until Y4 | 24 Nov decision 4: quick sketches stay only when the reader skips the conversation. Question 6 |

# FACTS

## A. The engine today (js/deep-read.js)
- Questions (`DEEP_READ_QUESTIONS`, ~:468), in order: (1) "Before we look at your shelf: what are you hoping to
  find when you open a book?" (2) "What is one thing you believe that the people around you find hard to accept?"
  (3) "Tell me about yourself. What you care about, what you do, anything you want me to know."
- Step 1, one request (:664): every book: title, author, category, description (to 400 characters), status, date
  added, moved me, note count; and the names of lenses kept, set aside, declined, open.
- Step 2, one request per group, three at once (:687): the group's books and the FULL text of the reader's notes on them.
- Step 3, one request (:700s): the shelf, the map, the readings, the linked notes, the three answers whole, lens
  names, declared values. Step 4 is code.
- Never sent: Journal, private notes, blanks, notes on no shelf book (Inbox); no notes at all if `yumiReadsAlong` is
  off (`deepReadGather`, :508).
- Cost: measured $0.98 and $1.11 on 144 books. Estimate for 220 books: about 11 requests, $1.50 to $1.70 at
  Preston's rate. Prices read from Anthropic's docs today: Opus 5.5 $4 in, $20 out per million, as in the code.
- Time: no whole-read time is written in the repo. Estimate (y1-deep-read-engine.md:410) 5 to 7 minutes at 220 books: step 1
  65 to 90 s, step 2 2 to 3 min, step 3 70 to 130 s. A small shelf is shorter.
- What the page must hand over: exactly three `{ q, text, how: 'typed' }` (a skipped one has text ''), and
  `opts { onProgress, onGone }`. It gets back `run`, then calls `deepReadKeep(run)` (:1286). The engine needs no change for that.
- The engine saves nothing itself; `deepReadKeep` writes the reader's lens document (newest five readings).
- Check before the first question, not after the last: `deepReadLoaded()` (:1152, the four cloud loads only), and separately five books and the account match, which `deepReadRun` checks at its start.

## B. The way in
- Lenses page (`renderLensesPage`, views.js:30473): a reader with the yes, five books and no deep cards gets the
  automatic quick read on opening, then a "From Yumi" offer. The door belongs above that, in the offer's place.
- Home (`lxFillLines`, views.js:31705): "No lens yet. Name your own, or ask Yumi..." and a door row that goes to
  Lenses. Home's row should go on leading to Lenses; one way in, one place.
- The quick read spends one more thing: step 3's check drops a lens that matches an OPEN quick offer
  (`lensTwinOf(..., g.against)`, :958), so a quick read just before a deep one can remove a deep lens.
- `#deepread`: stays hidden and unlinked. It is Preston's instrument (raw report, preview of what is sent) and the only
  door to the description fill (:1462).

## C. Say-back and nudge
- Nudge: words counted in the app. No model, no cost, no wait.
- Say-back by model: `aiProxyFetch` to claude-proxy, Sonnet 4.6 (the only model its allowlist has). Estimate 500 to 800
  tokens in, 60 out: $0.002 to $0.004 a line, under 1.5 cents a conversation, 2 to 4 s a line. Counts 3 of the 300 daily calls.
- Say-back in the app: a fixed line per question. Free, instant, never wrong, and visibly the same for everyone.
- Today's reader-claim check (`lensVoiceHit`, yumi-brain.js:1475) is a list of 15 phrases; "you are a teacher" passes
  it. Ruling 6 needs a stricter rule for this line (below).
- A failed or slow line must never hold the conversation: 6 s limit, then the written line; a late reply is dropped.

## D. The consent sheet
- The yes today: `users[uid].profile.yumiYes === 'granted'` (state.js:1454). `aiProxyRequest` (yumi-brain.js:77) refuses
  every AI call without it, no network. There is no yes for the deep read.
- That general yes describes "Your titles" and "Notes you mark visible" (views.js:3224); the Lenses card says "never
  what's inside a book". Neither mentions descriptions, dates, status, or a whole-shelf read.
- Show: on Begin, before the first question. A reader without the general yes sees today's Lenses consent card first, so
  never two sheets at once. "Not now": nothing sent, nothing saved, back to Lenses, the door still there.
- Ruled 24 Nov (decision 6): three plain lines: books and descriptions, notes not private, what you say to Yumi.
- What a truthful sheet must add: status, date added, moved me, note counts; lens names; declared values; that notes
  go whole; that Inbox notes do not go; that no notes go when "reads along" is off. The counts can be live (`deepReadGather`).
- What Yumi sees (views.js ~:23222) says titles, authors and genre tags, and the newest 20 notes cut to 240 characters.
  Untrue of a deep read. Not Y4's to change; the sheet must not send the reader there for the full list.

## E. Who may run it
- Not in `PRAXIS_DEEP_READ_UIDS`: the server answers 403 `deep_read_not_listed`; variable unset: 503. Neither is
  counted. Today only #deepread shows it. A reader should never type three answers and then be refused.
- The app can ask first with no server change: a pickup for a made-up job id of the reader's own answers 403 if
  not listed, 404 if listed; uncounted (lib/deep-read.js `handle`; the listing check runs before the lookup). Read the CODE, not the
  status: a badly formed id is also 403 (`deep_read_not_yours`). It does not check the beta list.
- To name one more account Preston: (1) puts it on the beta list (`betaAllowlist`, by uid or lowercase email); (2) copies
  the FULL uid from Firebase Authentication (the gate screen's code is only its first 8 characters); (3) adds it to
  `PRAXIS_DEEP_READ_UIDS` in Netlify, comma, no spaces, scope Functions; (4) redeploys; (5) checks with that account.
- Daily limit: 300 calls per account per UTC day (`lib/ceiling.js`). A deep read uses about 8 to 14, a
  conversation 3. On reaching it: 429 with a reset time; the read ends and paid steps are lost.

## F. Losing a read
- #102 (close or reload): finished steps live only in memory. The server holds a reply 15 minutes, and empties it once
  confirmed. MEDIUM, data: keep each checked step and each request's key on the device, and let `deepReadRun` start from
  them. A loss today costs the money spent so far (up to about $1) and the whole wait again.
- #103 (a brief daily-limit failure): `deepReadPassing` (:269) does not count 503 `ceiling_unavailable` as passing.
  SMALL: one condition. No second PAID call is possible: the refusal comes before any job or model call. A second COUNT is: if the count was written and then threw (lib/ceiling.js:330), the resend counts again. Harmless at 300 a day.
- Also a loss: accepting "new version ready" reloads the page (index.html:169, :190) mid-read.
- Both belong in Y4. #103 in the first build. #102 as the second build, before a first outside reader.

## G. The phone
- Nothing in the app can be reused as the room: Capture's Voice is a mic button inside a sheet. Reusable: the hidden
  bars pattern (`body.dc-sky`, components.css:18814), `PraxisHand.bloomSvg()`, the screen lock (`deepReadLockOn`, :193)
  and the background handling, both already module-level, and the measuring inside `capKeyboardLift` (views.js:28759).
- `capKeyboardLift` acts only on Capture's sheet. Its measuring must be hoisted into one function both call.
- To change in the drawing: it has no keyboard handling and no safe areas; its dashes are 26 by 24 (the gate wants 44);
  its colours are raw hex. Its field is 17 px, so iOS will not zoom.
- The rig can show layout at a reduced visual viewport; the real keyboard, dictation and Safari's scroll are device-only.
- Screen lock: ask for it on the tap that starts the read. In the back, the reading pauses and catches up; past 15
  minutes a finished reply is gone and asking again is a new paid request.

## H. After the read
- `deepReadKeep` ok, then `#lenses/sky`: Y3's room opens on the first lens. That room needs at least one card to decide;
  with none it goes back to Lenses with no word (views.js ~:32110). Y4 needs its own ending for a read with no lens.
- While it runs the reader needs: a true stage line, that they can leave this page but not close the app, a paused state.

## I. What a first outside reader would trip on
1. Foot of Lenses: "Open Lens — one page per lens — opens with the Day Three rooms (L4b)." A builder's note.
2. "Yumi proposes these from your titles, authors and categories only": true of quick offers only.
3. A daily-limit, "not listed" or fault line naming `PRAXIS_DEEP_READ_UIDS` or a step number (:1410): never to be shown here.
4. An older shelf has no descriptions unless filled on #deepread, so more books read as thin. Fill that account first.
5. The general yes sheet opens "Before you bring your books" (its small top line; the title is "What leaves your phone.") even when the books are already there.
6. What Yumi sees is out of date (D). It is one tap from the yes sheet.
7. A reader not on the beta list meets "Praxis is a small beta right now" first.

# THE PLAN: TWO BUILDS, BOTH DATA

Docs step first (docs only, its own commit): the typed-version drawing, trimmed to the conversation, sheet and door, into
`design/praxis-conversation.html`, with a note of every line this plan changes.

## Y4a, the conversation (data lane, praxis-v3.364)
It proves: an ordinary reader can go from Lenses to their own lenses without help, nothing is sent before their yes,
their words are kept as typed, and no failure of a say-back, network or read leaves them stuck.

Files: new `js/talk.js` (loaded after views.js, precached), `js/views.js` (route `#lenses/talk`, the door, the builder's
note, the keyboard measure hoisted, the redraw hand-offs, the held quick read), `js/deep-read.js` (`deepReadPassing`; one read owner
both pages use; nothing in the steps, instructions or checks), `assets/components.css`, `assets/theme.css`
(room tokens), `index.html`, `sw.js`, rig suites, CLAUDE.md load order, BETA.md rows in place, this file.

1. THE DOOR on Lenses. Shown when: the general yes, five books, the lens document LOADED and holding no deep reading, and the
   account is listed (the made-up pickup, asked once per session per account; a network failure is not remembered as no). Text: "Talk with Yumi" / "Three questions about you. Then I read
   your whole shelf, and your lenses arrive in the sky, one at a time." / Begin / "Skip the questions". Under ten books
   it adds "I read best with ten or more books." No minutes, no month. A started talk reads "Pick up where you left off".
   A reading under way reads "Yumi is reading your shelf"; a paused one, "Yumi's reading is paused".
   Three answers and no read running (after a reload) reads "Your answers are ready" / "Start the reading". No read ever starts without a tap.
2. THE SHEET, on Begin (kit card). The draft keeps what it said (book count, note count, reads-along). At the last Send, if the general yes
   is gone, nothing goes. If notes or reads-along widened, or books were added, the sheet shows again with the new counts, before anything goes:
   "Before Yumi reads. Yumi runs on Claude, an AI made by Anthropic. This is what goes there."
   - Your books: "All N: title, author, category, description, reading status, the date you added each, which moved you, and how many notes each has."
   - Your notes: "The N on your books that aren't marked private, in full. Not your Journal, not your Inbox." (none, or
     reads-along off: "None.")
   - What you say to Yumi: "Each answer when you send it, and all three with your shelf."
   - under them: "Also the names of your lenses, the ones you set aside or turned down too, and the values you chose. Once sent, it
     can't be called back. Your answers are saved with the reading on your account."
   - "Yes, read my shelf" / "Not now".
3. THE ROOM. In the page's flow, not a fixed layer; height from the visual viewport. A redraw for the same account and question leaves the live field alone (cloud loads redraw the page
   at any moment); `lxRefresh`, `lxAfterLensWrite` and `renderLensesPage` hand off to it as they do for the sky; leaving takes its body class off. Dashes with 44 px targets; field 17 px;
   End, Skip, Send. Questions and `how` from the engine's own list.
4. ANSWERS. The field's value is never trimmed or changed. Send is off while it holds no letter or digit. Under eight
   words: one nudge, the words stay in the field, the button reads "Send as is". The nudge is remembered with the answer.
   An answered dash goes back to it until the third is sent.
5. SAY-BACK (if question 3 is A). Sonnet 4.6, 6 s. Shown only if: one line, 160 characters or fewer, no quotation marks,
   `lensVoiceHit` clean, and no "you" word at all except in "your books" and "your shelf"; then `lensCodeFree`. Otherwise the written line: "Thank you. I'll keep that beside me while I read."
   What this cannot catch: a claim made without the word "you". The instruction forbids it; no code can prove it.
6. THE DRAFT, on the device: `praxis_talk_<uid>`: the yes, the three texts exactly, which are done, nudged, the place.
   The uid in the name means account deletion already sweeps it (`accountLocalKeysFor`, integrations.js:2268). Written on
   every change, and only while the signed-in account is the draft's own; cleared only when a reading is kept and saved on the device. If the device cannot save it, one line says so.
7. THE READ. On the last Send tap: is there already a reading on the account made since this talk began (another device)? Then the sky, the
   draft dropped, nothing sent. Otherwise the screen lock, then `deepReadRun`. It belongs to the app, not the page: leaving the
   room does not stop it. One read at a time on a device: a single owner in deep-read.js, used by
   #deepread too, which also owns the screen lock. Any change of account, sign-out or deletion ends the run (`endGone`) and drops everything in memory. Stage lines:
   "Looking across your shelf", "Reading your books, group 3 of 8", "Finding your lenses". "You can use the rest of
   Praxis. Keep the app open until I finish." The "new version" banner and the reload another tab
   can cause (index.html:186) both wait until the read ends.
8. PAUSES. lost: "I lost the connection. Nothing is lost yet." Try again. slow: Keep waiting. gone: "One part of the
   reading didn't reach this phone in time. I can read that part again." Read it again. Each also has "Stop the reading".
9. ENDINGS. Kept: `#lenses/sky` if the reader is in the room, else the ready card on Lenses. No lens passed: not kept;
   "I read your whole shelf and didn't find a lens I would stand behind." Back to Lenses; answers stay. Failed: "I couldn't finish
   this reading. Your three answers are still on this phone." Try again, Back to Lenses. Daily limit: the app's own limit
   line with the local time. Could not be kept (wrong account, no room, a clock behind):
   trying again cannot help, so it says the reading could not be saved and to tell Preston; the answers stay; nothing is read again unasked.
10. #103: 503 `ceiling_unavailable` counts as passing.
11. The quick read: `maybeAutoLensRead` waits while "listed" is not yet known; it goes on only for an account that is not listed, or when
   the question could not be asked. For a listed reader with no deep reading it stops (question 6).
12. Docs that ride: lost-send build 2's push record (main e3075be, GitHub run #61, deploy published 24 Dec 2026
    20:31 UTC); Preston's phone check of 24 Dec (one device, passed; second device not run, open); BETA.md:74 corrected.

Suites (each must FAIL on e3075be and pass on the build). Failing on e3075be is easy where the room does not exist, so the broken copies carry the proof:
- `y4-talk`: door, room, nudge, exact text (spaces, line breaks, typos), skip, back by a dash, draft per account, hand-off to
  the sky, no-lens ending, pauses, leaving the room mid-read, `renderRoute()` mid-typing (same field, same cursor), a reading arriving from another device,
  a reload at three answers, account change while paused, both moods, 390 and 320 with a short visual viewport.
- `y4-consent`: no request before the yes; Not now sends and saves nothing; the REAL request bodies are captured and any field label
  not on the sheet's list fails; the counts equal the gather's; a widened gather shows the sheet again; reads-along off says None; not listed never sees the door.
- `y4-sayback`: refused, slow, failed and late lines; each forbidden shape falls to the written line.
- `lost-send` gains the 503 rows. `y3` and every suite that opens Lenses must answer the listing question; any changed count is named. `phone-gate` gains the room, sheet and door; no line added to known.json.

Broken copies (each must be caught by its own line): the text trimmed; a second nudge; the draft key without the uid;
Begin skipping the sheet; one field off the sheet; the say-back awaited without a limit; the "you" rule removed; `lensCodeFree`
removed; keep called on a read with no lens; the read tied to the page; the probe's 403 read as listed; the 503 condition removed; the redraw rebuilding
the field; the look for a newer reading removed; the quick read not held; the counts not compared at Send; the run kept across accounts; two owners.

Known limits it ships with: closing the app mid-read still loses the paid steps (the answers survive). Two devices reading at the same
minute both pay: only a server lock would stop that. A say-back claim without a "you" word can pass.
Only a phone can prove: the keyboard, dictation, the screen staying awake in the home-screen app.

## Y4b, a read that survives closing (data lane, praxis-v3.365)
It proves: a read closed, reloaded or stopped by the daily limit goes on from its last finished step, and no finished step is
paid for twice. Files: `js/deep-read.js` (`deepReadRun`, `deepReadAsk`, `deepReadWaitFor`: take earlier results, report each new one; steps and
instructions untouched), `js/talk.js`, `sw.js`, suite `y4-resume`.
- Kept on the device per account: each step's reply, stored BEFORE the server is told to drop it (today `deepReadWaitFor` confirms first);
  each open request's whole hold (key, job, and the time first sent, or an old key would be sent as new and paid again); a fingerprint of
  EVERY input: the step 1 text, the notes and their privacy, the answers, the lens names, the instructions. Stored replies are checked again. Estimate 60 to 120 KB. Cleared when kept or stopped. A changed fingerprint cannot be resumed (note and book numbers are positions): it says so and asks before reading again. Older
  than 24 hours: dropped.
- A request open at the close is picked up by its job id within 15 minutes; after that the reader is asked first.
- If question 2 is B, steps 1 and 2 start at Begin here, waiting for the answers before step 3.
- Suite: close after step 1, mid step 2, and during step 3, in every case counting Claude calls. Broken copies: the key not
  saved; the fingerprint not checked; the check skipped on a stored reply; the store shared across accounts; confirm before store; the hold's first time dropped.

Build time and rig time: not estimated.

# THE RED-TEAM (fix-red-team, on the plan as first written, 24 Dec 2026)
Verdict: BLOCK, six on Y4a and two on Y4b. All were accepted and are corrected in the plan above. The corrected plan has not had a second
red-team; the build's own runs before its commit gate. I checked B2, B4, N1 and the Y4b confirm order in the code myself.

| # | Block | Correction |
|---|---|---|
| B1 | A stale draft, or a second device, could pay for a second read; an unloaded reading looked like none | Offers loaded first; look for a newer reading before every start; no start without a tap |
| B2 | A late cloud load or a finishing quick read would paint over the room or rebuild the field mid-word | Hand-offs beside the sky's; a redraw leaves the live field alone |
| B3 | The sheet's counts could be old when the data goes; Skip was not covered | Counts kept and compared at Send; the sheet shows again if more would go. Skip runs only today's quick read, which today's yes covers |
| B4 | The automatic quick read would leave before the app knew the account was listed | Held until known |
| B5 | "Another account ends it" had no mechanism | Any account change ends the run and clears memory; drafts write only for their own account |
| B6 | "Shared with #deepread" was not in the file list | One read owner in deep-read.js |
| Y4b-1 | The server drops a reply before the app stores it | Store first, then confirm |
| Y4b-2 | A restored key without its first-sent time is a new paid call; the shelf alone is too small a fingerprint | Whole hold kept; every input in the fingerprint |

Notes taken: N1 (#103's reason), N2 (probe reads the code), N3 (a failed keep cannot be retried), N4 (say-back rule tightened),
N5 (reload from another tab), N6 (sheet wording), N7 (suites), N8 (screen lock on the phone check). None refused.

# QUESTIONS
Recommendation first in each.

1. **How many builds, and when does your dad read?**
   A. Two builds, and he reads after both. Cost: he waits for the second build.
   B. Two builds, and he reads after the first. Cost: if the app closes mid-read, he waits again and you pay up to about $1 again.
   C. One build with everything. Cost: one large data build, harder to review, nothing usable until all of it passes.
2. **When does Yumi start reading?**
   A. After the third answer in Y4a, then from Begin in Y4b. Cost: in Y4a the whole wait comes after the talk (estimate 5 to 7 minutes
      at 220 books, less on a small shelf); Y4b changes how the run starts, not its steps.
   B. Always after the third answer. Cost: that wait stays for good, and it departs from your 24 Nov design.
   C. From Begin already in Y4a. Cost: a reader who leaves midway wastes most of a read, with nothing yet to resume it.
3. **Who writes the line she says back?**
   A. Yumi (Sonnet 4.6), with a fixed line when hers is late or breaks the rules. Cost: under 1.5 cents and about 2 to 4 seconds a line
      (estimates), and a small risk that a claim about the reader slips through.
   B. Fixed lines in the app. Cost: free and safe, but it does not answer what they said.
4. **Where is the yes for the deep read kept?**
   A. Asked before each deep read, kept on that phone with the talk. Cost: one more tap each time.
   B. Saved to the account, asked once. Cost: a new synced field, and an old yes standing for later, larger reads.
5. **What does a reader who is not on the deep-read list see?**
   A. No door; the page as it is today. Cost: they do not know the talk exists.
   B. A quiet line that it is coming. Cost: a promise on the page to people you may not add soon.
6. **What becomes of the quick offers for a reader who has the door?**
   A. No automatic quick read; "Skip the questions" runs it. Offers already open stay below the door. Cost: an open offer that matches
      a deep lens makes the check drop the deep one, so your dad should answer any open offers first.
   B. Both, as today. Cost: more deep lenses lost that way, and two kinds of lens at once.
7. **What if all three questions are skipped inside the talk?**
   A. The quick read, as you ruled on 24 Nov. Cost: no deep reading without at least one answer.
   B. A deep read from the books and notes alone. Cost: a full-price read with nothing of the reader's own words.
8. **How do you try it yourself?** Your account already has a reading, so the door will not show for you.
   A. Add the test account to the list. Cost: one Netlify change, and one paid read on a small shelf.
   B. Let a listed account with a reading open the talk by its address. Cost: a new reading takes the place of the current cards.
9. **What becomes of #deepread?**
   A. Stays hidden and unlinked, as your test page and the description fill. Cost: none now; his shelf's descriptions must be filled there by hand.
   B. Remove it. Cost: the fill and the raw report need a new home first.

# PRESTON'S ANSWERS (24 Dec 2026)
1 A (two builds; the first reader after both). 2 A. 3 A, and the say-back is measured on about 20 real calls before the commit stop.
4 A. 5 A. 6 A. 7 A. 8 A (prestonpraxistest; the record of 4 Dec says it is already listed). 9 A.
10. The door's words and the sheet's words in Y4a items 1 and 2 are approved exactly as written; no word changes without asking.
Also ruled: a second fix-red-team on this corrected plan before any code. "Issues #102, #103" are rows on Preston's build-plan sheet.

# THE SECOND RED-TEAM (fix-red-team, on the corrected plan, 24 Dec 2026, before any code)
Verdict: BLOCK, five, "all five can be corrected inside the existing rulings. None needs a new ruling from Preston." Where this section and
items 1 to 12 differ, THIS SECTION WINS. I checked blocks 1, 2 and 3 in the code myself.

| # | Block | Correction, as built |
|---|---|---|
| C1 | "Look for a newer reading" read stale memory: the lens document is fetched once, at sign-in, and nothing listens for changes | Before EVERY start the document is fetched again and settled by `applyLensOffersLoad`. The test is "does any reading exist", so no clocks are compared. If the fetch fails, nothing starts: the connection pause shows. The screen lock is asked for on the tap, before the fetch |
| C2 | A running read could not be ended: only a pause handed its `run` to the page | `deepReadRun` gains `opts.onStart(run)`. The owner ends the run on any account change, mid-step too, and ignores what the old promise brings |
| C3 | "Ask Yumi again" and "Nothing new from me" stood under the door; the listing question could hang for ever | While listing is unknown or the door shows, neither is drawn; loading, error and open offers are. 30 s limit. Listed = 404 `deep_read_no_job`; not listed = 403 `deep_read_not_listed`; all else = could not be asked, asked again after a minute. Home's "Ask Yumi again" goes to Lenses for such a reader |
| C4 | Ruling 7 (all three skipped) was in no item: three skips would have started a paid deep read | With no answer sent, no path starts a deep read: the quick read runs, the draft goes, Lenses shows. A last Skip with another answer sent starts the read as Send does |
| C5 | The counts were compared only at Send; the sheet could count before the notes had loaded | ONE start function for the last Send, the last Skip, Start the reading and Try again: account, loaded, general yes, fresh fetch, sheet comparison, run. The door waits for `deepReadLoaded()`. Book ids and note ids are compared, not counts |

Settled where the plan left a builder to guess:
- "You" word in the say-back: you, your, yours, yourself, yourselves, and you with 're, 've, 'll or 'd, after "your books" and "your shelf" are taken
  out. Quotation marks: the engine's own `deepReadQuoteIn` (apostrophes pass). The third answer gets a say-back too; the read does not wait for it.
  A reply is dropped once the reader has gone on, gone back, left, or changed account.
- End: back to Lenses, everything kept, the unsent words too. Not now on a sheet shown again: nothing goes, the answers stay. No general yes: nothing
  goes, Lenses shows today's consent card.
- `#lenses/talk` opened cold waits for the loads. No talk begun, a reading there, or not listed: Lenses.
- A skipped question keeps what was typed in the field on the device; only a SENT text is ever sent. Editing a sent answer opens it again.
- No lens = no lens with `shown === true`. The draft is cleared on `deepReadKeep`'s new `saved` flag; if the device could not store the reading, it stays.
- A finished read redraws only Lenses and Home. The door counts the books the engine would read, not the shelf's ids.
- The general yes withdrawn mid-read: the read ends and Lenses shows the consent card; no "Try again".
- A redraw of the room leaves the page's node where it is (no detach), so the phone's keyboard stays.
- Two tabs of the app on one device can both read: a known limit. A lock kept on the device would block a reader for minutes after a closed read.
- `deepReadPage.busy` and `.gone` keep their names and meaning (lost-send, y2b).

Frozen words that can be untrue in some state (NOT changed; for Preston at the commit stop): "Your answers are saved with the reading on your account"
(not when no lens passes, or the read or the keep fails); "your lenses arrive in the sky, one at a time" (not when none passes); "how many notes each
has" (private and Journal notes are not counted; all 0 with reads-along off); "description" (many books have none).

Suites, added: another device's reading is written only to the fake cloud; the sheet's numbers are the fixture's own; planted sentinels (Journal, private,
Inbox, name) must be absent from every body; `document.activeElement` after a redraw; an account change mid-step; the deferred reload; the screen lock;
the general yes gone at Send; the door before the lens document loads; a late say-back after an account change; `lxRefresh` and `lxAfterLensWrite` in the
room; #deepread refused while a talk read runs. "No request before the yes" exempts the listing question by name. Broken copies added: a read
started with no words; the fetch before a start removed; `onStart` not used.

# THE BUILD (Y4a, praxis-v3.364, 24 Dec 2026, on e3075be)
Built as Y4a items 1 to 12, corrected by C1 to C5. The drawing is its own docs commit, fe8db90.

| Suite | On the build | On e3075be |
|---|---|---|
| y4-talk | 51 / 51 | 2 / 51 |
| y4-read | 53 / 53 | 2 / 53 |
| y4-consent | 21 / 21 | 4 / 21 |
| y4-sayback | 21 / 21 | 3 / 21 |
| lost-send (three rows added: the count's own 503) | 69 / 69 | 66 / 69 |

- `y3`: one check now waits for the listing answer; count unchanged, 131 / 131. `phone-gate`: the talk door with its sheet, and the room, are new
  states. The door and sheet are measured as the Lenses page, where they stand. No line of known.json is added or changed.
- **Phone gate: ONE new fault, for Preston's ruling.** `layer, Lenses, full, div.kit-card`: the consent sheet is the kit's card, a fixed layer, as the
  Y3 card was (that line was added by ruling 1 of Y3). The room itself adds none. Until the line is ruled the suite reads 34 / 35.
- Found while building: the room could slide 40 px and hide the dashes (fixed; the V rows look for it at every size), and a room that started a read
  of its own after her line would have paid twice (the second start is gone, with a broken copy).
- Bytes (LF): integrations.js +149, deep-read.js +2,853, views.js +969, components.css +7,003, theme.css +836, index.html +256, sw.js +86; talk.js new, about 33,000. No band
  was declared before the build.

## fix-red-team on the build (24 Dec 2026): BLOCK, two, both corrected
- Block 1: a phone that cannot store lost or altered sent answers at the start. Now the draft is held in memory while the store refuses it.
- Block 2: the sheet shown again started a read without a fresh look at the lens document. Now its yes goes through the one start.
- Notes taken: a deletion ends the read before the cloud is cleared (`talkHalt`, called from `deleteAccount`); the missing broken copy (the fetch
  taken out); the screen lock let go on an account change during the start.
- Residuals, not fixed: (3) no suite fires index.html's own `controllerchange`; only the function it calls is proven. (4) the fresh look redraws the
  page on screen, as the sign-in load does; and if a Later or Not this from this device failed to save just before, that look can bring the older
  cloud copy back. (5) a listed reader can still get an automatic quick read if the listing question fails, or the shelf takes over 30 s to load.

## The say-back measurement: NOT RUN
Every AI call needs a signed-in reader's token; there is no key on this machine, and none was added. `tools/rig/fixtures/y4/sayback-measure.js` holds
20 made-up answers and reports each line, shown or not, with the rule that refused it. It needs the test account signed in, on a page that has talk.js.

## Known limits
- Closing the app in the middle of a read loses the steps paid for (Y4b). Two devices or tabs reading at once both pay.
- A claim without a "you" word passes the rule: "Someone this tired needs gentler books." is shown.
- Try again after a failed read, and a new talk after a read with no lens, pay again.
- Real-phone only: the keyboard, dictation, the screen staying awake, the installed app's strips.
- PERSISTENCE UNVERIFIED on the real cloud: the rig is a fake cloud, and no signed-in write was made.

## praxis-reviewer (24 Dec 2026): HOLD, four, all corrected
A phone that refuses the very first save no longer shows a talk "kept" that never began (a row and a broken copy added); this live check and the line
above; the two broken copies of the plan that were missing; the smallest phone with its keyboard up (320 wide, 300 px left) is now measured. Also
added on its notes: a cold start on `#lenses/talk`, and Home's "Ask Yumi" for a reader with the door.
Of those two copies, "the read tied to the page" is built and caught. "The run kept across accounts" CANNOT be made to fail: with `deepReadEnd` taken
out, the engine's own account check still stops that run. The behaviour has its row ("X an account change mid-step"); it has no broken copy.

## Preston's phone check, after the push, on prestonpraxistest (R = only a real phone can prove it)
1. You, then the version: praxis-v3.364. Lenses: "Talk with Yumi" stands at the top. (If there is no door, the account is not on the list or it already has
   a deep reading.)
2. Begin. The sheet says how many books and notes go. Not now: back on Lenses, nothing sent. Begin again, "Yes, read my shelf".
3. Tap the field. R: the keyboard comes up, and the question, the field and Send are all in sight.
4. R: dictate an answer with the keyboard's microphone. Send. Yumi says one line, then the next question comes.
5. Second question: type two words and Send. She asks once if there is more. Send again: it goes.
6. Close the app fully, open it, Lenses: "Pick up where you left off". Continue. The two answers are there.
7. Answer the third. "Looking across your shelf" comes. This is the PAID read (about $1.30 to $2.50 by the estimate on #deepread).
8. R: put the phone down and do not touch it. The screen stays awake until she finishes.
9. When she finishes, the sky opens with the lens cards. Lenses no longer shows the door.
10. R: sign in on a second device. The same lens cards are there. This is the check of the real cloud.

## Full checks (24 Dec 2026)
`tools/checks.ps1` in four copies of the tree at once, each on its own ports, every check named with -Only, so there is no single local `CHECKS:` line;
that line is the branch run's, which promote.ps1 waits for. 70 checks: 69 pass, 1 fails (`phone-gate`, 34 / 35, the one new line above). `lens-eval-test`
crashed in its copy because the copies left out docs/, which it reads; it passes in the tree, 68 / 68. After the last edit to talk.js the four y4 suites
and phone-gate were run again on the final files, with the results in the table. **While the phone-gate line is unruled the branch run is red, so
promote.ps1 will not move main.**

# RULINGS AT THE COMMIT STOP (Preston, 24 Dec 2026)
1. The phone-gate line is allowed: one line added to known.json, `layer, Lenses, full, div.kit-card` (387 to 388). The gate on the final files: 35 / 35,
   0 new, 0 gone. This replaces "34 / 35" and "no line added" above; the 70 checks then all pass.
2. The new words are approved as written. The four approved lines that are not always true stay as they are.
3. The say-back is to be measured before the commit, with the test account signed in by Preston.
4. Later the same day, replacing ruling 3: commit now. **OPEN: the say-back measurement, due before Y4b's commit.** It could not be run on 24 Dec: the
   network this computer was on closes the connection to praxis-reading.netlify.app and praxisreader.com. The script is
   `tools/rig/fixtures/y4/sayback-measure.js` (20 made-up answers, real calls, the test account signed in, a page that has js/talk.js). Report how many
   lines were shown, how many fell to the fixed line, and each refused line with its rule. The "you" rule is not loosened without Preston.
