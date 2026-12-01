// Deck frames, part 1 of 2 (build spec 9e): drive the running prototype with
// Playwright and capture each state at 2x (390 x 844 at device scale 2).
// Writes frames/.build/<frame>/*.png and frames/.build/<frame>/spec.json,
// which scripts/frames/build.py turns into animated SVGs.
// Run: npm run dev, then: node scripts/frames/capture.cjs
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');

const url = process.env.URL || 'http://localhost:5173';
const root = path.resolve(__dirname, '..', '..');
const buildDir = path.join(root, 'frames', '.build');

// No device frame: the deck draws the outline. Square corners here; the SVG
// rounds them (radius 40).
const NO_FRAME = `.phone { border-radius: 0 !important; box-shadow: none !important; }
  .stage { padding: 0 !important; }`;

(async () => {
  fs.rmSync(buildDir, { recursive: true, force: true });
  fs.mkdirSync(buildDir, { recursive: true });
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 900, height: 1000 }, deviceScaleFactor: 2 });

  let dir;
  const start = async (frame, scenarioKey) => {
    dir = path.join(buildDir, frame);
    fs.mkdirSync(dir, { recursive: true });
    await page.goto(url, { waitUntil: 'networkidle' });
    await page.addStyleTag({ content: NO_FRAME });
    // Pick the scenario with the panel, then hide the panel again.
    await page.keyboard.press('d');
    await page.keyboard.press(scenarioKey);
    await page.keyboard.press('d');
    await page.waitForTimeout(600); // the push toast has risen
  };
  // After a screen change: the page slide (and any reveal) has finished.
  const settle = async (extra = 450) => {
    await page.locator('.page[aria-hidden]').waitFor({ state: 'detached', timeout: 3000 });
    await page.waitForTimeout(extra);
  };
  const cap = async (name) => {
    await page.mouse.move(0, 0);
    await page.locator('.phone').screenshot({ path: path.join(dir, `${name}.png`) });
  };
  // Box of the union of the matching elements, in phone CSS px.
  const box = (sels) =>
    page.evaluate((sels) => {
      const ph = document.querySelector('.phone').getBoundingClientRect();
      const rs = sels.flatMap((s) => [...document.querySelectorAll(s)]).map((e) => e.getBoundingClientRect());
      if (!rs.length) throw new Error('no element for ' + sels.join(','));
      const x0 = Math.min(...rs.map((r) => r.left)) - ph.left;
      const y0 = Math.min(...rs.map((r) => r.top)) - ph.top;
      const x1 = Math.max(...rs.map((r) => r.right)) - ph.left;
      const y1 = Math.max(...rs.map((r) => r.bottom)) - ph.top;
      const pad = 4;
      return { x: Math.max(0, x0 - pad), y: Math.max(0, y0 - pad), w: Math.min(390, x1 + pad) - Math.max(0, x0 - pad), h: Math.min(844, y1 + pad) - Math.max(0, y0 - pad) };
    }, sels);
  const center = async (sel) => {
    const b = await box([sel]);
    return { x: b.x + b.w / 2, y: b.y + b.h / 2 };
  };
  const setVis = (sels, v) =>
    page.evaluate(([sels, v]) => sels.forEach((s) => document.querySelectorAll(s).forEach((e) => (e.style.visibility = v))), [sels, v]);
  const write = (spec) => fs.writeFileSync(path.join(dir, 'spec.json'), JSON.stringify(spec, null, 2));
  const push = () => page.getByRole('button', { name: /Clarium notification/ }).click();
  // Layers: { img, crop? (box), at (ms the layer appears), out? (ms it goes), rise? (px) }

  // ---- 04 The moment: lock screen, the push slides in (S1) ----
  await start('04-moment', '1');
  await cap('end');
  const pushBox = await box(['.push']);
  await setVis(['.push'], 'hidden');
  await cap('base');
  write({ slide: '4 The moment', layers: [{ img: 'base', photo: true }, { img: 'end', crop: pushBox, at: 700, rise: 16 }] });

  // ---- 07a Decline: reason first, then the numbers ----
  await start('07a-decline', '1');
  await push();
  await settle();
  await cap('end');
  const t7 = await box(['.title']);
  // "Balances as of 11:42" and "This €42.60 payment wasn't charged." belong to the numbers: they appear with the card.
  const i7 = await box(['.money-card', '.as-of', '.not-charged']);
  const a7 = await box(['.app-footer']);
  await setVis(['.title', '.money-card', '.as-of', '.not-charged', '.app-footer'], 'hidden');
  await cap('base');
  write({
    slide: '7 Happy path',
    // Texts reveal: the reason first, then the numbers, then the fix.
    layers: [
      { img: 'base' },
      { img: 'end', crop: t7, at: 500, rise: 12 },
      { img: 'end', crop: i7, at: 900, rise: 12 },
      { img: 'end', crop: a7, at: 1500, rise: 8 },
    ],
  });

  // ---- 07b Confirm at €25, tap, Face ID scan, tick ----
  await start('07b-confirm', '1');
  await push();
  await settle();
  await page.getByRole('button', { name: 'Move €25 from Savings (free)' }).click();
  await settle();
  await cap('confirm');
  const tap7 = await center('.btn-primary');
  const btn7 = await box(['.app-footer .btn-primary']);
  // The button's states pass faster than a 2x screenshot takes, so slow the
  // text swap for this capture only (the SVG sets its own timing).
  await page.addStyleTag({
    content: `:root { --text-swap-dur: 300ms; }
      .t-success-check[data-state='in'] { animation: none !important; opacity: 1 !important; }
      .t-success-check svg path { animation: none !important; stroke-dashoffset: 0 !important; }`,
  });
  // Decision 61: "Move €25" → Face ID → Done (no button text swap any more).
  // The frame ends back on screen 2, as the deck shows it.
  await page.getByRole('button', { name: 'Move €25', exact: true }).click();
  await page.waitForTimeout(400);
  const hud7 = await box(['.faceid-hud', '.faceid-talk']);
  await cap('scan');
  await page.waitForSelector('.faceid-glyph.is-ok');
  await page.waitForTimeout(20);
  await cap('tick');
  write({
    slide: '7 Happy path',
    tap: { ...tap7, at: 900 },
    layers: [
      { img: 'confirm' },
      { dim: 0.72, at: 1100, out: 2500 },
      { img: 'scan', crop: hud7, at: 1100, out: 2500 },
      { img: 'tick', crop: hud7, at: 2000, out: 2500 },
    ],
  });

  // ---- 07c Done: "€25 moved.", Available goes €18.20 → €43.20 ----
  dir = path.join(buildDir, '07c-done');
  fs.mkdirSync(dir, { recursive: true });
  await page.getByRole('heading', { name: /moved/ }).waitFor();
  await settle(900);
  await cap('end');
  const av = await box(['.available-card']);
  const ck = await box(['.done-check']);
  await page.evaluate(() => {
    document.querySelector('.available-row > span').textContent = 'Available in Current: €18.20';
  });
  await cap('before');
  await setVis(['.available-card', '.done-check'], 'hidden');
  await cap('base');
  write({
    slide: '7 Happy path',
    layers: [
      { img: 'base' },
      { img: 'end', crop: ck, at: 400, rise: 8 },
      { img: 'before', crop: av, at: 0, out: 1600 },
      { img: 'end', crop: av, at: 1600, rise: 6 },
    ],
  });

  // ---- 08a Credit only: Pay another way first, overdraft cost, "You don't have to use credit." ----
  await start('08a-credit-only', '2');
  await push();
  await settle();
  await cap('end');
  const t8 = await box(['.title']);
  // "Balances as of 11:42" belongs to the numbers: it appears with the card.
  const i8 = await box(['.money-card', '.as-of', '.credit-note']);
  const a8 = await box(['.app-footer']);
  await setVis(['.title', '.money-card', '.as-of', '.credit-note', '.app-footer'], 'hidden');
  await cap('base');
  write({
    slide: '8 Not the happy path',
    layers: [
      { img: 'base' },
      { img: 'end', crop: t8, at: 500, rise: 12 },
      { img: 'end', crop: i8, at: 900, rise: 12 },
      { img: 'end', crop: a8, at: 1500, rise: 12 },
    ],
  });

  // ---- Slide 8 chat frames (decision 63): each shows the whole exchange on
  // one screen, Ama's message first under the chat header, then the AI's
  // answer, then the action. Captured only once the sheet, the cards and any
  // Face ID moment have settled. Each step rises in, in order.
  const sheetSettled = async () => {
    await page.locator('.sheet-layer[data-open="true"]').waitFor({ timeout: 5000 });
    await page.locator('.faceid').waitFor({ state: 'detached', timeout: 5000 }).catch(() => {});
    await page.waitForTimeout(900);
  };
  // Scroll so `first` is the first thing under the chat header.
  const scrollTo = async (first) => {
    // A short exchange can't scroll that far: for the picture only, add room
    // under the last message as padding (not a new element, so the chat
    // doesn't scroll itself to the bottom). The app itself is unchanged.
    await page.evaluate((sel) => {
      const list = document.querySelector('.chat-list');
      list.style.scrollBehavior = 'auto';
      const el = [...document.querySelectorAll(sel)].pop();
      const need = el.getBoundingClientRect().top - list.getBoundingClientRect().top - 12;
      const room = list.scrollHeight - list.clientHeight - list.scrollTop;
      if (room < need) list.style.paddingBottom = `${need - room + 16}px`;
    }, first);
    await page.waitForTimeout(400);
    await page.evaluate((sel) => {
      const list = document.querySelector('.chat-list');
      const el = [...document.querySelectorAll(sel)].pop();
      list.scrollTop += el.getBoundingClientRect().top - list.getBoundingClientRect().top - 12;
    }, first);
    await page.waitForTimeout(300);
  };
  // steps: [[selector, at ms], ...] in order; the last of each selector is used.
  const chatFrame = async (steps) => {
    await cap('end');
    const boxes = [];
    for (const [sel] of steps) {
      boxes.push(await page.evaluate((sel) => {
        const el = [...document.querySelectorAll(sel)].pop();
        const P = document.querySelector('.phone').getBoundingClientRect();
        const L = document.querySelector('.chat-list').getBoundingClientRect();
        const r = el.getBoundingClientRect();
        const top = Math.max(r.top, sel === '.quick' ? r.top : L.top);
        const bottom = Math.min(r.bottom, sel === '.quick' ? r.bottom : L.bottom);
        return { x: 0, y: top - P.top, w: 390, h: Math.max(1, bottom - top) };
      }, sel));
    }
    await page.evaluate((sels) => sels.forEach((sel) => { const el = [...document.querySelectorAll(sel)].pop(); el.style.visibility = 'hidden'; }), steps.map(([sel]) => sel));
    await cap('base');
    write({
      slide: '8 Not the happy path',
      layers: [{ img: 'base' }, ...steps.map(([, at], i) => ({ img: 'end', crop: boxes[i], at, rise: 8 }))],
    });
  };

  // Frame 1 (08b), scenario 3: "Why? I have money!" → C1 → the Clarium confirm card.
  await start('08b-have-money', '3');
  await page.waitForSelector('.bubble-ai[data-reply="C1"]');
  await page.waitForTimeout(2200);
  await page.getByRole('button', { name: 'Move €25 (free)' }).click();
  await page.locator('.move-card[data-state="open"] .t-acc[data-open="true"]').waitFor({ timeout: 5000 });
  await sheetSettled();
  await scrollTo('.bubble-user');
  await chatFrame([['.bubble-user', 300], ['.bubble-ai[data-reply="C1"]', 900], ['.move-card', 1500]]);

  // Frame 2 (08d): after Face ID: confirmed → "€25 moved." → the top-up offer.
  await start('08d-chat-moved', '3');
  await page.waitForSelector('.bubble-ai[data-reply="C1"]');
  await page.waitForTimeout(2200);
  await page.getByRole('button', { name: 'Move €25 (free)' }).click();
  await page.locator('.move-card[data-state="open"]').waitFor({ timeout: 5000 });
  await page.waitForTimeout(500);
  await page.getByRole('dialog').getByRole('button', { name: 'Confirm with Face ID' }).click();
  await page.locator('.bubble-ai', { hasText: 'Want Clarium to top up' }).waitFor({ timeout: 8000 });
  await page.waitForTimeout(2600); // the offer has streamed in
  await sheetSettled();
  await scrollTo('.move-card');
  await chatFrame([['.move-card', 300], ['.moved-card', 900], ['.bubble-ai[data-reply="Offer"]', 1500], ['.quick', 1500]]);

  // Frame 3 (08e), scenario 2: "Why? I have money!" → credit-only C1 → Overdraft details.
  await start('08e-credit-chat', '2');
  await push();
  await settle();
  await page.getByRole('button', { name: 'Ask Clarium Assistant (AI)' }).click();
  await page.waitForTimeout(600);
  await page.getByLabel('Type a message').fill('Why? I have money!');
  await page.getByRole('button', { name: 'Send' }).click();
  await page.waitForSelector('.bubble-ai[data-reply="C1"]');
  await page.waitForTimeout(2600);
  await page.getByRole('button', { name: 'Overdraft details' }).click();
  await page.locator('.od-chat').waitFor({ timeout: 5000 });
  await sheetSettled();
  await page.evaluate(() => document.querySelectorAll('.bubble-user').forEach((e, i) => e.classList.add(`u${i}`)));
  await scrollTo('.bubble-user.u0');
  await chatFrame([['.bubble-user.u0', 300], ['.bubble-ai[data-reply="C1"]', 900], ['.bubble-user.u1', 1500], ['.od-chat', 1900], ['.quick', 1900]]);

  // Frame 4 (08c), scenario 4: "I didn't make this payment" → C6 → Freeze / Talk to a person.
  await start('08c-fraud', '4');
  await page.waitForSelector('.bubble-ai[data-reply="C6"]');
  await page.waitForTimeout(1800);
  await sheetSettled();
  await scrollTo('.bubble-user');
  await chatFrame([['.bubble-user', 300], ['.bubble-ai[data-reply="C6"]', 900], ['.quick', 1500]]);

  // ---- 11 Settings › Assistant: toggle, "What the assistant can see" ----
  await start('11-settings', '1');
  await push();
  await settle();
  await page.getByRole('button', { name: 'Settings' }).click();
  await settle();
  await cap('on');
  const sw = await box(['.setting-row:has(.switch)']);
  const tapS = await center('.switch');
  await page.getByRole('switch', { name: 'Clarium Assistant (AI)' }).click();
  await page.waitForTimeout(350);
  await cap('off');
  const see = await box(['.can-see']);
  await setVis(['.can-see'], 'hidden');
  await cap('off-nosee');
  write({
    slide: '11 Trust',
    tap: { ...tapS, at: 900 },
    // Starts Off, she switches it On, then "What the assistant can see" appears.
    layers: [{ img: 'on' }, { img: 'off', crop: sw, at: 0, out: 1100 }, { img: 'off-nosee', crop: see, at: 0, out: 1700 }],
  });

  // ---- Backup: fraud (key F) ----
  const lockPush = async () => {
    await cap('push-end');
    const pb = await box(['.push']);
    await setVis(['.push'], 'hidden');
    await cap('push-base');
    await setVis(['.push'], '');
    return pb;
  };
  // b1a "Was this you?" Yes / No: the push rises, then the screen.
  await start('b1a-was-this-you', 'f');
  let pb = await lockPush();
  let tapPush = await center('.push');
  await push();
  await settle();
  await cap('ask');
  write({
    slide: 'Backup: fraud',
    taps: [{ ...tapPush, at: 1500 }],
    layers: [{ img: 'push-base', photo: true }, { img: 'push-end', crop: pb, at: 600, rise: 16 }, { img: 'ask', at: 1800 }],
  });

  // b1b Yes → Face ID → "We're checking it now" (then released)
  await start('b1b-checking', 'f');
  await push();
  await settle();
  await cap('ask');
  const tapYes = await center('.actions-row .btn:first-child');
  await page.getByRole('button', { name: 'Yes', exact: true }).click();
  await page.waitForTimeout(400);
  const hudY = await box(['.faceid-hud', '.faceid-talk']);
  await cap('scan');
  await page.getByRole('heading', { name: "Checking it's you" }).waitFor({ timeout: 5000 });
  await settle(200);
  await cap('checking');
  await page.getByRole('heading', { name: 'You can try your card again now.' }).waitFor({ timeout: 5000 });
  await page.waitForTimeout(100);
  await cap('released');
  write({
    slide: 'Backup: fraud',
    taps: [{ ...tapYes, at: 900 }],
    layers: [
      { img: 'ask' },
      { dim: 0.72, at: 1200, out: 2300 },
      { img: 'scan', crop: hudY, at: 1200, out: 2300 },
      { img: 'checking', at: 2300 },
      { img: 'released', at: 3100 },
    ],
  });

  // b1c No → card frozen (card → lock), new card on its way
  await start('b1c-frozen', 'f');
  await push();
  await settle();
  await cap('ask');
  const tapNo = await center('.actions-row .btn:last-child');
  await page.getByRole('button', { name: 'No', exact: true }).click();
  await settle(500);
  await cap('frozen');
  const fIcon = await box(['.frozen-card']);
  await page.evaluate(() => {
    document.querySelector('.frozen-card').innerHTML =
      '<svg width="56" height="56" viewBox="0 0 56 56" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="6" y="13" width="44" height="30" rx="5"></rect><path d="M6 22h44M14 34h10"></path></svg>';
  });
  await cap('card');
  write({
    slide: 'Backup: fraud',
    taps: [{ ...tapNo, at: 900 }],
    layers: [{ img: 'ask' }, { img: 'card', at: 1200 }, { img: 'frozen', crop: fIcon, at: 1900 }],
  });

  // ---- Backup: delegated recovery (key G) ----
  // b2a Set the rule once: €25 → €50, then Face ID
  await start('b2a-set-rule', 'g');
  await cap('offer25');
  const seg = await box(['.segmented-wide']);
  const tap50 = await center('.segmented-wide .segment:nth-child(2)');
  await page.getByRole('radio', { name: '€50' }).click();
  await page.waitForTimeout(100);
  await cap('offer50');
  // Ends on the chosen limit, not on the Face ID overlay (b2b goes on from there).
  write({
    slide: 'Backup: delegated',
    taps: [{ ...tap50, at: 800 }],
    layers: [{ img: 'offer25' }, { img: 'offer50', crop: seg, at: 1000 }],
  });
  await page.getByRole('button', { name: 'Confirm with Face ID' }).click();

  // b2b "We moved €25…" with Undo: the notification rises, then the screen
  dir = path.join(buildDir, 'b2b-we-moved');
  fs.mkdirSync(dir, { recursive: true });
  await page.getByRole('button', { name: /Clarium notification/ }).waitFor({ timeout: 5000 });
  await settle(500);
  pb = await lockPush();
  tapPush = await center('.push');
  await push();
  await settle();
  await cap('acted');
  write({
    slide: 'Backup: delegated',
    taps: [{ ...tapPush, at: 1500 }],
    layers: [{ img: 'push-base', photo: true }, { img: 'push-end', crop: pb, at: 600, rise: 16 }, { img: 'acted', at: 1800 }],
  });

  // b2c Settings › Automatic top-ups: the rule, its limit, every automatic move
  dir = path.join(buildDir, 'b2c-your-rules');
  fs.mkdirSync(dir, { recursive: true });
  await page.getByRole('button', { name: 'Change your rule' }).click();
  await settle();
  await cap('rules');
  const mv = await box(['.moves']);
  await setVis(['.moves'], 'hidden');
  await cap('rules-base');
  write({
    slide: 'Backup: delegated',
    layers: [{ img: 'rules-base' }, { img: 'rules', crop: mv, at: 900, rise: 8 }],
  });

  await browser.close();
  console.log('captured', fs.readdirSync(buildDir).join(', '));
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
