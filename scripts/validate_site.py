from html.parser import HTMLParser
from pathlib import Path
import re
import sys

ROOT = Path(__file__).resolve().parents[1]


class SiteParser(HTMLParser):
    def __init__(self):
        super().__init__()
        self.sections = []
        self.assets = []
        self.links = []
        self.scripts = []

    def handle_starttag(self, tag, attrs):
        attr = dict(attrs)
        if "data-section" in attr:
            self.sections.append(attr["data-section"])
        if tag in {"img", "source"} and "src" in attr:
            self.assets.append(attr["src"])
        if tag == "source" and "srcset" in attr:
            self.assets.append(attr["srcset"].split()[0])
        if tag == "link" and "href" in attr and attr.get("rel") == "stylesheet":
            self.links.append(attr["href"])
        if tag == "script" and "src" in attr:
            self.scripts.append(attr["src"])


def fail(message):
    print(f"FAIL: {message}")
    sys.exit(1)


def assert_file(path):
    if not path.exists():
        fail(f"Missing file: {path}")
    if path.stat().st_size == 0:
        fail(f"Empty file: {path}")


def main():
    html_path = ROOT / "index.html"
    essay_path = ROOT / "memo-01-the-lesson.html"
    css_path = ROOT / "styles.css"
    js_path = ROOT / "script.js"
    for path in [html_path, essay_path, css_path, js_path]:
        assert_file(path)

    html = html_path.read_text(encoding="utf-8")
    css = css_path.read_text(encoding="utf-8")
    js = js_path.read_text(encoding="utf-8")

    parser = SiteParser()
    parser.feed(html)

    expected_sections = {
        "hero",
        "legacy",
        "memo-01",
        "archive",
        "profiles",
        "xray",
        "next",
        "network",
        "dispatch",
    }
    if set(parser.sections) != expected_sections:
      fail(f"Expected sections {sorted(expected_sections)}, found {sorted(parser.sections)}")
    if len(parser.sections) != 9:
        fail(f"Expected exactly 9 sections, found {len(parser.sections)}")

    local_assets = [asset for asset in parser.assets if asset.startswith("./assets/")]
    if len(local_assets) < 8:
        fail("Expected at least 8 local image asset references")
    for asset in local_assets:
        assert_file(ROOT / asset.replace("./", ""))

    forbidden_site_terms = [
        "AI agency",
        "AI design",
        "chatbot",
        "neural network",
        "SECTION 01",
        "QUESTION 05",
    ]
    site_surface = "\n".join([html, css, js])
    for term in forbidden_site_terms:
        if re.search(re.escape(term), site_surface, re.IGNORECASE):
            fail(f"Forbidden site term found: {term}")

    public_html = "\n".join([html, essay_path.read_text(encoding="utf-8")])
    llm_copy_patterns = [
        r"\bis not\b",
        r"\bisn't\b",
        r"\bshould not\b",
        r"\bdoes not\b",
        r"\bnot only\b",
        r"\binstead of\b",
    ]
    for pattern in llm_copy_patterns:
        if re.search(pattern, public_html, re.IGNORECASE):
            fail(f"LLM contrast copy pattern found in public HTML: {pattern}")

    required_js_terms = [
        "data-cursor-pin",
        "placed-pin",
        "data-thread-path",
        "ScrollTrigger",
        "pin-cursor-enabled",
    ]
    for term in required_js_terms:
        if term not in site_surface:
            fail(f"Required interaction term missing: {term}")

    if "overflow-x: hidden" not in css:
        fail("Horizontal overflow guard missing")
    if "grid-auto-flow: dense" not in css:
        fail("Dense bento grid rule missing")

    essay_html = essay_path.read_text(encoding="utf-8")
    for required in [
        "Exit Memos 01: The Lesson",
        "Media is the missing element",
        "https://substack.com/home/post/p-179783398",
        "Matthew J. Peterson",
    ]:
        if required not in essay_html:
            fail(f"Essay page missing required text: {required}")
    if "Before setting out on my own like this penguin" in essay_html:
        fail("Essay page appears to mirror the full Substack body")

    print("OK: static validation passed")


if __name__ == "__main__":
    main()
