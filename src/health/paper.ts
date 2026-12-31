/**
 * Cut paper and crayon.
 *
 * A cut is three layers: the shape in a second colour, slipped a few pixels;
 * the shape in its own colour; and short loose crayon ticks that follow it.
 * Each layer's edge is roughened by an SVG filter. Dots are left clean.
 *
 * A cut is drawn once, to its own canvas. After that only the canvas moves,
 * so the ragged edge travels with the piece and never flickers.
 */

/** A point on an outline. Marked 1 it is a corner; otherwise the line curves
 *  through it. */
export type Point = readonly [x: number, y: number, corner?: 1];
export interface Tick { x: number; y: number; turn: number; long: number; wide: number; ink: string }
export interface Dot { x: number; y: number; r: number; ink: string }
export interface Cut {
  shape: readonly Point[];
  ink: string;
  under: string;
  slip: readonly [number, number];
  /** How far the edge strays: 13 for big shapes, 8 for small ones. */
  rough: number;
  /** Flat patches laid on the shape before the crayon. */
  inlays?: ReadonlyArray<{ shape: readonly Point[]; ink: string }>;
  ticks?: Tick[];
  dots?: Dot[];
  /** Words cut out and stuck on: an outline, where its middle goes, how big. */
  letters?: ReadonlyArray<{ path: string; x: number; y: number; size: number; ink: string }>;
}
/** `scale` is what it was cut at. */
export interface Piece { canvas: HTMLCanvasElement; x: number; y: number; w: number; h: number; scale: number }

const TICK_ROUGH = 6;
/** Little enough that they can still be read. */
const LETTER_ROUGH = 5;
const NOISE = 0.075;
const PAD = 26;

/** The same scatter every time, so the picture is always the same picture. */
export function dice(seed: number) {
  let a = seed * 0x9e3779b9;
  return (from = 0, to = 1) => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return from + (((t ^ (t >>> 14)) >>> 0) / 4294967296) * (to - from);
  };
}

