"""
Writes src/type/anybody.json: the outlines the page draws itself.

The headline grows letter by letter and the practice ribbon wraps round the
branch, so both need Anybody as geometry. Its width axis is linear between 50
and 150, so two masters per letter are enough. Every segment is stored as a
quadratic, and long stems are cut in three so they can bend.

    python3 tools/build-glyphs.py        (needs fonttools, brotli, uharfbuzz)
"""
import json
from io import BytesIO
from pathlib import Path

import uharfbuzz as hb
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont

ROOT = Path(__file__).resolve().parent.parent
FONT = ROOT / "node_modules/@fontsource-variable/anybody/files/anybody-latin-wdth-normal.woff2"
WEIGHT = 600
TEXT = ["Technology", "design", "Digital products", "Social media marketing strategy", "Product design"]


def master(width):
    font = instantiateVariableFont(TTFont(FONT), {"wdth": width, "wght": WEIGHT})
    font.flavor = None
    data = BytesIO()
    font.save(data)
    return font, hb.Font(hb.Face(data.getvalue()))


def quads(points, flags, long):
    """A closed TrueType contour as on, off, on, off, ... with nothing implied."""
    ring = []
    for i, (point, on) in enumerate(zip(points, flags)):
        before, was_on = points[i - 1], flags[i - 1]
        if on == was_on:
            middle = ((before[0] + point[0]) / 2, (before[1] + point[1]) / 2)
            if on:  # a straight line
                cuts = 3 if long[i] else 1
                for cut in range(cuts):
                    for step in (0.5, 1):
                        t = (cut + step) / cuts
                        if t < 1:
                            ring.append((before[0] + (point[0] - before[0]) * t, before[1] + (point[1] - before[1]) * t))
            else:
                ring.append(middle)
        ring.append(point)
    return ring


fonts = {width: master(width) for width in (50, 150)}
narrow, wide = fonts[50][0], fonts[150][0]
cmap = narrow.getBestCmap()
glyphs = {}
for char in sorted(set("".join(TEXT))):
    name = cmap[ord(char)]
    entry = {"a": [font["hmtx"][name][0] for font, _ in fonts.values()], "c": []}
    outlines = [font["glyf"][name] for font, _ in fonts.values()]
    start = 0
    for end in getattr(outlines[0], "endPtsOfContours", []) if outlines[0].numberOfContours > 0 else []:
        flags = [f & 1 for f in outlines[0].flags[start:end + 1]]
        shapes = [list(o.coordinates[start:end + 1]) for o in outlines]
        first = flags.index(1)
        flags = flags[first:] + flags[:first]
        shapes = [s[first:] + s[:first] for s in shapes]
        long = [abs(shapes[0][i][1] - shapes[0][i - 1][1]) > 500 for i in range(len(flags))]
        drawn = []
        for shape in shapes:
            ring = quads(shape, flags, long)
            # quads() puts the closing segment first; rotate it to the end
            lead = next(i for i, p in enumerate(ring) if p == shape[0])
            ring = ring[lead:] + ring[:lead]
            drawn.append([round(v) for p in ring for v in p])
        assert len(drawn[0]) == len(drawn[1]) and len(drawn[0]) % 4 == 0, char
        entry["c"].append(drawn)
        start = end + 1
    glyphs[char] = entry


def advances(font, text):
    buffer = hb.Buffer()
    buffer.add_str(text)
    buffer.guess_segment_properties()
    hb.shape(font, buffer, {"liga": False})
    return [p.x_advance for p in buffer.glyph_positions]


kerning = {}
for text in TEXT:
    for pair in zip(text, text[1:]):
        pair = "".join(pair)
        value = [advances(shaper, pair)[0] - font["hmtx"][cmap[ord(pair[0])]][0] for font, shaper in fonts.values()]
        if any(value):
            kerning[pair] = value

head = narrow["OS/2"]
out = {"upm": narrow["head"].unitsPerEm, "cap": head.sCapHeight, "x": head.sxHeight, "kern": kerning, "glyphs": glyphs}
(ROOT / "src/type/anybody.json").write_text(json.dumps(out, separators=(",", ":")) + "\n")
print(len(glyphs), "glyphs,", len(kerning), "kerning pairs")
