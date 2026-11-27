// Builds the app, then inlines the JS, CSS and fonts into one HTML file
// (artifact/clarium.html) so it can be shared as a live link with no server.
// Run: npm run build:artifact
import fs from 'node:fs';
import path from 'node:path';
import { execSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const dist = path.join(root, 'dist');
execSync('npx vite build', { cwd: root, stdio: 'inherit' });

const html = fs.readFileSync(path.join(dist, 'index.html'), 'utf8');
const read = (href) => fs.readFileSync(path.join(dist, href.replace(/^\//, '')));
const cssHref = html.match(/<link rel="stylesheet"[^>]*href="([^"]+)"/)[1];
const jsSrc = html.match(/<script type="module"[^>]*src="([^"]+)"/)[1];

const mime = { woff2: 'font/woff2', woff: 'font/woff', png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg' };
const dataUri = (file, ext) => `data:${mime[ext]};base64,${read(file).toString('base64')}`;
// Fonts and images (the logo, the wallpaper) inlined, in the CSS and the JS.
const css = read(cssHref).toString().replace(/url\((\/?assets\/[^)]+\.(woff2?|png|jpe?g))\)/g, (_, file, ext) =>
  `url(${dataUri(file, ext)})`);
const js = read(jsSrc)
  .toString()
  .replace(/"(\/assets\/[^"]+\.(png|jpe?g))"/g, (_, file, ext) => `"${dataUri(file, ext)}"`)
  .replace(/<\/script/gi, '<\\/script');

// The charset comes first, so the file also reads right when opened from disk.
const out = `<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Clarium Prototype</title>
<style>${css}</style>
<div id="root"></div>
<script type="module">${js}</script>
`;
fs.mkdirSync(path.join(root, 'artifact'), { recursive: true });
fs.writeFileSync(path.join(root, 'artifact', 'clarium.html'), out);
console.log(`artifact/clarium.html written (${(out.length / 1024).toFixed(0)} KB)`);
