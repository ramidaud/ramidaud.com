#!/usr/bin/env python3
"""Check that every page on the site loads the GoatCounter visit counter.

A page counts visits when it has these two lines before </body>:

  <script src="/assets/js/stats.js"></script>
  <script data-goatcounter="https://ramidaud.goatcounter.com/count" async src="//gc.zgo.at/count.js"></script>

Pages that only forward somewhere else (share pages, old addresses) are fine without it:
the page they forward to counts the visit, and the forwarding page shows up as the referrer.
Pages listed in SKIP are left out on purpose, each with its reason.

Run: python3 tools/check-counter.py        (exits 1 and lists the pages missing the counter)
     python3 tools/check-counter.py --json  (the same, as JSON, for the daily visitor report)
"""

import json
import re
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent

# Left out on purpose. A folder ending in "/" covers everything inside it.
SKIP = {
    "stats/": "private: Rami's own visitor page",
    "proof/dev/": "private: Proof dev page",
    "client/": "private: client design reviews",
    "next/360.html": "test page",
    "tools/": "print sources (résumé, senior paper) and build tools: counting them would count PDF renders",
    "versions/": "old home pages kept as an archive: their hash links would add fake /sheet/ counts",
    "two-kinds-of-dark/m31/": "shown inside Two Kinds of Dark, which counts the visit",
    "two-kinds-of-dark/map3d/": "shown inside Two Kinds of Dark, which counts the visit",
    "two-kinds-of-dark/tel.html": "shown inside Two Kinds of Dark, which counts the visit",
    "work/splat/abe/": "3D viewer shown inside the home page",
    "work/splat/tj-derek/": "3D viewer shown inside the home page",
    "work/splat/tj-derek-full/": "3D viewer shown inside the home page",
}

COUNTER = re.compile(r'data-goatcounter="https://ramidaud\.goatcounter\.com/count"')
STATS = re.compile(r'src="/assets/js/stats\.js"')
FORWARD = re.compile(r'http-equiv="refresh"|<script>\s*location\.replace\(', re.IGNORECASE)


def pages():
    out = subprocess.run(["git", "ls-files", "*.html"], cwd=ROOT, capture_output=True, text=True, check=True)
    return sorted(p for p in out.stdout.split("\n") if p)


def skipped(path):
    return any(path == k or (k.endswith("/") and path.startswith(k)) for k in SKIP)


def problems():
    found = []
    for path in pages():
        if skipped(path):
            continue
        source = (ROOT / path).read_text(encoding="utf-8", errors="replace")
        if FORWARD.search(source):
            continue
        has_counter, has_stats = bool(COUNTER.search(source)), bool(STATS.search(source))
        if has_counter and has_stats:
            continue
        title = re.search(r"<title>([^<]*)", source)
        found.append({
            "path": path,
            "title": title.group(1).strip() if title else "",
            "missing": "both lines" if not (has_counter or has_stats) else ("count.js" if has_stats else "stats.js"),
        })
    return found


def main():
    found = problems()
    if "--json" in sys.argv:
        print(json.dumps(found, ensure_ascii=False, indent=1))
    elif found:
        print(f"{len(found)} page(s) don't load the visit counter. Add these two lines before </body>:\n")
        print('  <script src="/assets/js/stats.js"></script>')
        print('  <script data-goatcounter="https://ramidaud.goatcounter.com/count" async src="//gc.zgo.at/count.js"></script>\n')
        for p in found:
            print(f"  {p['path']}  (missing {p['missing']})  {p['title']}")
        print("\nIf a page should stay uncounted, add it to SKIP in tools/check-counter.py with the reason.")
    else:
        print("OK: every page loads the visit counter.")
    return 1 if found else 0


if __name__ == "__main__":
    sys.exit(main())
