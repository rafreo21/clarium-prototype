// Real video of the vector SVGs, for slide tools that strip an SVG's <style>
// block (and with it all the motion). Each SVG in frames/svg/ is rendered
// frame by frame on its own timeline (the CSS animations are paused and set
// to each moment), then encoded with ffmpeg:
//   frames/mp4/<name>.mp4  780 × 1688 (2x), 30 fps, H.264, one loop
//                          (square corners, so it sits on any slide colour)
//   frames/gif/<name>.gif  390 × 844, 15 fps, rounded corners on transparency
//   frames/webp/<name>.webp 780 × 1688, 30 fps, animated WebP, loops, rounded
//                          corners on transparency like the PNGs (for slide
//                          tools that strip SVG motion and can't play video;
//                          lossy, kept under about 1.5 MB)
// Run: node scripts/frames/video.cjs [name ...]   (needs ffmpeg)
const { chromium } = require('playwright');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { execFileSync } = require('child_process');

const ROOT = path.join(__dirname, '..', '..');
const SVG = path.join(ROOT, 'frames', 'svg');
const MP4 = path.join(ROOT, 'frames', 'mp4');
const GIF = path.join(ROOT, 'frames', 'gif');
const WEBP = path.join(ROOT, 'frames', 'webp');
const KINDS = (process.env.KINDS || 'mp4,gif,webp').split(',');

const WEBP_PY = `
import sys, os, glob
from PIL import Image
src, out, step = sys.argv[1], sys.argv[2], float(sys.argv[3])
frames, durs = [], []
for f in sorted(glob.glob(os.path.join(src, 'f*.png'))):
    im = Image.open(f).convert('RGBA')
    if frames and im.tobytes() == frames[-1].tobytes():
        durs[-1] += step
    else:
        frames.append(im); durs.append(step)
for q in (82, 75, 68, 60, 52, 45):
    frames[0].save(out, save_all=True, append_images=frames[1:], duration=[int(round(d)) for d in durs],
                   loop=0, quality=q, method=4, alpha_quality=100, minimize_size=True)
    if os.path.getsize(out) <= 1500000:
        break
print('   webp', os.path.basename(out), len(frames), 'frames, q', q, round(os.path.getsize(out) / 1e6, 2), 'MB')
`;

(async () => {
  fs.mkdirSync(MP4, { recursive: true });
  fs.mkdirSync(GIF, { recursive: true });
  fs.mkdirSync(WEBP, { recursive: true });
  const names = process.argv.slice(2).length
    ? process.argv.slice(2)
    : fs.readdirSync(SVG).filter((f) => f.endsWith('.svg')).map((f) => f.slice(0, -4));
  const b = await chromium.launch();
  for (const name of names) {
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), `vid-${name}-`));
    for (const [kind, scale, fps] of [['mp4', 2, 30], ['gif', 1, 15], ['webp', 2, 30]].filter(([k]) => KINDS.includes(k))) {
      const page = await b.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: scale });
      await page.emulateMedia({ reducedMotion: 'no-preference' });
      await page.goto('file://' + path.join(SVG, `${name}.svg`));
      await page.waitForTimeout(100);
      // The loop length: the longest animation (the typing dots' 600 ms pulse aside).
      const T = await page.evaluate((square) => {
        if (square) document.querySelector('g[clip-path="url(#screen)"]').removeAttribute('clip-path');
        const anims = document.getAnimations();
        anims.forEach((a) => a.pause());
        return Math.max(...anims.map((a) => a.effect.getComputedTiming().duration).filter((d) => d > 1000));
      }, kind === 'mp4');
      const n = Math.round((T / 1000) * fps);
      const dir = path.join(tmp, kind);
      fs.mkdirSync(dir);
      for (let i = 0; i < n; i++) {
        const t = (i * 1000) / fps;
        await page.evaluate((t) => document.getAnimations().forEach((a) => (a.currentTime = t)), t);
        await page.screenshot({ path: path.join(dir, `f${String(i).padStart(4, '0')}.png`), omitBackground: kind !== 'mp4' });
      }
      await page.close();
      const input = ['-y', '-loglevel', 'error', '-framerate', String(fps), '-i', path.join(dir, 'f%04d.png')];
      if (kind === 'mp4') {
        execFileSync('ffmpeg', [...input, '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '18', '-preset', 'slow', '-movflags', '+faststart', path.join(MP4, `${name}.mp4`)]);
      } else if (kind === 'webp') {
        // Identical frames merge into one longer frame; lossy quality steps
        // down until the file is under about 1.5 MB.
        execFileSync('python3', ['-I', '-c', WEBP_PY, dir, path.join(WEBP, `${name}.webp`), String(1000 / fps)], { stdio: 'inherit' });
      } else {
        execFileSync('ffmpeg', [...input, '-filter_complex', '[0:v]split[a][b];[a]palettegen=reserve_transparent=1:stats_mode=diff[p];[b][p]paletteuse=dither=none:alpha_threshold=128', '-loop', '0', path.join(GIF, `${name}.gif`)]);
      }
    }
    fs.rmSync(tmp, { recursive: true, force: true });
    const mb = (f) => (fs.existsSync(f) ? (fs.statSync(f).size / 1e6).toFixed(2) : '-');
    console.log(`${name}: mp4 ${mb(path.join(MP4, `${name}.mp4`))} MB · gif ${mb(path.join(GIF, `${name}.gif`))} MB · webp ${mb(path.join(WEBP, `${name}.webp`))} MB`);
  }
  await b.close();
})();
