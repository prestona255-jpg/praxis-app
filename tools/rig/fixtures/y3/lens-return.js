// Praxis rig -- lens-return.js: what the lens-return suites share (Issues #123, v3.366; docs/checkpoints/lens-sky-return.md).
// Loaded into the driver page after lens-kit.js: the fingers and the eyes, then the bodies of the -sync and -sky suites, one part
// a suite so each ends in about a minute. Every step works on 31b1632 too, so a PROOF row fails
// there by its own answer and not by a throw.
// Rig code, not app code: the app's ES3 rule does not bind it.
window.LensReturn = async function () {
  'use strict';
  const K = await LensKit(), R = { K: K };
  R.hash = (d) => K.ev(d, 'return location.hash;');
  // the open card: its label, name, buttons and pager; null when none is up
  R.card = (d) => K.ev(d, "var c = document.querySelector('.kit-card:not(.kit-going)'); if (!c) { return null; } var h = c.querySelector('h2'), n = c.querySelector('.dc-name h3'), p = c.querySelector('.dc-pager'); return { label: h ? h.textContent : '', name: n ? n.textContent : '', acts: [].map.call(c.querySelectorAll('.dc-acts button'), function (b) { return b.textContent; }), at: p ? p.textContent : '', dots: c.querySelectorAll('.dc-dots i').length };");
  R.end = (d) => K.ev(d, "var h = document.querySelector('.kit-card.dc-end:not(.kit-going) h2'); return h ? h.textContent : null;");
  // the row on the Lenses page: its two lines, or null; and a finger on it
  R.row = (d) => K.ev(d, "var r = document.querySelector('.dc-again .lx-lrow'); return r ? [r.querySelector('b').textContent, r.querySelector('small').textContent] : null;");
  const HIT = "function hit(b) { if (!b) { return 'none'; } b.scrollIntoView({ block: 'center' }); var r = b.getBoundingClientRect(), h = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); if (!(h === b || b.contains(h))) { return 'covered by ' + (h ? h.className : 'nothing'); } h.click(); return 'ok'; } ";
  // a card on its way out is still on the screen for a moment: a finger waits for it
  const clear = (d) => d.waitFor("!document.querySelector('.kit-card')", 5000).catch(() => {});
  R.tapRow = async (d) => { await clear(d); const a = await K.ev(d, HIT + "return hit(document.querySelector('.dc-again .lx-lrow'));"); await K.cardUp(d); return a; };
  // a finger on the Later row of this name, on the Lenses page
  R.tapLater = async (d, name) => { await clear(d); const a = await K.ev(d, HIT + "var s = [].filter.call(document.querySelectorAll('.lx-sect'), function (x) { return /^Later/.test(x.textContent); })[0]; return hit(s && [].filter.call(s.querySelectorAll('.lx-lrow'), function (x) { return x.querySelector('em').textContent === " + J(name) + "; })[0]);"); await K.cardUp(d); return a; };
  R.press = async (d, words) => { const a = await K.press(d, words); await d.wait(120); await K.cardUp(d); return a; };
  // quick-read lenses through the app's own writer, set aside by the app's own writer. read: false = its reading not written yet
  R.quick = (d, list, from) => K.ev(d, "var u = getCurrentUser().uid, b = state.userBooks[u].bookIds, L = " + J(list) + ", made = createLensOffers(u, L.map(function (q, i) { var j = 30 + (i + " + (from || 0) + ") * 3, ids = b.slice(j, j + 3), t = ids.map(function (x) { return state.books[x].title; }), c = {}; c[t[0]] = 'the first stands at the edge,'; " +
    "return { name: q.name, bookIds: ids, books: t, lead: q.read ? 'These three argue about a door.' : '', clauses: q.read ? c : {}, close: q.read ? 'None of them shuts it, a1.1 says.' : '', q: 'What is a door for?', reading: q.read ? 'x' : '' }; })); made.forEach(function (o) { setLensOfferLater(u, o.id); }); return made.map(function (o) { return o.id; });");
  // every decision the reader could have made, as the saved document holds it: reading ids, dates and offers' order taken out
  R.saved = (uid) => { const o = K.offers(uid), rid = K.newest(uid).id, t = K.themes(uid), clean = (v) => J(v).split(rid).join('RID').replace(/\b1\d{12}\b/g, '0'), pick = (m) => Object.keys(m).filter((k) => m[k].deep && m[k].deep.reading === rid).sort().map((k) => JSON.parse(clean(m[k])));
    return { offers: pick(o.offers || {}), lenses: pick(t), marks: K.newest(uid).lenses.map((l) => l.d ? JSON.parse(clean(l.d)) : null) }; };
  // the reader's word on each lens of the newest reading; a kept lens since let go is 'gone' (its mark stays 'kept', nothing stands for it)
  R.told = (d) => K.ev(d, "var u = getCurrentUser().uid, D = lensDeepCards(u), r = D.reading.id; return D.cards.map(function (c) { var s = lensDeepState(u, r, c.i); return s === 'kept' && !lensDeepTheme(u, r, c.i) && !lensDeepOfferOf(u, r, c.i) ? 'gone' : s; });");
  // the one date of a decision: the mark's equals the offer's or the kept lens's
  R.dated = (uid, i) => { const l = K.newest(uid).lenses[i], id = K.newest(uid).id, f = (m) => Object.values(m).filter((x) => x.deep && x.deep.reading === id && x.deep.i === i)[0], o = f(K.offers(uid).offers || {}), t = f(K.themes(uid)); return !!l.d && l.d.at === (t ? t.keptAt : o ? o.decidedAt : -1); };
  // every way the page can ask Yumi: the three makers (the kit answers those) and the one door every call leaves by
  R.watch = (d) => K.ev(d, "window.__calls.length = 0; if (!window.__ask) { window.__ask = true; ['aiProxyRequest', 'fetch'].forEach(function (n) { var was = window[n]; if (typeof was !== 'function') { return; } window[n] = function (a) { var s = String(a && a.url ? a.url : a); if (n !== 'fetch' || /functions|proxy|anthropic/.test(s)) { __calls.push(n + ' ' + s.slice(0, 60)); } return was.apply(this, arguments); }; }); } return 1;");
  R.asked = (d) => K.ev(d, 'return window.__calls.slice(0);');
  R.fresh = async (d, list) => { await K.go(d, '#home'); await K.fresh(d, K.U); if (list) { await K.decide(d, list); } await d.wait(400); await K.go(d, '#lenses'); };
  R.ALL = [0, 1, 2, 3, 4].map((i) => [i, 'later']);
  return R;
};

