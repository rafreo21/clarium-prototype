// Final check (prompt 9): records every line of text that appears on the phone
// while a browser suite runs, so scripts/audit-check.mjs can check each one
// against the conversation script and each number against data.js.
// Used by the e2e suites when AUDIT=1; lines go to notes/audit/<suite>.json.
const fs = require('fs');
const path = require('path');

exports.attach = async (page, suite) => {
  if (!process.env.AUDIT) return { dump: async () => {} };
  const lines = new Set();
  await page.exposeFunction('__auditLines', (ls) => ls.forEach((l) => lines.add(l)));
  await page.addInitScript(() => {
    setInterval(() => {
      const phone = document.querySelector('.phone');
      if (!phone) return;
      // Skip moments mid-change (a slide, a digit swap, a text swap, a stream).
      const busy = phone.querySelector(
        '.page[aria-hidden], .is-animating, .t-text-swap.is-exit, .t-text-swap.is-enter-start, .t-stream-w:not(.is-in), .t-think-text.is-exit, .t-skel'
      );
      if (busy) return;
      const ls = phone.innerText.split('\n').map((l) => l.trim()).filter(Boolean);
      window.__auditLines(ls);
    }, 120);
  });
  return {
    dump: async () => {
      const dir = path.resolve(__dirname, '..', 'notes', 'audit');
      fs.mkdirSync(dir, { recursive: true });
      fs.writeFileSync(path.join(dir, `${suite}.json`), JSON.stringify([...lines].sort(), null, 1));
    },
  };
};
