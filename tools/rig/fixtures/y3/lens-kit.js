// Praxis rig -- lens-kit.js: what the lost-send build 2 suites (forgotten-*,
// card-title) share. Loaded into the DRIVER page by each suite; it holds no check. Every step works on an older tree too:
// a function this build added is called only where the tree has it, so the same rows can fail there.
// Rig code, not app code: the app's ES3 rule does not bind it.
window.LensKit = async function () {
  'use strict';
  (0, eval)(await (await fetch('/__rig/fixtures/library/library.js', { cache: 'no-store' })).text());   // PraxisLibrary
  const LIB = PraxisLibrary, K = { LIB: LIB, U: LIB.uid, V: 'forgot-second' }, late = {};
  const LATCHES = 'booksLoaded === true && themesLoaded === true && notebookLoaded === true && lensOffersLoaded === true';
  // K.late.<device> = a collection: that document reaches the device well after the others, so either can settle last
  K.late = late;
  const handle = rig.cloud.handle.bind(rig.cloud);
  rig.cloud.handle = function (dev, op, path, body) {
    const t = handle(dev, op, path, body);
    if (op !== 'get' || late[dev] !== path.split('/')[0]) { return t; }
    const o = JSON.parse(t); o.delay = 600; return J(o);
  };
  K.ev = async (d, js) => { try { return await d.ev('(async function () { ' + js + ' })()'); } catch (e) { return { threw: String(e.message || e).split('\n')[0] }; } };
  const IN = "(0, eval)(await (await fetch('/__rig/fixtures/y3/y3-fixtures.js', { cache: 'no-store' })).text()); __y3.seen();" +
    " window.__calls = []; YumiBrain.generateLensNames = YumiBrain.generateLensReading = YumiBrain.generateLenses = function () { __calls.push(1); return new Promise(function () {}); };" +
    " window.startCoverBackfill = function () {}; window.fetchAndApplyCover = function (i, s, cb) { if (cb) { setTimeout(cb, 5); } }; window.fetchAndApplyCoverByTitle = function (i, t, a, cb) { if (cb) { cb(null, null); } };" +
    " var s = document.getElementById('ij-skip'); if (s) { s.click(); } var p = document.querySelector('.intro-panel-wrap'); if (p) { p.remove(); } return 1;";
  K.size = async (d, w, h) => { d.frame.style.width = w + 'px'; d.frame.style.height = h + 'px'; await sleep(200); };
  K.ready = async (d) => { await d.waitFor(LATCHES, 40000); await d.ev(motion('on')); await K.ev(d, IN); await K.size(d, 390, 844); await d.wait(250); return d; };
  K.reload = async (d) => { d.close(); await d.open(600); await K.ready(d); await d.wait(700); return d; };
  K.shelf = async (d, uid) => {
    await d.sign_in(uid, 600); await d.waitFor(LATCHES, 40000);
    const l = await d.ev(LIB.LOAD);
    await K.ev(d, "setProfile(getCurrentUser().uid, { yumiYes: 'granted', onboardingSeen: true }); return 1;");
    await K.ready(d); await d.wait(900);
    return l;
  };
  K.offers = (uid) => rig.cloud.docs['userLensOffers/' + uid] || {};
  K.themes = (uid) => { const t = rig.cloud.docs['userThemes/' + uid] || {}; return t.userThemes || t.themes || {}; };
  K.newest = (uid) => { const r = K.offers(uid).readings || []; return r[r.length - 1] || { lenses: [] }; };
  K.marks = (uid) => K.newest(uid).lenses.slice(0, 5).map((l) => l.d ? l.d.st : '');
  K.stood = (uid) => Object.values(K.offers(uid).offers || {}).filter((o) => o.deep && o.deep.reading === K.newest(uid).id).map((o) => o.deep.i + o.state).sort();
  // a new reading on an otherwise empty list, here and in the cloud
  K.fresh = async (d, uid, opt) => {
    await K.ev(d, "var u = getCurrentUser().uid, o = lensOffersDoc(u), k, ks = Object.keys(state.userThemes); for (k = 0; k < ks.length; k++) { if (state.userThemes[ks[k]].userId === u && state.userThemes[ks[k]].deep) { letGoLens(ks[k]); } } " +
      "ks = Object.keys(o.offers); for (k = 0; k < ks.length; k++) { removeLensOffer(u, ks[k]); } o.readings = []; markLensOffersDirty(); saveState(); return 1;");
    await d.wait(300); const c = K.offers(uid); c.readings = []; c.offers = {};
    const r = await K.ev(d, 'return __y3.keep(' + (opt || '') + ');'); await d.wait(500); return r;
  };
  K.st = (d) => K.ev(d, "var u = getCurrentUser().uid, D = lensDeepCards(u); return D ? D.cards.map(function (c) { return lensDeepState(u, D.reading.id, c.i); }) : null;");
  // the newest reading's lenses decided by the app's own writers, each with this device's clock off by ms: 'open' = "Let her forget this"
  K.decide = (d, list) => K.ev(d, "var u = getCurrentUser().uid, r = lensDeepCards(u).reading.id, real = Date.now; try { " + list.map((p) =>
    "Date.now = function () { return real.call(Date) + (" + (p[2] || 0) + "); }; " + (p[1] === 'open'
      ? "if (typeof lensDeepForget === 'function') { lensDeepForget(u, 'loff_d_' + r + '_" + p[0] + "'); } else { removeLensOffer(u, 'loff_d_' + r + '_" + p[0] + "'); } "
      : 'lensDeepDecide(u, r, ' + p[0] + ', ' + J(p[1]) + '); ')).join('') + "} finally { Date.now = real; } return 1;");
  K.go = async (d, h) => { await K.ev(d, 'if (location.hash === ' + J(h) + ') { renderRoute(); } else { location.hash = ' + J(h) + '; } window.scrollTo(0, 0); return 1;'); await d.wait(300); };
  // pressed as a finger does: what is drawn at the button's centre is what is clicked
  const HIT = "function hit(b) { if (!b) { return 'none'; } b.scrollIntoView({ block: 'center' }); var r = b.getBoundingClientRect(), h = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); if (!(h === b || b.contains(h))) { return 'covered by ' + (h ? h.className : 'nothing'); } h.click(); return 'ok'; } ";
  K.press = (d, words) => K.ev(d, HIT + "var c = document.querySelector('.kit-card:not(.kit-going)') || document.getElementById('app'); return hit([].filter.call(c.querySelectorAll('button'), function (b) { return b.textContent === " + J(words) + "; })[0]);");
  K.toastUndo = (d) => K.ev(d, HIT + "var t = document.getElementById('lx-toast'); return t && t.classList.contains('is-show') ? hit(t.querySelector('.lx-toast-b')) : 'no toast';");
  K.toast = (d) => K.ev(d, "var t = document.getElementById('lx-toast'); return t && t.classList.contains('is-show') ? t.querySelector('.lx-toast-t').textContent : null;");
  K.cardUp = async (d) => { try { await d.waitFor("(function () { var c = document.querySelector('.kit-card:not(.kit-going)'); return !!c && c.getBoundingClientRect().top < innerHeight - 100; })()", 6000); await d.wait(120); return true; } catch (e) { return false; } };
  K.cardName = (d) => K.ev(d, "var h = document.querySelector('.kit-card:not(.kit-going) .dc-name h3'); return h ? h.textContent : null;");
  // the fold on the Lenses page, opened; its closing line; then the named lens forgotten by its own button
  K.fold = async (d) => { await K.go(d, '#lenses'); return K.ev(d, "lxFoldOpen = true; renderLensesPage(); var f = document.querySelector('.lx-fold'); return f ? f.textContent.indexOf('Forgetting lets her.') !== -1 : null;"); };
  K.forgetByHand = async (d, name) => { const line = await K.fold(d);
    const got = await K.ev(d, HIT + "var r = [].filter.call(document.querySelectorAll('.lx-fold .row'), function (x) { return x.textContent.indexOf(" + J(name) + ") !== -1; })[0]; return hit(r && r.querySelector('button'));");
    return [line, got]; };
  // what the Lenses page says now: [the ready card, "Nothing new from me"]
  K.says = async (d) => { await K.go(d, '#lenses'); return K.ev(d, "var a = document.getElementById('app'); return [!!a.querySelector('.dc-ready'), a.textContent.indexOf('Nothing new from me.') !== -1];"); };
  // a broken copy: one function's own text with one part changed; it stays until the next reload. Returns 'broken' or why not.
  K.breakIt = (d, fn, from, to) => K.ev(d, 'if (typeof window[' + J(fn) + "] !== 'function') { return 'no such function'; } var s = String(window[" + J(fn) + ']).replace(/\\r\\n/g, "\\n"), t = s.split(' + J(from) + '); if (t.length !== 2) { return "the part is there " + (t.length - 1) + " times"; } window[' + J(fn) + '] = (0, eval)("(" + t.join(' + J(to) + ') + ")"); return "broken";');
  K.NAMES = ['Whoever the story leaves out', 'The house that will not empty', 'Endings that stay open', 'Teaching as noticing', 'Slow on purpose'];
  return K;
};
