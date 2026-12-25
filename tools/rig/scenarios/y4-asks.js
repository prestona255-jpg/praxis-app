// Praxis rig -- suite y4-asks: WHEN SHE WAITS AND WHEN SHE ASKS (Y4b, v3.365; docs/checkpoints/y4b-resume-read.md).
//   Q  leaving during the questions: nothing new is sent until Continue
//   W  the reader typing in another room while she goes on: that page is never drawn again
//   T  a send dropped, and refused before its second try: the room left, the yes taken back; a connection lost behind the questions
//   C  something she was given has changed: nothing more is sent, the reader is asked; what does not stop her
// Run: powershell -NoProfile -ExecutionPolicy Bypass -File tools/rig/run.ps1 -Suite y4-asks -Tree . -Label HEAD -Out <log>
// Rig code, not app code: the app's ES3 rule does not bind it.
'use strict';

rigSuite(async function () {
  for (const f of ['talk-kit', 'resume-kit']) { (0, eval)(await (await fetch('/__rig/fixtures/y4/' + f + '.js', { cache: 'no-store' })).text()); }
  const A = 'asks-reader', R = await ResumeKit(A), K = R.K, T = ['I want to be surprised, mostly, by the quiet ones on my shelf.', 'That forgiveness isn’t weakness, whatever my father said about it.', 'I’m a nurse on nights and I read on my breaks, mostly poetry.'];
  const P = await K.open(rig.device('phone'), A, A);
  const NEW = await K.v(P, "typeof deepReadStoreLoad === 'function'"), until = (js, ms) => K.until(P, js, NEW ? ms : 2500);
  const S = 'state.userBooks[getCurrentUser().uid]';

  await stage('Q', 'leaving during the questions');
  const leave = async () => { await R.fresh(P, A); await K.ev(P, '__y1.hold(); return 1;'); await K.begin(P); await until(R.HERE + ' === 1', 6000); await K.answer(P, 0, T[0]); await K.go(P, '#books'); await K.ev(P, '__y1.bgHold.release(); __y1.bgHold = null; return 1;'); await P.wait(1500); return [await K.v(P, R.HERE), await R.store(P), await R.held(P)]; };
  check('Q the reply on its way is kept, and nothing new is sent', await leave(), [1, { 1: 1 }, 0]);
  await K.toDoor(P);
  check('Q Continue: the next step goes, and the questions go on', [await K.press(P, 'Continue', '.tk-door'), await until(R.HERE + ' === 8', 9000), await K.cap(P)], ['ok', true, K.Q[1]]);
  check('Q BROKEN a read that goes on behind the reader is caught', (await K.broken(P, 'talkUpto', 'if (!talkHere()) { return 0; }', '', leave))[0] > 1, true);

  await stage('W', 'typing in another room');
  const typing = async () => { await R.fresh(P, A); await K.ev(P, '__y1.bgWait = function (n) { return n >= 2; }; __y1.bgInvocations.length = 0; return 1;'); await K.talk(P, T); await until('__y1.bgWaiting.length >= 3', 9000); await K.go(P, '#notebook'); await P.wait(300); await K.ev(P, "var t = document.createElement('textarea'); t.id = 'half'; document.getElementById('app').appendChild(t); t.focus(); t.value = 'half a note'; await __y1.finish(); return 1;"); await until(R.HERE + ' === 9 && deepReadOwn === null', 15000); return [await K.v(P, R.HERE), await K.v(P, "[!!document.getElementById('half'), !!document.activeElement && document.activeElement.id === 'half']"), await K.hash(P), await K.kept(P)]; };
  check('W steps 2 and 3 are sent and the reading is kept; the half-typed words and the cursor stay', await typing(), [9, [true, true], '#notebook', 1]);
  check('W BROKEN a look that draws the page again is caught', (await K.broken(P, 'applyLensOffersLoad', 'if (!quiet && (', 'if ((', typing))[1], [false, false]);

  await stage('T', 'the second try');
  const retry = async (js) => { await R.fresh(P, A); await K.ev(P, "window.__rs = DEEP_READ_RESEND_MS; DEEP_READ_RESEND_MS = [1500, 1500, 1500, 1500]; __y1.onStart = function () { return 'fail'; }; return 1;"); await K.begin(P); await until(R.HERE + ' === 1', 6000); await K.ev(P, '__y1.onStart = null; ' + js + ' return 1;'); await P.wait(2300); const n = await K.v(P, R.HERE); await K.ev(P, "DEEP_READ_RESEND_MS = __rs; yumiYesAnswer('granted'); return 1;"); return n; };
  check('T a dropped send is tried again while the room is open (so the two below mean something)', await retry(''), 2);
  check('T the room left before the second try: not sent', await retry("location.hash = '#books';"), 1);
  check('T the yes taken back before the second try, and nothing else told: not sent', await retry("setProfile(getCurrentUser().uid, { yumiYes: 'not-now', yumiYesAt: Date.now() });"), 1);
  check('T BROKEN a second try that does not ask is caught', await K.broken(P, 'deepReadStart', "no = may ? may() : '';", "no = (may && !tries) ? may() : '';", () => retry("location.hash = '#books';")), 2);
  // one group's reply is lost while a question is open; its two siblings are still going when the last answer comes
  const behind = async () => { await R.fresh(P, A); await K.ev(P, "__y1.bgWait = function (n) { return n >= 2; }; __y1.bgInvocations.length = 0; return 1;"); await K.begin(P); await K.answer(P, 0, T[0]); await until('__y1.bgWaiting.length >= 3', 9000); await K.ev(P, "var k = Object.keys(__y1.store).filter(function (x) { return __y1.store[x].fields.status.stringValue === 'queued'; })[0]; delete __y1.store[k]; return 1;"); await P.wait(300); await K.answer(P, 1, T[1]); await K.answer(P, 2, T[2]); await P.wait(300); await K.ev(P, 'await __y1.finish(); return 1;'); await until("talkRead && (talkRead.st === 'paused' || talkRead.st === 'end')", 9000); await P.wait(150); return [await K.cap(P), await K.buttons(P)]; };
  check('T a reply lost behind the questions: after the last answer the pause says so, never "I couldn’t finish"', await behind(), ['One part of the reading didn’t reach this phone in time. I can read that part again.', ['Stop the reading', 'Read it again']]);
  check('T Read it again: kept', [await K.press(P, 'Read it again', '.tk-room'), await R.sky(P), await K.kept(P)], ['ok', true, 1]);

  await stage('C', 'something has changed');
  const ASK = 'Something I was reading has changed since I began. I would need to read your shelf again from the start.';
  // step 1 and 2 done, one question left; js happens; then the last answer
  const change = async (js, undo) => { await R.fresh(P, A); await K.begin(P); await K.answer(P, 0, T[0]); await until(R.HERE + ' === 8 && deepReadOwn === null', 9000); await K.answer(P, 1, T[1]); await K.ev(P, 'window.__n = Object.keys(state.notebookEntries).filter(function (k) { return deepReadGather(getCurrentUser().uid).notes.some(function (x) { return x.entryId === k; }); })[0]; ' + js + ' return 1;'); await K.answer(P, 2, T[2]); await until("location.hash === '#lenses/sky' || (talkRead && talkRead.st === 'end')", 12000); await P.wait(200); const r = [await K.cap(P), await K.v(P, R.HERE)]; if (undo) { await K.ev(P, undo + ' return 1;'); } return r; };
  const B7 = "var b = state.books[" + S + ".bookIds[7]];";
  const ROWS = [['a title', B7 + " window.__o = b.title; b.title = 'Another Title';", B7 + ' b.title = __o;'], ['an author', B7 + " window.__o = b.author; b.author = 'Someone Else';", B7 + ' b.author = __o;'],
    ['a note’s words', "window.__o = state.notebookEntries[__n].body; state.notebookEntries[__n].body = 'other words now';", 'state.notebookEntries[__n].body = __o;'], ['a note made private', 'state.notebookEntries[__n].isPrivate = true;', 'state.notebookEntries[__n].isPrivate = false;'],
    ['a note removed', 'window.__o = state.notebookEntries[__n]; delete state.notebookEntries[__n];', 'state.notebookEntries[__n] = __o;'], ['a book removed', 'window.__o = ' + S + '.bookIds.splice(7, 1)[0];', S + '.bookIds.splice(7, 0, __o);'],
    ['reads along turned off', 'setProfile(getCurrentUser().uid, { yumiReadsAlong: false });', 'setProfile(getCurrentUser().uid, { yumiReadsAlong: true });']];
  for (const row of ROWS) { check('C ' + row[0] + ': she asks, and the last step is not sent', await change(row[1], row[2]), [ASK, 8]); }
  check('C the two buttons', await K.buttons(P), ['Stop the reading', 'Read it again']);
  check('C Read it again: from the start, and kept', [await K.press(P, 'Read it again', '.tk-room'), await R.sky(P), await K.v(P, R.HERE), await K.kept(P)], ['ok', true, 17, 1]);
  check('C a status, "moved me", a category and a description do not stop her', [(await change(B7 + " window.__o = JSON.stringify(b); b.category = 'Poetry'; b.description = 'A new description.'; b.status = 'finished'; b.movedMe = true;", ''))[1], await K.kept(P), await K.hash(P)], [9, 1, '#lenses/sky']);
  check('C BROKEN a print that takes in more than the title and the author is caught', (await K.broken(P, 'deepReadBookPrint', "b.title + '\\n' + b.author", "b.title + '\\n' + b.author + b.desc", () => change(B7 + " b.description = 'Yet another description.';", '')))[0], ASK);
  check('C BROKEN a read that does not look at what changed is caught', (await K.broken(P, 'deepReadChanged', 'var g, i;', 'return false; var g, i;', () => change(ROWS[3][1], ROWS[3][2])))[1] > 8, true);

  await stage('Z', 'no page errors');
  check('Z no page errors on any device', rig.devs.map((d) => d.name + ': ' + d.errors.length), rig.devs.map((d) => d.name + ': 0'));
});
