// Praxis rig -- talk-kit.js: what the three y4 suites (y4-talk, y4-consent, y4-sayback) share. Loaded into the DRIVER page
// by each suite; it holds no check. The real app and the real Netlify function files run in the device (fixtures/y1/server-sim.js);
// Yumi's replies come from the y1b and y2b fixtures and, for her say-back, from __say in the device. No paid call is made.
// Every step works on a tree without js/talk.js too: a step it cannot do answers a word that says so, and the rows fail there.
// Rig code, not app code: the app's ES3 rule does not bind it.
window.TalkKit = async function () {
  'use strict';
  const K = {};
  K.ev = async (d, js) => { try { return await d.ev('(async function () { ' + js + ' })()'); } catch (e) { return { threw: String(e.message || e).split('\n')[0] }; } };
  K.v = (d, x) => K.ev(d, 'return ' + x + ';');
  K.none = false;   // true on a tree without js/talk.js: nothing there is worth a long wait, so the rows fail at once
  K.until = (d, x, ms) => d.waitFor(x, K.none ? 150 : (ms || 12000)).then(() => true, () => false);
  K.long = (d, x, ms) => d.waitFor(x, ms).then(() => true, () => false);
  K.size = async (d, w, h) => { d.frame.style.width = w + 'px'; d.frame.style.height = h + 'px'; await sleep(200); };
  K.LATCHES = 'booksLoaded === true && themesLoaded === true && notebookLoaded === true && lensOffersLoaded === true';
  // the pieces a device needs. listed: the server's own list. The shelf itself is seeded once per account, by K.shelf.
  const SETUP = (listed) => "var k = ['home','shelf','notebook','yumi','sees','memory','lenses','profile','about','field','search','book','deepread','note'], i; for (i = 0; i < k.length; i++) { localStorage.setItem('praxis_intro_' + k[i], 'true'); } " +
    "for (const f of ['y1/server-sim.js', 'y1/y1b-fixtures.js', 'y2b/y2b-fixtures.js']) { (0, eval)(await (await fetch('/__rig/fixtures/' + f, { cache: 'no-store' })).text()); } await __y1.init(); " +
    "__y1.env.PRAXIS_CLIENT_KEY = (typeof PRAXIS_CLIENT_KEY === 'string') ? PRAXIS_CLIENT_KEY : 'k'; __y1.env.PRAXIS_DEEP_READ_UIDS = " + J(listed) + "; __y2b.reset(); " +
    "window.__say = function () { return { text: 'Books are good company for a question like that.' }; }; window.__sayN = 0; " +
    "window.__reset = function (cfg) { __y2b.reset(cfg); var r = __y2b.responder; __y1.responder = function (b) { " +
    "  if (b.system === DEEP_READ_STEP1 || b.system === DEEP_READ_STEP2 || b.system === DEEP_READ_STEP3) { return r(b); } __sayN++; var s = __say(b); if (s.http) { return s; } " +
    "  return { ordinary: { id: 'm', content: [{ type: 'text', text: s.text }], stop_reason: s.stop || 'end_turn', usage: { input_tokens: 1, output_tokens: 1 } } }; }; __y1.clientCalls = []; __sayN = 0; }; __reset(); " +
    "window.__quick = 0; if (typeof talkList === 'undefined') { window.talkList = null; } YumiBrain.generateLensNames = YumiBrain.generateLensReading = YumiBrain.generateLenses = function () { __quick++; return new Promise(function () {}); }; " +
    "window.startCoverBackfill = function () {}; DEEP_READ_POLL_MS = 25; DEEP_READ_RESEND_MS = [40, 40, 40, 40]; if (typeof TALK_PACE === 'object') { TALK_PACE = { think: 60, say: 250, skip: 0 }; } " +
    "window.__vis = 'visible'; Object.defineProperty(document, 'visibilityState', { configurable: true, get: function () { return window.__vis; } }); " +
    "window.__wl = { req: 0, live: 0 }; Object.defineProperty(navigator, 'wakeLock', { configurable: true, value: { request: function () { __wl.req++; __wl.live++; var s = new EventTarget(); s.released = false; s.release = function () { if (!s.released) { s.released = true; __wl.live--; s.dispatchEvent(new Event('release')); } return Promise.resolve(); }; return Promise.resolve(s); } } }); " +
    // what left the device, by kind: the listing question, a deep-read start, her line, anything else
    "window.__left = function () { var o = { ask: 0, start: 0, say: 0, other: 0 }; __y1.clientCalls.forEach(function (c) { var p = c.praxis_deep_read; if (p) { if (p.op === 'start') { o.start++; } else if (p.op === 'pickup' && !__y1.job(p.job) && !window.__asked['j' + p.job]) { o.ask++; } } else if (typeof TALK_SAY_SYSTEM === 'string' && c.system === TALK_SAY_SYSTEM) { o.say++; } else { o.other++; } }); return o; }; window.__asked = {}; " +
    "__y1.clientUid = getCurrentUser() ? getCurrentUser().uid : ''; __y1.routeClient(true); var s = document.getElementById('ij-skip'); if (s) { s.click(); } var p = document.querySelector('.intro-panel-wrap'); if (p) { p.remove(); } return 1;";
  K.setup = async (d, listed) => { await d.ev(motion('on')); const r = await K.ev(d, SETUP(listed)); K.none = await d.ev("typeof talkFor !== 'function'"); return r; };
  // a device signed in as uid with the 144-book shelf and its three notes, the general yes given
  K.open = async (d, uid, listed) => {
    await d.open(600); await d.sign_in(uid, 500); await d.waitFor(K.LATCHES, 40000);
    await K.setup(d, listed);
    await K.ev(d, "var u = getCurrentUser().uid; setProfile(u, { yumiYes: 'granted', yumiYesAt: Date.now(), onboardingSeen: true }); if (!(state.userBooks[u] && state.userBooks[u].bookIds.length)) { __y2b.seed(); } return 1;");
    await K.size(d, 390, 844); await d.wait(700); return d;
  };
  K.reload = async (d, listed) => { d.close(); await d.open(300); await K.setup(d, listed); await d.waitFor(K.LATCHES, 40000); await K.size(d, 390, 844); await d.wait(300); };
  K.go = async (d, h) => { await K.ev(d, 'if (location.hash === ' + J(h) + ') { renderRoute(); } else { location.hash = ' + J(h) + '; } window.scrollTo(0, 0); return 1;'); await d.wait(150); };
  K.hash = (d) => K.v(d, 'location.hash');
  // everything a talk leaves, taken out: the read, the draft, the readings here and in the cloud
  K.clear = async (d, uid) => {
    await K.ev(d, "var s = document.getElementById('ij-skip'); if (s) { s.click(); } var p = document.querySelector('.intro-panel-wrap'); if (p) { p.remove(); } var u = getCurrentUser().uid; if (__y1.bgHold) { __y1.bgHold.release(); __y1.bgHold = null; } if (typeof deepReadEnd === 'function') { deepReadEnd(); } if (typeof deepReadStoreClear === 'function') { deepReadStoreClear(u); localStorage.removeItem('praxis_drop_' + u); } if (typeof talkRead !== 'undefined') { talkRead = null; talkDrop(u); } " +
      "for (var c = kitCards.length - 1; c >= 0; c--) { kitCards[c].close(true); } __y1.onStart = null; __y1.bgWait = null; __y1.bgWaiting = []; __y1.enforceAnswer = null; __y1.failPickups = 0; __reset(); location.hash = '#about'; lensOffersDoc(u).readings = []; markLensOffersDirty(); saveState(); return 1;");
    await d.wait(500); const c = rig.cloud.docs['userLensOffers/' + uid]; if (c) { c.readings = []; }
    await K.ev(d, 'var u = getCurrentUser().uid; lensOffersDoc(u).readings = []; lensOffersDoc(u).lastReadAt = 0; lxGen = { uid: null }; talkList = { uid: "", st: "", at: 0, since: 0, timer: null }; __quick = 0; return 1;');
  };
  K.door = (d) => K.v(d, "(function () { var c = document.querySelector('.tk-door'); return c ? [].map.call(c.querySelectorAll('h3, .tk-t, .tk-s, button'), function (e) { return e.textContent; }) : 'no door'; })()");
  K.toDoor = async (d) => { await K.go(d, '#lenses'); await K.until(d, "document.querySelector('.tk-door')", 6000); return K.door(d); };
  // pressed as a finger does: what is drawn at the button's centre is what is clicked
  K.press = (d, words, from) => K.ev(d, "var c = " + (from ? 'document.querySelector(' + J(from) + ')' : "(document.querySelector('.kit-card:not(.kit-going)') || document.getElementById('app'))") + ", b; if (!c) { return 'no ' + " + J(from || 'page') + "; } " +
    "b = [].filter.call(c.querySelectorAll('button'), function (x) { return x.textContent === " + J(words) + " || x.getAttribute('aria-label') === " + J(words) + "; })[0]; if (!b) { return 'none'; } if (b.disabled) { return 'disabled'; } b.scrollIntoView({ block: 'center' }); " +
    "var r = b.getBoundingClientRect(), h = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); if (!(h === b || b.contains(h))) { return 'covered by ' + (h ? h.className : 'nothing'); } b.click(); return 'ok';");
  K.sheetUp = (d) => K.until(d, "(function () { var c = document.querySelector('.kit-card.tk-sheet:not(.kit-going)'); return !!c && c.getBoundingClientRect().top < innerHeight - 100; })()", 5000);
  K.sheet = (d) => K.v(d, "(function () { var c = document.querySelector('.kit-card.tk-sheet:not(.kit-going)'); return c ? c.innerText.split('\\n').map(function (s) { return s.trim(); }).filter(Boolean) : 'no sheet'; })()");
  K.roomUp = (d) => K.until(d, "document.querySelector('.tk-room .tk-field') && !document.querySelector('.kit-card')", 6000);
  K.begin = async (d) => { await K.toDoor(d); const a = await K.press(d, 'Begin', '.tk-door'); if (a !== 'ok') { return a; } if (!(await K.sheetUp(d))) { return 'no sheet'; } await d.wait(250); const b = await K.press(d, 'Yes, read my shelf'); if (b !== 'ok') { return b; } return (await K.roomUp(d)) ? 'ok' : 'no room'; };
  K.cap = (d) => K.v(d, "(function () { var c = document.querySelector('.tk-cap'); return c ? c.textContent : 'no room'; })()");
  K.type = (d, t) => K.ev(d, "var f = document.querySelector('.tk-field'); if (!f) { return 'no field'; } f.focus(); f.value = " + J(t) + "; f.dispatchEvent(new Event('input')); return 'ok';");
  K.field = (d) => K.v(d, "(function () { var f = document.querySelector('.tk-field'); return f ? f.value : 'no field'; })()");
  K.draft = (d) => K.v(d, "(typeof talkDraft === 'function' ? talkDraft(getCurrentUser().uid) : { t: [], s: [] })");
  K.buttons = (d) => K.v(d, "[].map.call(document.querySelectorAll('.tk-foot button'), function (b) { return (b.getAttribute('aria-label') || b.textContent) + (b.disabled ? ' (off)' : ''); })");
  K.Q = ['Before we look at your shelf: what are you hoping to find when you open a book?', 'What is one thing you believe that the people around you find hard to accept?', 'Tell me about yourself. What you care about, what you do, anything you want me to know.'];
  // one answer sent; leaves when the next question, or the reading, is up
  K.answer = async (d, i, text) => {
    if (!(await K.until(d, "document.querySelector('.tk-field') && document.querySelector('.tk-cap').textContent === " + J(K.Q[i]), 8000))) { return 'question ' + (i + 1) + ' never came'; }
    await K.type(d, text); let r = await K.press(d, 'Send', '.tk-room'); if (r !== 'ok') { return r; }
    if (await K.v(d, "!!document.querySelector('.tk-field')")) { r = await K.press(d, 'Send as is', '.tk-room'); }
    return r;
  };
  K.talk = async (d, texts) => { let r = await K.begin(d); if (r !== 'ok') { return r; } for (let i = 0; i < 3; i++) { r = texts[i] === null ? ((await K.until(d, "document.querySelector('.tk-cap') && document.querySelector('.tk-cap').textContent === " + J(K.Q[i]), 8000)) ? await K.press(d, 'Skip', '.tk-room') : 'question ' + (i + 1) + ' never came') : await K.answer(d, i, texts[i]); if (r !== 'ok') { return r; } } return 'ok'; };
  K.kept = (d) => K.v(d, 'lensOffersDoc(getCurrentUser().uid).readings.length');
  K.left = (d) => K.v(d, '__left()');
  // a broken copy: one function's own text with one part changed, put in place, tried, and taken out again
  K.broken = async (d, fn, from, to, test) => {
    const ok = await K.ev(d, 'if (typeof window[' + J(fn) + '] !== "function") { return "no ' + fn + '"; } var s = String(window[' + J(fn) + ']).replace(/\\r\\n/g, "\\n"), t = s.split(' + J(from) + '); if (t.length !== 2) { return "the part is there " + (t.length - 1) + " times"; } window.__was = window[' + J(fn) + ']; window[' + J(fn) + '] = (0, eval)("(" + t.join(' + J(to) + ') + ")"); return "broken";');
    const r = ok === 'broken' ? await test() : ok;
    await K.ev(d, 'if (window.__was) { window[' + J(fn) + '] = window.__was; window.__was = null; } return 1;'); return r;
  };
  return K;
};
