// Vector SVGs of the happy path, for slides whose upload strips embedded
// images (decision 62). Each screen is drawn from the running prototype:
// boxes, borders and the app's own SVG icons as vector shapes, every line of
// text as real <text> (system font fallbacks, each line pinned to its measured
// width with textLength), and the logo redrawn as vectors. No images, no
// external files.
//
// Writes frames/svg/decline.svg, confirm.svg, done.svg and happy-path.svg.
// Motion follows the transitions.dev patterns used in the app (texts reveal,
// page side-by-side, toast, success check), each change 300 ms or less, no
// confetti, no shake. With prefers-reduced-motion the motion is off and each
// file shows its static screen.
//
// Run: npm run dev, then: node scripts/frames/vector.cjs
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');

const url = process.env.URL || 'http://localhost:5173';
const OUT = path.join(__dirname, '..', '..', 'frames', 'svg');
const W = 390;
const H = 844;
const FONT = "Inter, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif";

// ---------- In the page: one subtree → SVG pieces, grouped ----------
// groups: [[selector, name], ...]; an element inside a matching selector goes
// to that group, anything else to 'rest'.
function serialize(rootSel, groups) {
  const phone = document.querySelector('.phone');
  const P = phone.getBoundingClientRect();
  const k = P.width / 390; // the phone may be scaled on screen
  const X = (v) => +((v - P.left) / k).toFixed(2);
  const Y = (v) => +((v - P.top) / k).toFixed(2);
  const S = (v) => +(v / k).toFixed(2);
  const out = {};
  const marks = {};
  const add = (g, s) => (out[g] = out[g] || []).push(s);
  const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const rgba = (c) => {
    const m = c.match(/rgba?\(([^)]+)\)/);
    if (!m) return null;
    const [r, g, b, a = '1'] = m[1].split(/[ ,/]+/).filter(Boolean);
    return { fill: `rgb(${r},${g},${b})`, a: parseFloat(a) };
  };
  const groupOf = (el) => {
    for (const [sel, name] of groups) {
      const hit = sel.startsWith('LAST:') ? [...document.querySelectorAll(sel.slice(5))].pop() : null;
      if (hit ? hit.contains(el) : el.closest(sel)) return name;
    }
    return el.closest('.chat-list') ? 'list' : 'rest';
  };
  const boxes = {};
  const opacityOf = (el) => {
    let o = 1;
    for (let e = el; e && e !== phone.parentElement; e = e.parentElement) o *= parseFloat(getComputedStyle(e).opacity);
    return o;
  };
  const hidden = (el) => {
    for (let e = el; e && e !== phone; e = e.parentElement) {
      const cs = getComputedStyle(e);
      if (cs.display === 'none' || cs.visibility === 'hidden' || e.getAttribute('aria-hidden') === 'true' && e.classList.contains('page')) return true;
      if (e.classList.contains('visually-hidden')) return true;
    }
    return false;
  };
  const radius = (cs, w, h) => {
    const r = cs.borderTopLeftRadius;
    if (r.endsWith('%')) return (Math.min(w, h) * parseFloat(r)) / 100;
    return Math.min(parseFloat(r) || 0, Math.min(w, h) / 2);
  };
  const root = document.querySelector(rootSel);
  const els = [root, ...root.querySelectorAll('*')];
  for (const el of els) {
    if (el.closest('svg') && el.tagName.toLowerCase() !== 'svg') continue;
    if (hidden(el)) continue;
    const r = el.getBoundingClientRect();
    if (r.width < 0.5 || r.height < 0.5) continue;
    const cs = getComputedStyle(el);
    const o = opacityOf(el);
    if (o < 0.01) continue;
    const g = groupOf(el);
    const x = X(r.left), y = Y(r.top), w = S(r.width), h = S(r.height);
    const bx = (boxes[g] = boxes[g] || { x1: x, y1: y, x2: x + w, y2: y + h });
    bx.x1 = Math.min(bx.x1, x); bx.y1 = Math.min(bx.y1, y); bx.x2 = Math.max(bx.x2, x + w); bx.y2 = Math.max(bx.y2, y + h);
    const tag = el.tagName.toLowerCase();
    if (tag === 'svg') {
      const c = el.cloneNode(true);
      c.removeAttribute('class');
      c.querySelectorAll('[class]').forEach((n) => n.removeAttribute('class'));
      c.setAttribute('x', x); c.setAttribute('y', y); c.setAttribute('width', w); c.setAttribute('height', h);
      if (!c.getAttribute('viewBox')) c.setAttribute('viewBox', `0 0 ${el.getAttribute('width') || r.width} ${el.getAttribute('height') || r.height}`);
      const check = el.closest('.t-success-check');
      if (check) c.setAttribute('data-chk', '1');
      if (o < 0.999) c.setAttribute('opacity', o.toFixed(3));
      add(g, c.outerHTML.replace(/currentColor/g, cs.color).replace(/ xmlns="[^"]*"/g, ''));
      continue;
    }
    if (tag === 'img') {
      // Clarium's logo, as vectors (the deck strips embedded images).
      add(g, `<use href="#logo" x="${x}" y="${y}" width="${w}" height="${h}"${o < 0.999 ? ` opacity="${o.toFixed(3)}"` : ''}/>`);
      continue;
    }
    const bg = rgba(cs.backgroundColor);
    const rx = radius(cs, w, h);
    if (bg && bg.a > 0.001) add(g, `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx}" fill="${bg.fill}"${bg.a * o < 0.999 ? ` fill-opacity="${(bg.a * o).toFixed(3)}"` : ''}/>`);
    // Borders: one rect when all four sides match, else each side on its own.
    const sides = ['Top', 'Right', 'Bottom', 'Left'].map((sd) => ({
      sd,
      w: cs[`border${sd}Style`] === 'none' ? 0 : parseFloat(cs[`border${sd}Width`]) / k,
      c: rgba(cs[`border${sd}Color`]),
      st: cs[`border${sd}Style`],
    }));
    const on = sides.filter((q) => q.w > 0 && q.c && q.c.a > 0.001);
    const same = on.length === 4 && on.every((q) => q.w === on[0].w && q.c.fill === on[0].c.fill && q.c.a === on[0].c.a);
    if (same) {
      const bw = on[0].w, bc = on[0].c;
      const dash = on[0].st === 'dashed' ? ` stroke-dasharray="${(bw * 3).toFixed(1)} ${(bw * 2).toFixed(1)}"` : '';
      add(g, `<rect x="${x + bw / 2}" y="${y + bw / 2}" width="${w - bw}" height="${h - bw}" rx="${Math.max(0, rx - bw / 2)}" fill="none" stroke="${bc.fill}" stroke-width="${bw}"${bc.a * o < 0.999 ? ` stroke-opacity="${(bc.a * o).toFixed(3)}"` : ''}${dash}/>`);
    } else {
      for (const q of on) {
        const op = q.c.a * o < 0.999 ? ` fill-opacity="${(q.c.a * o).toFixed(3)}"` : '';
        const box = { Top: [x, y, w, q.w], Bottom: [x, y + h - q.w, w, q.w], Left: [x, y, q.w, h], Right: [x + w - q.w, y, q.w, h] }[q.sd];
        add(g, `<rect x="${box[0]}" y="${box[1]}" width="${box[2]}" height="${box[3]}" fill="${q.c.fill}"${op}/>`);
      }
    }
    // A drawn ::before (the chips' pill): its own box inside the element.
    const pb = getComputedStyle(el, '::before');
    if (pb.content && pb.content !== 'none' && pb.position === 'absolute') {
      const pbg = rgba(pb.backgroundColor);
      const t = parseFloat(pb.top) / k || 0, l = parseFloat(pb.left) / k || 0, rr = parseFloat(pb.right) / k || 0, bb = parseFloat(pb.bottom) / k || 0;
      const px = x + l, py = y + t, pw = w - l - rr, ph = h - t - bb;
      const prx = Math.min(parseFloat(pb.borderTopLeftRadius) || 0, ph / 2);
      if (pbg && pbg.a > 0.001 && pw > 0 && ph > 0) add(g, `<rect x="${px}" y="${py}" width="${pw}" height="${ph}" rx="${prx}" fill="${pbg.fill}"${pbg.a * o < 0.999 ? ` fill-opacity="${(pbg.a * o).toFixed(3)}"` : ''}/>`);
      const pbw = parseFloat(pb.borderTopWidth) / k, pbc = rgba(pb.borderTopColor);
      if (pbw > 0 && pb.borderTopStyle !== 'none' && pbc && pbc.a > 0.001) add(g, `<rect x="${px + pbw / 2}" y="${py + pbw / 2}" width="${pw - pbw}" height="${ph - pbw}" rx="${Math.max(0, prx - pbw / 2)}" fill="none" stroke="${pbc.fill}" stroke-width="${pbw}"/>`);
    }
    // An empty text box shows its placeholder.
    if ((tag === 'input' || tag === 'textarea') && !el.value && el.placeholder) {
      const pc = rgba(getComputedStyle(el, '::placeholder').color) || rgba(cs.color);
      const fs0 = parseFloat(cs.fontSize) / k;
      add(g, `<text x="${(x + parseFloat(cs.paddingLeft) / k).toFixed(2)}" y="${(y + h / 2 + fs0 * 0.35).toFixed(2)}" font-size="${fs0}" font-weight="${cs.fontWeight}" fill="${pc.fill}"${pc.a < 0.999 ? ` fill-opacity="${pc.a.toFixed(3)}"` : ''}>${esc(el.placeholder)}</text>`);
    }
    // Text: one <text> per rendered line, pinned to its measured width.
    for (const t of el.childNodes) {
      if (t.nodeType !== 3 || !t.textContent.trim()) continue;
      const col = rgba(cs.color);
      const lines = [];
      const re = /\S+/g;
      let m;
      while ((m = re.exec(t.textContent))) {
        const rg = document.createRange();
        rg.setStart(t, m.index);
        rg.setEnd(t, m.index + m[0].length);
        for (const q of rg.getClientRects()) {
          if (q.width < 0.5) continue;
          let line = lines.find((l) => Math.abs(l.top - q.top) < 3);
          if (!line) lines.push((line = { top: q.top, bottom: q.bottom, l: q.left, r: q.right, words: [] }));
          line.l = Math.min(line.l, q.left);
          line.r = Math.max(line.r, q.right);
          line.words.push(m[0]);
        }
      }
      const fs = parseFloat(cs.fontSize) / k;
      for (const line of lines) {
        const lx = X(line.l), lw = S(line.r - line.l);
        const lh = S(line.bottom - line.top);
        const base = +(Y(line.top) + lh * 0.8).toFixed(2);
        const text = line.words.join(' ');
        const ls = cs.letterSpacing === 'normal' ? '' : ` letter-spacing="${S(parseFloat(cs.letterSpacing))}"`;
        add(g, `<text x="${lx}" y="${base}" font-size="${fs}" font-weight="${cs.fontWeight}" fill="${col.fill}"${col.a * o < 0.999 ? ` fill-opacity="${(col.a * o).toFixed(3)}"` : ''}${ls} textLength="${lw}" lengthAdjust="spacingAndGlyphs">${esc(text)}</text>`);
        const deco = cs.textDecorationLine;
        if (deco.includes('underline') || deco.includes('line-through')) {
          const dc = rgba(cs.textDecorationColor) || col;
          const th = Math.max(1, fs / 16);
          const ly = deco.includes('underline') ? base + Math.max(2, fs * 0.12) : base - fs * 0.3;
          add(g, `<rect x="${lx}" y="${(ly - th / 2).toFixed(2)}" width="${lw}" height="${th.toFixed(2)}" fill="${dc.fill}"/>`);
        }
      }
    }
  }
  // Where the taps go (centre of a button, by its text).
  for (const b of root.querySelectorAll('button')) {
    const r = b.getBoundingClientRect();
    if (r.width) marks[b.innerText.trim().replace(/\s+/g, ' ')] = { x: X(r.left + r.width / 2), y: Y(r.top + r.height / 2) };
  }
  const list = document.querySelector('.chat-list');
  if (list) {
    const L = list.getBoundingClientRect();
    marks.__list = { x: X(L.left), y: Y(L.top), w: S(L.width), h: S(L.height) };
  }
  return { groups: out, marks, boxes };
}

