/**
 * Paper puppets. A figure is a list of bits: which piece of paper, and where
 * it lies. Nothing is redrawn; the same sheets only move.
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

/** What the last picture called for that had not been cut yet, back to front. */
export const wanted = new Set<string>();

export function lay(context: CanvasRenderingContext2D, art: Art, bits: readonly Bit[], view: Place) {
  for (const { name, at } of bits) {
    const piece = art[name];
    if (!piece) { wanted.add(name); continue; }
    context.setTransform(...under(view, at));
    context.drawImage(piece.canvas, piece.x, piece.y, piece.w, piece.h);
  }
}
