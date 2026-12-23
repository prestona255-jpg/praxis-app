// Praxis rig -- suite look-1b: THE NEW LOOK, PART 2, EVENING AND THE SKY (LOOK-1b, ruled 4 Dec 2026, amended 19 Dec;
// docs/checkpoints/look-1b-evening-sky.md). On the standard test library (tools/rig/fixtures/library/library.js), at one
// phone width (390 x 844) and one computer width (1360 x 900), in Day and Evening (read from the app's Mood row), it checks:
//   W  the Mood row shows "Evening" and "Day", no reader-facing "Night" for the mood in any room; theme-color per mood
//   V  E2 as amended by LOOK-1c (22 Dec 2026): Evening's own values (Night's dark brown for the page, the surfaces, the
//      lettering, the lines, the gold ink, Yumi's panel, the light, the Bloom and the shadows; the sky's colour); with
//      exactly those put back to Day's, every element in every room computes the same colours, backgrounds and borders
//      as in Day (Evening's one other colour rule there, About's diagrams, is put back with them: its two names inherit
//      again); nothing reads prefers-color-scheme. Both passes are read once the room has finished drawing (no
//      image loading, the same element count over two reads; every sky held at its first frame, as the machine's reduced
//      motion would hold it) and matched element to element by key; an element in one
//      pass and not the other fails and is named (the push of 20 Dec, run #48)
//   B  E4 as amended 19 and 20 Dec (the Book page joins; lettering may sit in the fade if, in its own colour, it reads 4.5
//      to 1 or better over its whole box; the open lens's top bar and status strip take the sky, its head as on
//      origin/main), each room the band reaches, at 390: the sky is solid from the top of the screen to 12px
//      below the room's title block (within 1px), the fade is 64px, the band owns no canvas and calls no sky; every
//      piece of lettering and every control on the solid part is 4.5 to 1 or better against the sky (its lightest
//      streak); lettering in the fade has its own ground or reads 4.5 to 1 in its own colour; the top bar see-through. At
//      1360 no band and today's top bar. The rooms waiting for their own builds have no band; the suite prints, for each,
//      what would sit in the fade, its ratio there, and whether it would pass under the amended rule.
//   Y  E5 and W1, You: the sky reaches the top of the screen, the name in full on the sky in its white, no dark block;
//      behind the name row or the stats line, the stats line 4.5 to 1 on the page; at 1360 and with ?sky=brown (no
//      blue sky behind it) the name on the page in its ink, 4.5 to 1; the value chips 4.5 to 1 (review of 19 Dec)
//   F  E3 as amended 20 Dec: Day's foot fades over its last 56px, Evening's is the rose glow; Home's counts, hint and door
//      row (an offer lent in memory; the row has its own sky-coloured ground, its box as on origin/main) and You's hint
//      read 4.5 to 1 or better; F2 the counts and the hint clear the 56px fade at 320, 360, 390 and 430
//   V  also index.html's color-scheme reads "dark" and its own head script turns it to "light" for a Day reader before
//      any stylesheet or body is read: a field drawn from that head alone is light in Day, dark in Evening (LOOK-1c, ruled 22 Dec)
//   T  W2 each Notebook tab 12px in both moods; round things still round
//   R  E8: "Her reading" upright and Yumi's question italic on an open lens; the 85-character lens name and the
//      120-character book title still 4.5 to 1
//   C  all text in Evening 4.5 to 1 against its own ground, where that ground is one colour
//   M  reduce motion: the band has no animation or transition
//   K  --type-scale at 1.15 (here only, report): lettering on the band, its contrast and any cut-off; then back to 1
// It must fail on origin/main (7038b9c) and pass on the branch. It writes nothing but the library and the yes to Yumi;
// the library's hash is checked.
// Run alone: powershell -NoProfile -ExecutionPolicy Bypass -File tools/checks.ps1 -Only look-1b
// The README's seven behaviours: none (a look build: it reads).
// Rig code, not app code: the app's ES3 rule does not bind it.
'use strict';

