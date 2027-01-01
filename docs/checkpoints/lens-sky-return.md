# The lens sky you can return to (Issues #123, praxis-v3.366)

25 Dec 2026. Branch `build/lens-sky-return`, cut from origin/main `31b1632`. Lane: small, not look-only (no change to what is saved,
its shape or the merge; two decision buttons move to a new path). Protocol docs found: CLAUDE.md, PROTOCOL.md (v1.4),
docs/FIX-PROTOCOL.md (v1.4), BETA.md, .claude/agents/fix-red-team.md, praxis-reviewer.md. Missing: none.

## The fault (reproduced on 31b1632)
With every lens answered, `#lenses/sky` lands on `#lenses` (js/views.js:32102: nothing "waiting", and Later counts as an answer). A tap on a
Later row opens a card over the page with Keep it and Not this only (:30562, dcAsideCard :32066).

## Rulings (Preston, 25 Dec 2026, all at A)
Earlier: the door is a row on the Lenses page AND a tap on any Later lens; only Later lenses come up as cards; the buttons are Keep it, Later, Not this.
1. Later lenses from the older quick read come in too once their reading is written; readers with no deep reading get the row and the sky.
   Opening the sky, the row or a card never starts a model call.
2. The tapped lens opens first as "Lens 1 of N"; the others follow.
3. The row does not show while "Your lenses are ready." is on the page.
4. Later on a lens already in Later writes nothing; its date stays.
5. The ring layout on return visits only. hand.js untouched.
6. Words as written: "See your Later lenses in the sky" / "N lenses waiting in Later" ("1 lens waiting in Later"); end card "One more lens is
   yours." ("Two more lenses are yours."), "They are still in Later." ("It is still in Later."), "Nothing kept this time."
   The forms for one and two ("1 lens waiting in Later", "It is still in Later.", "Two more lenses are yours.") are the builder's; Preston approved them on 25 Dec (below).
7. The chat reads the diff, after fix-red-team and praxis-reviewer.

**After the build (Preston, 25 Dec 2026):**
- GitHub's time limit (Issues #126): A. The checks job's limit goes from 60 to 90 minutes, one line in `.github/workflows/checks.yml`; promote runs with
  `-FinishMinutes 90`, the script unedited.
- The builder's unruled choices are approved as built: the extra wordings ("1 lens waiting in Later", "It is still in Later.", "Two more lenses are yours."
  and the figures past five), the lens being decided drawn at full strength, the flower's button kept at 44px, and Back re-entering the sky while a lens is
  in Later.

## Plan (all in js/views.js unless named)
- `dcBackList(uid)`: the Later offers a return visit can show: the yes given, five books, state 'later', reading written (`!lensOfferUnread`).
- `dcWant` { uid, id }: which lens was tapped ('' from the row). Set by `dcGoBack`, read once by `renderSkyRoom`, cleared by `dcLeave` (any other route).
- `renderSkyRoom`: with no room open, a tap (`dcWant`) or nothing waiting starts a RETURN VISIT over `dcBackList` (tapped first, ids taken once);
  something waiting and no tap is a first arrival, as today; neither goes to `#lenses`. `R.back` = { ids, at, kept } or null.
- `dcOpen`'s card-building half is hoisted into `dcShow(R, c, n, of, act)`, called by the first arrival (dcOpen) and the return visit (dcBackDraw). One card.
- `dcBackAct`: Keep it = `takeUpLensOffer`, Not this = `lensOfferNotThis` (the two calls lensDeepDecide itself ends in), Later = no write. Then the next id
  still in Later. Its Undo is `undoLensOfferNotThis`, back to Later (never to "undecided").
