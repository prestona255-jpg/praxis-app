// Praxis rig -- suite y3: YUMI'S LENS CARDS AND THE HAND-OFF TO THE SKY (Y3, v3.361; docs/checkpoints/y3-lens-cards.md).
// On the standard test library, with a made-up reading (tools/rig/fixtures/y3/y3-fixtures.js) put through the app's own
// check and the app's own keep. No model is called: every Yumi call the page could make is counted and answered here.
//   S  step 3's text differs from v3.360's by the ruled lines only; steps 1 and 2 byte for byte (hashes of 3badb17's texts)
//   X  the explanation's checks: present, 3 to 5 sentences, 600 characters, no quotation mark, no reader-claim phrase; each
//      with a broken copy caught; x on the kept reading and in the #deepread texts
//   A  the apostrophe (Issues #61) in tie, q and x: a possessive after s, x, z passes; a quoted phrase, one ending in s, x or
//      z too, still fails; a broken copy caught
//   C  a reading without x and malformed readings draw no cards and throw nothing: the page and Home are today's
//   D  the card: the Lenses page's one card, the room, the orb first, half height, then the whole card in the brief's order;
//      every reader's sentence an exact slice of the saved answer; a doubled book once; a note on none of the books left off
//   E  Keep it, Later, Not this, Undo, Done, Escape, Back, a reload mid-way: the saved document after each. B4 (Not this,
//      Undo, Not this), B5 (a late load never paints over the room), B6 (only Done sets the rest aside), each with a broken
//      copy caught. The closing card's words. A lens short of two books skipped without a gap (condition 8)
//   F  after: a kept lens holds x after a talk rewrote "Her reading" and after a reload; the two false lines are gone from its
//      page and stay on another lens; a set-aside lens opens in the sky (Issues #123)
//   M  the merge's order (a, b, c), two devices, both directions, a clock a day behind, kept on one and refused on a stale one; the documents arriving
//      before the page's scripts are all in
//   N  the settle's other cases: forgotten stays forgotten, a lost offer made again whole, kept then let go, one name in two
//      readings, a lens an older app stripped; each wait or order with a broken copy caught
//   Q  the quick offer, "Ask Yumi again", Home and Your sky for a reader with cards and for one without; the automatic quick
//      read's request absent and present; the reader's own tap still asks (ruling 1)
//   L  every text on the card at 4.5 to 1 or better, Day and Evening, half and full, the fold open; reduced motion
//   Z  nothing of the library changed; no page error
// On 3badb17 (v3.360) it fails. README behaviours: 1 (a reload), 3 (the app writing by itself), 4 (a second device), 5 (closed offline).
// Run: powershell -NoProfile -ExecutionPolicy Bypass -File tools/rig/run.ps1 -Suite y3 -Tree . -Label HEAD -Out <log>
// Rig code, not app code: the app's ES3 rule does not bind it.
'use strict';

