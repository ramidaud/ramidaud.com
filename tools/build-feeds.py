"""RSS feeds, readable article pages and the All writing page, all from the home page's own data.

Run from the repo root after publishing or changing a piece of writing:
    python3 tools/build-feeds.py
    python3 tools/build-feeds.py --devlog ../midlife-survivors/devlog/feed.xml   (use a local copy of the devlog feed)

Sources (nothing is typed twice):
- The Writing tab's list (`var WR` in index.html) decides what is in the feeds, in which series, and the dates.
- Each on-site story's text comes from its <template id="tpl-..."> in index.html.
- Descriptions and preview images come from each story's share page (og: tags).
- Midlife Survivors memos come from the devlog's own full-text feed, midlifesurvivors.com/devlog/feed.xml.

Writes:
- feed.xml                        everything, newest first
- framing-the-cosmos/feed.xml     Framing the Cosmos only
- midlife-survivors/feed.xml      the devlog memos only
- the body of each on-site story's share page, so the page reads on its own without JavaScript
  (with JavaScript it still forwards to the story on the home page, as before)
- writing/index.html              every piece in one list, with the three feeds

No em dashes in anything this writes."""
import argparse, copy, email.utils, html, json, os, re, sys, urllib.request
from datetime import datetime, timezone
from xml.sax.saxutils import escape as xesc
from bs4 import BeautifulSoup, Comment

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SITE = "https://ramidaud.com/"
DEVLOG_FEED = "https://midlifesurvivors.com/devlog/feed.xml"
MON = {m: i + 1 for i, m in enumerate("Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec".split())}
SERIES = {"Framing the Cosmos": "framing-the-cosmos", "Midlife Survivors devlog": "midlife-survivors", "Essays and research": "essays"}
FEEDS = [  # path, title, description, which series
    ("feed.xml", "Rami Daud: all writing", "Framing the Cosmos, the Midlife Survivors devlog and other essays by Rami Daud, newest first.", None),
    ("framing-the-cosmos/feed.xml", "Framing the Cosmos", "Essays on how iconic space photographs shape what we believe, by Rami Daud.", "framing-the-cosmos"),
    ("midlife-survivors/feed.xml", "Midlife Survivors devlog", "Build memos from making a browser game with AI tools, by Rami Daud.", "midlife-survivors"),
]
ALT = "".join(f'<link rel="alternate" type="application/rss+xml" title="{html.escape(t)}" href="{SITE}{p}">' for p, t, _, _ in FEEDS)

def read(p): return open(os.path.join(ROOT, p), encoding="utf-8").read()
def write(p, s):
    p = os.path.join(ROOT, p); os.makedirs(os.path.dirname(p), exist_ok=True)
    old = open(p, encoding="utf-8").read() if os.path.exists(p) else None
    if old != s: open(p, "w", encoding="utf-8").write(s); print("wrote", os.path.relpath(p, ROOT))

def no_em(s, where):
    if "\u2014" in s: sys.exit(f"em dash found in {where}; fix the source before building")
    return s

# ---------- read the home page ----------
INDEX = read("index.html")
WR = json.loads(re.search(r"var WR = window\.RD_WR = (\[.*?\]);\n", INDEX).group(1))
SHARE = dict(re.findall(r'"([\w-]+)": "([\w./-]+/)"', re.search(r"var SHARE = \{(.*?)\};", INDEX, re.S).group(1)))

def template(key):
    m = re.search(r'<template id="tpl-%s"[^>]*>(.*?)</template>' % re.escape(key), INDEX, re.S)
    return m.group(1) if m else None

def parse_date(s):
    s = s.strip()
    if re.fullmatch(r"\d{4}", s): return datetime(int(s), 6, 1, 12, tzinfo=timezone.utc)
    m = re.fullmatch(r"([A-Z][a-z]{2})[a-z]*\.? (\d{1,2}), (\d{4})", s)
    return datetime(int(m.group(3)), MON[m.group(1)], int(m.group(2)), 12, tzinfo=timezone.utc)

