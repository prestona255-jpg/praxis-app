// Praxis rig -- suite look-1a: THE NEW LOOK, PART 1, LETTERING AND SHAPES (LOOK-1a, ruled 4 Dec 2026, limits of
// 17 Dec; docs/checkpoints/look-1a-lettering.md). On the standard test library (tools/rig/fixtures/library/library.js),
// at one phone width (390 x 844) and one computer width (1360 x 900), in every mood the app's Mood row offers, it opens
// every beta room the phone gate opens (Home, Shelf, a category, a book with a short and with the 120-character title,
// Search, Notebook, a note, Lenses, a lens, You, What Yumi sees, About, #deepread) and Capture, and checks:
//   F  one typeface: every element that draws its own words is set in DM Sans (L1); DM Sans 700 is loaded and the
//      Home greeting uses it (L2)
//   I  no italics, but Yumi's own words (L3 as widened 17 Dec) and the reader's own emphasis in their own writing (widened
//      again 17 Dec): every italic element is one of hers, by name, or an em or i inside the reader's own text
//   E  the reader's own emphasis: an em or i the reader made is italic in a note's body (the note page, the Notebook's
//      list) and in the writing canvas (ruled 17 Dec, the fix round)
//   G  Home's lens names (ruled 17 Dec, the fix round): over a full turn of the sky (48 angles), at 390 and 320, no shown
//      lens name meets the greeting and none is more than two lines; the 85-character name shows two lines ending in an
//      ellipsis, its words all still in the page (cut at two lines, ruled 17 Dec); "Rivers and the People Who Wait by Them"
//      and every name that fits shows whole; the lens's own page shows the 85-character name in full; 1360 printed
//   S  the L4 sizes, weights and letter-spacing at 390; at 1360 the weights, and today's sizes kept (ruled 17 Dec)
//   R  the L5 corners: the four tokens, the 12px on the things it names, the sky's and the Capture sheet's corners through
//      the tokens, round things still round (ruled 17 Dec)
//   H  L6, Home: Yumi's row and "Where you left off" on --page-2, a 1px --line outline, --ink lettering
//   L  L7, Shelf: every ledge a 3px line in its shelf's earth tone, no shadow
//   C  L8, the stand-in covers: the five earth tones by shelf order, lettering --on-gold; real covers untouched
//   N  L9, Notebook: the instruction paragraph and "Structurally private" not shown
//   Y  L10, You: the name in full (a 46-character name too), no "preview as visitor", no tap hint, the stats line --ink 14px
//   K  L12, here only: --type-scale 1.15 makes every L4 size 1.15 times; back to 1, every size its L4 figure
// It must fail on origin/main (12f9ab4) and pass on the branch. It writes nothing but the library, the yes to Yumi
// and a display name it puts back; the library's hash is checked.
// Run alone: powershell -NoProfile -ExecutionPolicy Bypass -File tools/checks.ps1 -Only look-1a
// The README's seven behaviours: none (a look build: it reads).
// Rig code, not app code: the app's ES3 rule does not bind it.
'use strict';