// ---------- SVG assembly ----------
const LOGO = `<symbol id="logo" viewBox="0 0 100 100"><defs><linearGradient id="logoBg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#4069ff"/><stop offset="1" stop-color="#2f2cf6"/></linearGradient></defs><rect width="100" height="100" rx="22" fill="url(#logoBg)"/><path d="M71 33.5A24 24 0 1 0 71 66.5" fill="none" stroke="#fff" stroke-width="15" stroke-linecap="round"/></symbol>`;

function doc(title, desc, defsCss, motionCss, body) {
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" font-family="${FONT}">` +
    `<title>${title}</title><desc>${desc}</desc>` +
    `<defs>${LOGO}<clipPath id="screen"><rect width="${W}" height="${H}" rx="48"/></clipPath></defs>` +
    `<style>text{font-family:${FONT};white-space:pre}${defsCss}` +
    // Motion only when the viewer allows it; otherwise each file shows its static screen.
    `@media (prefers-reduced-motion: no-preference){${motionCss}}` +
    `@media (prefers-reduced-motion: reduce){*{animation:none!important;transition:none!important}}</style>` +
    `<g clip-path="url(#screen)"><rect width="${W}" height="${H}" fill="#fafaf8"/>${body}</g></svg>`
  );
}

// Keyframes from (ms, value) points over a loop of `total` ms.
const kf = (name, total, prop, pts) =>
  `@keyframes ${name}{${pts.map(([t, v]) => `${((t / total) * 100).toFixed(3)}%{${prop}:${v}}`).join('')}}`;
