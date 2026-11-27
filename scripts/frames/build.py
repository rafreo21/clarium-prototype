# Deck frames, part 2 of 2 (build spec 9e): turn the captures in frames/.build
# into self-contained animated SVGs, a PNG fallback of each end state, and
# frames/index.html.
#
# Each SVG: viewBox 0 0 390 844, captures embedded as base64 WebP at about
# 560px wide (so each SVG stays under 120 KB: the deck allows 240 KB a slide,
# and slide 8 holds three frames), CSS keyframes
# inside the SVG, rounded screen corners (radius 40), no device frame, no
# external fonts, images or scripts. Each change takes 300 ms or less, the end
# state holds at least 1.5 s, the loop is 4 to 6 s, calm (no bounce). With
# prefers-reduced-motion the end state shows, still.
#
# Run: python3 scripts/frames/build.py   (needs Pillow)
import base64, io, json, math, os, sys
from PIL import Image

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
BUILD = os.path.join(ROOT, 'frames', '.build')
OUT = os.path.join(ROOT, 'frames')
PNG_OUT = os.path.join(OUT, 'png')
SCALE = 2          # captures are at device scale 2
CHANGE = 300       # ms per change
START_PAUSE = 400  # ms before anything moves (layers declare their own times)
HOLD = 1500        # ms the end state holds, at least
END_FADE = 300     # ms to return to the start state before the loop restarts
LIMIT = 120_000    # bytes per SVG
EMBED_W = 560      # px width of the embedded screenshots (full phone width)
QUALITIES = (82, 76, 70, 64, 58, 52, 46, 40)
# Slide 8 holds three frames, and a slide may be 240 KB in all.
LIMITS = {'08a-credit-only': 78_000, '08b-have-money': 78_000, '08c-fraud': 78_000}

FRAMES = [
    ('04-moment', '4 The moment', 'Lock screen, the push slides in (S1)'),
    ('07a-decline', '7 Happy path', 'Decline screen: reason first, then the numbers'),
    ('07b-confirm', '7 Happy path', 'Confirm at €25, tap, Face ID scan, tick'),
    ('07c-done', '7 Happy path', '"€25 moved.", Available goes €18.20 → €43.20'),
    ('08a-credit-only', '8 Not the happy path', 'Pay another way first, overdraft cost, "You don\'t have to use credit."'),
    ('08b-have-money', '8 Not the happy path', '"Why? I have money!", thinking states, C1 reply'),
    ('08c-fraud', '8 Not the happy path', '"I didn\'t make this payment", C6, freeze, card → lock'),
    ('11-settings', '11 Trust', 'Settings › Assistant: toggle, "What the assistant can see"'),
    ('b1a-was-this-you', 'Backup: fraud', '"Was this you?" Yes / No'),
    ('b1b-checking', 'Backup: fraud', 'Yes → Face ID → "We\'re checking it now"'),
    ('b1c-frozen', 'Backup: fraud', 'No → card frozen, new card on its way'),
    ('b2a-set-rule', 'Backup: delegated', 'Set the rule once, €25 / €50 / €100'),
    ('b2b-we-moved', 'Backup: delegated', '"We moved €25…" with Undo'),
    ('b2c-your-rules', 'Backup: delegated', 'Settings › Automatic top-ups'),
]
BACKUP = []  # all 14 are made from the prototype now


def encode(img, quality):
    """WebP at about 560px for the full phone width (crops scaled the same)."""
    k = EMBED_W / (390 * SCALE)
    w, h = img.size
    small = img.convert('RGB').resize((max(1, round(w * k)), max(1, round(h * k))), Image.LANCZOS)
    buf = io.BytesIO()
    small.save(buf, 'WEBP', quality=quality, method=6)
    return buf.getvalue()


def layer_image(frame_dir, layer):
    img = Image.open(os.path.join(frame_dir, layer['img'] + '.png'))
    p = layer.get('place')  # an element screenshot, placed at the box of that element
    if p:
        return img, (p['x'] + 4, p['y'] + 4, p['w'] - 8, p['h'] - 8)
    c = layer.get('crop')
    if c:
        box = tuple(int(round(v * SCALE)) for v in (c['x'], c['y'], c['x'] + c['w'], c['y'] + c['h']))
        img = img.crop(box)
        return img, (c['x'], c['y'], c['w'], c['h'])
    return img, (0, 0, 390, 844)


