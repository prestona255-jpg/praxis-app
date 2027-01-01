// Praxis rig -- second-round.js: what the y5- suites share (Y5a, v3.367; docs/checkpoints/y5a-second-round.md). Loaded into the
// driver page after lens-kit.js and lens-return.js: a reading of eight with three held, its door, and the body of the two -sky suites.
// Every step works on 31eec42 too, so a PROOF row fails there by its own answer and not by a throw.
// Rig code, not app code: the app's ES3 rule does not bind it.
window.SecondRound = async function () {
  'use strict';
  const R = await LensReturn(), K = R.K, S = { R: R, K: K };
  S.HELD = ['Maps that argue', 'Rooms with one window', 'What the river keeps'];
  S.SEE = 'See the second round';
  S.THREE = '{ change: __y3.three }';
  // a new reading of eight; the first five answered (all Later unless told), then what list says of the held ones (5, 6, 7)
  S.fresh = async (d, first, held, opt) => {
    await K.go(d, '#home'); await K.fresh(d, K.U, opt || S.THREE);
    const list = (first || R.ALL).concat(held || []); if (list.length) { await K.decide(d, list); }
    await d.wait(300); await K.go(d, '#lenses');
  };
  // the card on the Lenses page: its headline, its line, its button; null when it is not there
  S.held = (d) => K.ev(d, "var c = document.querySelector('#app .dc-held'); return c ? [c.querySelector('h3').textContent, c.querySelector('p').textContent, c.querySelector('button').textContent] : null;");
  S.see = async (d) => { await d.waitFor("!document.querySelector('.kit-card')", 5000).catch(() => {}); const a = await K.press(d, S.SEE); await K.cardUp(d); return a; };
  // the reader's word on the held lenses, by the marks
  S.st = (d) => K.ev(d, "var u = getCurrentUser().uid, r = lensDeepCards(u); return r ? [5, 6, 7].map(function (i) { return lensDeepState(u, r.reading.id, i); }) : null;");
  S.out = async (d, words) => { const a = await K.press(d, words); await d.wait(700); return a; };
  S.end = (d) => K.ev(d, "var c = document.querySelector('.kit-card.dc-end:not(.kit-going)'); if (!c) { return null; } var p = c.querySelector('.dc-x'); return [c.querySelector('h2').textContent, p ? p.textContent : ''];");
  return S;
};

