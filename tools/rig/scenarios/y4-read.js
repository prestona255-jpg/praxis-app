// Praxis rig -- suite y4-read: THE TALK'S READ (Y4a, v3.364; docs/checkpoints/y4-conversation.md).
//   E  the read: one start, its words, Keep using Praxis, kept, the sky; the screen lock; one owner
//   F  the endings: no lens, a failure, the daily limit, the count's own 503, three pauses, Stop
//   X  another device's reading; three skips; an account change mid-step; a waiting reload
// Run: powershell -NoProfile -ExecutionPolicy Bypass -File tools/rig/run.ps1 -Suite y4-read -Tree . -Label HEAD -Out <log>
// Rig code, not app code: the app's ES3 rule does not bind it.
'use strict';

rigSuite(async function () {
  (0, eval)(await (await fetch('/__rig/fixtures/y4/talk-kit.js', { cache: 'no-store' })).text());
  const K = await TalkKit(), A = 'talk-reader', B = 'talk-other', C = 'talk-unlisted', LIST = A + ',' + B;
  const T = ['I want to be surprised. Mostly I look for teh feeling that someone thought my thoughts first!  ',
    'That forgiveness isn’t weakness.\n\nmy dad never forgave anyone, and it cost him a lot \u{1F60A}', '  I’m a nurse on nights\nI read on my breaks... mostly poetry lol'];
  const P = await K.open(rig.device('phone'), A, LIST);

  await stage('E', 'the read');
  await K.clear(P, A);
  await K.ev(P, '__y1.hold(); __wl.req = 0; return 1;');
  check('E three answers: Yumi starts at once; what goes is the three texts exactly', [await K.talk(P, T), await K.until(P, '__left().start === 1'), await K.v(P, 'deepReadOwn.who')], ['ok', true, 'talk']);
  check('E the screen is kept awake', await K.until(P, '__wl.live === 1'), true);
  check('E the room says what she is doing', [await K.until(P, "document.querySelector('.tk-cap').textContent === 'Looking across your shelf'", 5000), await K.v(P, "document.querySelector('.tk-hint').textContent"), await K.buttons(P)], [true, 'You can use the rest of Praxis. If the app closes, I can go on from where I stopped when you come back.', ['Keep using Praxis']]);
  check('E Keep using Praxis: Lenses says so', [await K.press(P, 'Keep using Praxis', '.tk-room'), await K.until(P, "document.querySelector('.tk-door')"), await K.door(P)], ['ok', true, ['Yumi is reading your shelf', 'See how it’s going']]);
  check('E #deepread refuses a second read, and says why', await (async () => { await K.go(P, '#deepread'); await K.until(P, "document.querySelector('.deepread-run')"); await K.ev(P, "document.querySelector('.deepread-run').click(); return 1;"); return [await K.v(P, "document.getElementById('app').textContent.indexOf('Yumi is already reading this shelf') !== -1"), (await K.left(P)).start]; })(), [true, 1]);
  check('E a new version\'s reload waits, and its bar is not drawn', await K.ev(P, "window.__re = 0; deepReadWhenFree(function () { __re++; }); var b = document.createElement('div'); b.id = 'praxis-update-banner'; b.style.display = 'flex'; document.body.appendChild(b); var r = [__re, getComputedStyle(b).display]; b.remove(); return r;"), [0, 'none']);
  await K.go(P, '#books');
  await K.ev(P, '__y1.bgHold.release(); __y1.bgHold = null; return 1;');
  // Y4b (ruling 7): "You can use the rest of Praxis" is true: steps 2 and 3 are SENT while the reader is in another room
  await K.until(P, 'deepReadOwn === null', 30000);
  check('E eight of the nine steps were sent and finished with the reader on the Shelf', [await K.hash(P), (await K.left(P)).start, await K.v(P, '!document.querySelector(".tk-room")')], ['#books', 9, true]);
  check('E it finishes while the reader is on the Shelf: kept once, the page left alone, the lock let go, the draft gone', [await K.until(P, 'deepReadOwn === null', 30000), await K.kept(P), await K.hash(P), await K.v(P, '__wl.live'), await K.draft(P)], [true, 1, '#books', 0, null]);
  check('E the kept answers are the reader\'s, byte for byte', await K.v(P, 'lensOffersDoc(getCurrentUser().uid).readings[0].answers.map(function (a) { return a.text; })'), T);
  check('E nine paid calls and three lines, no more', await K.v(P, '[__left().start, __left().say]'), [9, 3]);
  check('E the waiting reload runs a little after the end', await K.until(P, '__re === 1', 6000), true);
  await K.go(P, '#lenses'); await P.wait(300);
  check('E a reader who has a deep reading has no door', [await K.door(P), await K.v(P, "!!document.querySelector('.dc-ready')")], ['no door', true]);
  await K.clear(P, A);
  check('E in the room to the end: the sky, with the new reading', [await K.talk(P, T), await K.until(P, "location.hash === '#lenses/sky'", 30000), await K.kept(P)], ['ok', true, 1]);

  await stage('F', 'the endings');
  const endOf = async (cfg, js, texts) => { await K.clear(P, A); await K.ev(P, '__reset(' + (cfg || '') + '); ' + (js || '') + ' return 1;'); const t = await K.talk(P, texts || T); if (t !== 'ok') { return t; } await K.until(P, "talkRead && (talkRead.st === 'end' || talkRead.st === 'paused')", 30000); await P.wait(100); return [await K.cap(P), await K.buttons(P), await K.kept(P), !!(await K.draft(P))]; };
  const NONE = "var r0 = __y1.responder; __y1.responder = function (b) { return b.system === DEEP_READ_STEP3 ? { text: '[]', stop: 'end_turn' } : r0(b); };";
  const none = await endOf('', NONE);
  check('F no lens she would stand behind: said, nothing kept, the answers stay', none, ['I read your whole shelf and didn’t find a lens I would stand behind.', ['Back to Lenses'], 0, true]);
  check('F back on Lenses the answers can be read again, and the door says how it ended', [await K.press(P, 'Back to Lenses', '.tk-room'), await K.until(P, "document.querySelector('.tk-door')"), await K.door(P)], ['ok', true, ['Your answers are ready', 'Start the reading']]);
  check('F BROKEN a read with no lens that is kept is caught', await K.broken(P, 'talkKeep', 'if (!any) {', 'if (false) {', async () => { await endOf('', NONE); await K.until(P, 'talkRead === null', 8000); return K.kept(P); }), 1);
  const FAILED = 'I couldn’t finish this reading. Your three answers are still on this phone.';
  check('F a reading that fails: said, Try again, the answers stay', await endOf('{ s3bad: true }'), [FAILED, ['Back to Lenses', 'Try again'], 0, true]);
  check('F Try again starts a whole new read and it is kept', await (async () => { await K.ev(P, '__reset(); return 1;'); const a = await K.press(P, 'Try again', '.tk-room'); return [a, await K.until(P, "location.hash === '#lenses/sky'", 30000), await K.kept(P)]; })(), ['ok', true, 1]);
  const lim = await endOf('', "__y1.enforceAnswer = { statusCode: 429, headers: {}, body: JSON.stringify({ code: 'daily_limit' }) };");
  check('F the daily limit: the app\'s own words, no Try again', [/limit|tomorrow|today/i.test(lim[0]), lim[1], lim[2], lim[3]], [true, ['Back to Lenses'], 0, true]);
  check('F the count\'s own 503, once: asked again, and the read is kept (#103)', await (async () => { await K.clear(P, A); await K.ev(P, "var n = 0; __y1.onStart = function () { n++; __y1.enforceAnswer = n === 1 ? { statusCode: 503, headers: {}, body: JSON.stringify({ code: 'ceiling_unavailable' }) } : null; return ''; }; return 1;"); const t = await K.talk(P, T); return [t, await K.until(P, 'lensOffersDoc(getCurrentUser().uid).readings.length === 1', 30000)]; })(), ['ok', true]);
  const gone = await endOf('', "__y1.onStart = function () { return 'fail'; };");
  check('F no connection: the pause, her words, two buttons', gone, ['I lost the connection. Nothing is lost yet.', ['Stop the reading', 'Try again'], 0, true]);
  check('F the pause lets the screen sleep, and Lenses says it is paused', [await K.v(P, '__wl.live'), await K.go(P, '#lenses'), await K.door(P)], [0, undefined, ['Yumi’s reading is paused', 'Continue']]);
  check('F Continue, Try again: it goes on and is kept, nine paid calls', await (async () => { await K.press(P, 'Continue', '.tk-door'); await K.until(P, "document.querySelector('.tk-go')"); await K.ev(P, '__y1.onStart = null; return 1;'); const a = await K.press(P, 'Try again', '.tk-room'); return [a, await K.until(P, "location.hash === '#lenses/sky'", 30000), await K.v(P, '[__y1.enforceCalls - __sayN, lensOffersDoc(getCurrentUser().uid).readings.length]')]; })(), ['ok', true, [9, 1]]);
  check('F the server no longer holds a reply: "Read it again"', await (async () => { const r = await endOf('', "window.__lose = setInterval(function () { if (talkRead && talkRead.stage === 3) { __y1.jobs().forEach(function (j) { delete __y1.store[Object.keys(__y1.store).filter(function (k) { return k.indexOf(j) !== -1; })[0]]; }); } }, 5);"); await K.ev(P, 'clearInterval(__lose); return 1;'); return [r[0], r[1]]; })(), ['One part of the reading didn’t reach this phone in time. I can read that part again.', ['Stop the reading', 'Read it again']]);
  check('F Stop the reading: Lenses, nothing kept, the answers ready', [await K.press(P, 'Stop the reading', '.tk-room'), await K.until(P, "location.hash === '#lenses' && document.querySelector('.tk-door')"), (await K.door(P))[0], await K.kept(P), await K.v(P, 'deepReadOwn')], ['ok', true, 'Your answers are ready', 0, null]);
  check('F no answer for the whole wait: "Keep waiting"', await (async () => { await K.ev(P, 'window.__wm = DEEP_READ_WAIT_MS; DEEP_READ_WAIT_MS = 300; return 1;'); const r = await endOf('', '__y1.hold();'); await K.ev(P, 'DEEP_READ_WAIT_MS = __wm; return 1;'); return [r[0], r[1]]; })(), ['This part is taking longer than usual. Nothing is lost yet.', ['Stop the reading', 'Keep waiting']]);

  await stage('X', 'the edges');
  await K.clear(P, A);
  check('X all three skipped: the quick read, no deep read, the draft gone, Lenses', [await K.talk(P, [null, null, null]), await K.until(P, "location.hash === '#lenses'"), await K.left(P), await K.v(P, '__quick'), await K.draft(P)], ['ok', true, { ask: 1, start: 1, say: 0, other: 0 }, 1, null]);
  await K.clear(P, A);
  check('X a last Skip after one answer starts the read, and only the sent words go', [await K.talk(P, [T[0], null, null]), await K.until(P, 'lensOffersDoc(getCurrentUser().uid).readings.length === 1', 30000), await K.v(P, 'lensOffersDoc(getCurrentUser().uid).readings[0].answers.map(function (a) { return a.text; })')], ['ok', true, [T[0], '', '']]);
  await K.clear(P, A);
  check('X BROKEN a read started with no words is caught', await K.broken(P, 'talkStart', 'if (!asking && !talkSent(D)) {', 'if (false) {', async () => { await K.talk(P, [null, null, null]); await P.wait(1500); return K.v(P, '[__quick, talkRead === null && !talkDraft(getCurrentUser().uid)]'); }), [0, false]);
  // another device's reading, written only to the fake cloud: this device was signed in before it came
  const other = async () => { await K.clear(P, A); const r = await K.begin(P); await K.answer(P, 0, T[0]); await K.answer(P, 1, T[1]); rig.cloud.docs['userLensOffers/' + A] = Object.assign({}, rig.cloud.docs['userLensOffers/' + A], { readings: J2(OTHER) }); await K.answer(P, 2, T[2]); await K.until(P, "location.hash !== '#lenses/talk' || __left().start > 8", 8000); return [r, (await K.left(P)).start]; };
  const J2 = (x) => JSON.parse(J(x));
  await K.clear(P, A); await K.talk(P, T); await K.until(P, 'lensOffersDoc(getCurrentUser().uid).readings.length === 1 && deepReadOwn === null', 30000); await P.wait(1200);
  const OTHER = J2((rig.cloud.docs['userLensOffers/' + A] || {}).readings || []);
  check('X the other device\'s reading is a real one, from the cloud', OTHER.length, 1);
  check('X a reading arrived from another device: the last step is not sent; the sky', [await other(), await K.kept(P), await K.draft(P), await K.hash(P)], [['ok', 8], 1, null, '#lenses/sky']);
  check('X BROKEN the fresh look taken out is caught', await K.broken(P, 'talkLook', "applyLensOffersLoad(uid, (doc && doc.exists) ? { status: 'found', data: doc.data() } : { status: 'absent' }, true);", '', async () => (await other())[1] > 8), true);
  // the same while a question is open: she says so only after the last answer
  const early = async () => { await K.clear(P, A); await K.ev(P, '__y1.hold(); return 1;'); await K.begin(P); await K.until(P, '__left().start === 1'); await K.answer(P, 0, T[0]); await K.until(P, "document.querySelector('.tk-field') && document.querySelector('.tk-cap').textContent === " + J(K.Q[1]), 8000); await K.ev(P, "var f = document.querySelector('.tk-field'); f.focus(); f.value = 'half a'; f.dispatchEvent(new Event('input', { bubbles: true })); return 1;"); rig.cloud.docs['userLensOffers/' + A] = Object.assign({}, rig.cloud.docs['userLensOffers/' + A], { readings: J2(OTHER) }); await K.ev(P, '__y1.bgHold.release(); __y1.bgHold = null; return 1;'); await P.wait(1500); const m = await K.v(P, "[location.hash, (document.querySelector('.tk-field') || {}).value, __left().start]"); await K.answer(P, 1, T[1]); await K.answer(P, 2, T[2]); await K.until(P, "location.hash !== '#lenses/talk'", 8000); return [m, await K.hash(P), (await K.left(P)).start]; };
  check('X the other device’s reading comes during the questions: the question and the half-typed words stay, nothing more is sent, the sky after the last', await early(), [['#lenses/talk', 'half a', 1], '#lenses/sky', 1]);
  check('X BROKEN one that moves the reader off an open question is caught', (await K.broken(P, 'talkFailed', "if (asking) { return; }                        // told after the last answer, when the look says it again", '', early))[0][0] !== '#lenses/talk', true);
  // the second sheet left open while another device reads: its yes looks again too
  // (Y4b: the sheet comes again only while nothing at all has been sent, so the look fails until the last answer)
  const late = async () => { await K.clear(P, A); fail_user_reads(rig, 'phone', true, ['userLensOffers']); await K.begin(P); await K.answer(P, 0, T[0]); await K.answer(P, 1, T[1]); fail_user_reads(rig, 'phone', false); await K.ev(P, "var u = getCurrentUser().uid; state.books.bk_late = Object.assign(JSON.parse(JSON.stringify(state.books.bk_y2b_3)), { id: 'bk_late', title: 'A Late Book' }); state.userBooks[u].bookIds.push('bk_late'); return 1;"); await K.answer(P, 2, T[2]); const up = await K.sheetUp(P); await P.wait(400);
    rig.cloud.docs['userLensOffers/' + A] = Object.assign({}, rig.cloud.docs['userLensOffers/' + A], { readings: J2(OTHER) }); const y = await K.press(P, 'Yes, read my shelf'); await K.until(P, "location.hash === '#lenses/sky' || __left().start > 0", 8000); const n = (await K.left(P)).start; await K.ev(P, "var u = getCurrentUser().uid, b = state.userBooks[u].bookIds, i = b.indexOf('bk_late'); if (i !== -1) { b.splice(i, 1); } delete state.books.bk_late; return 1;"); return [up, y, n]; };
  check('X the sheet shown again, a reading from another device meanwhile: its yes sends nothing', await late(), [true, 'ok', 0]);
  check('X BROKEN a second sheet whose yes does not look again is caught', await K.broken(P, 'talkGo', 'if (talkStart(uid)) { talkTold(); }', 'talkGo(T, D);', late), [true, 'ok', 1]);
  // a device that cannot store: the words are kept in the room, and what was sent is what is read
  const full = async () => { await K.clear(P, A); await K.begin(P); await K.ev(P, "window.__sv = window.__sv || sv; window.sv = function (k, v) { return k.indexOf('praxis_talk_') === 0 ? false : __sv(k, v); }; return 1;"); for (let i = 0; i < 3; i++) { await K.answer(P, i, T[i]); } await K.until(P, '__quick > 0 || lensOffersDoc(getCurrentUser().uid).readings.length === 1', 30000); await K.ev(P, 'window.sv = __sv; return 1;'); return K.v(P, '[__quick, (lensOffersDoc(getCurrentUser().uid).readings[0] || { answers: [] }).answers.map(function (a) { return a.text; }), talkHeld]'); };
  check('X a phone that cannot store: the three sent answers are read, not lost', await full(), [0, T, null]);
  check('X BROKEN a draft read only from the store is caught', await K.broken(P, 'talkDraft', '((talkHeld && talkHeld.uid === uid) ? talkHeld : ls(talkKey(uid), null))', 'ls(talkKey(uid), null)', async () => { const r = await full(); return [r[0], r[1]]; }), [0, []]);
  check('X BROKEN a start that ignores a reading already there is caught', await K.broken(P, 'talkLook', 'if (talkReadings(uid)) {', 'if (false) {', async () => (await other())[1] > 8), true);
  check('X the fresh look fails from Begin on: nothing is sent; after the last answer "I lost the connection", Try again', await (async () => { await K.clear(P, A); fail_user_reads(rig, 'phone', true, ['userLensOffers']); await K.begin(P); for (let i = 0; i < 3; i++) { await K.answer(P, i, T[i]); } await K.until(P, "talkRead && talkRead.st === 'end'", 8000); await P.wait(100); const r = [await K.cap(P), await K.buttons(P), (await K.left(P)).start]; fail_user_reads(rig, 'phone', false); return r; })(), ['I lost the connection. Nothing is lost yet.', ['Stop the reading', 'Try again'], 0]);
  check('X the fresh look fails before the last step: it is not sent, "I lost the connection", Try again', await (async () => { await K.clear(P, A); await K.begin(P); await K.answer(P, 0, T[0]); await K.answer(P, 1, T[1]); fail_user_reads(rig, 'phone', true, ['userLensOffers']); await K.answer(P, 2, T[2]); await K.until(P, "talkRead && (talkRead.st === 'end' || talkRead.st === 'paused')", 8000); await P.wait(100); const r = [await K.cap(P), (await K.left(P)).start]; fail_user_reads(rig, 'phone', false); return [r, await K.press(P, 'Try again', '.tk-room'), await K.until(P, "location.hash === '#lenses/sky'", 30000)]; })(), [['I lost the connection. Nothing is lost yet.', 8], 'ok', true]);
  check('X an account change mid-step ends the read: nothing kept for either, the lock let go', await (async () => { await K.clear(P, A); await K.ev(P, '__y1.hold(); return 1;'); await K.talk(P, T); await K.until(P, '__left().start === 1'); await K.ev(P, '__y1.clientUid = ' + J(B) + '; __rigSignIn(' + J(B) + '); return 1;'); await K.long(P, 'getCurrentUser() && getCurrentUser().uid === ' + J(B) + ' && ' + K.LATCHES, 20000); await K.ev(P, '__y1.bgHold.release(); __y1.bgHold = null; return 1;'); await P.wait(1500);
    const r = [await K.v(P, '[deepReadOwn, talkRead, __wl.live, __y1.anthropicCalls.length - __sayN]'), await K.kept(P), ((rig.cloud.docs['userLensOffers/' + A] || {}).readings || []).length]; await K.ev(P, '__y1.clientUid = ' + J(A) + '; __rigSignIn(' + J(A) + '); return 1;'); await K.long(P, 'getCurrentUser() && getCurrentUser().uid === ' + J(A) + ' && ' + K.LATCHES, 20000); await P.wait(500); return r; })(), [[null, null, 0, 1], 0, 0]);
  check('X three answers and a read cut off, after a reload: "Yumi’s reading is paused", and nothing starts by itself', await (async () => { await K.ev(P, '__reset(); return 1;'); const s = (await K.draft(P)).s; await K.reload(P, LIST); const d = await K.toDoor(P); await P.wait(300); return [s, d, (await K.left(P)).start]; })(), [['sent', 'sent', 'sent'], ['Yumi’s reading is paused', 'Continue'], 0]);
  await K.ev(P, 'deepReadStoreClear(getCurrentUser().uid); renderLensesPage(); return 1;');
  check('X Start the reading, with nothing of a read kept: it reads and is kept', [await K.press(P, 'Start the reading', '.tk-door'), await K.until(P, "location.hash === '#lenses/sky'", 30000), await K.kept(P)], ['ok', true, 1]);
  await K.clear(P, A);
  check('X #lenses/talk opened with no talk begun: Lenses', await (async () => { await K.go(P, '#lenses/talk'); return [await K.until(P, "location.hash === '#lenses'", 5000), await K.v(P, "document.body.classList.contains('tk-on')")]; })(), [true, false]);
  check('X the general yes withdrawn before Send: nothing more goes', await (async () => { await K.begin(P); await K.until(P, '__left().start === 1 && deepReadOwn === null', 8000); await K.type(P, T[0]); await K.ev(P, "setProfile(getCurrentUser().uid, { yumiYes: 'declined', yumiYesAt: Date.now() }); return 1;"); await K.press(P, 'Send', '.tk-room'); await K.until(P, "location.hash === '#lenses'", 4000); const r = [await K.hash(P), await K.left(P), await K.door(P)]; await K.ev(P, "setProfile(getCurrentUser().uid, { yumiYes: 'granted', yumiYesAt: Date.now() }); return 1;"); return r; })(), ['#lenses', { ask: 1, start: 1, say: 0, other: 0 }, 'no door']);

  // one owner, which can end its run mid-step: this account's own, so no other guard stops it
  const ended = async () => { await K.clear(P, A); await K.ev(P, '__y1.hold(); return 1;'); await K.talk(P, T); await K.until(P, '__left().start === 1'); await K.ev(P, 'deepReadEnd(); talkRead = null; __y1.bgHold.release(); __y1.bgHold = null; return 1;'); await P.wait(1500); return (await K.left(P)).start; };
  check('X a read ended mid-step sends nothing more', await ended(), 1);
  check('X BROKEN a room that starts a read of its own after her line is caught (it pays twice)', await K.broken(P, 'talkNext', 'talkShowRead(R);', 'if (!talkRead) { talkStart(R.uid); } talkShowRead(R);', async () => (await ended()) > 1), true);
  // (Y4b: the talk's own look before each send stops it too, so this copy is tried on a read that has none)
  const endedPage = async () => { await K.clear(P, A); await K.ev(P, "__y1.hold(); deepReadBegin('page', [0, 1, 2].map(function (i) { return { q: '', text: 'words', how: 'typed' }; }), { onProgress: function () {}, onGone: function () {}, pollMs: 25 }).then(null, function () {}); return 1;"); await K.until(P, '__left().start === 1'); await K.ev(P, 'deepReadEnd(); __y1.bgHold.release(); __y1.bgHold = null; return 1;'); await P.wait(1500); return (await K.left(P)).start; };
  check('X BROKEN an owner that is never handed the run is caught', [await endedPage(), await K.broken(P, 'deepReadBegin', 'H.run = run;', '', async () => (await endedPage()) > 1)], [1, true]);
  const halt = async () => { await K.clear(P, A); await K.ev(P, '__y1.hold(); return 1;'); await K.talk(P, T); await K.until(P, '__left().start === 1'); await K.ev(P, 'talkHalt(getCurrentUser().uid); __y1.bgHold.release(); __y1.bgHold = null; return 1;'); await P.wait(1500); return [(await K.left(P)).start, await K.kept(P), await K.v(P, '[deepReadOwn, talkRead, __wl.live]'), await K.v(P, "(function () { var s = String(deleteAccount), a = s.indexOf('talkHalt(uid)'); return a > 0 && a < s.indexOf(\"phase('cloud')\"); })()")]; };
  check('X a deletion ends the read before the cloud is cleared, so nothing is written back', await halt(), [1, 0, [null, null, 0], true]);
  // the read is not tied to the page
  const away = async () => { await K.clear(P, A); await K.ev(P, '__y1.hold(); return 1;'); await K.talk(P, T); await K.until(P, '__left().start === 1'); await K.go(P, '#books'); await K.ev(P, 'if (__y1.bgHold) { __y1.bgHold.release(); __y1.bgHold = null; } return 1;'); await K.until(P, 'lensOffersDoc(getCurrentUser().uid).readings.length === 1', 9000); return K.kept(P); };
  check('X BROKEN a read tied to the page is caught', [await away(), await K.broken(P, 'talkLeave', 'talkRoom = null;', 'talkRoom = null; if (talkRead) { talkRead = null; deepReadEnd(); }', away)], [1, 0]);
  // a phone that cannot store at all: not begun, and nothing says it was
  const refuse = async () => { await K.clear(P, A); await K.ev(P, "window.__sv = window.__sv || sv; window.sv = function (k, v) { return k.indexOf('praxis_talk_') === 0 ? false : __sv(k, v); }; return 1;"); const r = await K.begin(P); const d = await K.toDoor(P); await K.ev(P, 'window.sv = __sv; return 1;'); return [r, d[0], await K.hash(P)]; };
  check('X a phone that cannot store when the talk begins: not begun, and the door is the first one', await refuse(), ['no room', 'Talk with Yumi', '#lenses']);
  check('X BROKEN a draft held after that is caught', (await K.broken(P, 'talkBegin', 'talkDrop(uid);', '', refuse))[1], 'Pick up where you left off');
  const ask = async () => { await K.clear(P, A); await K.toDoor(P); await K.go(P, '#home'); await K.ev(P, "__quick = 0; lxSkyGo('ask', getCurrentUser().uid); return 1;"); await P.wait(200); return [await K.hash(P), await K.v(P, '__quick')]; };
  check('X Home\'s "Ask Yumi": the door on Lenses, no quick read', await ask(), ['#lenses', 0]);
  const two = async () => { await K.clear(P, A); return K.ev(P, "__y1.hold(); var o = { onProgress: function () {}, onGone: function () {}, pollMs: 25 }, a = [0, 1, 2].map(function (i) { return { q: DEEP_READ_QUESTIONS[i], text: 'words', how: 'typed' }; }), p = deepReadBegin('talk', a, o), q = deepReadBegin('page', a, o); p.then(null, function () {}); if (q) { q.then(null, function () {}); } return [!!p, q === null];"); };
  check('X a second read is refused while one is going', await two(), [true, true]);
  check('X BROKEN two owners at once is caught', await K.broken(P, 'deepReadBegin', 'if (deepReadOwn) { return null; }', '', two), [true, false]);
  await K.clear(P, A);

  await stage('Z', 'no page errors');
  check('Z no page errors on any device', rig.devs.map((d) => d.name + ': ' + d.errors.length), rig.devs.map((d) => d.name + ': 0'));
});
