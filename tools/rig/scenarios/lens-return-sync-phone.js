// Praxis rig -- suite lens-return-sync-phone: A RETURN VISIT AND A SECOND DEVICE, the phone back first; a Later that writes, caught (Issues #123, v3.366; docs/checkpoints/lens-sky-return.md).
// The body and what it proves: tools/rig/fixtures/y3/lens-return.js. PROOF rows fail on 31b1632, where no return visit exists.
// Run: powershell -NoProfile -ExecutionPolicy Bypass -File tools/rig/run.ps1 -Suite lens-return-sync-phone -Tree . -Label HEAD -Out <log>
// Rig code, not app code: the app's ES3 rule does not bind it.
'use strict';

rigSuite(async function () {
  (0, eval)(await (await fetch('/__rig/fixtures/y3/lens-kit.js', { cache: 'no-store' })).text());
  (0, eval)(await (await fetch('/__rig/fixtures/y3/lens-return.js', { cache: 'no-store' })).text());
  await LensReturnSync('phone');
});