- Done, Escape, Back and a pull write nothing on a return visit (`dcDone` returns at once).
- `dcSky`: the lens being decided is drawn once, in place, in its stored colour; `auto: !R.back` gives the ring on a return visit only.
- `dcEnd`: on a return visit the title speaks of this visit. `dcFoot`: no dots past twelve (a first arrival has five at most).
- A quick-read lens: label "Set aside for later" (its sheet's own words), her whole reading, no "What this rests on".
- The Lenses page: the row after Yumi's line and above Later. A Later row opens the sky, or, for a lens whose reading is not written, today's sheet.
- `dcAsideCard` and the `.dc-aside` styles have no caller left and go.
- No edit: state.js, integrations.js, talk.js, hand.js, lumen-amber.css, marks.js, known.json. sw.js: the version line.

## fix-red-team on the plan (25 Dec, before the build): nothing blocks. What was done with each finding
1. Return visits are told apart first, before any test on the deep reading (`R.back`). Done.
2. Every write asks again that the lens is still in Later (`dcBackOffer`), the yes and the five books too. Done; suite lens-return-more, R.
3. A lens not yet read is not drawn in a return visit's sky. Done.
4. The end card past five: "6 more lenses are yours." in figures. NOT in the approved words; named to Preston.
5. The browser's own Back after leaving: a return visit while a lens is in Later (told to Preston in the recon report). With a new lens waiting it is a first
   arrival, as on main. Kept, tested.
6. `dcWant` is read before the room can clear it. Done.
7. The suites and the CSS that named `dcAsideCard`: y3, card-title, lost-send, components.css. Done.
8. The ring is measured over a full turn, short screens too. Done.
9. RESIDUAL, there before this build: an offline save sends the whole offers document. A deep lens is protected by its mark (suite lens-return-sync-laptop,
   "more"). A QUICK-read lens has no mark. Decided on the laptop while the phone, offline, saves any other lens decision, it can come back as Later: a refused
   one, and by reading the code a kept one too, where Keep it again would make a second kept lens (not reproduced). On a return visit Later saves nothing, so
   it cannot start this; a first arrival's Later still saves, as before.

## What a Later lens with no reading does
It is not counted in the row and not drawn in the return visit's sky. A tap on its row opens the sheet it opens today, and that sheet asks Yumi for the reading
when it opens, as it does on main (`lxLaterSheet`). That is the one model call near this change, and it is unchanged. Once written, the lens joins the sky.

## Changed while building
- The ring draws the flower at 36px at 320 wide with seven or more lenses; the phone gate caught its button under 44. `.dc-room.dc-back .sky .core` keeps the
  button at 44 with the drawing centred (measured). known.json untouched.
- At 320 by 568 with eight or more lenses the small name under the lens being decided slips behind the card for about a fifth of the turn; the lens itself
  never does, and the card carries the name.

- The lens its card is about is drawn full on a return visit (`.dc-back .orb.deciding`); drawn faint, as on a first arrival, it could not be told from the
  others set aside. Not in the rulings; named to Preston.

## fix-red-team and praxis-reviewer on the finished diff (25 Dec)
fix-red-team: no BLOCK, 5 to fix, 6 small. praxis-reviewer: HOLD on two README claims. All fixed: the two suites never run on 31b1632 were run, broken copies
counted right, the "at once" row switches motion on before the room is entered and has a copy, the no-model row presses the row and pages to the end, Back and a
pull are in the no-write row, a kept lens's leftover offer is not asked again (`dcBackOk`), comments made true. Left as they are, small:
- The sync proofs fail on 31b1632 because its sky cannot be entered; what shows the protection is the broken copy whose Later writes.
- Leaving the sky opens the Lenses page at its top, as leaving a first arrival does; the old card over the page kept the place.
- After an account switch with a card open, a tap on it can open the new account's return visit. Nothing is written.
- Computer widths were not measured for a lens behind the centred card (the ruling names 320 and 390).
- A Later row for a deep lens already kept whose offer is left over opens the old sheet, whose Not this still writes a refused mark. As on main; the
  offer goes at the next load.
Second pass: fix-red-team no BLOCK, praxis-reviewer PASS, on condition of the one full run below.

## Rig evidence (25 Dec 2026), each new suite on this build and on 31b1632
| Suite | This build | 31b1632 |
|---|---|---|
| lens-return | 30 / 30 | 3 / 30 |
| lens-return-more | 26 / 26 | 8 / 26 |
| lens-return-sync-phone, -laptop | 5 / 5 each | 2 / 5 each |
| lens-return-sky-evening, -day | 22 / 22 each | 1 / 22 each |
| y3, card-title, lost-send (edited) | 131 / 131, 21 / 21, 69 / 69 | |
| phone-gate (two visits added) | 35 / 35, 0 new | |
Broken copies caught: the way in emptied, a Later that writes (twice: alone, and across two devices), a way in that waits for the orb, a tap that asks for a reading, a first arrival given the
ring, a write that does not ask again, a sky with rows. Nobody has seen it on a phone.

## The full checks
- First full run: 79 of 80. y3's "reduced motion: the card is simply there" read 844, not 404. The first fix (wait for two drawn frames, in 2114d75) took the
  cause to be a frame not yet drawn. It did not solve it: the same check failed on GitHub (run #67). Which cause this first 844 had was never shown. See "Run #67" below.
- Second full run, on the finished app files and suites: `CHECKS: 80 of 80 passed, 0 failed`. Before the commit 2114d75 only docs and the time-limit line changed after it. The y3 fix below
  changes tools/rig/scenarios/y3.js since: the full 80 have not run on it here, and run on GitHub at the push (Preston's brief, 26 Dec).
- The time limit: Checks run #65 (74 checks) took 57 min 15 s; the job on GitHub is stopped at 60 (`.github/workflows/checks.yml`). The six new suites took
  5.2 minutes here. This build would probably be stopped by the limit. Ruled on 25 Dec (above).

## Run #67 and the y3 check (26 Dec 2026; tests and docs only, on top of 2114d75)
Checks run #67 on 2114d75: `CHECKS: 79 of 80 passed, 1 failed -- failed: rig y3`, 62 min 19 s. The failing line: "L reduced motion: the card is simply there, with
no orb first and no rise", 844 where 404 was wanted. Main was not moved (31b1632).

**The cause seen here: the check read the wrong card.** A card that is closing stays on the page, under the screen (844 here), for its 480 ms (`KIT_GO_MS`). The suite left the sky,
waited 350 ms and entered it again; `querySelector('.kit-card')` then found the leaving card first, while the new card stood at 404. No trial showed a fault in the app.
Throwaway trials (stages S and L of y3 alone, with prints), the check as in 2114d75:

| Trial | The reading | What was on the page |
|---|---|---|
| A, the old card kept 3000 ms | 844 | the old card at 844 (`kit-going kit-out`), the new one at 404 with no movement left |
| B, `requestAnimationFrame` held back | 404 | the wait ran out in silence, then measured |
| B, the page's frame moved out of the window, so no frame is drawn | 844 | the new card alone, its movement still pending |
| C, the new card's movement paused | 844 | the new card alone, 0.01 ms, paused |
| Nothing forced, one run at a time, 6 runs | 844 in 5, 404 in 1 | in the 5 the old card was still there, read 452 to 472 ms after leaving; in the 1 it was gone, read at 520 |
| Nothing forced, four to six runs at once, 6 runs | 404 in 6 | the old card gone, read 629 to 863 ms after leaving: a busy machine hides the fault |
| The NEW check, nothing forced, one run at a time, 5 runs | 404 in 5 | the old card still there at 844 in all 5, read 430 to 476 ms after leaving |

So A is seen unforced here; B and C give 844 only when forced. On GitHub the cause is NOT proven: run #67's log does not say which card was read, and A, B and C all give
its reading. If no frame was drawn there, the new check fails there again, and its words will say so.

**The check now** reads the new card only (`.kit-card:not(.kit-going)`), asks that every movement of that card and its two drawn layers takes under 1 ms, waits for the
movement to end without forcing it, and fails in words, measuring nothing, when no frame is drawn or the movement has not ended in 5 seconds. Still 404.
With A forced it passes. B (both ways): "no frame was drawn in 5 seconds". C: "the movement never ended". A real 0.48 s rise: fails, naming the movement. An orb first: fails,
"no new card at once"; with an old card still leaving, the old check's half on that ("is there a card") passed on the old card.
No other reading in y3.js can meet a closing card: the other bare `.kit-card` readings are taken with one card only, or ask that no card is left.
Not seen by the check, before or now: a movement of something inside the card, or of what holds it.

y3 in full on this fix: 131 / 131 in 5 runs alone and in 7 beside other runs (in two of the 7 only the other y3 was still running at this check). Beside them: phone-gate
35 / 35 twice, lens-return 30 / 30, lens-return-more 26 / 26, lost-send 69 / 69, card-title 21 / 21, y4-read 57 / 57. Parse, self checks and the motion guard: 27 of 27.
fix-red-team: no BLOCK. praxis-reviewer: HOLD on this file's wording (the cause claimed too widely, one stale line), the test passed; corrected here.

## Pushed (26 Dec 2026)

Figures from Preston's brief of 31 Dec, not read again here. Checks run #68 green, 80 of 80. main moved 31b1632 to 7f46df7. Netlify published it on 26 Dec at 21:37 UTC as praxis-v3.366.
