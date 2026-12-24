// Praxis rig -- suite y4-sayback: HER LINE BACK (Y4a, v3.364; docs/checkpoints/y4-conversation.md).
//   L  a clean line is shown; each forbidden shape, a refusal, a failure and silence show the written line
//   T  a line that comes too late for its place: gone on, gone back, left, another account
//   C  a line with a code in it is shown without it; what this cannot catch, printed as a known limit
// Run: powershell -NoProfile -ExecutionPolicy Bypass -File tools/rig/run.ps1 -Suite y4-sayback -Tree . -Label HEAD -Out <log>
// Rig code, not app code: the app's ES3 rule does not bind it.
'use strict';

rigSuite(async function () {
  (0, eval)(await (await fetch('/__rig/fixtures/y4/talk-kit.js', { cache: 'no-store' })).text());
  const K = await TalkKit(), A = 'say-reader', B = 'say-other';
  const FIXED = 'Thank you. I’ll keep that beside me while I read.';
  const TEXT = 'I read because I want to know how other people have carried their days.';
  const P = await K.open(rig.device('phone'), A, A + ',' + B);
  await K.ev(P, "__y1.scriptSay = 1; window.__caps = []; new MutationObserver(function () { var c = document.querySelector('.tk-cap'); if (c && __caps[__caps.length - 1] !== c.textContent) { __caps.push(c.textContent); } }).observe(document.getElementById('app'), { childList: true, subtree: true, characterData: true }); return 1;");
  // the first answer sent with her reply set to s; what the room showed after the reader's own words
  const shown = async (s, more) => {
    await K.clear(P, A); await K.ev(P, 'window.__say = function () { return ' + J(typeof s === 'string' ? { text: s } : s) + '; }; ' + (more || '') + ' return 1;');
    const r = await K.begin(P); if (r !== 'ok') { return r; }
    await K.ev(P, '__caps.length = 0; return 1;'); await K.answer(P, 0, TEXT);
    await K.until(P, "document.querySelector('.tk-cap').textContent === " + J(K.Q[1]), 9000);
    return K.v(P, '__caps.filter(function (c) { return c !== ' + J(TEXT) + ' && DEEP_READ_QUESTIONS.indexOf(c) === -1; })');
  };

  await stage('L', 'what may be shown');
  const OK = 'Carrying a day is slow work, and your books know a good deal about it.';
  check('L a clean line, "your books" in it, is shown', await shown(OK), [OK]);
  const claim = await K.v(P, "(function () { var t = ['A reader who always comes back.', 'The kind of reader who waits.', 'You are someone who waits.', 'You tend to linger.'], i; for (i = 0; i < t.length; i++) { if (lensVoiceHit(t[i], false)) { return t[i]; } } return ''; })()");
  check('L a reader-claim phrase to try is in the app\'s own list', !!claim, true);
  const BAD = [['a "you" word', 'I hear how much you carry.'], ['a "your" that is not the books', 'Carrying your days is slow work.'], ['a "you\'re"', 'It sounds as if you’re carrying a lot.'], ['two lines', 'One line.\nAnother line.'],
    ['over 160 characters', 'Days are carried ' + 'slowly and '.repeat(16) + 'well.'], ['a quotation mark', 'The word “carried” does a lot of work here.'], ['nothing', '   '], ['a reader-claim phrase', claim], ['a cut-off reply', { text: 'Carrying a day is', stop: 'max_tokens' }], ['a failure', { http: 500 }]];
  for (const b of BAD) { check('L ' + b[0] + ': the written line instead', await shown(b[1]), [FIXED]); }
  check('L silence: the written line after its limit, and the talk goes on', await K.ev(P, 'window.__tl = TALK_SAY_LIMIT; TALK_SAY_LIMIT = 700; return 1;').then(() => shown(OK, 'window.__pf = window.__pf || aiProxyFetch; aiProxyFetch = function () { return new Promise(function () {}); };')), [FIXED]);
  await K.ev(P, 'aiProxyFetch = window.__pf || aiProxyFetch; if (window.__tl) { TALK_SAY_LIMIT = window.__tl; } return 1;');
  check('L BROKEN the "you" rule removed is caught', await K.broken(P, 'talkSayWhy', "return 'a \"you\" word';", "return '';", () => shown(BAD[0][1])), [BAD[0][1]]);
  check('L BROKEN a wait without a limit is caught', await K.broken(P, 'talkSayBack', '_yumiWithTimeout(p, TALK_SAY_LIMIT)', 'p', async () => { await K.clear(P, A); await K.begin(P); await K.ev(P, 'window.__pf = aiProxyFetch; TALK_SAY_LIMIT = 700; aiProxyFetch = function () { return new Promise(function () {}); }; return 1;'); await K.answer(P, 0, TEXT); await P.wait(2500); const c = await K.cap(P); await K.ev(P, 'aiProxyFetch = __pf; TALK_SAY_LIMIT = __tl; return 1;'); return c; }), TEXT);

  await stage('T', 'a line that comes too late');
  const slow = async () => { await K.clear(P, A); await K.ev(P, "window.__pf = aiProxyFetch; aiProxyFetch = function () { return new Promise(function (res) { window.__let = function () { res({ content: [{ type: 'text', text: 'A LATE LINE about days.' }], stop_reason: 'end_turn' }); }; }); }; return 1;"); await K.begin(P); await K.answer(P, 0, TEXT); };
  const let_ = async () => { await K.ev(P, '__caps.length = 0; aiProxyFetch = __pf; __let(); return 1;'); await P.wait(800); return K.v(P, "__caps.indexOf('A LATE LINE about days.')"); };
  await slow(); await K.press(P, 'Question 2', '.tk-dash');
  check('T gone on to the next question: the late line is dropped, the question stands', [await let_(), await K.cap(P)], [-1, K.Q[1]]);
  await slow(); await K.press(P, 'End the conversation', '.tk-room'); await K.go(P, '#lenses');
  check('T left the room: dropped, still on Lenses', [await let_(), await K.hash(P)], [-1, '#lenses']);
  await slow(); await K.ev(P, '__y1.clientUid = ' + J(B) + '; __rigSignIn(' + J(B) + '); return 1;'); await K.long(P, 'getCurrentUser() && getCurrentUser().uid === ' + J(B) + ' && ' + K.LATCHES, 20000); await P.wait(300);
  check('T another account signed in: dropped', [await let_(), await K.draft(P)], [-1, null]);
  await K.ev(P, '__y1.clientUid = ' + J(A) + '; __rigSignIn(' + J(A) + '); return 1;'); await K.long(P, 'getCurrentUser() && getCurrentUser().uid === ' + J(A) + ' && ' + K.LATCHES, 20000); await P.wait(300);

  await stage('C', 'codes, and the known limit');
  const code = 'Days like that sit near book 12 and a1.2 on the shelf.';
  const freed = await K.v(P, 'lensCodeFree(' + J(code) + ')');
  check('C a code in her line never shows', [freed !== code, await shown(code)], [true, [freed]]);
  check('C BROKEN lensCodeFree removed is caught', await K.broken(P, 'talkSayBack', 'lensCodeFree(deepReadTrim(s))', 'deepReadTrim(s)', () => shown(code)), [code]);
  const claimNo = 'Someone this tired needs gentler books.';
  print('  KNOWN LIMIT a claim made without a "you" word is shown: ' + J(await shown(claimNo)));

  await stage('Z', 'no page errors');
  check('Z no page errors on any device', rig.devs.map((d) => d.name + ': ' + d.errors.length), rig.devs.map((d) => d.name + ': 0'));
});
