// Final check: "Wi-Fi off". Every request that isn't localhost (or a file) is
// cut from the start, the browser goes offline once the page has loaded, and
// the demo is clicked through: happy path, a chat reply, scenario 2, F and G.
// Also opens the single-file build (artifact/clarium.html) from disk, offline.
// Run: npm run dev, then: node scripts/e2e-offline.cjs
const { chromium } = require('playwright');
const path = require('path');
const url = process.env.URL || 'http://localhost:5173';
const results = [];
const check = (label, ok, extra = '') => results.push(`${ok ? 'PASS' : 'FAIL'}  ${label}${extra ? '  — ' + extra : ''}`);

(async () => {
  const b = await chromium.launch();
  const ctx = await b.newContext({ viewport: { width: 1440, height: 900 } });
  const blocked = [];
  await ctx.route('**/*', (route) => {
    const u = new URL(route.request().url());
    if (['localhost', '127.0.0.1'].includes(u.hostname) || u.protocol === 'file:' || u.protocol === 'data:') return route.continue();
    blocked.push(u.href);
    return route.abort('internetdisconnected');
  });
  const p = await ctx.newPage();
  const errors = [];
  p.on('pageerror', (e) => errors.push(e.message));
  await p.goto(url, { waitUntil: 'networkidle' });
  const fontsOk = await p.evaluate(async () => {
    await document.fonts.ready;
    return document.fonts.check('600 17px Inter');
  });
  check('Inter loads from the app itself (no font service)', fontsOk);
  await ctx.setOffline(true);
  const phone = () => p.locator('.phone');
  const settle = () => p.locator('.page[aria-hidden]').waitFor({ state: 'detached', timeout: 3000 });
  const has = async (s) => (await settle(), (await phone().innerText()).replace(/\s+/g, ' ').includes(s));
  const key = async (k) => { await p.locator('body').click({ position: { x: 5, y: 5 } }); await p.keyboard.press(k); await p.waitForTimeout(200); };

  const t0 = Date.now();
  await p.getByRole('button', { name: /Clarium notification/ }).click();
  await p.getByRole('button', { name: 'Move €25 from Savings (free)' }).click();
  await p.getByRole('button', { name: /^(Confirm with Face ID|Move €\d+)$/ }).click();
  await p.getByRole('heading', { name: /€\d+ moved/ }).waitFor({ timeout: 6000 });
  check('Offline: happy path push → Done', await has('€25 moved. Now tap your card at the till again.'), `${((Date.now() - t0) / 1000).toFixed(1)} s`);
  await key('d');
  await key('3');
  await p.locator('.bubble-ai[data-reply="C1"]').waitFor({ timeout: 8000 });
  check('Offline: chat reply (scenario 3, C1)', await has('€48.20 minus €30 held for Netflix (pending) leaves €18.20 for this €42.60 payment.'));
  await key('2');
  await p.getByRole('button', { name: /Clarium notification/ }).click();
  check('Offline: scenario 2 (credit only)', await has('Pay another way (no cost from us)'));
  await key('f');
  check('Offline: F (fraud block)', await has("We paused this €42.60 payment at Lidl to check it's you."));
  await key('g');
  check('Offline: G (delegated recovery)', await has("Next time you're short at a till"));
  await key('0');
  check('Offline: 0 resets', await has('Payment declined at Lidl: not enough money in Current.'));

  // The single-file build, opened from disk with the network off.
  const q = await ctx.newPage();
  await q.goto('file://' + path.resolve(__dirname, '..', 'artifact', 'clarium.html'));
  await q.getByRole('button', { name: /Clarium notification/ }).click();
  await q.getByRole('button', { name: 'Move €25 from Savings (free)' }).click();
  await q.getByRole('button', { name: /^(Confirm with Face ID|Move €\d+)$/ }).click();
  await q.getByRole('heading', { name: /€\d+ moved/ }).waitFor({ timeout: 6000 });
  check('Offline: single-file build from disk, push → Done', true);

  check('No request left localhost while the network was cut', blocked.length === 0, blocked.join(', '));
  check('No page errors', errors.length === 0, errors.join(' | '));
  console.log(results.join('\n'));
  if (results.some((r) => r.startsWith('FAIL'))) process.exitCode = 1;
  await b.close();
})().catch((e) => { console.log(results.join('\n')); console.error('SCRIPT ERROR', e.message); process.exit(1); });
