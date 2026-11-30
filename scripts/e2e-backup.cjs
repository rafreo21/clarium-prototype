// Browser test for the backup moments (build spec 9b): F suspected fraud block,
// G delegated recovery. Needs Playwright and a running dev server.
// Run: npm run dev, then: node scripts/e2e-backup.cjs [screenshot folder]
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
  const audit = await require('./audit.cjs').attach(p, 'backup');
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
  const key = async (k) => { await p.locator('body').click({ position: { x: 5, y: 5 } }); await p.keyboard.press(k); await p.waitForTimeout(150); };
  const talkVisible = () => p.locator('.phone').getByRole('button', { name: 'Talk to us' }).first().isVisible();
  const reach = {};

  await p.goto(url, { waitUntil: 'networkidle' });
  await key('f');
  check('F does nothing while the panel is closed', await has(C.alerts.S1(d)));
  await key('d');
  await p.getByRole('tab', { name: 'Backup' }).click();
  const backupTab = (await p.locator('.panel-body').innerText()).replace(/\s+/g, ' ');
  check('Backup tab lists F and G', backupTab.includes('F Suspected fraud block') && backupTab.includes('G Delegated recovery'), backupTab);
  await p.getByRole('tab', { name: 'Scenarios' }).click();
  check('Scenarios tab lists only 1–9 and 0', (await p.locator('.scenario-list .scenario').count()) === 10);

  // ---- F: suspected fraud block ----
  await key('f');
  check('F1 push: "We paused this €42.60 payment at Lidl to check it\'s you. Was this you?"', await has(C.backup.fraudAsk(d)));
  await shot('b-f1-push');
  await p.getByRole('button', { name: /Clarium notification/ }).click();
  check('F1 screen: "Was this you?" heading, the line, Yes / No', (await (await settle(), p.locator('h1').innerText())) === 'Was this you?' && await has("We paused this €42.60 payment at Lidl to check it's you."));
  const yn = await p.locator('.actions-row button').allInnerTexts();
  check('F1 Yes and No, neither pre-selected (same style)', yn.join(' / ') === 'Yes / No' && (await p.locator('.actions-row .btn-primary').count()) === 0, yn.join(' / '));
  check('F1 no detail on why it was paused', !(await has('because')) && !(await has('suspicious')) && !(await has('unusual')));
  reach.F1 = await talkVisible();
  await shot('b-f1-ask');
  await p.getByRole('button', { name: 'Yes', exact: true }).click();
  await p.getByRole('heading', { name: "Checking it's you" }).waitFor({ timeout: 4000 });
  check('F2 Yes → Face ID → "Thanks. We\'re checking it now and will let you know shortly."', await has(C.backup.fraudYes) && (await events()).includes('faceid_ok'));
  check('F2 not released yet: no "try again" before the rules decide', !(await has(C.backup.fraudReleased)));
  reach.F2 = await talkVisible();
  await shot('b-f2-checking');
  await p.getByRole('heading', { name: C.backup.fraudReleased }).waitFor({ timeout: 4000 });
  check('F2 when released: the title is "You can try your card again now." and the checking line has gone', await has(C.backup.fraudReleased) && !(await has(C.backup.fraudYes)));
  await shot('b-f2-released');
  await key('f');
  await p.getByRole('button', { name: /Clarium notification/ }).click();
  await p.getByRole('button', { name: 'No', exact: true }).click();
  check('F3 No → "Your card is frozen." + fraud team + new card (same screen as C6)', (await (await settle(), p.locator('h1').innerText())) === C.fix48.frozenTitle && await has(C.fix48.frozenTeam) && await has(C.fix48.frozenCard));
  check('F3 call number shown', await has('If you need us now, call 0800 000 000.'));
  check('F3 card_frozen logged', (await events()).includes('card_frozen'));
  reach.F3 = await talkVisible();
  await shot('b-f3-frozen');

  // ---- G: delegated recovery ----
  await key('g');
  check('G1 "Automatic top-ups", then "Next time you\'re short at a till, should we top up from Savings automatically?"', (await (await settle(), p.locator('h1').innerText())) === C.backup.topUpsTitle && await has(C.ruleParts.question));
  const limits = await p.getByRole('radio').allInnerTexts();
  check('G1 limits €25 / €50 / €100', limits.join(' / ') === '€25 / €50 / €100', limits.join(' / '));
  check('G1 "You can change or turn this off any time." + the three limits', await has(C.ruleParts.note) && await has(C.backup.guardrails));
  check('G1 no decline event (G starts after a fix)', (await events()).length === 0, (await events()).join());
  reach.G1 = await talkVisible();
  await p.getByRole('radio', { name: '€50' }).click();
  check('G1 choose €50', (await p.getByRole('radio', { name: '€50' }).getAttribute('aria-checked')) === 'true');
  await shot('b-g1-offer');
  await p.getByRole('button', { name: /^(Confirm with Face ID|Move €\d+)$/ }).click();
  await p.getByRole('button', { name: /Clarium notification/ }).waitFor({ timeout: 4000 });
  check('G2 notification: "We moved €25 from Savings so your €42.60 Lidl payment went through."', await has(C.backup.ruleActed(d, 25)));
  await shot('b-g2-push');
  await p.getByRole('button', { name: /Clarium notification/ }).click();
  const g2 = await p.locator('.actions button').allInnerTexts();
  check('G2 screen: Undo / Change your rule', g2.slice(0, 2).join(' / ') === 'Undo / Change your rule', g2.join(' / '));
  reach.G2 = await talkVisible();
  await shot('b-g2-acted');
  await p.getByRole('button', { name: 'Change your rule' }).click();
  check('G3 Settings › Automatic top-ups: switch On, limit €50', (await (await settle(), p.locator('h1').innerText())) === 'Automatic top-ups' && (await p.getByRole('switch', { name: 'Automatic top-ups' }).getAttribute('aria-checked')) === 'true' && await has('Limit €50'));
  check('G3 every automatic move listed', await has('Sat 11:42 · Lidl €42.60 €25 from Savings'));
  check('G3 the three limits shown', await has(C.backup.guardrails));
  reach.G3 = await talkVisible();
  await shot('b-g3-rules');
  await p.getByRole('switch', { name: 'Automatic top-ups' }).click();
  check('G3 switch turns it off', (await p.getByRole('switch', { name: 'Automatic top-ups' }).getAttribute('aria-checked')) === 'false');
  await p.getByRole('button', { name: 'Back' }).click();
  await p.getByRole('button', { name: 'Undo' }).click();
  check('G2 Undo: "Move undone. €25 is back in Savings."', await has('Move undone. €25 is back in Savings.'));
  await key('g');
  await p.getByRole('button', { name: 'Not now' }).click();
  check('G1 Not now: no rule, nothing moves (no notification)', (await p.getByRole('button', { name: /Clarium notification/ }).count()) === 0);

  const missing = Object.entries(reach).filter(([, v]) => !v).map(([k]) => k);
  check('Talk to us on every F and G screen', missing.length === 0, missing.join(', ') || Object.keys(reach).join(', '));
  check('No requests outside localhost', external.length === 0, external.join(', '));
  check('No console errors or warnings', errors.length === 0, errors.join(' | '));
  console.log(results.join('\n'));
  if (results.some((r) => r.startsWith('FAIL'))) process.exitCode = 1;
  await audit.dump();
  await b.close();
})().catch((e) => { console.log(results.join('\n')); console.error('SCRIPT ERROR', e.message); process.exit(1); });
