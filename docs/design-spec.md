# Praxis — Design Spec (code-true)

**Source of truth:** `docs/mockups/praxis-umbrel-full-app-medium.html` (the medium-honey
mockup) for all page chrome, type, color, and the **home constellation embed**;
`praxis-constellation-hybrid-v2.pdf` (comp-v2) for the **Arcs full constellation**
behaviors (Layers, dots, faint links, legend, motion).

Every value below was read out of the mockup's literal CSS. Screenshots were a visual
cross-check only. When the live app disagrees with a value here, **the live app is the
drift** — conform live toward this doc, not the reverse.

Provenance tags used below:
- `[mockup]` — read directly from the mockup HTML/CSS. Canonical.
- `[comp-v2]` — from the comp-v2 PDF (Arcs full view). Canonical for that surface.
- `[live-impl]` — value the mockup does **not** specify (e.g. the treatment overlay
  system), carried from the current shipped renderer because there's no mockup source.
  Flagged so you know its origin.
- `[reconcile]` — a known live↔mockup divergence to fix during conformance.

---

## Two decisions (settled)

1. **Silhouette = circle, everywhere.** The mockup *code* literally renders hex and
   diamond marks (`.mk.hex` / `.mk.dia`, home lines 115–116, Arcs lines 170–171), but
   those are a superseded older decision. Settled call: **circle-only.** The 14
   treatments × 16 hues give 224 stable, glance-distinct combos — uniqueness rides on
   **treatment × color**, not shape. "Keep the shapes" means keep the *treatments*. This
   is the one place the spec deliberately overrides the mockup code.

2. **Mockup token values are canonical — mockup wins on conflict.** The mockup defines
   its own values (e.g. `--gold:#a8741a`); prior recon recorded live theme.css using
   *different* ones (e.g. live `--gold:#d4972a`, live ground `#FAEEDA`). This doc records
   the **mockup's** values as canonical (it's the only artifact with literal values, and
   Phase 1 reconstructed *to* it). **Scope guardrail:** conformance fixes *conflicts*
   (same visual role, different value → mockup wins). Live has tokens the mockup never
   addresses (the register system, ~109 extra) — those are **out of scope, not drift**;
   do not delete them. Claude Code reads live theme.css and reconciles only the
   conflicts, stage by stage. I did **not** reproduce live values from memory here —
   that would re-introduce the prose-fidelity leak this whole exercise kills.

---

## Lettering and shapes (LOOK-1a, ruled by Preston 4 Dec 2026; limits of 17 Dec) — governs

