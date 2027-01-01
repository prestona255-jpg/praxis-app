// Praxis rig -- suite y5-second: THE SECOND ROUND (Y5a, v3.367; docs/checkpoints/y5a-second-round.md): the lenses Yumi held back, offered by a
// card on the Lenses page once the first five are answered. PROOF rows fail on 31eec42 (v3.366); HOLD rows pass there too; a COPY row
// puts a broken copy of one app function in and shows it is caught.
//   A  the card: when it stands, its words for three, two and one      B  the round: its cards, Later, Not this, Undo, Keep it, Done, Escape
//   C  the ends of both rounds      D  the door: what comes first, a reload, a sync under an open card      E  a held lens without words
//   F  counts past five      G  the settle: a lost offer of a held lens, a doubled book      H  no model call, no new field
// Run: powershell -NoProfile -ExecutionPolicy Bypass -File tools/rig/run.ps1 -Suite y5-second -Tree . -Label HEAD -Out <log>
// Rig code, not app code: the app's ES3 rule does not bind it.
'use strict';

rigSuite(async function () {
  (0, eval)(await (await fetch('/__rig/fixtures/y3/lens-kit.js', { cache: 'no-store' })).text());
  (0, eval)(await (await fetch('/__rig/fixtures/y3/lens-return.js', { cache: 'no-store' })).text());
  (0, eval)(await (await fetch('/__rig/fixtures/y3/second-round.js', { cache: 'no-store' })).text());
  const S = await SecondRound(), R = S.R, K = S.K, U = K.U, H = S.HELD, P = await rig.device('phone').open(600);
  const { hash, card, press } = R, ACTS = ['Keep it', 'Later', 'Not this'], SKY = '#lenses/sky';
  const THEM = 'I held them back so your first choice stayed quick. See them whenever you like.', IT = 'I held it back so your first choice stayed quick. See it whenever you like.';
  const says = async () => { const s = await K.says(P); return [s[0], !!(await S.held(P)), s[1]]; };   // the ready card, the second round's, "Nothing new from me."
  print('== THE SECOND ROUND, on ' + LABEL + ' ==');
  await K.shelf(P, U);

  await stage('A', 'the card');
  await S.fresh(P, []);
  check('HOLD A with the first five waiting the page says that, and nothing of a second round', await says(), [true, false, false]);
  await K.decide(P, R.ALL.slice(0, 4));
  check('HOLD A with one of the five left, still', await says(), [true, false, false]);
  await K.decide(P, [[4, 'declined']]);
  check('PROOF A the five answered: the card stands in the place of "Nothing new from me."', [await says(), await S.held(P)], [[false, true, false], ['I found three more.', THEM, S.SEE]]);
  check('PROOF A it can be seen, above Later and Your lenses, and the way back to Later stays', await K.ev(P, "var c = document.querySelector('.dc-held'), r = c && c.getBoundingClientRect(), l = document.querySelector('.dc-again'); return [!!r && r.top > 0 && r.bottom < innerHeight, !!l && r.bottom <= l.getBoundingClientRect().top];"), [true, true]);
  await K.decide(P, [[5, 'later']]); await K.go(P, '#lenses');
  check('PROOF A two left', await S.held(P), ['I found two more.', THEM, S.SEE]);
  await K.decide(P, [[6, 'declined']]); await K.go(P, '#lenses');
  check('PROOF A one left', await S.held(P), ['I found one more.', IT, S.SEE]);
  await K.decide(P, [[7, 'kept']]);
  check('PROOF A none left: "Nothing new from me." is back, and the last one is kept', [await says(), (await S.st(P))[2]], [[false, false, true], 'kept']);

  await stage('B', 'the round');
  await S.fresh(P, [[0, 'kept'], [1, 'later'], [2, 'later'], [3, 'declined'], [4, 'declined']]); await R.watch(P);
  const fields = "var l = lensDeepCards(getCurrentUser().uid).reading, k = {}; l.lenses.forEach(function (x) { Object.keys(x).forEach(function (n) { k[n] = 1; }); }); return [Object.keys(l).sort().join(' '), Object.keys(k).filter(function (n) { return n !== 'd'; }).sort().join(' ')];", was = await K.ev(P, fields);
  check('PROOF B "See the second round" opens the sky on the first held lens', [await S.see(P), await hash(P), await card(P)], ['ok', SKY, { label: 'From what you said', name: H[0], acts: ACTS, at: 'Second round, lens 1 of 3', dots: 3 }]);
  await press(P, 'Later');
  check('PROOF B Later: the next one, and the first is in Later for good', [(await card(P) || {}).at, await S.st(P)], ['Second round, lens 2 of 3', ['later', '', '']]);
  check('PROOF B Done: the page, its message, and the rest still held', [await S.out(P, 'Done'), await hash(P), await K.toast(P), await S.st(P), (await S.held(P) || [])[0]], ['ok', '#lenses', 'The rest wait in the second round.', ['later', '', ''], 'I found two more.']);
  await K.reload(P); await K.go(P, '#lenses');
  check('PROOF B after a restart the card is there, and the round goes on where it stopped', [(await S.held(P) || [])[0], await S.see(P), (await card(P) || {}).name, (await card(P) || {}).at], ['I found two more.', 'ok', H[1], 'Second round, lens 2 of 3']);
  check('HOLD B the page\'s message did not come along', await K.toast(P), null);
  await press(P, 'Not this'); const no = await S.st(P); await K.press(P, 'Undo'); await K.cardUp(P); await P.wait(200);
  check('PROOF B Not this, then Undo: undecided again, its card back', [no, await S.st(P), (await card(P) || {}).name], [['later', 'declined', ''], ['later', '', ''], H[1]]);
  await K.ev(P, "document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true })); return 1;"); await P.wait(700);
  check('PROOF B Escape leaves and decides nothing', [await hash(P), await S.st(P), (await S.held(P) || [])[0]], ['#lenses', ['later', '', ''], 'I found two more.']);
  await S.see(P); await press(P, 'Keep it'); await press(P, 'Not this');
  check('PROOF B the end: one kept of the three', [await S.end(P), await S.st(P)], [['One more lens is yours.', ''], ['later', 'kept', 'declined']]);
  check('PROOF B Undo from the end card: the last one is asked again, the sky as with a card', [await K.press(P, 'Undo'), await K.cardUp(P), (await card(P) || {}).at, await K.ev(P, "return !!dcRoom && !dcRoom.el.classList.contains('dc-over');")], ['ok', true, 'Second round, lens 3 of 3', true]);
  await press(P, 'Later'); await S.out(P, 'Go to your lenses');
  check('PROOF B done: no message, "Nothing new from me.", the kept one among the lenses', [await hash(P), await K.toast(P), await says(), await K.ev(P, 'return lensKeptThemes(getCurrentUser().uid).filter(function (t) { return t.name === ' + J(H[1]) + ' && t.origin === "hers" && t.deep && t.deep.i === 6; }).length;')], ['#lenses', null, [false, false, true], 1]);
  check('PROOF H no model was asked, and the reading has no new field', [await R.asked(P), J(await K.ev(P, fields)) === J(was), (await S.st(P))[1]], [[], true, 'kept']);
  check('PROOF H the cloud holds the three marks', K.newest(U).lenses.slice(5).map((l) => l.d ? l.d.st : ''), ['later', 'kept', 'later']);

  await stage('C', 'the ends');
  const firstEnd = async (held) => { await S.fresh(P, R.ALL.slice(0, 4), held); await K.go(P, SKY); await K.cardUp(P); await press(P, 'Keep it'); return S.end(P); };
  check('PROOF C the first round\'s end tells of three held', await firstEnd([]), ['One lens is yours.', 'I found three more. They wait on your Lenses page.']);
  check('PROOF C of one', await firstEnd([[5, 'later'], [6, 'later']]), ['One lens is yours.', 'I found one more. It waits on your Lenses page.']);
  check('HOLD C with none held it says nothing of them', await firstEnd([[5, 'later'], [6, 'later'], [7, 'later']]), ['One lens is yours.', '']);
  await S.out(P, 'Go to your lenses');
  const secondEnd = async (acts) => { await S.fresh(P); await S.see(P); for (const a of acts) { await press(P, a); } return S.end(P); };
  check('PROOF C three kept', await secondEnd(['Keep it', 'Keep it', 'Keep it']), ['Three more lenses are yours.', '']);
  check('PROOF C two kept', await secondEnd(['Keep it', 'Later', 'Keep it']), ['Two more lenses are yours.', '']);
  check('PROOF C none kept', await secondEnd(['Later', 'Not this', 'Later']), ['Nothing kept this time.', '']);

  await stage('D', 'the door');
  await S.fresh(P);
  await K.ev(P, "dcWant = null; location.hash = '#lenses/sky'; return 1;"); await K.cardUp(P);
  check('HOLD D the address alone is a return visit to Later, never the second round', [(await card(P) || {}).label !== undefined, (await card(P) || {}).at], [true, 'Lens 1 of 5']);
  await S.out(P, 'Done'); await S.see(P);
  await K.ev(P, 'renderRoute(); return 1;'); await P.wait(250);
  check('PROOF D a late redraw leaves the open card', [await hash(P), (await card(P) || {}).at], [SKY, 'Second round, lens 1 of 3']);
  await K.ev(P, "var u = getCurrentUser().uid, r = lensDeepCards(u).reading.id; lensDeepUndecide(u, r, 0); lensDeepForget(u, 'loff_d_' + r + '_0'); renderRoute(); return 1;"); await P.wait(250);
  check('PROOF D one of the first five opened again elsewhere: this round goes on', [(await card(P) || {}).at, (await K.st(P))[0]], ['Second round, lens 1 of 3', '']);
  await S.out(P, 'Done');
  check('HOLD D and the page then puts the first round first; Done here did not decide it', [await says(), (await K.st(P))[0]], [[true, false, false], '']);
  await K.ev(P, "dcWant = { uid: getCurrentUser().uid, two: true }; location.hash = '#lenses/sky'; return 1;"); await K.cardUp(P);
  check('PROOF D opened between the tap and the draw: the first round comes up, not a return visit', [(await card(P) || {}).name, (await card(P) || {}).at], [K.NAMES[0], 'Lens 1 of 5']);
  await S.fresh(P); await K.ev(P, "var u = getCurrentUser().uid, r = lensDeepCards(u).reading.id; [5, 6, 7].forEach(function (i) { lensDeepDecide(u, r, i, 'later'); }); dcWant = { uid: u, two: true }; location.hash = '#lenses/sky'; return 1;"); await P.wait(900);
  check('PROOF D all three answered elsewhere before the tap: the Lenses page, not a return visit', [await hash(P), await card(P)], ['#lenses', null]);
  await S.fresh(P); await S.see(P); await K.ev(P, "var u = getCurrentUser().uid; lensDeepDecide(u, lensDeepCards(u).reading.id, 5, 'kept'); renderRoute(); return 1;"); await K.cardUp(P); await P.wait(300);
  check('PROOF D the open one kept on another device: its card gives way to the next', (await card(P) || {}).at, 'Second round, lens 2 of 3');
  await S.out(P, 'Done');

  await stage('E', 'a held lens without its explanation');
  await S.fresh(P); await K.ev(P, "delete lensDeepCards(getCurrentUser().uid).reading.lenses[6].x; renderLensesPage(); return 1;");
  check('PROOF E it is passed over; the reading, its five cards and the other two stand', [(await S.held(P) || [])[0], (await K.st(P) || []).length, await S.see(P), (await card(P) || {}).at], ['I found two more.', 5, 'ok', 'Second round, lens 1 of 2']);
  await press(P, 'Later'); check('PROOF E the next is the third', (await card(P) || {}).name, H[2]); await S.out(P, 'Done');
  check('HOLD E a SHOWN lens without one still fails the reading', await K.ev(P, "var u = getCurrentUser().uid, l = lensDeepCards(u).reading.lenses[0], x = l.x, r; delete l.x; r = lensDeepCards(u); l.x = x; return r === null;"), true);

  await stage('F', 'past five');
  await S.fresh(P); await R.quick(P, [{ name: 'Doors', read: true }], 0); await K.go(P, '#lenses'); await R.tapRow(P);
  for (let i = 0; i < 6; i++) { await press(P, 'Keep it'); }
  check('PROOF F six kept on one return visit, in words', await R.end(P), 'Six more lenses are yours.'); await S.out(P, 'Go to your lenses');

  await stage('G', 'the settle');
  await S.fresh(P, null, [[5, 'later'], [6, 'later']]);
  check('PROOF G a held lens set aside whose offer is lost gets it again; the undecided one is left alone', await K.ev(P, "var u = getCurrentUser().uid, d = lensOffersDoc(u), r = d.readings[d.readings.length - 1].id, a = 'loff_d_' + r + '_5', b = 'loff_d_' + r + '_7'; var had = !!d.offers[a]; delete d.offers[a]; lensDeepSettle(u); return [had, !!d.offers[a] && d.offers[a].state, d.offers[a] ? d.offers[a].bookIds.length : 0, !!d.offers[b], lensDeepState(u, r, 7)];"), [true, 'later', 3, false, '']);
  // #89: a book in the list twice, or gone from the shelf, is not in the remade offer; with fewer than two left it keeps the whole list
  const DBL = "var u = getCurrentUser().uid, d = lensOffersDoc(u), r = d.readings[d.readings.length - 1], a = 'loff_d_' + r.id + '_0', L = state.userBooks[u].bookIds, keep = L.slice(0), out = []; function go(n) { var i, g; state.userBooks[u].bookIds = keep.slice(0); for (i = 0; i < n; i++) { g = state.userBooks[u].bookIds.indexOf(r.books[r.lenses[0].books[i] - 1].id); state.userBooks[u].bookIds.splice(g, 1); } delete d.offers[a]; lensDeepSettle(u); out.push(d.offers[a].bookIds.length); } go(0); go(1); go(3); go(4); state.userBooks[u].bookIds = keep; return out;";
  check('PROOF G #89: whole, one gone, one left, none left', await K.ev(P, DBL), [4, 3, 4, 4]);
  // the account's documents in before hand.js: an offer remade then was saved with no look, and the sky could not draw it
  const EARLY = "var u = getCurrentUser().uid, d = lensOffersDoc(u), a = 'loff_d_' + d.readings[d.readings.length - 1].id + '_5', h = window.PraxisHand, go = null, add = document.addEventListener; delete d.offers[a]; window.PraxisHand = null; document.addEventListener = function (t, f) { if (t === 'DOMContentLoaded') { go = f; } else { add.apply(document, arguments); } }; try { lensDeepSettle(u); } finally { window.PraxisHand = h; delete document.addEventListener; } var was = d.offers[a] ? !!d.offers[a].look : 'waits'; if (go) { go(); } return [was, !!(d.offers[a] && d.offers[a].look)];";
  const BARE = "var u = getCurrentUser().uid; lensOfferList(u, 'later').forEach(function (o) { o.look = null; }); saveState(); return 1;";
  const DRAWN = "return dcRoom ? [dcRoom.rec.S.orbs.length === dcRoom.rec.S.items.length, document.querySelectorAll('.dc-room .orb .body').length > 5] : 'no room';";
  check('PROOF G a settle before hand.js has loaded waits for it and then runs, so no lens is saved without a look', await K.ev(P, EARLY), ['waits', true]);
  await S.fresh(P); await K.ev(P, BARE); await S.see(P);
  check('PROOF G the first five saved without a look: the sky draws every one, the card comes up', [await K.ev(P, DRAWN), (await card(P) || {}).at], [[true, true], 'Second round, lens 1 of 3']);
  await S.out(P, 'Done');

  await stage('copies', 'broken copies');
  await S.fresh(P); await S.see(P);
  check('COPY a Done that does not tell the second round apart is caught', [await K.breakIt(P, 'dcDone', 'if (R.two)', 'if (false)'), await S.out(P, 'Done'), await K.toast(P)], ['broken', 'ok', null]);
  await K.reload(P); await S.fresh(P, null, [[5, 'later'], [6, 'later'], [7, 'later']]);
  check('COPY a door that falls into a return visit is caught', [await K.breakIt(P, 'renderSkyRoom', '!over && !(want && want.two) && ', '!over && '), await K.ev(P, "dcWant = { uid: getCurrentUser().uid, two: true }; location.hash = '#lenses/sky'; return 1;"), await K.cardUp(P), await hash(P)], ['broken', 1, true, SKY]);
  await K.reload(P); await S.fresh(P, null, [[5, 'later']]);
  check('COPY a settle that passes the held lenses over is caught', [await K.breakIt(P, 'lensDeepSettle', '!lensDeepHasX(l)', 'l.shown !== true'), await K.ev(P, "var u = getCurrentUser().uid, d = lensOffersDoc(u), a = 'loff_d_' + d.readings[d.readings.length - 1].id + '_5'; delete d.offers[a]; lensDeepSettle(u); return !!d.offers[a];")], ['broken', false]);
  await K.reload(P); await S.fresh(P, null, [[5, 'later']]);
  check('COPY a settle that does not wait for hand.js is caught', [await K.breakIt(P, 'lensDeepSettle', ' || !window.PraxisHand', ''), await K.ev(P, EARLY)], ['broken', [false, false]]);
  await K.reload(P); await S.fresh(P); await K.ev(P, BARE); const bad = P.errors.length;
  check('COPY a sky that leaves a lens without its look is caught', [await K.breakIt(P, 'dcSky', 'if (!later[i].look)', 'if (false)'), await S.see(P), (await card(P) || {}).at || null, P.errors.length > bad], ['broken', 'ok', null, true]);
  P.errors.splice(bad); await K.reload(P); await S.fresh(P);
  check('COPY a count that takes a decided lens for a waiting one is caught (the first five are asked for again)', [await K.breakIt(P, 'lensDeepWaiting', 'if (!lensDeepState(uid, D.reading.id, L[i].i))', 'if (true)'), await K.decide(P, [[5, 'later']]), await K.go(P, '#lenses'), await K.ev(P, "var c = document.querySelector('.dc-held h3'); return c ? c.textContent : (document.querySelector('.dc-ready') ? 'the ready card' : null);")], ['broken', 1, undefined, 'the ready card']);
  check('no page error', P.errors, []);
});
