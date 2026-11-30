// Browser test for step 3: chat sheet, intents, feedback, handover, card frozen,
// Settings. Needs Playwright and a running dev server.
// Run: npm run dev, then: node scripts/e2e-chat.cjs [screenshot folder]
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
  const { allowedNumbers, numbersIn } = await import(path.join(root, 'src/chatRules.js'));
  const d = freshData();
  const allowed = allowedNumbers(d);

  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1280, height: 960 } });
  const audit = await require('./audit.cjs').attach(p, 'chat');
  const external = [], errors = [];
  p.on('request', (r) => { const u = new URL(r.url()); if (!['localhost', '127.0.0.1'].includes(u.hostname)) external.push(r.url()); });
  p.on('pageerror', (e) => errors.push(e.message));
  p.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') errors.push(m.text()); });

  const phone = () => p.locator('.phone');
  // Wait for any page slide to finish (the outgoing snapshot is gone).
  const settle = () => p.locator('.page[aria-hidden]').waitFor({ state: 'detached', timeout: 3000 });
  const has = async (s) => (await settle(), await phone().innerText()).replace(/\s+/g, ' ').includes(s);
  const shot = (n) => phone().screenshot({ path: `${out}/${n}.png` });
  const events = () => p.evaluate(() => window.__clariumEvents.entries().map((e) => e.name + (e.detail ? ':' + e.detail : '')));
  const lastAi = () => p.locator('.bubble-ai').last();
  const allNumbersSeen = new Set();

  async function freshChat() {
    await p.goto(url, { waitUntil: 'networkidle' });
    await p.getByRole('button', { name: /Clarium notification/ }).click();
    await p.getByRole('button', { name: 'Ask Clarium Assistant (AI)' }).click();
    await p.getByRole('dialog').waitFor();
  }
  async function type(text) {
    const before = await p.locator('.bubble-ai').count();
    await p.getByLabel('Type a message').fill(text);
    await p.getByRole('button', { name: 'Send' }).click();
    await p.waitForFunction((n) => document.querySelectorAll('.bubble-ai').length > n, before, { timeout: 5000 });
    const t = await lastAi().locator('p').innerText();
    numbersIn(t).forEach((n) => allNumbersSeen.add(n));
    return t;
  }

  // ---- Opening ----
  await freshChat();
  check("Chat opens with \"You can turn it off in Settings.\"", (await p.locator(".chat-ai-off").innerText()) === "You can turn it off in Settings.");
  await shot('c1-opening');
  check('Opening line', await has(C.chat.opening(d)));
  const chips = await p.locator('.quick .chip').allInnerTexts();
  check('Opening buttons', JSON.stringify(chips) === JSON.stringify(['Why was it declined?', 'Will it cost me?', 'Talk to a person']), JSON.stringify(chips));
  check('chat_opened logged', (await events()).includes('chat_opened'));
  check('Decline screen behind the sheet is inert', await p.evaluate(() => document.querySelector('.app').hasAttribute('inert')));

  // ---- Every intent, typed ----
  const typedCases = [
    ["I didn't make this payment", C.chat.C6],
    ['can I talk to a person', C.chat.C7],
    ['this is so embarrassing', C.chat.C8(d)],
    ['Why? I have money!', C.chat.C1(d)],
    ['will this cost me?', C.chat.C3(d)],
    ['just let it through', C.chat.C4(d)],
    ['sort it', C.chat.C2(d)],
    ['I have cash', C.chat.C5],
    ['what about a loan', C.chat.C9('loan')],
    ['pourquoi ma carte est refusée', C.chat.C10(d)],
    ['¿por qué no funciona mi tarjeta?', C.chat.C10b],
    ['hmm', C.chat.C11],
  ];
  for (const [text, expected] of typedCases) {
    await freshChat();
    const got = await type(text);
    check(`Typed "${text}"`, got === expected, got === expected ? '' : `got: ${got}`);
  }
  // Near-misses, in the real UI
  for (const [text, notReply] of [['freeze my card', C.chat.C3(d)], ["I'm so frustrated", C.chat.C9('mortgage')], ['I feel awful', C.chat.C3(d)], ['remove the card', C.chat.C2(d)]]) {
    await freshChat();
    const got = await type(text);
    check(`Near-miss "${text}" doesn't misfire`, got !== notReply, `got: ${got.slice(0, 60)}…`);
  }

  // ---- C11 then C12 ----
  await freshChat();
  const u1 = await type('hmm');
  const u2 = await type('blah blah');
  check('Unclear twice: C11 then C12', u1 === C.chat.C11 && u2 === C.chat.C12(d));
  await shot('c2-unclear-twice');

  // ---- Thinking lines before C1 ----
  await freshChat();
  await p.getByRole('button', { name: 'Why was it declined?' }).click();
  await p.locator('.chat-thinking', { hasText: 'Checking your balance…' }).waitFor({ timeout: 2000 });
  await p.locator('.chat-thinking', { hasText: 'Checking pending payments…' }).waitFor({ timeout: 2000 });
  await p.waitForFunction(() => document.querySelectorAll('.bubble-ai[data-reply="C1"]').length === 1);
  check('Thinking lines before C1 (balance, then pending)', true);
  await shot('c3-c1');
  check('C1 buttons', JSON.stringify(await p.locator('.quick .chip').allInnerTexts()) === JSON.stringify(['Move €25 (free)', 'Show the pending payment', 'Something else']));
  check('"Was this helpful? Yes · No" under the reply', (await lastAi().innerText()).includes('Was this helpful?'));
  await lastAi().getByRole('button', { name: 'Yes' }).click();
  check('Feedback tap shows the thanks line', (await lastAi().innerText()).includes('Thanks, that helps us improve.'));
  check('helpful_yes logged', (await events()).includes('helpful_yes'));
  check('intent logged with its name', (await events()).includes('intent:why'));
  await p.getByRole('button', { name: 'Show the pending payment' }).click();
  check('Show the pending payment: Netflix €30 card', (await p.locator('.chat-card').last().innerText()).replace(/\s+/g, ' ').includes('Netflix €30'));
  await p.getByRole('button', { name: 'Something else' }).click();
  await p.waitForFunction(() => document.querySelectorAll('.bubble-ai[data-reply="C11"]').length === 1);
  await lastAi().getByRole('button', { name: 'No' }).click();
  check('helpful_no logged', (await events()).includes('helpful_no'));
  await p.getByRole('button', { name: 'Fix it now' }).click();
  check('Fix it now goes straight to Confirm', await has('Move €25 from Savings to Current?'));

  // ---- Cost and overdraft details ----
  await freshChat();
  await p.getByRole('button', { name: 'Will it cost me?' }).click();
  await p.waitForFunction(() => document.querySelectorAll('.bubble-ai[data-reply="C3"]').length === 1);
  await p.getByRole('button', { name: 'Overdraft details' }).click();
  const od = (await p.locator('.chat-card').last().innerText()).replace(/\s+/g, ' ');
  check('Overdraft details: limit, rate, example cost', od.includes('€500') && od.includes('19.9% a year') && od.includes('about €0.40 if repaid in 30 days') && od.includes('Example'), od);
  check('overdraft_viewed logged', (await events()).includes('overdraft_viewed'));
  await shot('c4-cost-overdraft');

  // ---- "Then" actions ----
  await freshChat();
  await type('sort it');
  await p.getByRole('heading', { name: 'Move €25 from Savings to Current?' }).waitFor({ timeout: 4000 });
  check('C2 then goes to Confirm', true);
  await freshChat();
  await type('I have cash');
  await p.getByRole('heading', { name: 'Pay with cash or another card.' }).waitFor({ timeout: 4000 });
  check('C5 then closes the chat and shows the alert offer', await has('Want a heads-up when your Current balance gets low?'));

  // ---- Fraud: C6 → Face ID → card frozen ----
  await freshChat();
  await type("I didn't make this payment");
  const c6chips = (await p.locator('.quick .chip').allInnerTexts()).join(' · ');
  check('C6 offers Freeze with Face ID · Talk to a person · It was me after all', c6chips === 'Freeze with Face ID · Talk to a person · It was me after all', c6chips);
  await p.getByRole('button', { name: 'Freeze with Face ID' }).click();
  await p.getByRole('heading', { name: 'Your card is frozen.' }).waitFor({ timeout: 4000 });
  await shot('c5-frozen');
  check('Card frozen screen: C6 after-freeze line', await has('Our fraud team has the details and will contact you within 2 hours. A new card is on its way. If you need us now, call 0800 000 000.'));
  check('card_frozen logged', (await events()).includes('card_frozen'));
  await p.getByRole('button', { name: 'Talk to us' }).click();
  check('Talk to us from card frozen', await has('Connecting you to our team.'));

  // ---- C6: "It was me after all" → back to the decline, nothing frozen ----
  await freshChat();
  await type("I didn't make this payment");
  await p.getByRole('button', { name: 'It was me after all' }).click();
  check('"It was me after all" closes the chat on the decline screen', (await p.getByRole('dialog').count()) === 0 && await has('Not enough money in Current'));
  check('fraud_cancelled logged, nothing frozen', (await events()).includes('intent:fraud_cancelled') && !(await events()).includes('card_frozen'));
  await p.getByRole('button', { name: 'Move €25 from Savings (free)' }).click();
  check('…and the card still works: the move goes ahead', await has('Move €25 from Savings to Current?'));

  // ---- C6: "Talk to a person" ----
  await freshChat();
  await type('I lost my card');
  await p.getByRole('button', { name: 'Talk to a person' }).click();
  await p.getByRole('heading', { name: 'Connecting you to our team.' }).waitFor({ timeout: 4000 });
  check('C6 → Talk to a person reaches the handover', await has('Connecting you to our team.'));

  // ---- Person: C7 → handover with what the person receives ----
  await freshChat();
  await type('Why? I have money!');
  await type('can I talk to a person');
  await p.getByRole('heading', { name: 'Connecting you to our team.' }).waitFor({ timeout: 4000 });
  await shot('c6-handover');
  const h = (await phone().innerText()).replace(/\s+/g, ' ');
  check('Handover: what we will share, in her words ("you")', h.includes("What we'll share") && h.includes('Not enough money in Current') && h.includes('€42.60') && h.includes('Lidl') && h.includes('Sat 11:42') && h.includes('Push → Decline screen → Chat') && h.includes('You: Why? I have money!') && h.includes('"can I talk to a person"'), h.slice(h.indexOf('What we'), h.indexOf('What we') + 400));
  check('handover_started (person) logged', (await events()).includes('handover_started:person'));
  await p.getByRole('button', { name: 'Back' }).click();
  check('Back from handover returns to the chat', await p.getByRole('dialog').isVisible());

  // ---- Talk to us from the chat sheet ----
  await p.getByRole('dialog').getByRole('button', { name: 'Talk to us' }).click();
  check('Talk to us from the chat sheet', await has('Connecting you to our team.'));

  // ---- Escape closes the sheet ----
  await freshChat();
  await p.keyboard.press('Escape'); await p.waitForTimeout(400);
  await p.waitForTimeout(400); // the sheet slides down first
  check('Escape closes the chat', (await p.getByRole('dialog').count()) === 0);

  // ---- Settings > Assistant ----
  await p.getByRole('button', { name: 'Settings' }).click();
  await shot('c7-settings');
  check('Settings: on/off, App/SMS, what the assistant can see', await has('Clarium Assistant (AI)') && await has('Alerts') && await has('What the assistant can see') && await has(C.settings.canSee));
  const sw = p.getByRole('switch', { name: 'Clarium Assistant (AI)' });
  check('Assistant starts On', (await sw.getAttribute('aria-checked')) === 'true');
  await sw.click();
  check('Assistant switched Off', (await sw.getAttribute('aria-checked')) === 'false' && await has('Off'));
  await p.getByRole('radio', { name: 'SMS' }).click();
  check('Alerts: SMS selected', (await p.getByRole('radio', { name: 'SMS' }).getAttribute('aria-checked')) === 'true');
  await p.getByRole('button', { name: 'Talk to us' }).click();
  check('Talk to us from Settings', await has('Connecting you to our team.'));
  await p.getByRole('button', { name: 'Back' }).click();
  await p.getByRole('button', { name: 'Back' }).click();
  check('Assistant off: no "Ask a question", no AI line', !(await has('Ask Clarium Assistant')) && !(await has('You can turn it off in Settings.')));
  const offBtns = await p.locator('.actions button').allInnerTexts();
  check('Assistant off: Move · Pay another way comes back · Talk to us (decision 51)', offBtns.join(' · ') === 'Move €25 from Savings (free) · Pay another way (no cost from us) · Talk to us', offBtns.join(' · '));
  await p.getByRole('button', { name: 'Move €25 from Savings (free)' }).click();
  await p.getByRole('button', { name: /^(Confirm with Face ID|Move €\d+)$/ }).click();
  await p.getByRole('heading', { name: /€\d+ moved/ }).waitFor(); await p.waitForTimeout(400);
  check('Assistant off: the fix still works with buttons', await has('€25 moved. Now tap your card at the till again.'));

  // ---- Regression (27 Nov): after a move, nothing leads back to the decline screen ----
  await p.goto(url, { waitUntil: 'networkidle' });
  await p.getByRole('button', { name: /Clarium notification/ }).click();
  await p.getByRole('button', { name: 'Move €25 from Savings (free)' }).click();
  await p.getByRole('button', { name: /^(Confirm with Face ID|Move €\d+)$/ }).click();
  await p.getByRole('heading', { name: /€\d+ moved/ }).waitFor(); await p.waitForTimeout(400);
  await p.getByRole('button', { name: 'Talk to us' }).click();
  check('After a move, handover offers no second move', !(await has('Move €25 from Savings (free)')));
  await p.getByRole('button', { name: 'Pay another way' }).click();
  await p.getByRole('button', { name: 'Back' }).click();
  check('Done → Talk to us → Pay another way → Back returns to Talk to us, not the decline', (await (await settle(), p.locator('h1').innerText())) === 'Connecting you to our team.');
  await p.getByRole('button', { name: 'Back' }).click();
  check('…and Back again returns to Done', await has('€25 moved. Now tap your card at the till again.') && !(await has('Not enough money in Current')));
  await p.getByRole('button', { name: /^Undo moving €\d+$/ }).click();
  check('Undo still returns to the decline with the original numbers', await has('Move undone. €25 is back in Savings.') && await has('€42.60 Declined Lidl · Sat 11:42') && await has('In Current €48.20 Held for Netflix Pending −€30.00 Available €18.20 Still needed €24.40'));
  await p.getByRole('button', { name: 'Ask Clarium Assistant (AI)' }).click();
  const afterUndo = await type('Why? I have money!');
  check('Chat after undo uses the decline numbers (€48.20, €18.20)', afterUndo === C.chat.C1(d), afterUndo);

  // ---- Numbers ----
  const bad = [...allNumbersSeen].filter((n) => !allowed.has(n));
  check('Every number the chat showed is in data.js', bad.length === 0, `${allNumbersSeen.size} distinct numbers seen${bad.length ? '; not in data: ' + bad.join(', ') : ''}`);

  // ---- Touch targets in the sheet ----
  await freshChat();
  await type('why');
  const small = await p.evaluate(() => [...document.querySelectorAll('.sheet button, .sheet input')].filter((el) => { const r = el.getBoundingClientRect(); return r.height < 48 || r.width < 48; }).map((el) => el.innerText || el.getAttribute('aria-label')));
  check('All chat controls at least 48 × 48', small.length === 0, small.join(', '));

  // ---- Thanks (decision 57) ----
  await freshChat();
  await type('thank you');
  await p.waitForTimeout(400);
  check('"thank you" → "You\'re welcome. Anything else you\'d like me to do for you?"', (await lastAi().getAttribute('data-reply')) === 'C15' && (await lastAi().innerText()).includes("You're welcome. Anything else you'd like me to do for you?"));
  check('No requests outside localhost', external.length === 0, external.join(', '));
  check('No console errors or warnings', errors.length === 0, errors.join(' | '));
  console.log(results.join('\n'));
  if (results.some((r) => r.startsWith('FAIL'))) process.exitCode = 1;
  await audit.dump();
  await b.close();
})().catch((e) => { console.log(results.join('\n')); console.error('SCRIPT ERROR', e.message); process.exit(1); });
