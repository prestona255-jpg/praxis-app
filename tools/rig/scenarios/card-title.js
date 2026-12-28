// Praxis rig -- suite card-title: THE LENS CARD'S TITLE (lost-send build 2, v3.363; docs/checkpoints/lost-send-recon.md, D).
// The lens's name is the card's headline (25 px) and "From what you said" its label (11 px), in the room's card and in the
// set-aside card, in both moods and at a computer's width; the end card keeps its own title. A 120-character name at 390 and
// (the set-aside card is the sky's own on a return visit since v3.366, Issues #123)
// at 320 leaves the question and two lines of the explanation in sight. On 0b4bc34 the size rows fail (20 under 26 px).
// Run: powershell -NoProfile -ExecutionPolicy Bypass -File tools/rig/run.ps1 -Suite card-title -Tree . -Label HEAD -Out <log>
// Rig code, not app code: the app's ES3 rule does not bind it.
'use strict';

rigSuite(async function () {
  (0, eval)(await (await fetch('/__rig/fixtures/y3/lens-kit.js', { cache: 'no-store' })).text());
  const K = await LensKit(), P = await rig.device('phone').open(600);
  print('== THE CARD\'S TITLE, on ' + LABEL + ' ==');
  await K.shelf(P, K.U);
  const TYPE = "var c = document.querySelector('.kit-card:not(.kit-going)'), f = function (e) { var s = getComputedStyle(e); return [parseFloat(s.fontSize), s.fontWeight, s.fontStyle]; }, ink = document.createElement('i'); ink.style.color = 'var(--ink-2)'; c.appendChild(ink); var i2 = getComputedStyle(ink).color; ink.remove(); " +
    "var h = c.querySelector('h2'), n = c.querySelector('.dc-name h3'); return { label: f(h), name: n ? f(n) : null, bigger: !!n && f(n)[0] > f(h)[0], ink2: getComputedStyle(h).color === i2, spacing: getComputedStyle(h).letterSpacing, words: h.textContent };";
  const WANT = { label: [11, '600', 'normal'], name: [25, '600', 'normal'], bigger: true, ink2: true, spacing: 'normal', words: 'From what you said' };
  // every text on the card against what is behind it
  const READ = "function rgb(s) { var m = s.match(/[\\d.]+/g).map(Number); return { r: m[0], g: m[1], b: m[2], a: m.length > 3 ? m[3] : 1 }; } function col(v) { var x = document.createElement('i'); x.style.color = v; document.body.appendChild(x); var c = rgb(getComputedStyle(x).color); x.remove(); return c; }" +
    " function lum(c) { return [c.r, c.g, c.b].map(function (v) { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }).reduce(function (s, v, i) { return s + v * [0.2126, 0.7152, 0.0722][i]; }, 0); } function over(f, b) { return { r: f.r * f.a + b.r * (1 - f.a), g: f.g * f.a + b.g * (1 - f.a), b: f.b * f.a + b.b * (1 - f.a), a: 1 }; }" +
    " var c = document.querySelector('.kit-card:not(.kit-going)'), page = col('var(--page)'), low = 99; [c.querySelector('h2'), c.querySelector('.dc-name h3')].forEach(function (e) { var a = e, stack = [], g = page, i; while (a && a !== c) { stack.push(rgb(getComputedStyle(a).backgroundColor)); a = a.parentElement; } for (i = stack.length - 1; i >= 0; i--) { g = over(stack[i], g); } var l1 = lum(over(rgb(getComputedStyle(e).color), g)), l2 = lum(g); low = Math.min(low, (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05)); }); return Math.round(low * 100) / 100;";
  const aside = async (i) => { await K.go(P, '#lenses'); await K.ev(P, "var u = getCurrentUser().uid; dcGoBack(u, 'loff_d_' + lensDeepCards(u).reading.id + '_" + i + "'); return 1;"); return K.cardUp(P); };
  const shut = async () => { await K.ev(P, "var c = document.querySelector('.kit-card:not(.kit-going) .kit-done'); if (c) { c.click(); } return 1;"); await P.wait(300); };

  for (const m of ['night', 'day']) {
    const M = m === 'day' ? 'Day' : 'Evening';
    await stage(M, 'the two cards');
    await K.fresh(P, K.U);
    await K.decide(P, [[4, 'later']]);
    await K.go(P, '#profile'); await K.ev(P, "document.querySelector('.pf-mood-row [data-act=\"mood-" + m + "\"]').click(); return 1;"); await P.wait(200);
    check(M + ' the mood is on', await K.ev(P, "return document.documentElement.getAttribute('data-mood') === 'day' ? 'day' : 'night';"), m);
    await K.go(P, '#lenses/sky'); await K.cardUp(P);
    check(M + ' the room\'s card: the name is the headline, the label a label', await K.ev(P, TYPE), WANT);
    const c1 = await K.ev(P, READ);
    await K.press(P, 'Read more'); await P.wait(150);
    check(M + ' the same at full height', await K.ev(P, TYPE), WANT);
    await aside(4);
    check(M + ' the set-aside card: the same', await K.ev(P, TYPE), WANT);
    const c2 = await K.ev(P, READ);
    check(M + ' both read at 4.5 to 1 or better (' + c1 + ', ' + c2 + ')', [c1 >= 4.5, c2 >= 4.5], [true, true]);
    await shut();
  }

  await stage('Long', 'a name of 120 characters');
  const LONG = 'The long and patient argument that every one of these books is having with whoever first decided what a story may leave out';
  const NAME120 = (LONG + '.........').slice(0, 120);
  // what is in sight: inside the card, above the foot, and really what is drawn there (not covered, not clipped)
  const SIGHT = "var c = document.querySelector('.kit-card:not(.kit-going)'), foot = c.querySelector('.dc-foot').getBoundingClientRect().top, n = c.querySelector('.dc-name h3'), q = c.querySelector('.dc-q em'), x = c.querySelector('.dc-x'), lh = parseFloat(getComputedStyle(x).lineHeight), xr = x.getBoundingClientRect(), qr = q.getBoundingClientRect(), top = c.getBoundingClientRect().top; " +
    "var at = function (e, y) { var r = e.getBoundingClientRect(), h = document.elementFromPoint(r.left + 12, y); return !!h && (h === e || e.contains(h) || h.contains(e)) && c.contains(h) && !h.closest('.dc-foot'); }; " +
    "return { chars: n.textContent.length, wide: document.documentElement.scrollWidth <= innerWidth && n.scrollWidth <= n.clientWidth + 1, question: qr.top > top && qr.bottom <= foot && at(q, qr.bottom - 6), two: xr.top + 2 * lh <= foot + 1 && at(x, xr.top + lh * 0.5) && at(x, xr.top + lh * 1.5), size: parseFloat(getComputedStyle(n).fontSize) };";
  const SEEN = { chars: 120, wide: true, question: true, two: true, size: 25 };
  await K.fresh(P, K.U);
  await K.ev(P, 'var u = getCurrentUser().uid, r = lensDeepReadingById(u, lensDeepCards(u).reading.id); r.lenses[0].name = ' + J(NAME120) + '; r.lenses[1].name = ' + J(NAME120) + '; markLensOffersDirty(); saveState(); return 1;');
  await K.decide(P, [[1, 'later']]);
  for (const s of [[390, 844], [390, 664], [320, 568]]) {
    await K.size(P, s[0], s[1]);
    await K.go(P, '#lenses'); await K.go(P, '#lenses/sky'); await K.cardUp(P);
    check('Long the room\'s card at ' + s.join(' by ') + ': the question and two lines of the explanation in sight', await K.ev(P, SIGHT), SEEN);
    await aside(1);
    check('Long the set-aside card at ' + s.join(' by ') + ': the same', await K.ev(P, SIGHT), SEEN);
    await shut();
  }

  await stage('Wide', 'a computer\'s width, and the end card');
  await K.size(P, 1360, 900); await K.go(P, '#lenses/sky'); await K.cardUp(P);
  check('Wide the room\'s card', await K.ev(P, TYPE), WANT);
  await aside(1);
  check('Wide the set-aside card', await K.ev(P, TYPE), Object.assign({}, WANT, { words: 'From your books alone' }));
  await shut(); await K.size(P, 390, 844);
  await K.go(P, '#lenses/sky'); await K.cardUp(P);
  await K.decide(P, [[2, 'later'], [3, 'later'], [4, 'later']]);
  // the foot is in place when its button is on the screen; a card that never settles fails the press below
  await P.waitFor("(function () { var b = [].filter.call(document.querySelectorAll('.kit-card:not(.kit-going) button'), function (x) { return x.textContent === 'Later'; })[0], y = b ? b.getBoundingClientRect().bottom : 1e9, was = window.__footY; window.__footY = y; return y <= innerHeight && was === y; })()", 6000).catch(() => {});
  check('Wide the last card is set aside', await K.press(P, 'Later'), 'ok');
  await P.waitFor("(function () { var h = document.querySelector('.kit-card.dc-end:not(.kit-going) h2'); return !!h; })()", 6000).catch(() => {});
  check('Wide the end card keeps its own title', await K.ev(P, "var h = document.querySelector('.kit-card:not(.kit-going) h2'), s = getComputedStyle(h); return [h.textContent, parseFloat(s.fontSize), s.fontWeight];"), ['Nothing kept this time.', 26, '600']);
  check('no page error', P.errors, []);
});
