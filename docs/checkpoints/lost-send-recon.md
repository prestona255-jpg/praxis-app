# lost-send -- Stage 0 recon and plan (23 Dec 2026, read-only)

Base: origin/main 2b2f34b, praxis-v3.361. Worktree praxis-lost-send, branch build/lost-send. No code changed.
Line numbers are the base tree's.

## A. LOST SEND

### Recon
- Every step is sent by one function, deepReadSendStep (js/deep-read.js:246-275), at :266, to
  /.netlify/functions/claude-proxy. The proxy hands it to the background function (lib/deep-read.js:201-206).
  No step goes straight to the model. Only start, pickup (:336) and confirm (:287) are short direct proxy calls
  (aiProxyRequest callers in js/deep-read.js: 3).
- A rejected START has no handler, no retry and no time limit (:266). The raw browser error ("Load failed") reaches the
  page line at :1416. A dropped PICKUP is retried; three misses in a row reject deep_read_network (:358-363), which
  would print that name. So "Error: Load failed at step N" was a failed START.
- Finished steps live in the in-memory `run` only (:939-942). Any rejection ends the run (:1008) and the page drops it
  (:1412-1417). deepReadKeep runs only on Result OK (:1404-1411).
- Server: job id = uid + '__' + server random (lib/deep-read.js:185). The daily count is taken at :183, before the job
  exists. If the 202 is lost the client never learns the id, so it cannot pick up; a blind re-send is a second count
  and a second paid call.
- The background run claims queued -> running under an updateTime precondition (:255-263): one paid call per job doc.
- A held reply lives 15 minutes from createdAt (core DR_STALE_MS :23), or until confirmed (core drConfirm :160).

### Plan A
A1. Client: each logical request gets a key, 32 characters [A-Za-z0-9], from crypto.getRandomValues (Math.random only
    where that is missing). Sent as praxis_deep_read: { op:'start', key }. The job id is uid + '__' + key, so the client
    knows it before any answer. The one automatic re-ask after a failed check, and a paid "Run step N again", use a NEW key.
A2. Core drMarkOf passes `key`. A key that is present but not [A-Za-z0-9]{16,64} is refused 400 before any count. No key =
    today's random id (an open old tab).
A3. Server _start with a key: after checkRequest and BEFORE ceiling.enforce, read the job doc.
    - none: today's path with that id. If the create loses to a twin (exists:false fails), read again; if present answer 202.
    - queued: call the background function again with this same request, answer 202. No count. The claim allows one paid call.
    - running / done / error: 202 { job }. No count, no call.
    - stale, or a confirmed marker (A4): 410 deep_read_expired.
    A keyed start whose background call failed leaves the doc queued and answers 502 deep_read_start_failed; the re-send
    starts it. Unkeyed keeps today's delete.
A4. Confirm of a job: the doc is replaced by { status:'confirmed', createdAt } (no reply, no usage) instead of deleted,
    so a start that was delayed on the network and lands late cannot make a second paid call. Pickup of it answers 404 as
    today. The 15-minute sweep removes it.
A5. Client re-send: on a network failure of the start, on 502/503/504, or on no answer in 30 s: the same key and body again
    after about 2, 5, 10 and 20 s (5 sends at most). Hidden page: wait, send at once on return (deepReadAway.waiters).
    Never re-send when: consent_required, sign_in_required, any 4xx; the signed-in uid is no longer the run's; the run has
    failed or been ended. The first send's time is kept.
A6. Ten minutes after the FIRST send (wall clock) the app never sends that key again. It asks for the reply instead (a
    pickup by the known id, free). Not there -> today's deep_read_reply_gone pause, whose words say a new paid request.
A7. Tries used up, or three missed pickups in a row: the run PAUSES, as ruled F8 does for a lost reply, with the finished
    steps kept in the page. "Try again" goes on with the same key (or the same pickup). "End the read" ends as today.
    Words: "The connection dropped at step N, so this page could not reach the server. The steps already done are kept
    while this page stays open. Try again does not pay twice: if Yumi has already answered, the page picks that answer up."
    When a pause holds both kinds, the paid words and the button "Run step N again" win.
A8. The 6-minute wait counts from the accepted start, front time only, as today.

