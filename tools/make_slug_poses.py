#!/usr/bin/env python3
"""Turn assets/variants/*.svg into small pictures the game can load, and assets/variants-anim.js into a plain script.

    pip install playwright pillow && playwright install chromium
    python3 tools/make_slug_poses.py [name ...]     no names: all of them

Writes poses/NAME.webp and js/slugposes.js. Every picture has the same frame as the rigged Dr. Slug in js/slug.js (R.box, 1418 by 1480),
with the tail and the foot in the same place, so the game can swap one for the other. Run it again when the art changes."""
import io, re, sys, pathlib
from PIL import Image
from playwright.sync_api import sync_playwright

ROOT = pathlib.Path(__file__).resolve().parent.parent
SRC, OUT, H, Q = ROOT / "assets/variants", ROOT / "poses", 420, 74
BOX, SCALE, LEFT, FOOT = (1418, 1480), 1.02, 20, 1474          # the rig's frame, the art's size in it, where the tail starts, where the foot stands

def main(only):
    OUT.mkdir(exist_ok=True); names = [f.stem.replace('dr-slug-', '') for f in sorted(SRC.glob('dr-slug-*.svg'))]
    with sync_playwright() as p:
        b = p.chromium.launch(); W = round(H * BOX[0] / BOX[1]); pg = b.new_page(viewport={'width': W, 'height': H}, device_scale_factor=3); k = H / BOX[1]
        for n in names:
            if only and n not in only: continue
            svg = (SRC / f'dr-slug-{n}.svg').read_text(); w, h = map(float, re.search(r'viewBox="0 0 ([\d.]+) ([\d.]+)"', svg).groups())
            pg.set_content(f'<style>*{{margin:0}}svg{{position:absolute;left:{LEFT * k}px;top:{(FOOT - h * SCALE) * k}px;width:{w * SCALE * k}px;height:{h * SCALE * k}px}}</style>{svg[svg.index("<svg"):]}')
            im = Image.open(io.BytesIO(pg.screenshot(omit_background=True))).convert('RGBA').resize((W, H), Image.LANCZOS)   # drawn at three times the size, then shrunk: smooth edges, no specks
            im.save(OUT / f'{n}.webp', quality=Q, alpha_quality=70, method=6); print(f'{n:12} {(OUT / f"{n}.webp").stat().st_size / 1024:.0f} KB')
        b.close()
    js = (ROOT / 'assets/variants-anim.js').read_text(); js = re.sub(r'^export ', '', js, flags=re.M)
    (ROOT / 'js/slugposes.js').write_text('/* Made by tools/make_slug_poses.py from assets/variants-anim.js. Change that file, not this one.\n   SLUG_POSES: { names, spec, keyframes }. js/poses.js uses them. */\n(function (root) {\n' + js.rstrip() + f"\n  root.SLUG_POSES = {{ names: {names!r}, spec: VARIANT_ANIM, keyframes }};\n}})(globalThis);\n")

main(sys.argv[1:])