/** Points along a hand-drawn line: a curve through every point but corners. */
export function trace(points: readonly Point[], closed = true, steps = 9): Array<[number, number]> {
  const n = points.length;
  const at = (i: number) => points[closed ? (i + n) % n : Math.max(0, Math.min(n - 1, i))];
  const out: Array<[number, number]> = [];
  for (let i = 0; i < (closed ? n : n - 1); i += 1) {
    const [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
    const [from, to] = [b[2] ? b : a, c[2] ? c : d];
    for (let s = 0; s < steps; s += 1) {
      const t = s / steps;
      const [t2, t3] = [t * t, t * t * t];
      out.push([0, 1].map((k) => {
        const leave = (c[k]! - from[k]!) / 2;
        const arrive = (to[k]! - b[k]!) / 2;
        return (2 * t3 - 3 * t2 + 1) * b[k]! + (t3 - 2 * t2 + t) * leave + (3 * t2 - 2 * t3) * c[k]! + (t3 - t2) * arrive;
      }) as [number, number]);
    }
  }
  if (!closed) out.push([points[n - 1][0], points[n - 1][1]]);
  return out;
}

/** Loose marks along a line, in uneven lengths with uneven gaps. */
export function ticks(line: readonly Point[], inks: readonly string[], seed: number, { gap = 40, long = 26, wide = 6, lean = 0, stray = 5 } = {}): Tick[] {
  const roll = dice(seed);
  const path = trace(line, false);
  const out: Tick[] = [];
  let left = gap * roll(0.2, 0.8);
  for (let i = 1; i < path.length; i += 1) {
    const [[ax, ay], [bx, by]] = [path[i - 1], path[i]];
    const length = Math.hypot(bx - ax, by - ay);
    const turn = Math.atan2(by - ay, bx - ax);
    while (left <= length) {
      const t = left / length;
      out.push({
        x: ax + (bx - ax) * t + roll(-stray, stray),
        y: ay + (by - ay) * t + roll(-stray, stray),
        turn: turn + lean + roll(-0.16, 0.16),
        long: long * roll(0.5, 1.4),
        wide: wide * roll(0.8, 1.25),
        ink: inks[Math.floor(roll(0, inks.length))],
      });
      left += gap * roll(0.6, 1.6);
    }
    left -= length;
  }
  return out;
}

const path = (points: Array<[number, number]>) => `M${points.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join("L")}Z`;

function stroke({ x, y, turn, long, wide, ink }: Tick) {
  const [dx, dy] = [(Math.cos(turn) * long) / 2, (Math.sin(turn) * long) / 2];
  /* A slight bow, the way a wrist draws. */
  return `<path d="M${x - dx} ${y - dy}Q${x - dy * 0.16} ${y + dx * 0.16} ${x + dx} ${y + dy}" stroke="${ink}" stroke-width="${wide}"/>`;
}

/** Draws a cut, once, at `scale` canvas pixels to the unit. `right` stops the
 *  paper where the page does, so nothing is drawn that can never be seen. */
export async function draw(cut: Cut, scale: number, seed: number, right = Infinity): Promise<Piece> {
  const line = trace(cut.shape);
  const all = [...line, ...(cut.inlays ?? []).flatMap(({ shape }) => trace(shape))];
  const dots = cut.dots ?? [];
  const xs = [...all.map(([x]) => x), ...dots.flatMap((dot) => [dot.x - dot.r, dot.x + dot.r])];
  const ys = [...all.map(([, y]) => y), ...dots.flatMap((dot) => [dot.y - dot.r, dot.y + dot.r])];
  const x = Math.min(...xs) - PAD;
  const y = Math.min(...ys) - PAD;
  const w = Math.max(1, Math.min(Math.max(...xs) + PAD, right) - x);
  const h = Math.max(...ys) + PAD - y;
  const canvas = document.createElement("canvas");
  canvas.width = Math.ceil(w * scale);
  canvas.height = Math.ceil(h * scale);

  const filter = (id: string, rough: number, n: number) =>
    `<filter id="${id}" filterUnits="userSpaceOnUse" x="${x}" y="${y}" width="${w}" height="${h}" color-interpolation-filters="sRGB">`
    + `<feTurbulence type="fractalNoise" baseFrequency="${NOISE}" numOctaves="3" seed="${n}"/>`
    + `<feDisplacementMap in="SourceGraphic" scale="${rough}" xChannelSelector="R" yChannelSelector="G"/></filter>`;
  const d = path(line);
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${canvas.width}" height="${canvas.height}" viewBox="${x} ${y} ${w} ${h}" preserveAspectRatio="none">`
    + filter("u", cut.rough, seed * 3 + 1) + filter("m", cut.rough, seed * 3 + 2) + filter("t", TICK_ROUGH, seed * 3 + 3) + (cut.letters ? filter("l", LETTER_ROUGH, seed * 3 + 4) : "")
    + `<g filter="url(#u)"><path d="${d}" fill="${cut.under}" transform="translate(${cut.slip.join(" ")})"/></g>`
    + `<g filter="url(#m)"><path d="${d}" fill="${cut.ink}"/>${(cut.inlays ?? []).map(({ shape, ink }) => `<path d="${path(trace(shape))}" fill="${ink}"/>`).join("")}</g>`
    + `<g filter="url(#t)" fill="none">${(cut.ticks ?? []).map(stroke).join("")}</g>`
    + (cut.letters ? `<g filter="url(#l)">${cut.letters.map((word) => `<path d="${word.path}" fill="${word.ink}" transform="translate(${word.x} ${word.y}) scale(${word.size})"/>`).join("")}</g>` : "")
    + dots.map((dot) => `<circle cx="${dot.x}" cy="${dot.y}" r="${dot.r}" fill="${dot.ink}"/>`).join("")
    + "</svg>";
  const image = new Image(canvas.width, canvas.height);
  image.src = `data:image/svg+xml,${encodeURIComponent(svg)}`;
  await image.decode();
  canvas.getContext("2d")!.drawImage(image, 0, 0, canvas.width, canvas.height);
  return { canvas, x, y, w, h, scale };
}