// THE SKY'S LOOK: five, seven and nine lenses, a card open and the end card, a first arrival and a return visit, at three sizes, in one mood.
// The ring turns once in five minutes: each picture is measured at 48 steps of a full turn. "On the flower" is the flower's middle three
// fifths, as the recon measured it.
window.SecondRoundSky = async function (mood) {
  'use strict';
  const S = await SecondRound(), R = S.R, K = S.K, P = await rig.device('phone').open(600), day = mood === 'day', M = day ? 'Day' : 'Evening';
  print('== THE SKY WHILE A CARD IS OPEN, AND AT THE END, in ' + M + ', on ' + LABEL + ' ==');
  await K.shelf(P, K.U);
  await K.ev(P, "var t = state.userThemes, u = getCurrentUser().uid; Object.keys(t).forEach(function (k) { if (t[k].userId === u) { letGoLens(k); } }); return 1;");
  await K.go(P, '#profile'); await K.ev(P, "document.querySelector('.pf-mood-row [data-act=\"mood-" + (day ? 'day' : 'night') + "\"]').click(); return 1;"); await P.wait(150);
  check('the mood is ' + M, await K.ev(P, "return document.documentElement.getAttribute('data-mood') === 'day';"), day);
  const LOOK = "if (!dcRoom) { return 'no room'; } var Z = dcRoom.rec.S, h = dcRoom.rec.host, th0 = Z.th, k, C = document.querySelector('.kit-card:not(.kit-going)'); if (!C) { return 'no card'; } var top = C.getBoundingClientRect().top, N = 48, " +
    "o = { n: Z.items.length, rows: Z.fx, card: Math.round(top), shown: 0, others: 0, flower: 0, onArt: 0, under: 0, off: 0, dim: 0, hi: 9999, lo: 0, wide: 0 }; for (k = 0; k < N; k++) { Z.th = k * Math.PI * 2 / N; Z.place(true); " +
    "var co = h.querySelector('.core svg').getBoundingClientRect(), q = .2 * co.width; [].forEach.call(h.querySelectorAll('.orb'), function (e) { var a = e.querySelector('.art').getBoundingClientRect(), l = e.querySelector('.l'), r = l.getBoundingClientRect(), D = e.classList.contains('deciding'), see = r.width > 0 && getComputedStyle(l).opacity === '1', op = parseFloat(getComputedStyle(e).opacity) * parseFloat(getComputedStyle(e.querySelector('.body')).opacity); " +
    "o.hi = Math.min(o.hi, Math.round(a.top)); o.lo = Math.max(o.lo, Math.round(Math.max(a.bottom, r.width ? r.bottom : 0))); if (see) { o.wide = Math.max(o.wide, Math.round(r.width)); if (r.left < co.right - q && r.right > co.left + q && r.top < co.bottom - q && r.bottom > co.top + q) { o.flower++; } } " +
    "if (D) { if (see) { o.shown++; } if (a.bottom > top + 1 || (see && r.bottom > top + 1)) { o.under++; } if (a.top < -1 || a.left < -1 || a.right > innerWidth + 1 || r.left < -1 || r.right > innerWidth + 1) { o.off++; } if (op < 1) { o.dim++; } var x = (a.left + a.right - co.left - co.right) / 2, y = (a.top + a.bottom - co.top - co.bottom) / 2; if (Math.sqrt(x * x + y * y) < co.width * .3) { o.onArt++; } } else { if (see) { o.others++; } if (op > .5) { o.bright = (o.bright || 0) + 1; } } }); } " +
    "Z.th = th0; Z.place(true); return o;";
  const SIZES = [[390, 844], [390, 664], [320, 568]], W = ['Doors', 'Rivers in winter', 'The third sister', 'Maps nobody signed', 'Kitchen arguments'], rows = [];
  // first arrival: four of the five in Later, the fifth being decided, and so many quick lenses beside them
  for (const n of [5, 7, 9]) {
    await stage(String(n), n + ' lenses in the sky');
    const setup = async (open) => { await S.fresh(P, open ? R.ALL.slice(0, 4) : R.ALL.slice(0, 4).concat([[4, 'kept']])); if (n > 5) { await R.quick(P, W.slice(0, n - 5).map((x) => ({ name: x, read: true })), 0); } };
    for (const back of [false, true]) {
      await setup(!back);
      for (const s of SIZES) {
        await K.size(P, s[0], s[1]); await K.go(P, '#lenses');
        if (back) { await R.tapRow(P); } else { await K.go(P, '#lenses/sky'); await K.cardUp(P); }
        await P.wait(120);
        const a = await K.ev(P, LOOK), what = (back ? 'a return visit' : 'a first arrival') + ', ' + n + ' lenses, ' + s.join(' by ');
        print('  ' + M + ' card ' + what + ' ' + J(a));

        check('PROOF ' + what + ': only the lens being decided is named, always; the others dimmed; its name off the flower, itself clear of flower, card and edges',
          [a.n, a.shown, a.others, a.dim, a.bright || 0, a.flower, a.onArt, a.under, a.off], [n, 48, 0, 0, 0, 0, 0, 0, 0]);
      }
    }
    // the end card: a first arrival's (the ones held are told of) and a return visit's
    for (const back of [false, true]) {
      for (const s of SIZES) {
        await setup(!back); await K.size(P, s[0], s[1]); await K.go(P, '#lenses');
        if (back) { await R.tapRow(P); for (let i = 0; i < n + 1 && !(await R.end(P)); i++) { await R.press(P, 'Later'); } } else { await K.go(P, '#lenses/sky'); await K.cardUp(P); await R.press(P, 'Keep it'); }
        await P.wait(120);
        const a = await K.ev(P, LOOK), what = 'the end card after ' + (back ? 'a return visit' : 'a first arrival') + ', ' + n + ' lenses, ' + s.join(' by ');
        // the empty sky below the lowest lens or name, above the card
        print('  ' + M + ' ' + what + ' ' + J(a) + ' empty ' + (a.card - a.lo));
        const b = await K.ev(P, "var c = document.querySelector('.kit-card.dc-end'), b = [].filter.call(c.querySelectorAll('button'), function (x) { return x.textContent === 'Go to your lenses'; })[0], r = b.getBoundingClientRect(), t = document.elementFromPoint(r.left + r.width / 2, r.bottom - 2); return [t === b, r.bottom <= innerHeight - 8];");
        check('PROOF ' + what + ': the lenses fill the sky, no name on the flower' + (s[0] === 320 ? ', no names at 320 wide' : ', names 112 px at most') + ', the button whole',
          [a.n, a.card - a.lo < (s[0] === 320 ? 110 : 90), a.flower, s[0] === 320 ? a.wide === 0 : a.wide > 0 && a.wide <= 112, a.hi >= 0, a.lo <= a.card, b], [n, true, 0, true, true, true, [true, true]]);
      }
    }
  }

  await stage('last', 'near colours, Undo, the page colour, Home and You');
  // near colours: eight new names in one sky never share a family while one is free; a stored look is not made again
  const FAM = 'var F = [0, 1, 2, 3, 4, 5, 1, 4, 6, 7, 1, 2, 3, 6, 2, 3, 0], L = [], seen = {}, i, j, twice = 0; for (j = 0; j < 40; j++) { L = []; seen = {}; for (i = 0; i < 8; i++) { var k = lensMakeLook("Name " + j + " " + i, L); if (seen["f" + F[k.pi]]) { twice++; } seen["f" + F[k.pi]] = 1; L.push(k); } } var full = lensMakeLook("The ninth", L); return [twice, L.length, !!full && typeof full.pi === "number"];';
  check('PROOF new lenses: forty skies of eight, no two of one colour family; a ninth still gets a colour', await K.ev(P, FAM), [0, 8, true]);
  await S.fresh(P, []);
  check('HOLD a stored colour is not made again', await K.ev(P, "var u = getCurrentUser().uid, t = createUserTheme('Kept long ago'), was = J0(t); function J0(x) { return JSON.stringify(x.look); } t.look = PraxisHand.makeLook('Kept long ago', []); was = J0(t); ensureLensLooks(u); var now = J0(state.userThemes[t.id]); letGoLens(t.id); return was === now && was.length > 20;"), true);
  // Undo at the top, on a tall phone: the lenses are under it, not behind it
  await K.size(P, 390, 844); await K.go(P, '#lenses/sky'); await K.cardUp(P); await R.press(P, 'Not this'); await P.wait(200);
  const undo = "var u = document.querySelector('.dc-undo'), b = u ? u.getBoundingClientRect().bottom : -1, Z = dcRoom.rec.S, k, hit = 0; for (k = 0; k < 48; k++) { Z.th = k * Math.PI * 2 / 48; Z.place(true); var e = dcRoom.rec.host.querySelector('.orb.deciding'); if (e && (e.querySelector('.art').getBoundingClientRect().top < b || e.querySelector('.l').getBoundingClientRect().top < b)) { hit++; } } return [b > 0, hit];";
  check('PROOF on a tall phone the lens being decided and its name are never behind Undo', await K.ev(P, undo), [true, 0]);
  check('PROOF the card has the page\'s colour as its own background', await K.ev(P, "var c = document.querySelector('.kit-card'), p = document.createElement('i'); p.style.color = 'var(--page)'; document.body.appendChild(p); var w = getComputedStyle(p).color; p.remove(); return getComputedStyle(c).backgroundColor === w;"), true);
  // one lens alone, with the machine still: beside the flower, never on it
  await S.fresh(P, []); await K.size(P, 320, 568); await K.go(P, '#lenses/sky'); await K.cardUp(P);
  const one = await K.ev(P, LOOK);
  check('PROOF one lens alone at 320 by 568: named, beside the flower, above the card', [one.n, one.shown, one.onArt, one.flower, one.under], [1, 48, 0, 0, 0]);
  // a computer, 1360 by 768: the panel stands over the middle of the sky. The same one name; nothing else moves or narrows there
  const WIDE = "var Z = dcRoom.rec.S, h = dcRoom.rec.host, k, o = { shown: 0, others: 0, dim: 0, most: '', top: Z.field.style.top, w: 0, same: 0, pos: [] }, at = function () { return [].map.call(h.querySelectorAll('.orb'), function (e) { return e.style.left + e.style.top + e.style.transform; }).join(); }, raw; for (k = 0; k < 48; k++) { Z.th = k * Math.PI * 2 / 48; (dcRoom.place || Z.place).call(Z, true); raw = at(); Z.place(true); if (raw === at()) { o.same++; } [].forEach.call(h.querySelectorAll('.orb'), function (e) { var l = e.querySelector('.l'), c = getComputedStyle(l), see = l.getBoundingClientRect().width > 0 && c.opacity === '1', D = e.classList.contains('deciding'); if (!e.classList.contains('lft') && !e.classList.contains('rgt')) { o.most = c.maxWidth; } if (see) { o.w = Math.max(o.w, Math.round(l.getBoundingClientRect().width)); o[D ? 'shown' : 'others']++; } if (!D && parseFloat(getComputedStyle(e).opacity) < 1) { o.dim++; } if (k % 8 === 0) { o.pos.push([Math.round(e.offsetLeft), Math.round(e.offsetTop), e.offsetWidth]); } }); } return o;";
  await S.fresh(P, R.ALL.slice(0, 4)); await K.size(P, 1360, 768); await K.go(P, '#lenses'); await K.go(P, '#lenses/sky'); await K.cardUp(P);
  const wide = await K.ev(P, WIDE); print('  ' + M + ' 1360 card ' + J(wide));
  check('PROOF at 1360 by 768, a card open: the one name, the others dimmed', [wide.shown > 0, wide.others, wide.dim], [true, 0, 192]);
  await R.press(P, 'Keep it'); await P.wait(200); const wend = await K.ev(P, WIDE); print('  ' + M + ' 1360 end ' + J(wend));
  check('HOLD at 1360 the names keep their own width, and the sky is where hand.js puts it', [wide.most, wend.most, wide.top, wend.top, wide.same, wend.same], ['200px', '200px', '', '', 48, 48]);
  // heights between the three measured ones, where the ring would be too flat to pass the flower
  await S.fresh(P, R.ALL.slice(0, 4));
  for (const s of [[360, 640], [375, 600]]) {
    await K.size(P, s[0], s[1]); await K.go(P, '#lenses'); await K.go(P, '#lenses/sky'); await K.cardUp(P); const f = await K.ev(P, LOOK);
    check('PROOF five lenses, ' + s.join(' by ') + ': named, beside the flower, above the card', [f.n, f.shown, f.others, f.onArt, f.flower, f.under], [5, 48, 0, 0, 0, 0]);
    // the ring stands still there: the dimmed lenses must not stand on top of one another (none more than half covered)
    check((s[1] === 600 ? 'PROOF' : 'HOLD') + ' five lenses, ' + s.join(' by ') + ': each to be told from the next', await K.ev(P, "var A = [].map.call(dcRoom.rec.host.querySelectorAll('.art'), function (e) { return e.getBoundingClientRect(); }), bad = 0; A.forEach(function (a, i) { A.forEach(function (b, j) { if (i < j) { var w = Math.min(a.right, b.right) - Math.max(a.left, b.left), y = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top); if (w > 0 && y > 0 && w * y > .5 * Math.min(a.width * a.height, b.width * b.height)) { bad++; } } }); }); return [A.length, bad];"), [5, 0]);
  }
  // thirteen lenses at the end of a first arrival: four rows; a name never lies on the next row's lens
  const CROWD = "var h = dcRoom.rec.host, a = [].map.call(h.querySelectorAll('.orb'), function (e) { return [e.querySelector('.art').getBoundingClientRect(), e.querySelector('.l').getBoundingClientRect()]; }), hit = 0, named = 0; a.forEach(function (x, i) { if (x[1].width) { named++; } a.forEach(function (y, j) { if (i !== j && x[1].width && x[1].left < y[0].right - 3 && x[1].right > y[0].left + 3 && x[1].top < y[0].bottom - 3 && x[1].bottom > y[0].top + 3) { hit++; } }); }); return [a.length, named, hit];";
  for (const s of [[390, 844, 13], [390, 664, 0]]) {
    await S.fresh(P, R.ALL.slice(0, 4)); await R.quick(P, W.concat(['Letters never sent', 'The long way home', 'Small rebellions']).map((x) => ({ name: x, read: true })), 0);
    await K.size(P, s[0], s[1]); await K.go(P, '#lenses'); await K.go(P, '#lenses/sky'); await K.cardUp(P); await R.press(P, 'Keep it'); await P.wait(120);
    check((s[2] ? 'HOLD' : 'PROOF') + ' the end card, 13 lenses, ' + s[0] + ' by ' + s[1] + ': ' + (s[2] ? 'every name shown, none on another lens' : 'no names, for want of room'), await K.ev(P, CROWD), [13, s[2], 0]);
  }
  await K.ev(P, "var t = state.userThemes, u = getCurrentUser().uid; Object.keys(t).forEach(function (k) { if (t[k].userId === u) { letGoLens(k); } }); return 1;");
  // the room's own sky only: the place function is hand.js's again on leaving, and Home's and You's skies are as they were
  const SKIES = async () => { const o = []; for (const r of ['#home', '#profile']) { await K.go(P, r); await P.wait(200); o.push(await K.ev(P, "return PraxisHand.skies.filter(function (Z) { return Z.visible() && Z.orbs.length && !Z.host.closest('.dc-room'); }).map(function (Z) { Z.th = 0; Z.sig = ''; Z.build(); return [Z.host.className, Z.ry, Z.G.H, [].map.call(Z.host.querySelectorAll('.orb'), function (e) { var a = e.querySelector('.art').getBoundingClientRect(), l = e.querySelector('.l'), c = getComputedStyle(l); return [Math.round(a.left), Math.round(a.top - Z.field.getBoundingClientRect().top), getComputedStyle(e).opacity, getComputedStyle(e.querySelector('.body')).opacity, c.display, c.maxWidth, c.opacity]; })]; });")); } return o; };
  await K.size(P, 390, 844); await S.fresh(P, R.ALL.slice(0, 2).map((x) => [x[0], 'kept'])); const before = await SKIES();
  await K.ev(P, "window.__sky = null; PraxisHand.skies.forEach(function (Z) { if (Z.host.className.indexOf('lx-sky-room') !== -1) { window.__sky = String(Z.place); } }); return 1;");
  await K.go(P, '#lenses/sky'); await K.cardUp(P); const during = await K.ev(P, 'return String(dcRoom.rec.S.place) === window.__sky;'); await S.out(P, 'Done');
  await K.go(P, '#lenses/sky'); await K.cardUp(P); await S.out(P, 'Done');
  check('PROOF the room wraps its own sky only, and puts the function back on leaving, twice over', [during, await K.ev(P, "return [PraxisHand.skies.filter(function (Z) { return String(Z.place) !== window.__sky; }).length, dcRoom === null];")], [false, [0, true]]);
  await S.fresh(P, R.ALL.slice(0, 2).map((x) => [x[0], 'kept'])); const after = await SKIES();
  check('HOLD Home\'s and You\'s skies: the same places, names and strengths before and after', [before.map((x) => x.length > 0 && x.every((y) => y[3].length > 1)), J(after) === J(before)], [[true, true], true]);
  if (J(after) !== J(before)) { print('  before ' + J(before)); print('  after  ' + J(after)); }
  check('COPY a rule that dims every sky is caught there', [await K.ev(P, "var s = document.createElement('style'); s.id = 'zz'; s.textContent = '.sky.lx-sky .orb .l{max-width:104px !important}.sky .orb{opacity:.45 !important}'; document.head.appendChild(s); return 1;"), J(await SKIES()) !== J(before), await K.ev(P, "document.getElementById('zz').remove(); return 1;")], [1, true, 1]);
  // broken copies
  await S.fresh(P, []);
  check('COPY a room that does not wrap its sky is caught', [await K.breakIt(P, 'dcRing', 'if (kitWide())', 'if (true)'), await K.size(P, 320, 568), await K.go(P, '#lenses/sky'), await K.cardUp(P), (await K.ev(P, LOOK).then((a) => a.under + a.onArt)) > 0], ['broken', undefined, undefined, true, true]);
  await K.reload(P); await S.fresh(P, []);
  check('COPY a sky whose end card is not told apart is caught', [await K.breakIt(P, 'dcSky', "classList.toggle('dc-over', R.ended)", "classList.toggle('dc-over', false)"), await S.fresh(P, R.ALL.slice(0, 4)), await K.go(P, '#lenses/sky'), await K.cardUp(P), await R.press(P, 'Keep it'), await K.ev(P, LOOK).then((a) => a.card - a.lo > 100)], ['broken', undefined, undefined, true, 'ok', true]);
  await K.reload(P);
  check('COPY a maker that takes any free colour is caught', [await K.breakIt(P, 'lensMakeLook', 'near.length && near.length < LENS_HUES.length', 'false'), (await K.ev(P, FAM))[0] > 0], ['broken', true]);
  check('no page error', P.errors, []);
};
