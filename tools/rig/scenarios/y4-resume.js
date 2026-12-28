// Praxis rig -- suite y4-resume: A READ THAT SURVIVES CLOSING THE APP (Y4b, v3.365; docs/checkpoints/y4b-resume-read.md). The page is
// really closed and a new one opened; the server's part goes on meanwhile. A whole read of this shelf is nine paid calls: 1, 7, 1.
//   B  Begin: her first step goes at once, and not before the yes; the second at the first sent answer; the last after the third
//   1 2 3  closed during step 1, 2 and 3: on reopening what was ready is collected and nothing is sent; Continue goes on from there
//   L  stopped by the daily limit, and gone on after it
//   S  all three skipped after Begin: the quick read, no full read paid for, nothing kept here or on the server
// Run: powershell -NoProfile -ExecutionPolicy Bypass -File tools/rig/run.ps1 -Suite y4-resume -Tree . -Label HEAD -Out <log>
// Rig code, not app code: the app's ES3 rule does not bind it.
'use strict';

rigSuite(async function () {
  for (const f of ['talk-kit', 'resume-kit']) { (0, eval)(await (await fetch('/__rig/fixtures/y4/' + f + '.js', { cache: 'no-store' })).text()); }
  const A = 'resume-reader', R = await ResumeKit(A), K = R.K, T = ['I want to be surprised, mostly, by the quiet ones on my shelf.', 'That forgiveness isn’t weakness, whatever my father said about it.', 'I’m a nurse on nights and I read on my breaks, mostly poetry.'];
  const P = await K.open(rig.device('phone'), A, A);
  const NEW = await K.v(P, "typeof deepReadStoreLoad === 'function'"), until = (js, ms) => K.until(P, js, NEW ? ms : 2500);

  await stage('B', 'Begin');
  await R.fresh(P, A); await K.toDoor(P); await K.press(P, 'Begin', '.tk-door'); await K.sheetUp(P); await P.wait(300);
  check('B the sheet is up and nothing has been sent', [await K.v(P, "!!document.querySelector('.kit-card.tk-sheet')"), await K.v(P, R.HERE)], [true, 0]);
  await K.press(P, 'Yes, read my shelf'); await K.roomUp(P); await until(R.HERE + ' > 0', 6000); await P.wait(500);
  check('B the yes: step 1 goes while the first question is on screen, and step 2 does not', [await K.v(P, R.HERE), await K.cap(P), await R.store(P)], [1, K.Q[0], { 1: 1 }]);
  await K.answer(P, 0, T[0]); await until(R.HERE + ' === 8', 9000); await P.wait(500);
  check('B the first sent answer: the seven groups go, and the last step waits', [await K.v(P, R.HERE), await R.store(P)], [8, { 1: 1, 2: 7 }]);
  check('B with nothing on its way and questions open she lets go: no lock on the screen, no owner', await K.v(P, '[deepReadOwn, __wl.live]'), [null, 0]);
  await K.answer(P, 1, T[1]); await K.answer(P, 2, T[2]);
  check('B the third: the last step goes, with all three answers, and the reading is kept', [await R.sky(P), await R.calls(P), await K.v(P, '(lensOffersDoc(getCurrentUser().uid).readings[0] || { answers: [] }).answers.map(function (a) { return a.text; })')], [true, [9, 9], T]);
  check('B then nothing is left on the phone or the server', [await R.store(P), await R.held(P)], [null, 0]);

  // k: the step it is closed in. The server had that step's request; the app was gone before the reply.
  const cut = async (k, broken) => {
    await R.fresh(P, A);
    await K.ev(P, '__y1.bgWait = function (n) { return ' + (k === 1 ? 'n >= 1' : (k === 2 ? 'n >= 5' : 'n >= 9')) + '; }; __y1.bgInvocations.length = 0; return 1;');
    await K.begin(P);
    if (k > 1) { await K.answer(P, 0, T[0]); }
    if (k > 2) { await until(R.HERE + ' === 8 && deepReadOwn === null', 9000); await K.answer(P, 1, T[1]); await K.answer(P, 2, T[2]); }
    await until('__y1.bgWaiting.length >= ' + (k === 2 ? 3 : 1), 9000); await P.wait(300);
    const before = await R.store(P), sent = await K.v(P, R.HERE);
    await R.close(P, A, 'finish');
    if (broken) { await broken(); }
    await until("(function () { var S = deepReadStoreLoad(getCurrentUser().uid), j; if (!S) { return false; } for (j in S.reqs) { if (!S.reqs[j].conf) { return false; } } return true; })()", 6000);
    const open = [await K.v(P, R.HERE), await R.store(P), await R.held(P)];
    const door = await K.toDoor(P); await P.wait(300); const still = await K.v(P, R.HERE);
    const tap = await K.press(P, 'Continue', '.tk-door');
    if (k === 1) { await K.roomUp(P); for (let i = 0; i < 3; i++) { await K.answer(P, i, T[i]); } }
    if (k === 2) { await K.roomUp(P); await K.answer(P, 1, T[1]); await K.answer(P, 2, T[2]); }
    return { sent, before, open, door: door[0], still, tap, sky: await until("location.hash === '#lenses/sky'", 20000), calls: await R.calls(P), kept: await K.kept(P) };
  };
  const DONE = { sky: true, calls: [9, 9], kept: 1 };
  const WANT = { 1: { before: { 1: 0 }, open: [0, { 1: 1 }, 0], door: 'Pick up where you left off', still: 0, tap: 'ok' }, 2: { before: { 1: 1, 2: 3 }, open: [0, { 1: 1, 2: 6 }, 0], door: 'Pick up where you left off', still: 0, tap: 'ok' }, 3: { before: { 1: 1, 2: 7, 3: 0 }, open: [0, { 1: 1, 2: 7, 3: 1 }, 0], door: 'Yumi’s reading is paused', still: 0, tap: 'ok' } };
  for (const k of [1, 2, 3]) {
    await stage('' + k, 'closed during step ' + k);
    const g = await cut(k);
    check(k + ' reopened: the waiting replies are collected and erased from the server; nothing is sent, and the door waits for Continue', { before: g.before, open: g.open, door: g.door, still: g.still, tap: g.tap }, WANT[k]);
    check(k + ' Continue: it goes on from there and is kept; nine paid calls in all, no step sent twice', { sentBeforeItClosed: g.sent, sky: g.sky, calls: g.calls, kept: g.kept }, Object.assign({ sentBeforeItClosed: [0, 1, 7, 9][k] }, DONE));
  }
  const forget = () => K.ev(P, 'window.__rg = window.deepReadReqGet; window.deepReadReqGet = function () { return null; }; return 1;');
  check('3 BROKEN a run that does not look at the finished steps is caught (all of it is paid for again)', (await cut(3, forget)).calls[0] > 9, true);
  await K.ev(P, 'if (window.__rg) { window.deepReadReqGet = window.__rg; } return 1;');

  await stage('L', 'the daily limit');
  const LIM = "{ statusCode: 429, headers: {}, body: JSON.stringify({ code: 'daily_limit', resetAt: new Date(Date.now() + 3600000).toISOString() }) }";
  await R.fresh(P, A);
  await K.ev(P, 'var n = 0; __y1.onStart = function () { n++; __y1.enforceAnswer = n > 4 ? ' + LIM + ' : null; return ""; }; return 1;');
  await K.begin(P); await K.answer(P, 0, T[0]); await P.wait(900);
  check('L during the questions nothing is said of it', [await K.cap(P), await K.v(P, "document.querySelector('.tk-field') !== null")], [K.Q[1], true]);
  await K.answer(P, 1, T[1]); await K.answer(P, 2, T[2]);
  await until("talkRead && talkRead.st === 'end'", 9000); await P.wait(200);
  const cap = await K.cap(P);
  check('L after the last answer: the app’s own words, and what is kept', [/^You’ve reached today’s limit for Yumi\. It resets .+\. What I’ve read so far is kept on this phone\.$/.test(cap), await K.buttons(P)], [true, ['Back to Lenses']]);
  const had = (await R.calls(P))[0];
  check('L Back to Lenses keeps it: the door waits for Continue', [had, await K.press(P, 'Back to Lenses', '.tk-room'), await until("document.querySelector('.tk-door')", 4000), await K.door(P)], [4, 'ok', true, ['Yumi’s reading is paused', 'Continue']]);
  await R.close(P, A);
  await K.toDoor(P);
  check('L the next day, the app closed in between: Continue finishes it; nine paid calls in all, none twice', [await K.press(P, 'Continue', '.tk-door'), await until("location.hash === '#lenses/sky'", 20000), await R.calls(P), await K.kept(P)], ['ok', true, [9, 9], 1]);

  await stage('S', 'three skips');
  const skips = async () => { await R.fresh(P, A); await K.ev(P, '__quick = 0; __y1.hold(); return 1;'); const t = await K.talk(P, [null, null, null]); await until("location.hash === '#lenses'", 4000); await P.wait(300); await K.ev(P, 'if (__y1.bgHold) { __y1.bgHold.release(); __y1.bgHold = null; } await __y1.settle(400); return 1;'); return [t, await K.v(P, '__quick'), (await R.calls(P))[0], await R.store(P), await R.held(P), await K.draft(P), await K.kept(P)]; };
  check('S the quick read runs; only her first step was paid for; nothing stays on the phone or the server', await skips(), ['ok', 1, 1, null, 0, null, 0]);
  check('S BROKEN a stop that does not tell the server is caught', (await K.broken(P, 'deepReadStoreClear', "all.push(deepReadDiscard(uid + '__' + E.key));", '', skips))[4], 1);

  await stage('Z', 'no page errors');
  check('Z no page errors on any device', rig.devs.map((d) => d.name + ': ' + d.errors.length), rig.devs.map((d) => d.name + ': 0'));
});