rigSuite(async function () {
  (0, eval)(await (await fetch('/__rig/fixtures/library/library.js', { cache: 'no-store' })).text());   // PraxisLibrary
  const LIB = PraxisLibrary, U = LIB.uid;
  const LATCHES_OPEN = 'booksLoaded === true && themesLoaded === true && notebookLoaded === true';
  print('== LOOK-1b Evening and the sky, on ' + LABEL + ' ==');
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
    await settle(d); await ev(d, 'window.scrollTo(0, 0); return 1;'); await settle(d); await d.wait(250);
  };
  // V's wait (PUSH OF 20 DEC, RUN #48): the room has finished drawing when no image is still loading (every lazy one asked
  // for: __lb.drawStep) and the element count is the same over two reads, a settle apart. Not a fixed sleep. Past
  // DRAWN_MAX it gives up and says so, and check V fails on that line.
  const DRAWN_MAX = 20000;
  const drawn = async (d) => {
    const t0 = Date.now(); let prev = -1, s = null, reads = 0;
    for (;;) {
      s = await d.ev('__lb.drawStep()'); reads++;
      if (s.p === 0 && s.n === prev) { return { ok: true, ms: Date.now() - t0, n: s.n, p: 0, reads: reads }; }
      prev = s.p === 0 ? s.n : -1;
      if (Date.now() - t0 > DRAWN_MAX) { return { ok: false, ms: Date.now() - t0, n: s.n, p: s.p, reads: reads }; }
      await settle(d);
    }
  };
  // V's comparison: two __lb.snap() reads matched by key. An element in one read and not the other fails and is named;
  // so does any colour that differs on an element in both (canvases' own colours aside, as before).
  const SNAPCOL = ['color', 'background-color', 'background-image', 'border-top-color', 'border-bottom-color', '-webkit-text-fill-color', 'fill', 'stroke', 'box-shadow', 'outline-color'];
  const vCompare = (day, back) => {
    const tail = (k) => k.split('>').slice(-4).join('>');
    const DB = new Map(day.map((r) => [r[0], r])), BB = new Map(back.map((r) => [r[0], r]));
    const only1 = day.filter((r) => !BB.has(r[0])), only2 = back.filter((r) => !DB.has(r[0])), styled = [];
    for (const r of day) {
      const q = BB.get(r[0]); if (!q || /^canvas/.test(r[1])) { continue; }
      for (let k = 2; k < r.length; k++) { if (r[k] !== q[k]) { styled.push(r[1] + ' (' + tail(r[0]) + ') ' + SNAPCOL[k - 2] + ' day ' + String(r[k]).slice(0, 60) + ' / evening-as-day ' + String(q[k]).slice(0, 60)); break; } }
    }
    const lines = [];
    if (only1.length || only2.length || styled.length) { lines.push(day.length + ' elements in Day, ' + back.length + ' in Evening-as-Day: ' + only1.length + ' only in Day, ' + only2.length + ' only in Evening-as-Day, ' + styled.length + ' draw differently'); }
    only1.slice(0, 4).forEach((r) => lines.push('only in Day: ' + r[1] + ' (' + tail(r[0]) + ')'));
    only2.slice(0, 4).forEach((r) => lines.push('only in Evening-as-Day: ' + r[1] + ' (' + tail(r[0]) + ')'));
    styled.slice(0, 6).forEach((s) => lines.push(s));
    return { lines: lines, only1: only1.length, only2: only2.length, styled: styled.length };
  };

  // ------------------------------------------------------------------ the page side: one object, __lb
  const LB = '(function () { if (window.__lb) { return "in"; } var B = window.__lb = {};' +
    ' function rgb(c) { var cs = String(c).match(/color\\(srgb ([^)]+)\\)/); if (cs) { var q = cs[1].split(/[ \\/]+/).filter(Boolean).map(parseFloat); return { r: q[0] * 255, g: q[1] * 255, b: q[2] * 255, a: q.length > 3 ? q[3] : 1 }; } var m = String(c).match(/rgba?\\(([^)]+)\\)/); if (!m) { var h = String(c).trim().match(/^#([0-9a-f]{6})$/i); if (h) { return { r: parseInt(h[1].slice(0, 2), 16), g: parseInt(h[1].slice(2, 4), 16), b: parseInt(h[1].slice(4, 6), 16), a: 1 }; } return null; } var p = m[1].split(/[ ,\\/]+/).filter(Boolean).map(parseFloat); return { r: p[0], g: p[1], b: p[2], a: p.length > 3 ? p[3] : 1 }; }' +
    ' B.rgb = rgb;' +
    ' function lin(v) { v = v / 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }' +
    ' function lum(c) { return 0.2126 * lin(c.r) + 0.7152 * lin(c.g) + 0.0722 * lin(c.b); }' +
    ' B.lum = lum;' +
    ' B.ratioC = function (a, b) { var l1 = lum(a), l2 = lum(b); return Math.round(((Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05)) * 100) / 100; };' +
    ' B.over = function (fg, bg) { var a = fg.a; return { r: fg.r * a + bg.r * (1 - a), g: fg.g * a + bg.g * (1 - a), b: fg.b * a + bg.b * (1 - a), a: 1 }; };' +
    ' B.mix = function (a, b, t) { return { r: a.r + (b.r - a.r) * t, g: a.g + (b.g - a.g) * t, b: a.b + (b.b - a.b) * t, a: 1 }; };' +
    // a token resolved to rgb by painting it
    ' B.tok = function (n) { var p = document.createElement("i"); p.style.cssText = "position:absolute;width:0;height:0;color:var(" + n + ")"; document.body.appendChild(p); var c = getComputedStyle(p).color; p.parentNode.removeChild(p); return c; };' +
    ' B.root = function (n) { return getComputedStyle(document.documentElement).getPropertyValue(n).trim(); };' +
    ' B.shown = function (e) { var r = e.getBoundingClientRect(); if (r.width < 1 || r.height < 1) { return false; } var a = e; while (a && a.nodeType === 1) { var s = getComputedStyle(a); if (s.display === "none" || s.visibility === "hidden" || +s.opacity === 0) { return false; } a = a.parentElement; } return true; };' +
    ' B.el = function (sel) { var l = document.querySelectorAll(sel), i; for (i = 0; i < l.length; i++) { if (B.shown(l[i])) { return l[i]; } } return null; };' +
    ' function own(e) { var n = e.firstChild; while (n) { if (n.nodeType === 3 && /\\S/.test(n.nodeValue)) { return true; } n = n.nextSibling; } return false; }' +
    ' B.own = own;' +
    // lettering and controls: an element drawing its own words, a button, a link, a field, a switch
    ' B.things = function (root) { var all = (root || document.getElementById("app")).querySelectorAll("*"), o = [], i; for (i = 0; i < all.length; i++) { var e = all[i]; if (/^(SCRIPT|STYLE|NOSCRIPT|TEMPLATE)$/.test(e.tagName)) { continue; } var ctl = /^(BUTTON|A|INPUT|SELECT|TEXTAREA|LABEL)$/.test(e.tagName) || e.getAttribute("role") === "button" || e.getAttribute("role") === "switch"; if ((own(e) || ctl) && B.shown(e)) { o.push(e); } } return o; };' +
    // the first ground behind an element that paints a colour (its own included); null when an image or gradient comes first
    ' B.ground = function (e) { var a = e; while (a && a.nodeType === 1) { var s = getComputedStyle(a); if (s.backgroundImage !== "none" && !/^url\\(/.test(s.backgroundImage) && a !== e) { return { el: __pg.name(a), img: true }; } var c = rgb(s.backgroundColor); if (c && c.a > 0.95) { return { el: __pg.name(a), c: c, self: a === e }; } a = a.parentElement; } return { el: "html", c: rgb(getComputedStyle(document.documentElement).backgroundColor), self: false }; };' +
    ' B.opaqueOwn = function (e, stop) { var a = e; while (a && a !== stop && a.nodeType === 1) { var c = rgb(getComputedStyle(a).backgroundColor); if (c && c.a > 0.95) { return __pg.name(a); } if (getComputedStyle(a).backgroundImage !== "none") { return __pg.name(a); } a = a.parentElement; } return ""; };' +
    ' B.textColor = function (e) { var s = getComputedStyle(e), f = s.webkitTextFillColor && rgb(s.webkitTextFillColor); return (f && f.a > 0) ? f : rgb(s.color); };' +
    // a snapshot of every element: colours, grounds, borders, images. Each row starts with the element's KEY, its path
    // from body by tag, class and place among like siblings (tag and class the same), so two passes are matched element
    // to element by key, never by index (PUSH OF 20 DEC, RUN #48: one late cover shifted every index after it); then its
    // name; then the colours. Ids stay out of the key: the sky's gradients take a new id each time a room draws.
    ' B.snap = function () { var o = []; function walk(p, path) { var e = p.firstElementChild, seen = {}; while (e) { if (!(e.classList && e.classList.contains("pf-mood-row"))) { var cl = (e.getAttribute("class") || "").trim().split(/\\s+/).filter(Boolean).join("."), t = e.tagName.toLowerCase() + (cl ? "." + cl : ""), key = path + ">" + t + ":" + (seen[t] = (seen[t] || 0) + 1), s = getComputedStyle(e); o.push([key, __pg.name(e), s.color, s.backgroundColor, s.backgroundImage.slice(0, 400).replace(/url\\(\"#[^\"]*\"\\)/g, "url(#)"), s.borderTopColor, s.borderBottomColor, s.webkitTextFillColor, String(s.fill).replace(/url\\(\"#[^\"]*\"\\)/g, "url(#)"), String(s.stroke).replace(/url\\(\"#[^\"]*\"\\)/g, "url(#)"), s.boxShadow.slice(0, 200), s.outlineColor]); walk(e, key); } e = e.nextElementSibling; } } walk(document.body, "body"); return o; };' +
    // V's still skies: on a machine that does not reduce motion the sky engine (js/hand.js) turns every sky a little each
    // frame (S.tick -> S.place), re-ordering its marks, so two reads a moment apart never hold the same sky. While on,
    // every sky holds where it is (its tick does nothing, as hand.js's own reduced motion makes it): the skies that
    // exist (Home's and You's are kept from visit to visit, js/views.js lxSkyHost) and every sky born afterwards, so V
    // compares every mark by key in both passes. Off gives each sky its own tick back. Answers how many skies it holds.
    ' B.stillSkies = function (on) { var K = window.PraxisHand && PraxisHand.skies, i, n = 0; if (!K) { return -1; } function hold(S) { if (!S.__lbTick) { S.__lbTick = S.tick; S.tick = function () {}; } } if (on) { for (i = 0; i < K.length; i++) { hold(K[i]); } K.push = function () { var j; for (j = 0; j < arguments.length; j++) { hold(arguments[j]); } return Array.prototype.push.apply(this, arguments); }; } else { delete K.push; } for (i = 0; i < K.length; i++) { if (K[i].__lbTick) { n++; if (!on) { K[i].tick = K[i].__lbTick; delete K[i].__lbTick; } } } return n; };' +
    // one read of "has the room finished drawing": every lazy image in the page asked for now (a cover below the fold
    // otherwise loads, or fails into its stand-in title, only when the browser's own timing reaches it), how many images
    // are still loading, and how many elements there are
    ' B.drawStep = function () { var l = document.querySelectorAll("img"), p = 0, i; for (i = 0; i < l.length; i++) { if (l[i].getAttribute("loading") === "lazy") { l[i].setAttribute("loading", "eager"); } if (!l[i].complete) { p++; } } return { n: document.body.querySelectorAll("*").length, p: p }; };' +
    ' B.colorScheme = function () { var hits = [], ss = document.styleSheets, i; function walk(rs) { var j; for (j = 0; j < rs.length; j++) { var r = rs[j]; if (r.media && /prefers-color-scheme/.test(r.media.mediaText)) { hits.push(r.media.mediaText); } if (r.cssRules) { walk(r.cssRules); } } } for (i = 0; i < ss.length; i++) { try { walk(ss[i].cssRules); } catch (x) {} } return hits; };' +
    // the band's colour at height y for a band whose solid part ends at "solid" (Day: the sky fading evenly to the page
    // over 64px; Evening: its five stops, then the page); streaks left out (they only lighten the solid part)
    ' B.bandAt = function (solid, y) { var sky = rgb(B.tok("--sky-blue")), page = rgb(B.tok("--page")), eve = document.documentElement.getAttribute("data-mood") !== "day", f = Math.max(0, Math.min(1, (y - solid) / 64)), EV = [[0, "#0A1730"], [0.2, "#2C2560"], [0.4, "#7A3F88"], [0.62, "#CF6B8E"], [1, null]], j; if (!eve) { return B.mix(sky, page, f); } for (j = 0; j < EV.length - 1; j++) { if (f <= EV[j + 1][0]) { var a = rgb(EV[j][1]), c = EV[j + 1][1] ? rgb(EV[j + 1][1]) : page; return B.mix(a, c, (f - EV[j][0]) / (EV[j + 1][0] - EV[j][0])); } } return page; };' +
    // the worst ratio of an element's own colour over the band, across its box (2px steps)
    ' B.worstOnBand = function (e, solid, fade) { var r = e.getBoundingClientRect(), fg = B.textColor(e), w = 99, y; for (y = Math.max(r.top, solid); y <= Math.min(r.bottom, fade); y += 2) { var bg = B.bandAt(solid, y); w = Math.min(w, B.ratioC(B.over(fg, bg), bg)); } return w; };' +
    ' return "in"; })()';

  // ======================================================================== setup
  await stage('LB0', 'the library loaded; the moods read from the app');
  const P = await (await rig.device('phone').open()).sign_in(U);
  await P.waitFor(LATCHES_OPEN, 40000);
  check('LB0 the page side is in (the phone gate\'s page helpers, and this suite\'s)', [await P.ev(PAGE), await P.ev(LB)], ['caught', 'in']);
  check('LB0 the lookups answer here', await P.ev(STUBS), 'stubbed');
  const RM = await P.ev(motion('on'));
  check('LB0 reduced motion forced on (every sheet settled when measured)', motionTook(RM), motionWant('on', RM));
  await ev(P, INTROS); await P.wait(400);
  const lib = await P.ev(LIB.LOAD);
  check('LB0 the library, by its hash', lib.hash, lib.want);
  check('LB0 the library holds what section D lists', lib.counts, lib.wantCounts);
  await ev(P, 'setProfile(getCurrentUser().uid, { yumiYes: "granted" }); return 1;');
  for (let i = 0; i < 300 && rig.cloud.books(U).length < 150; i++) { await sleep(100); }
  await P.wait(800);
  const IDS = await ev(P, 'var u = getCurrentUser().uid, ids = state.userBooks[u].bookIds, i, b, short = null, long = null, k, e, note = null, lens = null, lens85 = null, nl = -1;' +
    ' for (i = 0; i < ids.length; i++) { b = state.books[ids[i]]; if (!b) { continue; } if (b.title.length === 120) { long = ids[i]; } if (!short && b.title.length <= 12 && b.author) { short = ids[i]; } }' +
    ' var keys = Object.keys(state.notebookEntries).sort(); for (i = 0; i < keys.length; i++) { e = state.notebookEntries[keys[i]]; if (e && e.userId === u && e.register === "marginalia" && e.bookIds && e.bookIds.length && state.books[e.bookIds[0]]) { note = keys[i]; break; } }' +
    ' var tk = Object.keys(state.userThemes).sort(); for (i = 0; i < tk.length; i++) { k = state.userThemes[tk[i]]; if (k && k.userId === u) { if (k.bookIds.length > nl) { nl = k.bookIds.length; lens = tk[i]; } if (k.name && k.name.length === 85) { lens85 = tk[i]; } } }' +
    ' return { short: short, long: long, note: note, lens: lens, lens85: lens85 };');
  check('LB0 a short-titled book, the 120-character title, a note, a lens, the 85-character lens', [!!IDS.short, !!IDS.long, !!IDS.note, !!IDS.lens, !!IDS.lens85], [true, true, true, true, true]);
  const CAT = LIB.WANT.categories.largestName;
  const ROOMS = [
    ['Home', '#home'], ['Shelf', '#books'], ['Category', '#category/' + encodeURIComponent(CAT)], ['Book', '#book/' + IDS.short],
    ['Book (long title)', '#book/' + IDS.long], ['Search', '#search'], ['Notebook', '#notebook'], ['Note', '#note/' + IDS.note],
    ['Lenses', '#lenses'], ['Lens', '#lens/' + IDS.lens], ['Lens (85 characters)', '#lens/' + IDS.lens85], ['You', '#profile'],
    ['What Yumi sees', '#yumi-sees'], ['About', '#about'], ['#deepread', '#deepread']];
  // E4: the rooms the band reaches, each by the element that draws it (its lowest title element) and the title block
  const BAND = {
    'Shelf': { anchor: '.shelf.sh3 .sh3-count', block: ['.shelf.sh3 .sh3-trow h1', '.shelf.sh3 .sh3-acts > *', '.shelf.sh3 .sh3-count'] },
    'Search': { anchor: '.lx.ol.r1-search .r1-name', block: ['.lx.ol.r1-search .r1-head .ol-back', '.lx.ol.r1-search .r1-name'] },
    'Lenses': { anchor: '.lx.lx-page .lx-phd .lx-back', block: ['.lx.lx-page .lx-phd .lx-back', '.lx.lx-page .lx-phd h1'] },
    'Notebook': { anchor: '.notebook.lum-amber-deep .notebook-head', block: ['.notebook.lum-amber-deep .notebook-title'] },
    'About': { anchor: '.about', block: ['.app-nav'], topBarOnly: true }
  };
  const BAND_SEL = '.shelf.sh3 .sh3-count,.lx.ol.r1-search .r1-name,.lx.lx-page .lx-phd .lx-back,.notebook.lum-amber-deep .notebook-head,.about,.lx.ol.bk4:not(.bk4a) .bk4-head > .ol-bar';
  // the rooms waiting for their own room builds (ruled 20 Dec), each by the title block whose fade would hold lettering;
  // the suite re-measures each under the amended rule (item 3) and prints whether it would now pass in this mood
  const OUT = {
    // the Book page was ruled in on 20 Dec and is held out: its title is centred beside the cover and rises with its
    // length; the suite measures where the band would leave it (the 120-character title, and the lent titles below)
    'Book': ['.lx.ol.bk4 .bk4-head > .ol-bar'], 'Book (long title)': ['.lx.ol.bk4 .bk4-head > .ol-bar'],
    'Category': ['.lx.ol.cp .ol-back', '.lx.ol.cp .cp-kick', '.lx.ol.cp .cp-name', '.lx.ol.cp .cp-au'],
    'Note': ['.note-surface .note-back', '.note-surface .note-eyebrow'], 'Lens': ['.lx.ol .ol-band h2', '.lx.ol .ol-band .ol-sub'],
    'What Yumi sees': ['.transparency-kicker', '.transparency-title'], '#deepread': ['.library-cleanup > .book-review-eyebrow:first-child', '.book-review-title']
  };

  await size(P, 390, 844);
  await go(P, '#profile');
  const MOODS = await ev(P, 'var l = document.querySelectorAll(".pf-mood-row [data-act^=\\"mood-\\"]"), o = [], i; for (i = 0; i < l.length; i++) { o.push([l[i].getAttribute("data-act").slice(5), l[i].textContent.trim()]); } return o;');
  print('  moods the app offers (its Mood row): ' + MOODS.map((m) => m[0] + '="' + m[1] + '"').join(', '));
  check('W the Mood row reads Evening and Day (E7); the stored names stay night and day', MOODS, [['night', 'Evening'], ['day', 'Day']]);
  const NAME = { night: 'Evening', day: 'Day' };
  const FOOT = {}, CBAD = {}, OUTPASS = {};
  // boxes on origin/main (7038b9c), read by this suite there on 20 Dec, at 390 x 844: the sky's door row on Home with an
  // offer lent, and the open lens's head and the first line under it. This round may not move or resize them.
  const DOOR_MAIN = { 'Home 390 Day': [46, 530, 283, 44], 'Home 390 Evening': [46, 530, 283, 44] };
  const LENS_MAIN = { 'Lens': { head: [0, 57, 375, 333], next: [20, 420, 335, 20] }, 'Lens (85 characters)': { head: [0, 57, 375, 391], next: [20, 478, 335, 20] } };
  let SKIES = null;   // the sky engine's list length once Home and You have made theirs
  async function setMood(m) {
    await go(P, '#profile');
    const t = await ev(P, 'return __pg.tap(document.querySelector(' + J('.pf-mood-row [data-act="mood-' + m + '"]') + '));');
    await settle(P);
    return { tap: t, attr: await ev(P, 'return document.documentElement.getAttribute("data-mood");'), tc: await ev(P, 'return document.querySelector("meta[name=theme-color]").getAttribute("content");'), stored: await ev(P, 'return ls("praxis_mood", null);') };
  }
  check('V index.html says color-scheme "dark" (Evening\'s page is dark; LOOK-1c, ruled 22 Dec)', (await (await fetch('/index.html', { cache: 'no-store' })).text()).match(/<meta name="color-scheme" content="([^"]*)"/)[1], 'dark');
  // no dark flash for a Day reader: index.html's own bytes up to the end of its mood script (no stylesheet yet), past the rig's own script,, then one
  // field, in a frame of the app's own origin with each stored mood. The stored mood is put back.
  const flash = await P.ev('(async function () { var t = await (await fetch("/index.html", { cache: "no-store" })).text(), from = t.indexOf("<meta charset"), cut = t.indexOf("</" + "script>", t.indexOf("praxis_mood", from)) + 9, head = "<!DOCTYPE html><html><head>" + t.slice(from, cut), was = localStorage.getItem("praxis_mood"), out = { css: /<link[^>]*stylesheet|<style/.test(head.replace(/<!--[\\s\\S]*?-->/g, "")) }, k = ["day", "night"], i; for (i = 0; i < 2; i++) { localStorage.setItem("praxis_mood", JSON.stringify(k[i])); var f = document.createElement("iframe"); await new Promise(function (r) { f.onload = r; f.srcdoc = head + "</head><body><input></body></html>"; document.body.appendChild(f); }); var d = f.contentDocument, e = d.querySelector("input"), c = f.contentWindow.getComputedStyle(e), q = c.backgroundColor.match(/[0-9.]+/g).map(Number); out[k[i]] = [d.querySelector("meta[name=color-scheme]").getAttribute("content"), (q[0] + q[1] + q[2]) / 3 > 128 ? "light field" : "dark field"]; out[k[i] + "Raw"] = c.backgroundColor + " " + c.color; f.parentNode.removeChild(f); } if (was === null) { localStorage.removeItem("praxis_mood"); } else { localStorage.setItem("praxis_mood", was); } return out; })()');
  print('  a bare field from index.html\'s head: Day ' + flash.dayRaw + '; Evening ' + flash.nightRaw);
  check('V a Day reader gets no dark flash: before any stylesheet the head already says light, and a field is light; Evening\'s is dark', [flash.css, flash.day, flash.night], [false, ['light', 'light field'], ['dark', 'dark field']]);
  check('V nothing reads the phone\'s colour setting (no prefers-color-scheme rule)', await ev(P, 'return __lb.colorScheme();'), []);

  // ======================================================================== the moods
  const SNAP = {};
  const DAYV = {};
  for (const m of ['day', 'night']) {
    await stage('M ' + NAME[m], 'every room at 390 and 1360 in ' + NAME[m]);
    await size(P, 390, 844);
    const s = await setMood(m);
    check('W ' + NAME[m] + ': its button tapped, html[data-mood], theme-color, stored value', s, { tap: 'ok', attr: m === 'day' ? 'day' : null, tc: m === 'day' ? '#1D5AA6' : '#0A1730', stored: m });
    const tv = await ev(P, 'var n = ["--page", "--page-2", "--page-3", "--sky-blue"], o = {}, i; for (i = 0; i < n.length; i++) { o[n[i]] = __lb.tok(n[i]); } o.foot = __lb.root("--sky-ground"); o.fade = __lb.root("--band-fade"); return o;');
    if (m === 'day') {
      Object.assign(DAYV, tv);
      check('V Day: the page colours and the sky are Day\'s (E1)', [tv['--page'], tv['--page-2'], tv['--page-3'], tv['--sky-blue']], ['rgb(251, 248, 241)', 'rgb(255, 255, 255)', 'rgb(239, 233, 220)', 'rgb(29, 90, 166)']);
      print('  Day foot as computed: ' + tv.foot);
      check('F Day: the foot fades into the page colour over its last 56px, no brown (E3 as amended 20 Dec)', /(#FBF8F1|251, 248, 241|var\(--page\)) 0/i.test(tv.foot) && /56px/.test(tv.foot) && !/110,\s*62,\s*28/.test(tv.foot), true);
    } else {
      check('V Evening: --page #1F140C, --page-2 #33241A, --page-3 #46321F, the sky #0A1730 (E2, LOOK-1c)', [tv['--page'], tv['--page-2'], tv['--page-3'], tv['--sky-blue']], ['rgb(31, 20, 12)', 'rgb(51, 36, 26)', 'rgb(70, 50, 31)', 'rgb(10, 23, 48)']);
      const REST = { '--ink': '#FBF4E6', '--ink-2': '#CDBBA5', '--ink-3': '#BFAB94', '--line': 'rgba(255,255,255,.14)', '--gold-ink': '#E3B88A', '--sky': '#1C120A', '--hi': 'rgba(255,255,255,.07)', '--card-hi': 'inset01px0rgba(255,255,255,.07)', '--grain-op': '.22', '--grain-blend': 'screen', '--bl-core': '#FDFAF3', '--bl-gold': '#C79A3A', '--bl-light': '#DFB759', '--bl-wisdom': '#F8E078', '--bl-theory': '#F0A88A', '--bl-emp': '#F8C8AA', '--bl-edge': 'rgba(255,241,210,0)', '--shadow-float': '010px30pxrgba(0,0,0,.5)', '--scrim': 'rgba(15,9,4,.7)' };
      const rest = await ev(P, 'var k = ' + J(Object.keys(REST)) + ', o = {}, i; for (i = 0; i < k.length; i++) { o[k[i]] = __lb.root(k[i]).replace(/\\s+/g, ""); } o.scheme = getComputedStyle(document.documentElement).colorScheme; return o;');
      check('V Evening: the rest of its list is Night\'s (LOOK-1c, ruled 22 Dec), color-scheme dark', rest, Object.assign({}, REST, { scheme: 'dark' }));
      check('F Evening: the foot is the rose glow (E3)', tv.foot.replace(/\s+/g, ''), 'linear-gradient(0deg,rgba(206,92,124,.92)0,rgba(176,74,132,.62)70px,rgba(120,60,132,.26)140px,rgba(0,0,0,0)205px)');
      check('B Evening: the 64px fade #0A1730, #2C2560 20%, #7A3F88 40%, #CF6B8E 62%, the page 100% (LOOK-1c, ruled 22 Dec)', tv.fade.replace(/\s+/g, ''), '#1F140C0,#CF6B8E24.32px,#7A3F8838.4px,#2C256051.2px,#0A173064px');
    }
    // LOOK-1c's three Evening-only rules (components.css), read on made-up elements and taken away again
    const two = await ev(P, 'var h = document.createElement("div"); h.innerHTML = "<div class=\\"about\\"><div class=\\"model\\"></div></div><div class=\\"pf-field\\"><input placeholder=\\"x\\"><textarea></textarea></div><div class=\\"intro-journey\\"><div class=\\"ij-typein\\"><input placeholder=\\"x\\"><i style=\\"color:var(--lum-ink-4)\\"></i></div></div>"; document.body.appendChild(h); var m = getComputedStyle(h.querySelector(".model")), i = h.querySelectorAll("input"), r = [m.getPropertyValue("--br-deep").trim(), m.getPropertyValue("--text-on-dark").trim(), getComputedStyle(i[0], "::placeholder").color, getComputedStyle(i[1], "::placeholder").color, getComputedStyle(h.querySelector("i")).color, getComputedStyle(i[0]).color, getComputedStyle(h.querySelector("textarea")).color]; h.parentNode.removeChild(h); return r;');
    print('  ' + NAME[m] + ': the diagrams\' ink and ground, the profile and first-run placeholders, that placeholder\'s own token, typed text in a profile field and in its text box: ' + two.join(' | '));
    if (m === 'night') { check('V Evening: About\'s diagrams draw in --ink on --page-2; the profile and first-run placeholders are --ink-2 (LOOK-1c)', two.slice(0, 4), ['#FBF4E6', '#33241A', 'rgb(205, 187, 165)', 'rgb(205, 187, 165)']); check('V Evening: typed text in a profile field is --ink, brighter than its --ink-2 placeholder (LOOK-1c, ruled 22 Dec)', two.slice(5), ['rgb(251, 244, 230)', 'rgb(251, 244, 230)']); }
    else { check('V Day: none of LOOK-1c\'s Evening-only rules reaches it', two, ['#2B1E12', '#FBF4E6', 'rgb(117, 117, 117)', two[4], two[4], 'rgb(106, 86, 70)', 'rgb(106, 86, 70)']); }
    // LOOK-1c: the light rooms' list (theme.css) is a copy of Day's values: every name in it, read off the stylesheet's own
    // rule, computes in each of the three rooms, in both moods, what :root computes in Day
    const lr = await ev(P, 'var S = document.styleSheets, names = [], i, j, k, q, r, o = {}, c = { root: getComputedStyle(document.documentElement) }, T = { arcs: "arcs lum-amber-deep", arcfield: "arcfield", stb: "stb-warm-dim" }, h = {}; for (i = 0; i < S.length; i++) { if (!/theme\\.css/.test(S[i].href || "")) { continue; } r = S[i].cssRules; for (j = 0; j < r.length; j++) { if (r[j].style && r[j].style.getPropertyValue("--page") && /\\.stb-warm-dim/.test(r[j].selectorText) && !/:root/.test(r[j].selectorText)) { for (k = 0; k < r[j].style.length; k++) { q = r[j].style[k]; if (names.indexOf(q) < 0) { names.push(q); } } } } } for (k in T) { h[k] = document.createElement("div"); h[k].className = T[k]; document.body.appendChild(h[k]); c[k] = getComputedStyle(h[k]); } for (k in c) { o[k] = {}; for (i = 0; i < names.length; i++) { o[k][names[i]] = c[k].getPropertyValue(names[i]).replace(/\\s+/g, " ").trim(); } } for (k in h) { h[k].parentNode.removeChild(h[k]); } return { names: names, v: o };');
    if (m === 'day') { DAYV.root = lr.v.root; }
    const off = [];
    for (const k of ['arcs', 'arcfield', 'stb']) { for (const n of lr.names) { if (!DAYV.root[n] || lr.v[k][n] !== DAYV.root[n]) { off.push(k + ' ' + n + ': ' + lr.v[k][n] + ', Day ' + DAYV.root[n]); } } }
    print('  ' + NAME[m] + ': the light rooms\' list: ' + lr.names.length + ' names in 3 rooms, ' + lr.names.length * 3 + ' readings against :root in Day, ' + off.length + ' differ');
    check('V ' + NAME[m] + ': every name in the light rooms\' list computes there what :root computes in Day (the Arcs list, an open arc, the sub-theory rooms)', [lr.names.length >= 34, off], [true, []]);
    for (const [w, h] of [[390, 844], [1360, 900]]) {
      await size(P, w, h);
      for (const [name, hash] of ROOMS) {
        await go(P, hash);
        const tag = name + ' ' + w + ' ' + NAME[m];
        // W: no reader-facing "Night" (an element whose own words are the mood's old name, or a label naming it)
        const night = await ev(P, 'var t = __lb.things(document.body), o = [], i; for (i = 0; i < t.length; i++) { var e = t[i], own = ""; var n = e.firstChild; while (n) { if (n.nodeType === 3) { own += n.nodeValue; } n = n.nextSibling; } if (/^\\s*Night\\s*$/.test(own) || /\\bNight\\b.*\\bDay\\b|\\bDay\\b.*\\bNight\\b/.test(own) || /mood/i.test((e.getAttribute("aria-label") || "") + own) && /\\bNight\\b/.test((e.getAttribute("aria-label") || "") + own)) { o.push(__pg.name(e)); } } return o;');
        check('W ' + tag + ': the word Night for the mood appears 0 times', night, []);
        // Evening as this room visit draws it, for V's report line only (V reads its own Day, drawn, below)
        if (m === 'night') { SNAP[name + w] = await ev(P, 'return __lb.snap();'); }
        if (w === 390) { await phoneRoom(name, m, tag); } else { await wideRoom(name, m, tag); }
      }
    }
    // V: Evening with exactly E2's list put back to Day's values computes Day everywhere. Both passes are read here,
    // back to back, each only once its room has finished drawing (drawn(), below), and matched element to element by key.
    // (PUSH OF 20 DEC, RUN #48: the Day pass was the room visit's own read above, taken the moment __pg.settle went quiet;
    // on GitHub's machine one Shelf cover below the fold, a 404, had failed into its stand-in title in one pass and not yet
    // in the other: +2 elements, and every element after it compared with its neighbour.)
    if (m === 'night') {
      await stage('V', 'Evening with its own list put back to Day\'s: every room computes Day');
      const PUT = '--page:' + '#FBF8F1;--page-2:#FFFFFF;--page-3:#EFE9DC;--ink:#2B1B10;--ink-2:#6A5646;--ink-3:#6A5646;--line:rgba(43,27,16,.14);--gold-ink:#7A4520;--sky:#2B1E12;--hi:rgba(255,255,255,.55);--card-hi:inset 0 1px 0 rgba(255,255,255,.55), 0 1px 0 rgba(42,30,16,.05);--grain-op:.08;--grain-blend:multiply;--bl-core:#FFF8E6;--bl-gold:#B06F12;--bl-light:#E0A030;--bl-wisdom:#F8DF86;--bl-theory:#E8845E;--bl-emp:#F0B48C;--bl-edge:rgba(42,30,16,.56);--shadow-float:0 10px 30px rgba(28,18,9,.18);--scrim:rgba(15,9,4,.6);color-scheme:light;--sky-blue:#1D5AA6;--sky-ground:linear-gradient(0deg, var(--page) 0, color-mix(in srgb, var(--page) 0%, transparent) 56px);--band-fade:color-mix(in srgb, var(--sky-blue) 0%, transparent) 0, var(--sky-blue) 64px';
      const WIDTHS = [[390, 844], [1360, 900]], DAYSNAP = {}, DRAWN = {};
      const machineStill = await ev(P, 'return !!(window.PraxisHand && PraxisHand.reduced);');
      const heldAtStart = await ev(P, 'return __lb.stillSkies(true);');
      check('V the sky engine is in the page and its skies are held still for V\'s reads', heldAtStart >= 1, true);
      await size(P, 390, 844);   // the Mood row is tapped at 390, as above (at 1360 the capture door's wedge can cover it)
      const vd = await setMood('day');
      check('V the fresh Day reads: Day set from the Mood row', [vd.tap, vd.attr], ['ok', 'day']);
      for (const [w, h] of WIDTHS) {
        await size(P, w, h);
        for (const [name, hash] of ROOMS) {
          await go(P, hash);
          DRAWN[name + w] = await drawn(P);
          DAYSNAP[name + w] = await ev(P, 'return __lb.snap();');
        }
      }
      await size(P, 390, 844);
      const vn = await setMood('night');
      check('V the Evening-as-Day reads: Evening set from the Mood row', [vn.tap, vn.attr], ['ok', null]);
      // LOOK-1c: About's diagrams have one Evening-only rule (components.css), and typed text in a profile field another; both put back with the list
      await ev(P, 'var s = document.createElement("style"); s.id = "lb-about-back"; s.textContent = "html:not([data-mood=day]) .about .model{--br-deep:inherit;--text-on-dark:inherit} html:not([data-mood=day]) .pf-field :is(input,textarea){color:var(--ink-2)}"; document.head.appendChild(s); return 1;');
      for (const [w, h] of WIDTHS) {
        await size(P, w, h);
        for (const [name, hash] of ROOMS) {
          await ev(P, 'document.documentElement.style.cssText = ' + J(PUT) + '; return 1;');
          await go(P, hash);
          const dr = await drawn(P);
          const back = await ev(P, 'return __lb.snap();');
          await ev(P, 'document.documentElement.style.cssText = ""; return 1;');
          const day = DAYSNAP[name + w], diffs = [];
          for (const [pass, d] of [['Day', DRAWN[name + w]], ['Evening-as-Day', dr]]) {
            if (!d.ok) { diffs.push(pass + ' did not finish drawing in ' + DRAWN_MAX / 1000 + ' s: ' + d.p + ' images still loading, ' + d.n + ' elements'); }
          }
          const cmp = vCompare(day, back);
          check('V ' + name + ' ' + w + ': Evening with E2\'s list set to Day\'s values computes exactly Day (no second set)', diffs.concat(cmp.lines), []);
          print('  ' + name + ' ' + w + ': ' + day.length + ' elements matched by key (Day drawn in ' + DRAWN[name + w].ms + ' ms, Evening-as-Day in ' + dr.ms + ' ms)');
          // and Evening itself differs from Day only where its list does (report only: the room visit's Evening read,
          // which did not wait for every cover, against the drawn Day; elements in both, by key)
          const ce = vCompare(day, SNAP[name + w]);
          print('  ' + name + ' ' + w + ': ' + ce.styled + ' elements draw differently in Evening than in Day (all through E2\'s list, above)' + (ce.only1 + ce.only2 ? '; ' + (ce.only1 + ce.only2) + ' elements in only one of the two reads, left out of this count' : ''));
        }
      }
      await ev(P, 'var s = document.getElementById("lb-about-back"); s.parentNode.removeChild(s); return 1;');
      const stilled = await ev(P, 'return __lb.stillSkies(false);');
      print('  V: the machine ' + (machineStill ? 'reduces motion (the skies were still on their own)' : 'does not reduce motion') + '; skies held still for V\'s reads: ' + heldAtStart + ' at the start, ' + stilled + ' at the end (the rest born during it); each has its own tick back from here');
    }
  }

  // ------------------------------------------------------------------ 390: the band, the rooms left out, You, Home, W2
  async function phoneRoom(name, m, tag) {
    const mood = NAME[m];
    const bandRoom = BAND[name], outRoom = OUT[name];
    // B: the band
    const b = await ev(P, 'var R = ' + J(bandRoom || null) + ', a = R ? __lb.el(R.anchor) : null, o = { canvas: document.querySelectorAll("#app canvas").length, skies: (window.PraxisHand && PraxisHand.skies) ? PraxisHand.skies.length : 0 };' +
      ' var sel = ' + J(BAND_SEL) + ', l = document.querySelectorAll(sel), i, any = 0; for (i = 0; i < l.length; i++) { var ps = getComputedStyle(l[i], "::before"); if (/gradient/.test(ps.borderImageSource) && ps.content !== "none") { any++; } } o.painted = any;' +
      ' var nav = document.querySelector(".app-nav"); o.nav = nav ? { bg: getComputedStyle(nav).backgroundColor, shown: __lb.shown(nav), bottom: Math.round(nav.getBoundingClientRect().bottom) } : null;' +
      ' if (!a) { return o; } var s = getComputedStyle(a, "::before"), r = a.getBoundingClientRect();' +
      ' o.pseudo = { content: s.content, pos: s.position, z: s.zIndex, src: /linear-gradient/.test(s.borderImageSource), outset: s.borderImageOutset, slice: s.borderImageSlice, anim: s.animationName, trans: s.transitionDuration, bottom: s.bottom, height: s.height };' +
      ' var blk = 0, nb = [], j, k; for (j = 0; j < R.block.length; j++) { var bl = document.querySelectorAll(R.block[j]); for (k = 0; k < bl.length; k++) { if (__lb.shown(bl[k])) { nb.push(__pg.name(bl[k])); blk = Math.max(blk, bl[k].getBoundingClientRect().bottom); } } }' +
      ' var pb = R.anchor === ".about" ? r.top + 76 : r.bottom + 76;' +
      ' o.block = { bottom: Math.round(blk * 10) / 10, of: nb }; o.solidEnd = Math.round((pb - 64) * 10) / 10; o.fadeEnd = Math.round(pb * 10) / 10; o.top = Math.round((r.top - 600) * 10) / 10;' +
      ' return o;');
    if (bandRoom) {
      check('B ' + tag + ': the band is drawn by its own title element (a still gradient, under the words)', b.pseudo && { content: b.pseudo.content, pos: b.pseudo.pos, z: b.pseudo.z, src: b.pseudo.src, outsetTop: b.pseudo.outset.split(' ')[0], slice: b.pseudo.slice }, { content: '""', pos: 'absolute', z: '-1', src: true, outsetTop: '600px', slice: '0 fill' });
      check('B ' + tag + ': solid from the top of the screen', b.top <= 0, true);
      const want = bandRoom.topBarOnly ? b.nav.bottom + 12 : b.block.bottom + 12;
      check('B ' + tag + ': solid to 12px under the title block (' + (bandRoom.topBarOnly ? 'the top bar' : b.block.of.join(', ')) + '), within 1px', Math.abs(b.solidEnd - want) <= 1, true);
      check('B ' + tag + ': the fade is 64px', Math.round((b.fadeEnd - b.solidEnd) * 10) / 10, 64);
      check('B ' + tag + ': the band owns no canvas (no canvas in the room)', b.canvas, 0);
      if (SKIES !== null) { check('B ' + tag + ': no sky made for it (the sky engine\'s list of skies did not grow)', b.skies, SKIES); }
      check('M ' + tag + ': the band is still (no animation, no transition)', [b.pseudo.anim, parseFloat(b.pseudo.trans) <= 0.001], ['none', true]);
      if (name !== 'Shelf') { check('B ' + tag + ': the top bar is see-through over the sky', b.nav && b.nav.bg, 'rgba(0, 0, 0, 0)'); }
      // lettering and controls on the solid part and in the fade
      const L = await ev(P, 'var sky = __lb.rgb(__lb.tok("--sky-blue")), st = __lb.rgb(__lb.tok("--band-streak")), solid = ' + b.solidEnd + ', fade = ' + b.fadeEnd + ', t = __lb.things(document.body), on = [], bad = [], inFade = [], fadeN = [], i;' +
        ' for (i = 0; i < t.length; i++) { var e = t[i], r = e.getBoundingClientRect(); if (r.top >= fade || r.bottom <= 0 || e.closest(".yumi-bloom,#yumi-bloom,.tabbar,.app-tabbar,nav.tabbar,.lx-tabbar")) { continue; } if (e.closest(".app-nav") && !__lb.shown(e)) { continue; }' +
        ' var g = __lb.ground(e), fg = __lb.textColor(e), name = __pg.name(e);' +
        ' if (r.top < solid) { var bg = (g.c && !g.img && g.el !== "html" && !/^(section|div\\.sh3-inner)/.test(g.el)) ? g.c : st; var ratio = __lb.ratioC(__lb.over(fg, bg), bg); on.push(name + " " + ratio); if (ratio < 4.5) { bad.push(name + " " + ratio + " on " + (bg === st ? "the sky" : g.el)); } }' +
        ' if (r.bottom > solid + 1 && r.top < fade - 1) { var mine = __lb.opaqueOwn(e, document.getElementById("app")); if (!mine || /^section|^html|^div\\.sh3-inner/.test(mine)) { var wf = __lb.worstOnBand(e, solid, fade); fadeN.push(name + " " + wf); if (wf < 4.5) { inFade.push(name + " [" + Math.round(r.top) + "-" + Math.round(r.bottom) + "] " + wf); } } } }' +
        ' return { n: on.length, bad: bad, inFade: inFade, fadeN: fadeN };');
      check('B ' + tag + ': every piece of lettering and every control on the solid part is 4.5 to 1 or better (' + L.n + ' measured)', L.bad, []);
      if (L.fadeN.length) { print('  ' + tag + ': in the fade, no ground of its own, worst in its own colour: ' + L.fadeN.join('; ')); }
      check('B ' + tag + ': lettering in the fade has its own ground, or reads 4.5 to 1 or better in its own colour over its whole box (amended 20 Dec)', L.inFade, []);
    } else {
      check('B ' + tag + ': no band here (' + (name === 'Home' || name === 'You' ? 'the live sky' : (name.indexOf('Lens') === 0 ? 'its head stays; the top bar takes the sky' : 'waits for its own room build, ruled 20 Dec')) + ')', b.painted, 0);
    }
    if (outRoom && m === 'night' || outRoom && m === 'day') {
      // ruling 1: what would sit in the fade, and its ratio there, if this room took the band
      const O = await ev(P, 'var q = ' + J(outRoom) + ', blk = 0, i, k; for (i = 0; i < q.length; i++) { var l = document.querySelectorAll(q[i]); for (k = 0; k < l.length; k++) { if (__lb.shown(l[k])) { blk = Math.max(blk, l[k].getBoundingClientRect().bottom); } } }' +
        ' var solid = blk + 12, fade = blk + 76, sky = __lb.rgb(__lb.tok("--sky-blue")), page = __lb.rgb(__lb.tok("--page")), eve = document.documentElement.getAttribute("data-mood") !== "day";' +
        ' var EV = [[0, "#0A1730"], [0.2, "#2C2560"], [0.4, "#7A3F88"], [0.62, "#CF6B8E"], [1, null]];' +
        ' function at(y) { var f = (y - solid) / 64; f = Math.max(0, Math.min(1, f)); if (!eve) { return __lb.mix(sky, page, f); } for (var j = 0; j < EV.length - 1; j++) { if (f <= EV[j + 1][0]) { var a = __lb.rgb(EV[j][1]), c = EV[j + 1][1] ? __lb.rgb(EV[j + 1][1]) : page; return __lb.mix(a, c, (f - EV[j][0]) / (EV[j + 1][0] - EV[j][0])); } } return page; }' +
        ' var t = __lb.things(document.body), o = []; for (i = 0; i < t.length; i++) { var e = t[i], r = e.getBoundingClientRect(); if (r.bottom <= solid || r.top >= fade) { continue; } var mine = __lb.opaqueOwn(e, document.getElementById("app")); if (mine && !/^section|^html/.test(mine)) { continue; } var fg = __lb.textColor(e), wr = 99, ir = 99, y; for (y = Math.max(r.top, solid); y <= Math.min(r.bottom, fade); y += 2) { var bg = at(y); wr = Math.min(wr, __lb.ratioC(__lb.rgb("#FBF4E6"), bg)); ir = Math.min(ir, __lb.ratioC(__lb.over(fg, bg), bg)); } o.push(__pg.name(e) + " [" + Math.round(r.top) + "-" + Math.round(r.bottom) + "] in its ink " + ir + ", in white " + wr + " (" + (e.textContent || "").replace(/\\s+/g, " ").trim().slice(0, 30) + ")"); }' +
        ' return { titleBottom: Math.round(blk), fade: [Math.round(solid), Math.round(fade)], inFade: o.slice(0, 8) };');
      // the amended rule (20 Dec): it would pass if everything in the fade reads 4.5 or better in its own colour
      const passes = O.inFade.every((s) => +((s.match(/in its ink ([\d.]+)/) || [0, 0])[1]) >= 4.5);
      OUTPASS[name + ' ' + m] = passes;
      print('  OUT ' + tag + ': title block ends ' + O.titleBottom + ', the fade would run ' + O.fade.join('-') + '; in it: ' + (O.inFade.length ? O.inFade.join('; ') : 'nothing') + '; under the amended rule it ' + (passes ? 'WOULD PASS' : 'would not pass') + ' in ' + NAME[m]);
    }
    if (name === 'Lens' || name === 'Lens (85 characters)') {
      // ruled 20 Dec: the top bar and the status strip above the lens's head take the sky's colour; the head is untouched
      const lz = await ev(P, 'var nav = document.querySelector(".app-nav"), sc = document.getElementById("statusbar-scrim"), band = __lb.el(".lx.ol .ol-band"), foot = __lb.el(".lx.ol .ol-foot") || __lb.el(".lx.ol .ol-top") || null, sky = __lb.rgb(__lb.tok("--sky-blue")), bx = function (e) { if (!e) { return null; } var r = e.getBoundingClientRect(); return [Math.round(r.left), Math.round(r.top), Math.round(r.width), Math.round(r.height)]; }, w = [], l = nav.querySelectorAll(".app-nav-wordmark,.app-nav-searchpill"), i; for (i = 0; i < l.length; i++) { if (__lb.shown(l[i])) { w.push(__pg.name(l[i]) + " " + __lb.ratioC(__lb.textColor(l[i]), sky)); } } return { nav: getComputedStyle(nav).backgroundColor, scrim: getComputedStyle(sc).backgroundColor, sky: __lb.tok("--sky-blue"), words: w, head: bx(band), next: bx(foot), nextName: foot ? __pg.name(foot) : null };');
      check('B ' + tag + ': the top bar and the status strip take the sky\'s colour', [lz.nav, lz.scrim], [lz.sky, lz.sky]);
      check('B ' + tag + ': the top bar\'s words in the sky\'s white, 4.5 to 1 or better', lz.words.filter((s) => +s.split(' ').pop() < 4.5), []);
      print('  ' + tag + ': the head ' + JSON.stringify(lz.head) + ', the first line under it (' + lz.nextName + ') ' + JSON.stringify(lz.next) + '; the bar\'s words ' + lz.words.join(', '));
      if (LENS_MAIN[name]) { check('B ' + tag + ': the head\'s box and the first line under it are identical to origin/main\'s', { head: lz.head, next: lz.next }, LENS_MAIN[name]); }
    }
    if (name === 'Book') {
      // the boundary for ruling 4 (report only): titles of one to five lines lent in memory to a book (never written),
      // drawn by the app's own book page; where each would sit under the band (solid to 12px under the back row, then
      // 64px) and its worst ratio there in its own ink
      const T = ['Salt', 'The Remains of the Day', 'Notes on the Northern Road and Other Stories', 'A Very Long Title That Runs On Across Three or Four Lines Here', 'An Even Longer Title, One That Runs Across Four or Five Lines Before It Stops, Like Some Do'];
      const res = [];
      for (const tt of T) {
        await ev(P, 'var b = state.books[' + J(IDS.short) + ']; if (window.__lbT === undefined) { window.__lbT = b.title; } b.title = ' + J(tt) + '; renderRoute(); return 1;');
        await settle(P); await P.wait(200);
        res.push(await ev(P, 'var bar = __lb.el(".lx.ol.bk4 .bk4-head > .ol-bar"), e = __lb.el(".lx.ol.bk4 .bk4-tx h2"), r = e.getBoundingClientRect(), solid = bar.getBoundingClientRect().bottom + 12, fade = solid + 64, lines = Math.round(r.height / parseFloat(getComputedStyle(e).lineHeight)); return { len: ' + tt.length + ', lines: lines, top: Math.round(r.top), worst: r.top < fade ? __lb.worstOnBand(e, solid, fade) : null, onSolid: r.top < solid };'));
      }
      await ev(P, 'var b = state.books[' + J(IDS.short) + ']; b.title = window.__lbT; delete window.__lbT; renderRoute(); return 1;');
      await settle(P);
      for (const x of res) { print('  BOOK ' + tag + ': a ' + x.len + '-character title, ' + x.lines + ' line(s), its top at ' + x.top + ': ' + (x.worst === null ? 'below the fade, on the page' : (x.onSolid ? 'reaches the solid sky; ' : 'in the fade; ') + 'worst in its ink ' + x.worst)); }
      check('B ' + tag + ': the title-length measure ran (five lent titles; report only)', res.length, 5);
    }
    if (name === 'You') { await youRoom(tag); }
    if (name === 'Home' && SKIES === null) { SKIES = b.skies; }   // Home's and You's skies are made by now (the mood is set on You)
    if (name === 'Home' || name === 'You') { await footRows(name, tag); }
    if (name === 'Notebook') {
      const tabs = await ev(P, 'var l = document.querySelectorAll(".notebook .nb-tab"), o = {}, i; for (i = 0; i < l.length; i++) { var r = getComputedStyle(l[i]).borderTopLeftRadius; o[r] = (o[r] || 0) + 1; } var k = __lb.el(".notebook .nb-toggle"); return { radii: o, n: l.length, toggle: k ? getComputedStyle(k).borderTopLeftRadius : null };');
      check('T ' + tag + ': every Notebook tab computes 12px (W2, ' + tabs.n + ' tabs)', Object.keys(tabs.radii), ['12px']);
      check('T ' + tag + ': the reads-along switch is still round', parseFloat(tabs.toggle) >= 14, true);
    }
    if (name === 'Shelf') {
      const ch = await ev(P, 'var c = __lb.el(".shelf.sh3 .sh3-chip"), a = __lb.el(".shelf.sh3 .sh3-add"); return [c ? getComputedStyle(c).borderTopLeftRadius : null, a ? getComputedStyle(a).borderTopLeftRadius : null];');
      check('T ' + tag + ': a filter chip 12px, the gold plus still round', [ch[0], parseFloat(ch[1]) >= 22], ['12px', true]);
    }
    if (name === 'Lens' && m === 'night' || name === 'Lens' && m === 'day') { await lensE8(tag); }
    if (name === 'Lens (85 characters)' || name === 'Lens') {
      const h = await ev(P, 'var e = __lb.el(".lx.ol .ol-band h2"); if (!e) { return null; } var g = __lb.ground(e), fg = __lb.textColor(e), sky = __lb.rgb(__lb.tok("--sky-blue")); return { fs: getComputedStyle(e).fontSize, fw: getComputedStyle(e).fontWeight, ratio: __lb.ratioC(fg, sky), lines: Math.round(e.getBoundingClientRect().height / parseFloat(getComputedStyle(e).lineHeight)) };');
      check('R ' + tag + ': the lens title on its head 4.5 to 1 or better, 26px / 500 (W3, a named exception to L4)', h && [h.fs, h.fw, h.ratio >= 4.5], ['26px', '500', true]);
      print('  ' + tag + ': the lens title ' + (h ? h.lines + ' lines, ' + h.ratio + ' to 1' : 'absent'));
    }
    if (name === 'Book' || name === 'Book (long title)') {
      // the title stays in ink on the page (ruled 20 Dec); where its box meets the band's fade, B measures it there too
      const h = await ev(P, 'var e = __lb.el(".lx.ol.bk4 .bk4-tx h2"); var g = __lb.ground(e), fg = __lb.textColor(e); return { len: e.textContent.trim().length, ratio: g.c ? __lb.ratioC(__lb.over(fg, g.c), g.c) : null, color: getComputedStyle(e).color, ink: __lb.tok("--ink") };');
      check('R ' + tag + ': the title in ink (' + h.len + ' characters), 4.5 to 1 or better on its page (' + h.ratio + ')', [h.color === h.ink, h.ratio >= 4.5].concat(name === 'Book' ? [] : [h.len]), [true, true].concat(name === 'Book' ? [] : [120]));
    }
    await allText(tag, m, bandRoom ? b.solidEnd : 0, name);
  }

  async function wideRoom(name, m, tag) {
    const b = await ev(P, 'var sel = ' + J(BAND_SEL) + ', l = document.querySelectorAll(sel), i, any = 0; for (i = 0; i < l.length; i++) { var ps = getComputedStyle(l[i], "::before"); if (/gradient/.test(ps.borderImageSource) && ps.content !== "none") { any++; } } var nav = document.querySelector(".app-nav"); return { painted: any, nav: nav && __lb.shown(nav) ? getComputedStyle(nav).backgroundColor : "none" };');
    check('B ' + tag + ': no band at the computer width', b.painted, 0);
    if (name !== 'Home' && name !== 'You' && b.nav !== 'none') { check('B ' + tag + ': today\'s top bar (solid)', __lbAlpha(b.nav) > 0.95, true); }
    if (name === 'You') {
      const y = await ev(P, 'var c = __lb.el(".pf-counts"), g = __lb.ground(c), fg = __lb.textColor(c), h = __lb.el(".pf-hero"); return { ratio: g.c ? __lb.ratioC(__lb.over(fg, g.c), g.c) : null, hero: getComputedStyle(h).backgroundColor };');
      check('Y ' + tag + ': no dark block on You, the stats line 4.5 to 1 on the page', [y.hero, y.ratio >= 4.5], ['rgba(0, 0, 0, 0)', true]);
      // the review of 19 Dec: no sky behind the name row here, so the name is in the page's ink
      const n = await ev(P, 'var e = __lb.el(".pf-name"), g = __lb.ground(e), fg = __lb.textColor(e); return { ground: g.el, ratio: g.c ? __lb.ratioC(__lb.over(fg, g.c), g.c) : null };');
      check('Y ' + tag + ': the name on the page, 4.5 to 1 or better (' + n.ratio + ')', [/^(html|section\.pf-root)/.test(n.ground), n.ratio >= 4.5], [true, true]);
      await allText(tag, m, 0, 'You 1360');
      await chips(tag);
    }
  }
  function __lbAlpha(c) { const p = String(c).match(/rgba?\(([^)]+)\)/); if (!p) { return 1; } const v = p[1].split(/[ ,/]+/).filter(Boolean); return v.length > 3 ? +v[3] : 1; }

  // the value chips (review of 19 Dec): the library has no values, so two are lent in the page's memory only (never
  // written), drawn by the app's own You page, measured, and taken back
  async function chips(tag) {
    await ev(P, 'var p = getProfile(getCurrentUser().uid); window.__lbVals = p.values; p.values = [{ name: "Care", why: "" }, { name: "Patience", why: "" }]; renderRoute(); return 1;');
    await settle(P); await P.wait(300);
    const c = await ev(P, 'var l = document.querySelectorAll(".pf-vchip"), o = [], i; for (i = 0; i < l.length; i++) { var e = l[i], g = __lb.ground(e), fg = __lb.textColor(e); o.push({ text: e.textContent.trim(), on: e.classList.contains("on"), ratio: g.c ? __lb.ratioC(__lb.over(fg, g.c), g.c) : null, ground: g.el }); } return o;');
    await ev(P, 'var p = getProfile(getCurrentUser().uid); if (window.__lbVals === undefined) { delete p.values; } else { p.values = window.__lbVals; } renderRoute(); return 1;');
    await settle(P); await P.wait(300);
    check('Y ' + tag + ': the value chips drawn (two lent)', c.length >= 2, true);
    check('Y ' + tag + ': each value chip 4.5 to 1 or better on its own ground', c.filter((x) => !(x.ratio >= 4.5)).map((x) => x.text + ' ' + x.ratio + ' on ' + x.ground), []);
    print('  ' + tag + ': value chips ' + c.map((x) => x.text + ' ' + x.ratio).join(', '));
  }
  async function youRoom(tag) {
    const y = await ev(P, 'var hero = __lb.el(".pf-hero"), head = __lb.el(".pf-hero-head"), name = __lb.el(".pf-name"), sky = __lb.el(".pf-sky-host .sky"), c = __lb.el(".pf-counts");' +
      ' var top = document.elementsFromPoint(195, 1), first = null, i; for (i = 0; i < top.length; i++) { var s = getComputedStyle(top[i]), cc = __lb.rgb(s.backgroundColor); if ((cc && cc.a > 0.95) || s.backgroundImage !== "none") { first = { el: __pg.name(top[i]), bg: s.backgroundColor }; break; } }' +
      ' var nr = name.getBoundingClientRect(), fg = __lb.textColor(name), skyc = __lb.rgb(__lb.tok("--sky-blue")), pagec = __lb.rgb(__lb.tok("--page")), g = __lb.ground(c), cf = __lb.textColor(c);' +
      ' var dark = []; [name, c].forEach(function (e) { var a = e; while (a && a !== document.body) { var bc = __lb.rgb(getComputedStyle(a).backgroundColor); if (bc && bc.a > 0.5 && __lb.lum(bc) < 0.2 && !(Math.abs(bc.r - skyc.r) < 2 && Math.abs(bc.g - skyc.g) < 2 && Math.abs(bc.b - skyc.b) < 2) && !(/(^| )pf-root( |$)/.test(a.className) && bc.r === pagec.r && bc.g === pagec.g && bc.b === pagec.b)) { dark.push(__pg.name(e) + " on " + __pg.name(a) + " " + getComputedStyle(a).backgroundColor); } a = a.parentElement; } });' +
      ' return { topGround: first, headTop: Math.round(head.getBoundingClientRect().top), headBg: getComputedStyle(head).backgroundColor, heroBg: getComputedStyle(hero).backgroundColor, skyH: Math.round(sky.getBoundingClientRect().height), nameIn: nr.left >= 0 && nr.right <= document.documentElement.clientWidth && name.scrollWidth <= name.clientWidth + 1 && nr.top >= 0, nameRatio: __lb.ratioC(fg, skyc), counts: { ground: g.el, ratio: g.c ? __lb.ratioC(__lb.over(cf, g.c), g.c) : null }, dark: dark, nav: getComputedStyle(document.querySelector(".app-nav")).backgroundColor };');
    check('Y ' + tag + ': the sky reaches the top of the screen (the first ground at the top is the sky\'s colour)', y.topGround && y.topGround.bg, await ev(P, 'return __lb.tok("--sky-blue");'));
    check('Y ' + tag + ': the name row on the sky, the top bar see-through', [y.headTop <= 0, y.headBg, y.nav], [true, await ev(P, 'return __lb.tok("--sky-blue");'), 'rgba(0, 0, 0, 0)']);
    check('Y ' + tag + ': the name in full, not cut off, 4.5 to 1 or better in white on the sky', [y.nameIn, y.nameRatio >= 4.5], [true, true]);
    check('Y ' + tag + ': W1, the stats line 4.5 to 1 or better on the page (' + y.counts.ratio + ')', [y.counts.ratio >= 4.5, /^(html|section\.pf-root)/.test(y.counts.ground)], [true, true]);
    check('Y ' + tag + ': no dark block behind the name row or the stats line', y.dark, []);
    check('Y ' + tag + ': .pf-hero paints no --br-deep', y.heroBg, 'rgba(0, 0, 0, 0)');
    // the way back, ?sky=brown (it sets html[data-sky="brown"] and nothing else): no blue sky under the name row, so the
    // name is on the page in its ink
    await ev(P, 'document.documentElement.setAttribute("data-sky", "brown"); return 1;'); await settle(P);
    const br = await ev(P, 'var e = __lb.el(".pf-name"), g = __lb.ground(e), fg = __lb.textColor(e); return { ratio: g.c ? __lb.ratioC(__lb.over(fg, g.c), g.c) : null, ground: g.el };');
    await ev(P, 'document.documentElement.removeAttribute("data-sky"); return 1;'); await settle(P);
    check('Y ' + tag + ' with ?sky=brown: the name 4.5 to 1 or better on its ground (' + br.ratio + ' on ' + br.ground + ')', br.ratio >= 4.5, true);
    await chips(tag);
    print('  ' + tag + ': You\'s sky ' + y.skyH + 'px tall (its own height unchanged); the name ' + y.nameRatio + ' to 1, the stats line ' + y.counts.ratio + ' to 1');
  }

  // E3: the rows in the foot of the sky (Home: the counts, the hint and the door row), measured against the foot at their place
  async function footRows(name, tag) {
    // an empty door row (You's sky; Home with no offer) stays laid out as before and paints no ground (pictures of 20 Dec)
    const empty = await ev(P, 'var sky = __lb.el(".home-page .sky.lx-sky") || __lb.el(".pf-sky-host .sky"), d = sky ? sky.querySelector(".door") : null; return d ? { text: d.textContent.trim(), hidden: d.hidden, bg: getComputedStyle(d).backgroundColor } : null;');
    if (empty && (empty.hidden || !empty.text)) { check('F ' + tag + ': the empty door row paints no ground', empty.bg, 'rgba(0, 0, 0, 0)'); }
    if (name === 'Home') {
      await ev(P, 'var u = getCurrentUser().uid, d = lensOffersDoc(u); d.offers["lb_probe"] = { id: "lb_probe", name: "A probe offer", state: "open", bookIds: state.userBooks[u].bookIds.slice(0, 3), createdAt: 1 }; ensureLensOfferFields(d.offers["lb_probe"]); return 1;');
      await go(P, '#home');
    }
    const r = await ev(P, 'var sky = __lb.el(".home-page .sky.lx-sky") || __lb.el(".pf-sky-host .sky"), sr = sky.getBoundingClientRect(), base = __lb.rgb(__lb.tok("--sky-blue")), eve = document.documentElement.getAttribute("data-mood") !== "day", page = __lb.rgb(__lb.tok("--page")), o = [];' +
      ' var ST = eve ? [[0, [206, 92, 124, .92]], [70, [176, 74, 132, .62]], [140, [120, 60, 132, .26]], [205, [0, 0, 0, 0]]] : [[0, [page.r, page.g, page.b, 1]], [56, [page.r, page.g, page.b, 0]]];' +
      ' function foot(d) { var j; for (j = 0; j < ST.length - 1; j++) { if (d <= ST[j + 1][0]) { var a = ST[j][1], b = ST[j + 1][1], t = (d - ST[j][0]) / (ST[j + 1][0] - ST[j][0]); var c = { r: a[0] + (b[0] - a[0]) * t, g: a[1] + (b[1] - a[1]) * t, b: a[2] + (b[2] - a[2]) * t, a: a[3] + (b[3] - a[3]) * t }; if (c.a <= 0) { return base; } var pr = { r: (a[0] * a[3] + (b[0] * b[3] - a[0] * a[3]) * t) / c.a, g: (a[1] * a[3] + (b[1] * b[3] - a[1] * a[3]) * t) / c.a, b: (a[2] * a[3] + (b[2] * b[3] - a[2] * a[3]) * t) / c.a, a: c.a }; return __lb.over(pr, base); } } return base; }' +
      ' ["homecnt", "hint", "door", "honest", "pf-taphint"].forEach(function (c) { var e = sky.querySelector("." + c); if (!e || !__lb.shown(e) || !e.textContent.trim()) { return; } var er = e.getBoundingClientRect(), worst = 99, y; var parts = e.querySelectorAll("*"), fgs = [__lb.textColor(e)], k; for (k = 0; k < parts.length; k++) { if (__lb.own(parts[k])) { fgs.push(__lb.textColor(parts[k])); } } var own = __lb.rgb(getComputedStyle(e).backgroundColor); for (y = er.top; y <= er.bottom; y += 2) { var bg = foot(sr.bottom - y), f; if (own && own.a > 0) { bg = __lb.over(own, bg); } for (f = 0; f < fgs.length; f++) { worst = Math.min(worst, __lb.ratioC(__lb.over(fgs[f], bg), bg)); } } o.push({ row: c, box: [Math.round(er.left), Math.round(er.top), Math.round(er.width), Math.round(er.height)], ground: own && own.a > 0 ? getComputedStyle(e).backgroundColor : "none", above: Math.round(sr.bottom - er.bottom), at: Math.round(sr.bottom - er.bottom) + "-" + Math.round(sr.bottom - er.top) + "px above the sky\'s foot", worst: worst, text: e.textContent.replace(/\\s+/g, " ").trim().slice(0, 50) }); });' +
      ' return { rad: getComputedStyle(sky).borderBottomLeftRadius, rows: o };');
    if (name === 'Home') { await ev(P, 'var d = lensOffersDoc(getCurrentUser().uid); delete d.offers["lb_probe"]; return 1;'); }
    check('F ' + tag + ': the sky\'s rounded bottom corners stay', r.rad, '20px');
    for (const row of r.rows) {
      FOOT[tag + ' ' + row.row] = row;
      print('  E3 ' + tag + ' ' + row.row + ' (' + row.text + '), ' + row.at + ', box ' + JSON.stringify(row.box) + ', own ground ' + row.ground + ': worst ' + row.worst + ' to 1');
      check('F ' + tag + ': the ' + row.row + ' row reads 4.5 to 1 or better over its whole box (E3 as amended 20 Dec)', row.worst >= 4.5, true);
    }
    const want = name === 'Home' ? ['homecnt', 'hint', 'door'] : ['hint'];
    check('F ' + tag + ': the rows in the foot were measured (' + want.join(', ') + ')', want.every((w) => r.rows.some((x) => x.row === w)), true);
    if (name === 'Home') {
      const door = r.rows.find((x) => x.row === 'door');
      check('F ' + tag + ': the door row has its own ground made from the sky\'s colour (a see-through fill)', !!door && /color\(srgb|rgba/.test(door.ground) && door.ground !== 'none', true);
      if (DOOR_MAIN[tag]) { check('F ' + tag + ': the door row\'s box is identical to origin/main\'s ' + JSON.stringify(DOOR_MAIN[tag]), door && door.box, DOOR_MAIN[tag]); }
    }
  }

  async function lensE8(tag) {
    // E8: "Her reading" upright, Yumi's question italic. The library's lenses carry no reading; one is lent to a lens in
    // the page's memory only (never written), drawn by the app's own renderOpenLens, and taken back.
    await ev(P, 'var t = state.userThemes[' + J(IDS.lens) + ']; window.__lbHad = { lead: t.lead, q: t.q }; t.lead = "A reading lent for the measure."; t.q = "What does the river owe the people who wait?"; renderOpenLens(' + J(IDS.lens) + '); return 1;');
    await settle(P); await P.wait(300);
    const e8 = await ev(P, 'var p = document.querySelector(".lx.ol .ol-passage"), q = document.querySelector(".lx.ol .ol-q em"); return { reading: p ? getComputedStyle(p).fontStyle : null, question: q ? getComputedStyle(q).fontStyle : null };');
    await ev(P, 'var t = state.userThemes[' + J(IDS.lens) + '], had = window.__lbHad; t.lead = had.lead; t.q = had.q; if (had.lead === undefined) { delete t.lead; } if (had.q === undefined) { delete t.q; } renderOpenLens(' + J(IDS.lens) + '); return 1;');
    await settle(P); await P.wait(300);
    check('R ' + tag + ': E8, "Her reading" upright and Yumi\'s question italic', e8, { reading: 'normal', question: 'italic' });
  }

  // C: all text in Evening, against its own one-colour ground
  // Run in both moods: Evening must fail nowhere Day passes (Day's own colours are not this build's, E1); every line
  // under 4.5 in either mood is printed.
  async function allText(tag, m, solid, room) {
    const c = await ev(P, 'var t = __lb.things(document.getElementById("app")), n = 0, bad = [], skip = 0, i, solid = ' + (solid || 0) + '; for (i = 0; i < t.length; i++) { var e = t[i]; if (!__lb.own(e)) { continue; } if (e.closest(".sky,.ol-band,.lx-ystate,.yumi-panel,.yumi-bloom") || e.getBoundingClientRect().top < solid) { skip++; continue; } var g = __lb.ground(e); if (!g.c || g.img) { skip++; continue; } var fg = __lb.textColor(e); if (fg.a === 0) { skip++; continue; } var bg = g.c, r = __lb.ratioC(__lb.over(fg, bg), bg); n++; if (r < 4.5) { bad.push(__pg.name(e) + " " + r + " [" + e.textContent.replace(/\\s+/g, " ").trim().slice(0, 20) + "]"); } } return { n: n, skip: skip, bad: bad };');
    const names = c.bad.map((s) => s.split(' ')[0]);
    if (m === 'day') { CBAD[room] = names; if (c.bad.length) { print('  C ' + tag + ' (Day, unchanged by this build, E1): under 4.5: ' + c.bad.join('; ')); } return; }
    if (c.bad.length) { print('  C ' + tag + ': under 4.5: ' + c.bad.join('; ')); }
    const fresh = c.bad.filter((s) => (CBAD[room] || []).indexOf(s.split(' ')[0]) === -1);
    check('C ' + tag + ': all text in Evening 4.5 to 1 or better on its own ground, except what Day already draws under it (' + c.n + ' measured; ' + c.skip + ' on the sky, the band, a cover or a picture, checked in B, Y and F)', fresh, []);
  }

  // ======================================================================== F2: Day's 56px foot clears the rows at four phone widths
  await stage('F2', 'the counts and the hint clear the foot\'s 56px fade at 320, 360, 390 and 430 (E3 as amended 20 Dec)');
  for (const m of ['day', 'night']) {
    await setMood(m);
    for (const w of [320, 360, 390, 430]) {
      await size(P, w, 844);
      for (const [room, hash, rows] of [['Home', '#home', ['homecnt', 'hint']], ['You', '#profile', ['hint']]]) {
        if (room === 'Home') { await ev(P, 'var u = getCurrentUser().uid, d = lensOffersDoc(u); d.offers["lb_probe"] = { id: "lb_probe", name: "A probe offer", state: "open", bookIds: state.userBooks[u].bookIds.slice(0, 3), createdAt: 1 }; ensureLensOfferFields(d.offers["lb_probe"]); return 1;'); }
        await go(P, hash);
        const c = await ev(P, 'var sky = __lb.el(".home-page .sky.lx-sky") || __lb.el(".pf-sky-host .sky"), sr = sky.getBoundingClientRect(), q = ' + J(rows) + ', o = {}, i; for (i = 0; i < q.length; i++) { var e = sky.querySelector("." + q[i]); o[q[i]] = (e && __lb.shown(e) && e.textContent.trim()) ? Math.round(sr.bottom - e.getBoundingClientRect().bottom) : null; } return o;');
        if (room === 'Home') { await ev(P, 'var d = lensOffersDoc(getCurrentUser().uid); delete d.offers["lb_probe"]; return 1;'); }
        print('  F2 ' + room + ' ' + w + ' ' + NAME[m] + ': px from the foot to each row\'s bottom ' + JSON.stringify(c));
        check('F2 ' + room + ' ' + w + ' ' + NAME[m] + ': ' + rows.join(' and ') + ' clear the 56px fade', rows.every((k) => c[k] !== null && c[k] >= 56), true);
      }
    }
  }
  await size(P, 390, 844);

  // ======================================================================== K: --type-scale at 1.15 (report only)
  await stage('K', '--type-scale 1.15 on the band, report only; then back to 1');
  await size(P, 390, 844);
  for (const m of ['night', 'day']) {
    await setMood(m);
    for (const name of Object.keys(BAND)) {
      const hash = ROOMS.find((r) => r[0] === name)[1];
      await ev(P, 'document.documentElement.style.setProperty("--type-scale", "1.15"); return 1;');
      await go(P, hash);
      const k = await ev(P, 'var R = ' + J(BAND[name]) + ', a = __lb.el(R.anchor), r = a.getBoundingClientRect(), pb = R.anchor === ".about" ? r.top + 76 : r.bottom + 76, solid = pb - 64, t = __lb.things(document.body), st = __lb.rgb(__lb.tok("--band-streak")), worst = 99, cut = [], fade = [], i; for (i = 0; i < t.length; i++) { var e = t[i], er = e.getBoundingClientRect(); if (er.top >= pb) { continue; } if (er.top < solid && __lb.own(e)) { var g = __lb.ground(e), bg = (g.c && !g.img && g.el !== "html" && !/^section/.test(g.el)) ? g.c : st; worst = Math.min(worst, __lb.ratioC(__lb.over(__lb.textColor(e), bg), bg)); if (e.scrollWidth > e.clientWidth + 1 || er.right > document.documentElement.clientWidth + 1) { cut.push(__pg.name(e)); } } if (er.bottom > solid && er.top < pb && !__lb.opaqueOwn(e, document.getElementById("app"))) { fade.push(__pg.name(e)); } } return { worst: worst, cut: cut, inFade: fade };');
      print('  K ' + name + ' 390 ' + NAME[m] + ' at 1.15: worst lettering on the band ' + k.worst + ' to 1; cut off: ' + (k.cut.join(', ') || 'none') + '; lettering in the fade: ' + (k.inFade.join(', ') || 'none'));
    }
    await ev(P, 'document.documentElement.style.removeProperty("--type-scale"); return 1;');
  }
  check('K --type-scale is back to 1 and nothing in the app sets it', [await ev(P, 'return getComputedStyle(document.documentElement).getPropertyValue("--type-scale").trim();'), await ev(P, 'return document.documentElement.style.getPropertyValue("--type-scale");')], ['1', '']);

  // ======================================================================== the end
  await stage('LB9', 'the library unchanged, no page errors');
  await setMood('night');
  check('LB9 the library in the cloud: 150 books, 30 notes, 6 lenses (its hash was checked at LB0)', [rig.cloud.books(U).length, Object.keys(rig.cloud.notes(U)).length, Object.keys(rig.cloud.lens_names(U)).length], [150, 30, 6]);
  print('  E3 rows under 4.5: ' + (Object.keys(FOOT).filter((k) => FOOT[k].worst < 4.5).map((k) => k + ' ' + FOOT[k].worst).join('; ') || 'none'));
  const errs = P.errors.splice(0).concat(await ev(P, 'return __pg.errs.splice(0);'));
  check('LB9 no page errors and no console.error', errs.map((e) => String(e).split('\n')[0].slice(0, 140)), []);
});
