// Praxis rig -- Y2b fixtures, loaded into a device by suite y2b AFTER server-sim.js and y1b-fixtures.js. A 144-book
// shelf written through the app's own writers (as y1b's), its notes through captureNote, and Yumi's fixture replies at
// the LENGTHS the instruction texts allow (group names, what a group asks, three movement sentences, two open questions,
// lenses at the 160 / 110-character caps), so the size of a kept reading is measured on realistic text. Nine lenses come
// back from step 3: eight are kept, five shown and three held.
// Rig code, not app code: the app's ES3 rule does not bind it.
(function () {
  'use strict';
  const FX = window.__fx;            // y1b's fixtures: reset, snapshot, bodies, the server hooks
  const Y = { ids: {}, cfg: {} };
  const DAY0 = Date.UTC(2025, 5, 1, 12, 0, 0);
  const N = 144;
  const pad = (s, n) => { let t = s; while (t.length < n) { t = t + ' and more words of the same kind'; } return t.slice(0, n).replace(/\s+$/, '') + '.'; };

  Y.seed = function () {
    const u = getCurrentUser().uid;
    ensureUser(u);
    for (let i = 0; i < N; i++) {
      const id = 'bk_y2b_' + i;
      state.books[id] = {
        id: id, title: 'A Sized Fixture Book Title Number ' + (i + 1), author: 'Fixture Author ' + (i % 41),
        isbn: '', addedAt: DAY0 + i * 86400000, status: ['read', 'reading', 'want'][i % 3], genre: '', coverUrl: null,
        description: (i % 4 === 0) ? '' : pad('A catalogue description of fixture book ' + (i + 1), 380), movedMe: (i % 9 === 0)
      };
      ensureBookFields(state.books[id]);
      state.userBooks[u].bookIds.push(id);
      markBookPending(u, id);
    }
    markBooksDirty();
    saveState();
    const note = (reg, body, key) => { captureNote(reg, body, key, [], true); return nbJustSavedId; };
    Y.ids.n1 = note('marginalia', 'A visible note on the first book, kept as written.', 'bk_y2b_0');
    Y.ids.n2 = note('question', 'A question on the second book?', 'bk_y2b_1');
    Y.ids.n3 = note('marginalia', 'A third note, on the fifth book.', 'bk_y2b_4');
    ['n1', 'n2', 'n3'].forEach((k, j) => { state.notebookEntries[Y.ids[k]].createdAt = DAY0 + j; state.notebookEntries[Y.ids[k]].updatedAt = DAY0 + j; });
    markNotebookDirty();
    saveState();
    return state.userBooks[u].bookIds.length;
  };

  function reply(obj, over) { return Object.assign({ text: (typeof obj === 'string') ? obj : JSON.stringify(obj), stop: 'end_turn', inTok: 30000, outTok: 6000 }, over || {}); }
  Y.step1 = function (user) {
    const n = (user.match(/^\d+\. /mg) || []).length;
    const books = []; for (let i = 1; i <= n; i++) { books.push({ i: i, know: (i % 3 === 0) ? 'thin' : 'known' }); }
    const groups = [];
    for (let k = 0; k < 7; k++) { const b = []; for (let i = k * 20 + 1; i <= Math.min(n - 4, k * 20 + 24); i++) { b.push(i); } groups.push({ id: 'g' + (k + 1), working_name: pad('Working name of group ' + (k + 1), 44), asks: pad('What the books of group ' + (k + 1) + ' ask together', 139), books: b }); }
    return reply({ books: books, groups: groups, alone: [141, 142, 143, 144], movement: [pad('The first movement sentence', 149), pad('The second movement sentence', 149), pad('The third movement sentence', 149)],
      weight: [1, 10, 19, 28], open: [pad('Which question does this shelf leave open', 118).replace(/\.$/, '?'), pad('Which other question is not taken up', 118).replace(/\.$/, '?')] }, { inTok: 41000, outTok: 8200 });
  };
  Y.lens = function (k, over) {
    const b = []; for (let i = 0; i < 14; i++) { b.push(((k * 11 + i * 7) % 140) + 1); }
    const uniq = b.filter((x, j) => b.indexOf(x) === j);
    return Object.assign({ name: 'Fixture lens number ' + k + ' of nine', source: (k === 5) ? 'books' : 'said', said: (k === 5) ? [] : ['a1.1', 'a3.2'], notes: [],
      books: uniq, ideas: [], thin: [], tie: pad('What the books of lens ' + k + ' do with what the reader said', 159),
      x: pad('The books of lens ' + k + ' start from one question', 198) + ' ' + pad('They answer it from different rooms', 198) + ' ' + pad('Together they keep it open', 198),   // Y3: x, 599 characters
      q: pad('What would lens ' + k + ' ask of a reader who opened it', 108).replace(/\.$/, '?') }, over || {});
  };
  Y.step3 = function (user) {
    const linked = FX.linked(user), ids = Object.keys(linked);
    const out = []; for (let k = 1; k <= 9; k++) { out.push(Y.lens(k, { notes: ids.slice(0, (k % 2) ? 1 : 0) })); }
    return reply(out, { inTok: 33000, outTok: 12000 });
  };
  Y.responder = function (b) {
    const sys = b.system, user = b.messages[0].content;
    if (sys === DEEP_READ_STEP1) { FX.calls.s1++; return Y.step1(user); }
    if (sys === DEEP_READ_STEP2) { FX.calls.s2++; return FX.step2(user); }
    if (sys === DEEP_READ_STEP3) { FX.calls.s3++; if (Y.cfg.s3bad) { return reply('not json at all'); } return Y.step3(user); }
    return reply({});
  };
  Y.reset = function (cfg) { FX.reset(); Y.cfg = cfg || {}; __y1.responder = Y.responder; };
  // The answers as a reader types them: a trailing space, two line breaks, a curly quote, a misspelling, an emoji.
  Y.answers = [
    'I want to be surprised. Mostly I look for teh feeling that someone thought my thoughts first!  ',
    'That forgiveness isn' + String.fromCharCode(8217) + 't weakness.\n\nmy dad never forgave anyone ' + String.fromCharCode(55357, 56842),
    '  I' + String.fromCharCode(8217) + 'm a nurse on nights\nI read on my breaks... mostly poetry lol'
  ];
  window.__y2b = Y;
})();
