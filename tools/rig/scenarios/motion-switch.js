// Praxis rig -- suite motion-switch: the shared reduced-motion switch (tools/rig/motion.js, TOOLING 1 Dec 2026) proves
// itself, on whatever machine runs it (this laptop has reduced motion off; GitHub's Windows machine has it on):
//   M0  the machine's own setting is read before anything is forced, and the app's reduced-motion rules are found
//   M1  'on' takes: the stylesheets and the app's own reads (views.js scanRM, capPrefersReduced) answer reduced motion
//   M2  'off' takes, straight after 'on': both answer no reduced motion
//   M3  'machine' puts everything back: every rule's own text, the real matchMedia, the machine's own answers
//   M4  'on' then straight back to 'machine' puts everything back too
//   M5  a sheet added after the first call (as yumi-ui.js adds one): its rules are found, rewritten and put back (the
//       rewrite only: Chrome did not restyle such a late sheet after a switch, a known limit noted in motion.js)
//   M6  no page errors
// Run: powershell -NoProfile -ExecutionPolicy Bypass -File tools/rig/run.ps1 -Suite motion-switch -Tree . -Label HEAD -Out <log>
// The README's seven behaviours: none (no reads or writes are exercised). Rig code, not app code.
'use strict';

rigSuite(async function () {
  const U = 'motion-reader';
  const LATCHES_OPEN = 'booksLoaded === true && arcsLoaded === true && subTheoriesLoaded === true && themesLoaded === true && artifactsLoaded === true && notebookLoaded === true';
  print('== motion-switch rig on ' + LABEL + ' ==');
  await stage('M0', 'the machine\'s own setting, read before anything is forced');
  const P = await (await rig.device('phone').open()).sign_in(U);
  await P.waitFor(LATCHES_OPEN, 40000); await P.wait(600);
  const before = await P.ev('!!window.matchMedia("(prefers-reduced-motion: reduce)").matches');
  const m0 = await P.ev(motion('machine'));
  print('  (this machine: reduced motion ' + (m0.machine ? 'on' : 'off') + ', ' + m0.rules + ' reduced-motion rules found)');
  check('M0 the machine\'s own setting is what the browser answered before the first call; rules found', { machine: m0.machine, found: m0.rules > 0 }, { machine: before, found: true });
  check('M0 "machine" before anything was forced: everything as it was', motionTook(m0), motionWant('machine', m0));
  const app = () => P.ev('[scanRM(), capPrefersReduced()]');

  await stage('M1', 'on');
  const m1 = await P.ev(motion('on'));
  check('M1 on: the switch took', motionTook(m1), motionWant('on', m1));
  check('M1 on: the app\'s own reads answer reduced motion', await app(), [true, true]);

  await stage('M2', 'off, straight after on');
  const m2 = await P.ev(motion('off'));
  check('M2 off: the switch took', motionTook(m2), motionWant('off', m2));
  check('M2 off: the app\'s own reads answer no reduced motion', await app(), [false, false]);

  await stage('M3', 'machine, after off');
  const m3 = await P.ev(motion('machine'));
  check('M3 machine: every rule back, the real matchMedia, the machine\'s own answers', motionTook(m3), motionWant('machine', m3));
  check('M3 machine: the app\'s own reads answer the machine\'s own setting', await app(), [m0.machine, m0.machine]);

  await stage('M4', 'on, then straight back to machine');
  await P.ev(motion('on'));
  const m4 = await P.ev(motion('machine'));
  check('M4 machine after on: everything back', motionTook(m4), motionWant('machine', m4));

  await stage('M5', 'a sheet added after the first call');
  await P.ev('(function(){ var s = document.createElement("style"); s.id = "rmx"; s.textContent = "@media (prefers-reduced-motion: reduce) { #rmx-probe { width: 7px; } } @media (prefers-reduced-motion: no-preference) { #rmx-probe { width: 9px; } }";' +
    ' document.head.appendChild(s); var d = document.createElement("div"); d.id = "rmx-probe"; document.body.appendChild(d); return 1; })()');
  // its rules' own text, as the page reads it. KNOWN LIMIT (1 Dec): Chrome did not restyle #rmx-probe after a switch of
  // this late sheet (its width kept its old value), so this checks the rewrite, not the look; see motion.js.
  const texts = () => P.ev('(function(){ var r = document.getElementById("rmx").sheet.cssRules; return [r[0].media.mediaText, r[1].media.mediaText]; })()');
  const own5 = await texts();
  const m5a = await P.ev(motion('on'));
  const on5 = await texts();
  await P.ev(motion('off'));
  const off5 = await texts();
  const m5b = await P.ev(motion('machine'));
  check('M5 the added sheet: found; on makes its reduce rule always true, off always false; back to its own text', { rules: m5a.rules - m0.rules, on: on5, off: off5, back: await texts() },
    { rules: 2, on: ['(min-width: 0px)', '(max-width: 0px)'], off: ['(max-width: 0px)', '(min-width: 0px)'], back: own5 });
  check('M5 machine: everything back, the added sheet too', motionTook(m5b), motionWant('machine', m5b));
  await P.ev('(function(){ document.getElementById("rmx").remove(); document.getElementById("rmx-probe").remove(); return 1; })()');

  await stage('M6', 'no page errors');
  check('M6 no page errors', P.errors, []);
});
