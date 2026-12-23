#!/usr/bin/env python3
"""Draw the brand's vector files from the typeface.

    pip install fonttools brotli uharfbuzz
    python tools/brand/build.py

Every lockup is shaped by HarfBuzz from the real font, so kerning is the
font's own, and written as outlines, so no file depends on an installed face.
Rasters and the PDF come from tools/brand/render.mjs.
"""
import json
import math
from io import BytesIO
from pathlib import Path

import uharfbuzz as hb
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont

ROOT = Path(__file__).resolve().parents[2]
BRAND = ROOT / "brand"
TOKENS = json.loads((BRAND / "tokens.json").read_text())
WH = {k: v["$value"] for k, v in TOKENS["wattle-health"]["color"].items()}
HOUSE = {k: v["$value"] for k, v in TOKENS["watl"]["color"].items()}
NUM = lambda v: f"{v:.2f}".rstrip("0").rstrip(".")


class Face:
    def __init__(self, font):
        data = BytesIO()
        font.flavor = None
        font.save(data)
        self.font = font
        self.glyphs = font.getGlyphSet()
        self.order = font.getGlyphOrder()
        self.hb = hb.Font(hb.Face(data.getvalue()))

    def line(self, text, x=0.0, y=0.0, tracking=0.0):
        """[(char, svg path)] with the baseline at y, plus the end x."""
        buf = hb.Buffer()
        buf.add_str(text)
        buf.guess_segment_properties()
        hb.shape(self.hb, buf)
        out = []
        for info, pos in zip(buf.glyph_infos, buf.glyph_positions):
            pen = SVGPathPen(self.glyphs, ntos=NUM)
            self.glyphs[self.order[info.codepoint]].draw(
                TransformPen(pen, (1, 0, 0, -1, x + pos.x_offset, y - pos.y_offset)))
            out.append((text[info.cluster], pen.getCommands()))
            x += pos.x_advance + tracking
        return out, x


def svg(path, width, height, body, title, pad=0.0):
    path.parent.mkdir(parents=True, exist_ok=True)
    box = " ".join(NUM(v) for v in (-pad, -pad, width + 2 * pad, height + 2 * pad))
    path.write_text(
        f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{box}" role="img" aria-label="{title}">'
        f"<title>{title}</title>{body}</svg>\n")


def paint(runs, letters, star):
    word = "".join(d for c, d in runs if c != "*")
    bloom = "".join(d for c, d in runs if c == "*")
    body = f'<path fill="{letters}" d="{word}"/>' if word else ""
    return body + (f'<path fill="{star}" d="{bloom}"/>' if bloom else "")


def wattle_health():
    face = Face(TTFont(BRAND / "typeface/Wattle-Black.ttf"))
    cap = face.font["OS/2"].sCapHeight
    upm = face.font["head"].unitsPerEm
    leading = TOKENS["wattle-health"]["leading"]["display"]["$value"] * upm
    out = BRAND / "wattle-health/logo"

    # Side bearings are trimmed so the artwork's edge is the letter's edge.
    left = face.font["hmtx"]["W"][1]
    left_h = face.font["hmtx"]["H"][1]
    star_right = face.font["hmtx"]["asterisk"][0] - 1240
    row, end = face.line("Wattle Health*", x=-left, y=cap)
    top, top_end = face.line("Wattle", x=-left, y=cap)
    low, low_end = face.line("Health*", x=-left_h, y=cap + leading)
    star, _ = face.line("*", x=-40, y=cap)

    ways = {
        "on-blue": (WH["cream"], WH["gold"]),
        "on-cream": (WH["blue"], WH["blue"]),
        "on-gold": (WH["blue"], WH["blue"]),
        "black": ("#000000", "#000000"),
        "white": ("#ffffff", "#ffffff"),
    }
    for way, (letters, bloom) in ways.items():
        if way == "on-gold":
            continue  # Same artwork as on-cream; listed in the guide, not duplicated.
        svg(out / f"wattle-health-row-{way}.svg", end - star_right, cap, paint(row, letters, bloom), "Wattle Health")
        svg(out / f"wattle-health-stacked-{way}.svg", max(top_end, low_end - star_right), cap + leading,
            paint(top + low, letters, bloom), "Wattle Health")
        svg(out / f"starburst-{'gold' if way == 'on-blue' else 'blue' if way == 'on-cream' else way}.svg",
            1200, 1200, paint(star, letters, bloom), "Wattle Health starburst")

    # App icon: the bloom on its ground, 60 % of the square.
    icon = f'<rect x="-400" y="-400" width="2000" height="2000" fill="{WH["blue"]}"/>' + paint(star, "", WH["gold"])
    svg(out / "icon.svg", 1200, 1200, icon, "Wattle Health", pad=400)
    (ROOT / "public/assets/wattle-health-icon.svg").write_text((out / "icon.svg").read_text())

    # The bloom as unit points about its centre: the page clips with these.
    pts = [p for op, args in _record(face, "asterisk") for p in args]
    unit = [[round((x - 640) / 600, 4), round((600 - y) / 600, 4)] for x, y in pts]
    assert len(unit) == 48 and max(math.hypot(*p) for p in unit) < 1.01
    (BRAND / "wattle-health/starburst.json").write_text(json.dumps(unit) + "\n")

    css = ["/* Written by tools/brand/build.py from brand/tokens.json. Edit that file. */", ":root {"]
    for group, items in TOKENS["wattle-health"].items():
        for name, token in items.items():
            value = token["$value"]
            if isinstance(value, list):
                value = ", ".join(f'"{v}"' if " " in v else v for v in value)
            css.append(f"  --wh-{group}-{name}: {value};")
    (BRAND / "wattle-health/tokens.css").write_text("\n".join(css + ["}", ""]))


def _record(face, name):
    from fontTools.pens.recordingPen import RecordingPen
    pen = RecordingPen()
    face.glyphs[name].draw(pen)
    return [(op, args) for op, args in pen.value if args]


def watl():
    source = ROOT / "node_modules/@fontsource-variable/anybody/files/anybody-latin-wdth-normal.woff2"
    face = Face(instantiateVariableFont(TTFont(source), {"wght": 600, "wdth": 150}))
    upm, cap = face.font["head"].unitsPerEm, face.font["OS/2"].sCapHeight
    left = face.font["hmtx"]["W"][1]
    # The .display setting in src/styles/base.css, at the top of the width axis.
    tracking = -0.012 * upm
    runs, end = face.line("WATL", x=-left, y=cap, tracking=tracking)
    glyph = face.font["glyf"]["L"]
    width = end - tracking - (face.font["hmtx"]["L"][0] - glyph.xMax)
    for way, colour in {"on-night": HOUSE["ink"], "black": "#000000", "white": "#ffffff"}.items():
        svg(BRAND / f"watl/logo/watl-wordmark-{way}.svg", width, cap, paint(runs, colour, colour), "WATL")
    (BRAND / "watl/logo/watl-mark.svg").write_text((ROOT / "public/assets/favicon.svg").read_text())


wattle_health()
watl()
print("brand vectors written")