def share_meta(path):
    f = os.path.join(ROOT, path, "index.html")
    if not os.path.exists(f): return {}
    s = BeautifulSoup(read(os.path.join(path, "index.html")), "lxml"); g = lambda k: (s.find("meta", property=k) or s.find("meta", attrs={"name": k}) or {}).get("content")
    return {"desc": g("og:description") or g("description"), "img": g("og:image"), "alt": g("og:image:alt"), "pub": g("article:published_time")}

def absolute(u):
    if not u or u == "{STORY}" or re.match(r"^(https?:|mailto:|tel:|data:)", u): return u
    if u.startswith("#story-") and u[7:] in SHARE: return SITE + SHARE[u[7:]]
    if u.startswith("#"): return SITE + u
    return SITE + u.lstrip("./")

# ---------- one story, cleaned for feed readers and no-script pages ----------
DROP = ["script", "style", "button", "canvas", "svg", "noscript", "template", "input", "select", "nav", "form", "audio"]
DROP_CLS = ["sheet-head", "tb", "zoom-ui", "zoom-hint", "sr-skip"]
KEEP_ATTR = {"a": ["href", "title"], "img": ["src", "alt", "width", "height"], "td": ["colspan", "rowspan"], "th": ["colspan", "rowspan", "scope"], "ol": ["start"], "time": ["datetime"]}
BLOCK_OK = {"p", "h2", "h3", "h4", "blockquote", "figure", "figcaption", "img", "ul", "ol", "li", "a", "em", "strong", "b", "i", "br", "hr", "table", "thead", "tbody", "tr", "td", "th", "dl", "dt", "dd", "small", "sup", "sub", "time", "q", "cite", "code", "pre", "abbr"}

def clean(fragment, interactive_note):
    s = BeautifulSoup(fragment, "lxml")
    art = s.find("article") or s.body
    for c in art.find_all(string=lambda x: isinstance(x, Comment)): c.extract()
    for t in art.find_all(DROP): t.decompose()
    for t in art.select(",".join("." + c for c in DROP_CLS)): t.decompose()
    for t in art.find_all(attrs={"aria-hidden": "true"}): t.decompose()
    for t in art.find_all(attrs={"hidden": True}): t.decompose()
    for t in art.select("span.sr"): t.decompose()  # screen-reader-only words like "(opens in a new window)"
    for t in art.select(".sn"):  # sidenotes become a short aside in brackets, as on the devlog feed
        txt = re.sub(r"\s+", " ", t.get_text()).strip()
        if txt: t.replace_with(BeautifulSoup(f" <small>({html.escape(txt)})</small>", "lxml").small)
        else: t.decompose()
    for v in art.find_all("video"):  # a video becomes its poster frame, linked to the story
        poster = v.get("poster") or v.get("data-poster"); label = v.get("aria-label") or "Video"
        rep = s.new_tag("p"); a = s.new_tag("a", href="{STORY}")
        if poster: im = s.new_tag("img", src=poster, alt=label); a.append(im); rep.append(a); rep.append(s.new_tag("br"))
        a2 = s.new_tag("a", href="{STORY}"); a2.string = "Watch the video on ramidaud.com"; rep.append(a2)
        v.replace_with(rep)
    for f in art.find_all("iframe"):
        src = f.get("src") or f.get("data-src") or ""; ttl = f.get("title") or "Embedded video"
        if not src: f.decompose(); continue
        if "youtube" in src: src = re.sub(r"youtube(-nocookie)?\.com/embed/([\w-]+).*", r"youtube.com/watch?v=\2", src)
        rep = s.new_tag("p"); a = s.new_tag("a", href=src); a.string = ttl; rep.append(a); f.replace_with(rep)
    for t in art.find_all(["img"]):
        if t.get("data-src") and not t.get("src"): t["src"] = t["data-src"]
        if not t.get("src"): t.decompose()
    for t in art.find_all(True):  # unknown wrappers fold away; known tags keep only safe attributes
        if t.name not in BLOCK_OK and t.name not in ("div", "section", "aside", "span", "article", "header", "footer", "body", "html"):
            t.unwrap(); continue
        keep = KEEP_ATTR.get(t.name, [])
        t.attrs = {k: v for k, v in t.attrs.items() if k in keep}
        if t.name == "a" and t.get("href"): t["href"] = absolute(t["href"])
        if t.name == "img": t["src"] = absolute(t["src"])
    for t in art.find_all(["div", "section", "aside", "span", "header", "footer"]): t.unwrap()
    for t in art.find_all(["p", "li", "figcaption", "h2", "h3"]):  # drop empties left behind
        if not t.get_text(strip=True) and not t.find("img"): t.decompose()
    for a in art.find_all("a"):
        if not a.get("href"): a.unwrap()
    out = "".join(str(c) for c in art.contents).strip()
    out = re.sub(r"\n\s*\n+", "\n", out)
    if interactive_note: out = f"<p><em>{interactive_note}</em></p>\n" + out
    return out

