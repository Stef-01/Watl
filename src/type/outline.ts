/**
 * Anybody as geometry. `tools/build-glyphs.py` stores two masters per letter,
 * the narrowest and the widest; the width axis is linear, so any width is a
 * mix of the two. Everything here is in em, with y pointing up from the
 * baseline.
 */
import data from "./anybody.json";

interface Glyph {
  /** Advance at each master. */
  a: number[];
  /** Contours; each is the same ring of on, off, on, off at each master. */
  c: number[][][];
}

const glyphs = data.glyphs as unknown as Record<string, Glyph>;
const kern = data.kern as unknown as Record<string, number[]>;
const { upm } = data;

export const NARROW = 50;
export const WIDE = 150;
export const CAP = data.cap / upm;
export const X_HEIGHT = data.x / upm;
export const ASCENDER = 1570 / upm;
export const DESCENDER = 459 / upm;

const mix = (width: number) => (width - NARROW) / (WIDE - NARROW);

export function advance(char: string, width: number) {
  const [a, b] = glyphs[char].a;
  return (a + (b - a) * mix(width)) / upm;
}

export function kerning(pair: string, width: number) {
  const values = kern[pair];
  return values ? (values[0] + (values[1] - values[0]) * mix(width)) / upm : 0;
}

/** The width at which this letter's advance is `em`, kept to the axis. */
export function widthFor(char: string, em: number) {
  const [a, b] = glyphs[char].a;
  return NARROW + (WIDE - NARROW) * Math.max(0, Math.min(1, (em * upm - a) / (b - a)));
}

/** Where a point of the letter lands on screen. Reused, so read it at once. */
export const at = { x: 0, y: 0 };

/**
 * Adds one letter to the current path.
 * @param place writes a letter's point, in em, to `at`
 * @param contours how many of its contours to draw
 */
export function trace(
  context: CanvasRenderingContext2D,
  char: string,
  width: number,
  place: (x: number, y: number) => void,
  contours = Infinity,
) {
  const t = mix(width);
  const shapes = glyphs[char].c;
  for (let index = 0; index < Math.min(contours, shapes.length); index += 1) {
    const [narrow, wide] = shapes[index];
    const point = (i: number) => place(
      (narrow[i] + (wide[i] - narrow[i]) * t) / upm,
      (narrow[i + 1] + (wide[i + 1] - narrow[i + 1]) * t) / upm,
    );
    point(0);
    context.moveTo(at.x, at.y);
    for (let i = 2; i < narrow.length; i += 4) {
      point(i);
      const { x, y } = at;
      point((i + 2) % narrow.length);
      context.quadraticCurveTo(x, y, at.x, at.y);
    }
    context.closePath();
  }
}

/** Sizes a canvas to the viewport and hands back a context in CSS pixels. */
export function fitCanvas(canvas: HTMLCanvasElement, maxRatio: number) {
  const ratio = Math.min(window.devicePixelRatio || 1, maxRatio);
  const width = canvas.clientWidth;
  const height = canvas.clientHeight;
  canvas.width = Math.round(width * ratio);
  canvas.height = Math.round(height * ratio);
  const context = canvas.getContext("2d")!;
  context.setTransform(ratio, 0, 0, ratio, 0, 0);
  return { context, width, height };
}
