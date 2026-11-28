// Browser test for the last skills-review changes (decisions 43–44): the
// lock-screen push without amounts, the reason after "Was this helpful? No",
// "Balances as of 11:42", and the optional scenarios H and I.
// Run: npm run dev, then: node scripts/e2e-extras.cjs [screenshot folder]
const { chromium } = require('playwright');
const path = require('path');
const out = process.argv[2] || require('os').tmpdir();
const url = process.env.URL || 'http://localhost:5173';
const results = [];
const check = (label, ok, extra = '') => results.push(`${ok ? 'PASS' : 'FAIL'}  ${label}${extra ? '  — ' + extra : ''}`);

(async () => {
  const root = path.resolve(__dirname, '..');
  const C = await import(path.join(root, 'src/copy.js'));
  const { freshData } = await import(path.join(root, 'src/data.js'));
  const d = freshData();
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1440, height: 900 } });
  const audit = await require('./audit.cjs').attach(p, 'extras');
  const errors = [], external = [];
  p.on('pageerror', (e) => errors.push(e.message));
  p.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') errors.push(m.text()); });
  p.on('request', (r) => { const u = new URL(r.url()); if (!['localhost', '127.0.0.1'].includes(u.hostname)) external.push(r.url()); });
  const phone = () => p.locator('.phone');
  const settle = () => p.locator('.page[aria-hidden]').waitFor({ state: 'detached', timeout: 3000 });
  const has = async (s) => (await settle(), (await phone().innerText()).replace(/\s+/g, ' ').includes(s));
  const key = async (k) => { await p.locator('body').click({ position: { x: 5, y: 5 } }); await p.keyboard.press(k); await p.waitForTimeout(250); };
  const events = () => p.evaluate(() => window.__clariumEvents.entries().map((e) => e.name + (e.detail ? ':' + e.detail : '')));
  const shot = (n) => phone().screenshot({ path: `${out}/${n}.png` });

  await p.goto(url, { waitUntil: 'networkidle' });

  // 1. Privacy: the push shows no amounts or balance.
  const push = (await p.getByRole('button', { name: /Clarium notification/ }).innerText()).replace(/\s+/g, ' ');
  check('S1: "Payment declined at Lidl: not enough money in Current. Tap to see why and fix it."', push.includes(C.alerts.S1(d)), push);
  check('S1: no amounts or balance on the lock screen', !/€|\d+\.\d\d/.test((await phone().innerText()).replace('11:42', '')));
  await shot('x-lock');

  // 3. Freshness, after unlock (the amounts show only now).
  await p.getByRole('button', { name: /Clarium notification/ }).click();
  check('Decline: the amounts show after unlock', await has('€42.60') && await has('€24.40'));
  check('Decline: "Balances as of 11:42" under the money card', await has('Balances as of 11:42'));
  await shot('x-decline');

  // 2. Feedback after "No".
  await key('d');
  await key('3');
  await p.locator('.bubble-ai[data-reply="C1"]').waitFor({ timeout: 8000 });
  await p.waitForTimeout(1500);
  const reply = p.locator('.bubble-ai[data-reply="C1"]');
  await reply.getByRole('button', { name: 'No', exact: true }).click();
  const row = (await reply.innerText()).replace(/\s+/g, ' ');
  check('No → "What went wrong? Wrong answer · Not what I asked · Didn\'t help"', row.includes("What went wrong? Wrong answer · Not what I asked · Didn't help"), row);
  check('No → helpful_no logged at once (the reason is optional)', (await events()).includes('helpful_no'));
  const trace = () => p.locator('.trace-card.is-latest').innerText();
  await p.waitForTimeout(300);
  check('Trace: Feedback "no"', /Feedback:\s*no\b/.test(await trace()));
  await reply.getByRole('button', { name: 'Not what I asked' }).click();
  check('Reason → "Thanks, that helps us improve."', (await reply.innerText()).includes(C.feedback.thanks));
  check('Reason added to helpful_no in the Events log', (await events()).includes('helpful_no:Not what I asked') && (await events()).filter((e) => e.startsWith('helpful_no')).length === 1);
  // The trace column updates a moment after the tap: wait for it.
  await p.locator('.trace-card.is-latest', { hasText: 'no: Not what I asked' }).waitFor({ timeout: 2000 }).catch(() => {});
  check('Reason shows in the logic trace', /Feedback:\s*no: Not what I asked/.test(await trace()), (await trace()).replace(/\s+/g, ' ').slice(-60));
  await shot('x-feedback');

  // H: gambling block.
  await key('h');
  check('H: "Your gambling block stopped this payment."', (await (await settle(), p.locator('h1')).innerText()) === C.extraScenarios.blockTitle);
  check('H: "Turning the block off takes 48 hours (example)" and the helpline', await has('Turning the block off takes 48 hours (example)') && await has('Support: National Gambling Helpline'));
  check('H: no fix button, no assistant, no credit', (await p.locator('.phone .btn-primary').count()) === 0 && !(await has('Ask Clarium Assistant')) && !(await has('overdraft')) && !(await has('Move €')));
  check('H: Talk to us', await p.locator('.phone').getByRole('button', { name: 'Talk to us' }).isVisible());
  check('H: the payment is to an online casino (not Lidl)', await has('Online casino'));
  await shot('x-h');
  await p.locator('.phone').getByRole('button', { name: 'Talk to us' }).click();
  check('H: the handover gives the block as the reason, and no Move button', await has('Your gambling block stopped this payment.') && (await p.locator('.phone .btn-primary').count()) === 0);

  // I: repeated shortfalls.
  await key('i');
  await p.getByRole('button', { name: /Clarium notification/ }).click();
  check('I: "Money feeling tight? We can help you look at your options."', await has(C.extraScenarios.tight));
  check('I: the free fix is still first, and no credit', (await p.locator('.phone .btn-primary').innerText()) === 'Move €25 from Savings (free)' && !(await has('overdraft')));
  await shot('x-i');
  await p.locator('.tight-card').getByRole('button', { name: 'Talk to us' }).click();
  check('I: its Talk to us opens the handover', (await (await settle(), p.locator('h1')).innerText()) === 'Connecting you to our team.');

  // H and I keys only with the panel open.
  await key('0');
  await key('d');
  await key('h');
  check('H does nothing while the panel is closed', await has(C.alerts.S1(d)));

  check('No requests outside localhost', external.length === 0, external.join(', '));
  check('No console errors or warnings', errors.length === 0, errors.join(' | '));
  console.log(results.join('\n'));
  if (results.some((r) => r.startsWith('FAIL'))) process.exitCode = 1;
  await audit.dump();
  await b.close();
})().catch((e) => { console.log(results.join('\n')); console.error('SCRIPT ERROR', e.message); process.exit(1); });