// A RETURN VISIT AND A SECOND DEVICE: both hold five lenses in Later and lose the signal. The laptop turns one down, keeps one,
// keeps one and lets it go; the phone then answers Later on all of them again, by hand, in the sky. part: who comes back first.
window.LensReturnSync = async function (part) {
  'use strict';
  const R = await LensReturn(), K = R.K, U = K.U, H = 3600000, P = await rig.device('phone').open(600), L = await rig.device('laptop').open(600);
  print('== A RETURN VISIT AND A SECOND DEVICE, on ' + LABEL + ' ==');
  await K.shelf(P, U); await L.sign_in(U, 600); await K.ready(L);
  const off = (d) => rig.cloud.offline.add(d.name), on = (d) => rig.cloud.offline.delete(d.name);
  const back = async (A, B) => { P.close(); L.close(); on(A); await A.open(600); await K.ready(A); await A.wait(700); on(B); await B.open(600); await K.ready(B); await B.wait(700); await K.reload(A); };
  const LATER = Array(5).fill('later'), WANT = ['later', 'declined', 'kept', 'gone', 'later'], MARKS = ['later', 'declined', 'kept', 'kept', 'later'];
  const LAPTOP = async () => { await K.decide(L, [[1, 'declined', -H], [2, 'kept', -H], [3, 'kept', -2 * H]]);
    await K.ev(L, "var u = getCurrentUser().uid, r = lensDeepCards(u).reading.id, t = lensDeepTheme(u, r, 3), real = Date.now; Date.now = function () { return real.call(Date) - " + H + "; }; try { letGoLens(t.id); } finally { Date.now = real; } return 1;"); };
  async function run(first, how, laterWrites) {
    await R.fresh(P, [0, 1, 2, 3, 4].map((i) => [i, 'later', -240 * H])); await P.wait(300); await K.reload(L);
    const start = [await R.told(P), await R.told(L)];
    off(P); off(L); await LAPTOP();
    const alone = await R.told(L);
    if (laterWrites) { await K.breakIt(P, 'dcBackAct', "  if (st !== 'later' && dcBackOffer(R.uid, id)) {", "  if (st === 'later') { setLensOfferLater(R.uid, id); }\n  if (st !== 'later' && dcBackOffer(R.uid, id)) {"); }
    await K.go(P, '#lenses'); const tap = await R.tapRow(P);
    for (const w of how) { await R.press(P, w); }
    const said = await R.end(P);
    await P.wait(300); await back(first === 'phone' ? P : L, first === 'phone' ? L : P);
    return { start: start, alone: alone, tap: tap, end: said, after: [await R.told(P), await R.told(L)], cloud: K.marks(U) };
  }
  for (const first of [part]) {
    await stage(first, 'the ' + first + ' comes back first');
    const r = await run(first, Array(5).fill('Later'), false);
    check(first + ' both held five in Later; the laptop alone turned one down, kept one, let one go', [r.start, r.alone], [[LATER, LATER], WANT]);
    check('PROOF ' + first + ' the phone went through all five in the sky and answered Later', [r.tap, r.end], ['ok', 'They are still in Later.']);
    check('PROOF ' + first + ' after both sync: Not this stays Not this, the lens let go stays gone, the kept one stays kept, on both and in the cloud', [r.tap, r.after, r.cloud], ['ok', [WANT, WANT], MARKS]);
  }
  if (part === 'laptop') {
  await stage('more', 'Later, then a real decision, in one offline visit');
  // the phone's own Keep it sends its whole list, with the laptop's refused lens still 'later' in it: the marks must hold
  const m = await run('laptop', ['Keep it', 'Later', 'Later', 'Later', 'Not this'], false), W2 = ['kept', 'declined', 'kept', 'gone', 'declined'];
  check('PROOF more the phone\'s own two decisions arrive and undo none of the laptop\'s', [m.end, m.after, m.cloud], ['One more lens is yours.', [W2, W2], ['kept', 'declined', 'kept', 'kept', 'declined']]);
  } else {
  await stage('copy', 'a Later that writes');
  const c = await run('laptop', Array(5).fill('Later'), true);
  check('COPY it is caught: the refused lens and the let-go lens come back as Later', [c.after[0][1], c.after[0][3], c.after[1][1], c.after[1][3]], Array(4).fill('later'));
  }
  check('no page error', [P.errors, L.errors], [[], []]);
};