def byline_date(fragment):
    m = re.search(r"(?:First published|Published)</b>\s*([A-Z][a-z]+\.? \d{1,2}, \d{4})|(?:First published|Published) ([A-Z][a-z]+\.? \d{1,2}, \d{4})", fragment)
    return parse_date((m.group(1) or m.group(2)).replace("March", "Mar").replace("April", "Apr")) if m else None

# Stories that are mostly interactive get a summary in the feed instead of their full text.
SUMMARY_ONLY = {"eclipse": "An interactive story with maps, video, a light-curve chart and 6,545 frames. It reads best on ramidaud.com."}

# ---------- gather every piece in the Writing tab ----------
items = []
for G in WR:
    series = SERIES.get(G["t"], "essays")
    if series == "midlife-survivors": continue  # the devlog feed supplies these, full text included
    for code, title, date, url, *rest in G["p"]:
        fm = re.search(r"ftc-00\d", url); key = rest[0] if rest else (fm.group(0) if fm else None)
        it = {"series": series, "seriesName": G["t"], "code": code, "title": title, "date": parse_date(date), "link": url, "key": key}
        frag = template(key) if key else None
        if frag and key in SHARE:
            it["link"] = SITE + SHARE[key]; it["path"] = SHARE[key]
            meta = share_meta(SHARE[key]); it.update({k: v for k, v in meta.items() if v})
            bd = byline_date(frag)
            if bd and key not in ("prologue", "eclipse"): it["date"] = bd
            if key in SUMMARY_ONLY:
                body = f'<p>{html.escape(it.get("desc", ""))}</p><p><em>{SUMMARY_ONLY[key]}</em></p>'
                if it.get("img"): body = f'<p><img src="{it["img"]}" alt="{html.escape(it.get("alt", ""))}"></p>' + body
                it["body"] = body; it["page_body"] = None
            else:
                it["body"] = clean(frag, None).replace("{STORY}", it["link"])
                it["page_body"] = it["body"]
        elif not frag and url.startswith(SITE) and os.path.exists(os.path.join(ROOT, url[len(SITE):], "index.html")):  # a story with its own page: summary only, the page is left alone
            it.update({k: v for k, v in share_meta(url[len(SITE):]).items() if v})
            it["body"] = (f'<p><img src="{it["img"]}" alt="{html.escape(it.get("alt") or "")}"></p>' if it.get("img") else "") + f'<p>{html.escape(it.get("desc", ""))}</p><p><em>{SUMMARY_ONLY["eclipse"] if "/work/eclipse-2017/" in url else "A full-screen photo story. It reads best on ramidaud.com."}</em></p>'
        items.append(it)

# Midlife Survivors memos, from the devlog's own feed
ap = argparse.ArgumentParser(); ap.add_argument("--devlog", default=DEVLOG_FEED); args = ap.parse_args()
raw = open(args.devlog, encoding="utf-8").read() if os.path.exists(args.devlog) else urllib.request.urlopen(args.devlog, timeout=30).read().decode("utf-8")
dv = BeautifulSoup(raw, "xml")
codes = {p[3]: p[0] for G in WR if SERIES.get(G["t"]) == "midlife-survivors" for p in G["p"]}
for x in dv.find_all("item"):
    link = x.link.get_text(strip=True)
    items.append({"series": "midlife-survivors", "seriesName": "Midlife Survivors devlog", "code": codes.get(link, "Memo"), "title": x.title.get_text(strip=True),
                  "date": email.utils.parsedate_to_datetime(x.pubDate.get_text(strip=True)), "link": link,
                  "body": (x.find("content:encoded") or x.description).get_text()})