Not recoverable: a page closed or reloaded mid-read (the work is in memory only); a reply older than 15 minutes; a real
model error. Double COUNT (never a double call) in the narrow case where a re-send arrives while the first start is between
its count and its doc.

### Proof A: tools/rig/scenarios/lost-send.js, on the real function files (server-sim.js) + the y1b/y2b fixtures
New switches in server-sim: failStarts (throws before the server sees it), dropStarts (the server runs it, the 202 is lost),
hangStarts, delayed start, failBg.
1. failed send at step 2; 2. failed send at step 3; 3. lost reply at step 2 and at step 3.
   Each: the read ends OK and is kept; model calls == logical requests; counts == logical requests.
   On origin/main all three end "Error: ... at step N. Nothing was kept." -> FAIL; after -> PASS.
4. controls: a run with no failure sends the same bodies apart from the key; twin starts -> one model call; re-send while
   queued; background call refused then re-sent; hung start; all tries fail -> pause -> Try again -> finishes with no
   repeated paid step; three missed pickups -> pause -> Try again; past ten minutes -> no start sent; hidden -> nothing sent
   until shown; another account's key -> its own job only; a late start after the confirm -> no model call; sign-out between
   sends -> nothing sent.
5. broken copies: no key reuse; count before lookup; no confirmed marker -> each caught.
Existing checks that change on purpose: y1a Y5/Y6 "doc gone after confirm", y1b Z7 (deleted -> marker with no reply), y2b K9
sent-body hash (the key), y1b max-at-once reader of starts.

## B. ANSWER CODES

### Recon
Exact instruction text (js/deep-read.js):
- :133 "- put the reader's sentences or notes into tie, q or x. Cite ids instead. The lens name is the one place a few of
  their words may appear;"  <- tells Yumi to write ids there
- :127 "- You may point to what they said, by id. The app prints their exact words, exactly as they wrote them, mistakes
  included. Never correct, complete or reword them."
- :123 "- x: three to five sentences, at most 600 characters, in your own voice, on what these books do together and why they
  sit beside what the reader said. ..."
- :122 "- tie: one sentence, at most 160 characters, on what these books do with what the reader said. ..."
Shown:
- x: dcFill views.js:32016 (sky-room card; set-aside card via :32056); "Her reading" lxReading :30248 (kept pop-up);
  Open Lens page :31232; "What Yumi first wrote" :31989; say-back panel yumi-ui.js:1893; #deepread kept text and report.
  The say-back also SENDS lead to the model (yumi-ui.js:1860 -> yumi-brain.js:1112).
- tie: YES, in "What this rests on", views.js:31988 (room card, set-aside card, kept pop-up :30846, Open Lens :31269).
Check: deepReadXWhy :772-780 (blank, 600, 3-5 sentences, quotation mark) + lensVoiceHit :828. Nothing looks for an id.

### Plan B
B1. Instruction: :127 "You may point to what they said by putting its id in said. The app prints ..."; :133 "- put the
    reader's sentences or notes into tie, q or x. Their ids go in said and notes and nowhere else: never write an id such as
    a1.2 or n3 in the name, tie, q or x. The lens name ..."; the y1 fixture file changes identically.
B2. One pure helper lensCodeFree(text) in state.js (loaded first). A code = a[1-3].[digits] or n[digits] as a whole word,
    lower case only. (1) A sentence that is only a pointer (a code, and at most five other words) is dropped, unless nothing
    would be left. (2) Any other code, or list of codes ("a2.2 and a2.3"), becomes QUESTION 1's words. Text with no code
    comes back unchanged, byte for byte.
B3. The check: length and sentence count judged on what Yumi wrote; then x, tie and q are stored through the helper, and the
    report names it ("an answer code was taken out of x"). A paid lens is not dropped for it.
B4. Saved readings: the helper at each display point above and on the lead handed to the say-back. Nothing saved is
    rewritten; no paid read. The "What Yumi first wrote" comparison stays on the raw texts.
Proof: lost-send suite stage B: the seven shapes + the tie on every surface, no /\ba[1-3]\.\d/ in any text drawn; saved bytes
unchanged; "A4 paper", "a 3.5 inch disk", "n" alone, unchanged; a reply with a slip is kept and stored clean; a copy without
the helper fails. Updated: y1a step 3 length, y2b K1/K9, y3 S.