// NO LENS BEHIND ITS CARD: return visits with 7, 8, 9, 12 and 20 lenses in the sky, at 390 and 320 wide, short screens too, in one
// mood. The ring turns once in five minutes, so each count is measured at 48 steps of a full turn, and at 12 for each lens in turn.
window.LensReturnSky = async function (mood) {
  'use strict';
  const R = await LensReturn(), K = R.K, U = K.U, P = await rig.device('phone').open(600);
  print('== NO LENS BEHIND ITS CARD, on ' + LABEL + ' ==');
  await K.shelf(P, U); await K.fresh(P, U);
  await K.ev(P, "lensOffersDoc(getCurrentUser().uid).readings = []; markLensOffersDirty(); saveState(); return 1;");
  // over a full turn: how far the deciding lens's drawing goes below the card's top (0 = never), how often any lens's middle does,
  // and whether the deciding one leaves the screen. The card's own top is the measure.
  const TURN = "if (!dcRoom || !dcRoom.api) { return 'no sky'; } var S = dcRoom.rec.S, th0 = S.th, k, top = document.querySelector('.kit-card:not(.kit-going)').getBoundingClientRect().top, dec = 0, any = 0, up = 0, side = 0, name = 0; for (k = 0; k < 48; k++) { S.th = k * Math.PI * 2 / 48; S.place(true); [].forEach.call(dcRoom.rec.host.querySelectorAll('.orb'), function (o) { var r = o.querySelector('.art').getBoundingClientRect(), m = r.top + r.height / 2; if (m > top) { any++; } if (o.classList.contains('deciding')) { dec = Math.max(dec, Math.round(r.bottom - top)); up = Math.max(up, Math.round(-r.top)); if (r.left < -1 || r.right > innerWidth + 1) { side++; } var l = o.querySelector('.l'); if (l && getComputedStyle(l).display !== 'none' && !l.classList.contains('hid') && l.getBoundingClientRect().bottom > top + 1) { name++; } } }); } S.th = th0; S.place(true); " +
    "return { n: S.items.length, deciding: S.items.filter(function (x) { return x.state === 'deciding'; }).length, under: dec, middles: any, above: up, side: side, name: name };";
  let have = 0;
  const WORDS = ['Doors', 'Rivers in winter', 'The third sister', 'Maps nobody signed', 'Kitchen arguments', 'Bells', 'A borrowed coat', 'Salt', 'What the orchard kept', 'Night trains', 'Unposted letters', 'The quiet teacher', 'Glass', 'Second mothers'];
  const fill = async (n) => { const list = [], from = have; for (; have < n; have++) { list.push({ name: WORDS[have], read: true }); } if (list.length) { await R.quick(P, list, from); } };
  const kept = await K.ev(P, 'return lensKeptThemes(getCurrentUser().uid).length;');
  print('  the library keeps ' + kept + ' lenses');
  for (const n of [7, 8, 9, 12, 20]) {
    await stage(String(n), n + ' lenses in the sky');
    await fill(n - kept);
    for (const m of [mood]) {
      const M = m === 'day' ? 'Day' : 'Evening';
      await K.size(P, 390, 844); await K.go(P, '#profile'); await K.ev(P, "document.querySelector('.pf-mood-row [data-act=\"mood-" + m + "\"]').click(); return 1;"); await P.wait(150);
      const on = await K.ev(P, "return document.documentElement.getAttribute('data-mood') === 'day' ? 'day' : 'night';");
      for (const s of [[390, 844], [390, 664], [320, 568]]) {
        await K.size(P, s[0], s[1]); await K.go(P, '#lenses'); const tap = await R.tapRow(P);
        const t = await K.ev(P, TURN);
        print('  ' + M + ' ' + s.join('x') + ' ' + tap + ' ' + J(t));
        check('PROOF ' + n + ' ' + M + ' ' + s.join(' by ') + ': over a full turn the lens being decided is clear of its card, and no lens\'s middle is behind it', [on, t.n, t.deciding, t.under <= 0, t.middles, t.side], [m, n, 1, true, 0, 0]);
      }
    }
    if (n === 9) {
      check('PROOF 9 the lens its card is about is drawn full, the others set aside faint', await K.ev(P, "if (!dcRoom) { return null; } var h = dcRoom.rec.host, f = function (s) { var e = h.querySelector(s); return parseFloat(getComputedStyle(e).opacity) * parseFloat(getComputedStyle(e.querySelector('.body')).opacity); }; return [f('.orb.deciding') === 1, f('.orb.later') < 0.5];"), [true, true]);
      // the flower's button is 44 wide and its drawing still in the middle of it (components.css, .dc-back)
      await K.size(P, 320, 568); await K.go(P, '#lenses'); await R.tapRow(P);
      check('PROOF 9 at 320 by 568 the flower\'s button is at least 44 and its drawing centred in it', await K.ev(P, "var b = dcRoom && dcRoom.rec.host.querySelector('.core'); if (!b) { return null; } var s = b.querySelector('svg').getBoundingClientRect(), r = b.getBoundingClientRect(); return [r.width >= 44 && r.height >= 44, Math.abs((s.left + s.right - r.left - r.right) / 2) < 1, Math.abs((s.top + s.bottom - r.top - r.bottom) / 2) < 1];"), [true, true, true]);
    }
    if (n === 12) {
      await K.go(P, '#lenses'); await R.tapRow(P); let worst = -999, seen = 0;
      for (let i = 0; i < 6; i++) { const t = await K.ev(P, TURN); if (t.n) { worst = Math.max(worst, t.under); seen++; } await R.press(P, 'Later'); }
      check('PROOF 12 at 320 by 568, each of the six in turn is clear of its card', [seen, worst <= 0], [6, true]);
    }
  }
  check('PROOF 20 the dots give way to the words past twelve', [await R.card(P).then((c) => c && [c.at, c.dots]), await K.ev(P, "var p = document.querySelector('.kit-card:not(.kit-going) .dc-pager'); return p ? p.scrollWidth <= p.clientWidth : null;")], [['Lens 1 of ' + (20 - kept), 0], true]);
  await K.go(P, '#lenses');
  check('COPY a sky that keeps its rows is caught', [await K.breakIt(P, 'dcSky', 'auto: !R.back', 'auto: true'), await R.tapRow(P), (await K.ev(P, TURN)).middles > 0], ['broken', 'ok', true]);
  // the row reads in both moods
  const READ = "function rgb(s) { var m = s.match(/[\\d.]+/g).map(Number); return [m[0], m[1], m[2], m.length > 3 ? m[3] : 1]; } function lum(c) { return c.slice(0, 3).map(function (v) { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }).reduce(function (s, v, i) { return s + v * [0.2126, 0.7152, 0.0722][i]; }, 0); } var r = document.querySelector('.dc-again'); if (!r) { return 0; } var g = rgb(getComputedStyle(r).backgroundColor), low = 99; ['b', 'small', '.chev'].slice(0, 2).forEach(function (q) { var a = lum(rgb(getComputedStyle(r.querySelector(q)).color)), b = lum(g); low = Math.min(low, (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05)); }); return g[3] === 1 ? Math.round(low * 100) / 100 : 'see-through';";
  for (const m of [mood]) {
    await K.go(P, '#profile'); await K.ev(P, "document.querySelector('.pf-mood-row [data-act=\"mood-" + m + "\"]').click(); return 1;"); await K.size(P, 320, 568); await K.go(P, '#lenses');
    const c = await K.ev(P, READ);
    check('PROOF the row reads at 4.5 to 1 or better in ' + (m === 'day' ? 'Day' : 'Evening') + ' (' + c + '), and nothing goes sideways at 320', [c >= 4.5, await K.ev(P, 'return document.documentElement.scrollWidth <= innerWidth;')], [true, true]);
  }
  check('no page error', P.errors, []);
};
