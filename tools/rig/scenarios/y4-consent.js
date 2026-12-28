// Praxis rig -- suite y4-consent: WHAT THE SHEET SAYS, AND WHAT GOES (Y4a, v3.364; docs/checkpoints/y4-conversation.md).
//   S  the sheet, word for word as approved, its numbers the shelf's own; Not now; Begin always shows it
//   B  the real request bodies: every kind of field on the sheet and no other; planted words that must never go; the texts exact
//   W  more to send than the sheet said: the sheet again before anything goes, by id; less: no second sheet
//   Y  the reader who shares no notes
// The shelf is the 144-book fixture with three notes on its books; a Journal note, an Inbox note and a private one are planted.
// Run: powershell -NoProfile -ExecutionPolicy Bypass -File tools/rig/run.ps1 -Suite y4-consent -Tree . -Label HEAD -Out <log>
// Rig code, not app code: the app's ES3 rule does not bind it.
'use strict';

rigSuite(async function () {
  (0, eval)(await (await fetch('/__rig/fixtures/y4/talk-kit.js', { cache: 'no-store' })).text());
  const K = await TalkKit(), A = 'consent-reader';
  const T = ['I want to be surprised, mostly, by teh quiet ones.  ', 'That forgiveness isn’t weakness.\n\nmy dad never forgave anyone', '  I’m a nurse on nights and I read on my breaks'];
  const SHEET = (books, notes) => ['Before Yumi reads.', 'Yumi runs on Claude, an AI made by Anthropic. This is what goes there.',
    'Your books', 'All ' + books + ': title, author, category, description, reading status, the date you added each, which moved you, and how many notes each has.',
    'Your notes', notes ? 'The ' + notes + ' on your books that aren’t marked private, in full. Not your Journal, not your Inbox.' : 'None.',
    'What you say to Yumi', 'Each answer when you send it, and all three with your shelf.',
    'Also the names of your lenses, the ones you set aside or turned down too, and the values you chose. Once sent, it can’t be called back. Your answers are saved with the reading on your account.',
    'Yes, read my shelf', 'Not now'];
  const P = await K.open(rig.device('phone'), A, A);
  await K.ev(P, "captureNote('journal', 'SENTINEL-JOURNAL a page of the journal', null, [], true); captureNote('marginalia', 'SENTINEL-INBOX a note on no book', null, [], true); captureNote('marginalia', 'SENTINEL-PRIVATE a private margin note', 'bk_y2b_7', [], true); var p = state.notebookEntries[nbJustSavedId]; p.isPrivate = true; window.__priv = nbJustSavedId; setProfile(getCurrentUser().uid, { displayName: 'SENTINEL-NAME Reader', bio: 'SENTINEL-BIO' }); markNotebookDirty(); saveState(); return 1;");
  await P.wait(400);
  const NOTES = await K.v(P, 'deepReadGather(getCurrentUser().uid).notes.length');
  check('S the fixture: 144 books; three notes would go, the Journal, Inbox and private ones not', [await K.v(P, 'state.userBooks[getCurrentUser().uid].bookIds.length'), NOTES], [144, 3]);
  const sheet = async () => { await K.toDoor(P); const a = await K.press(P, 'Begin', '.tk-door'); await K.sheetUp(P); await P.wait(250); return [a, (await K.sheet(P))]; };
  const words = (l) => (Array.isArray(l) ? l.filter((s) => s !== '×' && s !== 'Close' && s !== 'Done') : l);

  await stage('S', 'the sheet');
  await K.clear(P, A);
  const s1 = await sheet();
  check('S Begin shows the sheet, word for word, with this shelf\'s own numbers', [s1[0], words(s1[1])], ['ok', SHEET(144, 3)]);
  check('S nothing has left the device but the listing question', await K.left(P), { ask: 1, start: 0, say: 0, other: 0 });
  check('S Not now: Lenses, the door as it was, nothing saved, nothing sent', [await K.press(P, 'Not now'), await K.until(P, "!document.querySelector('.kit-card')"), await K.hash(P), (await K.door(P))[0], await K.draft(P), (await K.left(P)).start], ['ok', true, '#lenses', 'Talk with Yumi', null, 0]);
  check('S BROKEN a Begin that skips the sheet is caught', await K.broken(P, 'talkBegin', 'talkSheet(uid, from, function (ids) {', '(function (a, b, yes) { yes(talkIds(deepReadGather(uid))); })(uid, from, function (ids) {', async () => { await sheet(); return (await K.sheet(P)) === 'no sheet'; }), true);

  await stage('B', 'what goes');
  await K.clear(P, A);
  const read = async () => { const t = await K.talk(P, T); return [t, await K.until(P, "location.hash === '#lenses/sky'", 30000)]; };
  check('B the talk is had and the read is kept', await read(), ['ok', true]);
  // every body that left the device, and every label a line of it carries, against what the sheet names
  const bodies = () => K.v(P, "__y1.clientCalls.filter(function (c) { return !c.praxis_deep_read || c.praxis_deep_read.op === 'start' || c.praxis_deep_read.op === 'pickup'; }).map(function (c) { return JSON.stringify(c); }).concat(__y1.anthropicCalls.map(function (c) { return JSON.stringify(c.body); }))");
  const all = await bodies();
  const planted = ['SENTINEL-JOURNAL', 'SENTINEL-INBOX', 'SENTINEL-PRIVATE', 'SENTINEL-NAME', 'SENTINEL-BIO', '@rig.test'];
  check('B the Journal, the Inbox, the private note, the name, the bio and the address are in no body', planted.map((s) => all.filter((b) => b.indexOf(s) !== -1).length), planted.map(() => 0));
  const labels = () => K.v(P, "(function () { var c = __y1.anthropicCalls.filter(function (x) { return x.body.system === DEEP_READ_STEP1; })[0], o = {}; if (!c) { return 'no step 1'; } c.body.messages[0].content.split('\\n').forEach(function (l) { if (/^\\d+\\. /.test(l)) { l.replace(/\"(?:[^\"\\\\]|\\\\.)*\"/g, '').replace(/\\| ([a-z ]+):/g, function (m, k) { o[k] = 1; }); } }); return Object.keys(o).sort(); })()");
  const ALLOWED = ['added', 'description', 'moved me', 'notes', 'status'];
  check('B a book\'s line in step 1 carries the sheet\'s fields and no other', await labels(), ALLOWED);
  check('B the three texts go exactly: each alone when sent, and all three with the shelf', await K.v(P, "[__y1.clientCalls.filter(function (c) { return c.system === (typeof TALK_SAY_SYSTEM === 'string' ? TALK_SAY_SYSTEM : 0); }).map(function (c) { return c.messages[0].content.split('Their answer:\\n')[1]; }), lensOffersDoc(getCurrentUser().uid).readings[0].answers.map(function (a) { return a.text; })]"), [T, T]);
  check('B her line gets the one question and the one answer, and nothing of the shelf', await K.v(P, "__y1.clientCalls.filter(function (c) { return c.system === (typeof TALK_SAY_SYSTEM === 'string' ? TALK_SAY_SYSTEM : 0); }).map(function (c, i) { return Object.keys(c).sort().join() + ' ' + (c.messages.length === 1 && c.messages[0].content === 'Your question: ' + DEEP_READ_QUESTIONS[i] + '\\n\\nTheir answer:\\n' + " + J(T) + "[i]); })"), T.map(() => 'max_tokens,messages,model,system true'));
  await K.clear(P, A);
  check('B BROKEN one field more than the sheet names is caught', await K.broken(P, 'deepReadStep1Message', "' | notes: ' + b.notes", "' | notes: ' + b.notes + ' | shelf: ' + b.id", async () => { await read(); return J(await labels()) !== J(ALLOWED); }), true);

  await stage('W', 'more than the sheet said');
  // Y4b: she starts at Begin, so this can only be while nothing at all has gone (here the look at the cloud fails until the last answer)
  const later = async (js) => { await K.clear(P, A); fail_user_reads(rig, 'phone', true, ['userLensOffers']); await K.begin(P); await K.answer(P, 0, T[0]); await K.answer(P, 1, T[1]); fail_user_reads(rig, 'phone', false); await K.ev(P, js + ' return 1;'); await K.answer(P, 2, T[2]); const up = await K.until(P, "document.querySelector('.kit-card.tk-sheet') || __left().start > 0", 8000); await P.wait(300); return [up, words(await K.sheet(P)), (await K.left(P)).start]; };
  const ADD = (n) => "var u = getCurrentUser().uid, b = JSON.parse(JSON.stringify(state.books.bk_y2b_3)); b.id = 'bk_new_" + n + "'; b.title = 'A New Book " + n + "'; state.books[b.id] = b; state.userBooks[u].bookIds.push(b.id); saveState();";
  check('W a book added during the talk: the sheet again with the new number, before anything goes', await later(ADD(1)), [true, SHEET(145, 3), 0]);
  check('W Not now there: nothing goes, the answers are ready on Lenses', [await K.press(P, 'Not now'), await K.until(P, "location.hash === '#lenses' && document.querySelector('.tk-door')"), (await K.door(P))[0], (await K.left(P)).start], ['ok', true, 'Your answers are ready', 0]);
  check('W Start the reading asks again; the yes there reads', [await K.until(P, "!document.querySelector('.kit-card')"), await K.press(P, 'Start the reading', '.tk-door'), await K.sheetUp(P), (await P.wait(300), await K.press(P, 'Yes, read my shelf')), await K.until(P, "location.hash === '#lenses/sky'", 30000)], [true, 'ok', true, 'ok', true]);
  check('W one book taken away and one added: the same number, and still asked', (await later(ADD(2) + " state.userBooks[u].bookIds.splice(20, 1); saveState();")).slice(1), [SHEET(145, 3), 0]);
  check('W a private note opened to Yumi: asked again, four notes', (await later("var p = state.notebookEntries[__priv]; p.isPrivate = false; saveState();")).slice(1), [SHEET(145, 4), 0]);
  await K.ev(P, 'var p = state.notebookEntries[__priv]; p.isPrivate = true; saveState(); return 1;');
  check('W a book taken away: no second sheet, it reads (nine starts)', (await later("var u = getCurrentUser().uid; state.userBooks[u].bookIds.splice(30, 1); saveState();")).slice(1), ['no sheet', 9]);
  check('W BROKEN no comparison at the start is caught', await K.broken(P, 'talkGo', 'talkWider(D, talkIds(deepReadGather(uid)))', 'false', async () => (await later(ADD(3)))[2] > 0), true);
  check('W BROKEN a comparison by number alone is caught', await K.broken(P, 'talkWider', 'return more(D.books, now.books) || more(D.notes, now.notes);', 'return now.books.length > D.books.length || now.notes.length > D.notes.length;', async () => (await later(ADD(4) + ' state.userBooks[u].bookIds.splice(40, 1); saveState();'))[2] > 0), true);

  // Y4b, ruled 25 Dec: once her first step has gone, what is added is left out of this reading, and nobody is asked
  await K.clear(P, A);
  const added = async () => { await K.clear(P, A); await K.begin(P); await K.until(P, '__left().start === 1', 8000); await K.answer(P, 0, T[0]); await K.answer(P, 1, T[1]); await K.ev(P, ADD(9) + " state.books.bk_new_9.title = 'SENTINEL-ADDED'; var p = state.notebookEntries[__priv]; p.isPrivate = false; saveState(); return 1;"); await K.answer(P, 2, T[2]); const k = await K.until(P, "location.hash === '#lenses/sky'", 30000), b = await bodies(); const r = [k, await K.sheet(P), ['SENTINEL-ADDED', 'SENTINEL-PRIVATE'].map((s) => b.filter((x) => x.indexOf(s) !== -1).length), await K.v(P, "(function () { var r = lensOffersDoc(getCurrentUser().uid).readings[0]; return r ? r.books.filter(function (x) { return x.id === 'bk_new_9'; }).length : 'no reading'; })()")];
    await K.ev(P, "var u = getCurrentUser().uid, b = state.userBooks[u].bookIds, i = b.indexOf('bk_new_9'); if (i !== -1) { b.splice(i, 1); } delete state.books.bk_new_9; var p = state.notebookEntries[__priv]; p.isPrivate = true; saveState(); return 1;"); return r; };
  check('W a book added and a note opened after she began: no sheet, left out of every body and of the reading', await added(), [true, 'no sheet', [0, 0], 0]);

  await stage('Y', 'reads-along off');
  await K.clear(P, A);
  const off = await K.ev(P, "var u = getCurrentUser().uid; window.__ra = getProfile(u).yumiReadsAlong; setProfile(u, { yumiReadsAlong: false }); return deepReadGather(u).notes.length;");
  const s2 = await sheet();
  check('Y no note would go, and the sheet says "None."', [off, words(s2[1]).slice(4, 6)], [0, ['Your notes', 'None.']]);
  await K.press(P, 'Not now');

  await stage('Z', 'no page errors');
  check('Z no page errors on any device', rig.devs.map((d) => d.name + ': ' + d.errors.length), rig.devs.map((d) => d.name + ': 0'));
});
