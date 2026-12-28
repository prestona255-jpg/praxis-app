// Praxis rig -- suite capture-circle: THE CAPTURE CIRCLE (v3.353; BETA.md row CC; docs/checkpoints/capture-circle.md).
// Capture is one sheet with a circle of three ways (Note, Voice, Photo). Driven as a reader taps it.
//   C1  from the Capture tab (390) / the nav entry (1360): open, three ways in the order note, voice, photo; no scan, find
//       or paste way; no Upload a file; no Talk it through; the circle shown; the focus on the Note third, not the field
//   C2  Voice, then Photo, then Note: the pressed state moves; the centre and the field's ring read the way's token; each
//       shows what main shows (the mic and its first-time ask card; Take a photo and Add an image). Voice and Photo fold
//       the sheet at once to their chip, the field without the focus (Preston's amendment, 3 Dec); a tap on a third's
//       middle hole lands on no way (only the drawn shape takes a tap)
//   C3  the fold: focus in the field hides the circle and shows the chip; a tap on the chip shows the circle, the field
//       without the focus
//   C4  Add a note on a book, Cmd+N, the Notebook's opener (Journal): the cursor in the field at once, folded to the
//       Note chip; the file-to chip names the book; the register carried
//   C5  a saved draft with words: opens folded with them in the field
//   C6  the note kind: one chip; its list of three; Question chosen and a note filed: an entry whose register is question
//   C7  closing: Done closes, the focus back on the opener; Escape closes an open list first, the sheet second; Tab from
//       the last control goes to the first and never to the page behind; a tap on the dimmed page does not close
//   C8  paste: a pasted note of more than 280 characters, filed from Note, is offered Split
//   C9  layout: the circle shown, the whole sheet and circle on screen, the sheet adding no sideways scroll, at every width
//       the rig uses and 320 by 568; Voice and Photo folded: the mic / the photo buttons whole on screen at 390 by 844 and 320 by 568;
//       folded with a 300 px keyboard (the sheet's own --cap-kb / --cap-room): File it inside the room left
//   C10 the kit untouched: the text between the KIT markers (views.js) and the kit's CSS block hash as on 5af246b
//   C11 nothing dead left: no r2CapChip, r2FromCapture, capTalkSeat, capUploadBtn or capFileInput in the served views.js
//   C12 the pull down: off while a keyboard lift is on the sheet (a drag on the grabber does not move it); with no
//       keyboard a pull by the grabber closes it (Preston's amendment, 3 Dec)
// C1, C3, C4, C5 and C7 run with reduced motion forced on AND off (motion() in tools/rig/motion.js); C1 to C7 at 390 and
// 1360, in Night and Day.
// Run: powershell -NoProfile -ExecutionPolicy Bypass -File tools/rig/run.ps1 -Suite capture-circle -Tree . -Label HEAD -Out <log>
// The README's seven behaviours: none (the build changes no read, write or sign-in; C6 and C8 file through the unchanged
// save, captureNote, and read the result back from the cloud).
// Rig code, not app code: the app's ES3 rule does not bind it.
'use strict';

