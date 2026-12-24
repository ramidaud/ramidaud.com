"""Inside NASA Glenn share card (1200 x 630): the dome in the woods with the page title.
Needs Playwright. Run from the repo root: python3 tools/og/make_og_inside_nasa_glenn.py   Output: assets/img/og/inside-nasa-glenn.jpg"""
import base64, io
from pathlib import Path
from PIL import Image
from playwright.sync_api import sync_playwright
im = Image.open('work/inside-nasa-glenn/p/woods.jpg').convert('RGB')
im = im.crop((210, 560, 1410, 1190)); b = io.BytesIO(); im.save(b, 'png'); src = base64.b64encode(b.getvalue()).decode()
font = base64.b64encode(Path('work/eclipse-2017/f/mr.woff2').read_bytes()).decode()
html = f'''<style>@font-face{{font-family:M;src:url(data:font/woff2;base64,{font});font-weight:200 800}}
body{{margin:0;width:1200px;height:630px;background:linear-gradient(rgba(6,7,9,.72),rgba(6,7,9,.1) 52%,rgba(6,7,9,.5)),url(data:image/png;base64,{src});color:#f2f1ec;font-family:M;position:relative}}
h1{{position:absolute;left:56px;top:44px;margin:0;font-weight:600;font-size:108px;line-height:1;letter-spacing:-.045em}}
p{{position:absolute;left:62px;bottom:40px;margin:0;font-weight:600;font-size:27px}}</style><h1>Inside NASA Glenn</h1><p>A scroll story by Rami Daud</p>'''
with sync_playwright() as pw:
    pg = pw.chromium.launch().new_page(viewport={'width': 1200, 'height': 630}); pg.set_content(html); pg.evaluate('document.fonts.ready')
    pg.wait_for_timeout(300); b = pg.screenshot()
Image.open(io.BytesIO(b)).convert('RGB').save('assets/img/og/inside-nasa-glenn.jpg', quality=88, progressive=True); print('ok')