rigSuite(async function () {
  (0, eval)(await (await fetch('/__rig/fixtures/library/library.js', { cache: 'no-store' })).text());   // PraxisLibrary
  const LIB = PraxisLibrary, U = LIB.uid, V = 'y3-second', W = 'y3-quick';
  const LATCHES = 'booksLoaded === true && themesLoaded === true && notebookLoaded === true && lensOffersLoaded === true';
  print('== Y3 LENS CARDS AND THE SKY ROOM, on ' + LABEL + ' ==');
  const ev = async (d, js) => { try { return await d.ev('(async function(){ ' + js + ' })()'); } catch (e) { return { threw: String(e.message || e).split('\n')[0] }; } };
  // every way the page could ask Yumi, counted; the quick names answered with one lens of real books, a reading with nothing
  const CALLS = "window.__calls = []; if (window.YumiBrain) { YumiBrain.generateLensNames = function () { __calls.push('names'); return new Promise(function () {}); };" +
    " YumiBrain.generateLensReading = function () { __calls.push('reading'); return new Promise(function () {}); };" +
    " YumiBrain.generateLenses = function () { __calls.push('own'); return new Promise(function () {}); }; }" +
    " window.startCoverBackfill = function () {}; window.fetchAndApplyCover = function (i, s, cb) { if (cb) { setTimeout(cb, 5); } }; window.fetchAndApplyCoverByTitle = function (i, t, a, cb) { if (cb) { cb(null, null); } };";
  const IN = "(0, eval)(await (await fetch('/__rig/fixtures/y3/y3-fixtures.js', { cache: 'no-store' })).text()); __y3.seen(); " + CALLS +
    " var s = document.getElementById('ij-skip'); if (s) { s.click(); } var p = document.querySelector('.intro-panel-wrap'); if (p) { p.remove(); } return 1;";
  const size = async (d, w, h) => { d.frame.style.width = w + 'px'; d.frame.style.height = h + 'px'; await sleep(250); };
  async function ready(d) {
    await d.waitFor(LATCHES, 40000);
    await d.ev(motion('on'));                       // still, unless a stage asks for motion
    await ev(d, IN); await size(d, 390, 844); await d.wait(300);
    return d;
  }
  async function reload(d) { d.close(); await d.open(); return ready(d); }
  async function shelf(d, uid) {
    await d.sign_in(uid); await d.waitFor(LATCHES, 40000);
    const l = await d.ev(LIB.LOAD);
    await ev(d, "setProfile(getCurrentUser().uid, { yumiYes: 'granted', onboardingSeen: true }); return 1;");
    await ready(d); await d.wait(900);
    return l;
  }
  const VIS = 'function vis(e) { return !!(e && e.getClientRects().length && e.getBoundingClientRect().height > 0); } var c = document.querySelector(".kit-card:not(.kit-going)"), q = function (s) { return c.querySelector(s); }; ';
  const go = async (d, h) => { await ev(d, 'if (location.hash === ' + J(h) + ') { renderRoute(); } else { location.hash = ' + J(h) + '; } window.scrollTo(0, 0); return 1;'); await d.wait(350); };
  const hash = (d) => ev(d, 'return location.hash;');
  const cloudOffers = (uid) => rig.cloud.docs['userLensOffers/' + uid] || {};
  const cloudThemes = (uid) => { const t = rig.cloud.docs['userThemes/' + uid] || {}; return t.userThemes || t.themes || {}; };
  const newest = (uid) => { const r = cloudOffers(uid).readings || []; return r[r.length - 1] || { lenses: [] }; };
  const marks = (uid) => newest(uid).lenses.map((l) => l.d ? l.d.st : '');
  const st = (d) => ev(d, "var u = getCurrentUser().uid, D = lensDeepCards(u); return D ? D.cards.map(function (c) { return lensDeepState(u, D.reading.id, c.i); }) : null;");
  // the open card's button by its words, pressed as a finger does: what is drawn at its centre is what is clicked
  const press = (d, words) => ev(d, "var c = document.querySelector('.kit-card:not(.kit-going)') || document, l = c.querySelectorAll('button'), i, r, h; " +
    "for (i = 0; i < l.length; i++) { if (l[i].textContent === " + J(words) + ") { r = l[i].getBoundingClientRect(); h = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); " +
    "if (!(h === l[i] || l[i].contains(h))) { return 'covered by ' + (h ? h.className : 'nothing'); } h.click(); return 'ok'; } } return 'none';");
  const cardUp = async (d) => { try { await d.waitFor("(function () { var c = document.querySelector('.kit-card:not(.kit-going)'); return !!c && c.getBoundingClientRect().top < innerHeight - 100; })()", 6000); await d.wait(120); return true; } catch (e) { return false; } };
  const cardName = (d) => ev(d, "var h = document.querySelector('.kit-card:not(.kit-going) .dc-name h3'); return h ? h.textContent : null;");
  const forget = (d) => ev(d, "var u = getCurrentUser().uid, o = lensOffersDoc(u), k, ks = Object.keys(state.userThemes); for (k = 0; k < ks.length; k++) { if (state.userThemes[ks[k]].userId === u && state.userThemes[ks[k]].deep) { letGoLens(ks[k]); } } " +
    "ks = Object.keys(o.offers); for (k = 0; k < ks.length; k++) { removeLensOffer(u, ks[k]); } o.readings = []; markLensOffersDirty(); saveState(); return 1;");
  // forget() here only drops this device's list; the cloud's copy is emptied too, so the next reading starts clean
  const fresh = async (d, uid, opt) => { await forget(d); await d.wait(300); const c = cloudOffers(uid); c.readings = []; c.offers = {}; const k = await ev(d, 'return __y3.keep(' + (opt || '') + ');'); await d.wait(500); return k; };
  // a broken copy: one function's own text with one part changed, put in place, tried, and taken out again
  async function broken(d, fn, from, to, test) {
    const ok = await ev(d, 'var s = String(window[' + J(fn) + ']), t = s.split(' + J(from) + '); if (t.length !== 2) { return "the part is there " + (t.length - 1) + " times"; } window.__was = window[' + J(fn) + ']; window[' + J(fn) + '] = (0, eval)("(" + t.join(' + J(to) + ') + ")"); return "broken";');
    const r = (ok === 'broken') ? await test() : ok;
    await ev(d, 'if (window.__was) { window[' + J(fn) + '] = window.__was; window.__was = null; } return 1;');
    return r;
  }

  // ======================================================================== S
  await stage('S', 'the instruction texts');
  const P = await rig.device('phone').open();
  const lib = await shelf(P, U);
  const Lp = await rig.device('laptop').open();
  check('S the library, by its hash', lib.hash, lib.want);
  const FNV = 'function f(s) { var h = 2166136261, i; for (i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; } return s.length + ":" + h; } ';
  check('S steps 1 and 2 are v3.360\'s, byte for byte', await ev(P, FNV + 'return [f(DEEP_READ_STEP1), f(DEEP_READ_STEP2)];'), ['2701:1311689499', '2386:3781579305']);
  const XLINE = '- x: three to five sentences, at most 600 characters, in your own voice, on what these books do together and why they sit beside what the reader said. For a lens from the books alone, say that the reader did not speak about it. It explains the idea the books hold. It never states or implies a fact about the reader, and it follows every rule below.\n';
  const UNDO = [[XLINE, ''], ['The name, the tie, the question and x still name an idea', 'The name and the tie still name an idea'], ['into tie, q or x', 'into tie or q'], ['"tie":"...","x":"...","q"', '"tie":"...","q"'],
    ['what they said by putting its id in said', 'what they said, by id'], [' Their ids go in said and notes and nowhere else: never write an id such as a1.2 or n3 in the name, tie, q or x.', ' Cite ids instead.']];   // lost-send (v3.362)
  const back = await ev(P, FNV + 'var t = DEEP_READ_STEP3, u = ' + J(UNDO) + ', n = [], i; for (i = 0; i < u.length; i++) { n.push(t.split(u[i][0]).length - 1); t = t.split(u[i][0]).join(u[i][1]); } return [n, f(t), DEEP_READ_STEP3.indexOf("as well.\\n- x") !== -1 || /\\n- tie: [^\\n]*\\n- x: /.test(DEEP_READ_STEP3)];');
  check('S step 3: the four ruled changes and lost-send\'s two, once each, x straight after the tie; with them undone it is v3.360\'s, byte for byte', back, [[1, 1, 1, 1, 1, 1], '5560:894490333', true]);

  // ======================================================================== X
  await stage('X', 'the explanation\'s checks, each with a broken copy');
  await ev(P, "var u = getCurrentUser().uid, b = state.userBooks[u].bookIds; __y3.double(); captureNote('marginalia', '  She sees it first, and nobody asks her.\\nNobody. ', b[0], [], true); window.__n1 = nbJustSavedId; captureNote('marginalia', 'A note on a book far from this lens.', b[60], [], true); window.__n2 = nbJustSavedId; __y3.notes = { n1: __n1, n2: __n2 }; return 1;");
  await P.wait(600);
  const why = (js) => ev(P, 'var r = __y3.run({ change: function (L) { ' + js + ' } }); return r.lenses.length === 6 ? "kept" : (r.drops[0] ? r.drops[0].why : "none");');
  const S3 = 'One thing. Two things. Three things.';
  const XC = [
    ['no x', 'delete L[0].x;', 'it has no explanation (x)', "typeof x !== 'string' || deepReadTrim(x) === ''", 'false', "it has no explanation (x)"],
    ['two sentences', 'L[0].x = "One thing. Two things.";', 'the explanation is not three to five sentences (2)', 'n < 3', 'n < 2'],
    ['six sentences', 'L[0].x = "A one. B two. C three. D four. E five. F six.";', 'the explanation is not three to five sentences (6)', 'n > 5', 'n > 6'],
    ['601 characters', 'L[0].x = "One thing. Two things. " + new Array(578).join("y") + ".";', 'the explanation is over 600 characters (601)', 'x.length > DEEP_READ_X_MAX', 'x.length > DEEP_READ_X_MAX + 1'],
    ['a quotation mark', 'L[0].x = "One \\"thing\\" here. Two things. Three things.";', 'a quotation mark in the explanation', 'deepReadQuoteIn(x)', 'false']];
  check('X three and five sentences, and 600 characters, pass; Dr. and an initial end no sentence',
    [await why('L[0].x = ' + J(S3) + ';'), await why('L[0].x = "A one. B two. C three. D four. E five.";'), await why('L[0].x = "One thing. Two things. " + new Array(577).join("y") + ".";'), await why('L[0].x = "Dr. Ada J. Varnell begins. Two things. Three things.";')], ['kept', 'kept', 'kept', 'kept']);
  for (const c of XC) {
    check('X ' + c[0] + ': dropped, and named in the drops', await why(c[1]), c[2]);
    if (c[0] === 'no x') { check('X no x: the broken copy is caught (it does not answer as the app does)', (await broken(P, 'deepReadXWhy', c[3], c[4], () => why(c[1]))) === c[2], false); }
    else { check('X ' + c[0] + ': a copy without the check is caught (it keeps the lens)', await broken(P, 'deepReadXWhy', c[3], c[4], () => why(c[1])), 'kept'); }
  }
  const claim = await ev(P, 'var t = ["You are someone who waits.", "You always come back to this.", "As a reader you want more.", "You tend to linger."], i; for (i = 0; i < t.length; i++) { if (lensVoiceHit(t[i], false)) { return t[i]; } } return null;');
  check('X a reader-claim phrase to try is found in the app\'s own list', !!claim, true);
  const CL = 'L[0].x = ' + J(claim + ' Two things. Three things.') + ';';
  check('X a reader-claim phrase in x: dropped, as in tie and q', /^a reader-claim phrase/.test(await why(CL)), true);
  check('X a copy that does not read x for it is caught', await broken(P, 'deepReadCheckStep3', ' || lensVoiceHit(L.x, false)', '', () => why(CL)), 'kept');

  // ======================================================================== A
  await stage('A', 'the apostrophe, in tie, q and x');
  const RQ = String.fromCharCode(8217), LQ = String.fromCharCode(8216), DR = String.fromCharCode(8221), DL = String.fromCharCode(8220);
  const inField = { tie: (p) => 'L[0].tie = ' + J('These books keep ' + p + ' in view.') + ';', q: (p) => 'L[0].q = ' + J('Where does ' + p + ' begin?') + ';', x: (p) => 'L[0].x = ' + J('These books keep ' + p + ' in view. Two things. Three things.') + ';' };
  const POSS = ["students' brilliance", 'students' + RQ + ' brilliance', "Marx' question", 'Berlioz' + RQ + ' silence', "Freire's hope", 'the readers' + RQ + ' and the writers' + RQ + ' work'];
  const QUOTED = ["'the lost souls'", LQ + 'the lost souls' + RQ, "'le prix'", LQ + 'le prix' + RQ, "'jazz'", LQ + 'jazz' + RQ, '"the lost souls"', DL + 'jazz' + DR, "'the open door'", LQ + 'the open door' + RQ, "students' 'lost souls'"];
  const FAILS = { tie: 'a quotation mark in the tie', q: 'a quotation mark in the question', x: 'a quotation mark in the explanation' };
  for (const f of ['tie', 'q', 'x']) {
    const a = [], b = [];
    for (const p of POSS) { a.push(await why(inField[f](p))); }
    for (const p of QUOTED) { b.push(await why(inField[f](p))); }
    check('A ' + f + ': ' + POSS.length + ' possessives are not quotation marks', a, POSS.map(() => 'kept'));
    check('A ' + f + ': ' + QUOTED.length + ' real quoted phrases still fail, those ending in s, x or z too', b, QUOTED.map(() => FAILS[f]));
  }
  const OLD = "'sxzSXZ'.indexOf(s.charAt(i - 1)) !== -1";
  check('A a copy without the new rule is caught (it drops a possessive)', await broken(P, 'deepReadQuoteIn', OLD, 'false', () => why(inField.tie(POSS[0]))), FAILS.tie);
  check('A a copy that lets every apostrophe through is caught (it keeps a quoted phrase)', await broken(P, 'deepReadQuoteIn', 'i > 0 && ' + OLD, 'true', () => why(inField.tie("'jazz'"))), 'kept');

  // ======================================================================== C
  await stage('C', 'a reading without x, and malformed readings: no cards, nothing thrown');
  await fresh(P, U);
  const SHAPES = {
    'no x (made before Y3)': 'r.lenses.forEach(function (l) { delete l.x; });', 'one shown lens with an empty x': 'r.lenses[2].x = "  ";', 'no lenses': 'delete r.lenses;', 'a null lens': 'r.lenses[1] = null;',
    'a book number past the list': 'r.lenses[0].books[0] = 9999;', 'a book number as text': 'r.lenses[0].books[0] = "1";', 'books not a list': 'r.lenses[0].books = { 0: 1 };', 'a sentence id not in the answers': 'r.lenses[0].said = ["a7.1"];',
    'an answer without text': 'r.answers[0] = {};', 'no books': 'r.books = null;', 'a book without an author field': 'delete r.books[3].author;', 'an idea without words': 'r.lenses[0].ideas[0] = { i: 1 };', 'the reading is a string': 'd.readings[d.readings.length - 1] = "x";', 'the reading is null': 'd.readings[d.readings.length - 1] = null;' };
  const errs0 = P.errors.length;
  for (const k of Object.keys(SHAPES)) {
    const r = await ev(P, 'var u = getCurrentUser().uid, d = lensOffersDoc(u), keep = JSON.stringify(d.readings), r = d.readings[d.readings.length - 1], out; ' + SHAPES[k] +
      ' location.hash = "#lenses"; renderLensesPage(); out = [lensDeepCards(u), lensDeepWaiting(u), !!document.querySelector(".dc-ready"), !!document.querySelector(".lx-page")]; lensDeepSettle(u); location.hash = "#home"; renderRoute(); lxHomeSky(u); d.readings = JSON.parse(keep); return out;');
    check('C ' + k, r, [null, 0, false, true]);
  }
  check('C nothing thrown', P.errors.slice(errs0), []);
  check('C the same reading, whole, draws five cards', await ev(P, 'return lensDeepCards(getCurrentUser().uid).cards.length;'), 5);

  // ======================================================================== D
  await stage('D', 'the hand-off and the card');
  await go(P, '#lenses');
  check('D the Lenses page: one card, "Your lenses are ready." and a gold "See them"', await ev(P, 'var l = document.querySelectorAll(".dc-ready"), b = l[0] && l[0].querySelector("button"); return [l.length, l[0] && l[0].querySelector("h3").textContent, b && b.textContent, b && getComputedStyle(b).backgroundColor === (function () { var x = document.createElement("i"); x.style.color = "var(--gold)"; document.body.appendChild(x); var c = getComputedStyle(x).color; x.remove(); return c; })()];'),
    [1, 'Your lenses are ready.', 'See them', true]);
  await P.ev(motion('off'));
  await ev(P, 'document.querySelector(".dc-ready button").click(); return 1;'); await P.wait(700);
  const orb = await ev(P, 'var R = dcRoom, l = R ? R.rec.S.items : [], v = []; ["tabbar", "yumi-bloom", "capScrim", "capSheet", "capToast", "statusbar-scrim"].forEach(function (i) { var e = document.getElementById(i); if (e && e.getClientRects().length) { v.push(i); } }); var r = document.querySelector(".dc-room").getBoundingClientRect(); ' +
    'return { hash: location.hash, card: !!document.querySelector(".kit-card"), arriving: l.filter(function (x) { return x.state === "deciding"; }).map(function (x) { return x.name; }), kept: l.filter(function (x) { return x.state === "kept" || x.state === "own"; }).length, layers: v, nav: document.querySelector(".app-nav").getClientRects().length, room: [Math.round(r.left), Math.round(r.top), Math.round(r.width), Math.round(r.height)] };');
  check('D the sky room, full screen, the app\'s own layers not drawn; the first lens arrives as an orb with no card yet, the six kept lenses in the sky', orb,
    { hash: '#lenses/sky', card: false, arriving: ['Whoever the story leaves out'], kept: 6, layers: [], nav: 0, room: [0, 0, 390, 844] });
  const t0 = Date.now(); await cardUp(P); const waited = Date.now() - t0 + 700;
  check('D the card rises about a second and a half after the orb (' + waited + ' ms measured)', waited > 1200 && waited < 2600, true);
  await P.ev(motion('on')); await P.wait(300);
  const half = await ev(P, VIS + 'var r = c.getBoundingClientRect(), x = q(".dc-x"), cs = getComputedStyle(x), h3 = q(".dc-name h3"); return { top: Math.round(r.top / innerHeight * 100) / 100, bottom: Math.round(r.bottom), label: q("h2").textContent, name: h3.textContent, q: q(".dc-q em").textContent, xLines: Math.round(x.getBoundingClientRect().height / parseFloat(cs.lineHeight)), more: vis(q(".dc-more")), rest: vis(q(".dc-rest")), pager: q(".dc-pager").textContent, dots: c.querySelectorAll(".dc-dots i").length, acts: [].map.call(c.querySelectorAll(".dc-acts button"), function (b) { return b.textContent; }), focus: document.activeElement === h3 };');
  check('D half height: the label, the name, the question, two lines of the explanation, Read more; the foot', half,
    { top: 0.48, bottom: 844, label: 'From what you said', name: 'Whoever the story leaves out', q: 'Who is standing just outside the frame of your next book?', xLines: 2, more: true, rest: false, pager: 'Lens 1 of 5', dots: 5, acts: ['Keep it', 'Later', 'Not this'], focus: true });
  check('D "Read more" opens the rest', [await press(P, 'Read more'), await ev(P, VIS + 'return [c.classList.contains("dc-half"), vis(q(".dc-rest")), vis(q(".dc-more"))];')], ['ok', [false, true, false]]);
  const full = await ev(P, VIS + 'var x = q(".dc-x"), order = [q("h2"), q(".dc-name .mark"), q(".dc-q .seedbox"), x, q(".dc-covers"), q(".dc-foldb")].map(function (e) { return e.getBoundingClientRect().top; }), i, up = true; for (i = 1; i < order.length; i++) { if (order[i] <= order[i - 1]) { up = false; } } ' +
    'var ink = document.createElement("i"); ink.style.color = "var(--ink)"; c.appendChild(ink); var want = getComputedStyle(ink).color; ink.remove(); return { up: up, x: x.textContent === __y3.X[0], kids: x.children.length, upright: getComputedStyle(x).fontStyle, ink: getComputedStyle(x).color === want && getComputedStyle(x).opacity === "1", count: q(".dc-cnt").textContent, covers: c.querySelectorAll(".dc-covers li").length, authors: [].map.call(c.querySelectorAll(".dc-covers small"), function (s) { return s.textContent; }), fold: q(".dc-foldb").getAttribute("aria-expanded"), foldName: q(".dc-foldb span").textContent, inside: vis(q(".dc-in")), thin: / thin/i.test(c.textContent) };');
  const auth4 = await ev(P, 'var b = state.userBooks[getCurrentUser().uid].bookIds; return [0, 1, 2, 3].map(function (i) { return state.books[b[i]].author; });');
  check('D full height, top to bottom in the brief\'s order; x whole, upright, one ink; the book on the shelf twice drawn once; the fold closed; no word of a thin book', full,
    { up: true, x: true, kids: 0, upright: 'normal', ink: true, count: '4 books', covers: 4, authors: auth4, fold: 'false', foldName: 'What this rests on', inside: false, thin: false });
  await ev(P, 'document.querySelector(".kit-card .dc-foldb").click(); return 1;'); await P.wait(150);
  const fold = await ev(P, 'var n = document.querySelector(".kit-card .dc-in"), l = n.querySelectorAll(".dc-line"), i, o = []; for (i = 0; i < l.length; i++) { o.push([l[i].querySelector("b") ? l[i].querySelector("b").textContent : "", l[i].querySelector("p").textContent, l[i].querySelector("small") ? l[i].querySelector("small").textContent : ""]); } return { heads: [].map.call(n.querySelectorAll("h4"), function (h) { return h.textContent; }), lines: o };');
  const T4 = await ev(P, 'var b = state.userBooks[getCurrentUser().uid].bookIds; return [0, 1, 2, 3].map(function (i) { return state.books[b[i]].title; });');
  check('D the fold: the reader\'s sentences, their note, four ideas (author, idea, title), then the tie; the note on none of its books left off', fold, { heads: ['In your words', 'In the books'], lines: [
    ['', 'I read to find out who teh story leaves out.', 'You said this to Yumi'], ['', 'Then I go looking for them!', 'You said this to Yumi'], ['', '  She sees it first, and nobody asks her.\nNobody. ', 'Your note on ' + T4[0]],
    [auth4[0], 'what book 1 asks of the one who tells it', T4[0]], [auth4[1], 'what book 2 asks of the one who tells it', T4[1]], [auth4[2], 'what book 3 asks of the one who tells it', T4[2]], [auth4[3], 'what book 4 asks of the one who tells it', T4[3]],
    ['', 'These books put the missing person at the centre of the telling.', '']] });
  const slices = await ev(P, 'var u = getCurrentUser().uid, D = lensDeepCards(u), bad = [], n = 0; D.cards.forEach(function (c) { c.said.forEach(function (s) { n++; var a = D.reading.answers[+s.id.charAt(1) - 1].text; if (a.indexOf(s.text) === -1 || !s.text) { bad.push(s); } }); }); return { n: n, bad: bad, saved: D.reading.answers.map(function (a) { return a.text; }).join("|") === __y3.answers.join("|") };');
  check('D every reader\'s sentence on every card is an exact slice of the saved answer (' + slices.n + ')', [slices.n >= 5, slices.bad, slices.saved], [true, [], true]);
  check('D the lens from the books alone says so', await ev(P, 'var D = lensDeepCards(getCurrentUser().uid); return D.cards.map(dcLabel);'), ['From what you said', 'From your books alone', 'From what you said', 'From what you said', 'From what you said']);
  // the pull: down from full to half, up from half to full, by the grabber
  const drag = (dy) => ev(P, 'var c = document.querySelector(".kit-card"), g = c.children[0], r = g.getBoundingClientRect(), y = r.top + 2, o = function (t, yy) { g.dispatchEvent(new PointerEvent(t, { bubbles: true, cancelable: true, pointerId: 1, button: 0, clientX: 195, clientY: yy })); }; o("pointerdown", y); o("pointermove", y + ' + dy + '); o("pointerup", y + ' + dy + '); return [!c.classList.contains("kit-going"), c.classList.contains("dc-half")];');
  check('D the grabber: down from full is half height; up from half is full; down from half leaves the room with nothing decided', [await drag(150), await drag(-120), await drag(150), await drag(200)], [[true, true], [true, false], [true, true], [false, true]]);
  await P.wait(700);
  check('D after the pull away: the Lenses page, every card undecided', [await hash(P), await st(P)], ['#lenses', ['', '', '', '', '']]);

  // ======================================================================== E
  await stage('E', 'Keep it, Later, Not this, Undo, Done, a reload mid-way');
  await fresh(P, U);
  const RID = await ev(P, 'return lensDeepCards(getCurrentUser().uid).reading.id;');
  await go(P, '#lenses/sky'); await cardUp(P);
  check('E Keep it', await press(P, 'Keep it'), 'ok'); await cardUp(P); await P.wait(700);
  const tid = 'theme_d_' + RID + '_0', kt = cloudThemes(U)[tid] || {};
  check('E Keep it: in the cloud the lens is the reader\'s own with her explanation, question and what it rests on; the mark says kept; no offer left', [kt.name, kt.origin, (kt.deep || {}).x === kt.lead, (kt.deep || {}).q, ((kt.deep || {}).said || []).length, marks(U), Object.keys(cloudOffers(U).offers || {})],
    ['Whoever the story leaves out', 'hers', true, 'Who is standing just outside the frame of your next book?', 2, ['kept', '', '', '', '', ''], []]);
  check('E the flower wears it: the sky holds seven kept lenses, the new one among them', await ev(P, 'var l = dcRoom.rec.S.items.filter(function (x) { return x.state === "kept" || x.state === "own"; }); return [l.length, l.some(function (x) { return x.name === "Whoever the story leaves out"; })];'), [7, true]);
  check('E the next card is the second', [await cardName(P), await ev(P, 'return document.querySelector(".kit-card:not(.kit-going) .dc-pager").textContent;')], ['The house that will not empty', 'Lens 2 of 5']);
  check('E Later', await press(P, 'Later'), 'ok'); await cardUp(P); await P.wait(700);
  const of1 = (cloudOffers(U).offers || {})['loff_d_' + RID + '_1'] || {};
  check('E Later: set aside in the cloud, mark and offer with one date, no lens made', [of1.state, marks(U)[1], of1.decidedAt === newest(U).lenses[1].d.at, !!cloudThemes(U)['theme_d_' + RID + '_1']], ['later', 'later', true, false]);
  check('E the set-aside lens stands in the sky', await ev(P, 'return dcRoom.rec.S.items.filter(function (x) { return x.state === "later"; }).map(function (x) { return x.name; });'), ['The house that will not empty']);
  check('E Not this', await press(P, 'Not this'), 'ok'); await cardUp(P); await P.wait(700);
  const undoAt = () => ev(P, 'var u = document.querySelector(".dc-undo"), b = u && u.querySelector("button"), r = b && b.getBoundingClientRect(), h = r && document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return u ? [Math.round(u.getBoundingClientRect().top) < 60, h === b, document.querySelectorAll(".dc-undo").length, r.height >= 44, u.parentNode.classList.contains("kit-card")] : null;');
  check('E Not this: remembered in the cloud, and Undo at the top of the room, tappable, inside the card for Tab', [marks(U)[2], ((cloudOffers(U).offers || {})['loff_d_' + RID + '_2'] || {}).state, await undoAt()], ['declined', 'declined', [true, true, 1, true, true]]);
  check('E Undo: the card is back, undecided here and in the cloud', [await press(P, 'Undo'), await cardUp(P), await cardName(P)], ['ok', true, 'Endings that stay open']); await P.wait(700);
  check('E Undo: an open mark (v3.363; no mark before), no offer, Undo gone', [marks(U)[2], !!(cloudOffers(U).offers || {})['loff_d_' + RID + '_2'], await undoAt()], ['open', false, null]);
  // B4: Not this, Undo, Not this: remembered, after a reload too
  await press(P, 'Not this'); await cardUp(P); await P.wait(700);
  const t10 = Date.now(); await reload(P);
  check('E B4 Not this, Undo, Not this, then a reload: remembered on the device and in the cloud', [await st(P), await ev(P, 'return lensOfferList(getCurrentUser().uid, "declined").map(function (o) { return o.name; });'), ((cloudOffers(U).offers || {})['loff_d_' + RID + '_2'] || {}).state], [['kept', 'later', 'declined', '', ''], ['Endings that stay open'], 'declined']);
  await go(P, '#lenses');
  check('E a reload mid-way: what was decided stays decided, "See them" is still there for the rest', await ev(P, 'return [!!document.querySelector(".dc-ready"), lensDeepWaiting(getCurrentUser().uid)];'), [true, 2]);
  await go(P, '#lenses/sky'); await cardUp(P);
  check('E and the room goes on with the fourth, no Undo carried over', [await cardName(P), await undoAt()], ['Teaching as noticing', null]);
  // B5: a late load, a finished quick read or an old toast's Undo redraws the Lenses page: the room and its card stay
  const LATE = 'renderLensesPage(); lxRefresh(); lxAfterLensWrite(); return [!!document.querySelector("#app .dc-room"), !!document.querySelector("#app .lx-page"), document.querySelectorAll(".kit-card:not(.kit-going)").length];';
  check('E B5 a late load never paints over the room; the open card stays', [await ev(P, LATE), await cardName(P)], [[true, false, 1], 'Teaching as noticing']);
  check('E B5 a copy without the hand-off is caught', (await broken(P, 'renderLensesPage', "location.hash === '#lenses/sky'", 'false', () => ev(P, LATE)))[1], true);
  // B6: Escape and Back decide nothing
  const ESC = 'document.activeElement.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true })); return 1;';
  await go(P, '#lenses'); await go(P, '#lenses/sky'); await cardUp(P); await ev(P, ESC); await P.wait(700);
  check('E B6 Escape: the Lenses page, nothing decided', [await hash(P), await st(P)], ['#lenses', ['kept', 'later', 'declined', '', '']]);
  await go(P, '#lenses/sky'); await cardUp(P); await ev(P, 'history.back(); return 1;'); await P.wait(900);
  check('E B6 Back: the Lenses page, nothing decided, no card left, the app\'s bars back', [await hash(P), await st(P), await ev(P, 'return [document.querySelectorAll(".kit-card").length, document.body.classList.contains("dc-sky"), document.getElementById("tabbar").getClientRects().length > 0];')], ['#lenses', ['kept', 'later', 'declined', '', ''], [0, false, true]]);
  const snap = await ev(P, 'return JSON.stringify(state.userLensOffers[getCurrentUser().uid]);');
  const badEsc = await broken(P, 'dcCard', "why === 'done'", 'true', async () => { await go(P, '#lenses/sky'); await cardUp(P); await ev(P, ESC); await P.wait(300); return st(P); });
  check('E B6 a copy that lets Escape set the rest aside is caught', badEsc, ['kept', 'later', 'declined', 'later', 'later']);
  await ev(P, 'state.userLensOffers[getCurrentUser().uid] = JSON.parse(' + J(snap) + '); clearPendingSync("lensOffers", getCurrentUser().uid, ["loff_d_' + RID + '_3", "loff_d_' + RID + '_4"]); markLensOffersDirty(); saveState(); return 1;'); await P.wait(500);
  await go(P, '#lenses'); await go(P, '#lenses/sky'); await cardUp(P);
  check('E Done: pressed on the fourth', await press(P, 'Done'), 'ok'); await P.wait(900);
  check('E Done sets the undecided rest aside and goes to the Lenses page', [await hash(P), await st(P), marks(U)], ['#lenses', ['kept', 'later', 'declined', 'later', 'later'], ['kept', 'later', 'declined', 'later', 'later', '']]);
  await go(P, '#lenses/sky'); await P.wait(300);
  check('E with nothing left to decide the sky shows the lenses set aside, and decides nothing (Issues #123, v3.366; before, it was not entered)', [await hash(P), await ev(P, 'return document.querySelector(".kit-card:not(.kit-going) .dc-pager").textContent;'), await st(P)], ['#lenses/sky', 'Lens 1 of 3', ['kept', 'later', 'declined', 'later', 'later']]);
  await go(P, '#lenses');
  // the ten seconds
  await fresh(P, U); await go(P, '#lenses/sky'); await cardUp(P); await press(P, 'Not this'); const u0 = Date.now(); await cardUp(P);
  await P.wait(Math.max(0, 9000 - (Date.now() - u0))); const at9 = !!(await undoAt()); await P.wait(1900);
  check('E Undo stands at 9 seconds and is gone at 11; the decision stays', [at9, await undoAt(), (await st(P))[0]], [true, null, 'declined']);
  for (const w of ['Keep it', 'Keep it', 'Keep it', 'Not this']) { await cardUp(P); await press(P, w); await P.wait(150); }
  await cardUp(P);
  check('E after the last one: "Three lenses are yours." and "Go to your lenses"', await ev(P, 'var c = document.querySelector(".kit-card:not(.kit-going)"); return [c.querySelector("h2").textContent, c.querySelector(".is-gold").textContent];'), ['Three lenses are yours.', 'Go to your lenses']);
  check('E "Go to your lenses" goes there', [await press(P, 'Go to your lenses'), await (async () => { await P.wait(700); return hash(P); })()], ['ok', '#lenses']);
  await fresh(P, U); await go(P, '#lenses/sky');
  for (let i = 0; i < 5; i++) { await cardUp(P); await press(P, i % 2 ? 'Later' : 'Not this'); await P.wait(150); }
  await cardUp(P);
  check('E none kept: "Nothing kept this time."', await ev(P, 'return document.querySelector(".kit-card:not(.kit-going) h2").textContent;'), 'Nothing kept this time.');
  await press(P, 'Go to your lenses'); await P.wait(600);
  // condition 8: lens 4 (books 17 and 18) loses one book
  await fresh(P, U);
  const skip = await ev(P, 'var u = getCurrentUser().uid, b = state.userBooks[u].bookIds, id = b[17], was = b.slice(0), D; b.splice(17, 1); D = lensDeepCards(u); location.hash = "#lenses/sky"; renderRoute(); var p = document.querySelector(".kit-card:not(.kit-going) .dc-pager"), o = [D.cards.map(function (c) { return c.i; }), p.textContent, p.querySelectorAll("i").length]; location.hash = "#lenses"; renderRoute(); state.userBooks[u].bookIds = was; return o;');
  check('E a lens with fewer than two books left is skipped, and the count and dots have no gap', skip, [[0, 1, 2, 3], 'Lens 1 of 4', 4]);

  // ======================================================================== F
  await stage('F', 'after: the kept lens and the set-aside card');
  await fresh(P, U);
  const F0 = await ev(P, 'var u = getCurrentUser().uid, D = lensDeepCards(u), t = lensDeepDecide(u, D.reading.id, 0, "kept"); lensDeepDecide(u, D.reading.id, 1, "later"); return { t: t.id, x: D.cards[0].x };');
  await ev(P, 'lensKeepExchange("theme", getCurrentUser().uid, ' + J(F0.t) + ', [{ t: "I see it another way.", lead: "Rewritten after a talk.", q: "A new question?" }], ""); return 1;'); await P.wait(800);
  await reload(P);
  check('F after a talk rewrote "Her reading" and a reload: the lens still holds her first explanation, question and what it rests on', await ev(P, 'var t = state.userThemes[' + J(F0.t) + ']; return [t.lead, t.deep.x, t.deep.q, t.deep.said.length, t.deep.ideas.length];'), ['Rewritten after a talk.', F0.x, 'Who is standing just outside the frame of your next book?', 2, 4]);
  await go(P, '#lens/' + F0.t);
  const FALSE1 = 'from their titles, authors and categories only', FALSE2 = 'because you put it there';
  const page = (id) => ev(P, 'location.hash = "#lens/' + id + '"; renderRoute(); var a = document.getElementById("app"), all = a.textContent, i, c = a.querySelectorAll(".ol-cvb"); for (i = 0; i < c.length && i < 8; i++) { c[i].click(); c = a.querySelectorAll(".ol-cvb"); all += a.textContent; } var f = a.querySelector(".dc-foldb"); return { false1: all.indexOf(' + J(FALSE1) + ') !== -1, false2: all.indexOf(' + J(FALSE2) + ') !== -1, fold: !!f, first: a.textContent.indexOf("What Yumi first wrote") !== -1, x: a.textContent.indexOf(' + J(F0.x) + ') !== -1 };');
  check('F its page: neither false line; "What this rests on" holds what Yumi first wrote', await page(F0.t), { false1: false, false2: false, fold: true, first: true, x: true });
  const other = await ev(P, 'var u = getCurrentUser().uid, k, t; for (k in state.userThemes) { t = state.userThemes[k]; if (t.userId === u && !t.deep && t.bookIds.length > 2) { ensureThemeFields(t); t.lead = "A quick reading."; t.reading = t.lead; t.origin = "hers"; return k; } } return null;');
  check('F another lens keeps both lines, and has no fold', await page(other), { false1: true, false2: true, fold: false, first: false, x: false });
  const sheet = await ev(P, 'location.hash = "#lenses"; renderRoute(); openLensSheet(' + J(F0.t) + '); var s = document.querySelector(".lx-sheet") || document.body, t = s.textContent, o = [!!s.querySelector(".dc-foldb"), t.indexOf(' + J(FALSE2) + ') !== -1, t.indexOf("for her clause") !== -1]; if (lxSheetOpen) { lxSheetOpen(true); } return o;');
  check('F its sheet: the fold, no false line', sheet, [true, false, false]);
  await go(P, '#lenses');
  await ev(P, 'var l = document.querySelectorAll(".lx-lrow"), i; for (i = 0; i < l.length; i++) { if (l[i].textContent.indexOf("The house that will not empty") !== -1) { l[i].click(); } } return 1;'); await cardUp(P);
  await press(P, 'Read more'); await P.wait(150);
  check('F the set-aside lens opens in the sky (Issues #123, v3.366): the label, x whole, the fold, the three buttons, the pager', await ev(P, VIS + 'return [q("h2").textContent, q(".dc-x").textContent === __y3.X[1], vis(q(".dc-rest")), !!q(".dc-foldb"), [].map.call(c.querySelectorAll(".dc-acts button"), function (b) { return b.textContent; }), !!q(".dc-pager")];'), ['From your books alone', true, true, true, ['Keep it', 'Later', 'Not this'], true]);
  check('F Keep it there keeps it', [await press(P, 'Keep it'), (await st(P))[1]], ['ok', 'kept']); await P.wait(700); await go(P, '#lenses');
  await ev(P, 'letGoLens(' + J(F0.t) + '); return 1;'); await P.wait(600); await reload(P);
  check('F a deep lens the reader lets go stays gone after a reload: no lens, no offer, its card not asked again', await ev(P, 'var u = getCurrentUser().uid, D = lensDeepCards(u); return [!!state.userThemes[' + J(F0.t) + '], lensOfferList(u, "later").length, lensDeepState(u, D.reading.id, 0), lensDeepWaiting(u)];'), [false, 0, 'kept', 3]);

  // ======================================================================== M
  await stage('M', 'the merge: a kept lens beats everything; a decided one an undecided one; the newer decision wins');
  const CLOCK = (ms) => 'if (!window.__rn) { window.__rn = Date.now; } Date.now = function () { return window.__rn.call(Date) + (' + ms + '); }; ';
  const DEC = (pairs) => 'var u = getCurrentUser().uid, r = lensDeepCards(u).reading.id; ' + pairs.map((p) => CLOCK(p[2]) + 'lensDeepDecide(u, r, ' + p[0] + ', ' + J(p[1]) + '); ').join('') + CLOCK(0) + 'return 1;';
  const H = 3600000, D1 = 24 * H;
  // lens 0  a: kept on the phone long ago, refused on the stale laptop just now -> kept, once
  // lens 1  b: undecided on the phone, set aside on the laptop with a date a year old -> set aside
  // lens 2  c: set aside on the phone an hour ago, refused on the laptop now -> refused
  // lens 3  c: refused on the phone now, set aside on the laptop an hour ago -> refused
  // lens 4  b: refused on the phone with a date a year old, undecided on the laptop -> refused
  const ONE = [[0, 'kept', -5 * D1], [2, 'later', -H], [3, 'declined', 0], [4, 'declined', -365 * D1]], TWO = [[0, 'declined', 0], [1, 'later', -365 * D1], [2, 'declined', 0], [3, 'later', -H]];
  const WANT = ['kept', 'later', 'declined', 'declined', 'declined'];
  const once = (d) => ev(d, 'var u = getCurrentUser().uid, D = lensDeepCards(u), k = lensKeptThemes(u).filter(function (t) { return t.deep && t.deep.reading === D.reading.id && t.deep.i === 0; }).length, o = lensOffersDoc(u).offers, n = 0, i, bad = []; for (i in o) { if (o[i].deep) { n++; if (o[i].state !== lensDeepState(u, D.reading.id, o[i].deep.i)) { bad.push(i); } } } location.hash = "#lenses"; renderRoute(); var rows = document.getElementById("app").textContent.split("Whoever the story leaves out").length - 1; return [k, n, bad, rows];');
  for (const first of ['phone', 'laptop']) {
    const uid = (first === 'phone') ? U : V;
    if (first === 'laptop') { await shelf(P, V); }
    await fresh(P, uid);
    await Lp.sign_in(uid); await ready(Lp);
    check('M ' + first + ' first: both devices hold the same undecided cards', [await st(P), await st(Lp)], [['', '', '', '', ''], ['', '', '', '', '']]);
    rig.cloud.offline.add('phone'); rig.cloud.offline.add('laptop');
    await ev(P, DEC(ONE)); await ev(Lp, DEC(TWO)); await P.wait(500);
    const A = (first === 'phone') ? P : Lp, B = (first === 'phone') ? Lp : P;
    P.close(); Lp.close();
    rig.cloud.offline.delete(A.name); await A.open(); await ready(A); await A.wait(900);
    rig.cloud.offline.delete(B.name); await B.open(); await ready(B); await B.wait(900);
    A.close(); await A.open(); await ready(A); await A.wait(900);
    check('M ' + first + ' first: on the phone', await st(P), WANT);
    check('M ' + first + ' first: on the laptop', await st(Lp), WANT);
    check('M ' + first + ' first: kept on one, refused on a stale one: one kept lens, drawn once, no offer of it; every offer agrees with its card', [await once(P), await once(Lp)], [[1, 4, [], 1], [1, 4, [], 1]]);
    check('M ' + first + ' first: in the cloud', [!!Object.values(cloudThemes(uid)).find((t) => t.deep && t.deep.i === 0), Object.values(cloudOffers(uid).offers || {}).filter((o) => o.deep).map((o) => o.deep.i + o.state).sort()], [true, ['1later', '2declined', '3declined', '4declined']]);
  }
  // the clock behind: the laptop, a day behind, has seen the phone's Later; its own Not this is the reader's newer word
  await ev(Lp, DEC([[1, 'declined', -D1]])); await Lp.wait(700); await reload(P);
  check('M a device whose clock is a day behind: its later decision still wins', [(await st(P))[1], newest(V).lenses[1].d.st], ['declined', 'declined']);
  // the kept lens let go on one device; the card kept again on the other after it: kept, once (rule a over the pending delete)
  rig.cloud.offline.add('phone');
  await ev(P, 'var u = getCurrentUser().uid, D = lensDeepCards(u); letGoLens(lensDeepTheme(u, D.reading.id, 0).id); return 1;'); await P.wait(300); P.close();
  await ev(Lp, 'var u = getCurrentUser().uid, D = lensDeepCards(u), t = lensDeepTheme(u, D.reading.id, 0); t.keptAt = lensDeepMark(u, D.reading.id, 0, "kept") + 60000; lensDeepLens(u, D.reading.id, 0).d.at = t.keptAt; markThemesDirty(); saveState(); return 1;'); await Lp.wait(700);
  rig.cloud.offline.delete('phone'); await P.open(); await ready(P); await P.wait(700);
  check('M let go on one, kept again after it on the other: kept, once', [(await st(P))[0], (await once(P))[0]], ['kept', 1]);
  // broken copies of the order's two pure steps
  const JOIN = 'var a = { lenses: [{ name: "n" }, { name: "m", d: { st: "later", at: 9 } }] }, b = { lenses: [{ name: "n", d: { st: "later", at: 1 } }, { name: "m", d: { st: "declined", at: 5 } }] }; lensMarksJoin(a, b); return a.lenses.map(function (l) { return l.d ? l.d.st + l.d.at : ""; });';
  check('M the join: a decision over none whatever its date, the newer over the older', await ev(P, JOIN), ['later1', 'later9']);
  check('M a copy that lets the older win is caught', await broken(P, 'lensDeepNewer', 'b.at > a.at', 'b.at < a.at', () => ev(P, JOIN)), ['later1', 'declined5']);
  check('M a copy that leaves an undecided one undecided is caught', await broken(P, 'lensMarksJoin', '!a || ', 'a && ', () => ev(P, JOIN)), ['', 'later9']);
  // the documents arriving before deep-read.js is in: the settle waits for the page's scripts, then runs
  const EARLY = 'var u = getCurrentUser().uid, D = lensDeepCards(u), id = "loff_d_" + D.reading.id + "_2", o = lensOffersDoc(u).offers[id], was = window.deepReadSplit, add = document.addEventListener, later = [], r = [], st = o.state; o.state = (st === "later") ? "declined" : "later"; o.decidedAt = 1; ' +
    'window.deepReadSplit = undefined; document.addEventListener = function (n, f) { if (n === "DOMContentLoaded") { later.push(f); } else { add.apply(document, arguments); } }; r.push(lensDeepSettle(u)); document.addEventListener = add; window.deepReadSplit = was; r.push(later.length); later.forEach(function (f) { f(); }); r.push(lensOffersDoc(u).offers[id].state === st); return r;';
  check('M documents that arrive while the scripts still load are settled once they are in', await ev(P, EARLY), [false, 1, true]);
  // a lens an older app kept (no `deep`): taken as the card's own, once
  const OLDAPP = await ev(P, 'var u = getCurrentUser().uid, D, t; ' + 'state.userLensOffers[u].readings = []; __y3.keep(); D = lensDeepCards(u); t = createUserTheme("Slow on purpose"); t.origin = "hers"; t.hersName = "Slow on purpose"; t.keptAt = Date.now() + 5; t.bookIds = D.cards[4].books.slice(0); lensDeepDecide; lensDeepSettle(u); return [lensDeepState(u, D.reading.id, 4), !!t.deep && t.deep.x === __y3.X[4], lensDeepWaiting(u)];');
  check('M a set-aside deep lens an older app kept is found as the card\'s own and given its explanation back', OLDAPP, ['kept', true, 4]);

  // ======================================================================== N
  await stage('N', 'the settle\'s other cases (the red-team on the build)');
  if (!P.frame) { await P.open(); }
  Lp.close(); await P.sign_in(U); await ready(P); await fresh(P, U);
  const NRID = await ev(P, 'return lensDeepCards(getCurrentUser().uid).reading.id;'), ND = (i, st) => ev(P, 'lensDeepDecide(getCurrentUser().uid, ' + J(NRID) + ', ' + i + ', ' + J(st) + '); return 1;');
  await ND(0, 'declined'); await ND(1, 'later'); await P.wait(700);
  // forgotten offline: the cloud still holds the offer when the device comes back
  await go(P, '#lenses'); rig.cloud.offline.add('phone');
  const FG = await ev(P, 'var a = document.getElementById("app"), b = [].filter.call(a.querySelectorAll("button"), function (x) { return x.textContent.indexOf("Remembered as not this") !== -1; })[0]; b.click(); a = document.getElementById("app"); var fine = a.textContent.indexOf("Forgetting lets her") !== -1; [].filter.call(a.querySelectorAll("button"), function (x) { return x.textContent === "Let her forget this"; })[0].click(); return [fine, document.body.textContent.indexOf("She may offer Whoever the story leaves out again") !== -1, document.body.textContent.indexOf("Forgotten.") !== -1];');
  check('N forgetting a deep lens of the newest reading: the fold says it lets her, and no "She may offer" (v3.363)', FG, [true, false, true]);
  await P.wait(300); P.close(); rig.cloud.offline.delete('phone'); await P.open(); await ready(P); await P.wait(900);
  check('N forgotten stays forgotten though the cloud still held the offer; the card is undecided again (v3.363)', await ev(P, 'var u = getCurrentUser().uid; return [!!lensOfferById(u, "loff_d_" + ' + J(NRID) + ' + "_0"), lensDeepState(u, ' + J(NRID) + ', 0)];'), [false, '']);
  await ND(3, 'later'); await P.wait(700);
  check('N and it is out of the cloud', [!!(cloudOffers(U).offers || {})['loff_d_' + NRID + '_0'], !!(cloudOffers(U).offers || {})['loff_d_' + NRID + '_1']], [false, true]);
  // set aside, its offer lost: made again with every book and what it rests on, and not before the shelf and the notebook are in
  const LOST = 'var u = getCurrentUser().uid, id = "loff_d_" + ' + J(NRID) + ' + "_1", r = [], b = booksLoaded, n = notebookLoaded, o; delete lensOffersDoc(u).offers[id]; ' +
    'booksLoaded = false; lensDeepSettle(u); r.push(!!lensOfferById(u, id)); booksLoaded = b; notebookLoaded = false; lensDeepSettle(u); r.push(!!lensOfferById(u, id)); notebookLoaded = n; lensDeepSettle(u); o = lensOfferById(u, id); r.push(!!o, o && o.state, o && o.bookIds.length, o && o.deep.ideas.length, o && o.deep.x === __y3.X[1]); return r;';
  const LOSTWANT = [false, false, true, 'later', 4, 4, true];
  check('N set aside, its offer lost: made again whole, once the shelf and the notebook are in', await ev(P, LOST), LOSTWANT);
  check('N a copy that does not wait for them is caught', (await broken(P, 'lensDeepSettle', "&& (typeof notebookLoaded === 'undefined' || notebookLoaded)", '', () => ev(P, LOST)))[1], true);
  // kept, then let go, and an old offer of it still standing: nothing stands
  check('N kept then let go: an older offer of it is taken out', await ev(P, 'var u = getCurrentUser().uid, rd = lensDeepReadingById(u, ' + J(NRID) + '), id = "loff_d_" + ' + J(NRID) + ' + "_1", o = lensOfferById(u, id); rd.lenses[1].d = { st: "kept", at: o.decidedAt + 10 }; lensDeepSettle(u); return [!!lensOfferById(u, id), lensDeepState(u, ' + J(NRID) + ', 1), !!lensDeepTheme(u, ' + J(NRID) + ', 1)];'), [false, 'kept', false]);
  // two readings with a lens of one name: an older app's kept lens is the newest's, and shows once
  const TWOR = 'var u = getCurrentUser().uid, d = lensOffersDoc(u), k, r1, r2, t; for (k in state.userThemes) { if (state.userThemes[k].hersName === "Slow on purpose") { delete state.userThemes[k]; } } d.offers = {}; d.readings = []; __y3.keep({ at: Date.now() - 9000 }); __y3.keep(); r1 = d.readings[0]; r2 = d.readings[1]; ' +
    'r2.lenses[4].d = { st: "later", at: Date.now() }; t = createUserTheme("Slow on purpose"); t.origin = "hers"; t.hersName = "Slow on purpose"; t.keptAt = Date.now() + 5; t.bookIds = lensDeepCards(u).cards[4].books.slice(0); lensDeepSettle(u); ' +
    'return [d.readings.length, t.deep && t.deep.reading === r2.id, !!r1.lenses[4].d, lensOfferList(u, "later").length];';
  check('N two readings with a lens of one name: the older app\'s kept lens is the newest reading\'s, once', await ev(P, TWOR), [2, true, false, 0]);
  check('N a copy that walks the oldest first is caught', await broken(P, 'lensDeepSettle', 'for (ri = d.readings.length - 1; ri >= 0; ri--)', 'for (ri = 0; ri < d.readings.length; ri++)', () => ev(P, TWOR)), [2, false, true, 1]);
  // a kept lens an older app stripped, met by a device that has nothing yet: what it rests on is whole after its first load
  await fresh(P, U); await ND.call(null, 0, 'later'); await P.wait(200);
  const SR = await ev(P, 'var u = getCurrentUser().uid, D = lensDeepCards(u); return lensDeepDecide(u, D.reading.id, 2, "kept").id;'); await P.wait(700);
  const strip = (o) => { if (o && typeof o === 'object') { if (o[SR] && o[SR].deep) { delete o[SR].deep; return true; } return Object.values(o).some(strip); } return false; };
  const did = strip(rig.cloud.docs['userThemes/' + U]);
  await ev(P, 'var i, k = Object.keys(localStorage); for (i = 0; i < k.length; i++) { if (/praxis_state|praxis_v/.test(k[i])) { localStorage.removeItem(k[i]); } } return 1;');
  await reload(P); await P.wait(900);
  check('N a kept lens an older app stripped is whole again on a device with an empty store', [did, await ev(P, 'var t = state.userThemes[' + J(SR) + ']; return t && t.deep ? [t.deep.x === __y3.X[2], t.deep.ideas.length > 0] : null;')], [true, [true, true]]);
  P.close();

  // ======================================================================== Q
  await stage('Q', 'the quick offers and the quick read');
  Lp.close();
  await shelf(Lp.frame ? Lp : await Lp.open(), W);
  const QUICK = "var u = getCurrentUser().uid, d = lensOffersDoc(u), b = state.userBooks[u].bookIds; function off(id, st, lead) { d.offers[id] = { id: id, userId: u, name: 'Quick ' + st, bookIds: b.slice(30, 34), state: st, q: 'A quick question?', lead: lead, reading: lead, round: 1, said: [], names: [], look: lensMakeLook('Quick ' + st, []), createdAt: Date.now(), decidedAt: 0 }; markPendingSync('lensOffers', u, id); } off('loff_q1', 'open', 'A quick lead.'); off('loff_q2', 'later', ''); ensureLensOfferFields(d.offers.loff_q1); ensureLensOfferFields(d.offers.loff_q2); d.lastReadAt = Date.now(); d.lastReadBookCount = lensShelfCount(u); lxGenFor(u).autoTried = true; lxGenFor(u).status = 'idle'; markLensOffersDirty(); saveState(); return 1;";
  const LOOK = "location.hash = '#lenses'; renderRoute(); var a = document.getElementById('app').textContent, u = getCurrentUser().uid, r = lxHomeSky(u); var h = r.host.textContent, sh; lxSkySheet(r); sh = document.body.textContent.indexOf('Yumi has an offer for you \\u00b7') !== -1; if (lxSheetOpen) { lxSheetOpen(true); } " +
    "return { takeItUp: a.indexOf('Take it up') !== -1, askAgain: a.indexOf('Ask Yumi again') !== -1, ready: a.indexOf('Your lenses are ready.') !== -1, later: a.indexOf('Quick later') !== -1, home: h.indexOf('Yumi has an offer for you') !== -1, homeAsk: /Ask Yumi again|ask Yumi to read/i.test(h), yourSky: sh };";
  await ev(Lp, QUICK);
  check('Q a reader without a deep reading sees today\'s page: the quick offer, Home and Your sky announce it', await ev(Lp, LOOK), { takeItUp: true, askAgain: false, ready: false, later: true, home: true, homeAsk: false, yourSky: true });
  // Y4a: Lenses first asks whether this account is on the deep-read list; "Ask Yumi again" is not drawn until that is answered
  await Lp.waitFor("typeof talkList === 'undefined' || (talkList.st !== '' && talkList.st !== 'asking')", 35000);
  check('Q and "Ask Yumi again" once nothing is open', await ev(Lp, "var u = getCurrentUser().uid, d = lensOffersDoc(u), o = d.offers.loff_q1; delete d.offers.loff_q1; location.hash = '#lenses'; lxGenFor(u).status = 'done'; renderRoute(); var r = document.getElementById('app').textContent.indexOf('Ask Yumi again') !== -1; d.offers.loff_q1 = o; return r;"), true);
  const AUTO = "var u = getCurrentUser().uid, d = lensOffersDoc(u), g = lxGenFor(u), o = d.offers; d.offers = {}; d.lastReadAt = 0; d.lastReadBookCount = 0; g.autoTried = false; g.status = 'idle'; __calls.length = 0; maybeAutoLensRead(u, false); lensRunGeneration(u); d.offers = o; g.status = 'idle'; return __calls.slice(0);";
  check('Q without cards the automatic quick read makes its request', (await ev(Lp, AUTO))[0], 'names');
  await ev(Lp, '__y3.keep(); return 1;'); await Lp.wait(500);
  check('Q with cards: no quick offer, no "Ask Yumi again"; the set-aside quick lens as before; Home shows its same row for the deep cards; Your sky announces none', await ev(Lp, LOOK), { takeItUp: false, askAgain: false, ready: true, later: true, home: true, homeAsk: false, yourSky: false });
  check('Q with cards the automatic quick read, and a direct one, make no request', await ev(Lp, AUTO), []);
  check('Q Home\'s row opens the Lenses page', await ev(Lp, "location.hash = '#home'; renderRoute(); var b = document.querySelector('.lx-sky .door:not([hidden])'); if (!b) { return 'no row'; } b.click(); return new Promise(function (r) { setTimeout(function () { r(location.hash); }, 300); });"), '#lenses');
  check('Q the quick offer is hidden, not deleted', await ev(Lp, 'return lensOffersDoc(getCurrentUser().uid).offers.loff_q1.state;'), 'open');
  check('Q the reader\'s own tap still asks: a set-aside quick lens not yet read, and "Ask Yumi to read it" on their own lens', await ev(Lp, "__calls.length = 0; location.hash = '#lenses'; renderRoute(); var l = document.querySelectorAll('.lx-lrow'), i, u = getCurrentUser().uid, k, own = null; for (i = 0; i < l.length; i++) { if (l[i].textContent.indexOf('Quick later') !== -1) { l[i].click(); } } if (lxSheetOpen) { lxSheetOpen(true); } for (k in state.userThemes) { if (state.userThemes[k].userId === u && state.userThemes[k].bookIds.length > 3) { own = k; } } lxAskToRead(own, function () {}); return __calls;"), ['reading', 'own']);
  await ev(Lp, "var u = getCurrentUser().uid, D = lensDeepCards(u), i; for (i = 0; i < D.cards.length; i++) { lensDeepDecide(u, D.reading.id, D.cards[i].i, 'later'); } return 1;");
  const decided = await ev(Lp, LOOK);
  check('Q all decided: no quick offer comes back, no "Ask Yumi again", Home announces nothing', [decided.takeItUp, decided.askAgain, decided.ready, decided.home], [false, false, false, false]);

  // ======================================================================== L
  await stage('L', 'every text on the card reads, in both moods; reduced motion');
  const READ = "function rgb(s) { var m = s.match(/[\\d.]+/g).map(Number); return { r: m[0], g: m[1], b: m[2], a: m.length > 3 ? m[3] : 1 }; } function col(v) { var x = document.createElement('i'); x.style.color = v; document.body.appendChild(x); var c = rgb(getComputedStyle(x).color); x.remove(); return c; }" +
    " function lum(c) { return [c.r, c.g, c.b].map(function (v) { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }).reduce(function (s, v, i) { return s + v * [0.2126, 0.7152, 0.0722][i]; }, 0); } function over(f, b) { return { r: f.r * f.a + b.r * (1 - f.a), g: f.g * f.a + b.g * (1 - f.a), b: f.b * f.a + b.b * (1 - f.a), a: 1 }; }" +
    " var c = document.querySelector('.kit-card:not(.kit-going)'), page = col('var(--page)'), w = document.createTreeWalker(c, NodeFilter.SHOW_TEXT), n, bad = [], k = 0, low = 99; while ((n = w.nextNode())) { if (!/\\S/.test(n.nodeValue) || !n.parentElement.getClientRects().length) { continue; } var e = n.parentElement, a = e, stack = [], g = page, i; while (a && a !== c) { stack.push(rgb(getComputedStyle(a).backgroundColor)); a = a.parentElement; } for (i = stack.length - 1; i >= 0; i--) { g = over(stack[i], g); }" +
    " var f = over(rgb(getComputedStyle(e).color), g), l1 = lum(f), l2 = lum(g), r = (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05); k++; low = Math.min(low, r); if (r < 4.5) { bad.push(e.className + ' ' + r.toFixed(2) + ' ' + n.nodeValue.slice(0, 20)); } } return { n: k, low: Math.round(low * 100) / 100, bad: bad };";
  // one device open: Chrome holds back the animation frames of a frame scrolled out of the driver's window, and the kit
  // puts its card on screen from one
  P.close(); if (!Lp.frame) { await Lp.open(); await ready(Lp); }
  if (!rig.cloud.docs['userBooks/' + W]) { await shelf(Lp, W); }
  await fresh(Lp, W); await size(Lp, 390, 844);
  for (const m of ['night', 'day']) {
    await go(Lp, '#profile'); await ev(Lp, "document.querySelector('.pf-mood-row [data-act=\"mood-" + m + "\"]').click(); return 1;"); await Lp.wait(200);
    await go(Lp, '#lenses/sky'); await cardUp(Lp);
    await press(Lp, 'Not this'); await cardUp(Lp); await Lp.wait(150);      // Undo is in the card too
    const h1 = await ev(Lp, READ);
    const rm = await press(Lp, 'Read more'); await ev(Lp, "document.querySelector('.kit-card:not(.kit-going) .dc-foldb').click(); return 1;"); await Lp.wait(150);
    check('L ' + m + ': Read more pressed, the fold open', [rm, await ev(Lp, "var c = document.querySelector('.kit-card:not(.kit-going)'); return [c.classList.contains('dc-half'), c.querySelector('.dc-foldb').getAttribute('aria-expanded')];")], ['ok', [false, 'true']]);
    const f1 = await ev(Lp, READ);
    print('  ' + m + ': half ' + h1.n + ' texts, lowest ' + h1.low + '; full with the fold open ' + f1.n + ' texts, lowest ' + f1.low);
    check('L ' + (m === 'day' ? 'Day' : 'Evening') + ': every text at 4.5 to 1 or better, at half and at full height', [h1.n > 8, h1.bad, f1.n > 14, f1.bad], [true, [], true, []]);
    await press(Lp, 'Undo'); await go(Lp, '#lenses');
  }
  // the NEW card only: the one just left stays on the page, under the screen (844), for its 480 ms, and comes first. The new card's movement
  // must take under 1 ms and is waited out, never forced; no frame drawn in 5 s, or a movement with no end, fails in words with nothing measured
  const still = await ev(Lp, "location.hash = '#lenses/sky'; renderRoute(); var c = document.querySelector('.kit-card:not(.kit-going)'), drawn = false, t0 = performance.now(), slow = []; if (!c) { return 'no new card at once: an orb came first'; }" +
    " function moves() { return c.getAnimations({ subtree: true }).filter(function (a) { return a.effect.target === c; }); } function say(a) { return (a.effect.pseudoElement || '') + ' ' + (a.transitionProperty || a.animationName || 'a movement') + ' ' + a.effect.getComputedTiming().endTime + ' ms'; }" +
    " ['', '::before', '::after'].forEach(function (p) { var s = getComputedStyle(c, p || null); (s.transitionDuration + ',' + s.transitionDelay).split(',').forEach(function (v) { if (!(parseFloat(v) < 0.001)) { slow.push(p + ' transition ' + v.trim()); } }); }); moves().forEach(function (a) { if (!(a.effect.getComputedTiming().endTime < 1)) { slow.push(say(a)); } });" +
    " requestAnimationFrame(function () { drawn = true; }); while (!drawn || moves().length) { if (performance.now() - t0 > 5000) { return drawn ? 'the movement never ended: ' + moves().map(say).join(', ') : 'no frame was drawn in 5 seconds'; } await new Promise(function (r) { setTimeout(r, 10); }); }" +
    " return { slow: slow, open: !c.classList.contains('kit-going'), top: Math.round(c.getBoundingClientRect().top) };");
  check('L reduced motion: the card is simply there, with no orb first and no rise', still, { slow: [], open: true, top: 404 });
  // Undo at computer width: its own row, never over the next card's Done
  await go(Lp, '#lenses'); await size(Lp, 320, 568); await go(Lp, '#lenses/sky'); await cardUp(Lp);
  check('L at 320 by 568 the label, the name, the question and both lines of the explanation are in sight at half height', await ev(Lp, VIS + 'var f = q(".dc-foot").getBoundingClientRect().top, x = q(".dc-x").getBoundingClientRect(); return [c.classList.contains("dc-half"), Math.round(x.height / parseFloat(getComputedStyle(q(".dc-x")).lineHeight)), x.bottom <= f, q("h2").getBoundingClientRect().height < 30];'), [true, 2, true, true]);
  await size(Lp, 1360, 720); await press(Lp, 'Not this'); await cardUp(Lp); await Lp.wait(700);
  check('L at computer width Undo stands clear of the title and Done, and both can be pressed', await ev(Lp, "var c = document.querySelector('.kit-card:not(.kit-going)'), u = c.querySelector('.dc-undo'), b = u && u.querySelector('button'), d = c.querySelector('.kit-done') || c.querySelectorAll('button')[0], hit = function (e) { var r = e.getBoundingClientRect(), h = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return h === e || e.contains(h); }; return [!!u, d.textContent, hit(d), hit(b), u.getBoundingClientRect().bottom <= d.getBoundingClientRect().top, u.getBoundingClientRect().top >= 0];"), [true, 'Done', true, true, true, true]);
  await press(Lp, 'Undo');
  await size(Lp, 1360, 900); await Lp.wait(200);
  check('L at computer width the kit\'s centred panel holds the whole card, inside the window', await ev(Lp, VIS + 'var r = c.getBoundingClientRect(); return [Math.round(r.width), r.top >= 0 && r.bottom <= innerHeight, vis(q(".dc-rest")), vis(q(".dc-more")), document.documentElement.scrollWidth <= innerWidth];'), [520, true, true, false, true]);

  // ======================================================================== Z
  await stage('Z', 'nothing else changed; no page error');
  check('Z the first reader\'s books in the cloud: the library\'s 150 and the double', rig.cloud.books(U).length, 151);
  check('Z no page errors on any device', rig.devs.map((d) => d.name + ': ' + d.errors.join(' | ')), rig.devs.map((d) => d.name + ': '));
});
