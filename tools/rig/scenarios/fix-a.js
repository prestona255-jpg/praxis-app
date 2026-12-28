// Praxis rig -- suite fix-a: FIX ROUND A (v3.351; docs/checkpoints/fix-a.md). One stage per fix; every check here
// fails on 413442a (main before the round) and passes on the round, unless its name says it holds on both.
//   F1  #39 the book page's head stands on the page colour in Night and Day (no block, no rounded corners), at 390
//       and 1360; the cover, title, author, status pill and category line still shown, the title readable
//   F2  #31 Find a book's sheet closes by a pull down (the kit's pull): a short pull springs back, a long one closes
//       it and gives the focus to the plus; Done still closes it; no pull inline on a first shelf, or from 760
//   F3  #38 the Remove words: the six sentences as ruled, each only when true, in order; a book with none of them,
//       one with all (plurals), one with the singulars, arcs only, a lens only; and once through the ask itself
//   F4  #35 the keyboard, reduced motion forced on and off: Tab and Shift+Tab go round inside the Details card and
//       inside the status pop-up; Escape over a picker in the card closes the picker (both pickers), the card stays
//       and the focus is back on the picker's button; the next Escape closes the card
//   F5  #36 a second tap while the Details card slides away, or while the status pop-up fades, lands on the part
//       going, not on the page behind; once it is gone the page takes taps again (reduced motion on and off)
//   F6  #27 the Manage sheet's close button and the You page planet panel's close button take the focus as each
//       opens, with reduced motion on and off
//   F7  no page errors
// Run: powershell -NoProfile -ExecutionPolicy Bypass -File tools/rig/run.ps1 -Suite fix-a -Tree . -Label HEAD -Out <log>
// The README's seven behaviours: none (the round changes no read, write or sign-in; every write it drives is an
// existing one). Rig code, not app code: the app's ES3 rule does not bind it.
'use strict';