def opacity_track(layer, total):
    """Keyframes (ms, opacity, rise px) for one layer over one loop."""
    at = layer.get('at')
    out = layer.get('out')
    rise = layer.get('rise', 0)
    base = at is None  # the bottom layer: always visible
    if base:
        return None
    pts = []
    if at == 0:
        pts.append((0, 1, 0))
    else:
        pts += [(0, 0, rise), (at, 0, rise), (at + CHANGE, 1, 0)]
    if out is not None:
        pts += [(out, 1, 0), (out + CHANGE, 0, 0)]
    end_visible = pts[-1][1]
    start_visible = pts[0][1]
    end_ms = total - END_FADE
    pts.append((end_ms, end_visible, 0))
    pts.append((total, start_visible, rise if not start_visible else 0))
    return pts, end_visible


def svg_for(name, spec, frame_dir, quality):
    layers = spec['layers']
    last = 0
    for l in layers:
        for k in ('at', 'out'):
            if l.get(k) is not None:
                last = max(last, l[k] + CHANGE)
    taps = spec.get('taps') or ([spec['tap']] if spec.get('tap') else [])
    for t in taps:
        last = max(last, t['at'] + CHANGE)
    total = max(4000, min(6000, math.ceil((last + HOLD + END_FADE) / 500) * 500))
    assert last + HOLD + END_FADE <= total, f'{name}: end state would hold less than {HOLD} ms'

    css = [
        f'.l{{transform-box:fill-box;}}',
    ]
    body = []
    end_state = None
    for i, l in enumerate(layers):
        img, (x, y, w, h) = layer_image(frame_dir, l)
        data = base64.b64encode(encode(img, quality)).decode('ascii')
        track = opacity_track(l, total)
        cls = f'l l{i}'
        if track:
            pts, end_visible = track
            frames = ' '.join(
                f'{round(t / total * 100, 3)}%{{opacity:{o};transform:translateY({r}px)}}' for t, o, r in pts
            )
            css.append(f'@keyframes k{i}{{{frames}}}')
            # Without the animation (reduced motion, or a viewer that doesn't
            # animate), the layer rests in its end state.
            css.append(f'.l{i}{{animation:k{i} {total}ms ease-out infinite;opacity:{end_visible};}}')
            css.append(f'@media (prefers-reduced-motion: reduce){{.l{i}{{animation:none;opacity:{end_visible};transform:none;}}}}')
        body.append(
            f'<image class="{cls}" x="{x:.2f}" y="{y:.2f}" width="{w:.2f}" height="{h:.2f}" '
            f'preserveAspectRatio="none" href="data:image/webp;base64,{data}"/>'
        )
    for j, tap in enumerate(taps):
        t0 = tap['at']
        frames = (
            f'0%{{opacity:0;r:10px}}{round(t0 / total * 100, 3)}%{{opacity:0;r:10px}}'
            f'{round((t0 + 120) / total * 100, 3)}%{{opacity:.55;r:16px}}'
            f'{round((t0 + CHANGE) / total * 100, 3)}%{{opacity:0;r:24px}}100%{{opacity:0;r:10px}}'
        )
        css.append(f'@keyframes tap{j}{{{frames}}}')
        css.append(f'.tap{j}{{animation:tap{j} {total}ms ease-out infinite;opacity:0;}}')
        css.append(f'@media (prefers-reduced-motion: reduce){{.tap{j}{{animation:none;opacity:0;}}}}')
        body.append(f'<circle class="tap{j}" cx="{tap["x"]:.1f}" cy="{tap["y"]:.1f}" r="10" fill="#1c1c1e"/>')

    svg = (
        '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 390 844" width="390" height="844">'
        f'<title>Clarium prototype: {spec["slide"]} ({name})</title>'
        '<defs><clipPath id="screen"><rect width="390" height="844" rx="40" ry="40"/></clipPath></defs>'
        f'<style>{"".join(css)}</style>'
        '<g clip-path="url(#screen)"><rect width="390" height="844" fill="#fafaf8"/>'
        + ''.join(body)
        + '</g></svg>'
    )
    return svg, total


