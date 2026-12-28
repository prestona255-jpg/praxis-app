// Praxis rig -- suite lens-return-sync-laptop: A RETURN VISIT AND A SECOND DEVICE, the laptop back first; and a visit with real decisions in it (Issues #123, v3.366; docs/checkpoints/lens-sky-return.md).
// The body and what it proves: tools/rig/fixtures/y3/lens-return.js. PROOF rows fail on 31b1632, where no return visit exists.
// Run: powershell -NoProfile -ExecutionPolicy Bypass -File tools/rig/run.ps1 -Suite lens-return-sync-laptop -Tree . -Label HEAD -Out <log>
// Rig code, not app code: the app's ES3 rule does not bind it.
'use strict';

rigSuite(async function () {
  (0, eval)(await (await fetch('/__rig/fixtures/y3/lens-kit.js', { cache: 'no-store' })).text());
  (0, eval)(await (await fetch('/__rig/fixtures/y3/lens-return.js', { cache: 'no-store' })).text());
  await LensReturnSync('laptop');
});
