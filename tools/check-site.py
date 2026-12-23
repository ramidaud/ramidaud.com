#!/usr/bin/env python3
"""Check the site's local HTML and CSS references without network access."""

import json
import re
import sys
from functools import lru_cache
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import quote, unquote, urljoin, urlsplit


ROOT = Path(__file__).resolve().parent.parent
HOME = Path("index.html")
TOURS = Path("assets/motion/360/tours.json")
URL_ATTRIBUTES = ("href", "src", "poster", "data-poster", "data-img")
CSS_URL = re.compile(
    r"/\*[\s\S]*?\*/|(?<![\w-])url\(\s*(?:\"([^\"]*)\"|'([^']*)'|([^)'\"]*))\s*\)"
    r"""|"(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*'""",
    re.IGNORECASE,
)


def css_urls(css, line):
    for match in CSS_URL.finditer(css):
        url = next((group for group in match.groups() if group is not None), None)
        if url is not None:
            yield line + css.count("\n", 0, match.start()), "CSS url()", url


class Page(HTMLParser):
    def __init__(self, source):
        super().__init__(convert_charrefs=True)
        self.references = []
        self.stories = set()
        self.ids = set()
        self.films = set()
        self.base = None
        self.in_style = False
        self.feed(source)
        self.close()

    def handle_starttag(self, tag, attributes):
        attrs = dict(attributes)
        line, _ = self.getpos()
        element_id = attrs.get("id") or ""
        self.ids.add(element_id)
        if tag == "template" and element_id.startswith("tpl-"):
            self.stories.add(element_id[4:])
        classes = (attrs.get("class") or "").split()
        if tag == "button" and "p360-chip" in classes and attrs.get("data-film"):
            self.films.add(attrs["data-film"])

        if tag == "base" and self.base is None:
            self.base = attrs.get("href")
            # A base is a URL prefix, so only the resulting links need to resolve.
        if tag != "base":
            for name in URL_ATTRIBUTES:
                if attrs.get(name):
                    self.references.append((line, name, attrs[name]))
        if tag == "template" and attrs.get("data-back"):
            self.references.append((line, "data-back", attrs["data-back"].split("|", 1)[0]))
        if attrs.get("style"):
            self.references.extend(css_urls(attrs["style"], line))
        if tag == "style":
            self.in_style = True
        if tag == "meta":
            content = attrs.get("content") or ""
            property_name = attrs.get("property") or attrs.get("name")
            if property_name in {"og:image", "twitter:image"} and content:
                self.references.append((line, property_name, content))
            if (attrs.get("http-equiv") or "").lower() == "refresh":
                redirect = re.search(r";\s*url\s*=\s*(.*)", content, re.I)
                if redirect:
                    self.references.append((line, "redirect", redirect[1].strip().strip("\"'")))

    def handle_endtag(self, tag):
        if tag == "style":
            self.in_style = False

    def handle_data(self, data):
        if self.in_style:
            self.references.extend(css_urls(data, self.getpos()[0]))


@lru_cache(maxsize=None)
def directory_names(path):
    return {child.name for child in path.iterdir()} if path.is_dir() else set()


def is_site_file(path):
    """Use exact case even when this script runs on a case-insensitive Mac."""
    current = ROOT
    for part in path.parts:
        if part not in directory_names(current):
            return False
        current /= part
    return current.is_file()


def json_assignment(source, name):
    assignment = re.search(rf"(?m)^\s*var {name}\s*=\s*(?:window\.RD_{name}\s*=\s*)?(?=\[)", source)
    if not assignment:
        raise ValueError(f"could not find the {name} array")
    value, _ = json.JSONDecoder().raw_decode(source[assignment.end():])
    return source.count("\n", 0, assignment.end()) + 1, value


