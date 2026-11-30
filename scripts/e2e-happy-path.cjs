// Browser test for the happy path (step 2). Needs Playwright and a running dev server.
// Run: npm run dev, then: node scripts/e2e-happy-path.cjs [screenshot folder]
const { chromium } = require('playwright');
const out = process.argv[2] || require('os').tmpdir();
const url = process.env.URL || 'http://localhost:5173';
const results = [];
const check = (label, ok, extra = '') => results.push(`${ok ? 'PASS' : 'FAIL'}  ${label}${extra ? '  — ' + extra : ''}`);
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1280, height: 960 } });
  const audit = await require('./audit.cjs').attach(p, 'happy-path');
  const external = [], errors = [];
  p.on('request', r => { const u = new URL(r.url()); if (!['localhost', '127.0.0.1'].includes(u.hostname)) external.push(r.url()); });
  p.on('pageerror', e => errors.push(e.message));
  p.on('console', m => { if (m.type() === 'error' || m.type() === 'warning') errors.push(m.text()); });
  await p.goto(url, { waitUntil: 'networkidle' });
  const shot = (n) => p.locator('.phone').screenshot({ path: `${out}/${n}.png` });
  const text = () => p.locator('.phone').innerText();
  // Wait for any page slide to finish (the outgoing snapshot is gone).
  const settle = () => p.locator('.page[aria-hidden]').waitFor({ state: 'detached', timeout: 3000 });
  const has = async (s) => (await settle(), await text()).replace(/\s+/g, ' ').includes(s);
  // Each action button's label, with its caption (cost, undo time) after " / ".
  const actionLabels = async () => (await settle(), p.$$eval('.actions button', (bs) => bs.map((b) => {
    const n = b.getAttribute('aria-describedby');
    const t = b.innerText.trim().replace(/\s+/g, ' ');
    return n ? `${t} / ${document.getElementById(n).innerText.trim().replace(/\s+/g, " ")}` : t;
  })));

  // --- Timed happy path, clicking like a person (short human pauses) ---
  const pause = () => p.waitForTimeout(600);
  await shot('1-lock');
  check('S1 push copy (no amounts on the lock screen)', await has('Payment declined at Lidl: not enough money in Current. Tap to see why and fix it.'));
  const t0 = Date.now();
  await p.getByRole('button', { name: /Clarium notification/ }).click(); await pause();
  await shot('2-decline');
  check('Decline title', await has('Not enough money in Current'));
  check('Decline: the payment leads (Declined), then the reason, then the balances', await has('€42.60 Declined Lidl · Sat 11:42 Not enough money in Current In Current €48.20 Held for Netflix Pending −€30.00 Available €18.20 Still needed €24.40'));
  check('Primary button', await has('Move €25 from Savings (free)'));
  check('AI pill on the Ask Clarium Assistant button', await has('Ask Clarium Assistant AI') && !(await has('You can turn it off in Settings.')));
  const btns = await actionLabels();
  check('One clear fix: Move · Ask Clarium Assistant · Talk to us (decision 51)', JSON.stringify(btns) === JSON.stringify(['Move €25 from Savings (free)', 'Ask Clarium Assistant AI', 'Talk to us']), JSON.stringify(btns));
  check('"This €42.60 payment wasn\'t charged." under "Balances as of 11:42"', await has("Balances as of 11:42 This €42.60 payment wasn't charged."));
  check('Heading has focus on arrival', await p.evaluate(() => document.activeElement?.id === 'decline-title'));
  const tabOrder = [];
  await p.locator('.actions .btn-primary').focus();
  for (let i = 0; i < 3; i++) {
    tabOrder.push(await p.evaluate(() => document.activeElement.getAttribute('aria-label') || document.activeElement.innerText.trim()));
    await p.keyboard.press('Tab');
  }
  check('Keyboard order: Move, Ask Clarium Assistant, Talk to us', JSON.stringify(tabOrder) === JSON.stringify(['Move €25 from Savings (free)', 'Ask Clarium Assistant (AI)', 'Talk to us']), JSON.stringify(tabOrder));
  // Back on the decline → Transactions (decision 53), and the Lidl row opens it again.
  await p.getByRole('button', { name: 'Back' }).click(); await pause();
  check('Back → Transactions', (await (await settle(), p.locator('h1').innerText())) === 'Transactions');
  check('Transactions: Lidl declined, Netflix pending, two that went through, then Talk to us', await has('Transactions Lidl Sat 11:42 €42.60 Declined Netflix −€30.00 Pending Bus fare Fri 18:05 −€2.40 Pharmacy Fri 09:14 −€8.90 Talk to us'));
  await shot('2b-transactions');
  await p.getByRole('button', { name: 'Open the declined Lidl payment' }).click(); await pause();
  check('Lidl row → the decline screen', (await (await settle(), p.locator('h1').innerText())).replace(/\s+/g, ' ') === 'Not enough money in Current');
  await p.getByRole('button', { name: 'Move €25 from Savings (free)' }).click(); await pause();
  await shot('3-confirm');
  check('Confirm title', await has('Move €25 from Savings to Current?'));
  check('You need €24.40.', await has('You need €24.40.'));
  check('Free and Instant as pills by the button', (await p.locator('.app-footer .pill').allInnerTexts()).map((t) => t.trim()).join(' · ') === 'Free · Instant');
  check('Stepper minus disabled at €25', await p.getByRole('button', { name: '€5 less' }).isDisabled());
  check('Screen 2 main button reads "Move €25" (decision 61)', (await p.locator('.app-footer .btn-primary').innerText()) === 'Move €25');
  await p.getByRole('button', { name: /^(Confirm with Face ID|Move €\d+)$/ }).click();
  await p.waitForTimeout(300); await shot('4-faceid');
  check('Face ID shows scanning', await has('Face ID'));
  const seen2 = new Set();
  for (let i = 0; i < 12; i++) { seen2.add(await p.locator('.page:not([aria-hidden]) .app-footer .btn-primary').first().innerText().catch(() => '')); await p.waitForTimeout(100); }
  check('Screen 2 never shows "€25 moved" or "Moving…": Face ID, then Done', ![...seen2].some((t) => /moved|Moving/.test(t)), [...seen2].join(' | '));
  await p.getByRole('heading', { name: /€\d+ moved/ }).waitFor(); await p.waitForTimeout(400);
  const faceMs = Date.now();
  await shot('5-done');
  const elapsed = (Date.now() - t0) / 1000;
  check('Done title', await has('€25 moved. Now tap your card at the till again.'));
  check('Available in Current: €43.20', await has('Available in Current: €43.20'));
  check('Undo: a link on the balance card, named "Undo moving €25", 48px; Done is the main button (decision 61)', (await p.locator('.available-row .undo-link').getAttribute('aria-label')) === 'Undo moving €25' && (await p.locator('.undo-link').boundingBox()).height >= 48 && (await p.locator('.page:not([aria-hidden]) .app-footer .btn-primary').innerText()) === 'Done' && !(await has('Undo this move')));
  check('After-the-win offer', await has('Want a heads-up when your balance gets low?'));
  check(`Happy path under 30 s`, elapsed < 30, `${elapsed.toFixed(1)} s from push tap to Done, with human pauses`);

  // Events so far
  const ev = await p.evaluate(() => window.__clariumEvents.entries().map(e => e.name + (e.detail ? ':' + e.detail : '') + '@' + e.t));
  const evNames = ev.map(e => e.split('@')[0]);
  check('Events logged in order', JSON.stringify(evNames) === JSON.stringify(['decline_shown:push', 'push_opened', 'fix_tapped:move', 'faceid_ok', 'fix_done:move', 'retry_success:simulated', 'time_to_fix:' + ev[6]?.split(':')[1]?.split('@')[0]]), ev.join(', '));
  const sum = await p.evaluate(() => window.__clariumEvents.summary());
  check('Summary: Fixed yes, time to fix set', sum.fixed === 'yes' && sum.timeToFix.endsWith('s'), JSON.stringify(sum));

  // Offer: answer once, it goes away
  await p.getByRole('button', { name: 'Not now' }).click();
  check('Offer: the question goes after the answer', !(await has('Want a heads-up')));
  const headsUp = () => p.getByRole('switch', { name: /Heads-up when Current drops below/ });
  check('Offer: Not now → the card becomes a switch, Off', (await headsUp().getAttribute('aria-checked')) === 'false');
  await headsUp().click();
  check('Offer: she can change her mind (switch → On)', (await headsUp().getAttribute('aria-checked')) === 'true' && (await p.locator('.phone-slot').getAttribute('data-low-balance-alert')) === 'on');
  await headsUp().click();
  await shot('6-done-after-offer');

  // Undo
  await p.getByRole('button', { name: /^Undo moving €\d+$/ }).click(); await pause();
  await shot('7-after-undo');
  check('Undo notice', await has('Move undone. €25 is back in Savings.'));
  check('Balances reset after undo', await has('€42.60 Declined Lidl · Sat 11:42') && await has('In Current €48.20 Held for Netflix Pending −€30.00 Available €18.20 Still needed €24.40'));
  const sum2 = await p.evaluate(() => window.__clariumEvents.summary());
  check('Undo sets Fixed back to no', sum2.fixed === 'no', JSON.stringify(sum2));

  // Stepper to €40: Done follows the amount; offer not asked again
  await p.getByRole('button', { name: 'Move €25 from Savings (free)' }).click(); await pause();
  for (let i = 0; i < 3; i++) await p.getByRole('button', { name: '€5 more' }).click();
  check('Stepper €5 steps → €40', await has('Move €40 from Savings to Current?'));
  await p.getByRole('button', { name: /^(Confirm with Face ID|Move €\d+)$/ }).click();
  await p.getByRole('heading', { name: /€\d+ moved/ }).waitFor(); await p.waitForTimeout(400);
  check('Done follows amount', await has('€40 moved. Now tap your card at the till again.'));
  check('Available after €40 = €58.20', await has('Available in Current: €58.20'));
  check('Offer asked only once (the switch shows instead)', !(await has('Want a heads-up')) && (await headsUp().count()) === 1);

  // Stepper max = €620
  await p.reload({ waitUntil: 'networkidle' });
  await p.getByRole('button', { name: /Clarium notification/ }).click();
  await p.getByRole('button', { name: 'Move €25 from Savings (free)' }).click();
  for (let i = 0; i < 130; i++) { const plus = p.getByRole('button', { name: '€5 more' }); if (await plus.isDisabled()) break; await plus.click(); }
  check('Stepper stops at €620', await has('Move €620 from Savings to Current?') && await p.getByRole('button', { name: '€5 more' }).isDisabled());

  // Talk to us from every screen built so far
  const talkFrom = {};
  await p.reload({ waitUntil: 'networkidle' });
  await p.getByRole('button', { name: /Clarium notification/ }).click();
  for (const [name, setup] of [
    ['decline', async () => {}],
    ['confirm', async () => p.getByRole('button', { name: 'Move €25 from Savings (free)' }).click()],
  ]) {
    await setup();
    await p.getByRole('button', { name: 'Talk to us' }).click();
    talkFrom[name] = await has('Connecting you to our team.');
    await p.getByRole('button', { name: 'Back' }).click();
  }
  await p.getByRole('button', { name: /^(Confirm with Face ID|Move €\d+)$/ }).click();
  await p.waitForTimeout(200);
  talkFrom.faceid = await p.locator('.faceid').getByRole('button', { name: 'Talk to us' }).isVisible();
  await p.getByRole('heading', { name: /€\d+ moved/ }).waitFor(); await p.waitForTimeout(400);
  await p.getByRole('button', { name: 'Talk to us' }).click();
  talkFrom.done = await has('Connecting you to our team.');
  await shot('8-handover');
  await p.getByRole('button', { name: 'Back' }).click();
  await p.reload({ waitUntil: 'networkidle' });
  await p.getByRole('button', { name: /Clarium notification/ }).click();
  // Pay another way is no longer on the normal decline (decision 51): reach it through the assistant (C5).
  await p.getByRole('button', { name: 'Ask Clarium Assistant (AI)' }).click();
  await p.getByLabel('Type a message').fill('I have cash');
  await p.getByRole('button', { name: 'Send' }).click();
  await p.getByRole('heading', { name: 'Pay with cash or another card.' }).waitFor({ timeout: 6000 });
  await shot('9-payother');
  check('Pay another way: C5 line + offer', await has('Pay with cash or another card.') && await has('Want a heads-up when your Current balance gets low?'));
  // ---- Navigation (decision 54): Close on Done → Transactions, with the move listed ----
  await p.reload({ waitUntil: 'networkidle' });
  await p.getByRole('button', { name: /Clarium notification/ }).click();
  await p.getByRole('button', { name: 'Move €25 from Savings (free)' }).click(); await pause();
  await p.getByRole('button', { name: /^(Confirm with Face ID|Move €\d+)$/ }).click();
  await p.getByRole('heading', { name: /€\d+ moved/ }).waitFor(); await p.waitForTimeout(400);
  await p.getByRole('button', { name: 'Close' }).click(); await pause();
  check('Done → Close → Transactions, the move on top', (await (await settle(), p.locator('h1').innerText())) === 'Transactions' && await has('From Savings Sat 11:42 +€25.00 Lidl'));
  await p.getByRole('button', { name: 'Talk to us' }).click();
  talkFrom.payother = await has('Connecting you to our team.');
  check('Talk to us reachable from every screen so far', Object.values(talkFrom).every(Boolean), JSON.stringify(talkFrom));

  // Keyboard only: Tab to the push, Enter, Tab to primary, Enter
  await p.reload({ waitUntil: 'networkidle' });
  await p.keyboard.press('Tab'); await p.keyboard.press('Enter');
  await p.waitForTimeout(200);
  await p.keyboard.press('Tab'); await p.keyboard.press('Enter');
  await p.waitForTimeout(200);
  check('Keyboard: push → decline → confirm', await has('Move €25 from Savings to Current?'));

  // Touch targets and text size
  const small = await p.evaluate(() => [...document.querySelectorAll('.phone button')].filter(b => { const r = b.getBoundingClientRect(); return r.height < 48 || r.width < 48; }).map(b => b.innerText || b.getAttribute('aria-label')));
  check('All buttons at least 48 × 48', small.length === 0, small.join(', '));

  // ---- Undo is offered for 10 minutes, then the link goes (decision 61) ----
  {
    const q = await b.newPage({ viewport: { width: 1440, height: 900 } });
    await q.clock.install();
    await q.goto(url, { waitUntil: 'networkidle' });
    await q.getByRole('button', { name: /Clarium notification/ }).click();
    await q.getByRole('button', { name: 'Move €25 from Savings (free)' }).click();
    await q.getByRole('button', { name: 'Move €25', exact: true }).click();
    await q.getByRole('heading', { name: '€25 moved.' }).waitFor({ timeout: 8000 });
    check('Undo link there just after the move', (await q.locator('.undo-link').count()) === 1);
    await q.clock.fastForward('09:50');
    check('…still there at 9 min 50 s', (await q.locator('.undo-link').count()) === 1);
    await q.clock.fastForward('00:15');
    await q.waitForTimeout(100);
    check('…gone after 10 minutes; the balance card stays', (await q.locator('.undo-link').count()) === 0 && (await q.locator('.available-row').innerText()).includes('Available in Current: €43.20'));
    await q.close();
  }
  check('No requests outside localhost', external.length === 0, external.join(', '));
  check('No console errors or warnings', errors.length === 0, errors.join(' | '));
  console.log(results.join('\n'));
  if (results.some(r => r.startsWith('FAIL'))) process.exitCode = 1;
  await audit.dump();
  await b.close();
})().catch(e => { console.log(results.join('\n')); console.error('SCRIPT ERROR', e.message); process.exit(1); });