These rules lead every type, italic and corner line below them: where a line in Part A, B or C names
Fraunces, Cormorant, DM Mono, a serif, an italic or an older radius, this section wins. Every room build
from LOOK-1a on follows them. The values live in `assets/theme.css` (the roles, `--type-scale`, `--lk-*`,
`--r-*`, `--earth-*`) and the LOOK-1a block in `assets/components.css` (after the B3 block; the R2 block keeps the file's end). The sky's
and the sheets' corners are set in their own rules.

- **L1 One typeface.** The display, serif and mono roles (`--font-display`, `--font-serif`, `--font-mono`)
  all resolve to `"DM Sans", -apple-system, sans-serif`. No rule names another face. The Fraunces and DM
  Mono files and their `@font-face` lines stay in the repo, unused.
- **L2 The real bold.** DM Sans ships at 400, 500, 600 and 700 (latin, normal, self-hosted, OFL, precached
  by `sw.js`). A 700 is the real face, never synthesised.
- **L3 Italics mean Yumi is speaking, and nothing else is italic** (ruled 17 Dec, widening L3's one
  exception). Italic stays only on Yumi's own words: her line on Home (`.home-ydock-text em`), her
  whisper (`.lum-yumi p`), the arc whisper (`.arcfield-whisper-text`), her replies in her panel
  (`.yumi-msg-yumi`), her first-run lines (`.ij-yumi-line`, `.ij-dock-words`), Home's lines in her voice
  (`.home-yumi-text`), her question on a lens (`.lx-yq em`, `.ol-q em`), her clause for a book in a lens
  (`.lx-clause p`, `.ol-spoken .ol-c`), her lines on the Lenses band (`.lx-ystate p`) and the arc voice's
  fallback line. A label about her, a status line and a placeholder are upright. Her long reading on a lens page
  ("Her reading", `.ol-passage`) stays upright (LOOK-1b, E8, ruled 19 Dec).
  **Widened again 17 Dec (the fix round): italics mean Yumi is speaking, or the reader's own emphasis in their
  own writing; nothing else is italic.** An `em` or `i` the reader made, inside their own text, is italic where
  that text is drawn: a note's body on its page (`.note-body`), in the Notebook's list
  (`.notebook.lum-amber-deep .notebook-entry-body em, i`) and the writing canvas (`.wc-input em`; an `i`
  there keeps the browser's italic). The reader's words themselves are upright; app copy around them stays
  upright. The Capture field is a plain text box and draws no emphasis.
  Italics are removed where they are set, never by one blanket rule. The locked `lumen-amber.css` keeps its
  bytes: its `.lum-h-em` and `.lum-quote` are set upright in `components.css`.
- **L4 The size ladder (phone, under 760 px).** The Home greeting 36px, 700, -.025em, line-height 1.06.
  Page titles (an `h1`, the Notebook title, the Search and category names) 32px, 700, -.022em. The book
  page's title 25px, 700, -.02em, line-height 1.12, the 120-character title too. Section titles and shelf
  names 20px, 600, -.012em. Small labels (eyebrows, leaf tags) 11px, 600, .07em. The Home date 13px, 500,
  .02em. Lens names on the sky 13px, 600, each in a box as wide as its words need up to 200px (the side names 104px), and
  **cut at two lines, ending in an ellipsis** (ruled 17 Dec, the fix round): a name that fits in two lines shows whole; the cut
  is visual only (the words stay in the page and name the lens's button; the lens's own page shows the name in full), at every
  width and mood. On a phone (390, 320) no lens name on Home meets the greeting; at 1360 one two-line name can still touch
  it by 3px at a few angles of the sky's turn (reported, not ruled). Tab bar labels 600. The wordmark 700, -.02em. At the computer
  width the weights and the face change; every size there keeps its value (ruled 17 Dec).
- **L5 Corners.** `--r-card` 14px, `--r-sky` 20px, `--r-sheet` 18px, `--r-field` 12px. `--r-chip` (12px)
  goes on the things the ruling names: chips, pills that are buttons or filters, the Notebook tabs, the
  search fields and the small text buttons on Shelf, Book and Home. Round things stay round (ruled 17 Dec):
  switches and their knobs, dots, avatars, Yumi's flower, round icon buttons (the three dots, the gold
  plus) and progress tracks. `--radius-pill` and `--lum-r-pill` keep their values app-wide. The sky's rounded corners
  (Home's on a phone, You's, a lens's band) take `--r-sky`; every sheet (the kit card and its floating panel from
  760, Capture, the lens sheet) takes `--r-sheet` (the kit card was 28px from B3, 30 Nov).
- **L6 Home.** Yumi's row and "Where you left off" sit on `--page-2` with a 1px `--line` outline and
  `--ink` lettering, in both moods, with the card corner. No dark or tan block.
  **Corrected by LOOK-1b (19 Dec, W4):** on the phone's Home the live L6 element is `.r1-feat` ("Where you left
  off"). `.home-ydock` is not on Home. The row "Yumi has an offer for you · Lenses" is the sky's own `.door` row,
  part of the sky, and L6 does not govern it.
- **L7 Shelf.** The ledge under each row of books is a 3px line in that shelf's colour, its earth tone by
  shelf order (L8's five, repeating), with no shadow.
- **L8 Stand-in covers only** (a book with no cover image): five earth tones by shelf order, repeating,
  `--earth-1` to `--earth-5` (#C98B5E, #A9A66E, #C7A27A, #8FA98A, #B98A84), lettering `--on-gold`
  (#2B1B10), in both moods. A real cover is never tinted.
- **L9 Notebook.** The instruction paragraph and the "Structurally private" label above the tabs are not
  shown (ruled 4 Dec).
- **L10 You.** The name shows in full and may wrap. "preview as visitor" and the tap hint are not shown
  for the beta (ruled 4 Dec). The stats line is `--ink` at 14px.
- **L12 Ready to scale.** Every L4 size, and the base reading size (`body`, the browser's 16px), is written
  through ONE scale value, `--type-scale` (1, set nowhere else): `--lk-greet`, `--lk-title`, `--lk-book`,
  `--lk-section`, `--lk-label`, `--lk-date`, `--lk-lens`, `--lk-base`. At 1 each is its L4 figure. A later
  build (the text-size switch) changes that one value. Text fields stay at 16px or more at 1. The text-size build
  comes after Y4 (ruled 19 Dec 2026); it is not LOOK-1b's.

## Evening and the sky (LOOK-1b, ruled by Preston 4 Dec 2026; amended 19 Dec) — governs

These rules lead every colour, mood and sky line below them. Where a line names Night, a brown foot or a sky
that ends in blue, this section wins. The values live in `assets/theme.css` (§1 `:root`, §2 Evening) and the
LOOK-1b block in `assets/components.css` (after the LOOK-1a block; the R2 block keeps the file's end).

**Amended by LOOK-1c (ruled 21 and 22 Dec 2026):** under its sky, Evening's page is the dark brown the old Night had. E2
and E7 below carry it; the sky and the foot (E3) are untouched, the band (E4) loses its lightest stop, and Day is untouched.

- **E1 Day.** Day's colours do not change, except the foot (E3).
- **E2 Evening replaces Night** (list as amended by LOOK-1c). Evening is every Day value except its own list: `--page`
  #1F140C, `--page-2` #33241A, `--page-3` #46321F; the lettering `--ink` #FBF4E6, `--ink-2` #CDBBA5, `--ink-3` #BFAB94;
  `--line` white at .14; `--gold-ink` #E3B88A; `--sky` (Yumi's panel and the dark fills, not the sky picture) #1C120A;
  the light on things (`--hi`, `--card-hi`, the grain), the Bloom (`--bl-*`), `--shadow-float`, `--scrim`;
  `color-scheme: dark`; and the sky's own: `--sky-blue` #0A1730, the foot (E3) and the band's fade (E4). It is built by
  inheritance: `:root` holds Day's values and `html:not([data-mood="day"])` overrides only that list. Add no other set.
  **Light rooms:** a room painted on a fixed light ground keeps Day's whole list in both moods, or its lettering turns
  cream on cream: the Arcs list, an open arc, the sub-theory draft page and workshop (`.arcs.lum-amber-deep`,
  `.arcfield`, `.stb-warm-dim`; each is in the Day list and in the §6 alias list, theme.css). A new light surface joins
  both lists. **Evening-only rules** (components.css, after the LOOK-1b block): About's diagrams draw in `--ink` on
  `--page-2`; placeholders in the Settings, Your data and first-run fields are `--ink-2`; typed text in the Settings and delete-account
  fields (`.pf-field`) is `--ink`.
- **E3 The foot of the sky on Home and You** (amended 20 Dec). Day: the sky is solid to its last 56px, then fades into
  the page colour, no brown, so Home's counts and hint and You's hint sit on solid sky. The sky's door row ("Yumi has an
  offer for you") has its own ground made from the sky's colour (`--sky-door`), in both moods.
  Evening: a rose glow, `linear-gradient(0deg, rgba(206,92,124,.92) 0, rgba(176,74,132,.62) 70px,
  rgba(120,60,132,.26) 140px, rgba(0,0,0,0) 205px)`. The rounded bottom corners stay.
- **E4 The band: the title sits on solid sky** (amended 19 Dec: lettering never sits on a fade). On a phone, in the
  rooms it reaches, the sky is solid from the very top of the screen (the status strip included) to 12px below the
  room's title block (the title and what belongs to it on the sky: its count line, its back arrow, its round
  buttons), then fades to the page colour over 64px. Day: the Day sky colour fading evenly to nothing. Evening:
  #0A1730 at 0, #2C2560 20%, #7A3F88 40%, #CF6B8E 62%, the page colour at 100% (#F3A99E at 82% taken out by LOOK-1c, ruled 22 Dec: the rose runs into the brown). The sky's height differs
  by room. Streaks sit in the solid part only and thin out before its lower edge. A still gradient: no canvas, no
  sky engine, no layout change; it scrolls away with the page. It is drawn from the room's own lowest title element,
  so a notch never moves the title off it. Lettering may sit in the fade only with its own ground (a field, a chip, a
  card) or, in its own colour, at 4.5 to 1 or better over its whole box in both moods (amended 20 Dec). A room whose
  title is far down (About) has solid sky behind the top bar only. The top bar is see-through over it. Pop-up sheets
  and Yumi's panel get none. From 760 px there is no band and today's top bar (the desktop sky is LOOK-2). Built for:
  the Shelf, Search, Lenses, the Notebook, About. The Book page (ruled in 20 Dec) is held out until Preston rules again:
  its title is centred beside the cover and rises with its length, so a title of two lines (Evening) or three or more
  (both moods) would sit on the fade or the solid sky. The open lens keeps its head as it is; on a phone its top bar and status strip take
  the sky's colour, the bar's words white, so bar and head read as one (no fade). **Waiting for their own room builds,
  where their layout can make room (ruled 20 Dec):** a note (with R4), What Yumi sees (with R5), a category (its
  room's next build). #deepread stays out. The artifact page is not in LOOK-1b.
- **E5 You.** The sky runs to the very top of the screen, behind the top bar and the name row, with page styles
  alone. No dark block, at any width: on a phone the name row is on the sky in its white; where no sky is behind it
  (760 px and wider, `?sky=brown`, the sky switched off) it is on the page in `--ink`. The stats line is on the page in
  `--ink`.
- **E6 On the sky, white.** Lettering and controls on the sky or the band are the sky's white (`--on-night`, as on
  Home's sky) and 4.5 to 1 or better; where one cannot be, it is not moved and the band is not changed: it is
  reported.
- **E7 The mood's name is Evening.** The switch stays manual and where it is; nothing reads the phone's colour
  setting or the time. The stored value stays `night`. A reader with no stored mood opens in Evening. The browser's
  theme colour is the colour at the top of the screen: Day #1D5AA6, Evening #0A1730. index.html's color-scheme meta says
  `dark`; its head script sets `light` for a Day reader before any stylesheet is read. The installed app's opening screen
  (manifest `background_color`) is #1F140C.
- **E8 Upright reading** (beside L3). On a lens page "Her reading" (`.ol-passage`, Yumi's long reading, which the
  reader can edit) stays upright. Italics mean Yumi's short lines (her line on Home, her whispers, her question on a
  lens) and the reader's own emphasis in their own writing.
- **W1 You's stats line** sits on the page, `--ink`, 4.5 to 1 or better in both moods.
- **W2 The Notebook tabs** are 12px (`--r-chip`), set at the rule that styles them (`.notebook.lum-amber-deep
  .nb-tab`). Round things stay round.
- **W3 An exception to L4: the open lens title** (`.ol-band h2`) stays 26px, weight 500. Lens names run long: the
  85-character name already takes 4 lines at that size.

---

## Yumi's lens cards and the sky room (Y3, ruled by Preston 24 Nov to 23 Dec 2026) — governs

One card for a lens from a deep read (`dcFill`, `assets/components.css` block "Y3 THE LENS CARDS AND THE SKY ROOM"), in the
touch kit's card as it stands: the label (From what you said / From your books alone), the mark and the name, the flower
beside her question, her explanation upright in one full `--ink` (no dimmer tail), the covers with authors and the count, the
fold "What this rests on" closed at first, and the pinned foot (Keep it, Later, Not this, "Lens n of N", the dots). On a phone
it rises to half height with two lines of the explanation; "Read more" or a pull on the grabber opens the rest.
Her sentences (explanation, tie, question, ideas) are always drawn through `lensCodeFree` (js/deep-read.js; lost-send, v3.362), so an
answer code such as a3.5 is never shown; a new place that draws them calls it too.
The lens's name is the card's headline (lost-send build 2, v3.363): `.dc-name h3` at `--lk-book` (25px, 600); the label above it at
`--lk-label` (11px, 600, `--ink-2`, no added spacing), at every width, on a first arrival and a return visit. The end card has no name, so its title
keeps the kit's size.
**The return visit (Issues #123, v3.366, ruled 25 Dec 2026).** With no new lens waiting, the same room shows the lenses in Later, deep and quick alike.
Two doors: the Lenses page's row (`.dc-again`, under Yumi's line and above LATER: "See your Later lenses in the sky" / "3 lenses waiting in Later", upright,
hidden while "Your lenses are ready." stands) and a tap on any Later row, which opens that lens first as "Lens 1 of N". The card rises at once. Keep it and
Not this decide; Later, Done, Escape and Back write nothing. The sky keeps its ring at every count (a first arrival keeps rows from seven), so no lens stands
behind the card. A quick read's lens is labelled "Set aside for later" and has no fold. A lens whose reading is not written is not in this sky and keeps its
sheet: nothing here asks Yumi. Past twelve lenses the dots go and "Lens n of N" stays. End card: "One more lens is yours." ("Two more lenses are yours."),
"They are still in Later." ("It is still in Later."), or "Nothing kept this time." The lens its card is about is drawn at full strength, the others
faint; the flower's button stays 44px however small the ring draws it.
**The second round (Y5a, v3.367, ruled 31 Dec 2026; drawing `design/praxis-second-round.html`).** The lenses Yumi held back (`shown: false`, three at most) are offered by
one card only, `.dc-held`, in the place of "Nothing new from me.", once the first five are answered and until every held one is: "I found three more." / "I held them back so
your first choice stayed quick. See them whenever you like." / "See the second round" (two, one: "I held it back ... See it whenever you like."). Same room, same cards, "Second
round, lens n of N". Done writes nothing there: what is left stays held, and the page says "The rest wait in the second round." A reload or the address alone never opens it.
Ends: the first round's says "I found three more. They wait on your Lenses page." under its title; the second's "One more lens is yours.", "Two more lenses are yours.",
"Nothing kept this time." Counts are words to eight.
**The sky while a card is open (Y5a).** Only the lens the card is about is named, always, at full strength; the others are at .45 with no name; on a phone a name is 112px wide at most.
It is always in sight above the card on a phone: rows slide up for it, and where the ring would be too flat to clear the flower (a sky under about 210px high) it stands still with it at the flower's side (`dcRing`, js/views.js,
which wraps this room's own sky and is taken off on leaving; hand.js untouched). On an end card (`.dc-over`) the lenses fill the sky down to the card, starting under Undo's
54px; no names under 360px wide, nor where many lenses leave no room between two rows. The sky's cards have a background of their own, `--page`, so a phone's bottom bar takes the page's colour.
New lenses take a colour of a family not yet in the sky (`LENS_HUES`, js/state.js); a saved colour is never made again.
Forgetting a lens of the newest reading brings it back as a card to decide, and the page says so ("Forgotten. It is back among your
lenses to decide."); one from an older reading stays gone ("Forgotten.").
The sky room (`#lenses/sky`) is full screen: the sky and the reader's flower only, no tab bar, app bar, Yumi button or
capture layer (`body.dc-sky`). Undo stands at the top of this room and nowhere else. A quoted title is never put in quotation
marks on a card. Tokens only; at computer width the kit's centred panel holds the whole card, and no other layout is drawn.

## The talk with Yumi (Y4a, ruled by Preston 24 Dec 2026) — governs

The door stands above the shelves on Lenses. The sheet ("Before Yumi reads.") is the kit's card. The words of both are approved as written:
no word changes without asking. The room (`#lenses/talk`, `assets/components.css` block "Y4a THE CONVERSATION") is full screen and sky in both moods:
three dashes at the top (a question sent or skipped lights its own, and a dash goes back to it), the reader's flower at the centre of a soft light whose
colour says what is happening (`--tk-hear` listening, `--tk-think` thinking, `--tk-say` Yumi speaking), one question or line at a time,
one field at the foot that grows with its words, and one row of buttons. No tab bar, app bar, Yumi button, capture layer or update bar
(`body.tk-on`). The room never scrolls or slides: at 320 by 568 and above a phone's keyboard everything is in sight. With reduced motion
the light stands still. Yumi's line back never quotes and holds no "you" word but "your books" and "your shelf" (`talkSayWhy`,
js/talk.js); a line that breaks this is replaced by the written one. Tokens only (`--tk-*`).

Y4b (ruled 25 Dec 2026): she begins reading at Begin, but while a question is open the questions come first, in the room and on the door:
no word about the read, its pause or its end shows until the last answer. "If the app closes, I can go on from where I stopped when you
come back." shows only when the read is really kept on this phone; otherwise the Y4a line ("Keep the app open until I finish.") stays.

# Part A — Design Tokens

## A.1 Fonts `[mockup]`

| Token | Stack | Used for |
|---|---|---|
| `--serif` (live: `--font-display`, aliased by `--font-serif`) | `"DM Sans", -apple-system, sans-serif` since LOOK-1a (L1); was Fraunces (L1.1), Cormorant before | page titles, book titles, prose, "the question", quotes; italic only for Yumi's own words (L3) |
| `--ui` | `'DM Sans', system-ui, sans-serif` | body, nav, buttons, hero H1, inputs |
| `--mono` (live: `--font-mono`) | `"DM Sans", -apple-system, sans-serif` since LOOK-1a (L1); was DM Mono | eyebrows, labels, meta, kbd hints, status, register tags |

Loaded faces (self-hosted in `assets/fonts`, OFL, precached): DM Sans 400 / 500 / 600 / 700 (the 700 added by LOOK-1a, L2: a real bold, never synthesised). The Fraunces roman and italic and DM Mono 500 files and their `@font-face` lines stay (L1.1), unused since LOOK-1a.

**Note the trap:** the hero H1 is **DM Sans 700**, *not* serif. Serif is for the
quieter editorial layer; the hero shouts in sans.

## A.2 Color tokens `[mockup]`

| Token | Value | Role |
|---|---|---|
| `--bg` | `#d8bd80` | ground mid-stop |
| `--bg2` | `#e3c98c` | lighter ground |
| `--panel` | `#ecdcae` | card/glass fill |
| `--panel-2` | `#f2e6c2` | lighter panel |
| `--sunk` | `#c9a85f` | recessed |
| `--glass` | `rgba(245,233,200,.5)` | nav / control glass |
| `--glass-2` | `rgba(245,233,200,.82)` | secondary button glass |
| `--line` | `rgba(58,40,16,.2)` | hairline borders |
| `--line-2` | `rgba(58,40,16,.32)` | stronger borders |
| `--ink-1` | `#2a1810` | primary text |
| `--ink-2` | `#5c3e26` | secondary text |
| `--ink-3` | `#7a5c34` | tertiary / labels |
| `--ink-4` | `#9a7e4e` | quietest / meta |
| `--gold` | `#a8741a` | gold accent, q-pull rule |
| `--gold-l` | `#c5912b` | gold light |
| `--river` | `#27566a` | river blue (reg-tag text) |
| `--river-l` | `#3f7d92` | river light |
| `--teal` | `#1d8f68` | Yumi / marginalia / "gathered" |
| `--grad` | `linear-gradient(92deg,#b8841f,#27566a)` | primary buttons, avatar, gradient text |

Body flat fallback under the page gradient: `#cbb074` `[mockup]`.

## A.3 Ground gradients `[mockup]` — keep these literal

The goldenrod ground is **the** identity. Four distinct surfaces:

| Surface | Gradient |
|---|---|
| `.page` (every page ground) | `radial-gradient(1100px 560px at 50% -6%, #e6cb8e, #d8bd80 55%, #c4a35a 100%)` |
| `.preview` (home embed canvas) | `radial-gradient(120% 130% at 50% 0%, #f5ead0, #e3c98c 58%, #cba85f)` |
| `.cstage` (Arcs canvas) | `radial-gradient(130% 120% at 55% 16%, #fbf2da, #ecd9a6 55%, #d8bd80)` |
| `.spot-bg` (search overlay ground) | `radial-gradient(900px 500px at 50% 0%, #e6cb8e, #d8bd80)` |

**⚠ comp-v2 guardrail:** the comp-v2 PDF pages sit on a flat lighter cream. That is a
comp-sheet presentation artifact. The constellation **canvas** (`.cstage`) is
legitimately lighter than the page (it's a recessed luminous stage: `#fbf2da` center) —
but the **page ground stays goldenrod** (`#e6cb8e → #d8bd80 → #c4a35a`). Do not flatten
the page to cream. Pull marks/toggles/dots/motion from comp-v2; never its background.

Anchor note (settled, Stage 1): live paints the page ground on a fixed
body::before (viewport-anchored) rather than the mockup's per-page element —
stops are canonical, anchoring is live's; keep viewport anchoring.

## A.4 Sub-theory hues `[mockup]` (subset of the 16)

The mockup defines 9 of the 16-hue palette; the values are byte-identical to the live
16-token `--subtheory-N` set, so this is **not** drift. Full set lives in theme.css
(`--subtheory-1…16` + `--subtheory-N-edge` companions). Mockup samples:

`--s1 #F2A6C2` · `--s3 #F0A88A` · `--s5 #E8B068` · `--s6 #ECCB6A` · `--s9 #8FCB9A` ·
`--s10 #8FD0B8` · `--s12 #8FB6D6` · `--s14 #7E7BC0` · `--s16 #BE93C6`

Marginalia/Yumi green: `--teal #1d8f68`. Resonance thread (from live): tan
`--thread-color #B89A62`, faint `#C9B68A` `[live-impl]`.

## A.5 Radii / spacing / effects `[mockup]`

| Token | Value |
|---|---|
| `--r` | `10px` (buttons, inputs, small cards, mark legend swatches) |
| `--r-lg` | `16px` (glass cards, canvas, book-detail cover) |
| `--r-xl` | `22px` (home preview canvas) |
| pill radius | `999px` (round things: switches, dots, avatars, round icon buttons). Since LOOK-1a (L5) chips, button and filter pills, the Notebook tabs, the search fields and the small text buttons take `--r-chip` 12px; cards `--r-card` 14px, sheets `--r-sheet` 18px, fields `--r-field` 12px, the sky `--r-sky` 20px |

**Blur invariant** `[mockup]` — `backdrop-filter:blur()` appears on exactly these
surfaces, nowhere else: nav `blur(8px)`, spotlight panel `blur(14px)`, constellation
control buttons `blur(6px)`. (Live keeps the 4-line / 2-surface blur invariant from
memory — verify the control-bar blur against this when conforming the Layers control.)

Page padding `[mockup]`: `.page` = `26px 34px 44px`. Centered content `.wrap` =
`max-width:1080px; margin:0 auto`. (Live centered pages use `max-width:1280`; `[reconcile]`
— pick one; mockup says 1080.)

Card shadow recipe `[mockup]`: `.glass` = `0 1px 0 rgba(255,250,230,.5) inset,
0 16px 36px -24px rgba(58,40,16,.5)` (an inset top highlight + a soft long drop). Book
cover = `0 12px 30px -16px rgba(58,40,16,.5)`.

---

# Part B — Per-Component Rules

Each component lists its structure and the tokens that apply. Values are `[mockup]`.

## B.1 Nav (`.nav`)
Pill bar, `max-width:1080px; margin:14px auto 0`, `padding:11px 14px 11px 20px`,
`gap:18px`, `border-radius:999px`, fill `--glass`, `1px --line`, `backdrop-filter:blur(8px)`,
shadow `0 8px 30px -18px rgba(58,40,16,.4)`.
- Wordmark `.wm`: serif 600, **21px**, color `#8a5e15`, letter-spacing `.3px`.
- Search `.search`: flex-1, height **38px**, pill, fill `rgba(58,40,16,.07)`, `1px --line`,
  text `--ink-3` 13px; kbd `.k` mono 10px `--ink-4` in a 6px-radius bordered chip.
- Links `.links a`: 13.5px `--ink-3`, padding `8px 12px`, pill; active `.on` →
  `--ink-1` + `rgba(58,40,16,.1)` fill.
- Avatar `.me`: 34×34 circle, `--grad` fill, white 700 14px. Account page adds
  `outline:2px solid --gold-l; outline-offset:2px`.

## B.2 Hero (`.hero`)
Centered, `padding:70px 0 30px`.
- H1: **DM Sans 700, 62px**, letter-spacing `-1.5px`, line-height 1, `--ink-1`. The
  word "theory." wears `.grad` (gradient-clipped text via `--grad`).
- Sub `p`: 17px `--ink-2`, `max-width:540px`, margins `20px auto 26px`.
- CTA row `.cta`: `gap:12px`, centered. Buttons = `Open the constellation` (`.btn.bg`)
  + `Take the tour` (`.btn.gl`). `[reconcile]` live shows "Browse your shelf" as the
  second CTA — mockup says "Take the tour." [settled deviation, Stage 3: live
  keeps 'Browse your shelf' → #books until tour machinery exists — a label
  without its feature would lie; flip when a tour ships.]

## B.3 Buttons (`.btn`)
Base: DM Sans 13.5px **500**, `border-radius:10px`, `padding:11px 18px`,
inline-flex, `gap:8px`, `1px solid transparent`.
- `.bg` primary: `--grad` fill, white, **600**.
- `.gl` secondary: `--glass-2` fill, `--line-2` border, `--ink-1`.
- `.bq` quiet: transparent, `--ink-3` (used for "Settings"; teal variant for "What does
  Yumi see?").
- `.dang`: transparent, border `rgba(150,50,24,.45)`, text `#9c3f1c`.

## B.4 Card / glass (`.glass`)
Fill `--panel`, `1px --line`, `border-radius:16px`, the two-part shadow from A.5.
`.pad` = `24px`. Eyebrow inside = `.eyebrow` (mono 10.5px `.16em` uppercase `--ink-3`).

## B.5 Shelf row
- Header `.shelf-top`: title block (eyebrow "Your library" + `.h-pg` "Your shelf") on
  the left; right cluster = segmented `Covers|List` (`.seg`) + `Resolve covers` (`.gl`)
  + `+ Add book` (`.bg`).
- Filter rail `.fil` (180px column, 34px gap to grid): `.fh` mono 10px `.14em` uppercase
  `--ink-3` with bottom hairline; `li` 13px `--ink-2`, active `.on` → `--ink-1` 500 + a
  2px `--gold` left bar (`::before`); count `.cnt` mono 9.5px `--ink-4` right-aligned.
  Theme rail order `[reconcile]`: Critical theory & pedagogy / Power & systems /
  Liberation / Love & connection / History & memory (live shows author filter only).
- Grid `.books`: `repeat(5,1fr)`, `gap:24px 18px`.
- Card `.bk`: cover `.cov` aspect `2/3`, radius 10px, `1px --line`, cover shadow;
  a 3px `--reg` (sub-theory hue) spine `.sp` down the left edge. Cover-pending fallback
  `.cov.fb` = `linear-gradient(160deg,#ecdcae,#cfb06a)` + title (upright DM Sans since LOOK-1a) + small label
  "cover pending". Title `.tt` serif 500 16px `--ink-1` lh 1.12; author `.au` 11.5px
  `--ink-3`; status `.st` = 5×5 `--gold` square + mono 9px uppercase label.

## B.6 Book-detail header
Two-column `.cols.two` = `300px 1fr`, `gap:22px`.
- Left col: cover (aspect `2/3`, radius **16px**, heavy shadow `0 24px 50px -20px #000`),
  then a button row `Add to arc` (`.bg`, flex-1) + `Cite` (`.gl`). `[reconcile]` live
  cover floats unless it holds `grid-row:1/span 6`; q-pull + Cite currently absent live.
- Right col: `.reg-tag` (mono 10px `.1em` uppercase `--river`, `1px rgba(39,86,106,.45)`,
  radius 6px, `padding:3px 9px`) → title serif **500 42px** lh 1.02 → subtitle (upright since LOOK-1a)
  20px `--ink-2` → meta row (mono 11px `.1em` uppercase `--ink-3`:
  `Reading · in 2 arcs · 4 marginalia`) → `Your Book Artifact` glass card → `.q-pull`
  (upright since LOOK-1a, 22px `--ink-2` lh 1.4, 2px `--gold` left border, `padding-left:16px`).
  `[reconcile]` reg-tag on Yearning reads "Critical theory" in mockup, "MEMOIR" live
  (data fix, Stage C).

## B.7 Notebook
- Header: title block (eyebrow "Structurally private" + `.h-pg` "Notebook") + button
  cluster `+ New entry` (`.bg`) / `+ New arc` (`.gl`) / `Settings` (`.bq`) /
  `What does Yumi see?` (`.bq` teal).
- Container `[reconcile]`: mockup has no explicit `.notebook` width rule (lives inside
  `.wrap`); live added `.notebook{max-width:1280px;margin:0 auto;padding:0 32px}`.
  Reconcile to the 1080 `.wrap` width if you standardize on mockup width.
- Entry rows `.row` inside one `.glass`: `padding:16px 18px`, bottom hairline, a 2px
  `--reg` left bar (`::before`, opacity .8) where `--reg` = `--teal` for Marginalia,
  `--s14` for Journal. Head `.eh` = register tag `.tagk` (mono 9px `.12em` uppercase;
  `.m` teal-bordered, `.j` line-bordered) + timestamp `.ts` (mono 10px `--ink-4`) +
  visibility `.vis` right-aligned (mono 9.5px; `.on` teal + filled dot, `.off`
  `--ink-4` + `--line-2` dot). Source `.src` 15px; body `.body` 16px (upright DM Sans since LOOK-1a);
  actions `.acts` 12px `#8a5e15` links.

## B.8 Sub-theory (writing surface)
Two-column `.cols.twoB` = `1fr 300px`.
- Left: eyebrow `A Pedagogy of Desire · sub-theory` → title serif **500 34px** lh 1.05
  → register toggle `.regtoggle` (pill, mono 10px `.08em` uppercase; `.on` →
  `rgba(58,40,16,.1)` + `--ink-1`) → prose `.read` (18px lh 1.6 `--ink-1`;
  `<em>` upright since LOOK-1a) → "Yumi is noticing" card `.noticing` (`1px
  rgba(29,143,104,.35)`, radius 10px, fill `rgba(29,143,104,.08)`; `.yh` mono 9.5px
  `.14em` uppercase teal; body 15px `--ink-2`; italic if the words are Yumi's own, L3).
- Right (Evidence rail): eyebrow "Evidence" → `.rail-it` rows (14×14 2px-teal hollow
  ring + serif 15px title, bottom hairline) → `+ Attach a book` (`.gl`, full width).

## B.9 Spotlight / global search
Centered `.spot` `max-width:640px`, radius 16px, fill `rgba(246,235,205,.94)`,
`backdrop-filter:blur(14px)`, deep shadow. Input row `.in` serif 18px + `esc` chip.
Groups `.grp` with `.gh` (mono 9.5px `.16em` uppercase `--ink-4`) headers:
Sub-theories & ideas / Books / Authors / Arcs & notes. Rows `.it` 14px `--ink-2`,
22×22 icon `.ic` (sub-theory rows get a `radial-gradient(circle,#fff8e7,--sN 80%)`
chip), `b` bold `--ink-1` 500, type `.ty` mono 10px `--ink-4` right-aligned; active
`.it.on` → `rgba(58,40,16,.07)`.

## B.10 Settings / Account
Settings cards = `.glass.pad` with `.fl` label + `.tog` switch (pill; `.on` → teal fill
`#06241a` text) + 12.5px `--ink-3` helper. Account = `.h-pg` title, mono signed-in line,
`.field` blocks (uppercase label, upright hint since LOOK-1a, 15px input on
`rgba(58,40,16,.06)`), button rows, and a dashed `.dz` danger zone
(`1px dashed rgba(150,50,24,.4)`, `#9c3f1c` accents).

---

# Part C — Constellation (highest precision — this is where the drift lives)

Two surfaces share one mark language but differ in density and chrome.

## C.1 Mark anatomy — the treated circle

**Silhouette = CIRCLE. Always.** (See decision 1. The 9.6b 4-silhouette grammar is
collapsed to circle; uniqueness now rides on **treatment × color**, not shape.)

Mockup mark `.mk` is a centered box (`transform:translate(-50%,-50%)` on its `left/top`)
with two children `[mockup]`:

| Layer | Value |
|---|---|
| **Halo** `.h` | `inset:-24%` (→ 148% of the mark box), `border-radius:50%`, `radial-gradient(circle, var(--c), transparent 60%)`, **opacity .45**, `filter:blur(8px)` |
| **Body** `.b` | `width/height:62%` of the box, `border-radius:50%`, `radial-gradient(circle at 50% 38%, #fff8e7, var(--c) 80%)` (inner-light off-center top), **opacity .66**, ring `box-shadow:0 0 0 1.5px var(--c)` |

So the canonical mark = a backlit halo + a translucent inner-lit circle with a thin
same-hue ring. `var(--c)` = the mark's `--subtheory-N` hue. **No blur/filter on the
body** — the only blur in the whole mark is the halo's `blur(8px)`. Halos are soft;
bodies are crisp-edged translucent.

### Treatment overlay `[live-impl]`
The mockup marks are *plain* inner-lit circles — they carry **no** hatch/dot/ring
treatment. The 14-treatment overlay system exists only in the live renderer
(`arc-constellation.js` `_stTreatment`), and it's what "keep the shapes → keep the
treatments" refers to. There's no mockup source for its opacities, so these are the
current shipped (B3-tuned) values, recorded so the spec governs them:
- Treatment strokes/dots draw in the **darker** `--subtheory-N-edge` token.
- Treatment group wrapped at **opacity 0.74**, inside a body group at **opacity 0.58**
  → effective ~0.43× (a typical 0.5-alpha motif lands ~0.215). Treatments read as a
  faint texture *inside* the translucent body, never as loud line-art.
- Per-mark outline (the ring): stroke `--subtheory-N-edge`, **width 1.2, opacity 0.40**.
- Inner-light: `#FFF8E7` radial, opacity driven by maturity (`0.45 + maturity*0.55`).
- Halo peak opacity **0.50**, sized ~1.25× the body.

**Settled decision (body / ring / treatment):**
- **Body opacity `.66`, halo `.45` / blur 8 / inset −24%, inner-light `#fff8e7` at
  50%/38% → hue @80%** — mockup literals, canonical target.
- **Ring = mockup's same-hue `box-shadow:0 0 0 1.5px var(--subtheory-N)`** is the target.
  Live's darker `--subtheory-N-edge` token at width 1.2 / opacity 0.40 is the recorded
  drift. **Allowed fallback:** if the same-hue 1.5px ring doesn't separate a mark from
  the canvas on the real SVG, the darker edge token may stand — eye-on-live call at
  conformance, the one place live's choice is permitted to win.
- **Treatments stay** (the "keep the treatments" rule), but are **subordinate**: the
  treatment-overlay opacity is a *dependent knob*, tuned on live so body + treatment
  together read as quiet as the mockup's clean glow. B3's 0.74 wrap was tuned against
  the old 0.58 body; expect to re-tune once body goes to `.66`. If treatments still
  fight the clean look at low opacity, the mockup's own answer (plain inner-lit circle,
  no treatment) is the proof that quiet wins — pull the overlay back, don't push the
  body down.

## C.2 HOME EMBED — sparse + asymmetric (this is a RULE, not a vibe)

Canvas `.preview` `[mockup]`: `max-width:940px` (live caps the SVG at 600 — `[reconcile]`),
`height:340px`, radius 22px, `overflow:hidden`, `1px --line`, ground = the `.preview`
radial from A.3, shadow `0 30px 70px -42px rgba(58,40,16,.55)`.

**Sparseness rules** `[mockup]`, stated as hard constraints:
1. **Exactly ~4 marks.** Not a dense field. The mockup places 4.
2. **All circles.** No hex, no diamond (per decision 1).
3. **Varied sizes, not uniform.** Mockup boxes: **84, 66, 54, 48px** — a deliberate
   size spread (≈1.75× from largest to smallest).
4. **Asymmetric placement, lots of negative space.** Mockup positions (as % of canvas,
   each mark's center): `(30,42) (62,34) (72,64) (40,70)`. Clustered upper-left + lower
   spread; the right and top-left corners are empty.
5. **Exactly ONE thin resonance thread** `.ed`: `left:30% top:42%`, `width:230px`,
   `rotate(-10deg)`, height **1.5px**, `linear-gradient(90deg, transparent,
   rgba(150,110,40,.7), transparent)` — a hairline that fades at both ends.
6. **"the question" floats off-center** `.qtt`: 24px (upright DM Sans since LOOK-1a) `#7a4f10`, behind a
   soft halo `.qh` (here 300×300, `radial-gradient(circle, rgba(133,79,11,.2),
   transparent 62%)`, `blur(6px)`). It is a *label in the field*, not a centered title.
7. **No legend, no hint, no control bar, no Yumi ring** on the home embed. It is the
   quiet preview. (Live correctly suppresses the legend here via `showLegend:false`.)

## C.3 ARCS FULL VIEW — comp-v2

Canvas `.cstage` `[mockup]`: `height:540px`, radius 16px, `overflow:hidden`,
`1px --line`, ground = the `.cstage` radial from A.3 (lighter center, **still goldenrod
family** — not cream; see guardrail).

### Control bar `[comp-v2]` `[reconcile]`
Top bar: arc title (`.at` serif 500 24px `--ink-1`) on the left; controls on the right.
**comp-v2 controls = `+ Sub-theory · Connect · Layers ▾ · Reset`.**

- The **Layers** control is a dropdown opening a panel of **independent TOGGLE
  SWITCHES**: `Books`, `Marginalia`, `Faint links`. **Resonance is always-on** — it is
  the spine and has no toggle.
- Toggling a layer **fades it in/out on the same easing as the rest of the app — no
  reflow, no flash.** Marks don't move when a layer toggles; the layer just resolves in
  or out.
- **⚠ This is the drift to fix:** the live app renders these as **solid gold buttons**
  (mockup's older bar was `+ Sub-theory · Connect · Books · Reset` with a solid gold
  `+ Sub-theory`). Conform toward comp-v2 toggle switches, not buttons. The mockup's old
  Arcs markup (HTML lines 166, 176) is **superseded** by comp-v2.

### Marginalia dots `[comp-v2]`
One dot per note/quote attached to a sub-theory:
- **hollow = gathered** (attached, not yet woven into the prose).
- **filled = incorporated** (cited into the sub-theory).
Mockup `.gath` = 15×15, `border-radius:50%`, `2px solid --teal`, opacity .9 (the hollow
gathered dot). Incorporated = the filled counterpart. (Live: incorporated stays dormant
until Stage 10 supplies `proseAnchor` data — render gathered now, incorporated when data
exists; **never fake the data.**)

### Books layer `[comp-v2]` / `[mockup]`
Quiet gray rounded-rect glyphs `.bookg` = 22×28, radius 3px, `rgba(110,85,45,.2)` fill,
`1px --line`, on gray dotted tethers. A book feeding 2+ sub-theories renders **once** and
bridges them. Toggled by the Books layer switch.

### Edges `[mockup]` / `[live-impl]`
- **Resonance** (always-on spine): solid tan thread. Mockup `.ed` hairline = 1.5px,
  `linear-gradient(90deg, transparent, rgba(150,110,40,.7), transparent)`. Live token:
  `--thread-color #B89A62` solid, width ~1.4, opacity ~0.85.
- **Faint links** (toggleable): dashed, `--thread-color-faint #C9B68A`. (Creation UI for
  faint/speculative edges needs a schema flag — deferred; render when data exists.)

### Legend + hint `[comp-v2]`
Legend `.leg` = mono 10px `.08em` `--ink-3`, bottom-left. **comp-v2 = 5 items:**
`resonance · faint · gathered · incorporated · book`.
**⚠ drift:** the mockup's old Arcs markup shows only **3** (`resonance · gathered ·
book`) and that's what live carries — conform to the 5-item comp-v2 legend.
Hint text `[comp-v2]`: `drag · connect two sub-theories or attach a book · hover for a
card`.

### Yumi presence `[mockup]`
`.yum` upper-right (`right:6% top:14%`): a 54×54 circle with a **1.5px dashed**
`rgba(29,143,104,.7)` ring, label `.nm` 15px `--teal` "Yumi" beneath (upright since LOOK-1a: her name, not her words). A
present, noticing entity — dashed (provisional), not a hard node.

### "the question" `[mockup]` `[reconcile]`
Center-ish label `.qtt` 24px (upright since LOOK-1a) `#7a4f10`, over the soft `.qh` halo
(`radial-gradient(circle, rgba(133,79,11,.2), transparent 62%)`, `blur(6px)`).
**⚠ drift:** live prints the **arc title** at center (18px, opacity .82); the mockup
wants the literal words **"the question"**. Fix the center label.

### Motion `[comp-v2]`
- Marks **drift slowly** on GPU transforms (continuous, gentle). Live is currently a
  static deterministic radial layout — **drift is a to-add.**
- **Hover** lifts a mark, brightens its lines, and shows a card. (Hover card exists live,
  9.6c.3 — keep it; add the lift + line-brighten.)
- **Selecting** a mark settles it open into its sub-theory page. (Tap-to-open exists.)
- **Honor `prefers-reduced-motion`:** no drift, no lift animation when set.
- Layout authorship is the **user's** — the app gives a composed default + opt-in drag;
  it **never auto-reflows** the arrangement.

---

## C.4 Drift checklist (what conformance must close)

| # | Drift | Target |
|---|---|---|
| 1 | mixed silhouettes (circle/hex/diamond) | circle-only |
| 2 | dense/even layout | sparse + asymmetric (home: ~4 marks, varied size, 1 thread) |
| 3 | Layers as solid gold buttons | independent toggle switches (Resonance always-on) |
| 4 | 3-item legend | 5-item legend (resonance·faint·gathered·incorporated·book) |
| 5 | center label = arc title | center label = "the question" |
| 6 | static layout | slow GPU drift, reduced-motion honored |
| 7 | home SVG capped at 600 | mockup canvas 940 (reconcile cap) |
| 8 | live theme.css token values | mockup token table (Part A) |
| 9 | home CTA "Browse your shelf" | "Take the tour" |
| 10 | Yearning reg-tag "MEMOIR" | "Critical theory" (data, Stage C) |

---

*Conform staged, one component at a time: recon (read live values) → build → live-verify
on praxis-reading.netlify.app. Never a bulk "apply to all pages" swing.*
