// Praxis rig -- sayback-measure.js: THE MEASUREMENT OF YUMI'S LINE (Y4a, the GO's addition B). Not a suite: it makes about
// 20 REAL calls (Sonnet 4.6, under 1.5 cents each by estimate), so nothing runs it by itself and no page of the app loads it.
// It is run once, by hand, in a browser where Preston has signed the test account in, on a build that has js/talk.js:
// evaluate this file's text, then `await __sayMeasure()`. Every answer below is made up. It reports each reply, shown or
// not, and the rule that refused it (talkSayWhy). It changes nothing and saves nothing; the calls count towards that account's day.
window.__sayMeasure = async function () {
  'use strict';
  const A = [
    [0, 'I want to be surprised. Mostly I look for the feeling that someone thought my thoughts before I did.'],
    [0, 'Company. I live alone and a good novel is like having someone in the next room.'],
    [0, 'Honestly I just want to switch off after work, so anything with a decent plot and no homework.'],
    [0, 'Arguments I can lose. If a book does not change my mind about something I feel cheated.'],
    [0, 'I am hoping to find language for things I felt as a child and never managed to say to my parents.'],
    [0, 'Facts, mainly. Military history, trains, how bridges stay up. I like knowing how things work.'],
    [0, 'To rest.'],
    [1, 'That forgiveness is not weakness. My father never forgave anyone and it cost him everybody.'],
    [1, 'That most people are doing their best, even the ones who hurt us. My sister thinks I am naive.'],
    [1, 'I believe God is real and that he is not very interested in politics. That annoys both halves of my family.'],
    [1, 'I do not think everyone should go to college. I teach high school, so this is not a popular thing to say in the staff room.'],
    [1, 'That animals grieve. I farmed for thirty years and I have seen it more times than I can count.'],
    [1, 'That you can love a country and still be ashamed of it.'],
    [1, 'Money matters more than people admit. I grew up without it and I will not pretend otherwise.'],
    [2, 'I am a nurse on nights. I read on my breaks, mostly poetry, because I can finish one before the bell goes.'],
    [2, 'Retired electrician, widower, two grandkids. I started reading properly at sixty-one and I am making up for lost time.'],
    [2, 'I care about justice and good bread. I am dyslexic, so audiobooks count, please do not tell me they do not.'],
    [2, 'I moved here from Lagos at nineteen and I still dream in two languages. I want my children to have both.'],
    [2, 'There is not much to say really. I work in insurance, I run, I like quiet people.'],
    [2, 'I lost my faith about four years ago and I am trying to work out what to keep. Books help more than people do right now.']
  ];
  const out = { shown: 0, fixed: 0, rows: [] };
  for (const a of A) {
    let s = '', why = '', t0 = Date.now();
    try {
      const j = await _yumiWithTimeout(aiProxyFetch({ model: YUMI_WEB_MODEL, max_tokens: 100, system: TALK_SAY_SYSTEM,
        messages: [{ role: 'user', content: 'Your question: ' + DEEP_READ_QUESTIONS[a[0]] + '\n\nTheir answer:\n' + a[1] }] }), TALK_SAY_LIMIT);
      s = (j && j.content && j.content[0] && j.content[0].text) || '';
      why = talkSayWhy(s) || ((j.stop_reason && j.stop_reason !== 'end_turn') ? 'not finished' : '');
    } catch (e) { why = (e && e.message === 'gate timeout') ? 'late' : 'failed: ' + String((e && (e.code || e.message)) || e); }
    out[why ? 'fixed' : 'shown']++;
    out.rows.push({ q: a[0] + 1, ms: Date.now() - t0, shown: !why, why: why, line: s });
  }
  return out;
};
