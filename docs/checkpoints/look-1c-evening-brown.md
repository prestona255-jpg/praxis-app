LOOK-1c STARTED 2026-12-22

# LOOK-1c — Evening's brown page (colours only)

Base origin/main 68a89c2 (praxis-v3.359). Branch build/look-1c, worktree `C:\Users\pallen\Desktop\praxis-look-1c`. Version
**praxis-v3.360**. Ruled by Preston 21 Dec 2026 (walk of v3.359); go and six rulings 22 Dec 2026.

## Stage 0 (recon, 22 Dec)

Evening (`html:not([data-mood="day"])`, assets/theme.css:436) overrides six values; `:root` holds Day. 33 values differ between
Night's `:root` (7038b9c) and Evening today; every other Night value is identical and no token Night used is gone.

**Taken from Night (23):** `--page` #1F140C, `--page-2` #33241A, `--page-3` #46321F, `--ink` #FBF4E6, `--ink-2` #CDBBA5, `--ink-3`
#BFAB94, `--line` rgba(255,255,255,.14), `--gold-ink` #E3B88A, `--sky` #1C120A, `--hi` rgba(255,255,255,.07), `--card-hi` inset
0 1px 0 rgba(255,255,255,.07), `--grain-op` .22, `--grain-blend` screen, `--bl-core` #FDFAF3, `--bl-gold` #C79A3A, `--bl-light`
#DFB759, `--bl-wisdom` #F8E078, `--bl-theory` #F0A88A, `--bl-emp` #F8C8AA, `--bl-edge` rgba(255,241,210,0), `--shadow-float`
0 10px 30px rgba(0,0,0,.5), `--scrim` rgba(15,9,4,.7), `color-scheme` dark.

**Left alone (10):** `--sky-blue`, `--sky-ground`, `--sky-burst`, `--on-sky-2`, `--on-sky-3`, `--sky-a`, `--sky-b` (the sky, kept
exactly); `--lamp` (only reaches the `?sky=brown` view); `--stem`, `--spill` (nothing reads them).

**Rules that assume a light page:** theme.css `.arcs.lum-amber-deep, .arcfield` (resets only the page trio; the lettering
would be inherited: 1.07 to 1.11); components.css:9714, 9715, 9720 (About's diagram labels in `--br-deep`: 1.02; Night had the
same fault). LOOK-1b's You, chips and tabs rules use `--ink` / `--page-2` and flip with the tokens (11.05 to 16.49).

## Rulings of 22 Dec

1 `--sky` #1C120A. 2 one Evening-only rule for About's labels. 3 Arcs' full Day list back. 4 color-scheme meta "dark", Day's
script sets "light". 5 manifest background_color #1F140C. 6 the band built with its stops untouched; a second set of pictures
without #F3A99E for Preston to pick from. Gap: the rooms Stage 0 did not measure, measured before the commit stop; a fixed
light surface that inherits the new lettering keeps Day's list. Left out: Yumi's placeholder (3.32) and send arrow (4.0).

## Recon review (fix-red-team, 22 Dec): token lists exact; three findings, all taken

About's lines and arrows use the same dark token as the labels, and some labels sit inside cream shapes: the one rule
re-points `--br-deep` and `--text-on-dark` inside `.about .model`, so lines, shapes and labels turn together. The
sub-theory rooms need the Day list AND the §6 alias list: `.stb-warm-dim` is in both. `:root`'s value block hashes the
same as main (md5 e7d7610023560382e11901a7449f9d8f, 6,972 bytes); the §6 alias block only gains a selector.

## Stage 1 (built 22 Dec; not staged) and the gap: 52 states at 390 and 52 at 1360, 0 errors

