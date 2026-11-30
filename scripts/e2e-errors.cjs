// Browser test for step 5 and the 27 Nov answers: E3 offline banner, E5 data
// can't load, C14 in scenario 8, "No cost from us" on every decline screen,
// error_shown events, and "Talk to us" from every screen.
// Needs Playwright and a running dev server.
// Run: npm run dev, then: node scripts/e2e-errors.cjs [screenshot folder]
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
  const audit = await require('./audit.cjs').attach(p, 'errors');
  const external = [], errors = [];
  p.on('request', (r) => { const u = new URL(r.url()); if (!['localhost', '127.0.0.1'].includes(u.hostname)) external.push(r.url()); });
  p.on('pageerror', (e) => errors.push(e.message));
  p.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') errors.push(m.text()); });

  const phone = () => p.locator('.phone');
  const text = async () => (await phone().innerText()).replace(/\s+/g, ' ');
  // Wait for any page slide to finish (the outgoing snapshot is gone).
  const settle = () => p.locator('.page[aria-hidden]').waitFor({ state: 'detached', timeout: 3000 });
  const has = async (s) => (await settle(), await text()).replace(/\s+/g, ' ').includes(s);
  // Each action button's label, with its caption (cost, undo time) after " / ".
  const actionLabels = async () => (await settle(), p.$$eval('.actions button', (bs) => bs.map((b) => {
    const n = b.getAttribute('aria-describedby');
    const t = b.innerText.trim().replace(/\s+/g, ' ');
    return n ? `${t} / ${document.getElementById(n).innerText.trim().replace(/\s+/g, " ")}` : t;
  })));
  const shot = (n, full) => (full ? p.screenshot({ path: `${out}/${n}.png` }) : phone().screenshot({ path: `${out}/${n}.png` }));
  const events = () => p.evaluate(() => window.__clariumEvents.entries().map((e) => e.name + (e.detail ? ':' + e.detail : '')));
  const key = async (k) => { await p.locator('body').click({ position: { x: 5, y: 5 } }); await p.keyboard.press(k); await p.waitForTimeout(150); };
  const push = () => p.getByRole('button', { name: /Clarium notification/ }).click();
  const lastAi = () => p.locator('.bubble-ai').last().locator('p').innerText();
  const waitReply = (id, n = 1) => p.waitForFunction(([id, n]) => document.querySelectorAll(`.bubble-ai[data-reply="${id}"]`).length >= n, [id, n], { timeout: 6000 });
  const traceRow = async (row) => (await p.locator('.trace-card').first().locator(`.trace-${row} dd`).innerText()).trim();
  const tab = (n) => p.getByRole('tab', { name: n }).click();
  const sw = (n) => p.getByRole('switch', { name: n });
  const numbersOnPhone = async () => ((await text()).match(/€\s?\d+(?:[.,]\d+)?/g) || []);

  await p.goto(url, { waitUntil: 'networkidle' });
  await key('d');

  // ---- "No cost from us" under Pay another way, on every decline screen ----
  const payOtherLabel = async () => (await actionLabels()).find((t) => t.startsWith('Pay another way')).replace(' / ', ' ');
  await key('1'); await push();
  check('Decline (normal): no Pay another way, one clear fix (decision 51)', !(await actionLabels()).some((t) => t.startsWith('Pay another way')));
  await key('2'); await push();
  check('Decline (credit only): Pay another way / No cost from us', (await payOtherLabel()) === 'Pay another way (no cost from us)');
  await key('8'); await push();
  check('Decline (reason not stated): Pay another way / No cost from us', (await payOtherLabel()) === 'Pay another way (no cost from us)');

  // ---- Scenario 8: Ask a question → C14 ----
  check('8 Ask a question is back', await p.getByRole('button', { name: 'Ask Clarium Assistant (AI)' }).isVisible());
  check('8 error_shown E4 logged', (await events()).includes('error_shown:E4'));
  await p.getByRole('button', { name: 'Ask Clarium Assistant (AI)' }).click();
  await p.getByLabel('Type a message').fill('why was it declined?');
  await p.getByRole('button', { name: 'Send' }).click();
  await p.locator('.chat-thinking', { hasText: 'Checking your balance…' }).waitFor({ timeout: 2000 });
  await waitReply('C14');
  check('8 Typed question → C14, word for word', (await lastAi()) === C.chat.C14(d), await lastAi());
  const q8 = (await p.locator('.quick .chip').allInnerTexts()).join(' · ');
  check('8 C14 buttons: Talk to a person · Pay another way', q8 === 'Talk to a person · Pay another way', q8);
  check('8 Trace: Intent is what she asked', (await traceRow('intent')) === 'Question ("why was it declined?")');
  check('8 Trace: Context', (await traceRow('context')) === 'reason code missing · available €18.20');
  check('8 Trace: Guidance', (await traceRow('guidance')) === "says it can't see the reason");
  check('8 Trace: Action none', (await traceRow('action')) === 'none');
  check('8 Trace: Escalation', (await traceRow('escalation')) === 'reason unknown → offer a person');
  await shot('e-c14', true);
  await p.getByRole('button', { name: 'Talk to a person' }).click();
  await p.getByRole('heading', { name: 'Connecting you to our team.' }).waitFor({ timeout: 4000 });
  check('8 C14 → Talk to a person reaches the handover', await has('Connecting you to our team.'));
  await key('8'); await push();
  await p.getByRole('button', { name: 'Ask Clarium Assistant (AI)' }).click();
  await p.getByRole('button', { name: 'Why was it declined?' }).click();
  await waitReply('C14');
  check('8 The "Why was it declined?" button also gets C14 (never C1)', (await lastAi()) === C.chat.C14(d));
  await p.getByLabel('Type a message').fill("I didn't make this payment");
  await p.getByRole('button', { name: 'Send' }).click();
  await waitReply('C6');
  check('8 Fraud words still win first (C6)', (await lastAi()) === C.chat.C6);

  // ---- E3: offline banner ----
  await key('1');
  await tab('Errors');
  await sw('E3 Offline').click();
  check('E3 banner on the lock screen', await has(C.errors.E3));
  check('E3 error_shown logged', (await events()).includes('error_shown:E3'));
  await push();
  check('E3 banner on the decline screen, title still visible', await has(C.errors.E3) && await p.getByRole('heading', { name: 'Not enough money in Current' }).isVisible());
  await shot('e-e3-decline');
  await p.getByRole('button', { name: 'Move €25 from Savings (free)' }).click();
  check('E3 banner on Confirm', await has(C.errors.E3));
  await p.getByRole('button', { name: /^(Confirm with Face ID|Move €\d+)$/ }).click();
  await p.getByRole('heading', { name: /€\d+ moved/ }).waitFor(); await p.waitForTimeout(400);
  check('E3 the fix still goes through: "€25 moved"', await has('€25 moved. Now tap your card at the till again.') && await has(C.errors.E3));
  await shot('e-e3-done');
  await sw('E3 Offline').click();
  check('E3 off: banner gone', !(await has(C.errors.E3)));

  // ---- E5: data can't load ----
  await key('1');
  await tab('Errors');
  await sw("E5 Data can't load").click();
  await push();
  check('E5 skeleton first (busy, no numbers)', (await p.locator('[aria-busy="true"]').count()) === 1 && (await p.locator('.skel').count()) > 0);
  check('E5 Talk to us reachable during the skeleton', await p.getByRole('button', { name: 'Talk to us' }).isVisible());
  await shot('e-e5-skeleton');
  await p.getByRole('heading', { name: 'Not enough money in Current' }).waitFor({ timeout: 3000 });
  check('E5 then the title, then C13 inline', await has(C.chat.C13));
  const e5btns = await actionLabels();
  check('E5 buttons: Move money · Pay another way (no cost from us) · Ask a question · Talk to us', e5btns.join(' · ') === 'Move money · Pay another way (no cost from us) · Ask Clarium Assistant AI · Talk to us', e5btns.join(' · '));
  const e5nums = await numbersOnPhone();
  check('E5 never a guessed number: only the payment amount shows', e5nums.join() === '€42.60', e5nums.join());
  check('E5 error_shown logged', (await events()).includes('error_shown:E5'));
  await shot('e-e5-decline');
  await p.getByRole('button', { name: 'Ask Clarium Assistant (AI)' }).click();
  await p.getByRole('button', { name: 'Will it cost me?' }).click();
  await p.locator('.chat-thinking', { hasText: 'Checking your balance…' }).waitFor({ timeout: 2000 });
  await waitReply('C13');
  check('E5 chat: C13 after its thinking line', (await lastAi()) === C.chat.C13);
  check("E5 chat trace: balance can't load", (await traceRow('context')).startsWith("balance can't load"));
  await p.keyboard.press('Escape'); await p.waitForTimeout(400);
  await p.getByRole('button', { name: 'Move money' }).click();
  check('E5 Confirm: amount editable, starts at €45 (payment rounded up), no "You need"', await has('Move €45 from Savings to Current?') && !(await has('You need')));
  await p.getByRole('button', { name: '€5 more' }).click();
  check('E5 Confirm: stepper works (€50)', await has('Move €50 from Savings to Current?'));
  await p.getByRole('button', { name: /^(Confirm with Face ID|Move €\d+)$/ }).click();
  await p.getByRole('heading', { name: /€\d+ moved/ }).waitFor(); await p.waitForTimeout(400);
  check('E5 Done: "€50 moved", no Available line (unknown)', await has('€50 moved. Now tap your card at the till again.') && !(await has('Available in Current')));
  await sw("E5 Data can't load").click();

  // ---- error_shown for E1 and E2 ----
  await key('6'); await push();
  await p.getByRole('button', { name: 'Move €25 from Savings (free)' }).click();
  await p.getByRole('button', { name: /^(Confirm with Face ID|Move €\d+)$/ }).click();
  await p.getByRole('heading', { name: /didn't go through/ }).waitFor({ timeout: 4000 });
  check('E1 error_shown logged', (await events()).includes('error_shown:E1'));
  await key('7'); await push();
  await p.getByRole('button', { name: 'Move €25 from Savings (free)' }).click();
  await p.getByRole('button', { name: /^(Confirm with Face ID|Move €\d+)$/ }).click();
  await p.getByRole('heading', { name: 'Enter your PIN' }).waitFor({ timeout: 4000 });
  for (const c of '000000000000') await p.getByRole('button', { name: c, exact: true }).click();
  await p.getByRole('heading', { name: "For your security, we've paused this." }).waitFor({ timeout: 4000 });
  check('E2 error_shown logged', (await events()).includes('error_shown:E2'));

  // ---- "Talk to us" from every screen ----
  const reach = {};
  const talkHere = async (name) => {
    const btn = p.locator('.phone').getByRole('button', { name: 'Talk to us' }).first();
    reach[name] = await btn.isVisible();
  };
  await key('1');
  reach.lock = (await p.getByRole('button', { name: /Clarium notification/ }).isVisible()); // decision 17: the push is the route in
  await push(); await talkHere('decline');
  await p.getByRole('button', { name: 'Settings' }).click(); await talkHere('settings');
  await p.getByRole('button', { name: 'Back' }).click();
  await p.getByRole('button', { name: 'Back' }).click(); await talkHere('transactions');
  await p.getByRole('button', { name: 'Open the declined Lidl payment' }).click();
  await p.getByRole('button', { name: 'Ask Clarium Assistant (AI)' }).click(); await talkHere('chat');
  await p.getByLabel('Type a message').fill('I have cash'); await p.getByRole('button', { name: 'Send' }).click();
  await p.getByRole('heading', { name: 'Pay with cash or another card.' }).waitFor({ timeout: 6000 }); await talkHere('payother');
  await p.getByRole('button', { name: 'Back' }).click();
  await p.getByRole('button', { name: 'Move €25 from Savings (free)' }).click(); await talkHere('confirm');
  await p.getByRole('button', { name: /^(Confirm with Face ID|Move €\d+)$/ }).click(); await p.waitForTimeout(200); await talkHere('faceid');
  await p.getByRole('heading', { name: /€\d+ moved/ }).waitFor(); await p.waitForTimeout(400); await talkHere('done');
  await p.getByRole('button', { name: 'Talk to us' }).click();
  reach.handover = await has('Connecting you to our team.');
  await key('2'); await push(); await talkHere('decline (credit only)');
  await p.getByRole('button', { name: /Use your overdraft/ }).click(); await talkHere('overdraft confirm');
  await key('4'); await p.getByRole('button', { name: 'Freeze with Face ID' }).waitFor({ timeout: 4000 });
  await p.getByRole('button', { name: 'Freeze with Face ID' }).click();
  await p.getByRole('heading', { name: 'Your card is frozen.' }).waitFor({ timeout: 4000 }); await talkHere('card frozen');
  await key('6'); await push();
  await p.getByRole('button', { name: 'Move €25 from Savings (free)' }).click();
  await p.getByRole('button', { name: /^(Confirm with Face ID|Move €\d+)$/ }).click();
  await p.getByRole('heading', { name: /didn't go through/ }).waitFor({ timeout: 4000 }); await talkHere('E1');
  await key('7'); await push();
  await p.getByRole('button', { name: 'Move €25 from Savings (free)' }).click();
  await p.getByRole('button', { name: /^(Confirm with Face ID|Move €\d+)$/ }).click();
  await p.getByRole('heading', { name: 'Enter your PIN' }).waitFor({ timeout: 4000 }); await talkHere('PIN');
  for (const c of '000000000000') await p.getByRole('button', { name: c, exact: true }).click();
  await p.getByRole('heading', { name: "For your security, we've paused this." }).waitFor({ timeout: 4000 }); await talkHere('E2');
  await key('1'); await tab('Errors'); await sw('E3 Offline').click(); await push(); await talkHere('E3 (offline, decline)');
  await sw('E3 Offline').click();
  await key('8'); await push(); await talkHere('E4 (reason not stated)');
  await key('1'); await tab('Errors'); await sw("E5 Data can't load").click(); await push(); await talkHere('E5 (skeleton)');
  await p.getByRole('heading', { name: 'Not enough money in Current' }).waitFor({ timeout: 3000 }); await talkHere('E5 (decline)');
  await sw("E5 Data can't load").click();
  await key('9');
  reach.sms = await has('or call 0800 000 000'); // decision 17: the number in the message
  const missing = Object.entries(reach).filter(([, v]) => !v).map(([k]) => k);
  check(`"Talk to us" reachable from every screen (${Object.keys(reach).length} screens)`, missing.length === 0, missing.length ? 'missing: ' + missing.join(', ') : Object.keys(reach).join(', '));

  check('No requests outside localhost', external.length === 0, external.join(', '));
  check('No console errors or warnings', errors.length === 0, errors.join(' | '));
  console.log(results.join('\n'));
  if (results.some((r) => r.startsWith('FAIL'))) process.exitCode = 1;
  await audit.dump();
  await b.close();
})().catch((e) => { console.log(results.join('\n')); console.error('SCRIPT ERROR', e.message); process.exit(1); });