def end_state_png(spec, frame_dir):
    """Compose the end state at 2x for the PNG fallback."""
    canvas = None
    for l in spec['layers']:
        track = opacity_track(l, 6000)
        visible_at_end = True if track is None else track[1] == 1
        img, (x, y, w, h) = layer_image(frame_dir, l)
        if canvas is None:
            canvas = Image.new('RGB', (390 * SCALE, 844 * SCALE), (250, 250, 248))
        if visible_at_end:
            canvas.paste(img.convert('RGB'), (int(round(x * SCALE)), int(round(y * SCALE))))
    # rounded corners on the fallback too
    mask = Image.new('L', canvas.size, 0)
    from PIL import ImageDraw
    ImageDraw.Draw(mask).rounded_rectangle([0, 0, canvas.size[0] - 1, canvas.size[1] - 1], radius=40 * SCALE, fill=255)
    out = Image.new('RGBA', canvas.size, (0, 0, 0, 0))
    out.paste(canvas, (0, 0), mask)
    return out


def main():
    os.makedirs(PNG_OUT, exist_ok=True)
    report = []
    for name, slide, what in FRAMES:
        frame_dir = os.path.join(BUILD, name)
        spec_path = os.path.join(frame_dir, 'spec.json')
        if not os.path.exists(spec_path):
            print(f'missing capture: {name}', file=sys.stderr)
            sys.exit(1)
        spec = json.load(open(spec_path))
        for colors in QUALITIES:  # WebP quality, highest that fits
            svg, total = svg_for(name, spec, frame_dir, colors)
            if len(svg.encode()) < LIMITS.get(name, LIMIT):
                break
        size = len(svg.encode())
        assert size < LIMITS.get(name, LIMIT), f'{name} is {size} bytes'
        open(os.path.join(OUT, f'{name}.svg'), 'w').write(svg)
        end_state_png(spec, frame_dir).save(os.path.join(PNG_OUT, f'{name}.png'), optimize=True)
        report.append((name, size, total, colors))
        print(f'{name}.svg  {size/1024:.0f} KB  loop {total/1000:.1f} s  WebP q{colors}')
    write_index()
    return report


def write_index():
    cards = []
    for name, slide, what in FRAMES:
        cards.append(
            f'<figure><img src="{name}.svg" width="195" height="422" alt="{slide}: {what}">'
            f'<figcaption><strong>{name}</strong><span>Slide {slide}</span><span>{what}</span>'
            f'<a href="png/{name}.png">PNG fallback</a></figcaption></figure>'
        )
    for name, slide, what in BACKUP:
        cards.append(
            f'<figure class="todo"><div class="slot">Not built yet:<br>F/G backup screens are optional (steps 7–8).<br>Use the wireframe for now.</div>'
            f'<figcaption><strong>{name}</strong><span>{slide}</span><span>{what}</span></figcaption></figure>'
        )
    html = f'''<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Clarium deck frames</title>
<style>
:root {{ --ink:#1c1c1e; --body:#5b5b61; --line:#dedcd6; --page:#d6d5d1; }}
body {{ margin:0; padding:24px; background:var(--page); color:var(--ink);
  font:15px/1.4 -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif; }}
h1 {{ font-size:20px; margin:0 0 4px; }}
p {{ margin:0 0 20px; color:var(--body); }}
.grid {{ display:grid; grid-template-columns:repeat(7, 195px); gap:24px 20px; }}
figure {{ margin:0; }}
img, .slot {{ display:block; width:195px; height:422px; border-radius:20px; outline:1px solid #b9b7b0; background:#fafaf8; }}
.slot {{ display:flex; align-items:center; justify-content:center; text-align:center; padding:16px; box-sizing:border-box; color:var(--body); }}
figcaption {{ display:flex; flex-direction:column; gap:2px; margin-top:8px; font-size:13px; }}
figcaption span {{ color:var(--body); }}
@media (max-width: 1500px) {{ .grid {{ grid-template-columns:repeat(auto-fill, 195px); }} }}
</style></head>
<body>
<h1>Clarium deck frames (build spec 9e)</h1>
<p>14 phone slots, all made from the running prototype (the 6 backup frames from the F and G screens).
Each SVG loops (screenshots embedded as WebP, under 120 KB each); with reduced motion it shows its end state.</p>
<div class="grid">{''.join(cards)}</div>
</body></html>
'''
    open(os.path.join(OUT, 'index.html'), 'w').write(html)


if __name__ == '__main__':
    main()