rigSuite(async function () {
  const U = 'cc-reader';
  const LATCHES_OPEN = 'booksLoaded === true && arcsLoaded === true && subTheoriesLoaded === true && themesLoaded === true && artifactsLoaded === true && notebookLoaded === true';
  // the KIT blocks of 5af246b: length and FNV-1a hash of each (CR stripped), recorded from this suite's run on 5af246b
  const KIT_BASE = { js: "13711:3c0af378", css: "7670:3e009d86" };   // css was 7640:445a4bee; LOOK-1a (17 Dec 2026) changed the kit's two sheet corners to var(--r-sheet) on purpose, and nothing else
  print('== THE CAPTURE CIRCLE, on ' + LABEL + ' ==');

  const ev = (d, js) => d.ev('(function(){ ' + js + ' })()');
  const go = async (d, h) => { await d.ev('location.hash = ' + J(h)); await d.wait(700); };
  const size = async (d, w, h) => { d.frame.style.width = w + 'px'; d.frame.style.height = (h || (w >= 1360 ? 900 : (w >= 760 ? 1024 : 844))) + 'px'; await d.wait(500); };
  const mood = async (d, m) => { await ev(d, 'praxisSetMood(' + J(m) + '); return 1;'); await d.wait(400); };
  const intros = (d) => ev(d, 'var k = ["home", "shelf", "notebook", "yumi", "sees", "memory", "lenses", "profile", "about", "field", "search", "commons", "scan", "arcs", "book"], i; for (i = 0; i < k.length; i++) { localStorage.setItem("praxis_intro_" + k[i], "true"); }' +
    ' var s = document.getElementById("ij-skip"); if (s) { s.click(); } var p = document.querySelector(".intro-panel-wrap"); if (p && p.parentNode) { p.parentNode.removeChild(p); } return 1;');

  const HELP = '(function(){ if (window.__cc) { return "again"; } var B = window.__cc = {};' +
    'B.vis = function (e) { if (!e) { return false; } var r = e.getBoundingClientRect(), cs = getComputedStyle(e); return r.width > 0 && r.height > 0 && cs.visibility === "visible" && cs.display !== "none"; };' +
    // a tap as a finger lands: on what is drawn at e's centre (or at point x,y); clicks what it lands on
    'B.tapAt = function (x, y) { var h = document.elementFromPoint(x, y); if (!h) { return null; } h.dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true, clientX: x, clientY: y })); return h; };' +
    'B.tap = function (e) { if (!e) { return "none"; } var r = e.getBoundingClientRect(); if (!(r.width > 0 && r.height > 0)) { return "no size"; } var x = r.left + r.width / 2, y = r.top + r.height / 2, h = document.elementFromPoint(x, y);' +
    '  if (!h || !(h === e || e.contains(h))) { return "covered by " + (h ? (h.id || (typeof h.className === "string" ? h.className : (h.className && h.className.baseVal)) || h.tagName) : "nothing"); } try { e.focus({ preventScroll: true }); } catch (x2) {} e.click(); return "ok"; };' +
    // a tap on a way: at its label (on the drawn third); answers the way the tap landed on
    'B.way = function (m) { var b = document.querySelector("#capSheet .capdoor-mode[data-mode=\\"" + m + "\\"]"); if (!b) { return "no way"; } var l = b.querySelector(".capdoor-way-lbl") || b, r = l.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2, h = document.elementFromPoint(x, y), hb = h && h.closest ? h.closest(".capdoor-mode") : null;' +
    '  if (!hb) { if (b.getClientRects().length) { b.click(); } return "not on a third"; } h.dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true, clientX: x, clientY: y })); return hb.getAttribute("data-mode"); };' +
    'B.key = function (key, code, shift, ctrl) { var t = document.activeElement || document.body, k = new KeyboardEvent("keydown", { key: key, keyCode: code, shiftKey: !!shift, ctrlKey: !!ctrl, bubbles: true, cancelable: true }); t.dispatchEvent(k); return k.defaultPrevented; };' +
    'B.tabs = function (root) { var l = root ? root.querySelectorAll("button, input, select, textarea, a[href], [tabindex]") : [], o = [], i, e, cs; for (i = 0; i < l.length; i++) { e = l[i]; if (e.disabled || e.getAttribute("tabindex") === "-1" || !e.getClientRects().length) { continue; } cs = getComputedStyle(e); if (cs.visibility !== "visible" || cs.display === "none") { continue; } o.push(e); } return o; };' +
    'B.who = function () { var a = document.activeElement; if (!a) { return null; } if (a.getAttribute && a.getAttribute("data-mode")) { return "way:" + a.getAttribute("data-mode"); } return a.id || (typeof a.className === "string" && a.className) || a.tagName; };' +
    'B.col = function (v) { var p = document.createElement("div"); p.style.cssText = "position:fixed;left:0;top:0;width:1px;height:1px;background:" + v; document.getElementById("capSheet").appendChild(p); var c = getComputedStyle(p).backgroundColor; p.remove(); return c; };' +
    // whole on screen: inside the viewport and inside every scrolling box around it (none of it scrolled away)
    'B.whole = function (e) { if (!B.vis(e)) { return false; } var r = e.getBoundingClientRect(), vw = document.documentElement.clientWidth, vh = window.innerHeight, p = e.parentElement, pr, cs; if (r.top < -0.5 || r.left < -0.5 || r.bottom > vh + 0.5 || r.right > vw + 0.5) { return false; }' +
    '  while (p && p !== document.body) { cs = getComputedStyle(p); if (/(auto|scroll|hidden)/.test(cs.overflowY + cs.overflowX)) { pr = p.getBoundingClientRect(); if (r.top < pr.top - 0.5 || r.bottom > pr.bottom + 0.5 || r.left < pr.left - 0.5 || r.right > pr.right + 0.5) { return false; } } p = p.parentElement; } return true; };' +
    'B.sheet = function () { var s = document.getElementById("capSheet"), d = document.getElementById("capDial"), c = document.getElementById("capWayChip"), f = document.getElementById("capField");' +
    '  return { open: !!(s && s.classList.contains("is-open")), circle: B.vis(d), chip: B.vis(c) ? (c.textContent || "").replace(/[^A-Za-z]/g, "") : null, field: document.activeElement === f }; };' +
    'B.fnv = function (s) { var h = 2166136261, i; for (i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; } return h.toString(16); };' +
    'B.book = function (id, title, author) { var user = getCurrentUser(); state.books[id] = { id: id, title: title, author: author, isbn: "", addedAt: Date.now(), status: "reading", genre: "", coverUrl: null }; ensureBookFields(state.books[id]); ensureUser(user.uid); state.userBooks[user.uid].bookIds.push(id); markBookPending(user.uid, id); markBooksDirty(); saveState(); return id; };' +
    'window.fetchAndApplyCover = function (id, isbn, cb) { if (cb) { setTimeout(cb, 20); } };' +
    'window.fetchAndApplyCoverByTitle = function (id, t, a, cb) { if (cb) { cb(null, null); } };' +
    'return "helped"; })()';

  const S = (d) => ev(d, 'return __cc.sheet();');
  const who = (d) => ev(d, 'return __cc.who();');
  const closeQuiet = (d) => ev(d, 'var s = document.getElementById("capSheet"); if (s && s.classList.contains("is-open")) { capClose(); } return 1;');
  // the summons a reader uses: the tab bar's Capture tab on a phone, the nav entry on a computer
  const summonSel = (w) => (w < 760 ? '.tabbar-tab[data-tab="capture"]' : '.cap-nav-entry');
  const summon = async (d, w) => { const r = await ev(d, 'return __cc.tap(document.querySelector(' + J(summonSel(w)) + '));'); await d.wait(500); return r; };
  const clearDraft = (d) => ev(d, 'nbDraftClear(getCurrentUser().uid, CAP_DRAFT_KEY); var f = document.getElementById("capField"); if (f) { f.value = ""; } return 1;');

  // ======================================================================== setup
  await stage('setup', 'a reader with two books; the yes to Yumi given (Split is offered only after it); dictation not yet asked');
  const P = await (await rig.device('phone').open()).sign_in(U);
  await P.waitFor(LATCHES_OPEN, 40000); await P.wait(800);
  check('setup the page helpers are in', await P.ev(HELP), 'helped');
  const RM0 = await P.ev(motion('machine'));
  print('  (this machine: reduced motion ' + (RM0.machine ? 'on' : 'off') + ', ' + RM0.rules + ' reduced-motion rules found)');
  await intros(P); await P.wait(500);
  await ev(P, '__cc.book("cc_b1", "The Dispossessed", "Ursula K. Le Guin"); __cc.book("cc_b2", "Braiding Sweetgrass", "Robin Wall Kimmerer"); setProfile(getCurrentUser().uid, { yumiYes: "granted" }); return 1;');
  await P.wait(1200);
  check('setup the cloud holds the two books; the yes given; dictation not asked', [rig.cloud.books(U).length, await ev(P, 'return [isYumiYesGranted(), getProfile(getCurrentUser().uid).dictationAsked || null];')], [2, [true, null]]);

  // ======================================================================== C10, C11 (the served files)
  await stage('C10', 'the kit untouched; nothing dead left (the served views.js and components.css)');
  const files = await ev(P, 'var x = new XMLHttpRequest(), y = new XMLHttpRequest(); x.open("GET", "/js/views.js", false); x.send(); y.open("GET", "/assets/components.css", false); y.send(); var js = x.responseText.replace(/\\r/g, ""), css = y.responseText.replace(/\\r/g, "");' +
    ' var kj = js.slice(js.indexOf("// === KIT -- begin ==="), js.indexOf("// === KIT -- end ===")), kc = css.slice(css.indexOf("/* === KIT -- begin ==="), css.indexOf("/* === KIT -- end === */"));' +
    ' var dead = ["r2CapChip", "r2FromCapture", "capTalkSeat", "capUploadBtn", "capFileInput"], o = {}, i; for (i = 0; i < dead.length; i++) { o[dead[i]] = js.split(dead[i]).length - 1; }' +
    ' return { js: kj.length + ":" + __cc.fnv(kj), css: kc.length + ":" + __cc.fnv(kc), dead: o };');
  print('  the KIT blocks here: js ' + files.js + ', css ' + files.css);
  if (KIT_BASE.js === null) { print('  RECORD KIT_BASE = ' + J({ js: files.js, css: files.css })); }
  check('C10 the text between the KIT markers in views.js is as on 5af246b', files.js, KIT_BASE.js === null ? files.js : KIT_BASE.js);
  check('C10 the kit\'s CSS block in components.css is as on 5af246b, but for LOOK-1a\'s two corners (--r-sheet)', files.css, KIT_BASE.css === null ? files.css : KIT_BASE.css);
  check('C11 no r2CapChip, r2FromCapture, capTalkSeat, capUploadBtn or capFileInput in the served views.js', files.dead, { r2CapChip: 0, r2FromCapture: 0, capTalkSeat: 0, capUploadBtn: 0, capFileInput: 0 });

  // ======================================================================== the behaviour rounds
  for (const w of [390, 1360]) {
    for (const m of ['night', 'day']) {
      for (const rm of ['off', 'on']) {
        const tag = w + ' ' + m + ', reduced motion ' + rm;
        await size(P, w); await mood(P, m);
        const rs = await P.ev(motion(rm));
        check('motion ' + tag + ': the switch took', motionTook(rs), motionWant(rm, rs));
        await closeQuiet(P); await clearDraft(P);
        await go(P, '#home');

        // ---------------------------------------------------------------- C1
        await stage('C1', tag + ': opened from ' + (w < 760 ? 'the Capture tab' : 'the nav entry'));
        check('C1 ' + tag + ': the summons is tapped', await summon(P, w), 'ok');
        const c1 = await ev(P, 'var s = document.getElementById("capSheet"), l = s.querySelectorAll(".capdoor-mode"), o = [], i; for (i = 0; i < l.length; i++) { o.push(l[i].getAttribute("data-mode")); }' +
          ' var txt = s.textContent;' +
          ' return { open: s.classList.contains("is-open"), ways: o, gone: { scan: !!s.querySelector("[data-mode=scan]"), find: !!s.querySelector("[data-mode=find]"), paste: !!s.querySelector("[data-mode=paste]"), upload: txt.indexOf("Upload a file") !== -1 || !!document.getElementById("capUploadBtn"), talk: !!s.querySelector("[aria-label=\\"Talk it through\\"]") || !!document.getElementById("capTalkSeat") },' +
          ' circle: __cc.vis(document.getElementById("capDial")), focus: __cc.who(), fieldFocused: document.activeElement === document.getElementById("capField") };');
        check('C1 ' + tag + ': open; three ways note, voice, photo; no scan, find or paste way, no Upload a file, no Talk it through; the circle shown; the focus on the Note third, not in the field', c1,
          { open: true, ways: ['note', 'voice', 'photo'], gone: { scan: false, find: false, paste: false, upload: false, talk: false }, circle: true, focus: 'way:note', fieldFocused: false });
        if (rm === 'off') {
          check('C1 ' + tag + ': the title "Catch a thought" (DM Sans since LOOK-1a, 26 px), Done, and the field\'s words "Write it as you\'d say it."', await ev(P, 'var h = document.getElementById("capTitle"), d = document.getElementById("capDone"), f = document.getElementById("capField"); return { title: h ? [h.textContent, getComputedStyle(h).fontSize, getComputedStyle(h).fontFamily.indexOf("DM Sans") !== -1] : null, done: d ? [d.textContent, __cc.vis(d)] : null, x: !!document.getElementById("capClose"), placeholder: f.placeholder };'),
            { title: ['Catch a thought', '26px', true], done: ['Done', true], x: false, placeholder: 'Write it as you\'d say it.' });
        }

        // ---------------------------------------------------------------- C2 (once per width and mood)
        if (rm === 'off') {
          await stage('C2', tag + ': Voice, then Photo, then Note');
          const ring = 'var s = document.getElementById("capSheet"), hub = document.getElementById("capHub"), wr = s.querySelector(".capdoor-field-wrap"), pr = [], l = s.querySelectorAll(".capdoor-mode"), i; for (i = 0; i < l.length; i++) { if (l[i].getAttribute("aria-pressed") === "true") { pr.push(l[i].getAttribute("data-mode")); } }' +
            ' return { pressed: pr, hub: getComputedStyle(hub).backgroundColor, hubWords: (hub.textContent || ""), ring: getComputedStyle(wr).borderTopColor, sheet: __cc.sheet() };';
          const tok = async (n) => ev(P, 'return __cc.col("var(--way-' + n + ')");');
          const voice = await tok('voice'), photo = await tok('photo'), note = await tok('note'), gold = await ev(P, 'return __cc.col("var(--gold)");');
          check('C2 ' + tag + ': the three tokens: --way-note is the gold, --way-voice #EE7A5E, --way-photo #6FA8EE', [note, voice, photo], [gold, 'rgb(238, 122, 94)', 'rgb(111, 168, 238)']);
          check('C2 ' + tag + ': a tap in the circle\'s middle hole lands on no way', await ev(P, 'var d = document.getElementById("capDial").getBoundingClientRect(), h = document.elementFromPoint(d.left + d.width / 2, d.top + d.height / 2); return !!(h && h.closest && h.closest(".capdoor-mode"));'), false);
          check('C2 ' + tag + ': a tap on Voice lands on the Voice third', await ev(P, 'return __cc.way("voice");'), 'voice');
          await P.wait(400);
          check('C2 ' + tag + ': Voice: pressed; the centre and the field\'s ring the voice colour; folded at once to the Voice chip, the field without the focus', await ev(P, ring),
            { pressed: ['voice'], hub: voice, hubWords: 'Voice', ring: voice, sheet: { open: true, circle: false, chip: 'Voice', field: false } });
          check('C2 ' + tag + ': Voice shows today\'s mic and its first-time ask card, and today\'s words', await ev(P, 'var c = document.getElementById("capVoiceCard"); return { mic: __cc.vis(document.getElementById("capMic")), ask: c ? c.querySelector("b").textContent : null, label: document.getElementById("capMicLabel").textContent };'),
            { mic: true, ask: 'Before your voice goes out.', label: 'Tap to talk' });
          check('C2 ' + tag + ': the chip shows the circle again', await ev(P, 'return __cc.tap(document.getElementById("capWayChip"));'), 'ok');
          check('C2 ' + tag + ': a tap on Photo lands on the Photo third', await ev(P, 'return __cc.way("photo");'), 'photo');
          await P.wait(400);
          check('C2 ' + tag + ': Photo: pressed; the centre and the field\'s ring the photo colour; folded at once to the Photo chip, the field without the focus', await ev(P, ring),
            { pressed: ['photo'], hub: photo, hubWords: 'Photo', ring: photo, sheet: { open: true, circle: false, chip: 'Photo', field: false } });
          check('C2 ' + tag + ': Photo shows Take a photo and Add an image; no mic', await ev(P, 'return { cam: __cc.vis(document.getElementById("capPhotoCam")) && document.getElementById("capPhotoCam").textContent, lib: __cc.vis(document.getElementById("capPhotoLib")) && document.getElementById("capPhotoLib").textContent, mic: __cc.vis(document.getElementById("capMic")) };'),
            { cam: 'Take a photo', lib: 'Add an image', mic: false });
          await ev(P, 'return __cc.tap(document.getElementById("capWayChip"));');
          check('C2 ' + tag + ': a tap on Note lands on the Note third', await ev(P, 'return __cc.way("note");'), 'note');
          await P.wait(400);
          check('C2 ' + tag + ': Note: pressed; the centre and the field\'s ring the note colour; the circle stays open, the field without the focus', await ev(P, ring),
            { pressed: ['note'], hub: note, hubWords: 'Note', ring: note, sheet: { open: true, circle: true, chip: null, field: false } });
          check('C2 ' + tag + ': every third\'s drawn shape is 44 px or more across both ways; the chips and Done 44 px high', await ev(P, 'var l = document.querySelectorAll("#capSheet .capdoor-wedge"), o = [], i, r; for (i = 0; i < l.length; i++) { r = l[i].getBoundingClientRect(); o.push(r.width >= 44 && r.height >= 44); } return { thirds: o, done: document.getElementById("capDone").getBoundingClientRect().height >= 44, kind: document.getElementById("capKindBtn").getBoundingClientRect().height >= 44 };'),
            { thirds: [true, true, true], done: true, kind: true });
        }

        // ---------------------------------------------------------------- C3
        await stage('C3', tag + ': the fold');
        await ev(P, 'document.getElementById("capField").focus(); return 1;'); await P.wait(200);
        check('C3 ' + tag + ': the field takes the focus: the circle hidden, the Note chip shown', await S(P), { open: true, circle: false, chip: 'Note', field: true });
        check('C3 ' + tag + ': a tap on the chip', await ev(P, 'return __cc.tap(document.getElementById("capWayChip"));'), 'ok');
        await P.wait(200);
        check('C3 ' + tag + ': the circle shown again, the field no longer holds the focus (it is on the Note third)', [await S(P), await who(P)], [{ open: true, circle: true, chip: null, field: false }, 'way:note']);

        // ---------------------------------------------------------------- C7
        await stage('C7', tag + ': closing');
        await ev(P, 'return __cc.tap(document.getElementById("capKindBtn"));'); await P.wait(200);
        check('C7 ' + tag + ': the note-kind list is open', await ev(P, 'return document.getElementById("capKind").classList.contains("is-open");'), true);
        check('C7 ' + tag + ': Escape closes the list first, the sheet stays open', await ev(P, 'var p = __cc.key("Escape", 27); return { prevented: p, list: document.getElementById("capKind").classList.contains("is-open"), open: __cc.sheet().open };'), { prevented: true, list: false, open: true });
        await ev(P, 'return __cc.tap(document.getElementById("capChipBtn"));'); await P.wait(200);
        check('C7 ' + tag + ': Escape closes the file-to list first, the sheet stays open', await ev(P, 'var w = document.getElementById("capContext").classList.contains("is-open"); __cc.key("Escape", 27); return { was: w, list: document.getElementById("capContext").classList.contains("is-open"), open: __cc.sheet().open };'), { was: true, list: false, open: true });
        check('C7 ' + tag + ': Tab from the last control goes to the first; Shift+Tab from the first to the last; never the page behind', await ev(P, 'var s = document.getElementById("capSheet"), l = __cc.tabs(s), first = l[0], last = l[l.length - 1]; if (l.length < 3) { return "too few"; }' +
          ' last.focus(); var p1 = __cc.key("Tab", 9, false), a1 = document.activeElement === first; first.focus(); var p2 = __cc.key("Tab", 9, true), a2 = document.activeElement === last; return { tabFromLast: [p1, a1], shiftTabFromFirst: [p2, a2], inside: s.contains(document.activeElement) };'),
          { tabFromLast: [true, true], shiftTabFromFirst: [true, true], inside: true });
        await ev(P, 'var r = document.getElementById("capScrim").getBoundingClientRect(); __cc.tapAt(4, 4); return 1;'); await P.wait(300);
        check('C7 ' + tag + ': a tap on the dimmed page does not close it', (await S(P)).open, true);
        check('C7 ' + tag + ': Escape with nothing open inside closes the sheet; the focus back on ' + (w < 760 ? 'the Capture tab' : 'the nav entry'), await ev(P, 'document.getElementById("capDone").focus(); var p = __cc.key("Escape", 27); var a = document.activeElement; return { prevented: p, open: __cc.sheet().open, back: a === document.querySelector(' + J(summonSel(w)) + ') };'),
          { prevented: true, open: false, back: true });
        await P.wait(600);
        await summon(P, w);
        check('C7 ' + tag + ': Done closes the sheet; the focus back on ' + (w < 760 ? 'the Capture tab' : 'the nav entry'), await ev(P, 'var t = __cc.tap(document.getElementById("capDone")); var a = document.activeElement; return { tap: t, open: __cc.sheet().open, back: a === document.querySelector(' + J(summonSel(w)) + '), kit: kitCards.length };'),
          { tap: 'ok', open: false, back: true, kit: 0 });
        await P.wait(600);

        // ---------------------------------------------------------------- C4
        await stage('C4', tag + ': straight into typing: Add a note on a book, Cmd+N, the Notebook\'s opener');
        await go(P, '#book/cc_b1');
        const add = await ev(P, 'var b = document.querySelector(".lx.ol.bk4 .bk4-add"); return b ? __cc.tap(b) : "no Add a note";');
        check('C4 ' + tag + ': Add a note on the book page is tapped', add, 'ok');
        check('C4 ' + tag + ': Add a note: the cursor in the field at once, folded to the Note chip, the file-to chip names the book', await ev(P, 'return { s: __cc.sheet(), to: document.getElementById("capChipLabel").textContent };'),
          { s: { open: true, circle: false, chip: 'Note', field: true }, to: 'The Dispossessed' });
        await ev(P, 'capClose(); return 1;'); await P.wait(500);
        check('C4 ' + tag + ': after Done from Add a note, the focus is back on Add a note', await ev(P, 'var a = document.activeElement; return !!(a && a.classList && a.classList.contains("bk4-add"));'), true);
        await go(P, '#home');
        await ev(P, 'document.body.focus(); return __cc.key("n", 78, false, true);');
        check('C4 ' + tag + ': Cmd+N: the cursor in the field at once, folded to the Note chip', await S(P), { open: true, circle: false, chip: 'Note', field: true });
        await ev(P, 'capClose(); return 1;'); await P.wait(500);
        await ev(P, 'notebookActiveTab = "journal"; return 1;'); await go(P, '#notebook');
        const nb = await ev(P, 'var b = document.querySelector(".nb-catch"); return b ? __cc.tap(b) : "no opener";');
        check('C4 ' + tag + ': the Notebook\'s opener (on the Journal tab) is tapped', nb, 'ok');
        check('C4 ' + tag + ': the Notebook\'s opener: the cursor in the field, folded to the Note chip, the register Journal carried', await ev(P, 'return { s: __cc.sheet(), kind: document.getElementById("capKindLabel") ? document.getElementById("capKindLabel").textContent : null, reg: capRegister };'),
          { s: { open: true, circle: false, chip: 'Note', field: true }, kind: 'Journal', reg: 'journal' });
        await ev(P, 'capClose(); notebookActiveTab = "inbox"; return 1;'); await P.wait(500);

        // ---------------------------------------------------------------- C5
        await stage('C5', tag + ': a saved draft with words');
        await go(P, '#home');
        await ev(P, 'nbDraftSave(getCurrentUser().uid, "a thought I was keeping", "marginalia", CAP_DRAFT_KEY); return 1;');
        await summon(P, w);
        check('C5 ' + tag + ': opened from ' + (w < 760 ? 'the Capture tab' : 'the nav entry') + ' with a draft waiting: folded, the words in the field, the cursor there', await ev(P, 'return { s: __cc.sheet(), words: document.getElementById("capField").value };'),
          { s: { open: true, circle: false, chip: 'Note', field: true }, words: 'a thought I was keeping' });
        await closeQuiet(P); await clearDraft(P); await P.wait(400);
      }
      await P.ev(motion('machine'));

      // ---------------------------------------------------------------- C6 (once per width and mood)
      const tag = w + ' ' + m;
      await stage('C6', tag + ': the note kind');
      await go(P, '#home'); await summon(P, w);
      const c6 = await ev(P, 'var s = document.getElementById("capSheet"), b = document.getElementById("capKindBtn"), segs = s.querySelectorAll(".capdoor-body > .capdoor-seg").length;' +
        ' var t = __cc.tap(b), opts = document.querySelectorAll("#capKindPop .capdoor-chip-opt"), o = [], i; for (i = 0; i < opts.length; i++) { o.push([opts[i].textContent, __cc.vis(opts[i])]); }' +
        ' return { chips: s.querySelectorAll("#capKindBtn").length, oldRow: segs, tap: t, list: o, label: b.textContent.replace(/[^A-Za-z]/g, "") };');
      check('C6 ' + tag + ': one note-kind chip (Marginalia), no three-button row; its list has the three choices', c6,
        { chips: 1, oldRow: 0, tap: 'ok', list: [['Marginalia', true], ['Question', true], ['Journal', true]], label: 'Marginalia' });
      const before = Object.keys(rig.cloud.notes(U));
      check('C6 ' + tag + ': choosing Question closes the list, the chip reads Question, the focus in the field', await ev(P, 'var q = document.querySelector("#capKindPop .capdoor-chip-opt[data-r=question]"), t = __cc.tap(q); return { tap: t, list: document.getElementById("capKind").classList.contains("is-open"), chip: document.getElementById("capKindLabel").textContent, field: document.activeElement === document.getElementById("capField") };'),
        { tap: 'ok', list: false, chip: 'Question', field: true });
      await ev(P, 'var f = document.getElementById("capField"); f.value = "Why do walls keep people in? (" + ' + J(tag) + ' + ")"; f.dispatchEvent(new Event("input")); return __cc.tap(document.getElementById("capCommit"));');
      await P.wait(1500);
      const nbDoc = (rig.cloud.docs["userNotebook/" + U] || {}).notebookEntries || {}, fresh = Object.keys(rig.cloud.notes(U)).filter((k) => before.indexOf(k) === -1);
      check('C6 ' + tag + ': File it saves one entry through the unchanged save; in the cloud its register is question', fresh.map((k) => [get(nbDoc[k], "register"), get(nbDoc[k], "body")]), [['question', 'Why do walls keep people in? (' + tag + ')']]);
      await ev(P, 'capSetRegister("marginalia"); return 1;');
      await closeQuiet(P); await P.wait(400);
    }
  }
  await mood(P, 'night');

  // ======================================================================== C8
  await stage('C8', 'paste: a pasted note of more than 280 characters, filed from Note, is offered Split');
  await size(P, 390); await go(P, '#home'); await summon(P, 390);
  const LONG = 'The first thing about the ansible is that it answers before you ask. ' +
    'The second is that a wall has two sides, and which one you stand on decides what you call it. ' +
    'Third: Shevek keeps returning to the idea that time is both a line and a circle, and the book itself is built that way, the chapters alternating like a pulse between two worlds.';
  check('C8 the pasted words are over 280 characters', LONG.length > 280, true);
  await ev(P, 'var f = document.getElementById("capField"); f.focus(); var ok = document.execCommand("insertText", false, ' + J(LONG) + '); if (!ok) { f.value = ' + J(LONG) + '; f.dispatchEvent(new Event("input")); } return 1;');
  check('C8 the words are in the Note field, the Note way chosen', await ev(P, 'return [document.getElementById("capField").value.length, capMode];'), [LONG.length, 'note']);
  await ev(P, 'return __cc.tap(document.getElementById("capCommit"));'); await P.wait(1200);
  check('C8 filed: the caught row offers "Split into notes?"', await ev(P, 'var b = document.querySelector("#capCaught .capdoor-caught-split"); return b ? [b.textContent, __cc.vis(b)] : null;'), ['Split into notes?', true]);
  await closeQuiet(P); await P.wait(400);

  // ======================================================================== C12 the pull down
  await stage('C12', 'the pull down: off while a keyboard lift is on the sheet; with none, a pull by the grabber closes it');
  const pull = (dy) => ev(P, ('var g = document.querySelector("#capSheet .capdoor-grab"); if (!g || !__cc.vis(g)) { return "no grabber"; } var s = document.getElementById("capSheet"), r = g.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2, t0 = Math.round(s.getBoundingClientRect().top);' +
    ' var o = function (yy) { return { bubbles: true, cancelable: true, clientX: x, clientY: yy, pointerId: 9, pointerType: "touch", isPrimary: true, button: 0 }; };' +
    ' g.dispatchEvent(new PointerEvent("pointerdown", o(y))); g.dispatchEvent(new PointerEvent("pointermove", o(y + ' + '%DY%' + ' / 2))); g.dispatchEvent(new PointerEvent("pointermove", o(y + ' + '%DY%' + '))); var mid = Math.round(s.getBoundingClientRect().top); g.dispatchEvent(new PointerEvent("pointerup", o(y + ' + '%DY%' + ')));' +
    ' return { moved: mid - t0, open: s.classList.contains("is-open") };').replace(/%DY%/g, String(dy)));
  for (const rm of ['off', 'on']) {
    await P.ev(motion(rm));
    await size(P, 390); await go(P, '#home'); await summon(P, 390);
    await ev(P, 'var f = document.getElementById("capField"); f.focus(); var s = document.getElementById("capSheet"); s.style.setProperty("--cap-kb", "300px"); s.style.setProperty("--cap-room", (window.innerHeight - 300 - 8) + "px"); return 1;'); await P.wait(300);
    check('C12 390, reduced motion ' + rm + ': a keyboard lift on the sheet: a 200 px drag on the grabber does not move it, and it stays open', await pull(200), { moved: 0, open: true });
    await ev(P, 'var s = document.getElementById("capSheet"); s.style.removeProperty("--cap-kb"); s.style.removeProperty("--cap-room"); return 1;'); await P.wait(300);
    check('C12 390, reduced motion ' + rm + ': no keyboard: a 200 px pull by the grabber moves the sheet down and closes it', await pull(200), { moved: 200, open: false });
    await P.wait(600);
  }
  await P.ev(motion('machine'));

  // ======================================================================== C9 layout
  await stage('C9', 'layout: the circle whole on screen at every width; Voice and Photo folded; File it above a 300 px keyboard');
  const lay = 'var s = document.getElementById("capSheet"), d = document.getElementById("capDial"), r = s.getBoundingClientRect(), dr = d.getBoundingClientRect();' +
    ' return { sheet: r.top >= -0.5 && r.bottom <= window.innerHeight + 0.5 && r.left >= -0.5 && r.right <= document.documentElement.clientWidth + 0.5, circle: __cc.whole(d), sideways: document.documentElement.scrollWidth > window.__ccPageW, dial: Math.round(dr.width) };';
  const SIZES = [[320, 568], [320], [360], [390], [430], [760], [1360]];
  for (const sz of SIZES) {
    for (const m of ['night', 'day']) {
      await size(P, sz[0], sz[1]); await mood(P, m); await go(P, '#home');
      await closeQuiet(P); await clearDraft(P);
      const pw = await ev(P, "window.__ccPageW = Math.max(document.documentElement.scrollWidth, document.documentElement.clientWidth); return [document.documentElement.scrollWidth, document.documentElement.clientWidth];");
      await summon(P, sz[0]);
      const t = sz[0] + (sz[1] ? ' by ' + sz[1] : '') + ' ' + m;
      const g = await ev(P, lay);
      print("  " + t + ": the circle drawn at " + g.dial + " px" + (pw[0] > pw[1] ? "; the page itself scrolls sideways before Capture opens (" + pw[0] + " wide in " + pw[1] + ")" : ""));
      delete g.dial;
      check('C9 ' + t + ': the circle shown: the whole sheet and the whole circle on screen; the sheet adds no sideways scroll', g, { sheet: true, circle: true, sideways: false });
      if ((sz[0] === 390 && !sz[1]) || sz[1] === 568) {
        if (m === 'night') {
          await ev(P, 'return __cc.way("voice");'); await P.wait(300);
          check('C9 ' + t + ': Voice folded: the mic whole on screen without scrolling', await ev(P, 'return { s: __cc.sheet(), mic: __cc.whole(document.getElementById("capMic")), top: document.getElementById("capBody").scrollTop };'), { s: { open: true, circle: false, chip: 'Voice', field: false }, mic: true, top: 0 });
          await ev(P, 'return __cc.tap(document.getElementById("capWayChip"));'); await ev(P, 'return __cc.way("photo");'); await P.wait(300);
          check('C9 ' + t + ': Photo folded: Take a photo and Add an image whole on screen without scrolling', await ev(P, 'return { s: __cc.sheet(), cam: __cc.whole(document.getElementById("capPhotoCam")), lib: __cc.whole(document.getElementById("capPhotoLib")), top: document.getElementById("capBody").scrollTop };'), { s: { open: true, circle: false, chip: 'Photo', field: false }, cam: true, lib: true, top: 0 });
          await ev(P, 'return __cc.tap(document.getElementById("capWayChip"));'); await ev(P, 'return __cc.way("note");'); await P.wait(200);
        }
        await ev(P, 'var f = document.getElementById("capField"); f.focus(); var s = document.getElementById("capSheet"); s.style.setProperty("--cap-kb", "300px"); s.style.setProperty("--cap-room", (window.innerHeight - 300 - 8) + "px"); return 1;'); await P.wait(300);
        check('C9 ' + t + ': folded, a 300 px keyboard (the sheet\'s own --cap-kb and --cap-room): File it inside the room above it', await ev(P, 'var c = document.getElementById("capCommit").getBoundingClientRect(), s = document.getElementById("capSheet").getBoundingClientRect(); return { folded: __cc.sheet().circle === false, commit: c.top >= 0 && c.bottom <= window.innerHeight - 300 + 0.5, sheetTop: s.top >= -0.5 };'),
          { folded: true, commit: true, sheetTop: true });
        await ev(P, 'var s = document.getElementById("capSheet"); s.style.removeProperty("--cap-kb"); s.style.removeProperty("--cap-room"); return 1;');
      }
      await closeQuiet(P); await P.wait(300);
    }
  }
  await size(P, 390); await mood(P, 'night');

  // ======================================================================== end
  await stage('end', 'no page errors');
  check('end no page errors on the device', P.errors, []);
});
