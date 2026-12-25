"""Write the Midlife Survivors snapshot numbers straight into the page's stat tiles.

midlife-survivors/index.html keeps a snapshot of the game's numbers (<script id="ms-snap">). assets/js/ms.js shows it,
then swaps in live numbers. Without JavaScript (link previews, feed readers, some crawlers) the tiles used to read 0.
This puts the snapshot values in the HTML, the same way ms.js formats them. Run after refreshing the snapshot:
    python3 tools/bake-ms-snapshot.py"""
import json, os, re
from datetime import datetime, timezone

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
P = os.path.join(ROOT, "midlife-survivors", "index.html")
t = open(P, encoding="utf-8").read()
snap = json.loads(re.search(r'<script type="application/json" id="ms-snap">(.*?)</script>', t, re.S).group(1))
g, rep = snap["game"], snap["report"]
taken = datetime.fromisoformat(snap["takenAt"].replace("Z", "+00:00"))
md = taken.strftime("%b %-d")
n = lambda x: f"{round(x):,}"
num = lambda pat: [int(v.replace(",", "")) if re.fullmatch(r"[\d,]+", v) else float(v) for v in re.search(pat, rep, re.I).groups()]
runs, players, retired = num(r"All-time:\s*([\d,]+)\s*runs from\s*([\d,]+)\s*players,\s*([\d,]+)\s*retirements")
best, best_age = num(r"(?:all-time best|best score)\s*([\d,]+),\s*highest age\s*([\d.]+)")
days = (taken.date() - datetime(2026, 10, 30, tzinfo=timezone.utc).date()).days + 1
repo, report = f"Snapshot, {md}", f"Snapshot report, {md}"
tiles = {  # id: (value, status line, description or None to leave it)
    "t-builds": (n(g["build"]), repo, None),
    "t-version": (re.sub(r"^V\.\s*", "V", g["display"]), repo, f'"{g["codename"]}", updated {re.sub(r", \d{4}$", "", g["lastUpdated"])}'),
    "t-days": (str(days), f"As of {md}, counted from Oct 30, 2026", None),
    "t-memos": (str(len(snap["memos"])), repo, None),
    "t-runs": (n(runs), report, None),
    "t-players": (n(players), report, None),
    "t-retired": (n(retired), report, None),
    "t-best": (n(best), report, f"Highest age ever reached: {best_age:g}"),
}
for tid, (val, when, desc) in tiles.items():
    m = re.search(r'<div class="tile[^"]*" id="%s">.*?</div>' % tid, t, re.S)
    tile = m.group(0)
    new = re.sub(r'<span class="v"[^>]*>.*?</span>', f'<span class="v" data-val="{val}">{val}</span>', tile, count=1)
    new = re.sub(r'(<span class="s"><i class="dot" aria-hidden="true"></i><span>).*?(</span>)', lambda mm: mm.group(1) + when + mm.group(2), new, count=1)
    if desc is not None: new = re.sub(r'<span class="d">.*?</span>', f'<span class="d">{desc}</span>', new, count=1)
    cls = "tile long" if len(val) > 7 else "tile"
    new = re.sub(r'^<div class="tile[^"]*"', f'<div class="{cls}"', new)
    t = t.replace(tile, new)
open(P, "w", encoding="utf-8").write(t)
print({k: v[0] for k, v in tiles.items()})
