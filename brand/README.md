# Brand package

Two brands live here. **WATL** is the studio. **Wattle Health** is a venture of
the studio, and is coming soon.

Read `Wattle-Brand-Guidelines.pdf` first. It is 17 pages and covers both.

| | WATL | Wattle Health |
| --- | --- | --- |
| Display type | Anybody, weight 600, width 50 to 150 | Wattle Black |
| Text type | Geist | Geist |
| Ground | Night `#090909`, ink `#f2f0e8` | Blue `#144eac`, cream `#fff8e8` |
| Accent | Gold `#b59a4d`, bright gold `#e9c85a` | Gold `#ffcc3e` |
| Image | The wattle branch | The starburst |

Neither brand uses the other's display face for its own words.

## What is here

| Path | Contents |
| --- | --- |
| `typeface/` | Wattle Black as OTF, TTF and WOFF2, its CSS, the original proof and the roller outline |
| `tokens.json` | Colour, type and spacing for both brands. The source for the files below |
| `wattle-health/logo/`, `watl/logo/` | Logos as SVG, and as PNG in `png/` |
| `wattle-health/social/` | Story, post, link preview and avatar |
| `wattle-health/print/` | Teaser card, 90 x 55 mm with 3 mm bleed |
| `guidelines.html`, `artwork.html` | Sources for the PDF and the artwork |

## Wattle Black

One weight, 900. 193 characters, 192 kerning pairs, 1600 units per em. Capitals
are 0.75 em high and lowercase is 0.578 em.

- Set it at 32 px or larger. Below that, use Geist.
- Leave tracking at zero and kerning on.
- Use a line height of 0.86 for the two-line name, and 1.15 for anything else.
- The asterisk is the starburst. Take it from the font; never redraw it.

For the web, link `typeface/wattle-black.css`, which loads the WOFF2 beside it.

**Licence:** no licence came with the font files, and this repository is
public, so anyone can download them. Settle the terms, or move the OTF and TTF
somewhere private.

## Rebuild

```bash
pip install fonttools brotli uharfbuzz
python tools/brand/build.py       # SVG logos, starburst.json, tokens.css
node tools/brand/render.mjs       # PNGs, artwork and PDFs
```

`render.mjs` uses an installed Chrome. Set `CHROME_PATH` to use another one.
