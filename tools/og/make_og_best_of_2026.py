"""Best of 2026 share card (1200 x 630): the star trails photo with the page's own heavy title.
Needs Playwright. Run from the repo root: python3 tools/og/make_og_best_of_2026.py   Output: assets/img/og/best-of-2026.jpg"""
import base64, io
from pathlib import Path
from PIL import Image
from playwright.sync_api import sync_playwright
P = Path('work/best-of-2026')
im = Image.open(P / 'assets/star-trails/full.webp').convert('RGB')
s = im.width / 2400
im = im.crop([round(v * s) for v in (0, 380, 2100, 1482)]).resize((1200, 630), Image.LANCZOS)
b = io.BytesIO(); im.save(b, 'png'); src = base64.b64encode(b.getvalue()).decode()
html = f'''<style>{(P / 'type.css').read_text()}
body{{margin:0;width:1200px;height:630px;background:url(data:image/png;base64,{src});color:#fff;font-family:"Inter Tight",sans-serif;position:relative}}
h1{{position:absolute;left:52px;top:44px;margin:0;font-weight:900;font-size:172px;line-height:.86;letter-spacing:-.028em}}
p{{position:absolute;left:62px;bottom:44px;margin:0;font-weight:700;font-size:26px}}</style><h1>Best of<br>2026</h1><p>Photographs by Rami Daud</p>'''
with sync_playwright() as pw:
    pg = pw.chromium.launch().new_page(viewport={'width': 1200, 'height': 630}); pg.set_content(html); pg.evaluate('document.fonts.ready')
    pg.wait_for_timeout(300); b = pg.screenshot()
Image.open(io.BytesIO(b)).convert('RGB').save('assets/img/og/best-of-2026.jpg', quality=88, progressive=True); print('ok')
