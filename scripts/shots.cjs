// Before/after screenshots for BUILD-NOTES (decline, done, chat), at 2x.
// Run: npm run dev, then: node scripts/shots.cjs <prefix> [folder]
const { chromium } = require('playwright');
const prefix = process.argv[2] || 'shot';
const out = process.argv[3] || 'notes/screens';
const url = process.env.URL || 'http://localhost:5173';
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1280, height: 960 }, deviceScaleFactor: 2 });
  const shot = (n) => p.locator('.phone').screenshot({ path: `${out}/${prefix}-${n}.png` });
  const key = async (k) => { await p.locator('body').click({ position: { x: 5, y: 5 } }); await p.keyboard.press(k); await p.waitForTimeout(200); };
  await p.goto(url, { waitUntil: 'networkidle' });
  await p.getByRole('button', { name: /Clarium notification/ }).click();
  await p.waitForTimeout(700);
  await shot('decline');
  await p.getByRole('button', { name: 'Move €25 from Savings (free)' }).click();
  await p.waitForTimeout(700);
  await p.getByRole('button', { name: 'Confirm with Face ID' }).click();
  await p.getByRole('heading', { name: /moved/ }).waitFor();
  await p.waitForTimeout(700);
  await shot('done');
  await key('d'); await key('3'); await key('d');
  await p.locator('.bubble-ai[data-reply="C1"]').waitFor({ timeout: 8000 });
  await p.waitForTimeout(1600);
  await shot('chat');
  await b.close();
})();
