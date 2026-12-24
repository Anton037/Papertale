#!/usr/bin/env python3
"""Cuts the brush font down to the signs in src/kanji.js: public/fonts/yuji-boku-kanji.woff2, and
names them in the font's unicode-range in src/styles/main.css.

  python3 -I tools/subset-kanji.py <unpacked @fontsource/yuji-boku package>

The package holds the font in about 120 slices of a few signs each (unicode.json says which); the slices that are needed
are cut down and joined. Needs fonttools and brotli.
"""
import json, os, re, sys, tempfile
from fontTools import merge, subset

REPO = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")
with open(os.path.join(REPO, "src/kanji.js"), encoding="utf-8") as f:
    signs = sorted(set(re.findall(r"[\u3040-\u30ff\u4e00-\u9fff]", f.read())))


def covers(ranges, code):
    for part in ranges.split(","):
        a, _, b = part.strip()[2:].partition("-")
        if int(a, 16) <= code <= int(b or a, 16):
            return True
    return False


def main(package):
    with open(os.path.join(package, "unicode.json"), encoding="utf-8") as f:
        slices = json.load(f)
    need = {}
    for c in signs:
        name = next((k for k, v in slices.items() if k.startswith("[") and covers(v, ord(c))), None)
        if not name:
            sys.exit(f"the font has no {c}")
        need.setdefault(name.strip("[]"), []).append(ord(c))
    parts = []
    with tempfile.TemporaryDirectory() as tmp:
        for n, codes in need.items():
            font = subset.load_font(os.path.join(package, "files", f"yuji-boku-{n}-400-normal.woff2"), subset.Options())
            o = subset.Options(layout_features=[], hinting=False, notdef_outline=True)
            s = subset.Subsetter(o)
            s.populate(unicodes=codes)
            s.subset(font)
            font.flavor = None
            parts.append(os.path.join(tmp, f"{n}.ttf"))
            font.save(parts[-1])
        font = merge.Merger().merge(parts)
    font.flavor = "woff2"
    out = os.path.join(REPO, "public/fonts/yuji-boku-kanji.woff2")
    font.save(out)
    css = os.path.join(REPO, "src/styles/main.css")
    with open(css, encoding="utf-8") as f:
        text = f.read()
    ranges = ", ".join(f"U+{ord(c):x}" for c in signs)
    text = re.sub(r'(yuji-boku-kanji\.woff2\) format\("woff2"\);)( unicode-range: [^;]*;)?', rf"\1 unicode-range: {ranges};", text)
    with open(css, "w", encoding="utf-8") as f:
        f.write(text)
    print(f"{len(signs)} signs, {os.path.getsize(out)} bytes")


main(sys.argv[1])
