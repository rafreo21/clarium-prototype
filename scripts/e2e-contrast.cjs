// Final check: contrast of every visible piece of text against the colour
// behind it, on every kind of screen, must be at least 4.5:1 (disabled
// controls are exempt, as in WCAG). Run: npm run dev, then:
// node scripts/e2e-contrast.cjs
const { chromium } = require('playwright');
const url = process.env.URL || 'http://localhost:5173';

const measure = () => {
  const parse = (c) => {
    const m = c.match(/rgba?\(([^)]+)\)/);
    if (!m) return null;
    const [r, g, b, a = 1] = m[1].split(',').map(Number);
    return { r, g, b, a };
  };
  const lum = ({ r, g, b }) => {
    const f = (v) => ((v /= 255) <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
    return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
  };
  const over = (top, under) => ({
    r: top.r * top.a + under.r * (1 - top.a),
    g: top.g * top.a + under.g * (1 - top.a),
    b: top.b * top.a + under.b * (1 - top.a),
    a: 1,
  });
  // The colour behind an element: its own and its ancestors' backgrounds,
  // stacked (plus the dark Face ID / sheet layers it sits in).
  const behind = (el) => {
    const chain = [];
    for (let e = el; e; e = e.parentElement) {
      const bg = parse(getComputedStyle(e).backgroundColor);
      if (bg && bg.a > 0) chain.push(bg);
      if (bg && bg.a === 1) break;
    }
    let c = { r: 255, g: 255, b: 255, a: 1 };
    for (const bg of chain.reverse()) c = over(bg, c);
    return c;
  };
  const out = [];
  const phone = document.querySelector('.phone');
  for (const el of document.querySelectorAll('.phone *, .panel *, .trace-col *')) {
    const own = [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim());
    if (!own || !el.getClientRects().length) continue;
    if (el.closest('.visually-hidden, [aria-hidden="true"], .page[aria-hidden], :disabled, [inert]')) continue;
    // Text on the lock-screen photo is measured from pixels instead (below).
    if (el.closest('.lock') || (document.querySelector('.lock') && el.closest('.status-bar'))) continue;
    const cs = getComputedStyle(el);
    if (cs.visibility === 'hidden' || Number(cs.opacity) === 0) continue;
    const fg = parse(cs.color);
    let bg = behind(el);
    // The status bar floats over the screen: its background is whatever is
    // under it on screen (the PIN pad, the Face ID dimming, the app).
    if (el.closest('.status-bar')) {
      const r = el.getBoundingClientRect();
      const under = document.elementsFromPoint(r.left + r.width / 2, r.top + r.height / 2).find((e) => !e.closest('.status-bar'));
      if (under) bg = behind(under);
    }
    const ratio = (Math.max(lum(fg), lum(bg)) + 0.05) / (Math.min(lum(fg), lum(bg)) + 0.05);
    out.push({ text: el.textContent.trim().slice(0, 40), ratio: Math.round(ratio * 100) / 100, fg: cs.color, inPhone: phone.contains(el) });
  }
  return out;
};

