// deep-read-background.js -- Y1a: one deep-read step, run in a BACKGROUND function
// (the "-background" name makes it one: up to 15 minutes, the caller gets 202 at
// once). Only claude-proxy starts it, with a job it created and a signature under
// the service account's key (./lib/deep-read.js runJob). It NEVER throws: Netlify
// retries a background function that errors, and a retry would be a second paid
// call -- so every failure is written to the held job as a named status instead.
var deepRead = require('./lib/deep-read.js');

exports.handler = async function (event) {
  try {
    var outcome = await deepRead.runJob(event, Date.now());
    console.log('deep-read-background: ' + outcome);
  } catch (e) {
    try { console.error('deep-read-background: ' + (e && e.message)); } catch (e2) {}
  }
  return { statusCode: 200, body: '' };
};
