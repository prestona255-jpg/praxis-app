// Praxis rig -- suite y5-sky-evening: THE LENS SKY'S LOOK, in Evening (Y5a, v3.367; docs/checkpoints/y5a-second-round.md).
// The body and what it proves: tools/rig/fixtures/y3/second-round.js. PROOF rows fail on 31eec42 (v3.366); HOLD rows pass there too; a COPY
// row puts a broken copy of one app function in and shows it is caught.
// Run: powershell -NoProfile -ExecutionPolicy Bypass -File tools/rig/run.ps1 -Suite y5-sky-evening -Tree . -Label HEAD -Out <log>
// Rig code, not app code: the app's ES3 rule does not bind it.
'use strict';

rigSuite(async function () {
  (0, eval)(await (await fetch('/__rig/fixtures/y3/lens-kit.js', { cache: 'no-store' })).text());
  (0, eval)(await (await fetch('/__rig/fixtures/y3/lens-return.js', { cache: 'no-store' })).text());
  (0, eval)(await (await fetch('/__rig/fixtures/y3/second-round.js', { cache: 'no-store' })).text());
  await SecondRoundSky('evening');
});
