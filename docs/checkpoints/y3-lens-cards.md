# Y3 -- Yumi's lens cards and the hand-off to the sky

Branch `build/y3-lens-cards`, cut from `origin/main` 3badb17 (praxis-v3.360). This build is praxis-v3.361. Lane: DATA.

## The plan (written before any code, 23 Dec 2026; attacked by fix-red-team before the build)

### P1. Step 3 (js/deep-read.js)
- The x line after the tie line; two widened sentences; `"x":"..."` in the JSON example between tie and q; the same edits in
  `tools/rig/fixtures/y1/y1-yumi-instructions.md`. Steps 1 and 2 byte for byte.
- `deepReadCheckStep3`: x is a non-blank string, at most 600 characters, three to five sentences counted by the
  app's own splitter (`deepReadSplit`, which already knows Dr., initials and so on), no quotation mark, and the same
  `lensVoiceHit` phrases as name, tie and q. A failure drops the lens with its own reason.
- `deepReadQuoteIn`: a straight ' or a curly right single quote straight after a letter and not before one is a
  possessive (students' brilliance), not a quotation mark. A real quoted phrase still fails on its opening mark
  ('free, "free, the curly forms), because an opening mark never stands straight after a letter.
- `deepReadRecord` keeps x; `deepReadResultText` and `deepReadKeptText` print it.

### P2. Which reading draws cards (js/state.js, pure)
`lensDeepCards(uid)` looks at the NEWEST kept reading only (last of `readings`), and returns null unless the whole
shape holds: id, ranAt, books[] of {id,title,author}, answers[] of {q,text}, lenses[] each with name, source, said[],
notes[], books[], ideas[], tie, q; every SHOWN lens with a non-blank x; every book number in range; every said id
found by splitting the saved answers again. Never throws. Then for each shown lens (at most five):
- books = `reading.books[n-1].id`, on the shelf and in `state.books`, one per `bookIdentityKey` (title and author);
- fewer than two books: the lens draws no card and is skipped with no gap in "Lens n of N";
- notes = cited entries that still exist, are this reader's, and sit on at least one of the drawn books; others stay in
  the reading and off the card;
- sentences = exact slices of the saved answer.
No drawable card at all = null = today's page unchanged. It also needs the yes and five books, as every offer does.

### P3. Decisions
- On the reading's lens: `d: { st: 'kept' | 'later' | 'declined', at: ms }`; no d = undecided.
  `at = max(Date.now(), the previous mark's at + 1)`, so a decision made with another in sight is always newer.
- Later / Not this also make (or move) one ordinary offer in the same document with a FIXED id made from the reading
  id and the lens index (`loff_d_<reading>_<i>`), so two devices can never make two. lead = x, q, look, bookIds, and
  `deep` (below). State through `setLensOfferLater` / `lensOfferNotThis`, so FX-1 pending-sync guards it as today.
- Keep it: that offer is made (or found) and passed through `takeUpLensOffer`, unchanged but for one added line that
  copies `deep`. The lens lands in /userThemes, origin 'hers', lead = x.
- `deep` = { reading, i, source, x, q, tie, said:[{id,text}], notes:[entryId], ideas:[{book,author,title,idea}] }: the
  explanation in its own field beside what it rests on, so a say-back that rewrites `lead` never loses it.
- Undo of Not this (10 s, in the room): the mark goes, the offer goes (noteRecordDeleted). Undo on the set-aside
  sheet: back to later (undoLensOfferNotThis + a newer 'later' mark).
- Let her forget this / Let it go: the mark stays, so the lens does not come back as a card.

### P4. The sign-in merge (js/integrations.js applyLensOffersLoad, found branch)
Readings still join as today (`lensReadingsKeep(cloud.concat(local))`, newest five). Before that, for each reading both
sides hold, `lensMarksJoin(cloudCopy, localCopy)` folds the local marks into the cloud copy, lens by lens (same index and
same name): (a) decided beats undecided whatever the dates; (b) of two decisions the larger `at` wins; equal `at`: kept,
then later, then declined, so both directions agree. A malformed mark counts as undecided. If the join changed the cloud's
copy, the document is marked dirty and sent back. Then `lensDeepSettle(uid)` makes the offers agree with the marks:
- mark later or declined, offer present with another state: the offer takes the mark's state and date (pending-sync);
- mark later, no offer: made again from the reading (a stale whole-document save can drop an offer, never the mark's meaning);
- mark kept, offer present: the offer is removed (the lens is in userThemes);
- mark declined, no offer: left alone (the reader may have forgotten it).
A merge never deletes a kept lens from userThemes, even when a newer 'later' or 'declined' mark wins.
Known limit, following guard (a) to the letter: an Undo whose save never reached the cloud loses to the cloud's 'Not this'.

### P5. The quick offers
`lensRunGeneration` (the one path to a request) returns false for a reader whose newest reading draws cards, so the
automatic read, "Ask Yumi again" and any other caller make no request. The Lenses page takes the deep branch first and shows
neither the open quick offer nor "Ask Yumi again"; Home's door counts undecided deep cards instead of open quick offers and
"Your sky" announces none. Nothing is deleted. Later rows of quick offers stay.

### P6. The sky room (js/views.js, new block; route `#lenses/sky`)
- A page of its own under Lenses; `body.dc-sky` (cleared at every route, as scan-active is) hides the tab bar, Yumi's
  button, the capture layers, the status scrim and the app header by display:none.
- One sky host, `lxSkyHost('room')`, reused; items = kept lenses, set-aside lenses (state later), and the arriving one.
- Arrival 1500 ms (none with reduced motion), then `kitCard` with the class dc-card. Half height is CSS on that class
  (`.dc-card.dc-half{top:...}`), under 760 px only. "Read more" or a pull up opens it; own pointer listeners on the card in
  the capture phase take over the grabber and title row in this room (up: full; down from full: half; down from half: leave).
- Done (the kit's own button) sets the undecided rest aside and goes to Lenses. Escape, Back and a pull down from half
  leave with the rest undecided.
- Undo bar: one element, in the room while no card is up, moved inside the card's own element while one is (so Tab reaches
  it), drawn at the top of the screen.
- A re-render of the same route (a load landing) keeps the open card if its lens is still undecided.
- After the last: a closing card with the count of this reading's kept lenses.

### P7. After
The lens sheet, Open Lens and the set-aside sheet show "What this rests on" from `deep`. On a deep lens's page the two false
lines are not shown. The set-aside sheet is a kit card with Keep it and Not this.

### P8. Proof
Suite `y3` on the standard library with a made-up reading; phone-gate visits the room at half and full; one line added to
known.json (layer, Lenses, Sky room, div.kit-card).

## fix-red-team on the plan (23 Dec 2026): BLOCK, 6 blocks, 9 fixes, 6 notes. No code written.
Where this section and P1 to P8 differ, this section holds. Two points wait for Preston (Q1, Q2).

- B1 (more than one request path) -- `lensRunGeneration` is the only path that MAKES quick offers and is gated; a request already
  in flight checks again before it writes (F8). Two paths start only from the reader's own tap: opening a set-aside quick
  lens that has no reading yet (`lxReadOffer`), and "Ask Yumi to read it" on a lens they named (`lxAskToRead`). Q1.
- B2 (marks written only by the room) -- TAKEN. The state.js writers (take up, later, not this, its undo, restore) write the mark
  whenever the offer carries `deep`. Settle compares the offer's `decidedAt` with the mark's `at` and the newer moves the other.
  An older app keeps no `deep`: settle finds that lens by `sameLens` on name and books, marks it kept, gives it its `deep` back.
- B3 (kept on one device, set aside later on a stale one) -- settle never makes an offer while a kept lens stands for that card,
  and runs only when offers AND themes have loaded, after whichever load comes second. What the reader then sees is Q2.
- B4 (fixed id against the pending-delete list) -- TAKEN. One writer makes a deep offer and it clears the pending delete, then marks
  pending sync. In the merge a pending delete does not hide a deep offer whose joined mark says later or declined.
- B5 (the Lenses page painted over the room) -- TAKEN. `renderRoute`, `lxRefresh` and `lxAfterLensWrite` each send `#lenses/sky` to the room.
- B6 (one close for every cause) -- TAKEN. A capture-phase click on the card's first button (kit-test forbids naming the kit's
  class outside its block) sets a Done flag; the room's own closes set another; Escape, Back and a pull set neither and decide
  nothing; the room moves the page only while the hash is still `#lenses/sky`. Done acts only on lenses undecided at that moment.
- F1 TAKEN: a kept deep lens is looked for by reading and index first, and its theme id is fixed (`theme_d_<reading>_<i>`).
- F2 TAKEN: the kept mark is set in memory before the take-up and put back if the take-up returns null.
- F3 TAKEN: an offer is removed for a kept mark only when the kept lens is there.
- F4 TAKEN: a remade offer takes its books from the reading's own records, `decidedAt` = the mark's `at`, a look made as usual.
- F5 TAKEN: the room's pull also covers the card's body (from full it goes to half).
- F6 TAKEN: the kit card is for deep set-aside lenses only; quick ones keep today's sheet.
- F7 TAKEN: half and full are one state, "Sky room"; the Undo bar is absolute inside the card, never fixed.
- F8 TAKEN: Home's "Ask Yumi again" and "or ask Yumi to read across your shelf" are not shown to a reader with cards.
- F9: the brief orders the possessive rule for tie, q and x. Narrowed: only after s, x or z, so `called'free'` fails as today.
- N1, N2 residuals, to be named in the report. N3 `delete`, never undefined. N4 which cards draw never depends on decisions.
  N5 the sheet's "in this lens because you put it there" goes too. N6 the sentences reach /userThemes and the export, no model call.

## The plan as corrected and ruled (second go, 23 Dec 2026). This section is the plan; it wins over everything above.

### R1. The merge's order, one rule (ruled; the code comments carry it in this order)
a. A KEPT LENS BEATS EVERYTHING. A lens that stands in userThemes for a card stays kept through any merge and shows once. The
   mark may record a newer decision; no merge removes a kept lens. Only the reader's own hand lets it go.
b. OTHERWISE A DECIDED LENS BEATS AN UNDECIDED ONE, whatever the dates say.
c. OTHERWISE, BETWEEN TWO DECISIONS, THE NEWER WINS (equal dates: kept, later, declined, so both directions agree).

### R2. One place decides (js/state.js)
- `lensDeepId(rid, i)` = `<rid>_<i>`; offer id `loff_d_` + it; theme id `theme_d_` + it.
- `lensDeepMark(uid, rid, i, st)` writes `lens.d = {st, at: max(now, previous at + 1)}`; `lensDeepUndecide` deletes d (never undefined).
- `lensDeepTheme(uid, rid, i)`: the kept lens for a card: by `deep.reading` and `deep.i`; else (an older app kept it, no `deep`)
  a 'hers' theme with no `deep` whose hersName is the card's name and which is the same lens by `sameLens`.
- `lensDeepOffer(uid, card, bookIds, st, at, look)`: the one maker: clears the pending delete of the id, writes the offer, marks pending sync.
- The existing writers mark when the record carries `deep`: `setLensOfferLater` later; `lensOfferNotThis` declined; its undo
  puts back the previous state with a NEWER mark; `takeUpLensOffer` kept, set before the take-up's first save, put back if it
  returns null; `restoreLensOffer` its state; `removeLensOffer` (forget) leaves the mark; `deleteUserTheme` (Let it go) writes a
  newer 'kept' mark, so an older 'later' under it can never bring the lens back after the reader let it go.
- Room Undo of Not this: unmark, remove the offer.
- Keep twice: a card with a kept lens already is not kept again; the theme id is fixed (its pending delete cleared).

### R3. The merge (js/integrations.js)
- Marks join on each reading both sides hold (b, then c), before `lensReadingsKeep`, which is unchanged.
- An offer that carries `deep` and is in the pending-delete list is still taken from the cloud when the joined mark says later or
  declined, unless a kept lens stands for it; its pending delete is then cleared.
- `lensDeepSettle(uid)` runs only when offers AND themes have loaded, after whichever load comes second, for every kept reading
  that passes the shape check:
  a. a kept lens stands: any offer for that card is removed (so it shows once), `deep` is given to a lens an older app kept,
     nothing is made, the kept lens is untouched otherwise;
  b/c. no kept lens: offer and mark differ: the newer of `offer.decidedAt` and `mark.at` moves the other; a mark missing beside a
     decided offer is written from it; mark later with no offer: the offer is made again from the reading's own records (books by
     the reading's ids that are in the reader's shelf list; `decidedAt` = the mark's); mark declined or kept with no offer: nothing.
- Pending-sync local offers survive the REPLACE exactly as today.

### R4. The quick read
`lensRunGeneration` returns false for a reader with cards and re-checks before it writes offers from a request in flight. The
reader's own taps (`lxReadOffer` from a set-aside quick lens, `lxAskToRead`) are untouched (ruled). An OPEN quick offer is not
drawn, so it asks for nothing.

### R5. The rest
As in the red-team section above (B5, B6, F5 to F9, N3 to N6) and P1, P2, P6, P7. Which cards draw never depends on decisions or marks.
Each of B4, B5, B6 has its own check in y3 with a broken copy caught.

## Known limits
- **An Undo can be lost.** If another of the reader's devices loads the "Not this" inside the 10 seconds, or the Undo never reaches
  the cloud, the lens comes back as "Not this". This follows from rule b: a decided lens always beats an undecided one.
- **A tab left open for a long time can erase another device's marks.** Its save writes the whole document as that tab last saw it.
  The device that made the marks puts them back the next time it signs in. This is the same weakness as D1c (a stale tab's
  whole-document save), and D1c's fix is the one that closes it.

## fix-red-team, second pass (23 Dec 2026): no new BLOCK, 8 fixes, 6 notes. Taken into the plan as follows.
- X1 settle copies dates between mark and offer, never stamps new ones; the live writers set `decidedAt` = the mark's `at`.
- X2 a remade offer takes all the lens's reading ids, unfiltered (drawing skips a missing book).
- X3 a newer 'kept' mark with an offer and no kept lens (let go) removes the offer; 'kept' is never written into `offer.state`.
- X4 the pending-delete exception holds only when the cloud offer's `decidedAt` is newer than this device's own mark before the
  join (or it had none), so "Let her forget this" stays forgotten.
- X5 the hand-off to the room stands at the top of `renderLensesPage` itself, so every caller, a late toast's Undo too, gets it.
- X6 in the themes merge a pending delete does not hide a deep lens whose `keptAt` is at or after this device's mark for the card
  (a let-go writes a later mark than `keptAt`). The fixed id is passed into `createUserTheme`.
- X7 the old-app match is hersName = the card's name and `keptAt` at or after the reading's date; `sameLens` only with no `keptAt`.
- X8 a hole in ruling 2 that is not Y3's: see Known limits, third line. For Preston at the gate.
- Notes: settle runs from the themes branches found and absent and from the offers load, for the uid signed in now; the room checks
  the uid before every write; "undecided" also means no kept lens; the closing count counts kept lenses; a held Enter is ignored.

## Known limits, continued
- **A long-open tab can also drop a lens kept on another device**, not only its mark: its save of the kept lenses writes the whole
  document as that tab last saw it (D1c again, as it is today for every kept lens).
- A device still on v3.360 that keeps and lets go of a set-aside deep lens, or refuses and forgets it, before any newer app has
  signed in, can see it come back as set aside.

# The build (23 Dec 2026)

## What was built
- **Step 3** writes `x`, Yumi's own explanation, 3 to 5 sentences. The code check drops a lens whose x is missing, short, long, over
  600 characters, holds a quotation mark or a reader-claim phrase. x is on the kept reading and in the #deepread text.
- **The apostrophe (Issues #61).** One straight after s, x or z is a possessive, in tie, q and x. A quoted phrase still fails.
- **The cards and the sky room** (`#lenses/sky`), the Lenses page's "Your lenses are ready." and the set-aside card.
- **After.** A kept lens carries `deep`: x, q, the tie and what it rests on, in its own field, which a talk never rewrites. Its page and its
  sheet show the fold "What this rests on" (with "What Yumi first wrote" once "Her reading" has changed) and neither false line.
- **The quick offers** are hidden, and the automatic quick read makes no request, for a reader whose newest reading draws cards.
- **The merge** in the ruled order a, b, c (`js/state.js`, block "Y3 (v3.361)").

## fix-red-team on the finished build: 1 block, 3 fixes, 4 notes. All taken but one half of a note.
- BLOCK: at computer width the Undo bar lay over the next card's title and Done. Fixed: it has its own row above the title from 760 px
  (y3 stage L presses both at 1360 by 720).
- FIX: the settle could copy what a card rests on before the shelf or the notebook had loaded, and save it without its ideas and
  notes. It now copies nothing until both are in, and their loads call it again (y3 stage N, broken copy caught).
- FIX: two readings with a lens of one name: an older app's kept lens went to the older reading. The newest goes first (N, caught).
- FIX: "Let her forget this" promised a deep lens would be offered again. It says "Forgotten." and the line "Forgetting lets her."
  is left off while a deep lens is in the list. Quick offers keep both sentences.
- NOTE: a pending delete whose reading is no longer held here now stands. Not given a rig case (it needs five newer readings and an
  unlanded save).
- NOTE: missing checks written (stage N, and Undo at computer width). "Let go on one, kept again on the other" still sets the later
  date by hand: no reader's tap in the app can make it on one clock inside a test.
- NOTES: BOARD.md has its entry; this section holds the results.

## Found by the rig, fixed before the red-team
- **The documents can arrive before the page's scripts are all in** (`deep-read.js` loads after `integrations.js`). The settle then found no
  readings and never ran again, so two devices disagreed. It now waits for the last script (stage M has the case).
- At 320 by 568 the explanation's second line was cut by the foot. The label is one line there and the card stands 20 px higher.

## Suites, before and after
"Before" is main 3badb17 run here on 23 Dec 2026 where it says measured, else the suite's own record.

| suite | before | after |
|---|---|---|
| y3 (new) | 3badb17: 7 / 57, then STOPPED in E (measured) | 131 / 131 |
| y1a | 66 / 66 (measured) | 66 / 66 |
| y1b | 78 / 78 (measured) | 78 / 78 |
| y2a | 61 / 61 (file not edited) | 61 / 61 |
| y2b | 72 / 72 (measured) | 73 / 73 |
| d1a | 82 / 82 (file not edited) | 82 / 82 |
| look-1a | 355 / 355 (file not edited) | 355 / 355 |
| look-1b | 405 / 405 (file not edited) | 405 / 405 |
| r3, b3, capture-circle | 33, 270, 259 (files not edited) | 33, 270, 259 |
| phone-gate | 35 / 35 | 35 / 35, 0 new, 0 GONE |

**The full checks, once, on the staged build (23 Dec 2026):** `CHECKS: 56 of 56 passed, 0 failed`

## Existing checks and fixtures edited, and why
- `scenarios/y1a.js`: step 3's length, 5,560 to 5,940. The text it is compared with changed by ruling.
- `fixtures/y1/y1-yumi-instructions.md`: the four ruled changes in step 3, and a dated amendment.
- `fixtures/y1/y1b-fixtures.js`, `fixtures/y2b/y2b-fixtures.js`: the made-up lenses gain an x (113 and 599 characters), else every one would be dropped.
- `scenarios/y2b.js`: what is sent is still compared with v3.356's hash, unchanged. Y3's four changes are undone first, and a new check says
  each is there exactly once.
- `scenarios/phone-gate.js`: a new state, "Sky room", measured at half height and again with the whole card and its fold open.
- `tools/checks.ps1` and `tools/kit-test`: not touched.
- `phone-gate/known.json`: ONE line added, by ruling 1: `{"check":"layer","room":"Lenses","state":"Sky room","thing":"div.kit-card"}`.

## Cost (condition 10)
- **The basis of $1.30 to $2.50:** it is not a measurement. It is the sentence on the #deepread page, written in Y1b for a shelf of **220 books**: about
  11 requests at $4 a million tokens in and $20 out (`js/deep-read.js` DEEP_READ_PRICE_IN, _OUT), with every description near its cap.
  Preston's two runs, 98 cents and $1.11, were on **144 books**. Input and steps 1 and 2 grow with the shelf, so 220 books at his rate is
  about $1.50 to $1.70. The two agree; his are the ones to use for his shelf.
- **x's added cost on that shelf (an estimate, not measured):** in, 380 more characters, about 115 tokens, 0.05 cents. Out, x is at most 600
  characters, about 180 tokens at 3.3 characters a token; for 8 lenses at most 1,450 tokens, 2.9 cents; at 400 characters each, 2 cents. So about 2 to 3 cents
  on $1.00 to $1.11, more if the model also thinks longer. It depends on the number of lenses, not of books.

## Known limits, continued (the build)
- A delete of an offer made offline leaves the cloud at this device's next save, not at sign-in (true of every offer today).
- A reading held by a device on v3.360 has no x and draws no cards there; that app shows its own page.
- An older app's (v3.360) Undo of "Not this" puts its offer back but writes no mark. If a newer app signed in within those 10 seconds the
  lens comes back as "Not this": the first Known limit again (read in the code by the reviewer, not reproduced).

## praxis-reviewer on the staged build: PASS, cleared to commit
Two findings, neither blocking: two function names in R2 were out of date (corrected), and the older app's Undo above. It ran y3 131,
y1a 66, y1b 78 and y2b 73 itself, all clean.

## What no rig shows
The model's own x (no model was called: whether Opus writes three to five sentences without a quotation mark is known only from a real
read). Safari's drawing, a real finger's pull, VoiceOver, the installed app, two real phones over the real cloud, and whether the room
feels right. A reading made before this build has no x, so Preston sees cards only after a new deep read on v3.361.

Pictures (23 Dec 2026, taken after the last change to a served file): `C:\Users\pallen\Downloads\y3-shots`. Not committed.

## FINAL-PASS
```
FINAL-PASS — Y3 @ 3badb17 → praxis-v3.361
FILES: 21 (BETA, BOARD, components.css, 3 docs, 4 js, sw.js, 10 under tools/rig)
PROOF 1 clobber-prevented: kept on one, refused on a stale one: kept, once, both ways round     PASS (y3 M)
PROOF 2 no-stranding: found / absent / late scripts / books or notebook not in yet              PASS (y3 M, N)
PROOF 3 control: a reader without cards sees today's page, offer and request                     PASS (y3 C, Q)
PROOF 4 reload, sign-in merge, Undo, Done, Escape, Back against the saved document               PASS (y3 E, F, M)
BYTES (LF): components.css +6710 · deep-read.js +1844 · integrations.js +2254 · state.js +17631 · views.js +19646 · sw.js +0
PARSE: every script OK
LOCKED: hand.js 4000e9cc unchanged · lumen-amber.css 631bc2aa unchanged
RED-TEAM (§9): plan twice, build once; every block and fix taken · REVIEWER: PASS
RESIDUALS: the Known limits above; persistence on the real cloud unverified (the rig is a fake cloud)
```

## Push record (23 Dec 2026)
Pushed on Preston's word. main moved ca82e2c to 2b2f34b by tools/promote.ps1, never forced; GitHub run #57 green, 57 of 57. Netlify production
deploy of 2b2f34b published 23 Dec 2026 21:37 UTC; the live sw.js read as praxis-v3.361. Preston's deep read and phone walk done 23 Dec;
the second-device check is still open.
