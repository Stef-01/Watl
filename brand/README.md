# Brand package

Two brands live here. **WATL** is the studio. **Wattle Health** is a venture of
the studio, and is coming soon.

Read `Wattle-Brand-Guidelines.pdf` first. It is 20 pages and covers both.

| | WATL | Wattle Health |
| --- | --- | --- |
| Headline | Anybody, weight 600, width 50 to 150 | Newsreader, weight 400, optical size 30 |
| Text type | Geist | Inter, weight 500 and 600 |
| The name | Anybody | Wattle Black |
| Ground | Night `#090909`, ink `#f2f0e8` | Gold `#f0a81c`, plum `#2c1b3d` |
| Colours | Gold `#b59a4d`, bright gold `#e9c85a` | Teal `#28717b`, red `#d53927`, mint `#4bbda5`, straw `#ebcd70`, cream `#fff3d6`. The film adds orange `#f06004`, periwinkle `#8284c4`, violet `#7a58be` and two browns |
| Image | The wattle branch | Cut paper and crayon: rough picture, clean everything else |

Neither brand uses the other's faces for its own words.

## What is here

| Path | Contents |
| --- | --- |
| `typeface/` | Wattle Black as OTF, TTF and WOFF2, its CSS, the original proof and the roller outline |
| `tokens.json` | Colour, type and spacing for both brands. The source for the files below |
| `wattle-health/logo/`, `watl/logo/` | Logos as SVG, and as PNG in `png/` |
| `wattle-health/icon/` | The icon at 1024 and 192 px, square; phones round the corners |
| `wattle-health/social/` | Story, post, link preview and avatar |
| `wattle-health/print/` | Teaser card, 90 x 55 mm with 3 mm bleed |
| `guidelines.html`, `artwork.html` | Sources for the PDF and the artwork |
| `picture.js`, `icon.js` | Paint the crocodile, from `src/health/croc.ts`, and the icon, which is its own simpler drawing |

## Wattle Black

The name's own face: the lockups and the roller tape, never a headline. One
weight, 900. 193 characters, 192 kerning pairs, 1600 units per em. Capitals
are 0.75 em high and lowercase is 0.578 em.

- Set it at 32 px or larger. Below that, use the lockup, or Inter.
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
node tools/brand/render.mjs       # PNGs, icon, artwork and PDFs
```

`render.mjs` uses an installed Chrome. Set `CHROME_PATH` to use another one. It
also copies the link preview and the 192 px icon to `public/assets/` for the
page. Those are cached for a year, so rename them when the picture changes.

To see the sources in a browser, run `npm run dev` and open
`http://127.0.0.1:5173/brand/guidelines.html`.
