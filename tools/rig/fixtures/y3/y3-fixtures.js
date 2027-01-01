// Praxis rig -- Y3 fixtures, loaded into a device by suite y3 (and by phone-gate for its sky-room visit) AFTER the
// standard test library. A made-up deep reading of that shelf: six lenses written as step 3 would answer, put through the
// app's own check (deepReadCheckStep3) and kept by the app's own writer (deepReadKeep). No model is called.
//   lens 0  said, books 1 2 3 4 and book 1's double; two sentences; a note on book 1, and a note on none of its books
//   lens 1  from the books alone       lens 2  said (its sentence has a misspelling)       lens 3  said, three books
//   lens 4  said, two books (a suite takes one off the shelf to skip it)                    lens 5  the held one
// Rig code, not app code: the app's ES3 rule does not bind it.
(function () {
  'use strict';
  const Y = window.__y3 = {};
  const RS = String.fromCharCode(8217);
  const uid = () => getCurrentUser().uid;
  // as a reader types: a leading space, a misspelling, a curly quote, two line breaks, an emoji, a trailing space
  Y.answers = [
    ' I read to find out who teh story leaves out. Then I go looking for them!  ',
    'I don' + RS + 't trust a tidy ending.\n\nMy gran never finished a story either ' + String.fromCharCode(55357, 56842),
    'A room where students' + RS + ' brilliance is the starting point... that is what I am after. '
  ];
  Y.X = [
    'Each of these books hands the story to someone who was meant to stand at its edge. They do it without asking for permission, and the older story has to move over to make room. That is why they sit beside what you said about who gets left out. Read together, they treat the missing person as the one who knows the plot.',
    'You did not speak about this one; it comes from the books alone. All four keep returning to a house that will not stay empty. The rooms remember what the family will not say. Together they ask whether a place can hold a grief on behalf of the people in it.',
    'These books stop before the ending ties itself up. Each one leaves a door open on purpose, and trusts whoever is reading to stand in it. That is close to what you said about tidy endings. The idea they share is that a story can be finished without being closed.',
    'Every one of these begins from what a learner already knows. The teacher in them is mostly a listener. They sit beside your words on where brilliance starts. What they hold in common is that teaching is a way of noticing.',
    'Two books, one long argument about patience. Neither thinks waiting is the same as giving in. They sit beside your answer because both slow down where a tidier book would hurry. The idea is that time can be a method.',
    'These three share a map and disagree about north. Each draws the same coast and names it differently. You did not speak about places. The idea is that a map is a claim.'];
  const NAMES = ['Whoever the story leaves out', 'The house that will not empty', 'Endings that stay open', 'Teaching as noticing', 'Slow on purpose', 'Maps that argue'];
  const QS = ['Who is standing just outside the frame of your next book?', 'What does a house owe to the people who left it?', 'What would you lose if the last page explained itself?',
    'What did a student' + String.fromCharCode(39) + 's silence teach the teacher?', 'What are you willing to be slow about?', 'Who drew the map you started with?'];
  const TIES = ['These books put the missing person at the centre of the telling.', 'Four houses, each keeping what its family will not say.', 'Each book finishes without closing.',
    'These books begin from students' + RS + ' brilliance and work outwards.', 'Both books treat patience as a way of thinking.', 'One coast, three maps.'];
  // Y5a: two more lenses, so that a reading holds eight, three of them held: Y.keep({ change: __y3.three })
  Y.three = function (raw) {
    [['Rooms with one window', 'What does the window leave out?', 22], ['What the river keeps', 'What would you ask the river to give back?', 25]].forEach((h) => {
      const B = [h[2], h[2] + 1, h[2] + 2];
      raw.push({ name: h[0], source: 'books', said: [], notes: [], books: B, ideas: B.map((b) => ({ i: b, idea: 'what book ' + b + ' asks of the one who tells it' })), thin: [],
        tie: 'Three books, one long look.', x: 'You did not speak about this one; it comes from the books alone. Three books look at one thing for a long time. The idea is that staying put is a way of seeing.', q: h[1] });
    });
  };
  Y.notes = {};
  // a second record of a book the shelf holds (the shelf can hold one book twice), written as the library writes its own
  Y.double = function () {
    const u = uid(), id = 'bk_y3_double', a = state.books[state.userBooks[u].bookIds[0]];
    if (!state.books[id]) {
      state.books[id] = JSON.parse(JSON.stringify(a)); state.books[id].id = id; ensureBookFields(state.books[id]);
      state.userBooks[u].bookIds.push(id); markBookPending(u, id); markBooksDirty(); saveState();
    }
    return id;
  };
  Y.run = function (o) {
    o = o || {};
    const g = deepReadGather(uid()), run = { uid: uid(), t0: o.at || Date.now(), ms: 1000, g: g, known: {}, ideas: {}, calls: [], drops: [], linkedNotes: [], maxActive: 1,
      map: { groups: [], alone: [], movement: [], weight: [], open: [] } };
    g.books.forEach((b) => { run.known[b.n] = 'known'; run.ideas['n' + b.n] = 'what book ' + b.n + ' asks of the one who tells it'; });
    const dbl = g.byId['b:bk_y3_double'], B = [[1, 2, 3, 4].concat(dbl ? [dbl.n] : []), [5, 6, 7, 8], [9, 10, 11, 12, 13], [14, 15, 16], [17, 18], [19, 20, 21]];
    const thoughts = {}, notes = {};
    run.answers = Y.answers.map((t, i) => ({ q: DEEP_READ_QUESTIONS[i], text: t, how: 'typed' }));
    run.answers.forEach((a, i) => deepReadSplit(a.text, i + 1).forEach((p) => { thoughts[p.id] = p.text; }));
    Object.keys(Y.notes).forEach((k) => { notes[k] = 'x'; g.noteById[k] = { entryId: Y.notes[k] }; });
    const SAID = [['a1.1', 'a1.2'], [], ['a2.1'], ['a3.1'], ['a2.2'], ['a1.1']];
    const raw = NAMES.map((n, i) => ({ name: n, source: i === 1 ? 'books' : 'said', said: SAID[i], notes: i === 0 ? Object.keys(notes) : [], books: B[i],
      ideas: B[i].slice(0, 5).map((b) => ({ i: b, idea: run.ideas['n' + b] })), thin: [], tie: TIES[i], x: Y.X[i], q: QS[i] }));
    if (o.change) { o.change(raw); }
    g.against = [];
    const c = deepReadCheckStep3(JSON.stringify(raw), g, run, { thoughts: thoughts, notes: notes });
    run.lenses = c.lenses || []; run.drops = c.drops || [];
    return run;
  };
  Y.keep = function (o) {
    const run = Y.run(o), r = deepReadKeep(run);
    return { ok: r.ok, id: r.rec ? r.rec.id : r.line, lenses: run.lenses.length, drops: run.drops };
  };
  Y.seen = function () { ['lenses', 'home', 'profile', 'shelf', 'yumi', 'deepread', 'book', 'field'].forEach((k) => localStorage.setItem('praxis_intro_' + k, 'true')); };
})();