(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1440, height: 900 } });
  await p.goto(url, { waitUntil: 'networkidle' });
  const settle = async () => { await p.locator('.page[aria-hidden]').waitFor({ state: 'detached', timeout: 3000 }).catch(() => {}); await p.waitForTimeout(450); };
  const key = async (k) => { await p.locator('body').click({ position: { x: 5, y: 5 } }); await p.keyboard.press(k); await p.waitForTimeout(250); };
  const seen = new Map();
  const take = async (where) => {
    await settle();
    for (const r of await p.evaluate(measure)) {
      const k = `${r.text}|${r.fg}`;
      if (!seen.has(k) || seen.get(k).ratio > r.ratio) seen.set(k, { ...r, where });
    }
  };
  const click = (name) => p.getByRole('button', { name }).first().click();

  await take('lock');
  // White text on the wallpaper: screenshot the lock screen without its text,
  // then scripts/lock-contrast.py measures the pixels behind each line.
  const boxes = await p.evaluate(() => {
    const ph = document.querySelector('.phone').getBoundingClientRect();
    const f = (s) => { const r = document.querySelector(s).getBoundingClientRect(); return [r.left - ph.left, r.top - ph.top, r.right - ph.left, r.bottom - ph.top]; };
    return { 'lock time': f('.lock-time'), 'lock date': f('.lock-date'), 'status bar': f('.status-bar span') };
  });
  const hide = await p.addStyleTag({ content: '.lock-time, .lock-date, .status-bar { visibility: hidden }' });
  require('fs').mkdirSync('notes/audit', { recursive: true });
  await p.locator('.phone').screenshot({ path: 'notes/audit/lock-bg.png' });
  require('fs').writeFileSync('notes/audit/lock-boxes.json', JSON.stringify(boxes));
  await hide.evaluate((n) => n.remove());
  await click(/Clarium notification/); await take('decline');
  await click('Move €25 from Savings (free)'); await click('€5 more'); await take('confirm');
  await click(/^(Confirm with Face ID|Move €\d+)$/); await p.waitForTimeout(300); await take('Face ID scan');
  await p.waitForSelector('.faceid-glyph.is-ok'); await take('Face ID tick');
  await p.getByRole('heading', { name: /€\d+ moved/ }).waitFor(); await take('done');
  await key('d'); await take('demo panel');
  await key('3'); await p.locator('.bubble-ai[data-reply="C1"]').waitFor(); await p.waitForTimeout(1500); await take('chat + trace');
  await click('Show the pending payment'); await p.waitForTimeout(600); await take('chat card');
  await key('2'); await click(/Clarium notification/); await take('decline, credit only');
  await key('4'); await p.locator('.bubble-ai[data-reply="C6"]').waitFor(); await p.waitForTimeout(1200);
  await click('Freeze with Face ID'); await p.getByRole('heading', { name: 'Your card is frozen.' }).waitFor({ timeout: 5000 }); await take('card frozen');
  await key('6'); await click(/Clarium notification/); await click('Move €25 from Savings (free)'); await click(/^(Confirm with Face ID|Move €\d+)$/);
  await p.getByRole('heading', { name: /didn't go through/ }).waitFor({ timeout: 5000 }); await take('E1');
  await key('7'); await click(/Clarium notification/); await click('Move €25 from Savings (free)'); await click(/^(Confirm with Face ID|Move €\d+)$/);
  await p.getByRole('heading', { name: 'Enter your PIN' }).waitFor({ timeout: 5000 }); await click('1'); await click('1'); await click('1'); await click('1'); await take('PIN, wrong');
  await p.locator('.scenario', { hasText: 'Reason not stated' }).click(); await p.waitForTimeout(300); // digit keys belong to the PIN pad here
  await click(/Clarium notification/); await take('reason not stated');
  await key('9'); await take('SMS');
  await key('1'); await click(/Clarium notification/); await click('Talk to us'); await take('handover');
  await key('1'); await click(/Clarium notification/); await click('Settings'); await take('settings');
  await key('f'); await click(/Clarium notification/); await take('F was this you');
  await click('Yes'); await p.getByRole('heading', { name: 'You can try your card again now.' }).waitFor({ timeout: 6000 }); await take('F released');
  await key('g'); await p.getByRole('radio', { name: '€50' }).click(); await take('G offer, €50 selected');
  await key('1'); await p.getByRole('tab', { name: 'Errors' }).click(); await p.getByRole('switch', { name: 'E3 Offline' }).click(); await click(/Clarium notification/); await take('E3 banner');

  const all = [...seen.values()];
  const bad = all.filter((r) => r.ratio < 4.5);
  console.log(`${all.length} different text and colour pairs measured; lowest ${Math.min(...all.map((r) => r.ratio))}:1`);
  const blue = all.filter((r) => /51, 73, 255|140, 154, 255/.test(r.fg) || /255, 255, 255/.test(r.fg));
  console.log('coloured or white text:', [...new Set(blue.map((r) => `${r.ratio}:1 ${r.text} (${r.where})`))].sort().slice(0, 40).join('\n  '));
  if (bad.length) { console.log('UNDER 4.5:1:'); bad.forEach((r) => console.log(`  ${r.ratio}:1  "${r.text}"  ${r.fg}  (${r.where})`)); process.exitCode = 1; }
  else console.log('PASS  every text at least 4.5:1');
  await b.close();
})().catch((e) => { console.error('SCRIPT ERROR', e.message); process.exit(1); });
