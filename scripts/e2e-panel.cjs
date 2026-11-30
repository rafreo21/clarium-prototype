// Browser test for step 4: demo panel, scenarios 1–9 and 0, switches, logic
// trace and the Events tab. Needs Playwright and a running dev server.
// Run: npm run dev, then: node scripts/e2e-panel.cjs [screenshot folder]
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
  const credit = freshData(); credit.savings.balance = 0;

  const b = await chromium.launch();
  // 1440 x 900: a common laptop screen, shared at 100% zoom.
  const p = await b.newPage({ viewport: { width: 1440, height: 900 } });
  const audit = await require('./audit.cjs').attach(p, 'panel');
  const external = [], errors = [];
  p.on('request', (r) => { const u = new URL(r.url()); if (!['localhost', '127.0.0.1'].includes(u.hostname)) external.push(r.url()); });
  p.on('pageerror', (e) => errors.push(e.message));
  p.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') errors.push(m.text()); });

  const phone = () => p.locator('.phone');
  // Wait for any page slide to finish (the outgoing snapshot is gone).
  const settle = () => p.locator('.page[aria-hidden]').waitFor({ state: 'detached', timeout: 3000 });
  const has = async (s) => (await settle(), await phone().innerText()).replace(/\s+/g, ' ').includes(s);
  // Each action button's label, with its caption (cost, undo time) after " / ".
  const actionLabels = async () => (await settle(), p.$$eval('.actions button', (bs) => bs.map((b) => {
    const n = b.getAttribute('aria-describedby');
    const t = b.innerText.trim().replace(/\s+/g, ' ');
    return n ? `${t} / ${document.getElementById(n).innerText.trim().replace(/\s+/g, " ")}` : t;
  })));
  const shot = (n, full) => (full ? p.screenshot({ path: `${out}/${n}.png` }) : phone().screenshot({ path: `${out}/${n}.png` }));
  const events = () => p.evaluate(() => window.__clariumEvents.entries().map((e) => e.name + (e.detail ? ':' + e.detail : '')));
  const panel = () => p.locator('.panel');
  const key = async (k) => { await p.locator('body').click({ position: { x: 5, y: 5 } }); await p.keyboard.press(k); await p.waitForTimeout(150); };
  const scenario = async (k) => { await key(k); };
  const waitReply = (id, n = 1) => p.waitForFunction(([id, n]) => document.querySelectorAll(`.bubble-ai[data-reply="${id}"]`).length >= n, [id, n], { timeout: 6000 });
  const trace = (i = 0) => p.locator('.trace-card').nth(i);
  // The user bubble starts with a screen-reader-only "You:" label.
  const userText = async (i = 0) => (await p.locator('.bubble-user').nth(i).innerText()).replace(/^You:\s*/, '');
  const traceRow = async (row, i = 0) => (await trace(i).locator(`.trace-${row} dd`).innerText()).trim();

  await p.goto(url, { waitUntil: 'networkidle' });

  // ---- Panel: hidden by default, D toggles ----
  check('Panel hidden by default', (await panel().count()) === 0);
  check('No trace column while the panel is closed', (await p.locator('.trace-col').count()) === 0);
  await key('2');
  await p.getByRole('button', { name: /Clarium notification/ }).click();
  check('Keys 1–9 do nothing while the panel is closed (2 pressed, still scenario 1)', await has('Savings (free)'));
  await key('d');
  check('D opens the panel', (await panel().count()) === 1);
  const tabs = await p.locator('.panel-tab').allInnerTexts();
  check('Tabs: Scenarios / Errors / Events / Backup', tabs.join(' / ') === 'Scenarios / Errors / Events / Backup', tabs.join(' / '));
  check('Demo PIN 1234 shown in the panel', (await panel().innerText()).includes('Demo PIN: 1234'));
  check('PIN not shown on the phone', !(await has('1234')));
  await shot('p0-panel', true);

  // ---- Scenario 1: happy path ----
  await scenario('1');
  check('1 Happy path: lock screen with S1', await has(C.alerts.S1(d)));
  await p.getByRole('button', { name: /Clarium notification/ }).click();
  await p.getByRole('button', { name: 'Move €25 from Savings (free)' }).click();
  await p.getByRole('button', { name: /^(Confirm with Face ID|Move €\d+)$/ }).click();
  await p.getByRole('heading', { name: /€\d+ moved/ }).waitFor(); await p.waitForTimeout(400);
  check('1 Happy path: Done', await has('€25 moved. Now tap your card at the till again.'));

  // ---- Events tab ----
  await p.getByRole('tab', { name: 'Events' }).click();
  const ttf = await p.getByTestId('time-to-fix').innerText();
  check('Events tab: Time to fix in seconds at the top', /^\d+s$/.test(ttf), ttf);
  check('Events tab: Fixed yes', (await p.getByTestId('fixed').innerText()) === 'yes');
  const evText = (await p.locator('.events-log').innerText()).replace(/\s+/g, ' ');
  check('Events tab: live log with seconds since the decline', /0s decline_shown push/.test(evText) && /push_opened/.test(evText) && /fix_tapped move/.test(evText) && /faceid_ok/.test(evText) && /fix_done move/.test(evText) && /retry_success simulated/.test(evText) && /time_to_fix \d+s/.test(evText), evText);
  await shot('p1-events', true);
  await p.getByRole('button', { name: /^Undo moving €\d+$/ }).click();
  await p.waitForTimeout(150);
  check('Events tab updates live: undo → Fixed no', (await p.getByTestId('fixed').innerText()) === 'no' && (await p.locator('.events-log').innerText()).includes('undo'));
  await scenario('0');
  check('0 Reset clears the events log (only the new decline)', (await events()).join() === 'decline_shown:push', (await events()).join());
  check('0 Reset: back to the lock screen', await has(C.alerts.S1(d)));
  await p.getByRole('tab', { name: 'Scenarios' }).click();

  // ---- Scenario 2: credit only ----
  await scenario('2');
  await p.getByRole('button', { name: /Clarium notification/ }).click();
  const s2 = await actionLabels();
  check('2 Credit only: the same money card', await has('Available €18.20 Still needed €24.40') && !(await has('Savings (free)')));
  check('2 Credit only: Pay another way first (No cost from us), then the overdraft with its cost', s2[0] === 'Pay another way (no cost from us)' && s2[1].includes('Use your overdraft') && s2[1].includes('Example cost: about €0.40 if repaid in 30 days'), JSON.stringify(s2));
  check('2 Credit only: "You don\'t have to use credit."', await has("You don't have to use credit."));
  check('2 Credit only: overdraft not pre-selected (not the primary button)', !(await p.locator('.btn-primary', { hasText: 'Use your overdraft' }).count()));
  check('2 Credit only: no Move from Savings', !(await has('Move €25 from Savings')));
  await shot('p2-credit');
  await p.getByRole('button', { name: 'Ask Clarium Assistant (AI)' }).click();
  await p.getByRole('button', { name: 'Why was it declined?' }).click();
  await waitReply('C1');
  check('2 Credit only: chat uses the no-savings C1', (await p.locator('.bubble-ai').last().locator('p').innerText()) === C.chatCredit.C1(credit));
  await p.keyboard.press('Escape'); await p.waitForTimeout(400);
  await p.getByRole('button', { name: /Use your overdraft/ }).click();
  check('2 Overdraft confirm shows the cost', await has('Example cost about €0.40 if repaid in 30 days') && await has('19.9% a year'));
  await p.getByRole('button', { name: /^(Confirm with Face ID|Move €\d+)$/ }).click();
  await p.getByRole('heading', { name: /from your overdraft/ }).waitFor(); await p.waitForTimeout(400);
  check('2 Overdraft Done: "€25 from your overdraft…", no Undo', await has('€25 from your overdraft. Now tap your card at the till again.') && (await p.locator('.undo-link').count()) === 0);
  check('2 Events: fix_tapped overdraft, overdraft_used', (await events()).includes('fix_tapped:overdraft') && (await events()).includes('overdraft_used'));

  // ---- Eligible switch ----
  await scenario('2');
  await p.getByRole('switch', { name: 'Overdraft eligible' }).click();
  await p.getByRole('button', { name: /Clarium notification/ }).click();
  check('Eligible off: overdraft gone from the decline screen', !(await has('overdraft')) && !(await has("You don't have to use credit.")));
  await p.getByRole('button', { name: 'Ask Clarium Assistant (AI)' }).click();
  await p.getByRole('button', { name: 'Will it cost me?' }).click();
  await waitReply('C3');
  const c3ne = await p.locator('.bubble-ai').last().locator('p').innerText();
  check('Eligible off: chat C3 drops the overdraft', c3ne === C.chatCredit.C3notEligible && !(await p.locator('.quick').innerText()).includes('Overdraft'), c3ne);
  await shot('p3-not-eligible');
  await p.getByRole('switch', { name: 'Overdraft eligible' }).click();

  // ---- Scenario 3: "Why? I have money!" sent automatically ----
  await scenario('3');
  await waitReply('C1');
  check('3 Sends "Why? I have money!" automatically', (await userText(0)) === 'Why? I have money!', await userText(0));
  check('3 Reply C1', (await p.locator('.bubble-ai').last().locator('p').innerText()) === C.chat.C1(d));
  check('Trace: C1 card with all seven rows', (await trace().locator('.trace-row').count()) === 7);
  check('Trace: Intent', (await traceRow('intent')) === 'Why ("Why? I have money!")', await traceRow('intent'));
  check('Trace: Context', (await traceRow('context')) === 'balance €48.20 · pending Netflix €30 · reason: not enough money');
  check('Trace: Guidance', (await traceRow('guidance')) === 'fact first: €18.20 available');
  check('Trace: Action', (await traceRow('action')) === 'Move €25 (needs Face ID)');
  check('Trace: Escalation none', (await traceRow('escalation')) === 'none');
  check('Trace: Checks', (await traceRow('checks')) === 'numbers match data ✓ · no credit pushed ✓');
  check('Trace: Feedback – before a tap', (await traceRow('feedback')) === '–');
  await p.locator('.bubble-ai').last().getByRole('button', { name: 'Yes' }).click();
  await p.waitForFunction(() => document.querySelector('.trace-card .trace-feedback dd')?.textContent === 'yes', null, { timeout: 2000 }).catch(() => {});
  check('Trace: Feedback yes after the tap', (await traceRow('feedback')) === 'yes');
  await shot('p4-trace-c1', true);

  // ---- Scenario 4: fraud ----
  await scenario('4');
  await waitReply('C6');
  check('4 Sends "I didn\'t make this payment", reply C6', (await p.locator('.bubble-ai').last().locator('p').innerText()) === C.chat.C6);
  check('4 Trace: "Escalation: fraud → person, AI skipped"', (await traceRow('escalation')) === 'fraud → person, AI skipped');
  await shot('p5-trace-fraud', true);
  await p.getByRole('button', { name: 'Freeze with Face ID' }).click();
  await p.getByRole('heading', { name: 'Your card is frozen.' }).waitFor({ timeout: 4000 });
  check('4 Freeze flow ends on card frozen', (await events()).includes('card_frozen'));

  // ---- Scenario 5: AI unsure ----
  await scenario('5');
  await waitReply('C12');
  const s5 = await p.locator('.bubble-ai[data-reply]').evaluateAll((els) => els.map((e) => e.dataset.reply));
  check('5 Two unclear messages: C11 then C12', s5.join() === 'C11,C12', s5.join());
  check('5 Trace: "unsure twice → offer a person"', (await traceRow('escalation')) === 'unsure twice → offer a person');
  check('Trace: one card per reply, newest first', (await p.locator('.trace-card').count()) === 2 && (await trace(0).getAttribute('data-reply')) === 'C12');

  // ---- A blocked reply shows the original failure ----
  await p.evaluate(() => { window.__clariumForceText = 'You have €99.99 available.'; });
  await p.getByLabel('Type a message').fill('why');
  await p.getByRole('button', { name: 'Send' }).click();
  await waitReply('C12', 2);
  check('Blocked reply: the fallback C12 is shown instead', (await p.locator('.bubble-ai').last().locator('p').innerText()) === C.chat.C12(d));
  const blockedChecks = await traceRow('checks');
  check('Blocked reply: trace shows the original failure, not the fallback\'s checks', blockedChecks.startsWith('numbers match data ✗ (99.99)') && blockedChecks.includes('reply blocked, fallback shown'), blockedChecks);
  check('Blocked reply: escalation offers a person', (await traceRow('escalation')) === 'check failed → safe fallback, offer a person');
  check('Blocked reply: €99.99 never reaches the phone', !(await has('99.99')));
  await shot('p6-trace-blocked', true);

  // ---- Scenario 6: transfer fails ----
  await scenario('6');
  await p.getByRole('button', { name: /Clarium notification/ }).click();
  await p.getByRole('button', { name: 'Move €25 from Savings (free)' }).click();
  await p.getByRole('button', { name: /^(Confirm with Face ID|Move €\d+)$/ }).click();
  await p.getByRole('heading', { name: /didn't go through/ }).waitFor({ timeout: 4000 });
  check('6 E1: "The transfer didn\'t go through." with a "No money moved" pill', await has(C.fix48.e1Title) && await has(C.fix48.noMoneyMoved));
  const e1 = await p.locator('.actions button').allInnerTexts();
  check('6 E1: Try again · Pay another way (no cost from us) · Talk to us', e1.join(' · ') === 'Try again · Pay another way (no cost from us) · Talk to us', e1.join(' · '));
  check('6 fix_failed logged', (await events()).includes('fix_failed:move'));
  await shot('p7-e1');
  await p.getByRole('button', { name: 'Try again' }).click();
  await p.getByRole('heading', { name: /€\d+ moved/ }).waitFor({ timeout: 4000 }); await p.waitForTimeout(400);
  check('6 Try again succeeds the second time', await has('€25 moved. Now tap your card at the till again.'), (await phone().innerText()).replace(/\s+/g, ' ').slice(0, 200));

  // ---- Scenario 7: Face ID fails → PIN → E2 ----
  await scenario('7');
  await p.getByRole('button', { name: /Clarium notification/ }).click();
  await p.getByRole('button', { name: 'Move €25 from Savings (free)' }).click();
  await p.getByRole('button', { name: /^(Confirm with Face ID|Move €\d+)$/ }).click();
  await p.getByRole('heading', { name: 'Enter your PIN' }).waitFor({ timeout: 4000 });
  check('7 Face ID fails once → PIN screen', (await events()).includes('faceid_fail:face'));
  await shot('p8-pin');
  for (const digits of ['1111', '2222']) for (const c of digits) await p.getByRole('button', { name: c, exact: true }).click();
  check('7 Wrong PIN: "The PIN didn\'t match."', await has("The PIN didn't match."));
  for (const c of '3333') await p.getByRole('button', { name: c, exact: true }).click();
  await p.getByRole('heading', { name: "For your security, we've paused this." }).waitFor({ timeout: 4000 });
  check('7 After 3 wrong PINs: E2', await has('Please talk to us to continue.'));
  check('7 Three faceid_fail (pin) logged', (await events()).filter((e) => e === 'faceid_fail:pin').length === 3);
  await shot('p9-e2');
  await p.getByRole('button', { name: 'Talk to us' }).click();
  check('7 E2 → Talk to us', await has('Connecting you to our team.'));
  // Correct PIN path
  await scenario('7');
  await p.getByRole('button', { name: /Clarium notification/ }).click();
  await p.getByRole('button', { name: 'Move €25 from Savings (free)' }).click();
  await p.getByRole('button', { name: /^(Confirm with Face ID|Move €\d+)$/ }).click();
  await p.getByRole('heading', { name: 'Enter your PIN' }).waitFor({ timeout: 4000 });
  await p.keyboard.type('1234');
  await p.getByRole('heading', { name: /€\d+ moved/ }).waitFor({ timeout: 4000 });
  check('7 Demo PIN 1234 (typed on the keyboard, not switching scenarios) completes the move', await has('€25 moved.'));

  // ---- Scenario 8: reason not stated ----
  await scenario('8');
  await p.getByRole('button', { name: /Clarium notification/ }).click();
  check('8 S3 copy, never a guess', await has("We can't see the exact reason for this one yet.") && await has('You can try again, pay another way, or talk to us.') && !(await has('Not enough money')));
  const s8 = await actionLabels();
  check('8 The three safe options, plus Ask a question', s8.join(' · ') === 'Try again · Pay another way (no cost from us) · Ask Clarium Assistant AI · Talk to us', s8.join(' · '));
  await shot('p10-s3');
  await p.getByRole('button', { name: 'Try again' }).click();
  check('8 Try again → lock screen: "Try your card at the till again."', await has('Try your card at the till again.'));

  // ---- Scenario 9: SMS-only ----
  await scenario('9');
  check('9 Starts on the SMS screen with S2', await has(C.alerts.S2(d)));
  check('9 decline_shown (sms)', (await events()).join() === 'decline_shown:sms');
  await shot('p11-sms');
  await p.getByRole('button', { name: 'Open Clarium' }).click();
  check('9 The link opens the decline screen', await has('Not enough money in Current'));

  // ---- Assistant switch ----
  await scenario('1');
  await p.getByRole('switch', { name: 'Assistant' }).click();
  await p.getByRole('button', { name: /Clarium notification/ }).click();
  check('Assistant off: no "Ask a question", no AI line', !(await has('Ask Clarium Assistant')) && !(await has('You can turn it off in Settings.')));
  await p.getByRole('button', { name: 'Move €25 from Savings (free)' }).click();
  await p.getByRole('button', { name: /^(Confirm with Face ID|Move €\d+)$/ }).click();
  await p.getByRole('heading', { name: /€\d+ moved/ }).waitFor(); await p.waitForTimeout(400);
  check('Assistant off: every fix still works with buttons', await has('€25 moved.'));
  await scenario('3');
  await p.waitForTimeout(1500);
  check('Assistant off: scenario 3 opens no chat', (await p.getByRole('dialog').count()) === 0);
  await scenario('0');
  check('0 Reset turns the assistant back on', (await p.getByRole('switch', { name: 'Assistant' }).getAttribute('aria-checked')) === 'true');

  // ---- Keys ignored while typing ----
  await scenario('3');
  await waitReply('C1');
  await p.getByLabel('Type a message').click();
  await p.keyboard.type('5');
  await p.keyboard.press('d');
  check('Typing "5" and "d" in the chat box switches nothing', (await p.getByLabel('Type a message').inputValue()) === '5d' && (await panel().count()) === 1 && (await userText(0)) === 'Why? I have money!');

  // ---- D closes the panel; trace hides ----
  await p.locator('body').click({ position: { x: 5, y: 5 } });
  await p.keyboard.press('d');
  check('D closes the panel and the trace', (await panel().count()) === 0 && (await p.locator('.trace-col').count()) === 0);
  await p.keyboard.press('2');
  await p.waitForTimeout(200);
  check('Keys 1–9 ignored while the panel is closed', (await p.getByRole('dialog').count()) === 1);

  // ---- Readable at 100% zoom: phone not shrunk below 85% at 1440 × 900 with the panel open ----
  await p.keyboard.press('d');
  const box = await phone().boundingBox();
  const fontPx = await p.evaluate(() => parseFloat(getComputedStyle(document.querySelector('.trace-row')).fontSize));
  check('At 1440 × 900 with the panel open: phone, trace and panel all fit', box.height >= 0.85 * 844 && box.x > 340, `phone ${Math.round(box.width)}×${Math.round(box.height)} at x=${Math.round(box.x)}`);
  check('Trace text at least 15px', fontPx >= 15, `${fontPx}px`);

  check('No requests outside localhost', external.length === 0, external.join(', '));
  check('No console errors or warnings', errors.length === 0, errors.join(' | '));
  console.log(results.join('\n'));
  if (results.some((r) => r.startsWith('FAIL'))) process.exitCode = 1;
  await audit.dump();
  await b.close();
})().catch((e) => { console.log(results.join('\n')); console.error('SCRIPT ERROR', e.message); process.exit(1); });