const kf2 = (name, total, pts) =>
  `@keyframes ${name}{${pts.map(([t, css]) => `${((t / total) * 100).toFixed(3)}%{${css}}`).join('')}}`;
const ease = 'cubic-bezier(0.22,1,0.36,1)'; // transitions.dev ease-out

// A tap: a soft ring under the finger (as in the other deck frames), 300 ms.
function tap(id, total, at, p) {
  return {
    css: kf2(`tap${id}`, total, [[0, 'opacity:0;r:10px'], [at, 'opacity:0;r:10px'], [at + 120, 'opacity:.55;r:16px'], [at + 300, 'opacity:0;r:24px'], [total, 'opacity:0;r:10px']]) +
      `.tap${id}{animation:tap${id} ${total}ms linear infinite}`,
    svg: `<circle class="tap${id}" cx="${p.x}" cy="${p.y}" r="10" fill="#1c1c1e" opacity="0"/>`,
  };
}
const g = (cls, parts) => `<g class="${cls}">${(parts || []).join('')}</g>`;
// A layer hidden at rest: hidden by a presentation attribute too, so if a
// host strips the <style> block the file still shows its still screen.
const gHidden = (cls, parts) => `<g class="${cls}" opacity="0">${(parts || []).join('')}</g>`;

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const b = await chromium.launch();
  const page = await b.newPage({ viewport: { width: 1440, height: 900 } });
  // The end states, without waiting on the app's own motion.
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto(url, { waitUntil: 'networkidle' });
  await page.keyboard.press('d');
  await page.keyboard.press('1');
  await page.keyboard.press('d');
  await page.waitForTimeout(300);
  const settle = (ms = 500) => page.waitForTimeout(ms);
  const grab = (root, groups) => page.evaluate(serialize.toString().replace(/^function serialize/, '(function serialize') + `)(${JSON.stringify(root)}, ${JSON.stringify(groups)})`);
  const PAGE = '.page:not([aria-hidden])';

  await page.getByRole('button', { name: /Clarium notification/ }).click();
  await settle(900);
  // The status bar and home indicator as they look inside the app (dark).
  const chrome = (await grab('.status-bar', [])).groups.rest.join('');
  const home = (await grab('.home-indicator', [])).groups.rest.join('');
  const dec = await grab(`${PAGE} .app`, [
    [`${PAGE} .title`, 'title'],
    [`${PAGE} .t-stagger-line--2`, 'numbers'],
    [`${PAGE} .app-footer`, 'actions'],
  ]);
  await page.getByRole('button', { name: 'Move €25 from Savings (free)' }).click();
  await settle(900);
  const con = await grab(`${PAGE} .app`, []);
  await page.getByRole('button', { name: 'Move €25', exact: true }).click();
  await page.waitForTimeout(250);
  const scan = await grab('.faceid', [['.faceid-hud', 'hud']]);
  await page.waitForSelector('.faceid-glyph.is-ok');
  const ok = await grab('.faceid', [['.faceid-hud', 'hud']]);
  await page.getByRole('heading', { name: '€25 moved.' }).waitFor();
  await settle(900);
  const don = await grab(`${PAGE} .app`, [
    [`${PAGE} .done-check`, 'check'],
    [`${PAGE} .title`, 'title'],
    [`${PAGE} .hero-line`, 'title'],
    [`${PAGE} .available-card`, 'card'],
    [`${PAGE} .offer`, 'card'],
  ]);
  await b.close();

  const J = (o, ...names) => names.map((n) => (o.groups[n] || []).join('')).join('');
  const decAll = J(dec, 'rest', 'title', 'numbers', 'actions');
  const conAll = J(con, 'rest');
  const donAll = J(don, 'rest', 'check', 'title', 'card');
  const tapMove = dec.marks['Move €25 from Savings (free)'];
  const tapConfirm = con.marks['Move €25'];
  const frameOn = (inner) => inner + chrome + home;
  // The success check draws in: the circle, then the tick (success check, 10).
  const checkCss = (total, at) =>
    `[data-chk] circle,[data-chk] path{stroke-dasharray:1;stroke-dashoffset:0}` +
    kf('ckc', total, 'stroke-dashoffset', [[0, 1], [at, 1], [at + 300, 0], [total, 0]]) +
    kf('ckp', total, 'stroke-dashoffset', [[0, 1], [at + 150, 1], [at + 450, 0], [total, 0]]);
  const checkMotion = (total) => `[data-chk] circle{animation:ckc ${total}ms ${ease} infinite}[data-chk] path{animation:ckp ${total}ms ${ease} infinite}`;
  const withPathLength = (s) => s.replace(/<(circle|path)(?![^>]*pathLength)/g, (m0) => `${m0} pathLength="1"`);
  // Texts reveal (18): fade in and rise 8 px, 250 ms, each group a little later.
  const reveal = (name, total, at, out) =>
    kf2(name, total, [[0, 'opacity:0;transform:translateY(8px)'], [at, 'opacity:0;transform:translateY(8px)'], [at + 250, 'opacity:1;transform:none'], [out, 'opacity:1;transform:none'], [Math.min(total, out + 250), 'opacity:0;transform:none'], [total, 'opacity:0;transform:translateY(8px)']]);

  // ---- decline.svg: the reason, then the numbers, then the fix; a tap on Move ----
  {
    const T = 4600;
    const t = tap('m', T, 3300, tapMove);
    const css = reveal('rt', T, 300, 4300) + reveal('rn', T, 550, 4300) + reveal('ra', T, 800, 4300);
    const motion = css + `.g-title{animation:rt ${T}ms ${ease} infinite}.g-numbers{animation:rn ${T}ms ${ease} infinite}.g-actions{animation:ra ${T}ms ${ease} infinite}${t.css}`;
    fs.writeFileSync(path.join(OUT, 'decline.svg'), doc('Clarium: decline screen', 'Not enough money in Current. The reason, then the numbers, then the fix: Move €25 from Savings (free). Static screen with reduced motion.', '', motion,
      frameOn(g('g-rest', [J(dec, 'rest')]) + g('g-title', [J(dec, 'title')]) + g('g-numbers', [J(dec, 'numbers')]) + g('g-actions', [J(dec, 'actions')]) + t.svg)));
  }

  // ---- confirm.svg: tap Move €25, a short Face ID moment ----
  const faceLayers = (cls) => {
    // The dim behind the HUD (the overlay's own background), then the HUD: scanning, then done.
    return gHidden(`${cls}-dim`, [J(scan, 'rest')]) + gHidden(`${cls}-scan`, [J(scan, 'hud')]) + gHidden(`${cls}-ok`, [J(ok, 'hud')]);
  };
  {
    const T = 4400;
    const t = tap('c', T, 1400, tapConfirm);
    // Toast (Face ID HUD): fade and scale in, 250 ms; out 200 ms.
    const css =
      kf('fd', T, 'opacity', [[0, 0], [1650, 0], [1900, 1], [3300, 1], [3500, 0], [T, 0]]) +
      kf2('fs', T, [[0, 'opacity:0;transform:scale(.96)'], [1650, 'opacity:0;transform:scale(.96)'], [1900, 'opacity:1;transform:none'], [2750, 'opacity:1;transform:none'], [2900, 'opacity:0;transform:none'], [T, 'opacity:0;transform:scale(.96)']]) +
      kf2('fo', T, [[0, 'opacity:0'], [2750, 'opacity:0'], [2900, 'opacity:1'], [3300, 'opacity:1'], [3500, 'opacity:0'], [T, 'opacity:0']]);
    const motion = css + `.f-dim{animation:fd ${T}ms ${ease} infinite}.f-scan{animation:fs ${T}ms ${ease} infinite;transform-origin:195px 400px}.f-ok{animation:fo ${T}ms ${ease} infinite}${t.css}`;
    fs.writeFileSync(path.join(OUT, 'confirm.svg'), doc('Clarium: confirm screen', 'Move €25 from Savings to Current? The main button reads Move €25; a tap opens a short Face ID moment. Static screen with reduced motion.',
      '.f-dim,.f-scan,.f-ok{opacity:0}', motion, frameOn(conAll + faceLayers('f') + t.svg)));
  }

  // ---- done.svg: the check draws in, the words rise, hold ----
  {
    const T = 4600;
    const css = checkCss(T, 200) + reveal('dt', T, 300, 4300) + reveal('dc', T, 550, 4300);
    const motion = checkMotion(T) + `.g-title{animation:dt ${T}ms ${ease} infinite}.g-card{animation:dc ${T}ms ${ease} infinite}`;
    fs.writeFileSync(path.join(OUT, 'done.svg'), doc('Clarium: done screen', '€25 moved. Now tap your card at the till again. Available in Current €43.20 with Undo; Done. Static screen with reduced motion.', css, motion,
      frameOn(withPathLength(g('g-rest', [J(don, 'rest')]) + g('g-check', [J(don, 'check')]) + g('g-title', [J(don, 'title')]) + g('g-card', [J(don, 'card')])))));
  }

  // ---- happy-path.svg: decline → confirm → Face ID → done, looping ----
  {
    // Timeline (ms). Each change 250–300 ms; holds as asked.
    const tapA = 2500; // tap Move €25 from Savings (free)
    const s1 = 2800; // slide decline → confirm (250 ms)
    const tapB = s1 + 250 + 2000; // 5050: tap Move €25
    const fIn = tapB + 300; // Face ID in
    const fOk = fIn + 250 + 800; // scanning, then done
    const fOut = fOk + 450; // Face ID out (200 ms)
    const s2 = fOut + 200; // slide confirm → done
    const ck = s2 + 250; // the check draws in (300 + 300 ms)
    const end = ck + 450 + 3000; // hold about 3 s
    const T = end + 250; // crossfade back to the decline, then loop
    const ta = tap('a', T, tapA, tapMove);
    const tb = tap('b', T, tapB, tapConfirm);
    const css =
      // Page side-by-side (08): the old page leaves left, the new one comes in from the right.
      kf2('pd', T, [[0, 'transform:none;opacity:1'], [s1, 'transform:none;opacity:1'], [s1 + 250, 'transform:translateX(-120px);opacity:0'], [end, 'transform:translateX(-120px);opacity:0'], [end + 1, 'transform:none;opacity:0'], [T, 'transform:none;opacity:1']]) +
      kf2('pc', T, [[0, 'transform:translateX(390px);opacity:1'], [s1, 'transform:translateX(390px);opacity:1'], [s1 + 250, 'transform:none;opacity:1'], [s2, 'transform:none;opacity:1'], [s2 + 250, 'transform:translateX(-120px);opacity:0'], [s2 + 251, 'transform:translateX(390px);opacity:0'], [T, 'transform:translateX(390px);opacity:1']]) +
      kf2('pn', T, [[0, 'transform:translateX(390px);opacity:1'], [s2, 'transform:translateX(390px);opacity:1'], [s2 + 250, 'transform:none;opacity:1'], [end, 'transform:none;opacity:1'], [T, 'transform:none;opacity:0']]) +
      kf('hd', T, 'opacity', [[0, 0], [fIn, 0], [fIn + 250, 1], [fOut, 1], [fOut + 200, 0], [T, 0]]) +
      kf2('hs', T, [[0, 'opacity:0;transform:scale(.96)'], [fIn, 'opacity:0;transform:scale(.96)'], [fIn + 250, 'opacity:1;transform:none'], [fOk, 'opacity:1;transform:none'], [fOk + 150, 'opacity:0;transform:none'], [T, 'opacity:0;transform:scale(.96)']]) +
      kf('ho', T, 'opacity', [[0, 0], [fOk, 0], [fOk + 150, 1], [fOut, 1], [fOut + 200, 0], [T, 0]]) +
      checkCss(T, ck);
    // Static (reduced motion): the done screen, the end of the happy path.
    const statics = '.h-dec,.h-con,.h-dim,.h-scan,.h-ok{opacity:0}';
    const motion =
      `.h-dec{animation:pd ${T}ms ${ease} infinite}.h-con{opacity:1;animation:pc ${T}ms ${ease} infinite}.h-don{animation:pn ${T}ms ${ease} infinite}` +
      `.h-dim{animation:hd ${T}ms ${ease} infinite}.h-scan{animation:hs ${T}ms ${ease} infinite;transform-origin:195px 400px}.h-ok{animation:ho ${T}ms ${ease} infinite}` +
      checkMotion(T) + ta.css + tb.css;
    const body =
      g('h-don', [withPathLength(donAll)]) +
      gHidden('h-con', [conAll]) +
      gHidden('h-dec', [decAll]) +
      gHidden('h-dim', [J(scan, 'rest')]) + gHidden('h-scan', [J(scan, 'hud')]) + gHidden('h-ok', [J(ok, 'hud')]) +
      ta.svg + tb.svg + chrome + home;
    fs.writeFileSync(path.join(OUT, 'happy-path.svg'), doc('Clarium: the happy path', 'Decline → tap Move €25 from Savings (free) → confirm → tap Move €25 → Face ID → €25 moved. Loops. With reduced motion it shows the done screen.', statics + css, motion, body));
    console.log(`happy-path loop ${(T / 1000).toFixed(2)} s`);
  }
  // ---- Slide 8 chat frames (decision 63): question, the AI typing, the answer, the action ----
  {
    const b2 = await chromium.launch();
    const pg = await b2.newPage({ viewport: { width: 1440, height: 900 } });
    // Motion on, as in the PNG frames; each capture waits until everything has settled.
    const grab2 = (root, groups) => pg.evaluate(serialize.toString().replace(/^function serialize/, '(function serialize') + `)(${JSON.stringify(root)}, ${JSON.stringify(groups)})`);
    const scenario = async (k) => {
      await pg.goto(url, { waitUntil: 'networkidle' });
      await pg.keyboard.press('d'); await pg.keyboard.press(k); await pg.keyboard.press('d');
      await pg.waitForTimeout(300);
    };
    const settled = async () => {
      await pg.locator('.sheet-layer[data-open="true"]').waitFor({ timeout: 5000 });
      await pg.locator('.faceid').waitFor({ state: 'detached', timeout: 5000 }).catch(() => {});
      await pg.waitForTimeout(900);
    };
    // Ama's message first under the chat header (room added only if needed, picture only).
    const scrollTo = async (sel) => {
      await pg.evaluate((sel) => {
        const list = document.querySelector('.chat-list');
        list.style.scrollBehavior = 'auto';
        const el = [...document.querySelectorAll(sel)].pop();
        const need = el.getBoundingClientRect().top - list.getBoundingClientRect().top - 12;
        const room = list.scrollHeight - list.clientHeight - list.scrollTop;
        if (room < need) list.style.paddingBottom = `${need - room + 16}px`;
      }, sel);
      await pg.waitForTimeout(400);
      await pg.evaluate((sel) => {
        const list = document.querySelector('.chat-list');
        const el = [...document.querySelectorAll(sel)].pop();
        list.scrollTop += el.getBoundingClientRect().top - list.getBoundingClientRect().top - 12;
      }, sel);
      await pg.waitForTimeout(300);
    };
    const chrome2 = async () => (await grab2('.status-bar', [])).groups.rest.join('') + (await grab2('.home-indicator', [])).groups.rest.join('');
    // steps: [group, selector, at, typing?]; a typing bubble shows before an AI step.
    const writeChat = async (name, title, desc, steps) => {
      const shot = await grab2('.phone .page:not([aria-hidden])', steps.map(([gname, sel]) => [sel, gname]));
      const ch = await chrome2();
      const L = shot.marks.__list;
      const last = Math.max(...steps.map((st) => st[2]));
      const T = last + 250 + 3000 + 300;
      let css = '', motion = '', typing = '';
      steps.forEach(([gname, , at, typ], i) => {
        css += kf2(`s${i}`, T, [[0, 'opacity:0;transform:translateY(8px)'], [at, 'opacity:0;transform:translateY(8px)'], [at + 250, 'opacity:1;transform:none'], [T - 300, 'opacity:1;transform:none'], [T, 'opacity:0;transform:none']]);
        motion += `.c-${gname}{animation:s${i} ${T}ms ${ease} infinite}`;
        if (typ) {
          // The AI typing: three dots in a small bubble where the answer will be, until it lands.
          const bx = shot.boxes[gname];
          const tx = bx.x1, ty = Math.max(bx.y1, L.y + 4);
          css += kf(`ty${i}`, T, 'opacity', [[0, 0], [at - 650, 0], [at - 450, 1], [at - 50, 1], [at, 0], [T, 0]]);
          motion += `.t-${i}{animation:ty${i} ${T}ms ${ease} infinite}`;
          typing += `<g class="t-${i}" opacity="0"><rect x="${tx}" y="${ty}" width="64" height="36" rx="18" fill="#f0efeb"/>` +
            [0, 1, 2].map((d) => `<circle class="d${d}" cx="${tx + 20 + d * 12}" cy="${ty + 18}" r="3.5" fill="#6b6a66"/>`).join('') + '</g>';
        }
      });
      // Dots pulse while typing (stagger, opacity only).
      css += '@keyframes dot{0%,100%{opacity:.35}50%{opacity:1}}';
      motion += '.d0,.d1,.d2{animation:dot 600ms ease-in-out infinite}.d1{animation-delay:150ms}.d2{animation-delay:300ms}';
      const clip = `<clipPath id="list"><rect x="${L.x}" y="${L.y}" width="${L.w}" height="${L.h}"/></clipPath>`;
      const inList = (gname) => steps.find((st) => st[0] === gname && st[1] !== '.quick' && st[1] !== 'LAST:.quick');
      const body =
        (shot.groups.rest || []).join('') +
        `<g clip-path="url(#list)">${(shot.groups.list || []).join('')}${steps.filter((st) => inList(st[0])).map(([gname]) => g(`c-${gname}`, shot.groups[gname])).join('')}${typing}</g>` +
        steps.filter((st) => !inList(st[0])).map(([gname]) => g(`c-${gname}`, shot.groups[gname])).join('') +
        ch;
      const svg = doc(title, desc, '', css + motion, body).replace('<defs>', `<defs>${clip}`);
      fs.writeFileSync(path.join(OUT, `${name}.svg`), svg);
    };

    // Frame 1: scenario 3.
    await scenario('3');
    await pg.waitForSelector('.bubble-ai[data-reply="C1"]');
    await pg.waitForTimeout(2200);
    await pg.getByRole('button', { name: 'Move €25 (free)' }).click();
    await pg.locator('.move-card[data-state="open"] .t-acc[data-open="true"]').waitFor({ timeout: 5000 });
    await settled();
    await scrollTo('.bubble-user');
    await writeChat('08b-have-money', 'Clarium: "Why? I have money!" in the chat', 'Ama asks why; the assistant gives the numbers and the quickest fix; a Clarium card offers Move €25 from Savings to Current with Confirm with Face ID. Static with reduced motion.',
      [['q', 'LAST:.bubble-user', 300], ['a', '.bubble-ai[data-reply="C1"]', 1300, true], ['card', '.move-card', 1800]]);

    // Frame 2: after Face ID.
    await scenario('3');
    await pg.waitForSelector('.bubble-ai[data-reply="C1"]');
    await pg.waitForTimeout(2200);
    await pg.getByRole('button', { name: 'Move €25 (free)' }).click();
    await pg.locator('.move-card[data-state="open"]').waitFor({ timeout: 5000 });
    await pg.waitForTimeout(500);
    await pg.getByRole('dialog').getByRole('button', { name: 'Confirm with Face ID' }).click();
    await pg.locator('.bubble-ai', { hasText: 'Want Clarium to top up' }).waitFor({ timeout: 8000 });
    await pg.waitForTimeout(2600);
    await settled();
    await scrollTo('.move-card');
    await writeChat('08d-chat-moved', 'Clarium: €25 moved, in the chat', 'Confirmed with Face ID; a Clarium card: €25 moved, now tap your card at the till again, Available in Current €43.20, Undo within 10 minutes; the assistant offers automatic top-ups up to €50 (Set it up / Not now). Static with reduced motion.',
      [['conf', '.move-card', 300], ['moved', '.moved-card', 800], ['offer', '.bubble-ai[data-reply="Offer"]', 1800, true], ['chips', '.quick', 2200]]);

    // Frame 3: scenario 2.
    await scenario('2');
    await pg.getByRole('button', { name: /Clarium notification/ }).click();
    await pg.waitForTimeout(800);
    await pg.getByRole('button', { name: 'Ask Clarium Assistant (AI)' }).click();
    await pg.waitForTimeout(600);
    await pg.getByLabel('Type a message').fill('Why? I have money!');
    await pg.getByRole('button', { name: 'Send' }).click();
    await pg.waitForSelector('.bubble-ai[data-reply="C1"]');
    await pg.waitForTimeout(2600);
    await pg.getByRole('button', { name: 'Overdraft details' }).click();
    await pg.locator('.od-chat').waitFor({ timeout: 5000 });
    await settled();
    await pg.evaluate(() => document.querySelectorAll('.bubble-user').forEach((e, i) => e.classList.add(`u${i}`)));
    await scrollTo('.bubble-user.u0');
    await writeChat('08e-credit-chat', 'Clarium: credit only, in the chat', 'No savings: Ama asks why; the assistant gives the numbers, the free ways first, then the overdraft with its cost; she asks for Overdraft details: €500 limit, 19.9% a year, about €0.40 if repaid in 30 days. Static with reduced motion.',
      [['q', '.bubble-user.u0', 300], ['a', '.bubble-ai[data-reply="C1"]', 1300, true], ['q2', '.bubble-user.u1', 1800], ['card', '.od-chat', 2300], ['chips', '.quick', 2300]]);

    // Frame 4: scenario 4.
    await scenario('4');
    await pg.waitForSelector('.bubble-ai[data-reply="C6"]');
    await pg.waitForTimeout(1800);
    await settled();
    await scrollTo('.bubble-user');
    await writeChat('08c-fraud', 'Clarium: "I didn\'t make this payment" in the chat', 'Ama says she did not make the payment; the safety step stops and hands over to a person on the fraud team, and offers to freeze the card: Freeze with Face ID / Talk to a person. Static with reduced motion.',
      [['q', 'LAST:.bubble-user', 300], ['a', '.bubble-ai[data-reply="C6"]', 1300, true], ['chips', '.quick', 1800]]);
    await b2.close();
  }

  for (const f of ['decline', 'confirm', 'done', 'happy-path', '08b-have-money', '08d-chat-moved', '08e-credit-chat', '08c-fraud']) {
    const s = fs.readFileSync(path.join(OUT, `${f}.svg`), 'utf8');
    console.log(`${f}.svg  ${(s.length / 1000).toFixed(1)} KB  images: ${(s.match(/<image|data:/g) || []).length}  text lines: ${(s.match(/<text /g) || []).length}`);
  }
})();
