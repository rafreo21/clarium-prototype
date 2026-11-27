# Final check: white text on the lock-screen wallpaper (the clock, the date,
# the status bar), measured against the real pixels behind each line.
# scripts/e2e-contrast.cjs writes the screenshot (without the text) and boxes.
# Run: python3 scripts/lock-contrast.py
import json, sys
from PIL import Image

boxes = json.load(open('notes/audit/lock-boxes.json'))
im = Image.open('notes/audit/lock-bg.png').convert('RGB')
k = im.width / 390


def lum(c):
    f = lambda v: (v / 255) / 12.92 if v / 255 <= 0.03928 else ((v / 255 + 0.055) / 1.055) ** 2.4
    r, g, b = c
    return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b)


bad = 0
for name, (x0, y0, x1, y1) in boxes.items():
    px = sorted(lum(im.getpixel((x, y))) for x in range(int(x0 * k), int(x1 * k)) for y in range(int(y0 * k), int(y1 * k)))
    worst = 1.05 / (px[int(len(px) * 0.99) - 1] + 0.05)  # the brightest 1% of the background
    ok = worst >= 4.5
    bad += not ok
    print(f"{'PASS' if ok else 'FAIL'}  white {name} on the wallpaper: {worst:.2f}:1 against the brightest 1% behind it")
sys.exit(1 if bad else 0)
