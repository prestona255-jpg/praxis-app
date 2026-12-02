# FIX ROUND A — Stage 0 recon (2 Dec 2026)

Model: Opus 5.5, default effort; gate agents (praxis-reviewer, fix-red-team) on Sonnet, lifted by the brief. Branch
`build/fix-a` from origin/main 413442a; praxis-v3.350. Nothing in the app is edited. Protocol docs found: CLAUDE.md,
BETA.md, PROTOCOL.md, docs/FIX-PROTOCOL.md (v1.4), .claude/agents (7 files). Missing: none.

## Anchors
1. #39 book page top: `.lx.ol.bk4 .bk4-head{...background:var(--card-2)...border-radius:0 0 28px 28px}`
   (components.css:18341); Day: `color-mix(in srgb,var(--gold) 22%,var(--card-2))` (18389, and 18391 for auto). Built
   in `renderBookDetail` (views.js:15423). The page under it is `.lx.lx-page{background:var(--page)}` (17583).
   Day has the same block, tinted yellow. Measured at 390: Night head rgb(70,50,31) on page rgb(31,20,12); Day head
   ~rgb(240,222,182) on page rgb(251,248,241).
2. #31 Find a book pull: the kit's pull is `kitPull(el, top, body, api)` (views.js:29812). Find a book builds its top
   with `kitCardTop` in `r2BuildPanel` (views.js:2916) and never calls `kitPull`; the kit's own comment
   (views.js:29692-29693) cites ruling D11, "no pull down and no rise". `kitPull` checks only `kitWide()`, so it needs
   one guard to act only while the panel is a sheet (`r2SheetOn`), not inline on a first shelf.
3. #38 Remove words: `bk4RemoveWords` (views.js:15805), used by `bk4AskRemove` (15843). `deleteBook` (views.js:10107)
   steps: 1 index, 2 the record, 3 arcs, 4 sub-theory book evidence, 5 note filing (notes kept), 6 lenses,
   7 the artifact. See the ruling needed below.
4. #35 keyboard: `kitKeys` (views.js:29727) handles Escape only (pop-up, else the top card); no Tab handling. The arc and
   sub-theory pickers are inline panels in the Details card (`openBookArcPicker` 21599, `openBookSendToSubTheory`
   21884, hosts made at 15756/15759), so today Escape over a picker closes the whole card.
5. #36 tap through: `.kit-layer.kit-going,.kit-card.kit-going{pointer-events:none}` (components.css:18548). A card on
   its way out (480 ms on a phone, `KIT_GO_MS`) takes no tap, so a tap goes through its fading scrim to the page.
6. #27 the two places (as b2-focus-fix.md:83-87 names them): the Manage sheet's close button focused as the sheet
   opens (`openManageSheet`, views.js:6584-6596; the sheet's visibility at components.css:18089-18090), and the planet
   panel's close button focused as the panel opens (`_pfOpenPanel`, views.js:26044-26050; components.css:15386-15387).

## Fix 1 screenshots (390, dpr 2; not in the commit)
C:\Users\pallen\Downloads\fix-a-night-before.png, fix-a-night-after.png, fix-a-day-before.png, fix-a-day-after.png.
"After" is the change fix 1 would make (the head on the page colour, no rounded corners), put in as a style at capture
time; no file changed. Taken 2 Dec 08:17-08:18 with `.claude/rig/captures/fix-a/fix-a-run.ps1` (untracked).

## Fix 6: the two places, not the app-wide rule
The cause is the app-wide reduced-motion rule (components.css:17438, L1.2b): with reduced motion on, every property,
visibility included, transitions over 0.01 ms, so an element un-hidden and focused in the same instant is still hidden
and refuses the focus. Fixing it once would mean changing L1.2b, a ruled rule that reaches every element in every room;
in CSS the only way to take visibility out of it is to set `transition-property`, which would override each element's
own list. Fixing the two places (focus once the part is drawn, the kit's own rule) is contained and testable.

## Bigger than it looks
- Fix 2 lifts ruling D11 for Find a book; the kit comment and the B3 record say "no pull down" and change with it.
- Fix 4 needs one small option on the kit card (an Escape step for whatever sits on top inside it, here the pickers).
  Not a new kit piece. Find a book's sheet is not a kit card (role search, not in the kit's list) and is not covered.
- Fix 5: the small pop-up's 200 ms fade has the same gap. Not in the brief; noted for the next block, not built.
- The app bar ("praxis", Search) still sits above the book page at 390, unlike the Shelf. Fix 1 as read here drops only
  the block under it; the bar stays.

## Fix 3: stopped on this item, a ruling is needed
`deleteBook` step 2 deletes the book record, and with it reader data the six sentences do not name: the rating, the
finished date, "This moved me", the reading status, and the category the reader pinned (`book.rating`, `dateRead`,
`movedMe`, `status`, `categoryOverride`). The values (`valueMarks`) are named by sentence 3. Nothing else is deleted
that the sentences leave out: arcs, lenses, sub-theory evidence (with its quote and note) and the artifact each have a
sentence, and notes are kept.
