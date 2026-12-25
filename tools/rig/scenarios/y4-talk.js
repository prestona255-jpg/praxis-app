// Praxis rig -- suite y4-talk: THE CONVERSATION (Y4a, v3.364; docs/checkpoints/y4-conversation.md).
// The door, the room, the three answers and the draft. The read and its endings: y4-read. Its sheet and what leaves the device: y4-consent.
// Her line back: y4-sayback. The shared steps: tools/rig/fixtures/y4/talk-kit.js.
//   D  who gets the door, its words, what is not drawn under it, and the quick read held back
//   R  the room: one question at a time, the exact text kept, the nudge once, back by a dash, Skip, End
//   N  a redraw while typing: the same field, the same cursor, still focused
//   K  the draft: a reload, another account, a sign-out
//   V  what is on the screen at 390 and 320, in both moods, and with the keyboard up
// Run: powershell -NoProfile -ExecutionPolicy Bypass -File tools/rig/run.ps1 -Suite y4-talk -Tree . -Label HEAD -Out <log>
// Rig code, not app code: the app's ES3 rule does not bind it.
'use strict';

rigSuite(async function () {
  (0, eval)(await (await fetch('/__rig/fixtures/y4/talk-kit.js', { cache: 'no-store' })).text());
  const K = await TalkKit(), A = 'talk-reader', B = 'talk-other', C = 'talk-unlisted', LIST = A + ',' + B;
  const DOOR = ['Talk with Yumi', 'Three questions about you. Then I read your whole shelf, and your lenses arrive in the sky, one at a time.', 'Begin', 'Skip the questions'];
  const T = ['I want to be surprised. Mostly I look for teh feeling that someone thought my thoughts first!  ',
    'That forgiveness isn’t weakness.\n\nmy dad never forgave anyone, and it cost him a lot \u{1F60A}', '  I’m a nurse on nights\nI read on my breaks... mostly poetry lol'];
  const P = await K.open(rig.device('phone'), A, LIST);

  await stage('D', 'the door');
  check('D the door, word for word as approved', await K.toDoor(P), DOOR);
  check('D under it: no "Ask Yumi again", no "Nothing new from me", no automatic quick read', await K.v(P, "[document.getElementById('app').textContent.indexOf('Ask Yumi again'), document.getElementById('app').textContent.indexOf('Nothing new'), __quick]"), [-1, -1, 0]);
  check('D the builder\'s note at the foot of Lenses is gone', await K.v(P, "document.getElementById('app').textContent.indexOf('Day Three') "), -1);
  await K.go(P, '#home'); await P.wait(400);
  check('D Home starts no quick read for a reader with the door', await K.v(P, '[__quick, talkFor(getCurrentUser().uid)]'), [0, 'yes']);
  await K.toDoor(P);
  check('D "Skip the questions" runs the quick read, and is then off', [await K.press(P, 'Skip the questions', '.tk-door'), await K.v(P, "[__quick, [].map.call(document.querySelectorAll('.tk-door button'), function (b) { return b.disabled; })]")], ['ok', [1, [false, true]]]);
  await K.clear(P, A);
  const ask = async (js) => { await K.ev(P, "location.hash = '#about'; talkList = { uid: '', st: '', at: 0, since: 0, timer: null }; lensOffersDoc(getCurrentUser().uid).lastReadAt = 0; lxGen = { uid: null }; __quick = 0; __reset(); " + js + ' return 1;'); await K.go(P, '#lenses'); await P.wait(500); return [await K.door(P), await K.v(P, 'talkList.st'), await K.v(P, '__quick')]; };
  check('D not on the list: today\'s page and its quick read, no door', await ask("__y1.env.PRAXIS_DEEP_READ_UIDS = 'someone';"), ['no door', 'no', 1]);
  check('D the server could not say: no door, today\'s page, and not remembered as no', await ask("__y1.env.PRAXIS_DEEP_READ_UIDS = " + J(LIST) + '; __y1.failPickups = 1;'), ['no door', 'failed', 1]);
  check('D asked again after a minute: the door', await (async () => { await K.ev(P, 'talkList.at -= 61000; renderLensesPage(); return 1;'); await P.wait(400); return K.door(P); })(), DOOR);
  await K.clear(P, A);
  check('D while the question is out: no door, no quick read, no "Ask Yumi again"', await (async () => { await K.ev(P, "talkList = { uid: '', st: '', at: 0, since: 0, timer: null }; window.__rq = aiProxyRequest; aiProxyRequest = function () { return new Promise(function () {}); }; return 1;"); await K.go(P, '#lenses'); await P.wait(300);
    const r = [await K.door(P), await K.v(P, "[__quick, document.getElementById('app').textContent.indexOf('Ask Yumi again')]")]; await K.ev(P, "aiProxyRequest = window.__rq; talkList = { uid: '', st: '', at: 0, since: 0, timer: null }; return 1;"); return r; })(), ['no door', [0, -1]]);
  check('D BROKEN the question\'s 403 read as listed is caught', await K.broken(P, 'talkAskListed', "? 'no' :", "? 'yes' :", async () => (await ask("__y1.env.PRAXIS_DEEP_READ_UIDS = 'someone';"))[0] === 'no door'), false);
  await K.ev(P, '__y1.env.PRAXIS_DEEP_READ_UIDS = ' + J(LIST) + "; talkList = { uid: '', st: '', at: 0, since: 0, timer: null }; return 1;"); await K.clear(P, A);
  check('D BROKEN the quick read not held is caught', await K.broken(P, 'talkHoldsQuick', "return talkFor(uid) !== '';", 'return false;', async () => { await K.toDoor(P); return K.v(P, '__quick'); }), 1);
  await K.clear(P, A);
  check('D before the lens document has loaded: held, no door', await (async () => { await K.ev(P, "window.__lo = lensOffersLoaded; lensOffersLoaded = false; return 1;"); await K.go(P, '#lenses'); const r = [await K.door(P), await K.v(P, '[__quick, talkFor(getCurrentUser().uid)]')]; await K.ev(P, 'lensOffersLoaded = window.__lo; return 1;'); return r; })(), ['no door', [0, 'wait']]);
  await K.toDoor(P);
  check('D under ten books, one line more; under five, no door', await K.ev(P, "var u = getCurrentUser().uid, b = state.userBooks[u].bookIds, g = deepReadGather, r = []; deepReadGather = function (x) { var o = g(x); o.books = o.books.slice(0, 7); return o; }; r.push([].map.call(talkDoor(u, talkFor(u)).querySelectorAll('.tk-s'), function (e) { return e.textContent; })); deepReadGather = function (x) { var o = g(x); o.books = o.books.slice(0, 4); return o; }; r.push(talkFor(u)); deepReadGather = g; return r;"), [['I read best with ten or more books.'], '']);

  await stage('R', 'the room');
  await K.clear(P, A);
  check('R Begin, then the yes, opens the room', [await K.begin(P), await K.hash(P)], ['ok', '#lenses/talk']);
  check('R the first question, and End, Skip and Send (off while the field is empty)', [await K.cap(P), await K.buttons(P)], [K.Q[0], ['End the conversation', 'Skip', 'Send (off)']]);
  check('R spaces, dots and an emoji alone cannot be sent; a word in another script can', [await K.type(P, ' ... \u{1F60A} '), (await K.buttons(P))[2], await K.type(P, 'книги'), (await K.buttons(P))[2]], ['ok', 'Send (off)', 'ok', 'Send']);
  await K.type(P, 'To rest. ');
  check('R under eight words: one nudge, the words stay, the button reads "Send as is"', [await K.press(P, 'Send', '.tk-room'), await K.cap(P), await K.field(P), (await K.buttons(P))[2]], ['ok', 'Say a little more? Even one more sentence helps me read. Or send it as it is.', 'To rest. ', 'Send as is']);
  check('R the nudge sent nothing (the listing question came with the door; from Y4b her first step, the shelf alone, went at Begin)', (await K.until(P, '__left().start > 0', 5000), await K.left(P)), { ask: 1, start: 1, say: 0, other: 0 });
  check('R sent as it is: her line, then the second question', [await K.press(P, 'Send as is', '.tk-room'), await K.until(P, "document.querySelector('.tk-cap').textContent === 'Books are good company for a question like that.'", 4000), await K.until(P, "document.querySelector('.tk-cap').textContent === " + J(K.Q[1]), 4000)], ['ok', true, true]);
  check('R the text is kept exactly, with its last space', (await K.draft(P)).t, ['To rest. ', '', '']);
  await K.type(P, T[1]);
  check('R back to the first by its dash: its words are there; the second\'s are kept', [await K.press(P, 'Question 1, answered', '.tk-dash'), await K.cap(P), await K.field(P), (await K.draft(P)).t[1]], ['ok', K.Q[0], 'To rest. ', T[1]]);
  check('R changing a sent answer opens it again; the nudge is not said twice', [await K.type(P, 'To rest now. '), (await K.draft(P)).s, (await K.buttons(P))[2]], ['ok', ['', '', ''], 'Send as is']);
  check('R Send as is, and on to the second with its words', [await K.press(P, 'Send as is', '.tk-room'), await K.until(P, "document.querySelector('.tk-field') && document.querySelector('.tk-field').value === " + J(T[1]), 5000), (await K.draft(P)).s], ['ok', true, ['sent', '', '']]);
  check('R Skip keeps the typed words and goes on; a skipped question sends no words', [await K.press(P, 'Skip', '.tk-room'), await K.cap(P), (await K.draft(P)).t[1], await K.v(P, 'talkAnswers(talkDraft(getCurrentUser().uid)).map(function (a) { return a.text; })')], ['ok', K.Q[2], T[1], ['To rest now. ', '', '']]);
  await K.type(P, 'half a thou');
  check('R End: Lenses, "Pick up where you left off", sent: her two lines, her first step and the seven groups, and not the last step', [await K.press(P, 'End the conversation', '.tk-room'), await K.until(P, "location.hash === '#lenses' && document.querySelector('.tk-door')"), await K.door(P), await K.left(P)], ['ok', true, ['Pick up where you left off', '2 of 3 answered. Your answers so far are kept on this phone.', 'Continue'], { ask: 1, start: 8, say: 2, other: 0 }]);
  check('R Continue: the third question with the unsent words', [await K.press(P, 'Continue', '.tk-door'), await K.roomUp(P), await K.cap(P), await K.field(P)], ['ok', true, K.Q[2], 'half a thou']);
  check('R the hint under the third question', await K.v(P, "document.querySelector('.tk-hint').textContent"), 'Your words appear in your lenses exactly as you typed them.');
  check('R BROKEN a trimmed text is caught', await K.broken(P, 'talkAskQ', 'D.t[k] = ta.value;                              // exactly', 'D.t[k] = ta.value.trim(); // exactly', async () => { await K.ev(P, 'talkAskQ(talkRoom, 2); return 1;'); await K.type(P, T[2]); return (await K.draft(P)).t[2] === T[2]; }), false);
  check('R BROKEN a second nudge is caught', await K.broken(P, 'talkAskQ', 'short() && !D.nudged[k]', 'short()', async () => { await K.ev(P, 'talkAskQ(talkRoom, 2); return 1;'); await K.type(P, 'Two words'); await K.press(P, 'Send', '.tk-room'); await K.press(P, 'Send as is', '.tk-room'); return (await K.draft(P)).s[2]; }), '');

  await stage('N', 'a redraw while typing');
  await K.ev(P, "var D = talkDraft(getCurrentUser().uid); D.nudged[2] = false; talkSave(D); talkRoom.D = D; talkAskQ(talkRoom, 2); return 1;");
  const redraw = async () => { await K.type(P, 'I am still typing this'); return K.ev(P, "var f = document.querySelector('.tk-field'), blurs = 0; f.addEventListener('blur', function () { blurs++; }); f.setSelectionRange(5, 5); renderRoute(); lxRefresh(); lxAfterLensWrite(); renderLensesPage(); var g = document.querySelector('.tk-field'); return [g === f, document.activeElement === g, g ? g.selectionStart : -1, g ? g.value : '', blurs];"); };
  check('N renderRoute, lxRefresh and a lens write leave the field, its focus and its cursor alone', await redraw(), [true, true, 5, 'I am still typing this', 0]);
  check('N BROKEN a redraw that rebuilds the room is caught', (await K.broken(P, 'renderTalkRoom', 'if (R && host.contains(R.el)) {', 'if (false) {', redraw))[4] > 0, true);

  await stage('K', 'the draft');
  await K.type(P, T[2]);
  await K.reload(P, LIST);
  check('K after a reload the words are in the field as they were left', [await K.toDoor(P).then((x) => x[0]), await K.press(P, 'Continue', '.tk-door'), await K.roomUp(P), await K.field(P), (await K.draft(P)).t[0]], ['Pick up where you left off', 'ok', true, T[2], 'To rest now. ']);
  check('K a cold start on the room\'s own address: it waits for the shelf, then asks where it stopped', await (async () => { const h = await K.hash(P); await K.ev(P, 'setTimeout(function () { location.reload(); }, 30); return 1;'); await P.wait(1500); await K.setup(P, LIST); await K.long(P, K.LATCHES, 40000); return [h, await K.roomUp(P), await K.hash(P), await K.field(P)]; })(), ['#lenses/talk', true, '#lenses/talk', T[2]]);
  check('K the draft is under this account\'s own key, on this device only', [await K.v(P, "Object.keys(localStorage).filter(function (k) { return k.indexOf('praxis_talk') === 0; })"), J(rig.cloud.docs).indexOf('To rest now') === -1], [['praxis_talk_' + A], true]);
  check('K the account deletion\'s own list names it', await K.v(P, "accountLocalKeysFor(getCurrentUser().uid).indexOf('praxis_talk_' + getCurrentUser().uid) !== -1"), true);
  check('K another account in the room: Lenses, and none of the words', await (async () => { await K.ev(P, "__y1.clientUid = " + J(B) + '; __rigSignIn(' + J(B) + '); return 1;'); await K.long(P, "getCurrentUser() && getCurrentUser().uid === " + J(B) + ' && ' + K.LATCHES, 20000); await P.wait(600); return [await K.hash(P), await K.v(P, "document.body.innerHTML.indexOf('nurse on nights')"), await K.draft(P)]; })(), ['#lenses', -1, null]);
  check('K BROKEN a draft key without the account is caught', await K.broken(P, 'talkKey', "'praxis_talk_' + uid", "'praxis_talk_'", async () => { await K.ev(P, "localStorage.setItem('praxis_talk_', localStorage.getItem('praxis_talk_" + A + "')); return 1;"); const r = await K.v(P, "accountLocalKeysFor(getCurrentUser().uid).indexOf(talkKey(getCurrentUser().uid)) !== -1"); await K.ev(P, "localStorage.removeItem('praxis_talk_'); return 1;"); return r; }), false);
  await K.ev(P, "__y1.clientUid = " + J(A) + '; __rigSignIn(' + J(A) + '); return 1;'); await K.long(P, 'getCurrentUser() && getCurrentUser().uid === ' + J(A) + ' && ' + K.LATCHES, 20000); await P.wait(600);
  check('K signed back in: the words are still here', (await K.draft(P)).t[2], T[2]);
  check('K a malformed draft is no draft', await K.ev(P, "var k = 'praxis_talk_' + getCurrentUser().uid, was = localStorage.getItem(k), r; localStorage.setItem(k, JSON.stringify({ uid: getCurrentUser().uid, t: ['a'] })); r = talkDraft(getCurrentUser().uid); localStorage.setItem(k, was); return r;"), null);

  await stage('V', 'on the screen');
  await K.clear(P, A); check('V the room opens', await K.begin(P), 'ok');
  const seen = () => K.ev(P, "var o = [], W = innerWidth, H = innerHeight; document.querySelectorAll('.tk-cap, .tk-field, .tk-foot button').forEach(function (e) { var r = e.getBoundingClientRect(), n = e.getAttribute('aria-label') || e.textContent.slice(0, 12); if (r.width < 1 || r.top < 0 || r.left < 0 || r.right > W + .5 || r.bottom > H + .5) { o.push('off the screen: ' + n); } if (e.tagName === 'BUTTON' && (r.width < 44 || r.height < 44)) { o.push('small: ' + n); } var h = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); if (!(h && (h === e || e.contains(h) || h.contains(e)))) { o.push('covered: ' + n); } }); var c = document.querySelector('.tk-cap'); if (c.scrollHeight > c.clientHeight + 1) { o.push('the question is cut'); } var R = document.querySelector('.tk-room'); if (R.scrollHeight > R.clientHeight) { o.push('the room can slide by ' + (R.scrollHeight - R.clientHeight)); } if (document.querySelector('.tk-dash').getBoundingClientRect().top < 0) { o.push('the dashes are off the top'); } if (document.documentElement.scrollWidth > W) { o.push('sideways'); } ['tabbar', 'yumi-bloom'].forEach(function (i) { var e = document.getElementById(i); if (e && getComputedStyle(e).display !== 'none') { o.push(i + ' is drawn'); } }); return o;");
  for (const mood of ['day', 'night']) {
    for (const [w, h] of [[390, 844], [390, 664], [320, 568]]) {
      await K.ev(P, 'document.documentElement.setAttribute("data-mood", ' + J(mood) + '); return 1;'); await K.size(P, w, h);
      const out = [];
      for (let q = 0; q < 3; q++) { await K.ev(P, 'talkRoom.D.s = ["sent", "sent", ""]; talkAskQ(talkRoom, ' + q + '); return 1;'); out.push(await seen()); }
      check('V ' + mood + ' ' + w + 'x' + h + ': each question whole, the field and the three buttons on the screen, nothing over them', out, [[], [], []]);
    }
  }
  await K.size(P, 320, 568); await K.ev(P, 'talkAskQ(talkRoom, 1); return 1;'); const h0 = await K.v(P, "document.querySelector('.tk-field').offsetHeight"); await K.type(P, 'I believe that people can change, and I have paid for believing it more than once. '.repeat(6));
  check('V a long answer: the field grows, and at 320x568 everything is still on the screen', [(await K.v(P, "document.querySelector('.tk-field').offsetHeight")) > h0 + 40, await seen()], [true, []]);
  await K.size(P, 390, 844);
  const KB = (left) => K.ev(P, "var vv = window.visualViewport; Object.defineProperty(vv, 'height', { configurable: true, get: function () { return " + left + "; } }); vv.dispatchEvent(new Event('resize')); await new Promise(function (r) { setTimeout(r, 120); }); var c = document.querySelector('.tk-cap'), f = document.querySelector('.tk-field').getBoundingClientRect(), o = [Math.round(document.querySelector('.tk-room').getBoundingClientRect().height), [].every.call(document.querySelectorAll('.tk-foot button'), function (b) { var r = b.getBoundingClientRect(); return r.top >= f.bottom && r.bottom <= " + left + ".5; }), c.scrollHeight <= c.clientHeight + 1 && c.getBoundingClientRect().bottom <= f.top + 1 && c.getBoundingClientRect().top >= 0]; delete vv.height; vv.dispatchEvent(new Event('resize')); return o;");
  await K.size(P, 320, 568); const small = []; for (let q = 0; q < 3; q++) { await K.ev(P, 'talkRoom.D.t[' + q + '] = ""; talkAskQ(talkRoom, ' + q + '); return 1;'); small.push(await KB(300)); await P.wait(120); }
  check('V the smallest phone with its keyboard up (320 wide, 300 px left): each question whole, the field and the buttons in sight', small, [[300, true, true], [300, true, true], [300, true, true]]);
  await K.size(P, 390, 844);
  const kb = await K.ev(P, "var vv = window.visualViewport; Object.defineProperty(vv, 'height', { configurable: true, get: function () { return 500; } }); vv.dispatchEvent(new Event('resize')); await new Promise(function (r) { setTimeout(r, 120); }); var f = document.querySelector('.tk-foot').getBoundingClientRect(), r = document.querySelector('.tk-room').getBoundingClientRect(), c = document.querySelector('.tk-cap'); var o = [Math.round(r.height), f.bottom <= 500.5, c.scrollHeight <= c.clientHeight + 1, document.querySelector('.tk-light').getBoundingClientRect().height < 100]; delete vv.height; vv.dispatchEvent(new Event('resize')); await new Promise(function (r) { setTimeout(r, 120); }); o.push(Math.round(document.querySelector('.tk-room').getBoundingClientRect().height)); return o;");
  check('V the keyboard up (500 px left): the room fits above it, the question whole, the light small; and back', kb, [500, true, true, true, 844]);
  await K.go(P, '#home');
  check('V out of the room: the tab bar and the flower are back', await K.v(P, "[document.body.classList.contains('tk-on'), getComputedStyle(document.getElementById('tabbar')).display !== 'none']"), [false, true]);

  await stage('Z', 'no page errors');
  check('Z no page errors on any device', rig.devs.map((d) => d.name + ': ' + d.errors.length), rig.devs.map((d) => d.name + ': 0'));
});