items.sort(key=lambda i: (i["date"], i["code"], i["title"]), reverse=True)  # memos published the same day stay in number order

# ---------- feeds ----------
def rss(path, title, desc, series):
    sel = [i for i in items if series is None or i["series"] == series]
    newest = email.utils.format_datetime(sel[0]["date"], usegmt=True)
    out = ['<?xml version="1.0" encoding="UTF-8"?>',
           '<rss version="2.0" xmlns:content="http://purl.org/rss/1.0/modules/content/" xmlns:atom="http://www.w3.org/2005/Atom">', "<channel>",
           f"<title>{xesc(title)}</title>", f"<link>{SITE}writing/</link>", f"<description>{xesc(desc)}</description>", "<language>en-us</language>",
           f'<atom:link href="{SITE}{path}" rel="self" type="application/rss+xml"/>', f"<lastBuildDate>{newest}</lastBuildDate>",
           f"<image><url>{SITE}assets/img/og/writing.jpg</url><title>{xesc(title)}</title><link>{SITE}writing/</link></image>"]
    for i in sel:
        body = i.get("body") or f'<p>{html.escape(i.get("desc") or i["title"])}</p><p><a href="{i["link"]}">Read it here</a>.</p>'
        out += ["<item>", f"<title>{xesc(i['title'])}</title>", f"<link>{xesc(i['link'])}</link>", f'<guid isPermaLink="true">{xesc(i["link"])}</guid>',
                f"<pubDate>{email.utils.format_datetime(i['date'], usegmt=True)}</pubDate>",
                f"<category>{xesc(i['seriesName'])}</category>",
                f"<description>{xesc(i.get('desc') or BeautifulSoup(body, 'lxml').get_text(' ', strip=True)[:300])}</description>",
                "<content:encoded><![CDATA[" + body.replace("]]>", "]]&gt;") + "]]></content:encoded>", "</item>"]
    out += ["</channel>", "</rss>", ""]
    write(path, no_em("\n".join(l for l in out if l), path))

for f in FEEDS: rss(*f)

# ---------- share pages read on their own ----------
PAGE_CSS = ("<style>body{margin:0;font:18px/1.6 Georgia,'Times New Roman',serif;color:#16181b;background:#fbfaf7}"
            ".rd{max-width:40rem;margin:0 auto;padding:40px 22px 80px}.rd .k{font:12px/1.4 ui-monospace,Menlo,monospace;letter-spacing:.08em;text-transform:uppercase;color:#6b6f76}"
            ".rd h1{font-weight:400;font-size:2.2em;line-height:1.1;margin:.3em 0 .4em}.rd img{max-width:100%;height:auto;display:block}"
            ".rd figure{margin:1.6em 0}.rd figcaption,.rd small{font-size:.8em;color:#5b5f66}.rd a{color:#a3361f}.rd blockquote{margin:1.4em 0;padding-left:1em;border-left:3px solid #d9b45a}"
            ".rd .top{font:14px/1.4 system-ui,sans-serif}.rd hr{border:0;border-top:1px solid #ddd}</style>")

def page_body(i):
    when = i["date"].strftime("%b %-d, %Y")
    return (f'<main class="rd"><p class="top"><a href="{SITE}">Rami Daud</a> · <a href="{SITE}writing/">All writing</a> · <a href="{SITE}feed.xml">RSS</a></p>'
            f'<p class="k">{html.escape(i["seriesName"])} · {html.escape(i["code"])} · {when}</p><h1>{html.escape(i["title"])}</h1>'
            f'{i["page_body"] or i["body"]}<hr><p class="top"><a href="{SITE}writing/">All writing</a> · <a href="{SITE}feed.xml">Subscribe by RSS</a></p></main>')

