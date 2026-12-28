// Praxis rig -- suite lens-return-more: THE LENS SKY YOU CAN RETURN TO, its other half (Issues #123, v3.366;
// docs/checkpoints/lens-sky-return.md). PROOF rows fail on 31b1632 (v3.365); HOLD rows pass there too; a COPY row puts a broken
// copy of one app function in and shows it is caught.
//   Q  the older quick-read lenses: in the sky once read; one not yet read keeps its sheet; a reader with no deep reading
//   C  no call to a model by the row, the sky or a card
//   N  a first arrival with lenses waiting is as it was, and a tap on a Later lens beside it opens that lens
//   R  a decision made elsewhere, a late redraw, the yes taken back, while a return visit's card is open
// Run: powershell -NoProfile -ExecutionPolicy Bypass -File tools/rig/run.ps1 -Suite lens-return-more -Tree . -Label HEAD -Out <log>
// Rig code, not app code: the app's ES3 rule does not bind it.
'use strict';

rigSuite(async function () {
  (0, eval)(await (await fetch('/__rig/fixtures/y3/lens-kit.js', { cache: 'no-store' })).text());
  (0, eval)(await (await fetch('/__rig/fixtures/y3/lens-return.js', { cache: 'no-store' })).text());
  const R = await LensReturn(), K = R.K, U = K.U, N = K.NAMES, P = await rig.device('phone').open(600);
  const { hash, card, row, tapRow, tapLater, press } = R, THREE = ['Keep it', 'Later', 'Not this'], SEE = 'See your Later lenses in the sky';
  const st = () => K.st(P);
  print('== THE LENS SKY YOU CAN RETURN TO, MORE, on ' + LABEL + ' ==');
  await K.shelf(P, U);

  await stage('Q', 'the older quick read');
  await R.fresh(P, [[0, 'kept'], [1, 'declined'], [2, 'declined'], [3, 'declined'], [4, 'later']]);
  const q = await R.quick(P, [{ name: 'Doors and who holds them', read: true }, { name: 'A lens she has not read', read: false }]);
  await K.go(P, '#lenses'); await R.watch(P);
  check('PROOF Q the read one is counted, the unread one is not', await row(P), [SEE, '2 lenses waiting in Later']);
  const byRow = await tapRow(P), one = (await card(P) || {}).at; await K.press(P, 'Read more'); await press(P, 'Later'); const two = (await card(P) || {}).at; await press(P, 'Later');
  check('PROOF C the row pressed, the sky, a deep and a quick card opened and paged to the end: no model asked', [byRow, one, two, await R.end(P), await R.asked(P)], ['ok', 'Lens 1 of 2', 'Lens 2 of 2', 'They are still in Later.', []]);
  await press(P, 'Go to your lenses'); await P.wait(400); await R.watch(P);
  check('PROOF Q a tap opens it in the sky', [await tapLater(P, 'Doors and who holds them'), await hash(P), await card(P)], ['ok', '#lenses/sky', { label: 'Set aside for later', name: 'Doors and who holds them', acts: THREE, at: 'Lens 1 of 2', dots: 2 }]);
  check('PROOF Q her whole reading as she wrote it, her question, no fold', await K.ev(P, "var c = document.querySelector('.kit-card:not(.kit-going)'); return [c.querySelector('.dc-x').textContent, c.querySelector('.dc-q em').textContent, getComputedStyle(c.querySelector('.dc-q em')).fontStyle, !!c.querySelector('.dc-foldb'), c.querySelectorAll('.dc-covers li').length];"), ['These three argue about a door. the first stands at the edge, None of them shuts it, a1.1 says.', 'What is a door for?', 'italic', false, 3]);
  check('PROOF Q the unread one is not in this sky', await K.ev(P, "return dcRoom ? dcRoom.rec.S.items.filter(function (x) { return x.name === 'A lens she has not read'; }).length : null;"), 0);
  check('PROOF C a tap on a Later lens asked no model', [await hash(P), await R.asked(P)], ['#lenses/sky', []]);
  await press(P, 'Keep it');
  check('PROOF Q Keep it keeps it', await K.ev(P, "return lensKeptThemes(getCurrentUser().uid).filter(function (t) { return t.name === 'Doors and who holds them' && t.origin === 'hers' && !t.deep; }).length;"), 1);
  await K.press(P, 'Done'); await P.wait(700); await K.ev(P, 'if (lxSheetOpen) { lxSheetOpen(true); } return 1;');
  await R.watch(P); await tapLater(P, 'A lens she has not read'); await P.wait(300);
  check('HOLD Q the unread one keeps today\'s sheet, which asks for its reading as today', [await hash(P), await K.ev(P, 'var s = !!lxSheetOpen; if (s) { lxSheetOpen(true); } return s;'), (await R.asked(P)).length], ['#lenses', true, 1]);
  check('COPY C a copy whose tap asks for a reading is caught', [await K.breakIt(P, 'dcGoBack', 'dcWant = {', 'YumiBrain.generateLensReading({}); dcWant = {'), await R.watch(P), await tapRow(P), (await R.asked(P)).length > 0], ['broken', 1, 'ok', true]);
  await K.reload(P);
  await K.ev(P, "var u = getCurrentUser().uid; lensOffersDoc(u).readings = []; markLensOffersDirty(); saveState(); return 1;"); await K.go(P, '#lenses');
  await R.quick(P, [{ name: 'One more door', read: true }]); await K.go(P, '#home'); await K.go(P, '#lenses');
  const noDeep = await K.ev(P, "return lensDeepCards(getCurrentUser().uid) === null;"), r1 = await row(P);
  check('PROOF Q a reader with no deep reading gets the row and the sky', [noDeep, !!r1 && r1[0], await tapLater(P, 'One more door'), await hash(P), (await card(P) || {}).name], [true, SEE, 'ok', '#lenses/sky', 'One more door']);
  await K.ev(P, 'renderRoute(); return 1;'); await P.wait(200);
  check('PROOF Q and a late redraw leaves that card up', [await hash(P), (await card(P) || {}).name], ['#lenses/sky', 'One more door']);

  await stage('N', 'a first arrival');
  await K.ev(P, "lensKeptThemes(getCurrentUser().uid).forEach(function (t) { if (t.name === 'Doors and who holds them') { letGoLens(t.id); } }); return 1;"); await P.wait(400);
  await K.reload(P); await R.fresh(P, [[1, 'later']]);
  const TOG = "return dcRoom ? [dcRoom.rec.S.auto, dcRoom.rec.S.items.map(function (x) { return x.state; }).join(' ')] : null;";
  check('HOLD N while lenses wait the page says so', await K.ev(P, "return [!!document.querySelector('.dc-ready'), !!document.querySelector('.dc-again')];"), [true, false]);
  await K.ev(P, "[].filter.call(document.querySelectorAll('.dc-ready button'), function (b) { return b.textContent === 'See them'; })[0].click(); return 1;"); await K.cardUp(P);
  check('HOLD N "See them": the first undecided lens, its number among the reading\'s, the sky as it was drawn', [await card(P), await K.ev(P, TOG)], [{ label: 'From what you said', name: N[0], acts: THREE, at: 'Lens 1 of 5', dots: 5 }, [true, 'own own own own own own later deciding']]);
  await press(P, 'Later');
  check('HOLD N then the next undecided; the one set aside before is stepped over', [(await card(P) || {}).name, (await card(P) || {}).at], [N[2], 'Lens 3 of 5']);
  await press(P, 'Not this'); await K.press(P, 'Undo'); await K.cardUp(P); await P.wait(300);
  check('HOLD N Undo there makes it undecided, not Later', [(await card(P) || {}).name, (await st())[2]], [N[2], '']);
  await K.press(P, 'Done'); await P.wait(800);
  check('HOLD N Done sets the rest aside', await st(), Array(5).fill('later'));
  check('COPY N a copy that gives a first arrival the ring is caught', [await K.breakIt(P, 'dcSky', 'auto: !R.back', 'auto: false'), await R.fresh(P), await K.go(P, '#lenses/sky'), await K.cardUp(P), (await K.ev(P, TOG))[0]], ['broken', undefined, undefined, true, false]);
  await K.reload(P); await R.fresh(P, [[1, 'later'], [3, 'later']]);
  check('PROOF N with lenses still waiting, a tap on a Later lens opens that lens and its fellows, not the waiting ones', [await tapLater(P, N[3]), await card(P).then((c) => c && [c.name, c.at])], ['ok', [N[3], 'Lens 1 of 2']]);
  await K.press(P, 'Done'); await P.wait(700);
  check('HOLD N and Done there sets none of the waiting ones aside', [await hash(P), await st()], ['#lenses', ['', 'later', '', 'later', '']]);

  await stage('R', 'something changes under an open card');
  // an offer a merge left behind for a lens already kept: not shown, not counted
  await R.fresh(P, [[0, 'kept'], [1, 'later'], [2, 'declined'], [3, 'declined'], [4, 'declined']]);
  await K.ev(P, "var u = getCurrentUser().uid, D = lensDeepCards(u); lensDeepOffer(u, D.cards[0], D.cards[0].books, 'later', 1, null); renderLensesPage(); return 1;");
  check('PROOF R a kept lens whose old offer is still about is not asked again', [await row(P), await tapRow(P), (await card(P) || {}).name], [[SEE, '1 lens waiting in Later'], 'ok', N[1]]);
  await R.fresh(P, R.ALL); await tapRow(P);
  await K.ev(P, 'renderLensesPage(); return 1;'); await P.wait(150);
  check('PROOF R a late load leaves the open card', [await hash(P), (await card(P) || {}).name], ['#lenses/sky', N[0]]);
  const ELSE = "var u = getCurrentUser().uid; lensOfferNotThis(u, dcRoom.back.ids[dcRoom.back.at]); return 1;";
  await K.ev(P, ELSE); await press(P, 'Keep it'); await P.wait(300);
  check('PROOF R turned down elsewhere, then Keep it here: nothing is kept, the next lens comes', [(await st())[0], (await card(P) || {}).name], ['declined', N[1]]);
  await K.ev(P, ELSE); await K.ev(P, 'renderLensesPage(); return 1;'); await K.cardUp(P);
  check('PROOF R turned down elsewhere, then a redraw: the card gives way to the next', (await card(P) || {}).at, 'Lens 3 of 5');
  const inSky = await hash(P);
  await K.ev(P, "setProfile(getCurrentUser().uid, { yumiYes: 'no' }); renderLensesPage(); return 1;"); await P.wait(500);
  check('PROOF R the yes taken back closes the room', [inSky, await hash(P), await card(P)], ['#lenses/sky', '#lenses', null]);
  await K.ev(P, "setProfile(getCurrentUser().uid, { yumiYes: 'granted' }); renderLensesPage(); return 1;"); await P.wait(200);
  check('COPY R a copy that does not ask again before it writes is caught', [await tapLater(P, N[2]), await K.breakIt(P, 'dcBackOk', "o.state === 'later'", 'true'), await K.ev(P, ELSE), await press(P, 'Keep it'), (await st())[2]], ['ok', 'broken', 1, 'ok', 'kept']);

  check('no page error', P.errors, []);
});