Light surfaces that keep Day's list: the Arcs list and the arc interior; the sub-theory draft page and workshop
(components.css:11501-11520, drawn at views.js:17691, 18002, 18025). With it, none of their text is below today's or Day's.
Stopped here once, by the ruling: three placeholders need a different kind of fix. They are on dark cards, not a fixed light
surface: delete-account's email field and the first run's note field have no placeholder colour of their own (the
browser's #757575): 4.48 today, 3.24 now; the first run's title field (`--lum-ink-4`): 6.15 today, 4.41 now.

## Ruling on the placeholders (Preston, 22 Dec): add the rule as proposed

`html:not([data-mood="day"]) :is(.pf-field,.intro-journey) :is(input,textarea)::placeholder{color:var(--ink-2)}`, after the
LOOK-1b block in components.css. Weight (0,2,3): it beats `.intro-journey .ij-typein input::placeholder` (0,2,2,
components.css:14841) by one element name, `html`; no `!important`. Every field it matches, the same at 390 and 1360:

| Field | Room | Placeholder: main / without / with | Typed text: main / now |
|---|---|---|---|
| views.js:26435 the reader's email | You, delete account | 4.48 / 3.24 / 7.99 | 6.73 / 13.63 |
| views.js:26079 Display name, 26080 Pen name, 26081 Reading life, 26082 Values statement | You, Settings | no placeholder text | 6.73 / 13.63 |
| intros.js:226 "…or name your own" | first run | 6.54 / 6.79 / 8.06 | 15.65 / 13.75 |
| intros.js:276 "one honest sentence…" | first run | 4.48 / 3.24 / 7.99 | 16.11 / 13.63 |
| intros.js:405 "…or type any title" | first run | 6.15 / 4.41 / 5.23 | 14.71 / 8.93 |

With this rule alone, what was typed in the delete-account field and what was only suggested were the same colour (7.99 each).
Ruled the same day (below).

Not covered and lower than main: none in the 52 screens. Outside them, the ISBN fields of the scan card and the Details card
are 6.73 before and 6.72 now. Left out by ruling: Yumi's panel field (Issues #83), the sub-theory rooms' contrast (#84).

## Second rulings (Preston, 22 Dec, on the staged diff 2afe1c81...)

1. **The softer edge:** #F3A99E at 11.52px is out of Evening's `--band-fade`. As served: `var(--page) 0, #CF6B8E 24.32px,
#7A3F88 38.4px, #2C2560 51.2px, #0A1730 64px`. No other sky token changed.
2. **Typed text brighter than its hint:** `html:not([data-mood="day"]) .pf-field :is(input,textarea){color:var(--ink)}`. `.pf-field`
is used by the delete-account email and the four Settings fields and nothing else (views.js:26079-26082, 26435). Typed 13.63
on #33241A at 390 and 1360 in all five; the email's placeholder 7.99; the four have no placeholder text. First-run untouched.
3. **The light rooms' list is checked:** its 34 names, read off the stylesheet, compute in each of the three rooms what `:root`
computes in Day: 102 readings in each mood, 0 differ.
4. **Pictures** retaken from the final code, with a second Evening sheet.

## Stage 2 (22 Dec; every row run again after the second rulings)

**Interrupted:** the app was quit at about 15:40 while the first suite run and Day comparison were going; both were lost and
run again from the start. No edit was lost.

| Proof | Result |
|---|---|
| look-1b (edited record) | 405 / 405; without the first two rules and the Day script line, those 2 checks fail; without the typed-text rule and with one light-room value altered, those 3 fail |
| look-1a | 355 / 355 |
| b2 | 231 / 231 |
| b3 (edited record) | 270 / 270 |
| phone-gate | 35 / 35; 386 seen, 386 on the list, 0 new, 0 gone; known.json untouched |
| lc2-test (edited record) | 77 / 77 |
| Day against main, 390 | 15 screens, 19,902 boxes, 20,358,392 values, 0 differ |
| Day against main, 1360 | 15 screens, 19,972 boxes, 20,389,865 values, 0 differ |
| Day's values | `:root`'s value block, 6,972 bytes, md5 e7d7610023560382e11901a7449f9d8f on main and here |
| components.css | `!important` 30 lines, 33 uses, before and after; hex colours 47 before and after |
| Full checks | 22 Dec, 18:07 to 18:48, once on the final code: CHECKS 55 of 55, d1a 82 / 82; the served and tools files hash alike before and after |

**How Day was compared.** Every computed property of every element, with `::before`, `::after` and `::placeholder`, in Home,
Shelf, Search, Notebook, You, a lens, About, Arcs, an arc, a sub-theory's draft and workshop, the delete ask and first-run
steps 3 to 5. The sky turns, so its drawn shapes differ between any two runs of main; it was held still by the rig's
`-MachineReducedMotion`, record ids were fixed, and the running number in picture ids was ignored. At 1360 the top bar on the
delete ask reads one of two ways from run to run, on main and here alike (main twice: one each; here twice: one each); two
runs caught in the same state differ in 0. At 390 the hidden dial of the closed Capture sheet does the same between runs of main.

**Dark flash for a Day reader.** A bare field drawn from index.html's own head, before any stylesheet: Day white with black
text, Evening dark grey with white text. Without the script line the Day field is dark and the check fails.

**fix-red-team (Sonnet):** one BLOCK, taken: the "no dark block" check had been opened wider than needed; it now exempts only
the You room itself (`.pf-root`), whose ground is the page. Taken too: a check that guards each new rule; the README row.
Residual: switching mood in the app leaves the color-scheme meta as it was until the next load; the stylesheet's own
`color-scheme` governs, and Day read after such a switch is the comparison above. `.arc-detail-delete` is drawn by nothing.
**praxis-reviewer (Sonnet):** PASS. Two wording and tightness notes taken; the full suite was run again after them.
**fix-red-team on the second rulings (Sonnet):** no BLOCK. Its record notes are taken. Two limits it names: the light-rooms check proves that every
listed name equals Day, not that every Evening override is listed (`--sky-ground` and `--band-fade` are not, by design); and
`--line-field` is worked out at `:root`, so a light room inherits the mood's (only Book fields read it).
**The first full run** (16:21 to 17:09, before the second rulings): 54 of 55, d1a 78 / 82, the known rig race; alone straight
after, 82 / 82 here and on main.

## Records changed (old → new)

- look-1b: color-scheme meta `light` → `dark`; Evening `--page`, `--page-2`, `--page-3` #FAEEE8, #FFFBF8, #F0DDD5 → #1F140C,
  #33241A, #46321F; the fade's page end #FAEEE8 → #1F140C and its #F3A99E 82% stop out, in the "B Evening" check,
  its label and the two colour models that read the band; V's put-back list also holds the other 20 values, About's rule and
  the typed-text rule;
  the dark-block check leaves out `.pf-root`. New: Evening's other values, no dark flash, the three rules in each mood, the light rooms' list.
- b3: "P8 390 night" and "P8 1360 night" (the Details card): Evening's light colours → Night's, as at 7038b9c.
- lc2-test: `--sky:#1C120A` 0 → 1; `--sky:#2B1E12` 1 → 2; `--sky-blue:#1D5AA6` 1 → 2.

Pictures (22 Dec, 390, 17:34:56 to 17:36:39; the last served file, theme.css, changed 17:33:29): `C:\Users\pallen\Downloads\look-1c-shots`, contact sheets for
Evening (two), Day and About, and the delete-field pair. Not committed.

LOOK-1c DONE 22 Dec 2026 18:49 CST. Committed and pushed since (below).

## Push record

Pushed through `tools/promote.ps1`, branch build/look-1c. GitHub run #51 green, 55 of 55. main 68a89c2 to 3badb17, never
forced. Netlify production deploy 3badb17 ready, published 23 Dec 2026 04:04 UTC. (Written in the Y3 commit.)