for i in items:
    if not i.get("path"): continue
    p = os.path.join(i["path"], "index.html"); t = read(p)
    t = re.sub(r'<meta http-equiv="refresh"[^>]*>\n?', "", t)  # JavaScript still forwards; without it, the page now reads on its own
    t = re.sub(r'<link rel="canonical" href="[^"]*">', f'<link rel="canonical" href="{i["link"]}">', t)
    t = re.sub(r'(<link rel="alternate" type="application/rss\+xml"[^>]*>)+\n?', "", t)
    t = re.sub(r"(<style>body\{margin:0;font:18px.*?</style>)\n?", "", t, flags=re.S)
    t = t.replace("</head>", ALT + "\n" + PAGE_CSS + "\n</head>", 1)
    t = re.sub(r"<body>.*</body>", lambda m: "<body>\n" + page_body(i) + "\n</body>", t, flags=re.S)
    write(p, no_em(t, p))

# ---------- All writing ----------
def row(i):
    ext = not i["link"].startswith(SITE) and "midlifesurvivors.com" not in i["link"]
    tgt = ' target="_blank" rel="noopener"' if ext else ""; sr = '<span class="sr"> (opens in a new window)</span>' if ext else ""
    where = "Substack" if "substack.com" in i["link"] else "Journal of Archaeological Science: Reports" if "sciencedirect" in i["link"] else "midlifesurvivors.com" if "midlifesurvivors.com" in i["link"] else ""
    return (f'<li><span class="c">{html.escape(i["code"])}</span><a href="{html.escape(i["link"])}"{tgt}>{html.escape(i["title"])}{sr}</a>'
            f'<time datetime="{i["date"]:%Y-%m-%d}">{"%d" % i["date"].year if i["code"] == "Paper" and i["date"].year < 2026 else i["date"].strftime("%b %-d, %Y")}</time>'
            f'{f"<span class=w>{where}</span>" if where else ""}</li>')

order = [("framing-the-cosmos", "Framing the Cosmos", "Essays on how iconic space photographs shape what we believe.", "framing-the-cosmos/feed.xml"),
         ("midlife-survivors", "Midlife Survivors devlog", "Build memos from making a browser game with AI tools, newest first.", "midlife-survivors/feed.xml"),
         ("essays", "Essays and research", "Pieces outside the two series.", None)]
secs = []
for key, name, d, feed in order:
    sel = [i for i in items if i["series"] == key]
    fl = f' <a class="rss" href="{SITE}{feed}">RSS</a>' if feed else ""
    secs.append(f'<section><h2>{name}<sup>{len(sel)}</sup></h2><p class="d">{d}{fl}</p><ol>{"".join(row(i) for i in sel)}</ol></section>')
