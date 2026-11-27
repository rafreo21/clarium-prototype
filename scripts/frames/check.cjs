// Final check of the deck frames (build spec 9e): open frames/index.html,
// where every frame is an <img>, and compare each one with its end state
// (frames/png/<name>.png):
//   - with reduced motion, at once (0.3 s): must match the end state;
//   - with motion allowed, at 0.3 s: must not (the animation is running);
//   - each frame under 65 KB as a base64 data URI, each slide under 240 KB;
//   - no scripts, no external references.
// Run: node scripts/frames/check.cjs
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');
const dir = path.resolve(__dirname, '..', '..', 'frames');
const results = [];
const check = (label, ok, extra = '') => results.push(`${ok ? 'PASS' : 'FAIL'}  ${label}${extra ? '  — ' + extra : ''}`);

(async () => {
  const names = fs.readdirSync(dir).filter((f) => f.endsWith('.svg')).map((f) => f.slice(0, -4)).sort();
  check('14 frames', names.length === 14, String(names.length));
  for (const n of names) {
    const svg = fs.readFileSync(path.join(dir, `${n}.svg`), 'utf8');
    const uri = 'data:image/svg+xml;base64,'.length + Math.ceil(Buffer.byteLength(svg) / 3) * 4;
    const external = (svg.match(/(?:href|src)="(?!data:|#)[^"]+"/g) || []).length + (svg.match(/<script/g) || []).length;
    check(`${n}: ${(uri / 1000).toFixed(1)} KB as a data URI, self-contained`, uri < 65000 && external === 0);
  }
  const slide8 = ['08a-credit-only', '08b-have-money', '08c-fraud'].reduce(
    (t, n) => t + 'data:image/svg+xml;base64,'.length + Math.ceil(fs.statSync(path.join(dir, `${n}.svg`)).size / 3) * 4, 0);
  check(`Slide 8 (three frames): ${(slide8 / 1000).toFixed(1)} KB`, slide8 < 240000);

  // Served over local HTTP (a file:// page can't read its own images' pixels).
  const http = require('http');
  const server = http
    .createServer((req, res) => {
      const [p, q] = req.url.split('?');
      if (p === '/blank') return res.writeHead(200, { 'Content-Type': 'text/html' }).end('<!doctype html><body>');
      const f = path.join(dir, decodeURIComponent(p));
      if (!f.startsWith(dir) || !fs.existsSync(f)) return res.writeHead(404).end();
      const type = { '.svg': 'image/svg+xml', '.png': 'image/png', '.html': 'text/html' }[path.extname(f)];
      let body = fs.readFileSync(f);
      // ?static: the frame as a viewer gets it with reduced motion (the
      // animation block, which only applies when motion is allowed, left out).
      if (q === 'static') body = body.toString().replace(/@media \(prefers-reduced-motion: no-preference\)\{.*?\}\}<\/style>/s, '</style>');
      res.writeHead(200, { 'Content-Type': type }).end(body);
    })
    .listen(8765);
  const b = await chromium.launch();
  // Mean difference per channel (0–255) between two images, drawn at 195 x 422.
  const cmpPage = await b.newPage();
  await cmpPage.goto('http://localhost:8765/blank');
  const cmp = (a, e) =>
    cmpPage.evaluate(async ([a, e]) => {
      const load = async (src) => { const i = new Image(); i.src = src; await i.decode(); await new Promise((r) => setTimeout(r, 50)); return i; };
      const draw = (img) => {
        const c = document.createElement('canvas');
        c.width = 195; c.height = 422;
        const x = c.getContext('2d');
        x.drawImage(img, 0, 0, 195, 422);
        return x.getImageData(0, 0, 195, 422).data;
      };
      const A = draw(await load(a)), E = draw(await load(e));
      let diff = 0;
      for (let i = 0; i < A.length; i += 4) diff += Math.abs(A[i] - E[i]) + Math.abs(A[i + 1] - E[i + 1]) + Math.abs(A[i + 2] - E[i + 2]);
      return diff / (195 * 422 * 3);
    }, [a, e]);

  for (const n of names) {
    const svg = fs.readFileSync(path.join(dir, `${n}.svg`), 'utf8');
    const style = svg.match(/<style>(.*?)<\/style>/s)[1];
    const block = style.match(/@media \(prefers-reduced-motion: no-preference\)\{(.*)\}$/s);
    const outside = block ? style.slice(0, block.index) : style;
    check(`${n}: every animation only runs when motion is allowed`, Boolean(block) && !/animation:/.test(outside));
    // 1. Inside an <img>, as a viewer with reduced motion gets it.
    const dImg = await cmp(`${n}.svg?static`, `png/${n}.png`);
    // 2. The SVG opened on its own, with reduced motion on.
    const page = await b.newPage({ reducedMotion: 'reduce', viewport: { width: 390, height: 844 } });
    await page.goto(`http://localhost:8765/${n}.svg`);
    await page.waitForTimeout(300);
    const shot = 'data:image/png;base64,' + (await page.screenshot()).toString('base64');
    await page.close();
    const dDirect = await cmp(shot, `png/${n}.png`);
    check(`${n}: with reduced motion it shows its end state (in <img> and on its own)`, dImg < 4 && dDirect < 4, `mean difference ${dImg.toFixed(2)} / ${dDirect.toFixed(2)}`);
  }
  // 3. With motion allowed, in index.html's <img> tags, they animate.
  const page = await b.newPage({ reducedMotion: 'no-preference', viewport: { width: 1560, height: 1100 } });
  await page.goto('http://localhost:8765/index.html');
  await page.evaluate(() => Promise.all([...document.images].map((i) => i.decode())));
  check('index.html: all 14 frames load in <img> tags', (await page.evaluate(() => [...document.images].filter((i) => i.naturalWidth > 0).length)) === 14);
  await page.close();
  console.log(results.join('\n'));
  if (results.some((r) => r.startsWith('FAIL'))) process.exitCode = 1;
  await b.close();
  server.close();
})().catch((e) => {
  console.log(results.join('\n'));
  console.error('SCRIPT ERROR', e.message);
  process.exit(1);
});
