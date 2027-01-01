// Praxis rig -- suite y5-page: SMALL FAULTS ON THE LENSES PAGE AND IN ITS SKY (Y5a, v3.367; docs/checkpoints/y5a-second-round.md).
// PROOF rows fail on 31eec42 (v3.366); HOLD rows pass there too; a COPY row puts a broken copy in and shows it is caught.
//   C  a cover that does not load gives way to the book's title and author, in the lens sheet and on a lens's page (#8, #77, #92)
//   T  the page's message does not stand over the sky's Undo (#111)      F  the fold's arrow stands by its words, clear of the flower (#97)
//   L  Yumi's flower steps aside while the lens sheet is open, and comes back (#68)
// Run: powershell -NoProfile -ExecutionPolicy Bypass -File tools/rig/run.ps1 -Suite y5-page -Tree . -Label HEAD -Out <log>
// Rig code, not app code: the app's ES3 rule does not bind it.
'use strict';

rigSuite(async function () {
  (0, eval)(await (await fetch('/__rig/fixtures/y3/lens-kit.js', { cache: 'no-store' })).text());
  (0, eval)(await (await fetch('/__rig/fixtures/y3/lens-return.js', { cache: 'no-store' })).text());
  const R = await LensReturn(), K = R.K, P = await rig.device('phone').open(600);
  print('== SMALL FAULTS ON THE LENSES PAGE, on ' + LABEL + ' ==');
  await K.shelf(P, K.U); await R.fresh(P, [[0, 'kept'], [1, 'declined'], [2, 'declined'], [3, 'later'], [4, 'later']]);

  await stage('C', 'covers');
  // the kept lens's first book has a cover that is not there; its second has none; its third's cover is a real picture
  await K.ev(P, "var u = getCurrentUser().uid, t = lensDeepTheme(u, lensDeepCards(u).reading.id, 0), b = t.bookIds.map(function (i) { return state.books[i]; }); window.__t = t.id; b[0].coverUrl = '/no-such-cover-y5.jpg'; b[1].coverUrl = ''; b[2].coverUrl = 'data:image/svg+xml,' + encodeURIComponent('<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"20\" height=\"30\"><rect width=\"20\" height=\"30\"/></svg>'); window.__w = b.slice(0, 3).map(function (x) { return [x.title, x.author]; }); return 1;");
  const FACES = (root, q) => "var r = document.querySelector(" + J(root) + "); if (!r) { return 'none'; } [].forEach.call(r.querySelectorAll('img'), function (i) { i.loading = 'eager'; }); await new Promise(function (y) { setTimeout(y, 500); }); return [].slice.call(r.querySelectorAll(" + J(q) + "), 0, 3).map(function (c) { var i = c.querySelector('img'), b = c.querySelector('b'); return i ? (i.naturalWidth ? 'picture' : 'broken') : (b && b.getBoundingClientRect().width > 0 && b.textContent === __w[[].indexOf.call(r.querySelectorAll(" + J(q) + "), c)][0] ? 'title' : 'nothing'); });";
  await K.ev(P, "openLensSheet(window.__t); return 1;"); await P.wait(300);
  const sheet = await K.ev(P, "return ['.lx-sheet', !!document.querySelector('.lx-sheet .lx-cv'), document.querySelector('.lx-sheet') ? document.querySelector('.lx-sheet').innerHTML.length : 0];");
  print('  the sheet ' + J(sheet));
  check('PROOF C the lens sheet: the one that fails shows its title; none, its title; a real one, its picture', await K.ev(P, FACES('.lx-sheet', '.lx-covers button')), ['title', 'title', 'picture']);
  await K.ev(P, 'if (lxSheetOpen) { lxSheetOpen(true); } return 1;');
  await K.ev(P, "location.hash = '#lens/' + window.__t; return 1;"); await P.wait(500);
  check('PROOF C the lens\'s page: the same', await K.ev(P, FACES('#app', '.ol-cvb')), ['title', 'title', 'picture']);
  await K.go(P, '#lenses'); await K.ev(P, "openLensSheet(window.__t); return 1;");
  check('COPY C a face that does not listen for the failure is caught', [await K.ev(P, 'if (lxSheetOpen) { lxSheetOpen(true); } return 1;'), await K.breakIt(P, 'lxFace', "'error'", "'never'"), await K.ev(P, "openLensSheet(window.__t); return 1;"), (await K.ev(P, FACES('.lx-sheet', '.lx-covers button')))[0]], [1, 'broken', 1, 'broken']);
  await K.ev(P, 'if (lxSheetOpen) { lxSheetOpen(true); } return 1;'); await K.reload(P); await K.go(P, '#lenses');

  await stage('L', 'the flower and the sheet');
  const FL = "var b = document.getElementById('yumi-bloom'); return b ? getComputedStyle(b).visibility : 'none';";
  const f0 = await K.ev(P, FL), f1 = await K.ev(P, "openLensSheet(lensKeptThemes(getCurrentUser().uid)[0].id); await new Promise(function (y) { setTimeout(y, 200); }); return [!!document.querySelector('.lx-sheet'), !!document.querySelector('.lx-page'), (function () { " + FL + ' })()];');
  await K.ev(P, 'if (lxSheetOpen) { lxSheetOpen(true); } return 1;'); await P.wait(200);
  check('PROOF L there, away with the sheet, there again', [f0, f1, await K.ev(P, FL)], ['visible', [true, true, 'hidden'], 'visible']);

  await stage('F', 'the fold\'s arrow');
  const ARROW = "var b = document.querySelector('.lx-fold > button'), s = b.querySelector('span').getBoundingClientRect(), c = b.querySelector('.chev').getBoundingClientRect(), y = document.getElementById('yumi-bloom').getBoundingClientRect(), r = b.getBoundingClientRect(); return [Math.round(c.left - s.right) <= 12 && c.left >= s.right, c.right < y.left, r.width > innerWidth - 48 && r.height >= 43.9];";
  for (const w of [[390, 844], [320, 568]]) { await K.size(P, w[0], w[1]); await K.go(P, '#lenses'); check('PROOF F ' + w.join(' by ') + ': beside its words, never as far right as the flower, the whole row still one button', await K.ev(P, ARROW), [true, true, true]); }

  await stage('T', 'the message and Undo');
  await K.size(P, 390, 844); await K.fold(P); await K.forgetByHand(P, K.NAMES[1]); const up = await K.toast(P);
  await K.ev(P, "location.hash = '#lenses/sky'; return 1;"); await K.cardUp(P); const there = await K.toast(P); await R.press(P, 'Not this'); await P.wait(200);
  check('PROOF T a message is up on the page; in the sky it is gone, and a finger on Undo undoes the sky\'s own Not this', [!!up, there, await K.press(P, 'Undo'), (await K.st(P))[1]], [true, null, 'ok', '']);
  await K.press(P, 'Done'); await P.wait(700); await R.fresh(P, [[0, 'kept'], [1, 'declined'], [2, 'later'], [3, 'later'], [4, 'later']]);
  check('COPY T a room that lets the message come along is caught', [await K.breakIt(P, 'renderSkyRoom', 'lxToastOff();', ''), await K.forgetByHand(P, K.NAMES[1]).then((x) => x[1]), await K.ev(P, "location.hash = '#lenses/sky'; return 1;"), await K.cardUp(P), !!(await K.toast(P))], ['broken', 'ok', 1, true, true]);
  check('no page error', P.errors, []);
});