rigSuite(async function () {
  (0, eval)(await (await fetch('/__rig/fixtures/library/library.js', { cache: 'no-store' })).text());   // PraxisLibrary
  const LIB = PraxisLibrary, U = LIB.uid;
  const LATCHES_OPEN = 'booksLoaded === true && themesLoaded === true && notebookLoaded === true';
  print('== LOOK-1a lettering and shapes, on ' + LABEL + ' ==');
  const ev = (d, js) => d.ev('(function(){ ' + js + ' })()');
  const PAGE = "(async function () { (0, eval)(await (await fetch('/__rig/phone-gate/page.js', { cache: 'no-store' })).text()); return __pg.catchErrors(); })()";
  const STUBS = '(function(){' +
    'window.openLibrarySearch = function (q, cb) { setTimeout(function () { cb([], null); }, 10); };' +
    'window.openLibraryEditions = function (k, cb) { setTimeout(function () { cb([], null); }, 10); };' +
    'window.googleBooksSearch = function (q, cb) { setTimeout(function () { cb([], null); }, 10); };' +
    'window.fetchAndApplyCover = function (id, isbn, cb) { if (cb) { setTimeout(cb, 10); } };' +
    'window.fetchAndApplyCoverByTitle = function (id, t, a, cb) { if (cb) { cb(null, null); } };' +
    'window.startCoverBackfill = function () {}; return "stubbed"; })()';
  const INTROS = 'var k = ["home", "shelf", "notebook", "yumi", "sees", "memory", "lenses", "profile", "about", "field", "search", "commons", "scan", "arcs", "book"], i; for (i = 0; i < k.length; i++) { localStorage.setItem("praxis_intro_" + k[i], "true"); }' +
    ' var s = document.getElementById("ij-skip"); if (s) { s.click(); } var p = document.querySelector(".intro-panel-wrap"); if (p && p.parentNode) { p.parentNode.removeChild(p); } return 1;';
  const settle = (d) => d.ev('__pg.settle()');
  const size = async (d, w, h) => { d.frame.style.width = w + 'px'; d.frame.style.height = h + 'px'; await d.wait(100); await settle(d); };
  const go = async (d, h) => {
    await ev(d, 'if (location.hash === ' + J(h) + ') { renderRoute(); } else { location.hash = ' + J(h) + '; } return 1;');
    await settle(d); await ev(d, 'window.scrollTo(0, 0); return 1;'); await settle(d);
  };

  // ------------------------------------------------------------------ the page side: one object, __lk
  const LK = '(function () { if (window.__lk) { return "in"; } var K = window.__lk = {};' +
    // an element that draws its own words: a non-empty text node of its own, shown, with a box
    ' function own(e) { var n = e.firstChild; while (n) { if (n.nodeType === 3 && /\\S/.test(n.nodeValue)) { return true; } n = n.nextSibling; } return false; }' +
    ' function shown(e) { var r = e.getBoundingClientRect(); if (r.width < 1 || r.height < 1) { return false; } var a = e; while (a && a.nodeType === 1) { var s = getComputedStyle(a); if (s.display === "none" || s.visibility === "hidden" || +s.opacity === 0) { return false; } a = a.parentElement; } return true; }' +
    ' K.texts = function () { var all = document.body.querySelectorAll("*"), o = [], i; for (i = 0; i < all.length; i++) { var e = all[i]; if (/^(SCRIPT|STYLE|NOSCRIPT|TEMPLATE)$/.test(e.tagName)) { continue; } if (own(e) && shown(e)) { o.push(e); } } return o; };' +
    ' K.first = function (ff) { return String(ff).split(",")[0].replace(/["\\x27]/g, "").trim(); };' +
    // Yumi's own words (the ruling of 17 Dec, every one by name): an italic element must be inside one of these
    ' K.YUMI = [".home-ydock-text em", ".lum-yumi p", ".arcfield-whisper-text", ".yumi-msg-yumi", ".ij-yumi-line", ".ij-dock-words", ".home-yumi-text", ".lx-yq em", ".ol-q em", ".lx-clause p", ".ol-spoken .ol-c", ".lx-ystate p", ".arc-voice-line"];' +
    ' K.isYumi = function (e) { var i; for (i = 0; i < K.YUMI.length; i++) { if (e.closest(K.YUMI[i]) || e.matches(K.YUMI[i] + " *")) { return K.YUMI[i]; } } return ""; };' +
    // the reader's own emphasis (widened 17 Dec, the fix round): an em or i inside the reader's own text, where it is drawn
    ' K.READER = [".note-body em", ".note-body i", ".notebook-entry-body em", ".notebook-entry-body i", ".wc-input em", ".wc-input i"];' +
    ' K.isReader = function (e) { var i; for (i = 0; i < K.READER.length; i++) { if (e.matches(K.READER[i]) || e.matches(K.READER[i] + " *")) { return K.READER[i]; } } return ""; };' +
    // the reader's emphasis drawn by the app's own renderer (wcRenderMarkdown, js/writing-canvas.js) into a box of the same
    // classes beside a real one, so the box sits in the page's own cascade; nothing is saved, the box is taken out again
    ' K.emph = function (beside) { var b = K.el(beside); if (!b) { return null; } var d = document.createElement("div"); d.className = b.className; b.parentNode.insertBefore(d, b.nextSibling); wcRenderMarkdown(d, "plain *reader emphasis* plain"); var i = document.createElement("i"); i.textContent = "own i"; d.appendChild(i);' +
    ' var e = d.querySelector("em"), o = { em: e ? getComputedStyle(e).fontStyle : null, i: getComputedStyle(i).fontStyle, plain: getComputedStyle(d.querySelector("p") || d).fontStyle }; d.parentNode.removeChild(d); return o; };' +
    // a full turn of the sky on the page: every angle hand.js can draw (48 steps), each named lens measured where it is shown
    ' K.sweep = function () { var S = null, i, k, R = {}, hits = [], over = []; for (i = 0; i < PraxisHand.skies.length; i++) { if (document.body.contains(PraxisHand.skies[i].field)) { S = PraxisHand.skies[i]; } } if (!S) { return null; }' +
    ' var g = document.querySelector(".sky .greet").getBoundingClientRect(), th0 = S.th;' +
    ' for (k = 0; k < 48; k++) { S.th = k * Math.PI * 2 / 48; S.place(true); var l = document.querySelectorAll(".sky .orb .l");' +
    ' for (i = 0; i < l.length; i++) { var e = l[i], r = e.getBoundingClientRect(), s = getComputedStyle(e), n = e.textContent, x = R[n] || (R[n] = { shown: 0, hid: 0, maxLines: 0, minGap: null, cut: 0, whole: 0, clamp: s.webkitLineClamp, named: (e.parentNode.getAttribute("aria-label") || e.parentNode.textContent).indexOf(n) !== -1 });' +
    ' if (e.classList.contains("hid") || s.display === "none" || r.width < 1) { x.hid++; continue; } x.shown++; var ln = Math.round(r.height / parseFloat(s.lineHeight)); if (e.scrollHeight > e.clientHeight + 1) { x.cut++; } else { x.whole++; } x.maxLines = Math.max(x.maxLines, ln);' +
    ' var hov = !(r.right <= g.left || r.left >= g.right); if (hov) { var gap = Math.round(r.top - g.bottom); x.minGap = x.minGap === null ? gap : Math.min(x.minGap, gap); }' +
    ' if (hov && !(r.bottom <= g.top || r.top >= g.bottom)) { hits.push(n.slice(0, 24) + " @" + k + " [" + Math.round(r.top) + "-" + Math.round(r.bottom) + " vs greeting " + Math.round(g.top) + "-" + Math.round(g.bottom) + "]"); }' +
    ' if (ln > 2) { over.push(n.slice(0, 24) + " @" + k + " " + ln + " lines"); } } }' +
    ' S.th = th0; S.place(true); return { R: R, hits: hits, over: over }; };' +
    ' K.faces = function () { var t = K.texts(), bad = [], n = 0, i; for (i = 0; i < t.length; i++) { n++; var f = K.first(getComputedStyle(t[i]).fontFamily); if (f !== "DM Sans") { bad.push(__pg.name(t[i]) + " " + f); } } return { n: n, bad: bad.slice(0, 6), nbad: bad.length }; };' +
    ' K.italics = function () { var t = K.texts(), bad = [], yumi = [], reader = [], i; for (i = 0; i < t.length; i++) { var st = getComputedStyle(t[i]).fontStyle; if (st === "normal") { continue; } var y = K.isYumi(t[i]), rd = K.isReader(t[i]); if (y) { yumi.push(y); } else if (rd) { reader.push(rd); } else { bad.push(__pg.name(t[i]) + " [" + (t[i].textContent || "").replace(/\\s+/g, " ").trim().slice(0, 24) + "]"); } } return { bad: bad.slice(0, 6), nbad: bad.length, yumi: yumi, reader: reader }; };' +
    ' K.el = function (sel) { var l = document.querySelectorAll(sel), i; for (i = 0; i < l.length; i++) { if (shown(l[i])) { return l[i]; } } return null; };' +
    ' K.type = function (sel) { var e = K.el(sel); if (!e) { return null; } var s = getComputedStyle(e); return { face: K.first(s.fontFamily), fs: s.fontSize, fw: s.fontWeight, ls: s.letterSpacing, lh: s.lineHeight }; };' +
    ' K.css = function (sel, props, pseudo) { var e = K.el(sel); if (!e) { return null; } var s = getComputedStyle(e, pseudo || null), o = {}, i; for (i = 0; i < props.length; i++) { o[props[i]] = s.getPropertyValue(props[i]); } return o; };' +
    ' K.tok = function (n) { var p = document.createElement("i"); p.style.cssText = "position:absolute;width:0;height:0;color:var(" + n + ");background-color:var(" + n + ")"; (document.querySelector(".lx, .shelf, .sky, main") || document.body).appendChild(p); var c = getComputedStyle(p).color; p.parentNode.removeChild(p); return c; };' +
    ' K.root = function (n) { return getComputedStyle(document.documentElement).getPropertyValue(n).trim(); };' +
    ' return "in"; })()';

  // ======================================================================== setup
  await stage('LK0', 'the library loaded; the moods read from the app');
  const P = await (await rig.device('phone').open()).sign_in(U);
  await P.waitFor(LATCHES_OPEN, 40000);
  check('LK0 the page side is in (the phone gate\'s page helpers, and this suite\'s)', [await P.ev(PAGE), await P.ev(LK)], ['caught', 'in']);
  check('LK0 the lookups answer here', await P.ev(STUBS), 'stubbed');
  const RM = await P.ev(motion('on'));
  check('LK0 reduced motion forced on (every sheet settled when measured)', motionTook(RM), motionWant('on', RM));
  await ev(P, INTROS); await P.wait(400);
  const lib = await P.ev(LIB.LOAD);
  check('LK0 the library, by its hash', lib.hash, lib.want);
  check('LK0 the library holds what section D lists', lib.counts, lib.wantCounts);
  await ev(P, 'setProfile(getCurrentUser().uid, { yumiYes: "granted" }); return 1;');
  for (let i = 0; i < 300 && rig.cloud.books(U).length < 150; i++) { await sleep(100); }
  await P.wait(800);
  const IDS = await ev(P, 'var u = getCurrentUser().uid, ids = state.userBooks[u].bookIds, i, b, short = null, long = null, k, e, note = null, lens = null, nl = -1, nocover = null;' +
    ' for (i = 0; i < ids.length; i++) { b = state.books[ids[i]]; if (!b) { continue; } if (b.title.length === 120) { long = ids[i]; } if (!short && b.title.length <= 12 && b.author) { short = ids[i]; } if (!nocover && !b.coverUrl) { nocover = ids[i]; } }' +
    ' var keys = Object.keys(state.notebookEntries).sort(); for (i = 0; i < keys.length; i++) { e = state.notebookEntries[keys[i]]; if (e && e.userId === u && e.register === "marginalia" && e.bookIds && e.bookIds.length && state.books[e.bookIds[0]]) { note = keys[i]; break; } }' +
    ' var tk = Object.keys(state.userThemes).sort(); for (i = 0; i < tk.length; i++) { k = state.userThemes[tk[i]]; if (k && k.userId === u && k.bookIds.length > nl) { nl = k.bookIds.length; lens = tk[i]; } }' +
    ' return { short: short, long: long, note: note, lens: lens, nocover: nocover };');
  check('LK0 a short-titled book, the 120-character title, a note on a book, a lens, a book with no cover', [!!IDS.short, !!IDS.long, !!IDS.note, !!IDS.lens, !!IDS.nocover], [true, true, true, true, true]);
  const CAT = LIB.WANT.categories.largestName;
  const ROOMS = [
    ['Home', '#home'], ['Shelf', '#books'], ['Category', '#category/' + encodeURIComponent(CAT)], ['Book', '#book/' + IDS.short],
    ['Book (long title)', '#book/' + IDS.long], ['Search', '#search'], ['Notebook', '#notebook'], ['Note', '#note/' + IDS.note],
    ['Lenses', '#lenses'], ['Lens', '#lens/' + IDS.lens], ['You', '#profile'], ['What Yumi sees', '#yumi-sees'], ['About', '#about'],
    ['#deepread', '#deepread']];
  await size(P, 390, 844);
  await go(P, '#profile');
  const MOODS = await ev(P, 'var l = document.querySelectorAll(".pf-mood-row [data-act^=\\"mood-\\"]"), o = [], i; for (i = 0; i < l.length; i++) { o.push(l[i].getAttribute("data-act").slice(5)); } return o;');
  print('  moods the app offers (its Mood row): ' + MOODS.join(', '));
  check('LK0 the Mood row offers at least two moods', MOODS.length >= 2, true);
  async function setMood(m) {
    await go(P, '#profile');
    const t = await ev(P, 'return __pg.tap(document.querySelector(' + J('.pf-mood-row [data-act="mood-' + m + '"]') + '));');
    await settle(P);
    return { tap: t, attr: await ev(P, 'return document.documentElement.getAttribute("data-mood");') };
  }

  // ------------------------------------------------------------------ what each room is checked for
  // L4 at 390: [selector, font-size, weight, letter-spacing, line-height or null]. Letter-spacing in px (em x size).
  const px = (v) => (Math.round(v * 1000) / 1000) + 'px';
  const GREET = ['.sky .greet', 36, '700', px(-0.025 * 36), px(1.06 * 36)];
  const TITLE = (sel) => [sel, 32, '700', px(-0.022 * 32), null];
  const BOOKT = (sel) => [sel, 25, '700', px(-0.02 * 25), px(1.12 * 25)];
  const SECT = (sel) => [sel, 20, '600', px(-0.012 * 20), null];
  const LABEL_ = (sel) => [sel, 11, '600', px(0.07 * 11), null];
  const DATE = ['.sky.lx-sky .lx-date', 13, '500', px(0.02 * 13), null];
  const LENSN = ['.sky .orb .l', 13, '600', null, null];
  // today's computer-width sizes (measured on origin/main 12f9ab4 at 1360, 17 Dec): kept (ruled 17 Dec)
  const WIDE_FS = { '.sky .greet': 44, '.shelf.sh3 .sh3-trow h1': 34, '.notebook.lum-amber-deep .notebook-title': 30, '.lx .lx-phd h1': 30,
    '.lx.ol.r1-search .r1-name': 34, '.lx.ol.cp .cp-name': 36, '.about .hero h1': 52, '.book-review-title': 32, '.lx.ol.bk4 .bk4-tx h2': 34,
    '.lx.ol .ol-sh h3': 22, '.shelf.sh3 .sh3-bname': 24, '.sky.lx-sky .lx-date': 12, '.sky .orb .l': 12.5, '.about .sect h2': 32,
    '.lx .lx-eyebrow': 11, '.pf-eyebrow': 11, '.note-eyebrow': 10, '.notebook .nb-leaftag': 12, '.transparency-kicker': 11, '.book-review-eyebrow': 10.5 };
  const TYPE = {
    'Home': [GREET, DATE, SECT('.lx.ol .ol-sh h3')],
    'Shelf': [TITLE('.shelf.sh3 .sh3-trow h1'), SECT('.shelf.sh3 .sh3-bname')],
    'Category': [TITLE('.lx.ol.cp .cp-name'), SECT('.lx.ol .ol-sh h3')],
    'Book': [BOOKT('.lx.ol.bk4 .bk4-tx h2'), SECT('.lx.ol .ol-sh h3')],
    'Book (long title)': [BOOKT('.lx.ol.bk4 .bk4-tx h2'), SECT('.lx.ol .ol-sh h3')],
    'Search': [TITLE('.lx.ol.r1-search .r1-name'), SECT('.lx.ol .ol-sh h3')],
    'Notebook': [TITLE('.notebook.lum-amber-deep .notebook-title'), LABEL_('.notebook .nb-leaftag')],
    'Note': [LABEL_('.note-eyebrow')],
    'Lenses': [TITLE('.lx .lx-phd h1'), LABEL_('.lx .lx-eyebrow')],
    'Lens': [SECT('.lx.ol .ol-sh h3')],
    'You': [LENSN, LABEL_('.pf-eyebrow')],
    'What Yumi sees': [LABEL_('.transparency-kicker')],
    'About': [TITLE('.about .hero h1'), SECT('.about .sect h2')],
    '#deepread': [TITLE('.book-review-title'), LABEL_('.book-review-eyebrow')]
  };
  const NEAR = (a, b) => Math.abs(parseFloat(a) - b) < 0.05;

  const LOOKED = { texts: 0, italicsYumi: new Set(), italicsReader: new Set(), types: 0 };
  async function room(name, hash, w, mood) {
    await go(P, hash);
    const tag = name + ' ' + w + ' ' + mood;
    // F and I: every element drawing its own words
    const f = await ev(P, 'return __lk.faces();');
    LOOKED.texts += f.n;
    check('F ' + tag + ': every element drawing words is in DM Sans', { notDMSans: f.nbad, first: f.bad }, { notDMSans: 0, first: [] });
    const it = await ev(P, 'return __lk.italics();');
    for (const y of it.yumi) { LOOKED.italicsYumi.add(y); }
    for (const y of it.reader) { LOOKED.italicsReader.add(y); }
    check('I ' + tag + ': no italic but Yumi\'s own words and the reader\'s own emphasis', { italic: it.nbad, first: it.bad }, { italic: 0, first: [] });
    // S: the ladder
    for (const [sel, fs, fw, ls, lh] of TYPE[name]) {
      // a room may draw part of itself a moment after it settles (the full checks run on a busy machine): wait for it
      try { await P.waitFor('!!__lk.el(' + J(sel) + ')', 6000); } catch (e) { /* measured as absent below */ }
      const t = await ev(P, 'return __lk.type(' + J(sel) + ');');
      if (!t) { check('S ' + tag + ': ' + sel + ' is on the page', false, true); continue; }
      LOOKED.types++;
      if (w === 390) {
        const got = { face: t.face, fs: NEAR(t.fs, fs) ? fs : t.fs, fw: t.fw, ls: ls === null ? null : (NEAR(t.ls, parseFloat(ls)) ? ls : t.ls), lh: lh === null ? null : (NEAR(t.lh, parseFloat(lh)) ? lh : t.lh) };
        check('S ' + tag + ': ' + sel + ' ' + fs + 'px, ' + fw + (ls ? ', ' + ls : '') + (lh ? ', line ' + lh : ''), got, { face: 'DM Sans', fs: fs, fw: fw, ls: ls, lh: lh });
      } else {
        const keep = WIDE_FS[sel];
        check('S ' + tag + ': ' + sel + ' weight ' + fw + ', today\'s size ' + keep + 'px kept', { face: t.face, fw: t.fw, fs: NEAR(t.fs, keep) ? keep : t.fs }, { face: 'DM Sans', fw: fw, fs: keep });
      }
    }
  }

  // ======================================================================== every mood, both widths
  const ATTR = {};
  for (const m of MOODS) {
    await stage('M ' + m, 'every room at 390 and 1360 in ' + m);
    await size(P, 390, 844);
    const s = await setMood(m);
    ATTR[m] = s.attr;
    check('M ' + m + ': its button tapped', s.tap, 'ok');
    for (const [w, h] of [[390, 844], [1360, 900]]) {
      await size(P, w, h);
      for (const [name, hash] of ROOMS) { await room(name, hash, w, m); }
      const tag = w + ' ' + m;

      // L2: DM Sans 700 loaded and used by the greeting
      await go(P, '#home');
      const f7 = await ev(P, 'var l = [], ok = false; document.fonts.forEach(function (f) { if (f.family.replace(/["\\x27]/g, "") === "DM Sans" && String(f.weight) === "700" && f.status === "loaded") { ok = true; } }); var g = __lk.el(".sky .greet"); return { loaded: ok, greet: g ? getComputedStyle(g).fontWeight : null, check: document.fonts.check("700 36px \\"DM Sans\\"") };');
      check('F ' + tag + ': DM Sans 700 loaded, the greeting set in it', f7, { loaded: true, greet: '700', check: true });
      // the tab bar and the wordmark
      if (w === 390) {
        const tb = await ev(P, 'var t = __lk.el(".tabbar-tab"), wm = __lk.el(".app-nav-wordmark"); return { tab: t ? getComputedStyle(t).fontWeight : null, mark: wm ? [getComputedStyle(wm).fontWeight, getComputedStyle(wm).letterSpacing] : null, fs: wm ? getComputedStyle(wm).fontSize : null };');
        const wmLs = tb.mark ? (NEAR(tb.mark[1], -0.02 * parseFloat(tb.fs)) ? 'L4' : tb.mark[1]) : null;
        check('S ' + tag + ': the tab bar\'s labels 600; the wordmark 700, -.02em', { tab: tb.tab, mark: tb.mark ? [tb.mark[0], wmLs] : null }, { tab: '600', mark: ['700', 'L4'] });
      } else {
        check('S ' + tag + ': the wordmark 700', await ev(P, 'var wm = __lk.el(".app-nav-wordmark"); return wm ? getComputedStyle(wm).fontWeight : null;'), '700');
      }

      // L6: Home, Yumi's row and Where you left off. Yumi's row (the quiet dock) is drawn only before the yes
      // (js/views.js renderHome), so the yes is withheld for this one look and given back after it
      await ev(P, 'setProfile(getCurrentUser().uid, { yumiYes: "" }); return 1;');
      await go(P, '#home');
      const page2 = await ev(P, 'return __lk.tok("--page-2");'), line = await ev(P, 'return __lk.tok("--line");'), ink = await ev(P, 'return __lk.tok("--ink");');
      for (const sel of ['.home-page.lum-amber-deep .home-ydock', '.lx.ol.r1-home .r1-feat']) {
        const c = await ev(P, 'return __lk.css(' + J(sel) + ', ["background-color", "border-top-width", "border-top-style", "border-top-color", "color", "border-top-left-radius"]);');
        check('H ' + tag + ': ' + sel + ' on --page-2, a 1px --line outline, --ink lettering, the card corner', c,
          { 'background-color': page2, 'border-top-width': '1px', 'border-top-style': 'solid', 'border-top-color': line, color: ink, 'border-top-left-radius': '14px' });
      }
      const ydText = await ev(P, 'var e = __lk.el(".home-ydock-text em"), s = __lk.el(".home-ydock-text small"); return [e ? getComputedStyle(e).color : null, s ? getComputedStyle(s).color : "none"];');
      check('H ' + tag + ': Yumi\'s row lettering --ink (her line and its small line)', ydText.map((c) => c === 'none' ? ink : c), [ink, ink]);
      const yIt = await ev(P, 'var e = __lk.el(".home-ydock-text em"); return e ? [getComputedStyle(e).fontStyle, __lk.isYumi(e)] : null;');
      if (yIt && yIt[0] === 'italic') { LOOKED.italicsYumi.add(yIt[1]); }
      check('I ' + tag + ': Yumi\'s line on Home keeps its italic (her own words)', yIt, ['italic', '.home-ydock-text em']);
      await ev(P, 'setProfile(getCurrentUser().uid, { yumiYes: "granted" }); return 1;');
      await go(P, '#home');

      // L5 corners: the sky's lower corners on Home and You (--r-sky)
      const skyHome = await ev(P, 'var s = __lk.el(".home-page.lum-amber-deep > .sky.lx-sky"); return s ? getComputedStyle(s).borderBottomLeftRadius : null;');
      await go(P, '#profile');
      const skyYou = await ev(P, 'var s = __lk.el(".pf-sky-host.lx-you-host > .sky"); return s ? getComputedStyle(s).borderBottomLeftRadius : null;');
      // from 1200 the Home sky stands full height beside the page with square corners (its layout, untouched)
      check('R ' + tag + ': the sky\'s lower corners --r-sky (20) on You' + (w === 390 ? ' and Home' : '; Home\'s full-height sky square, as before'), [skyHome, skyYou], [w === 390 ? '20px' : '0px', '20px']);
      await go(P, '#books');
      const rad = await ev(P, 'return { card: __lk.root("--r-card"), sky: __lk.root("--r-sky"), sheet: __lk.root("--r-sheet"), field: __lk.root("--r-field"), chip: __lk.root("--r-chip"),' +
        ' shelfChip: (__lk.css(".shelf.sh3 .sh3-chip", ["border-top-left-radius"]) || {})["border-top-left-radius"],' +
        ' find: (__lk.css(".shelf.sh3 .sh3-find", ["border-top-left-radius"]) || {})["border-top-left-radius"],' +
        ' plus: (__lk.css(".shelf.sh3 .sh3-add", ["border-top-left-radius"]) || {})["border-top-left-radius"],' +
        ' dots: (__lk.css(".shelf.sh3 .shelf-manage-btn", ["border-top-left-radius"]) || {})["border-top-left-radius"] };');
      check('R ' + tag + ': card 14, sky 20, sheet 18, field 12; the Shelf\'s chips and search field 12; the plus and the three dots round', rad,
        { card: '14px', sky: '20px', sheet: '18px', field: '12px', chip: '12px', shelfChip: '12px', find: '12px', plus: '50%', dots: '50%' });

      // L7: every ledge on the Shelf
      const ledges = await ev(P, 'var l = document.querySelectorAll(".shelf.sh3 .sh3-band"), o = [], i, e, s, b, T = ["--earth-1","--earth-2","--earth-3","--earth-4","--earth-5"], k = 0, tones = T.map(function (t) { return __lk.tok(t); });' +
        ' for (i = 0; i < l.length; i++) { e = l[i].querySelector(".sh3-ledge"); if (!e || !e.getBoundingClientRect().width) { continue; } s = getComputedStyle(e); b = getComputedStyle(e.parentNode, "::before");' +
        ' o.push({ h: s.height, shadow: s.boxShadow, under: b.boxShadow, tone: tones.indexOf(s.backgroundColor) === k % 5 ? "by order" : s.backgroundColor }); k++; } return o;');
      check('L ' + tag + ': there are shelves', ledges.length > 0, true);
      check('L ' + tag + ': every ledge (' + ledges.length + ') 3px, no shadow, its shelf\'s earth tone by order', ledges.filter((x) => J(x) !== J({ h: '3px', shadow: 'none', under: 'none', tone: 'by order' })), []);

      // L8: the stand-in covers on the Shelf (by order in their row), and a real one untouched
      const covers = await ev(P, 'var T = [1,2,3,4,5].map(function (n) { return __lk.tok("--earth-" + n); }), og = __lk.tok("--on-gold"), rows = document.querySelectorAll(".shelf.sh3 .sh3-covers"), n = 0, bad = [], real = null, i, j;' +
        ' for (i = 0; i < rows.length; i++) { var kids = rows[i].children; for (j = 0; j < kids.length; j++) { var face = kids[j].querySelector(".sh3-face"); if (!face) { continue; } var tt = face.querySelector(":scope > .sh3-tt");' +
        ' if (tt) { n++; var bg = getComputedStyle(face).backgroundColor, c = getComputedStyle(tt.querySelector("b")).color; if (bg !== T[j % 5] || c !== og) { bad.push(j + ": " + bg + " / " + c); } } else if (!real && face.querySelector("img")) { real = T.indexOf(getComputedStyle(face).backgroundColor) === -1 ? "not earth" : getComputedStyle(face).backgroundColor; } } }' +
        ' return { standIns: n, bad: bad.slice(0, 4), realFace: real };');
      check('C ' + tag + ': the stand-in covers on the Shelf (' + covers.standIns + ') each its earth tone by shelf order, lettering --on-gold', { some: covers.standIns > 0, bad: covers.bad }, { some: true, bad: [] });
      check('C ' + tag + ': a real cover\'s face is not an earth tone', covers.realFace, 'not earth');
      // the book page's stand-in: a book in the library with no cover
      await go(P, '#book/' + IDS.nocover);
      const bk = await ev(P, 'var cv = __lk.el(".lx.ol.bk4 .bk4-cv"); if (!cv) { return "no cover"; } return cv.querySelector(".bk4-tt") ? [getComputedStyle(cv).backgroundColor === __lk.tok("--earth-1"), getComputedStyle(cv.querySelector(".bk4-tt b")).color === __lk.tok("--on-gold")] : "a real cover";');
      check('C ' + tag + ': a book with no cover shows a stand-in on its page', Array.isArray(bk), true);
      if (Array.isArray(bk)) { check('C ' + tag + ': the book page\'s stand-in cover earth, lettering --on-gold', bk, [true, true]); }

      // L9: Notebook
      await go(P, '#notebook');
      const nb = await ev(P, 'var b = document.querySelector(".notebook .notebook-title-block"), e = b && b.querySelector(".eyebrow"), p = document.querySelector(".notebook .notebook-intro"), t = document.body.innerText;' +
        ' return { eyebrow: !!(e && e.getBoundingClientRect().height), intro: !!(p && p.getBoundingClientRect().height), privateLabel: t.indexOf("Structurally private") !== -1, title: !!__lk.el(".notebook-title") };');
      check('N ' + tag + ': the "Structurally private" label and the instruction paragraph not shown; the title is', nb, { eyebrow: false, intro: false, privateLabel: false, title: true });

      // L10: You
      await go(P, '#profile');
      const you = await ev(P, 'var n = __lk.el(".pf-name"), c = __lk.el(".pf-counts"), v = document.querySelector(".pf-preview-link"), h = document.querySelector(".pf-taphint"), cs = c ? getComputedStyle(c) : null;' +
        ' return { full: n ? n.scrollWidth <= n.clientWidth + 1 && getComputedStyle(n).textOverflow !== "ellipsis" && getComputedStyle(n).whiteSpace !== "nowrap" : null, visitor: !!(v && v.getBoundingClientRect().height), hint: !!(h && h.getBoundingClientRect().height), stats: cs ? [cs.color === __lk.tok("--ink"), cs.fontSize] : null };');
      check('Y ' + tag + ': the name in full, no "preview as visitor", no tap hint, the stats line --ink 14px', you, { full: true, visitor: false, hint: false, stats: [true, '14px'] });
      const LONG = 'Evangelina Rosalind Montgomery-Abernathy Okafor';   // 46 characters, one display name
      await ev(P, 'setProfile(getCurrentUser().uid, { displayNameOverride: ' + J(LONG) + ' }); return 1;');
      await go(P, '#profile');
      // in full: no ellipsis, no sideways overflow of its own, and no ancestor that clips it cuts any of it off
      const yl = await ev(P, 'var n = __lk.el(".pf-name"), r = n.getBoundingClientRect(), a = n.parentElement, clip = "";' +
        ' while (a && a !== document.documentElement) { var s = getComputedStyle(a); if (s.overflowX !== "visible" || s.overflowY !== "visible") { var q = a.getBoundingClientRect(); if (r.top < q.top - 1 || r.bottom > q.bottom + 1 || r.left < q.left - 1 || r.right > q.right + 1) { clip = __pg.name(a); break; } } a = a.parentElement; }' +
        ' return { text: n.textContent, inFull: n.scrollWidth <= n.clientWidth + 1 && getComputedStyle(n).textOverflow !== "ellipsis", clippedBy: clip, lines: Math.round(r.height / parseFloat(getComputedStyle(n).lineHeight)), onPage: r.right <= document.documentElement.clientWidth + 1 };');
      print('  ' + tag + ' a 46-character name: ' + yl.lines + ' line(s)');
      check('Y ' + tag + ': a 46-character name shows in full, on the page', { text: yl.text, inFull: yl.inFull, clippedBy: yl.clippedBy, onPage: yl.onPage }, { text: LONG, inFull: true, clippedBy: '', onPage: true });
      await ev(P, 'setProfile(getCurrentUser().uid, { displayNameOverride: "" }); return 1;');

      // Capture, open: its faces and italics
      await go(P, '#notebook');
      if (w === 390) {
        await ev(P, 'return __pg.tap(document.querySelector(".tabbar-tab[data-tab=\\"capture\\"]"));'); await settle(P);
        const cap = await ev(P, 'return { open: !!document.querySelector("#capSheet.is-open"), f: __lk.faces(), i: __lk.italics(), title: __lk.type("#capTitle"), corner: getComputedStyle(document.getElementById("capSheet")).borderTopLeftRadius, foot: getComputedStyle(document.getElementById("capSheet")).borderBottomLeftRadius };');
        check('F ' + tag + ': Capture open, every word in DM Sans, no italic', { open: cap.open, faces: cap.f.nbad, first: cap.f.bad, italic: cap.i.nbad }, { open: true, faces: 0, first: [], italic: 0 });
        check('R ' + tag + ': the Capture sheet\'s corners --r-sheet (18) above, square below', [cap.corner, cap.foot], ['18px', '0px']);
        await ev(P, 'try { capClose(); } catch (e) {} return 1;'); await settle(P);
      }

      // E: the reader's own emphasis, drawn by the app's renderer beside the real box (the note page, the Notebook's list,
      // the writing canvas): an em and an i italic, the plain words around them upright
      for (const [hash, beside, what, open] of [['#note/' + IDS.note, '.note-body', 'a note\'s body on its page'], ['#notebook', '.notebook .notebook-entry-body', 'a note\'s body in the Notebook\'s list'], ['#note/' + IDS.note, '.wc-input', 'the writing canvas (the note\'s own editor, opened by "Edit this note", left unsaved)', '.note-edit-btn']]) {
        await go(P, hash);
        if (open) { await ev(P, 'return __pg.tap(__lk.el(' + J(open) + '));'); await settle(P); }
        try { await P.waitFor('!!__lk.el(' + J(beside) + ')', 6000); } catch (e) { /* measured as absent below */ }
        const em = await ev(P, 'return __lk.emph(' + J(beside) + ');');
        if (em) { for (const k of ['em', 'i']) { if (em[k] === 'italic') { LOOKED.italicsReader.add(beside + ' ' + k); } } }
        check('E ' + tag + ': the reader\'s own emphasis italic in ' + what + ' (' + beside + '), the words around it upright', em, { em: 'italic', i: 'italic', plain: 'normal' });
      }
    }

    // G: Home's lens names against the greeting, over a full turn of the sky, at 390 and 320; 1360 printed
    for (const [w, h] of [[390, 844], [320, 700], [1360, 900]]) {
      await size(P, w, h);
      await go(P, '#home');
      const sw = await ev(P, 'return __lk.sweep();');
      const tag = w + ' ' + m;
      if (!sw) { check('G ' + tag + ': Home has a sky to turn', false, true); continue; }
      const names = Object.keys(sw.R);
      print('  G ' + tag + ': ' + names.map((n) => n.slice(0, 14) + ' ' + sw.R[n].maxLines + 'L shown ' + sw.R[n].shown + '/48 gap ' + sw.R[n].minGap).join(' | '));
      if (w === 1360) {
        print('  G ' + tag + ' (not checked, ruled "check 1360 too and report"): meets the greeting at ' + sw.hits.length + ' of the angles (the greeting is checked at 390 and 320 only); over two lines ' + sw.over.length + (sw.hits.length ? '; first: ' + sw.hits[0] : ''));
      }
      const LONGL = names.find((n) => n.length === 85), RIV = 'Rivers and the People Who Wait by Them';
      check('G ' + tag + ': the six lenses named on Home, "' + RIV + '" and the 85-character name shown at some angle', { n: names.length, rivers: !!(sw.R[RIV] && sw.R[RIV].shown), long85: !!(LONGL && sw.R[LONGL].shown) }, { n: 6, rivers: true, long85: true });
      if (w !== 1360) { check('G ' + tag + ': over a full turn of the sky (48 angles) no shown lens name meets the greeting', sw.hits.slice(0, 4), []); }
      check('G ' + tag + ': over a full turn no shown lens name is more than two lines', sw.over.slice(0, 4), []);
      // the cut (ruled 17 Dec): two lines ending in an ellipsis (the clamp on, the words past it cut), the words all still in
      // the page and in the lens's button name; a name that fits shows whole
      const L = LONGL ? sw.R[LONGL] : {}, RV = sw.R[RIV] || {};
      check('G ' + tag + ': the 85-character name shows two lines ending in an ellipsis, every time it is shown; its words all in the page and its button', { lines: L.maxLines, cutEveryTime: L.cut === L.shown && L.shown > 0, clamp: L.clamp, inPage: !!LONGL, named: L.named }, { lines: 2, cutEveryTime: true, clamp: '2', inPage: true, named: true });
      check('G ' + tag + ': "' + RIV + '" shows whole (two lines, nothing cut)', { lines: RV.maxLines, cut: RV.cut, whole: RV.whole === RV.shown }, { lines: 2, cut: 0, whole: true });
      check('G ' + tag + ': every name that fits in two lines shows whole', names.filter((n) => n.length !== 85 && sw.R[n].cut), []);
    }
    // the lens's own page shows the 85-character name in full
    await size(P, 390, 844);
    const lid = await ev(P, 'var u = getCurrentUser().uid, k; for (k in state.userThemes) { if (state.userThemes[k] && state.userThemes[k].userId === u && (state.userThemes[k].name || "").length === 85) { return k; } } return null;');
    await go(P, '#lens/' + lid);
    check('G 390 ' + m + ': the 85-character lens\'s own page shows its name in full', await ev(P, 'var n = state.userThemes[' + J(lid) + '].name, l = document.querySelectorAll("h1, h2, .lx-ln, .ol-name"), i; for (i = 0; i < l.length; i++) { if (l[i].textContent.indexOf(n) !== -1 && l[i].getBoundingClientRect().height > 0 && getComputedStyle(l[i]).webkitLineClamp === "none" && (getComputedStyle(l[i]).overflow === "visible" || l[i].scrollHeight <= l[i].clientHeight + 1)) { return "in full"; } } return "not found whole";'), 'in full');
  }
  check('M every mood proved by the page\'s attribute, no two alike', new Set(MOODS.map((m) => String(ATTR[m]))).size, MOODS.length);

  // ======================================================================== L12: the one scale value
  await stage('K', 'L12: --type-scale 1.15 makes every L4 size 1.15 times; back to 1, each is its L4 figure');
  await setMood(MOODS[0]);
  await size(P, 390, 844);
  const SCALED = [['#home', GREET], ['#home', DATE], ['#home', SECT('.lx.ol .ol-sh h3')], ['#books', TITLE('.shelf.sh3 .sh3-trow h1')], ['#books', SECT('.shelf.sh3 .sh3-bname')],
    ['#book/' + IDS.short, BOOKT('.lx.ol.bk4 .bk4-tx h2')], ['#book/' + IDS.long, BOOKT('.lx.ol.bk4 .bk4-tx h2')], ['#notebook', TITLE('.notebook.lum-amber-deep .notebook-title')],
    ['#notebook', LABEL_('.notebook .nb-leaftag')], ['#lenses', TITLE('.lx .lx-phd h1')], ['#profile', LENSN], ['#search', TITLE('.lx.ol.r1-search .r1-name')]];
  const readAll = async () => { const o = []; for (const [h, t] of SCALED) { await go(P, h); const r = await ev(P, 'return __lk.type(' + J(t[0]) + ');'); o.push(r ? parseFloat(r.fs) : null); } return o; };
  const baseSize = async () => { await go(P, '#home'); return ev(P, 'return parseFloat(getComputedStyle(document.body).fontSize);'); };
  check('K nothing in the app sets the scale value: it reads 1', await ev(P, 'return [__lk.root("--type-scale"), document.documentElement.style.getPropertyValue("--type-scale")];'), ['1', '']);
  const at1 = await readAll(), b1 = await baseSize();
  await ev(P, 'document.documentElement.style.setProperty("--type-scale", "1.15"); return 1;');
  const at115 = await readAll(), b115 = await baseSize();
  await ev(P, 'document.documentElement.style.removeProperty("--type-scale"); return 1;');
  const back = await readAll(), b1b = await baseSize();
  print('  sizes at 1:    ' + at1.join(', ') + '; the base ' + b1);
  print('  sizes at 1.15: ' + at115.join(', ') + '; the base ' + b115);
  const want = SCALED.map(([, t]) => t[1]);
  check('K at 1 every L4 size is its figure, and the base reading size 16px', { sizes: at1.map((v, i) => NEAR(v, want[i]) ? want[i] : v), base: b1 }, { sizes: want, base: 16 });
  check('K at 1.15 every L4 size grows 1.15 times, and the base with them', { sizes: at115.map((v, i) => NEAR(v, want[i] * 1.15) ? 'x1.15' : v), base: NEAR(b115, 16 * 1.15) ? 'x1.15' : b115 }, { sizes: want.map(() => 'x1.15'), base: 'x1.15' });
  check('K back to 1, every size its figure again', { sizes: back.map((v, i) => NEAR(v, want[i]) ? want[i] : v), base: b1b }, { sizes: want, base: 16 });

  // ======================================================================== the end
  await stage('LK9', 'what the suite measured; Yumi\'s italics found; the library unchanged; no page errors');
  print('  measured: ' + LOOKED.texts + ' word-drawing elements, ' + LOOKED.types + ' ladder probes; Yumi\'s italics seen: ' + [...LOOKED.italicsYumi].join(', ') + '; the reader\'s emphasis seen italic: ' + [...LOOKED.italicsReader].join(', '));
  check('LK9 the reader\'s own emphasis was seen italic in all three places (the note page, the Notebook\'s list, the writing canvas)', ['.note-body', '.notebook .notebook-entry-body', '.wc-input'].map((b) => LOOKED.italicsReader.has(b + ' em')), [true, true, true]);
  check('LK9 it measured something (word-drawing elements, ladder probes)', LOOKED.texts > 1000 && LOOKED.types > 40, true);
  check('LK9 Yumi\'s line on Home was seen italic (her own words keep it)', LOOKED.italicsYumi.has('.home-ydock-text em'), true);
  check('LK9 the library in the cloud: 150 books, 30 notes, 6 lenses', [rig.cloud.books(U).length, Object.keys(rig.cloud.notes(U)).length, Object.keys(rig.cloud.lens_names(U)).length], [150, 30, 6]);
  const errs = P.errors.splice(0).concat(await ev(P, 'return __pg.errs.splice(0);'));
  check('LK9 no page errors and no console.error', errs.map((e) => String(e).split('\n')[0].slice(0, 140)), []);
});