## C. FORGOTTEN LENS

### Recon
- "Let her forget this" (views.js:30599-30604) removes the offer (state.js:3086) and leaves lens.d = declined, so
  lensDeepState (:3266) stays 'declined', lensDeepWaiting (:3274) is 0, and :30517 says the lens is remembered. It is not listed.
- Merge risk: only deleting the mark loses to any 'declined' on the cloud or another device (lensMarksJoin :3316, rule b; the
  offer path in lensDeepSettle :3367).
- Undo today: restoreLensOffer (:3095) puts the offer back with a newer 'declined' mark.

### Plan C
C1. A fourth dated mark st 'open' (rank 0). lensDeepMarkOf accepts it; lensDeepState answers ''. Between marks the newer
    wins (rule c), so an old refusal cannot return. A lens never decided still loses to any decision (rule b). A kept lens
    still beats all (rule a).
C2. Forget on a deep lens: write 'open' (lensDeepMark, always later than the mark it replaces) and remove the offer in one save.
C3. lensDeepSettle: mark open and an offer: offer newer -> the offer's decision; else the offer is removed. The pending-delete
    exception in applyLensOffersLoad needs no change (loOwn reads the open mark's date).
C4. The sky room's Undo of Not this writes the same mark instead of deleting it.
C5. Toast for a lens of the current reading whose card draws: "Forgotten. It is back among your lenses to decide." Others:
    "Forgotten." Undo: puts the refusal back, only while the card is still undecided; if the reader has decided it, does nothing.
C6. A lens of an older reading: same mark, never drawn (lensDeepCards reads the newest only, :3236); it just stays gone.
C7. (QUESTION 2) a 'declined' mark with no offer, once both documents are in, is a lens forgotten before this build: settle
    turns it to open dated m.at + 1 (the same on every device).
C8. pruneDeclinedOffers is unchanged (its card has under two books, so it does not draw).
Residual: a device still on v3.361 reads 'open' as no mark and can show the refusal until it updates.
Proof: y3 stage N rewritten (the two "stays decided" checks) + a stale second device in both load orders, a stale pending
offer, forget -> Not this -> Undo, forget -> Undo, forget -> keep -> Undo, older reading, "See them" returns and the line is true;
broken copy that deletes the mark is caught.

## D. CARD TITLE (CSS only)
Rules: kit title .kit-card > .kit-head > h2.kit-h components.css:18493 (26px); .dc-name h3 :18827 (20px); 320 rule :18879.
Label from dcLabel views.js:31950, passed as the kit title at :32137 (room) and :32057 (set aside).
Plan: no markup change. .dc-card.dc-in-sky:not(.dc-end) h2 and .kit-card.dc-card.dc-aside h2 take the label size
(--lk-label, 600, --ink-2); .dc-name h3 takes --lk-book (25px); the 320 rule is retired or reset so y3's 320 check holds. The
end card keeps its title. The kit is not touched. known.json: not touched (its Sky room line names div.kit-card, a layer check).
Proof: computed sizes, name > label, in both cards and both moods; a 120-character name at 390 and 320 with the question and
two lines of the explanation in sight; contrast 4.5; phone-gate 0 new.

## E, F (no change)
E. views.js:30792-30793 lxNotesOn(uid, bookIds + leftOuts) (:30268): every note of the reader's own that sits on any of the
   lens's books, private and Journal ones too, and on books left out. Not notes Yumi cited (those are deep.notes).
F. "Done" (views.js:32154, dcDone :32211) sets every undecided card to Later. Escape, Back and the pull decide nothing.

## AMENDMENTS AFTER THE PLAN'S RED-TEAM (23 Dec 2026; fix-red-team, read-only: 6 BLOCK, all folded). Where these differ from the plan above, these win.
1. A1/A7: the key and the first-send time are made in deepReadAsk, one per logical request, and passed into the send, so "Try again" and
   every automatic re-send use the same key. Proof added: all five 202s dropped, pause, Try again -> 1 model call, 1 count; a broken
   copy that makes a new key on Try again is caught.
2. A3: the loser of a twin start reads the doc again and goes through the queued branch (background call again), not a bare 202.
   Proof: first start hangs and its background call fails; the re-send starts the job.
3. B4: also q (views.js:32019, :30552, :30573, :30794, :31134-31139; yumi-ui.js:1860 -> yumi-brain.js:1114) and the ideas under "In
   the books" (views.js:31984). Ideas are cleaned at the check only AFTER the exact match with step 2 (deep-read.js:815).
4. B2: a sentence is dropped only when it matches a closed list: They / These / These books / Both + sit / stand / are + beside / next to /
   near / with + codes, or "See" + codes. Every other code is replaced. Handles a sentence start (capital), (a2.1), a2.1's, A2.1.
   Note codes (n3) become "your note". Replacement may take x, tie or q past its length limit; accepted, judged before cleaning.
5. C7/C8: pruneDeclinedOffers skips deep offers, so a refused lens whose books leave the shelf stays refused. Lenses pruned before this
   build look the same as forgotten ones: named in QUESTION 2.
6. #deepread: QUESTION 5. The proof is scoped to its answer.
Notes taken: drPickup answers 404, del:false, for the confirmed marker, and a second confirm leaves it; a start answered 410 pauses as
reply-gone; only deep_read_unavailable, deep_read_start_failed and host 502/503/504 are re-sent (never *_unconfigured); in A6 only 404/410
means "not there", queued/running count as there, and the wait starts when the page first asks; its words do not claim an answer once
existed; the client polls the job id the server returns; the uid check stands before every send, the paid one too; y2b K9 changes for the
instruction text only, not the key; y1a Y7 and y3 S change too; proof regex also covers n-codes; settle's "mark is newer" branch removes
the offer for 'open'; the fold's "Forgetting lets her." returns when every deep lens listed is of the current reading; the D rules stay in the
Y3 block and override font and letter-spacing.
Residuals: a count (never a call) can be taken twice if the store fails after the count or two starts cross; during a rollback a new page
on an old server ignores the key; a v3.361 device can write an old refusal back until an updated device that holds the newer mark signs in.

# BUILD 1 (23 Dec 2026, praxis-v3.362, on 2b2f34b): the lost send and the answer codes

## Rulings (Preston, 23 Dec 2026)
Questions 1 to 5 = A. Two builds: this one is A (with the six-minute pause) and B; C and D are Build 2, v3.363, on its own go.
RULED for Build 2 (item 6; it changes the 23 Dec merge rule): a kept lens still beats everything; a lens the reader reopened goes by the
newer dated mark. Build 2's proof includes a device whose clock is wrong, ahead and behind, and says what wins in each case.

## What was built
- Client (js/deep-read.js): one hold per request (`deepReadHold`: the key, the reader, the first send's time), made in deepReadAsk.
  `deepReadStart` sends again after 2, 5, 10 and 20 s under the same key; after ten minutes it only asks. Three pauses: 'gone' (a new paid
  request), 'lost' ("Try again", free), 'slow' (six minutes, "Keep waiting", free).
- Server (netlify/functions/lib): a start may carry a key; its job is looked up before the count; a confirm leaves
  `{ status: 'confirmed', createdAt }`, which the 15-minute sweep takes.
- Codes: `lensCodeFree`, called where Yumi's sentences are drawn (js/views.js), in the talk-back (js/yumi-ui.js) and at step 3's check.

## Where the build differs from the plan
- `lensCodeFree` is in js/deep-read.js, not js/state.js: it loads before views.js and yumi-ui.js, and state.js stays untouched.
- "your answer a2.1" becomes "your answer" (not "your answer your answer"). A code in a new lens's name is cleaned too.
- Only a lens from a deep read is cleaned (`lensHers`), and never the words inside curly double quotes: after a talk her reading quotes the
  reader. A capital A code is cleaned anywhere, not only at a sentence start.
- An ask for the reply that is never answered is cut at 30 s and counts as a miss, as a send is (red-team, first pass, R1).

## The whole list of sentences that are dropped
They | These | These books | Both, then sit | stand | are, then beside | next to | near | with, then one code or a list of codes;
and "See" with one code or a list. Never when nothing else would be left.

## Known limits
- Closing or reloading the page in the middle of a read still loses the read (accepted, item 3).
- A lens NAME already saved with a code in it is shown and sent as it is: a kept lens's name can be the reader's own. New ones are cleaned.
- A passing `ceiling_unavailable` (the count's own store fails) still ends the read, as the plan ruled: only `deep_read_unavailable`,
  `deep_read_start_failed` and the host's 502, 503 and 504 are sent again.
- A count (never a paid call) can be taken again, up to once a send (five a tap), if the store fails after the count or two copies of a start
  cross; at the day's limit that ends the read.
- A job whose background call was refused, with Try again tapped more than ten minutes after the first send, is only asked for: it cannot
  finish, and at 15 minutes the page says the reply is gone. Free, but the "Keep waiting" words promise more than can come.
- A second paid call is still possible if a send lies undelivered past ten minutes and lands after "Run step N again", or the phone's clock
  is set back in the middle of a read.
- The 'lost' words say the page could not reach the server also when the server answered and could not start the job.
- Words that look like a code in Yumi's own prose ("the n1 trial") read "your note". A quote inside the reader's quoted line can end the
  quoted part early.
- The key matters only once the server half is live. In the minutes when a new page meets the old server, or the old server is rolled back
  to, a dropped send that did arrive is sent again and paid twice.
- After ten minutes with no answer to the send, "Run step N again" may pay a second time; the words say so.

## Live check, after the push (Preston; persistence and the real cloud unverified here: the rig is a fake cloud)
1. The phone: open the app, accept the new version, open #deepread, signed in. The kept reading at the foot of the page shows no code such as
   a3.5 in a tie, explanation or question.
2. Lenses, then a kept lens: her reading, her question and "What this rests on" show no code. Tap to talk about it: the first reading shows none.
3. A deep read (paid, only if you want one): start it, and at step 2 turn Airplane mode on for ten seconds and off again. The read goes on by
   itself and is kept.
4. In the same read, Airplane mode for a minute and a half: the page pauses. Turn it off and tap Try again: the read goes on.

## Evidence (23 Dec 2026)
- Suite lost-send: the build 66 / 66; origin/main (a `git archive` of 2b2f34b) 12 / 66, the four PROOF rows of L1 to L3 and L4's among the failures.
- Old suites on the build: y1a 66 / 66, y1b 78 / 78, y2b 73 / 73, y3 131 / 131. Checks changed, only where they record ruled text or the
  confirm's marker: y1a Y5 (three), Y6, Y7; y1b Z7 (three); y2b K1, K9; y3 S.
- Bytes (LF): deep-read.js +12519, views.js +209, yumi-ui.js +30, lib/deep-read-core.js +1370, lib/deep-read.js +2506, sw.js +0. No band was
  declared before the build. Every changed script parses. lumen-amber.css 631bc2aa and marks.js 772886c0 unchanged.
- fix-red-team on the plan: six blocks, folded in above. On the build, twice: no block. Taken: lensHers and the quoted line, the 30 s cut on an ask,
  two checks that could not fail (rewritten, with a broken copy), the mixed list, a pointer after a quote. The rest is under Known limits.
- praxis-reviewer: PASS, nothing blocking; it re-ran the five suites with the same counts. Its open note: PROTOCOL.md still asks for a halt after
  recon and wins over CLAUDE.md on build process, so the new one-pass rule needs a word there too (Preston's call).
- Full checks: CHECKS: 58 of 58 passed, 0 failed

## FINAL-PASS
```
FINAL-PASS — lost-send build 1 @ 2b2f34b → praxis-v3.362
FILES: 19 (BETA, CLAUDE, 3 docs, 3 js, 2 server, sw.js, 8 under tools/rig)
PROOF 1 failed send at step 2, at step 3, lost reply at each: FAIL on 2b2f34b, PASS now        (lost-send L1 to L3)
PROOF 2 every answer dropped, then Try again: one paid call, one count                          PASS (L4)
PROOF 3 control: no failure, the same bodies but for the key; nine calls, nine counts           PASS (L0, L16)
PROOF 4 no code on any listed surface or in the talk-back; saved bytes unchanged                PASS (B3)
LOCKED: lumen-amber.css, marks.js, hand.js, state.js, integrations.js, yumi-brain.js, known.json unchanged
RED-TEAM: plan once, build twice, no open block · REVIEWER: PASS
RESIDUALS: the Known limits above; the real cloud unverified (the rig is a fake cloud)
```