W = f'''<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>All writing · Rami Daud</title>
<!-- Made by tools/build-feeds.py from the Writing tab's list in index.html. Edit that list, then run the script. -->
<meta name="description" content="Every essay, paper and devlog memo by Rami Daud, in one list, with RSS feeds.">
<link rel="canonical" href="{SITE}writing/">
<meta property="og:type" content="website">
<meta property="og:site_name" content="Rami Daud">
<meta property="og:title" content="All writing">
<meta property="og:description" content="Every essay, paper and devlog memo by Rami Daud, in one list, with RSS feeds.">
<meta property="og:image" content="{SITE}assets/img/og/writing.jpg">
<meta property="og:image:width" content="1200"><meta property="og:image:height" content="630">
<meta property="og:image:alt" content="Earth rising over the Moon.">
<meta property="og:url" content="{SITE}writing/">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:image" content="{SITE}assets/img/og/writing.jpg">
{ALT}
<link rel="icon" href="../favicon.ico" sizes="any">
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=IBM+Plex+Mono:wght@400;500&family=IBM+Plex+Sans:wght@400;500;600&family=Instrument+Serif:ital@0;1&display=swap" rel="stylesheet">
<style>
:root{{--bg:#fbfaf7;--ink:#16181b;--mute:#6b6f76;--line:#e2dfd8;--gold:#c99a2e;--red:#c2412b}}
*{{box-sizing:border-box}}body{{margin:0;background:var(--bg);color:var(--ink);font:16px/1.55 "IBM Plex Sans",system-ui,sans-serif}}
.w0{{max-width:960px;margin:0 auto;padding:28px 24px 96px}}
.top{{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:0 24px;font:13px/1.4 "IBM Plex Mono",monospace;letter-spacing:.04em}}
.top ul{{display:flex;flex-wrap:wrap;gap:0 22px;list-style:none;margin:0;padding:0}}
.top a,.back a{{display:inline-flex;align-items:center;min-height:44px;color:var(--ink);text-decoration:none}}.top a:hover,.top a:focus-visible,.back a:hover,.back a:focus-visible{{text-decoration:underline}}
.back{{margin:12px 0 0;font:13px/1.4 "IBM Plex Mono",monospace}}.back a{{color:var(--mute)}}
h1{{font:400 clamp(48px,9vw,96px)/1 "Instrument Serif",serif;margin:28px 0 12px;letter-spacing:-.01em}}
.lede{{max-width:36em;color:#3b3e44;margin:0 0 20px}}
.feeds{{display:flex;flex-wrap:wrap;gap:10px;margin:0 0 48px;padding:0;list-style:none}}
.feeds a{{display:inline-block;padding:8px 14px;border:1px solid var(--ink);border-radius:999px;color:var(--ink);text-decoration:none;font:13px/1.2 "IBM Plex Mono",monospace}}
.feeds a:hover,.feeds a:focus-visible{{background:var(--ink);color:var(--bg)}}
h2{{font:400 34px/1.1 "Instrument Serif",serif;margin:48px 0 4px;padding-top:20px;border-top:1px solid var(--ink)}}
h2 sup{{font:12px "IBM Plex Mono",monospace;margin-left:8px;color:var(--mute)}}
.d{{color:var(--mute);margin:0 0 12px}}.rss{{font:12px "IBM Plex Mono",monospace;color:var(--ink);margin-left:6px}}
ol{{list-style:none;margin:0;padding:0}}
ol li{{display:grid;grid-template-columns:110px 1fr auto;gap:4px 18px;padding:14px 0;border-bottom:1px solid var(--line);align-items:baseline}}
.c,time,.w{{font:12px/1.4 "IBM Plex Mono",monospace;color:var(--mute);letter-spacing:.03em}}
ol li a{{color:var(--ink);text-decoration:none;font:400 24px/1.15 "Instrument Serif",serif}}ol li a:hover,ol li a:focus-visible{{text-decoration:underline;text-decoration-color:var(--gold)}}
.w{{grid-column:2}}
.sr{{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}}
a:focus-visible{{outline:2px solid var(--gold);outline-offset:3px}}
@media (max-width:640px){{ol li{{grid-template-columns:1fr auto}}.c{{grid-column:1/-1}}.w{{grid-column:1}}}}
</style>
</head>
<body>
<div class="w0">
<nav class="top" aria-label="Main"><a href="../">Rami Daud</a><ul><li><a href="../#practice">AI in practice</a></li><li><a href="../#work">Work</a></li><li><a href="../#about">About</a></li><li><a href="../#contact">Contact</a></li></ul></nav>
<p class="back"><a href="../#work-writing">&larr; Writing</a></p>
<main>
<h1>All writing</h1>
<p class="lede">Every essay, paper and devlog memo in one list, newest first in each series. Follow along in any feed reader.</p>
<ul class="feeds" aria-label="RSS feeds"><li><a href="{SITE}feed.xml">RSS: everything</a></li><li><a href="{SITE}framing-the-cosmos/feed.xml">RSS: Framing the Cosmos</a></li><li><a href="{SITE}midlife-survivors/feed.xml">RSS: Midlife Survivors devlog</a></li></ul>
{"".join(secs)}
</main>
</div>
<script src="/assets/js/stats.js"></script>
<script data-goatcounter="https://ramidaud.goatcounter.com/count" async src="//gc.zgo.at/count.js"></script>
</body>
</html>
'''
write("writing/index.html", no_em(W, "writing/index.html"))
print(len(items), "items:", {k: sum(1 for i in items if i["series"] == k) for k, *_ in order})