class Checker:
    def __init__(self, homepage, tabs):
        host = (ROOT / "CNAME").read_text(encoding="utf-8").strip()
        self.hosts = {host, f"www.{host}"}
        self.origin = f"https://{host}/"
        self.homepage = homepage
        self.tabs = {
            tab for tab in tabs
            if {f"wt-{tab}", f"wp-{tab}"} <= homepage.ids
        }
        self.motion = {
            element[3:] for element in homepage.ids
            if element.startswith("mt-") and f"mp-{element[3:]}" in homepage.ids
        }
        if "nasa-films" in self.motion:
            self.motion.update(homepage.films)
        _, galleries = json_assignment((ROOT / HOME).read_text(encoding="utf-8"), "GAL")
        self.subtabs = {"motion": self.motion, "photography": {gallery["id"] for gallery in galleries}}
        self.errors = []
        self.checked = 0

    def check(self, source, line, field, value, base=None):
        location = f"{source}:{line}" if line else str(source)
        try:
            url = urlsplit(urljoin(base or self.origin + quote(source.as_posix()), value.strip()))
        except ValueError as error:
            self.errors.append(f"{location}: {field} {value!r}: {error}")
            return
        if url.scheme not in {"http", "https"} or url.hostname not in self.hosts:
            return

        self.checked += 1
        path = Path(unquote(url.path).lstrip("/"))
        if path.is_absolute() or ".." in path.parts:
            problem = "path is outside the site"
        else:
            if url.path.endswith("/") or not path.parts:
                path /= "index.html"
            elif not is_site_file(path) and is_site_file(path / "index.html"):
                path /= "index.html"
            problem = self.problem(path, url.fragment)
        if problem:
            self.errors.append(f"{location}: {field} {value!r}: {problem}")

    def problem(self, path, fragment):
        if not is_site_file(path):
            return f"missing file {path}"
        if path != HOME:
            return None
        if fragment.startswith("story-") and fragment[6:] not in self.homepage.stories:
            return f"missing story template tpl-{fragment[6:]}"
        if fragment.startswith("work-"):
            tab, separator, subtab = fragment[5:].partition("-")
            if tab not in self.tabs:
                return f"unknown Work tab {tab!r}"
            if separator and subtab not in self.subtabs.get(tab, ()):
                return f"unknown Work subtab {fragment[5:]!r}"
        return None

    def check_page(self, source, page):
        url = self.origin + quote(source.as_posix())
        base = urljoin(url, page.base) if page.base is not None else url
        for line, field, value in page.references:
            self.check(source, line, field, value, base)

    def check_writing(self, line, groups):
        # Match showSet(): explicit story ID, then the essay slug, then the URL.
        for group in groups:
            self.check(HOME, line, f"WR {group['t']} link", group["all"][0])
            for label, title, _, url, *override in group["p"]:
                slug = re.search(r"ftc-00\d", url)
                story = override[0] if override and override[0] else (slug[0] if slug else None)
                target = f"#story-{story}" if story else url
                self.check(HOME, line, f"WR {label} ({title})", target)
                if story:
                    self.check(HOME, line, f"WR {label} share page", url)

    def check_tours(self):
        # tour360.js resolves these paths from the site root.
        for tour in json.loads((ROOT / TOURS).read_text(encoding="utf-8")):
            assets = [("poster", tour["poster"])]
            assets.extend(
                (f"panorama {number}", pano["src"])
                for number, pano in enumerate(tour["panos"], 1)
            )
            for asset, path in assets:
                label = f"{tour['id']} {asset}"
                if isinstance(path, str) and path.strip():
                    self.check(TOURS, None, label, self.origin + path)
                else:
                    self.errors.append(f"{TOURS}: {label}: missing asset path")


def main():
    source = (ROOT / HOME).read_text(encoding="utf-8")
    home = Page(source)
    _, tabs = json_assignment(source, "WT")
    writing_line, writing = json_assignment(source, "WR")
    checker = Checker(home, tabs)
    for path in sorted(ROOT.rglob("*")):
        if path.suffix.lower() not in {".html", ".css"} or not path.is_file():
            continue
        relative = path.relative_to(ROOT)
        if any(part.startswith(".") or part == "node_modules" for part in relative.parts):
            continue
        if relative == HOME:
            checker.check_page(relative, home)
        elif path.suffix.lower() == ".html":
            checker.check_page(relative, Page(path.read_text(encoding="utf-8")))
        else:
            for line, field, value in css_urls(path.read_text(encoding="utf-8"), 1):
                checker.check(relative, line, field, value)
    checker.check_writing(writing_line, writing)
    checker.check_tours()

    if checker.errors:
        for error in checker.errors:
            print(error, file=sys.stderr)
        print(f"FAIL: {len(checker.errors)} broken references out of {checker.checked} checked.", file=sys.stderr)
        return 1
    print(f"OK: {checker.checked} local references checked across HTML, CSS, WR, and 360 tours.")
    return 0


if __name__ == "__main__":
    try:
        sys.exit(main())
    except (OSError, TypeError, ValueError, KeyError, IndexError) as error:
        sys.exit(f"FAIL: {error}")