rigSuite(async function () {
  const U = 'fixa-reader';
  const LATCHES_OPEN = 'booksLoaded === true && arcsLoaded === true && subTheoriesLoaded === true && themesLoaded === true && artifactsLoaded === true && notebookLoaded === true';
  const AP = String.fromCharCode(8217);
  const UNDONE = 'This can' + AP + 't be undone.';
  print('== FIX ROUND A, on ' + LABEL + ' ==');

  const ev = (d, js) => d.ev('(function(){ ' + js + ' })()');
  const go = async (d, h) => { await d.ev('location.hash = ' + J(h)); await d.wait(800); };
  const size = async (d, w) => { d.frame.style.width = w + 'px'; d.frame.style.height = (w >= 1360 ? 900 : 844) + 'px'; await d.wait(500); };
  const mood = async (d, m) => { await ev(d, 'praxisSetMood(' + J(m) + '); return 1;'); await d.wait(400); };
  const tap = async (d, sel, ms) => { const r = await ev(d, 'return __fa.tap(document.querySelector(' + J(sel) + '));'); await d.wait(ms === undefined ? 600 : ms); return r; };
  const tapText = async (d, sel, txt, ms) => { const r = await ev(d, 'var l = document.querySelectorAll(' + J(sel) + '), i; for (i = 0; i < l.length; i++) { if (l[i].textContent.replace(/^\\s+|\\s+$/g, "") === ' + J(txt) + ') { return __fa.tap(l[i]); } } return "none";'); await d.wait(ms === undefined ? 600 : ms); return r; };
  const focusIs = (d) => ev(d, 'var a = document.activeElement; return a ? (a.id || (typeof a.className === "string" && a.className) || a.tagName) : null;');
  const intros = (d) => ev(d, 'var k = ["home", "shelf", "notebook", "yumi", "sees", "memory", "lenses", "profile", "about", "field", "search", "commons", "scan", "arcs", "book"], i; for (i = 0; i < k.length; i++) { localStorage.setItem("praxis_intro_" + k[i], "true"); }' +
    ' var s = document.getElementById("ij-skip"); if (s) { s.click(); } var p = document.querySelector(".intro-panel-wrap"); if (p && p.parentNode) { p.parentNode.removeChild(p); } return 1;');

  // the page's own helpers (b3's tap, Escape, pull and book writer, and a Tab of its own)
  const HELP = '(function(){ if (window.__fa) { return "again"; } var B = window.__fa = {};' +
    'B.vis = function (e) { if (!e) { return false; } var r = e.getBoundingClientRect(), cs = getComputedStyle(e); return r.width > 0 && r.height > 0 && cs.visibility === "visible" && cs.display !== "none"; };' +
    'B.tap = function (e) { if (!e) { return "none"; } try { e.scrollIntoView({ block: "center" }); } catch (x) {} var r = e.getBoundingClientRect(); if (!(r.width > 0 && r.height > 0)) { return "no size"; }' +
    '  var h = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); if (!h || !(h === e || e.contains(h) || (h.htmlFor && h.htmlFor === e.id))) { return "covered by " + (h ? (h.id || (typeof h.className === "string" ? h.className : "") || h.tagName) : "nothing"); } try { e.focus({ preventScroll: true }); } catch (x2) {} e.click(); return "ok"; };' +
    'B.key = function (key, code, shift) { var t = document.activeElement || document.body, k = new KeyboardEvent("keydown", { key: key, keyCode: code, shiftKey: !!shift, bubbles: true, cancelable: true }); t.dispatchEvent(k); return k.defaultPrevented; };' +
    'B.name = function (e) { if (!e) { return null; } return e.id || ((e.textContent || "").replace(/\\s+/g, " ").replace(/^ | $/g, "").slice(0, 40)) || ((typeof e.className === "string" && e.className) || e.tagName); };' +
    // what Tab can reach inside root, in order (shown, enabled, not taken out of the order); the suite's own list
    'B.tabs = function (root) { var l = root ? root.querySelectorAll("button, input, select, textarea, a[href], [tabindex]") : [], o = [], i, e, cs; for (i = 0; i < l.length; i++) { e = l[i]; if (e.disabled || e.getAttribute("tabindex") === "-1" || !e.getClientRects().length) { continue; } cs = getComputedStyle(e); if (cs.visibility !== "visible" || cs.display === "none") { continue; } o.push(e); } return o; };' +
    // a pull down by a top row with a finger (pointer events: the kit listens on the grabber and the title row)
    'B.pull = function (sel, dy) { var c = document.querySelector(sel); if (!c) { return "none"; } var h = c.querySelector(".kit-head"), r = h.getBoundingClientRect(), x = r.left + 40, y = r.top + r.height / 2, t = document.elementFromPoint(x, y);' +
    '  if (!t || !h.contains(t)) { return "title row covered"; } var o = function (yy) { return { bubbles: true, cancelable: true, clientX: x, clientY: yy, pointerId: 7, pointerType: "touch", isPrimary: true, button: 0 }; };' +
    '  t.dispatchEvent(new PointerEvent("pointerdown", o(y))); t.dispatchEvent(new PointerEvent("pointermove", o(y + dy / 2))); t.dispatchEvent(new PointerEvent("pointermove", o(y + dy))); var mid = Math.round(c.getBoundingClientRect().top); t.dispatchEvent(new PointerEvent("pointerup", o(y + dy))); return mid; };' +
    // the thing a tap at e's centre would land on: "going" (inside a card or pop-up layer on its way out), "page" (e itself), or what
    'B.hit = function (e) { var r = e.getBoundingClientRect(), h = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); if (!h) { return "nothing"; } if (h === e || e.contains(h)) { return "page"; } var g = h.closest(".kit-card, .kit-layer"); if (g) { return g.classList.contains("kit-going") ? "going" : "open"; } return (typeof h.className === "string" && h.className) || h.tagName; };' +
    'B.page = function () { var p = document.createElement("div"); p.style.cssText = "position:fixed;left:0;top:0;width:1px;height:1px;background:var(--page)"; document.body.appendChild(p); var c = getComputedStyle(p).backgroundColor; p.remove(); return c; };' +
    'B.lum = function (c) { var m = c.match(/[0-9.]+/g); if (!m) { return null; } var v = [+m[0], +m[1], +m[2]].map(function (x) { x = x / 255; return x <= 0.03928 ? x / 12.92 : Math.pow((x + 0.055) / 1.055, 2.4); }); return 0.2126 * v[0] + 0.7152 * v[1] + 0.0722 * v[2]; };' +
    'B.contrast = function (a, b) { var x = B.lum(a), y = B.lum(b); if (x === null || y === null) { return null; } return Math.round((Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05) * 100) / 100; };' +
    // what the rig must not reach: lookups and covers answer at once, nothing found
    'window.fetchAndApplyCover = function (id, isbn, cb) { if (cb) { setTimeout(cb, 20); } };' +
    'window.fetchAndApplyCoverByTitle = function (id, t, a, cb) { if (cb) { cb(null, null); } };' +
    'window.resolveBook = function (q, cb) { setTimeout(function () { cb({ status: "none", lookupFailed: false, book: { title: "", author: "", isbn: "" }, alternates: [], query: q }); }, 300); };' +
    'window.openLibrarySearch = function (q, cb) { setTimeout(function () { cb([], null); }, 30); };' +
    'window.googleBooksSearch = function (q, cb) { setTimeout(function () { cb([], null); }, 30); };' +
    // a book through the Add-a-book write site (as T.addBook, and as b3 does), with its details
    'B.book = function (id, title, author, status, more) { var user = getCurrentUser(), k; state.books[id] = { id: id, title: title, author: author, isbn: "", addedAt: Date.now(), status: status, genre: "", coverUrl: null }; for (k in (more || {})) { state.books[id][k] = more[k]; } ensureBookFields(state.books[id]); ensureUser(user.uid); state.userBooks[user.uid].bookIds.push(id); markBookPending(user.uid, id); markBooksDirty(); saveState(); return id; };' +
    'B.note = function (bookId, body) { captureNote("marginalia", body, bookId, [], true); return nbJustSavedId; };' +
    'return "helped"; })()';

  // ======================================================================== setup
  await stage('setup', 'a reader with seven books; the linked ones in arcs, lenses and sub-theories through the app\'s own writers');
  const P = await (await rig.device('phone').open()).sign_in(U);
  await P.waitFor(LATCHES_OPEN, 40000); await P.wait(800);
  check('setup the page helpers are in', await P.ev(HELP), 'helped');
  const RM0 = await P.ev(motion('machine'));
  print('  (this machine: reduced motion ' + (RM0.machine ? 'on' : 'off') + ', ' + RM0.rules + ' reduced-motion rules found)');
  await intros(P); await P.wait(600);
  const MAIN = 'b_eoa';
  const CAT = await ev(P, 'return SHELF_CATEGORIES[0];');
  await ev(P, '__fa.book("b_eoa", "Empire of AI", "Karen Hao", "reading", { year: 2025, publisher: "Penguin Press", isbn: "9780593657508", pageCount: 496, categoryOverride: ' + J(CAT) + ' }); return 1;');
  // the Remove words: none; all (plurals); the singulars; arcs only; a lens only
  await ev(P, '__fa.book("wN", "Words None", "A. Author", "read"); __fa.book("wAll", "Words All", "A. Author", "read", { valueMarks: [{ value: "curiosity", why: "" }] }); __fa.book("wOne", "Words One", "A. Author", "read");' +
    ' __fa.book("wArc", "Words Arcs", "A. Author", "read"); __fa.book("wLens", "Words Lens", "A. Author", "read"); __fa.book("wVal", "Words Values", "A. Author", "read", { valueMarks: [{ value: "care", why: "it asked me to" }, { value: "courage", why: "" }] });' +
    ' __fa.book("wBlank", "Words Blank Values", "A. Author", "read", { valueMarks: [{ value: "", why: "" }] }); return 1;');
  for (let n = 0; n < 3; n++) { await ev(P, 'return __fa.note("wAll", ' + J('note ' + (n + 1) + ' on Words All') + ');'); }
  await ev(P, 'return __fa.note("wOne", "the one note on Words One");');
  await P.ev('T.artifact("wAll", "the artifact of Words All")');
  const LINK = await ev(P, 'var A = T.arc("Fix arc A"), Bc = T.arc("Fix arc B"), now = Date.now();' +
    ' state.arcs[A].bookIds.push({ id: "wAll", addedAt: now }); state.arcs[Bc].bookIds.push({ id: "wAll", addedAt: now }); state.arcs[A].bookIds.push({ id: "wOne", addedAt: now });' +
    ' state.arcs[A].bookIds.push({ id: "wArc", addedAt: now }); state.arcs[Bc].bookIds.push({ id: "wArc", addedAt: now }); state.arcs[A].bookIds.push({ id: "b_eoa", addedAt: now }); markArcsDirty();' +
    ' var LA = T.lens("Fix lens A"), LB = T.lens("Fix lens B"); assignBookToTheme(LA, "wAll"); assignBookToTheme(LB, "wAll"); assignBookToTheme(LA, "wOne"); assignBookToTheme(LA, "wLens"); if (typeof markThemesDirty === "function") { markThemesDirty(); }' +
    ' var S1 = createSubTheory(A, { header: "Fix sub-theory one" }).id, S2 = createSubTheory(Bc, { header: "Fix sub-theory two" }).id;' +
    ' addEvidence(S1, { kind: "book", refId: "wAll" }); addEvidence(S2, { kind: "book", refId: "wAll" }); addEvidence(S1, { kind: "book", refId: "wOne" });' +
    ' markSubTheoriesDirty(); saveState(); return { A: A, B: Bc, LA: LA, LB: LB, S1: S1, S2: S2 };');
  await P.wait(1500);
  check('setup the cloud holds the eight books, the four notes and the one artifact', [rig.cloud.books(U).length, Object.keys(rig.cloud.notes(U)).length, Object.keys(rig.cloud.arts(U)).length], [8, 4, 1]);
  check('setup the sub-theories hold their book evidence (wAll in two, wOne in one)',
    [LINK.S1, LINK.S2].map((s) => (get(rig.cloud.sub(U, s), 'evidence') || []).map((e) => get(e, 'refId')).sort()), [['wAll', 'wOne'], ['wAll']]);

  // ======================================================================== F1 #39
  await stage('F1', 'the book page\'s head on the page colour, Night and Day, 390 and 1360');
  for (const w of [390, 1360]) {
    for (const m of ['night', 'day']) {
      await size(P, w); await mood(P, m);
      await go(P, '#home'); await go(P, '#book/' + MAIN);
      await ev(P, 'window.scrollTo(0, 0); return 1;'); await P.wait(300);
      const h = await ev(P, 'var h = document.querySelector(".lx.ol.bk4 .bk4-head"); if (!h) { return null; } var c = getComputedStyle(h); return { bg: c.backgroundColor, corners: [c.borderTopLeftRadius, c.borderTopRightRadius, c.borderBottomRightRadius, c.borderBottomLeftRadius] };');
      check('F1 ' + w + ' ' + m + ': the head stands on the page colour: no block behind the cover and title, no rounded corners', h, { bg: 'rgba(0, 0, 0, 0)', corners: ['0px', '0px', '0px', '0px'] });
      const r = await ev(P, 'var q = function (s) { return document.querySelector(".lx.ol.bk4 " + s); }, pg = __fa.page(), t = q(".bk4-tx h2");' +
        ' return { shown: [".bk4-cv", ".bk4-tx h2", ".bk4-au", "#bk4-pill", ".bk4-cat"].map(function (s) { return __fa.vis(s === "#bk4-pill" ? document.getElementById("bk4-pill") : q(s)); }), title: t ? __fa.contrast(getComputedStyle(t).color, pg) >= 4.5 : null, author: __fa.contrast(getComputedStyle(q(".bk4-au")).color, pg) >= 4.5 };');
      check('F1 ' + w + ' ' + m + ': the cover, title, author, status pill and category line shown; the title and author readable on the page (4.5:1 or more) (holds on both)', r, { shown: [true, true, true, true, true], title: true, author: true });
    }
  }
  await mood(P, 'night');

  // ======================================================================== F2 #31
  await stage('F2', 'Find a book\'s sheet closes by a pull down; Done still closes it; no pull inline or from 760');
  await size(P, 390);
  const openFb = async () => { await go(P, '#books'); await tap(P, '.shelf.sh3 .sh3-add', 900); return ev(P, 'var f = document.getElementById("fb"); return f ? { sheet: f.classList.contains("is-sheet"), pos: getComputedStyle(f).position, top: Math.round(f.getBoundingClientRect().top) } : null;'); };
  const fbState = () => ev(P, 'var f = document.getElementById("fb"); return { open: !!f, top: f ? Math.round(f.getBoundingClientRect().top) : null, focus: (document.activeElement && document.activeElement.className) || null };');
  const o1 = await openFb();
  check('F2 390: Find a book opens as a sheet (holds on both)', o1 && o1.sheet, true);
  const short = await ev(P, 'return __fa.pull(".shelf.sh3 .fb.is-sheet", 60);'); await P.wait(700);
  check('F2 390: a short pull (60 px) moves the sheet with the finger and springs back; the sheet stays open', [typeof short === 'number' && short >= o1.top + 40, await fbState().then((s) => [s.open, s.top])], [true, [true, o1.top]]);
  const long = await ev(P, 'return __fa.pull(".shelf.sh3 .fb.is-sheet", 160);'); await P.wait(700);
  check('F2 390: a pull of 160 px by the title row closes Find a book; the focus on the plus', [typeof long === 'number' && long >= o1.top + 100, await fbState().then((s) => [s.open, s.focus])], [true, [false, 'sh3-add']]);
  await openFb();
  await tapText(P, '.shelf.sh3 .fb-done', 'Done', 700);
  check('F2 390: Done still closes it; the focus on the plus (holds on both)', await fbState().then((s) => [s.open, s.focus]), [false, 'sh3-add']);
  await size(P, 1360);
  const o2 = await openFb();
  await ev(P, 'return __fa.pull(".shelf.sh3 .fb", 160);'); await P.wait(700);
  check('F2 1360: inline (not fixed), a pull does nothing; it stays open (holds on both)', [o2 && o2.pos, (await fbState()).open], ['static', true]);
  await tapText(P, '.shelf.sh3 .fb-done', 'Done', 700);
  await size(P, 390);
  // a first shelf: a second reader with no books, on another device
  const L = await (await rig.device('laptop').open()).sign_in('fixa-first');
  await L.waitFor(LATCHES_OPEN, 40000); await L.wait(800);
  await L.ev(HELP); await intros(L);
  L.frame.style.width = '390px'; L.frame.style.height = '844px'; await L.wait(500);
  await L.ev('location.hash = "#books"'); await L.wait(1200);
  const first = await ev(L, 'var f = document.getElementById("fb"); return f ? { first: f.classList.contains("is-first"), sheet: f.classList.contains("is-sheet") } : null;');
  await ev(L, 'return __fa.pull(".shelf.sh3 .fb", 160);'); await L.wait(700);
  check('F2 390, a first shelf: Find a book is inline, a pull does nothing, it stays (holds on both)', [first, await ev(L, 'return !!document.getElementById("fb");')], [{ first: true, sheet: false }, true]);
  L.close();

  // ======================================================================== F3 #38
  await stage('F3', 'the Remove words: the six sentences as ruled, each only when true, in order');
  const W = [
    ['wN', 'none of them', UNDONE],
    ['wAll', 'all of them, the plurals', 'Your artifact goes with it. Its 3 notes stay in your Notebook. The values you marked on it go too. It comes out of 2 arcs and 2 lenses. 2 sub-theories lose it as evidence, with anything you wrote on it there. ' + UNDONE],
    ['wOne', 'the singulars', 'Its 1 note stays in your Notebook. It comes out of 1 arc and 1 lens. 1 sub-theory loses it as evidence, with anything you wrote on it there. ' + UNDONE],
    ['wArc', 'arcs only', 'It comes out of 2 arcs. ' + UNDONE],
    ['wLens', 'a lens only', 'It comes out of 1 lens. ' + UNDONE],
    ['wVal', 'values only', 'The values you marked on it go too. ' + UNDONE],
    // the gates' note: a mark with no value is no value (the Shelf's own reading, shelfBookValues)
    ['wBlank', 'only blank value marks', UNDONE]
  ];
  for (const w of W) { check('F3 the words for a book with ' + w[1] + ' (' + w[0] + ')' + (w[0] === 'wN' || w[0] === 'wBlank' ? ' (holds on both)' : ''), await ev(P, 'return bk4RemoveWords(getCurrentUser().uid, ' + J(w[0]) + ');'), w[2]); }
  await size(P, 390); await mood(P, 'night');
  await go(P, '#home'); await go(P, '#book/wAll');
  await tap(P, '#bk4-drow', 800);
  const tr = await tap(P, '#bk4d-remove', 600);
  const askW = await ev(P, 'var a = document.querySelector(".kit-layer .kit-ask"); if (!a) { return null; } return { title: (a.querySelector(".kit-ask-t") || {}).textContent, words: (a.querySelector(".kit-ask-p") || {}).textContent };');
  check('F3 through the ask: Remove on Words All says the six sentences', [tr, askW], ['ok', { title: 'Remove Words All?', words: W[1][2] }]);
  await tapText(P, '.kit-ask .kit-btn', 'Keep it', 500);
  await ev(P, 'var c = document.querySelector(".kit-card.bk4d .kit-done"); if (c) { c.click(); } return 1;'); await P.wait(800);
  check('F3 Keep it: nothing removed (holds on both)', [rig.cloud.books(U).length, await ev(P, 'return !!state.books.wAll;')], [8, true]);

  // ======================================================================== F4 #35, F5 #36, F6 #27, reduced motion forced on and off
  for (const rm of ['on', 'off']) {
    const tag = '390, reduced motion ' + rm;
    await stage('F4-' + rm, 'the keyboard in the Details card and the status pop-up, ' + tag);
    await size(P, 390); await mood(P, 'night');
    await go(P, '#home'); await go(P, '#book/' + MAIN);
    const rs = await P.ev(motion(rm));
    check('F4 ' + tag + ': the switch took (holds on both)', motionTook(rs), motionWant(rm, rs));
    await tap(P, '#bk4-drow', 800);
    // Tab and Shift+Tab go round inside the card
    const tabCard = await ev(P, 'var c = document.querySelector(".kit-card.bk4d"); if (!c) { return null; } var f = __fa.tabs(c); if (f.length < 2) { return "few"; } var last = f[f.length - 1], first = f[0];' +
      ' last.focus(); __fa.key("Tab", 9, false); var a1 = document.activeElement === first; first.focus(); __fa.key("Tab", 9, true); var a2 = document.activeElement === last; return [a1, a2, c.contains(document.activeElement)];');
    check('F4 ' + tag + ': in the Details card, Tab from its last control goes to its first, Shift+Tab from its first to its last', tabCard, [true, true, true]);
    // Escape over each picker: the picker closes, the card stays, the focus is back on the picker's button
    for (const pk of [['Add to an arc', 'book-detail-arc-picker-host'], ['Send to sub-theory', 'book-detail-subtheory-picker-host']]) {
      await tapText(P, '.kit-card.bk4d .bk-actionbtn', pk[0], 700);
      const open = await ev(P, 'var h = document.getElementById(' + J(pk[1]) + '); return !!(h && h.firstChild);');
      await ev(P, 'return __fa.key("Escape", 27, false);'); await P.wait(500);
      const after = await ev(P, 'var h = document.getElementById(' + J(pk[1]) + '), a = document.activeElement; return { picker: !!(h && h.firstChild), card: !!document.querySelector(".kit-card.bk4d:not(.kit-going)"), focus: a ? a.textContent : null };');
      check('F4 ' + tag + ': Escape with "' + pk[0] + '"\'s picker open closes the picker only; the card stays; the focus on "' + pk[0] + '"', [open, after], [true, { picker: false, card: true, focus: pk[0] }]);
    }
    await ev(P, 'return __fa.key("Escape", 27, false);'); await P.wait(700);
    check('F4 ' + tag + ': the next Escape closes the card; the focus on the Details row (holds on both)', [await ev(P, 'return !!document.querySelector(".kit-card");'), await focusIs(P)], [false, 'bk4-drow']);
    // Tab inside the status pop-up
    await tap(P, '#bk4-pill', 600);
    const tabPop = await ev(P, 'var p = document.querySelector(".kit-layer .kit-pop"); if (!p) { return null; } var f = __fa.tabs(p); if (f.length < 2) { return "few"; } var last = f[f.length - 1], first = f[0];' +
      ' last.focus(); __fa.key("Tab", 9, false); var a1 = document.activeElement === first; first.focus(); __fa.key("Tab", 9, true); var a2 = document.activeElement === last; return [a1, a2, p.contains(document.activeElement)];');
    check('F4 ' + tag + ': in the status pop-up, Tab from its last choice goes to its first, Shift+Tab from its first to its last', tabPop, [true, true, true]);
    await ev(P, 'return __fa.key("Escape", 27, false);'); await P.wait(500);

    // ---- F5: a second tap while a part goes away
    await stage('F5-' + rm, 'a second tap while the Details card slides away and while the status pop-up fades, ' + tag);
    await go(P, '#home'); await go(P, '#book/' + MAIN);
    await P.ev(motion(rm));
    await tap(P, '#bk4-drow', 800);
    const cardHit = await ev(P, 'var d = document.querySelector(".kit-card.bk4d .kit-done"), row = document.getElementById("bk4-drow"); if (!d || !row) { return null; } d.click(); return __fa.hit(row);');
    await P.wait(700);
    const cardGone = await ev(P, 'return [!!document.querySelector(".kit-card"), __fa.hit(document.getElementById("bk4-drow"))];');
    check('F5 ' + tag + ': straight after Done, a tap on the Details row lands on the card going, not the page; once it is gone, on the row', [cardHit, cardGone], ['going', [false, 'page']]);
    await tap(P, '#bk4-pill', 600);
    const popHit = await ev(P, 'var pill = document.getElementById("bk4-pill"); if (!document.querySelector(".kit-layer.kit-on")) { return null; } __fa.key("Escape", 27, false); return __fa.hit(pill);');
    await P.wait(400);
    const popGone = await ev(P, 'return [!!document.querySelector(".kit-layer"), __fa.hit(document.getElementById("bk4-pill"))];');
    check('F5 ' + tag + ': straight after Escape, a tap on the pill lands on the pop-up going, not the page; once it is gone, on the pill', [popHit, popGone], ['going', [false, 'page']]);

    // ---- F6: the two places
    await stage('F6-' + rm, 'the Manage sheet\'s and the planet panel\'s close buttons take the focus as they open, ' + tag);
    await go(P, '#home'); await go(P, '#books');
    await P.ev(motion(rm));
    await ev(P, 'window.scrollTo(0, 0); return 1;');
    const mb = await tap(P, '.shelf.sh3 .shelf-manage-btn', 0);
    await P.wait(400);
    check('F6 ' + tag + ': the Manage sheet opens and its close button has the focus' + (rm === 'off' ? ' (holds on both)' : ''), [mb, await ev(P, 'var w = document.querySelector(".shelf.sh3 .shelf-manage"); return !!(w && w.classList.contains("is-open"));'), await focusIs(P)], ['ok', true, 'shelf-manage-close']);
    await ev(P, 'return __fa.key("Escape", 27, false);'); await P.wait(500);
    // the gates' note: a reader who moves the focus while the sheet opens keeps it (the focus is not pulled back)
    await ev(P, 'window.scrollTo(0, 0); return 1;');
    const moved = await ev(P, 'var b = document.querySelector(".shelf.sh3 .shelf-manage-btn"), s = document.querySelector(".shelf.sh3 .sh3-add"); if (!b || !s) { return null; } b.click(); s.focus(); return document.activeElement === s;');
    await P.wait(600);
    check('F6 ' + tag + ': the reader moves the focus to the plus as the Manage sheet opens; it stays there (holds on both)', [moved, await focusIs(P)], [true, 'sh3-add']);
    await ev(P, 'return __fa.key("Escape", 27, false);'); await P.wait(500);
    await go(P, '#home'); await go(P, '#profile');
    await P.ev(motion(rm));
    const pl = await ev(P, 'var p = document.querySelector("[data-planet]"); if (!p) { return "no planet"; } p.dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true })); return p.getAttribute("data-planet");');
    await P.wait(400);
    check('F6 ' + tag + ': a planet opens its panel and the panel\'s close button has the focus' + (rm === 'off' ? ' (holds on both)' : ''), [typeof pl === 'string' && pl !== 'no planet', await ev(P, 'var h = document.querySelector(".pf-panel-host"); return !!(h && h.classList.contains("open"));'), await ev(P, 'var a = document.activeElement; return a ? a.className : null;')], [true, true, 'pf-panel-x']);
    await ev(P, 'return __fa.key("Escape", 27, false);'); await P.wait(500);
    const back = await P.ev(motion('machine'));
    check('F6 ' + tag + ': reduced motion back to the machine' + AP + 's own (holds on both)', motionTook(back), motionWant('machine', back));
  }

  // ======================================================================== F7
  await stage('F7', 'no page errors');
  check('F7 no page errors on any device (holds on both)', rig.devs.map((d) => [d.name, d.errors]), rig.devs.map((d) => [d.name, []]));
});
