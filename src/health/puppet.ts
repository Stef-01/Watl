/**
 * Paper puppets, and how one becomes another.
 *
 * A figure is a list of bits: which piece of paper, and where it lies. To
 * change one figure into another every bit leaves its place, turns over in
 * the air like a card, and lands as a bit of the next figure. Nothing is
 * redrawn; the same sheets only move.
 */
import type { Piece } from "./paper";

/** An affine transform, in canvas order. */
export type Place = readonly [number, number, number, number, number, number];
export interface Bit { name: string; at: Place }
export type Art = Record<string, Piece>;

export const place = (x: number, y: number, turn = 0, wide = 1, long = wide): Place => {
  const [c, s] = [Math.cos(turn), Math.sin(turn)];
  return [c * wide, s * wide, -s * long, c * long, x, y];
};
export const under = ([a, b, c, d, e, f]: Place, [g, h, i, j, k, l]: Place): Place => (
  [a * g + c * h, b * g + d * h, a * i + c * j, b * i + d * j, a * k + c * l + e, b * k + d * l + f]
);
/** Hangs a whole figure from a transform. */
export const hang = (at: Place, bits: readonly Bit[]): Bit[] => bits.map((bit) => ({ name: bit.name, at: under(at, bit.at) }));

export const clamp = (v: number, low = 0, high = 1) => Math.max(low, Math.min(high, v));
export const mix = (a: number, b: number, t: number) => a + (b - a) * t;
/** Slow, quick, slow. For cameras and for paper in flight. */
export const smooth = (t: number) => { const x = clamp(t); return x * x * x * (x * (x * 6 - 15) + 10); };
/** 0 to 1 as `t` goes from `from` to `to`. */
export const span = (t: number, from: number, to: number) => clamp((t - from) / (to - from));

export function lay(context: CanvasRenderingContext2D, art: Art, bits: readonly Bit[], view: Place) {
  for (const { name, at } of bits) {
    const piece = art[name];
    if (!piece) continue;
    context.setTransform(...under(view, at));
    context.drawImage(piece.canvas, piece.x, piece.y, piece.w, piece.h);
  }
}

/** Where the middle of a bit is, how big, and which way up. */
function read(art: Art, { name, at: [a, b, c, d, e, f] }: Bit) {
  const { x, y, w, h } = art[name];
  const [mx, my] = [x + w / 2, y + h / 2];
  const wide = Math.hypot(a, b);
  const long = Math.hypot(c, d);
  const flip = a * d - b * c < 0 ? -1 : 1;
  return { name, mx, my, x: a * mx + c * my + e, y: b * mx + d * my + f, turn: Math.atan2(b, a), wide, long: long * flip, size: Math.sqrt(w * wide * h * long) };
}

/**
 * Figure `from` becoming figure `to`. `t` runs 0 to 1; each bit takes `each`
 * of that and they leave one after another. `arc` is how far they swing out.
 */
export function become(art: Art, from: readonly Bit[], to: readonly Bit[], t: number, { each = 0.6, arc = 0.35 } = {}): Bit[] {
  if (t <= 0) return [...from];
  if (t >= 1) return [...to];
  const count = Math.max(from.length, to.length);
  const [leaving, landing]: [Bit[], Bit[]] = [[], []];
  for (let i = 0; i < count; i += 1) {
    const [ai, bi] = [Math.floor((i * from.length) / count), Math.floor((i * to.length) / count)];
    const first = (list: number, length: number) => i === Math.ceil((list * count) / length);
    const p = smooth((t - (i / count) * (1 - each)) / each);
    const front = p < 0.5;
    /* Where one bit becomes several, or several one, the spare sheets are
       hidden behind the first until the moment it turns edge on. */
    if (!(front ? first(ai, from.length) : first(bi, to.length))) continue;
    const [a, b] = [read(art, from[ai]), read(art, to[bi])];
    const [dx, dy] = [b.x - a.x, b.y - a.y];
    const swing = Math.sin(p * Math.PI) * arc * (i % 2 ? 1 : -1);
    const x = a.x + dx * p - dy * swing;
    const y = a.y + dy * p + dx * swing - Math.sin(p * Math.PI) * 40;
    let spin = b.turn - a.turn;
    spin -= Math.round(spin / (Math.PI * 2)) * Math.PI * 2;
    const show = front ? a : b;
    const size = mix(a.size, b.size, p) / Math.max(show.size, 1);
    const edge = Math.max(0.02, Math.abs(Math.cos(p * Math.PI)));
    const at = under(place(x, y, a.turn + spin * p, show.wide * size * edge, show.long * size), place(-show.mx, -show.my));
    (front ? leaving : landing).push({ name: show.name, at });
  }
  return [...leaving, ...landing];
}
