// Browser test for decision 55: the fix inside the chat (a Clarium confirm
// card, Face ID, PIN, E1, Cancel, Change amount, Undo) and the automatic
// top-up offer after the win. Needs Playwright and a running dev server.
// Run: npm run dev, then: node scripts/e2e-chatmove.cjs [screenshot folder]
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
  const credit = freshData(); credit.savings.balance = 0;
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1440, height: 900 } });
  const audit = await require('./audit.cjs').attach(p, 'chatmove');
  const errors = [];
  p.on('pageerror', (e) => errors.push(e.message));
  p.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') errors.push(m.text()); });

  const phone = () => p.locator('.phone');
  const settle = () => p.locator('.page[aria-hidden]').waitFor({ state: 'detached', timeout: 3000 });
  const has = async (s) => (await settle(), await phone().innerText()).replace(/\s+/g, ' ').includes(s);
  const h1 = async () => (await settle(), (await p.locator('.phone .page:not([aria-hidden]) h1').first().innerText()).replace(/\s+/g, ' '));
  const shot = (n) => phone().screenshot({ path: `${out}/${n}.png` });
  const events = () => p.evaluate(() => window.__clariumEvents.entries().map((e) => e.name + (e.detail ? ':' + e.detail : '')));
  const key = async (k) => { await p.locator('body').click({ position: { x: 5, y: 5 } }); await p.keyboard.press(k); await p.waitForTimeout(150); };
  const chips = () => p.locator('.quick .chip').allInnerTexts();
  // Key k → push → Ask Clarium Assistant → "why? I have money" → C1 → the Move chip.
  const toCard = async (k) => {
    await key(k);
    await p.getByRole('button', { name: /Clarium notification/ }).click();
    await p.getByRole('button', { name: 'Ask Clarium Assistant (AI)' }).click();
    await p.getByLabel('Type a message').fill('why? I have money');
    await p.getByRole('button', { name: 'Send' }).click();
    await p.waitForFunction(() => document.querySelectorAll('.bubble-ai[data-reply="C1"]').length === 1, null, { timeout: 8000 });
    await p.getByRole('button', { name: 'Move €25 (free)' }).click();
    await p.locator('.move-card[data-state="open"]').waitFor({ timeout: 3000 });
    await p.waitForTimeout(350);
  };

  await p.goto(url, { waitUntil: 'networkidle' });
  await p.keyboard.press('d');

  // ---- Success, then the offer, then Set it up ----
  await toCard('1');
  check('Move chip keeps her in the chat: a confirm card, not the Confirm screen', (await p.getByRole('dialog').count()) === 1 && (await p.locator('.move-card').count()) === 1);
  const card = (await p.locator('.move-card').innerText()).replace(/\s+/g, ' ');
  check('Card: Clarium label, title, From Savings → To Current, You need, Free · Instant', card.startsWith('Clarium Face ID') && card.includes(C.confirm.title(25)) && card.includes('Savings From €620.00') && card.includes('Current To · Available €18.20') && card.includes('You need €24.40.') && card.includes('Free') && card.includes('Instant'), card);
  check('Card: Confirm with Face ID, Change amount, Cancel', card.includes('Confirm with Face ID Change amount Cancel'), card);
  check('Card is Clarium, not an assistant bubble (no "Was this helpful?")', !card.includes('Was this helpful?') && !card.includes('Clarium Assistant (AI)'));
  check('Card takes focus (its title)', (await p.evaluate(() => document.activeElement.textContent)) === C.confirm.title(25));
  await p.keyboard.press('Tab');
  check('Keyboard: Tab from the title reaches Confirm with Face ID', (await p.evaluate(() => document.activeElement.textContent)) === 'Confirm with Face ID');
  await shot('cm-1-card');
  await p.keyboard.press('Enter');
  await p.locator('.moved-card').waitFor({ timeout: 6000 });
  await p.waitForTimeout(300);
  const moved = (await p.locator('.moved-card').innerText()).replace(/\s+/g, ' ');
  check('After Face ID: Clarium says "€25 moved. Now tap your card at the till again."', moved.includes('€25 moved. Now tap your card at the till again.'), moved);
  check('…"Available in Current €43.20", then a small Undo link "within 10 minutes" (decision 63)', moved.includes('Available in Current €43.20') && moved.includes('Undo within 10 minutes') && (await p.locator('.moved-card .undo-link').getAttribute('aria-label')) === 'Undo moving €25', moved);
  check('The result is not an AI message (no "Was this helpful?")', !moved.includes('Was this helpful?'));
  check('The card closes to one line: confirmed with Face ID', (await p.locator('.move-card-summary').innerText()).includes('Confirmed with Face ID'));
  check('The result is announced (inside the live chat list)', (await p.locator('.chat-list[aria-live="polite"] .moved-card').count()) === 1);
  const ev1 = await events();
  check('Events: fix_tapped move (chat), faceid_ok, fix_done move (chat)', ev1.includes('fix_tapped:move (chat)') && ev1.includes('faceid_ok') && ev1.includes('fix_done:move (chat)'), ev1.join(', '));
  const tr = (await p.locator('.trace-card', { hasText: 'Clarium (rules)' }).first().innerText()).replace(/\s+/g, ' ');
  check('Logic trace: "Action: Move €25 (Ama confirmed with Face ID). The AI did not act."', tr.includes('Clarium (rules)') && tr.includes('Move €25 (Ama confirmed with Face ID). The AI did not act.'), tr);
  await p.locator('.bubble-ai', { hasText: 'Want Clarium to top up automatically' }).waitFor({ timeout: 4000 });
  check('Then the assistant asks once: up to €50, change or turn off any time', await has(C.chatMove.offer(50)));
  check('Offer chips: Set it up · Not now (neither pre-selected)', (await chips()).join(' · ') === 'Set it up · Not now' && (await p.locator('.quick .chip-primary').count()) === 0, (await chips()).join(' · '));
  check('auto_topup_offered logged', (await events()).includes('auto_topup_offered'));
  await shot('cm-2-moved-offer');
  await p.getByRole('button', { name: 'Set it up' }).click();
  await p.locator('.move-card[data-state="open"]', { hasText: 'Automatic top-ups' }).waitFor({ timeout: 3000 });
  await p.waitForTimeout(350);
  const rc = (await p.locator('.move-card[data-state="open"]').innerText()).replace(/\s+/g, ' ');
  check('Set it up → a rule card in the chat (not a page): limits, note, ticked guardrails, Face ID, Not now', (await p.getByRole('dialog').count()) === 1 && rc.includes('Automatic top-ups Choose a limit: €25 €50 €100') && rc.includes(C.ruleParts.note) && rc.includes('Never over your limit. Never from credit. Never twice in a day without asking.') && rc.includes('Confirm with Face ID Not now'), rc);
  check('€50 chosen, as the offer said; the card takes focus', (await p.getByRole('radio', { name: '€50' }).getAttribute('aria-checked')) === 'true' && (await p.evaluate(() => document.activeElement.textContent)) === 'Automatic top-ups');
  check('auto_topup_accepted logged', (await events()).includes('auto_topup_accepted'));
  await p.getByRole('button', { name: 'Confirm with Face ID' }).click();
  await p.locator('.bubble-ai', { hasText: 'Done. Next time' }).waitFor({ timeout: 6000 });
  check('Saved: the card closes to "Automatic top-ups · Limit €50 · Confirmed with Face ID", then "Done. Next time…"', (await p.locator('.move-card-summary').last().innerText()).includes('Automatic top-ups · Limit €50 · Confirmed with Face ID') && await has(C.chatMove.ruleDone(50)));
  const btnH = await p.$$eval('.move-card .btn, .moved-card .btn, .moved-card .undo-link', (bs) => bs.map((b) => b.getBoundingClientRect().height));
  check('Card buttons and the Undo link: smaller, still at least 48px to tap', btnH.length > 0 && btnH.every((h) => h >= 48 && h < 52), btnH.join(','));
  await p.getByRole('button', { name: 'Close' }).first().click();
  await p.getByRole('heading', { name: '€25 moved.' }).waitFor({ timeout: 3000 });
  const doneH = await h1();
  check('Closing the chat after the move shows Done, without the heads-up offer', doneH === '€25 moved.' && !(await has('Want a heads-up')), doneH);

  // ---- Not now, Undo, and asked only once ----
  await toCard('1');
  await p.getByRole('button', { name: 'Confirm with Face ID' }).click();
  await p.getByRole('button', { name: 'Not now' }).waitFor({ timeout: 6000 });
  await p.getByRole('button', { name: 'Not now' }).click();
  check('Not now: the offer closes', (await chips()).length === 0 && (await events()).includes('auto_topup_declined'));
  await p.getByRole('button', { name: 'Undo moving €25' }).click();
  check('Undo in the chat: "Move undone. €25 is back in Savings."', await has('Move undone. €25 is back in Savings.') && (await events()).includes('undo'));
  await p.getByRole('button', { name: 'Move €25 (free)' }).click();
  await p.getByRole('button', { name: 'Confirm with Face ID' }).click();
  await p.locator('.moved-card').nth(1).waitFor({ timeout: 6000 });
  await p.waitForTimeout(1200);
  check('Asked once per session: no second offer', (await p.locator('.bubble-ai', { hasText: 'Want Clarium to top up automatically' }).count()) === 1);

  // ---- Cancel and Change amount ----
  await toCard('1');
  await p.getByRole('button', { name: 'Cancel' }).click();
  await p.waitForTimeout(400);
  check('Cancel: "Cancelled. No money moved.", nothing moved', await has('Cancelled. No money moved.') && !(await events()).includes('fix_done:move (chat)'));
  await p.getByRole('button', { name: 'Move €25 (free)' }).click();
  await p.locator('.move-card[data-state="open"]').waitFor();
  await p.getByRole('button', { name: 'Change amount' }).click();
  check('Change amount → the full Confirm screen, as today', (await h1()) === C.confirm.title(25));

  // ---- Face ID fails → PIN → back in the chat ----
  await toCard('7');
  await p.getByRole('button', { name: 'Confirm with Face ID' }).click();
  await p.getByRole('heading', { name: 'Enter your PIN' }).waitFor({ timeout: 6000 });
  check('Face ID fails → the PIN screen, "To move €25 from Savings"', await has('To move €25 from Savings'));
  await p.keyboard.type('1234');
  await p.locator('.moved-card').waitFor({ timeout: 6000 });
  check('Right PIN → back in the chat with "€25 moved."', (await p.getByRole('dialog').count()) === 1 && (await events()).includes('faceid_fail:face') && (await events()).includes('fix_done:move (chat)'));

  // ---- E1 inside the card ----
  await toCard('6');
  await p.getByRole('button', { name: 'Confirm with Face ID' }).click();
  await p.locator('.move-card[data-state="failed"]').waitFor({ timeout: 6000 });
  await p.waitForTimeout(300);
  check('E1 inside the card: "The transfer didn\'t go through." · No money moved · Try again · Talk to us', ((await p.locator('.move-card').innerText()).replace(/\s+/g, ' ')).includes("The transfer didn't go through. No money moved Try again Talk to us"));
  check('E1 logged (fix_failed, error_shown E1); nothing moved', (await events()).includes('error_shown:E1') && !(await events()).includes('fix_done:move (chat)'));
  await shot('cm-3-e1');
  await p.getByRole('button', { name: 'Try again' }).click();
  await p.locator('.moved-card').waitFor({ timeout: 6000 });
  check('Try again → moved', (await events()).includes('fix_done:move (chat)'));

  // ---- Credit only (key 2): the whole flow in the chat (decision 59) ----
  await key('2');
  await p.getByRole('button', { name: /Clarium notification/ }).click();
  await p.getByRole('button', { name: 'Ask Clarium Assistant (AI)' }).click();
  await p.getByLabel('Type a message').fill('Why was it declined?');
  await p.getByRole('button', { name: 'Send' }).click();
  await p.waitForFunction(() => document.querySelectorAll('.bubble-ai[data-reply="C1"]').length === 1, null, { timeout: 8000 });
  check('2: C1 names cash, another card or phone wallet first, then the overdraft with its cost', await has(C.chatCredit.C1(credit)));
  check('2: quick replies keep Pay another way first', (await chips())[0] === 'Pay another way', (await chips()).join(' · '));
  await p.getByRole('button', { name: 'Overdraft details' }).click();
  await p.locator('.od-chat').waitFor();
  const dlg = p.getByRole('dialog');
  check('2: Overdraft details card, then one quiet "Use your overdraft (credit)" (not primary)', (await dlg.locator('.od-use').count()) === 1 && (await dlg.locator('.od-use.btn-primary').count()) === 0 && (await chips()).join(' · ') === 'Pay another way · Talk to a person');
  await dlg.getByRole('button', { name: 'Use your overdraft (credit)' }).click();
  await p.locator('.move-card[data-state="open"]').waitFor();
  await p.waitForTimeout(350);
  const odc = (await p.locator('.move-card[data-state="open"]').innerText()).replace(/\s+/g, ' ');
  check('2: overdraft card shows the cost first: Amount, Interest, Example cost, To repay, After 30 days…', odc.includes('Use your overdraft (credit) Amount €25 Interest 19.9% a year Example cost about €0.40 if repaid in 30 days To repay about €25.40') && odc.includes('After 30 days') && odc.includes('Confirm with Face ID Cancel'), odc);
  await dlg.getByRole('button', { name: 'Confirm with Face ID' }).click();
  await p.locator('.moved-card').waitFor({ timeout: 6000 });
  await p.waitForTimeout(1200);
  const odm = (await p.locator('.moved-card').innerText()).replace(/\s+/g, ' ');
  check('2: "€25 from your overdraft. Now tap your card at the till again.", no Undo, no top-up offer', odm.includes('€25 from your overdraft. Now tap your card at the till again.') && !odm.includes('Undo') && !(await has('Want Clarium to top up')), odm);
  const ev2 = await events();
  check('2: events fix_tapped / fix_done overdraft (chat), overdraft_used', ev2.includes('fix_tapped:overdraft (chat)') && ev2.includes('fix_done:overdraft (chat)') && ev2.includes('overdraft_used'), ev2.join(', '));

  // ---- Only after a success; never with the assistant off; key 1 unchanged ----
  await toCard('1');
  await p.waitForTimeout(800);
  check('No offer before a successful move', !(await has('Want Clarium to top up automatically')));
  await key('1');
  await p.getByRole('button', { name: /Clarium notification/ }).click();
  await p.getByRole('button', { name: 'Move €25 from Savings (free)' }).click();
  check('Key 1: the decline button still opens the full Confirm screen', (await h1()) === C.confirm.title(25));
  await p.getByRole('switch', { name: 'Assistant' }).click();
  await key('1');
  await p.getByRole('button', { name: /Clarium notification/ }).click();
  check('Assistant off: no chat, so no card and no offer', !(await has('Ask Clarium Assistant')) && (await p.locator('.move-card').count()) === 0);

  check('No console errors or warnings', errors.length === 0, errors.join(' | '));
  console.log(results.join('\n'));
  if (results.some((r) => r.startsWith('FAIL'))) process.exitCode = 1;
  await audit.dump();
  await b.close();
})().catch((e) => { console.log(results.join('\n')); console.error('SCRIPT ERROR', e.message); process.exit(1); });
