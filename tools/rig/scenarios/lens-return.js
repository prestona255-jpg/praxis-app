// Praxis rig -- suite lens-return: THE LENS SKY YOU CAN RETURN TO (Issues #123, v3.366; docs/checkpoints/lens-sky-return.md).
// On the standard test library with y3's made-up reading; no model is called. PROOF rows fail on 31b1632 (v3.365); HOLD rows
// pass there too (what must not have changed); a COPY row puts a broken copy of one app function in and shows it is caught.
//   D  the door: the row and a tap on any Later lens, the words, the order, the end card, Undo, Done, Escape, browser Back
//   W  Keep it, Not this: the saved document is the one a first arrival leaves. Later, Done and Escape save nothing
// Its other half is suite lens-return-more.
// Run: powershell -NoProfile -ExecutionPolicy Bypass -File tools/rig/run.ps1 -Suite lens-return -Tree . -Label HEAD -Out <log>
// Rig code, not app code: the app's ES3 rule does not bind it.
'use strict';

rigSuite(async function () {
  (0, eval)(await (await fetch('/__rig/fixtures/y3/lens-kit.js', { cache: 'no-store' })).text());
  (0, eval)(await (await fetch('/__rig/fixtures/y3/lens-return.js', { cache: 'no-store' })).text());
  const R = await LensReturn(), K = R.K, U = K.U, N = K.NAMES, P = await rig.device('phone').open(600);
  const { hash, card, end, row, tapRow, tapLater, press } = R, THREE = ['Keep it', 'Later', 'Not this'], SEE = 'See your Later lenses in the sky';
  const st = () => K.st(P), names = async (n, words) => { const out = []; for (let i = 0; i < n; i++) { const c = await card(P); out.push(c ? [c.name, c.at] : null); await press(P, words); } return out; };
  print('== THE LENS SKY YOU CAN RETURN TO, on ' + LABEL + ' ==');
  await K.shelf(P, U);

  await stage('D', 'the door');
  const MIX = [[0, 'kept'], [1, 'later'], [2, 'later'], [3, 'later'], [4, 'later']];
  await R.fresh(P, MIX);
  check('PROOF D the row, with every lens answered', await row(P), [SEE, '4 lenses waiting in Later']);
  check('PROOF D it stands under Yumi\'s line and above LATER, upright, a full tap high', await K.ev(P, "var r = document.querySelector('.dc-again'), y = document.querySelector('.lx-ystate') || document.querySelector('.dc-held'), l = [].filter.call(document.querySelectorAll('.lx-sect'), function (x) { return /^Later/.test(x.textContent); })[0]; if (!r) { return null; } var a = r.getBoundingClientRect(); return [y.getBoundingClientRect().bottom <= a.top, a.bottom <= l.getBoundingClientRect().top, getComputedStyle(r.querySelector('b')).fontStyle, getComputedStyle(r.querySelector('small')).fontStyle, r.querySelector('button').getBoundingClientRect().height >= 44];"), [true, true, 'normal', 'normal', true]);
  check('PROOF D a finger on the row opens the sky at the first', [await tapRow(P), await hash(P), await card(P)], ['ok', '#lenses/sky', { label: 'From your books alone', name: N[1], acts: THREE, at: 'Lens 1 of 4', dots: 4 }]);
  check('PROOF D the others follow in the page\'s order', await names(4, 'Later'), [[N[1], 'Lens 1 of 4'], [N[2], 'Lens 2 of 4'], [N[3], 'Lens 3 of 4'], [N[4], 'Lens 4 of 4']]);
  check('PROOF D all left where they were: the end card says so', await end(P), 'They are still in Later.');
  const gone = await press(P, 'Go to your lenses'); await P.wait(400);
  check('PROOF D "Go to your lenses" goes there', [gone, await hash(P), await st()], ['ok', '#lenses', ['kept', 'later', 'later', 'later', 'later']]);
  check('PROOF D a tap on the third Later lens opens it first, in the sky', [await tapLater(P, N[3]), await hash(P), await card(P)], ['ok', '#lenses/sky', { label: 'From what you said', name: N[3], acts: THREE, at: 'Lens 1 of 4', dots: 4 }]);
  check('PROOF D and the others follow', await names(4, 'Later'), [[N[3], 'Lens 1 of 4'], [N[1], 'Lens 2 of 4'], [N[2], 'Lens 3 of 4'], [N[4], 'Lens 4 of 4']]);
  await press(P, 'Go to your lenses'); await P.wait(400);
  await tapLater(P, N[2]); await press(P, 'Not this');
  check('PROOF D Not this: the next comes up, with Undo', [(await card(P) || {}).name, await K.ev(P, "return !!document.querySelector('.dc-undo');"), (await st())[2]], [N[1], true, 'declined']);
  await K.press(P, 'Undo'); await K.cardUp(P); await P.wait(400);
  check('PROOF D Undo: the lens is back, and back in Later', [await card(P).then((c) => c && [c.name, c.at]), (await st())[2], K.marks(U)[2]], [[N[2], 'Lens 1 of 4'], 'later', 'later']);
  await press(P, 'Keep it'); await press(P, 'Not this'); await press(P, 'Later'); await press(P, 'Later');
  check('PROOF D one kept this visit', [await end(P), await st()], ['One more lens is yours.', ['kept', 'declined', 'kept', 'later', 'later']]);
  await press(P, 'Go to your lenses'); await P.wait(400);
  check('PROOF D the row counts what is left', await row(P), [SEE, '2 lenses waiting in Later']);
  await tapRow(P); await press(P, 'Keep it'); await press(P, 'Keep it');
  check('PROOF D two kept this visit', await end(P), 'Two more lenses are yours.');
  await press(P, 'Go to your lenses'); await P.wait(400);
  check('HOLD D nothing in Later: no row, and the sky\'s address goes to Lenses', [await row(P), await (async () => { await K.go(P, '#lenses/sky'); return hash(P); })()], [null, '#lenses']);
  await R.fresh(P, [[0, 'declined'], [1, 'declined'], [2, 'declined'], [3, 'declined'], [4, 'later']]);
  check('PROOF D one lens', [await row(P), await tapRow(P), (await card(P) || {}).at], [[SEE, '1 lens waiting in Later'], 'ok', 'Lens 1 of 1']);
  await press(P, 'Later');
  check('PROOF D one left where it was', await end(P), 'It is still in Later.');
  await press(P, 'Go to your lenses'); await P.wait(400); await tapRow(P); await press(P, 'Not this');
  check('PROOF D none kept, none left: today\'s line', await end(P), 'Nothing kept this time.');
  await K.press(P, 'Undo'); await K.cardUp(P);
  check('PROOF D Undo works from the end card', [(await card(P) || {}).name, (await st())[4]], [N[4], 'later']);
  const done = await K.press(P, 'Done'); await P.wait(700);
  check('PROOF D Done goes to the Lenses page', [done, await hash(P), (await st())[4]], ['ok', '#lenses', 'later']);
  await K.ev(P, 'history.back(); return 1;'); await P.wait(500);
  check('PROOF D the browser\'s own Back finds the return visit again', [await hash(P), (await card(P) || {}).name], ['#lenses/sky', N[4]]);
  await K.go(P, '#lenses');
  // motion back on BEFORE the room is entered: a first arrival would show the orb alone for a second and a half here
  const ATONCE = 'return [dcStill(), dcRoom ? [!!dcRoom.api, dcRoom.timer] : null];';
  await P.ev(motion('off')); await K.ev(P, "dcGoBack(getCurrentUser().uid, ''); return 1;"); await P.wait(200);
  check('PROOF D with motion on the card still rises at once: no arriving orb', await K.ev(P, ATONCE), [false, [true, null]]);
  await K.go(P, '#lenses'); await P.wait(500);
  check('COPY D a copy that waits for the orb is caught', [await K.breakIt(P, 'dcBackDraw', '  dcShow(R,', '  if (!dcStill()) { return; }\n  dcShow(R,'), await K.ev(P, "dcGoBack(getCurrentUser().uid, ''); return 1;"), await P.wait(200), await K.ev(P, ATONCE)], ['broken', 1, undefined, [false, [false, null]]]);
  await K.reload(P); await K.go(P, '#lenses');
  check('COPY D the fault itself put back is caught', [await K.breakIt(P, 'dcBackList', 'if (dcBackOk(L[i]))', 'if (false)'), await tapLater(P, N[4]), await hash(P)], ['broken', 'ok', '#lenses']);
  await K.reload(P);

  await stage('W', 'what is written');
  // the same three decisions, then the rest aside: once as a first arrival, once as five set aside and a return visit
  await R.fresh(P); await K.go(P, '#lenses/sky'); await K.cardUp(P);
  await press(P, 'Keep it'); await press(P, 'Not this'); await K.press(P, 'Done'); await P.wait(900);
  const first = R.saved(U), firstDates = [0, 1].map((i) => R.dated(U, i));
  check('HOLD W the first arrival was a real one', [first.lenses.length, first.offers.length, first.marks.slice(0, 5).map((m) => m && m.st)], [1, 4, ['kept', 'declined', 'later', 'later', 'later']]);
  await R.fresh(P, R.ALL); await tapRow(P); await press(P, 'Keep it'); await press(P, 'Not this'); await K.press(P, 'Done'); await P.wait(900);
  // the lenses left alone are not compared by their drawing: that is chosen when each is first set aside, and here in another order
  const decided = (s) => ({ kept: s.lenses, refused: s.offers.filter((o) => o.state === 'declined'), marks: s.marks, left: s.offers.filter((o) => o.state === 'later').map((o) => o.name) });
  const second = R.saved(U), diff = (a, b, at) => { if (J(a) === J(b)) { return []; } if (!a || !b || typeof a !== 'object' || typeof b !== 'object') { return [at + ': ' + J(a) + ' / ' + J(b)]; } return Object.keys(Object.assign({}, a, b)).reduce((o, k) => o.concat(diff(a[k], b[k], at + '.' + k)), []); };
  check('PROOF W Keep it and Not this from a return visit leave what a first arrival leaves, field for field: the lens kept, the offer turned down, every mark', diff(decided(first), decided(second), ''), []);
  check('PROOF W and one date each, on the mark and on what it made', [firstDates, [0, 1].map((i) => R.dated(U, i)), K.marks(U).slice(0, 2)], [[true, true], [true, true], ['kept', 'declined']]);
  await R.fresh(P, R.ALL.map((x) => [x[0], 'later', -86400000])); await P.wait(600);
  const WRITES = "window.__w = 0; ['markLensOffersDirty', 'markPendingSync', 'markThemesDirty'].forEach(function (n) { var was = window[n]; window[n] = function () { __w++; return was.apply(this, arguments); }; }); return 1;";
  const doc = () => J([K.offers(U), K.themes(U)]), left = () => K.ev(P, "return [__w, JSON.stringify(lensOffersDoc(getCurrentUser().uid))];");
  await K.ev(P, WRITES); const c0 = doc(), l0 = await left();
  const opened = await tapRow(P); await press(P, 'Later'); await press(P, 'Later'); await K.press(P, 'Done'); await P.wait(700);
  await tapLater(P, N[3]); await K.ev(P, "document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true })); return 1;"); await P.wait(700);
  await tapLater(P, N[2]); await K.ev(P, 'history.back(); return 1;'); await P.wait(700);
  await tapLater(P, N[2]); const upBefore = !!(await card(P));
  await K.ev(P, "var c = document.querySelector('.kit-card:not(.kit-going)'); if (!c) { return 0; } var g = c.children[0], y = g.getBoundingClientRect().top + 4; [['pointerdown', 0], ['pointermove', 150], ['pointermove', 320], ['pointerup', 320]].forEach(function (e) { g.dispatchEvent(new PointerEvent(e[0], { bubbles: true, cancelable: true, pointerId: 1, pointerType: 'touch', clientX: 190, clientY: y + e[1], button: 0 })); }); return 1;"); await P.wait(900);
  check('PROOF W a pull down closes the card', [upBefore, await card(P)], [true, null]);
  check('PROOF W opening, Later twice, Done, Escape, Back, a pull: nothing marked for saving, nothing changed here or in the cloud, no date moved', [opened, await hash(P), J(await left()) === J(l0), doc() === c0], ['ok', '#lenses', true, true]);
  check('COPY W a copy whose Later writes is caught', [await K.breakIt(P, 'dcBackAct', "  if (st !== 'later' && dcBackOffer(R.uid, id)) {", "  if (st === 'later') { setLensOfferLater(R.uid, id); }\n  if (st !== 'later' && dcBackOffer(R.uid, id)) {"), await tapRow(P), await press(P, 'Later'), J(await left()) === J(l0)], ['broken', 'ok', 'ok', false]);
  await K.reload(P);

  check('no page error', P.errors, []);
});
