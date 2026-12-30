/**
 * You. One creature with one face, all the way through: a caterpillar on a
 * branch, two eyes in a cocoon made of other people's paperwork, and a
 * butterfly whose wings are your own six answers.
 */
import { cuts } from "./cast";
import { CREAM, GOLD, MINT, ORANGE, PERI, PLUM, RED, STRAW, TEAL, VIOLET } from "./ink";
import { dice, ticks, type Cut, type Dot, type Point, type Tick } from "./paper";
import { clamp, hang, mix, place, smooth, under, type Bit, type Place } from "./puppet";

const TAU = Math.PI * 2;
const ring = (x: number, y: number, r: number, points = 14, wobble = 0.05, seed = 1): Point[] => {
  const roll = dice(seed);
  return Array.from({ length: points }, (_, i) => {
    const reach = r * roll(1 - wobble, 1 + wobble);
    return [x + Math.cos((i / points) * TAU) * reach, y + Math.sin((i / points) * TAU) * reach];
  });
};
const mark = (x: number, y: number, turn: number, long: number, wide: number, ink: string): Tick => ({ x, y, turn, long, wide, ink });
/** Next to nothing to cut: a piece that is only its clean dots. */
const only = (dots: Dot[]): Cut => ({ shape: [[dots[0].x - 1, dots[0].y - 1, 1], [dots[0].x + 1, dots[0].y - 1, 1], [dots[0].x, dots[0].y + 1, 1]], ink: dots[0].ink, under: dots[0].ink, slip: [0, 0], rough: 0, dots });

/* --------------------------------------------------------------- the face */
const segment = (ink: string, slip: string, inks: readonly string[], seed: number): Cut => ({
  shape: ring(0, 0, 48, 11, 0.06, seed), ink, under: slip, slip: [-6, 7], rough: 8,
  ticks: [mark(-20, -14, 1.3, 24, 7, inks[0]), mark(4, -20, 1.5, 28, 7, inks[1]), mark(24, -10, 1.8, 22, 7, inks[0]), mark(-10, 18, 1.4, 18, 6, inks[1])],
  dots: [{ x: 14, y: 14, r: 7.5, ink: STRAW }],
});
Object.assign(cuts, {
  grubA: segment(TEAL, MINT, [MINT, STRAW], 601),
  grubB: segment(PERI, PLUM, [CREAM, VIOLET], 603),
  grubfoot: { shape: [[-7, -16], [-8, 8], [-7, 22], [2, 26], [13, 24], [13, 14], [7, 8], [7, -16]], ink: RED, under: PLUM, slip: [-3, 2], rough: 4 },
  youhead: {
    shape: ring(0, 0, 70, 13, 0.04, 607), ink: VIOLET, under: ORANGE, slip: [-8, 7], rough: 8,
    ticks: [mark(-14, -52, 0.1, 26, 7, PERI), mark(20, -50, 0.3, 24, 7, PERI), mark(-46, -34, -0.7, 22, 7, PERI), mark(50, -28, 0.9, 20, 7, PERI), mark(-20, 54, 0.2, 22, 7, PERI), mark(22, 54, -0.2, 20, 7, PERI)],
    dots: [{ x: -44, y: 20, r: 11, ink: ORANGE }, { x: 46, y: 20, r: 11, ink: ORANGE }],
  },
  youfeeler: { shape: [[-5, 4, 1], [5, 4, 1], [8, -40], [26, -84], [18, -90], [-2, -48]], ink: ORANGE, under: RED, slip: [-3, 3], rough: 6, dots: [{ x: 23, y: -90, r: 11, ink: STRAW }] },
  white: only([{ x: 0, y: 0, r: 20, ink: CREAM }]),
  pupil: only([{ x: 0, y: 0, r: 11, ink: PLUM }]),
  lash: { shape: [[-21, -4, 1], [0, 8], [21, -4, 1], [19, 3, 1], [0, 16], [-19, 3, 1]], ink: PLUM, under: PLUM, slip: [0, 0], rough: 6 },
  mouth: { shape: [[-19, -3, 1], [0, 9], [19, -3, 1], [16, 5, 1], [0, 17], [-16, 5, 1]], ink: CREAM, under: CREAM, slip: [0, 0], rough: 6 },
});

export interface Face {
  /** Where they look: -1 to 1 across and down. */
  look?: readonly [number, number];
  /** 0 is wide open, 1 is shut. */
  shut?: number;
  /** -1 is sad, 1 is happy. */
  mood?: number;
  /** How far the feelers are up. */
  up?: number;
  t?: number;
}
/** The head, about 140 across, from its middle. */
export function face({ look = [0, 0], shut = 0, mood = 0.6, up = 1, t = 0 }: Face): Bit[] {
  const sway = Math.sin(t * 1.7) * 0.07;
  const eyes = [-25, 27].flatMap((x, i): Bit[] => (shut > 0.86 ? [{ name: "lash", at: place(x, -4) }] : [
    { name: "white", at: place(x, -8, 0, 1, 1 - shut) },
    { name: "pupil", at: place(x + clamp(look[0], -1, 1) * 8, -8 + clamp(look[1], -1, 1) * 8 * (1 - shut) + i * 0.5, 0, 1, 1 - shut * 0.9) },
  ]));
  return [
    { name: "youfeeler", at: place(-28, -52, mix(-1.5, -0.32, up) + sway, -1, 1) }, { name: "youfeeler", at: place(30, -52, mix(1.5, 0.32, up) + sway) },
    { name: "youhead", at: place(0, 0) }, ...eyes,
    { name: "mouth", at: place(1, 30 + (1 - mood) * 6, 0, 0.9, Math.abs(mood) < 0.12 ? 0.12 : mood) },
  ];
}

/* -------------------------------------------------------- the caterpillar */
export type Spot = readonly [x: number, y: number, turn: number];
export const LENGTH = 7;
/**
 * `spots` are where each part is, head first. The body ripples when `stride`
 * goes round; `feet` 0 tucks them in.
 */
export function caterpillar(spots: readonly Spot[], look: Face, { stride = 0, ripple = 0, feet = 1, head = 1 } = {}): Bit[] {
  const body: Bit[] = [];
  for (let i = LENGTH - 1; i >= 1; i -= 1) {
    const [x, y, turn] = spots[i];
    const hump = Math.max(0, Math.sin(stride - i * 0.9)) * ripple;
    const at = under(place(x, y, turn), place(0, -hump * 26));
    const size = 1 - i * 0.035;
    if (feet > 0.05) for (const side of [-12, 11]) body.push({ name: "grubfoot", at: under(at, place(side, 38 * size, Math.sin(stride - i * 0.9 + side) * 0.3 * Math.min(1, ripple), 1, feet)) });
    body.push({ name: i % 2 ? "grubA" : "grubB", at: under(at, place(0, 0, 0, size)) });
  }
  const [x, y, turn] = spots[0];
  return [...body, ...hang(place(x, y, turn, head), face(look))];
}

/* -------------------------------------------------------------- the cocoon */
/* Hung from 0,0 and 440 long. Its sheets are forms, wound on one at a time;
   the fourth goes over the eyes. */
const SHEETS = 7;
const GAP = 3;
const TALL = 430;
/** Where the face is, once it looks out. */
export const PEEP = 276;
const girth = (v: number) => 116 * Math.sin(Math.PI * (0.07 + 0.86 * clamp(v))) ** 0.62;
Object.assign(cuts, Object.fromEntries(Array.from({ length: SHEETS }, (_, i) => {
  const [from, to] = [i / SHEETS - 0.035, (i + 1) / SHEETS + 0.05];
  const [a, b, m] = [girth(from), girth(to), girth((from + to) / 2)];
  const [y0, y1] = [from * TALL + 26, to * TALL + 26];
  const inks = [CREAM, STRAW, PERI, CREAM, ORANGE, STRAW, CREAM];
  const slips = [PERI, RED, PLUM, ORANGE, PLUM, RED, PERI];
  const line = inks[i] === PERI || inks[i] === ORANGE ? PLUM : i % 2 ? RED : TEAL;
  const lean = i % 2 ? 9 : -9;
  const cut: Cut = {
    shape: [[-a, y0 - lean, 1], [0, y0 + 13], [a, y0 + lean, 1], [m + 5, (y0 + y1) / 2], [b, y1 + lean, 1], [0, y1 + 15], [-b, y1 - lean, 1], [-m - 5, (y0 + y1) / 2]],
    ink: inks[i], under: slips[i], slip: [i % 2 ? 9 : -9, 8], rough: 8,
    /* Lines of a form, filled in by somebody else. */
    ticks: [0.36, 0.66].flatMap((v, k) => ticks([[-m * 0.76, mix(y0, y1, v) + 5], [0, mix(y0, y1, v) + 13], [m * 0.7, mix(y0, y1, v) + 7]], [line, line, inks[i] === PERI ? CREAM : PERI], 620 + i * 3 + k, { gap: 30, long: 24, wide: 6, stray: 2 })),
  };
  return [`sheet${i}`, cut];
})));
cuts.thread = { shape: [[-4, -400, 1], [4, -400, 1], [5, 40, 1], [-5, 40, 1]], ink: CREAM, under: PERI, slip: [3, 0], rough: 6 };

/** How long after the first each sheet comes away: from both ends, inward. */
const LEAVES = [0.9, 2.7, 4.5, 5.4, 3.6, 1.8, 0] as const;
/** How long each sheet has been in the air, `peel` after they began to go. */
export const aloft = (peel: number) => LEAVES.map((late) => peel - late);
/**
 * `wound` counts the sheets on, 0 to 7. `peep` 1 lifts the one over the eyes.
 * `ages` are how long each has been off again; those are left to `freed`.
 */
export function cocoon({ wound, peep = 0, ages = [], look = {} }: { wound: number; peep?: number; ages?: readonly number[]; look?: Face }): Bit[] {
  const order = [0, 6, 1, 5, 2, 4, GAP];
  const sheets = order.map((i, n): Bit[] => {
    const on = smooth(wound - n);
    if (on <= 0.01 || (ages[i] ?? 0) > 0) return [];
    const side = n % 2 ? 1 : -1;
    const wrap = place(side * (1 - on) * 260, (1 - on) * -40, side * (1 - on) * 0.9, Math.max(0.05, on), 1);
    /* The ones below settle a little, to make room to look out. */
    if (i !== GAP) return [{ name: `sheet${i}`, at: under(wrap, place(0, i > GAP ? peep * 44 : 0)) }];
    const top = (GAP / SHEETS) * TALL;
    return [{ name: `sheet${i}`, at: under(wrap, under(place(0, top, 0, 1, 1 - peep * 0.86), place(0, -top))) }];
  });
  /* Hung by the tail, the rest of it behind the face until it is covered. */
  const body = wound < 7 ? [6, 5, 4, 3, 2, 1].map((i): Bit => ({ name: i % 2 ? "grubA" : "grubB", at: place(Math.sin(i * 1.1) * 14, 56 + (6 - i) * 62, 0, 0.8 + (6 - i) * 0.03) })) : [];
  return [...body, ...hang(place(0, PEEP - 20 + peep * 20, 0, 0.94), face({ up: 0, ...look })), ...sheets[GAP * 2], ...sheets.slice(0, -1).flat()];
}
/** A sheet in the air: it comes away, turns over, and is a butterfly. If there
 *  is something `left` of it to keep clear of, it goes up instead. */
export function freed(ages: readonly number[], wings: (kind: number, open: number) => Bit[], t: number, left?: number): Bit[] {
  return ages.flatMap((s, i) => {
    if (s <= 0 || s > 5) return [];
    const side = LEAVES[i] % 1.8 < 0.9 ? -1 : 1;
    const y = ((i + 0.5) / SHEETS) * TALL + (i > GAP ? 70 : i === GAP ? -8 : 26);
    const turns = side < 0 && left !== undefined;
    const far = s * s * 40 + s * 110;
    const go = turns ? left * (1 - Math.exp(-far / left)) : far;
    const at = place(side * (go + Math.sin(s * 2 + i) * 26), y - s * s * (turns ? 96 : 34) - Math.sin(s * 1.6 + i) * 30, side * Math.min(1.2, s * 0.6) + Math.sin(s * 2.2) * 0.2);
    /* The one over the eyes is already folded up above them. */
    const fold = i === GAP ? 0.14 : 1;
    if (s < 0.75) return [{ name: `sheet${i}`, at: under(at, under(place(0, 0, 0, Math.cos((s / 0.75) * Math.PI * 0.49), fold), place(0, -y))) }];
    return hang(under(at, place(0, 0, 0, Math.min(0.62, 0.3 + s * 0.3))), wings(i, 0.55 + 0.45 * Math.cos(t * 7 + i * 2)));
  });
}

/* --------------------------------------------------------------- the wings */
/** Two ways to answer each of six questions, as something on a wing. */
const disc = (x: number, y: number, r: number, seed: number) => ring(x, y, r, 12, 0.07, seed);
const patch = (shape: Point[], ink: string, slip: string, inks: readonly string[], seed: number, line: Point[], extra: Partial<Cut> = {}): Cut =>
  ({ shape, ink, under: slip, slip: [7, -6], rough: 8, ticks: ticks(line, inks, seed, { gap: 26, long: 24, wide: 7, stray: 4 }), ...extra });
const step = (x: number, y: number, long: number): Point[] => [[x, y, 1], [x + long, y - long * 0.34, 1], [x + long + 9, y - long * 0.34 + 25, 1], [x + 9, y + 26, 1]];
Object.assign(cuts, {
  ownfore: {
    shape: [[0, -10, 1], [40, -120], [150, -286], [318, -396], [452, -414], [496, -352], [462, -230], [372, -104], [230, -22], [60, 26, 1]], ink: PLUM, under: ORANGE, slip: [9, -9], rough: 13,
    ticks: [...ticks([[36, -80], [150, -260], [330, -384]], [VIOLET, PERI], 641, { gap: 40, long: 28, wide: 7 }), ...ticks([[90, 2], [250, -40], [390, -130], [470, -290]], [VIOLET, PERI], 642, { gap: 40, long: 28, wide: 7 })],
    dots: [{ x: 454, y: -376, r: 12, ink: CREAM }, { x: 466, y: -330, r: 9, ink: CREAM }, { x: 418, y: -392, r: 8, ink: STRAW }],
  },
  ownhind: {
    shape: [[0, 0, 1], [120, -16], [270, 6], [366, 80], [372, 186], [316, 262], [262, 296], [236, 372], [200, 300], [128, 262], [54, 150]], ink: PLUM, under: ORANGE, slip: [9, 9], rough: 13,
    ticks: [...ticks([[60, 0], [250, 14], [350, 110]], [VIOLET, PERI], 643, { gap: 40, long: 26, wide: 7 }), ...ticks([[50, 110], [120, 240], [220, 320]], [VIOLET, PERI], 644, { gap: 40, long: 26, wide: 7 })],
    dots: [{ x: 346, y: 150, r: 9, ink: CREAM }, { x: 334, y: 196, r: 9, ink: CREAM }],
  },
  /* Straight: a shard. Gently: a petal. */
  way01: patch([[56, -48, 1], [214, -262, 1], [330, -356, 1], [262, -226, 1], [126, -52, 1]], GOLD, RED, [CREAM, RED, STRAW], 651, [[96, -80], [280, -300]]),
  way00: patch([[60, -44, 1], [112, -160], [214, -276], [304, -318], [312, -250], [226, -150], [124, -62]], STRAW, ORANGE, [GOLD, CREAM, ORANGE], 652, [[100, -86], [270, -270]]),
  /* Decide: one. Be guided: two, touching. */
  way11: patch(disc(388, -300, 50, 653), ORANGE, CREAM, [STRAW, GOLD], 653, [[360, -320], [414, -284]]),
  way10: patch(disc(352, -272, 37, 655), MINT, CREAM, [TEAL, CREAM], 654, [[336, -284], [368, -262]], { inlays: [{ shape: disc(412, -312, 34, 656), ink: ORANGE }] }),
  /* Numbers: five you can count. A story: a line that wanders. */
  way21: only([{ x: 150, y: -34, r: 15, ink: CREAM }, { x: 204, y: -52, r: 18, ink: CREAM }, { x: 262, y: -80, r: 21, ink: CREAM }, { x: 322, y: -120, r: 24, ink: CREAM }, { x: 384, y: -178, r: 27, ink: CREAM }]),
  way20: patch([[130, -26, 1], [176, -78], [226, -58], [270, -106], [322, -100], [364, -166], [412, -190, 1], [420, -168, 1], [380, -138], [338, -72], [286, -76], [236, -26], [184, -46], [146, -4, 1]], CREAM, RED, [ORANGE, GOLD], 658, [[160, -46], [270, -80], [390, -168]]),
  /* Go quiet: a moon. Talk: a sun. */
  way31: patch([[236, 26, 1], [300, 40], [326, 96], [300, 148], [240, 160, 1], [276, 126], [282, 88], [270, 54]], PERI, CREAM, [CREAM, VIOLET], 659, [[292, 56], [304, 104], [278, 146]]),
  way30: patch(Array.from({ length: 22 }, (_, i): Point => { const r = i % 2 ? 38 : 66; return [264 + Math.cos((i / 22) * TAU) * r, 92 + Math.sin((i / 22) * TAU) * r, 1]; }), GOLD, RED, [CREAM, ORANGE], 660, [[240, 84], [288, 100]]),
  /* Time: a dial. A plan: three steps. */
  way41: patch(disc(134, 84, 58, 661), RED, STRAW, [ORANGE, STRAW], 661, [[92, 60], [100, 116]], { inlays: [{ shape: disc(134, 84, 30, 662), ink: PLUM }], dots: [{ x: 134, y: 84, r: 9, ink: CREAM }] }),
  way40: patch(step(74, 44, 66), RED, STRAW, [STRAW], 663, [[90, 50], [126, 36]], { inlays: [{ shape: step(88, 88, 88), ink: ORANGE }, { shape: step(104, 134, 108), ink: GOLD }] }),
  /* My people: everyone. Just us: two. */
  way51: only([{ x: 212, y: 236, r: 17, ink: MINT }, { x: 252, y: 214, r: 15, ink: GOLD }, { x: 176, y: 214, r: 14, ink: ORANGE }, { x: 262, y: 254, r: 13, ink: CREAM }, { x: 226, y: 278, r: 13, ink: PERI }, { x: 188, y: 252, r: 11, ink: STRAW }, { x: 216, y: 196, r: 11, ink: RED }]),
  way50: only([{ x: 196, y: 232, r: 27, ink: MINT }, { x: 246, y: 236, r: 23, ink: GOLD }]),
});

/* Not said: a few small dots, and it is still your wing. */
cuts.unsaid = only([{ x: -26, y: 8, r: 9, ink: PERI }, { x: 2, y: -10, r: 12, ink: STRAW }, { x: 28, y: 12, r: 8, ink: PERI }]);

/** Each answer is 1, 0, or null for not said, and how far it has landed. */
export interface Answer { way: 0 | 1 | null; size: number }
export const answered = (ways: ReadonlyArray<0 | 1>): Answer[] => ways.map((way) => ({ way, size: 1 }));
/** Somewhere in the middle of each patch, for it to grow from. */
const HEART: ReadonlyArray<readonly [number, number]> = [[190, -200], [386, -300], [270, -90], [268, 92], [134, 84], [220, 236]];
/** From the middle of the body. The wings are about 1000 across, and
 *  `grown` 1; they come out of a cocoon much smaller. */
export function butterflyOf(answers: readonly Answer[], open: number, look: Face, lift = 0, grown = 1): Bit[] {
  const wide = Math.max(0.05, open);
  const half = (side: 1 | -1): Bit[] => {
    const [hind, fore] = [
      under(place(side * 10, 16, 0, side * wide * grown, grown), place(0, 0, (1 - open) * -0.3 + lift * 0.1)),
      under(place(side * 10, -22, 0, side * wide * grown, grown), place(0, 0, (1 - open) * 0.34 - lift * 0.12)),
    ];
    const on = (root: Place, from: number): Bit[] => answers.slice(from, from + 3).flatMap(({ way, size }, k) => {
      if (size < 0.02) return [];
      const [x, y] = HEART[from + k];
      if (way === null) return [{ name: "unsaid", at: under(root, place(x, y, 0, size)) }];
      return [{ name: `way${from + k}${way}`, at: under(root, under(place(x, y, 0, size), place(-x, -y))) }];
    });
    return [{ name: "ownhind", at: hind }, ...on(hind, 3), { name: "ownfore", at: fore }, ...on(fore, 0)];
  };
  const tail = [4, 3, 2, 1].map((i): Bit => ({ name: i % 2 ? "grubA" : "grubB", at: place(0, -76 + i * 52, 0, 0.72 - i * 0.05) }));
  return [...half(-1), ...half(1), ...tail, ...hang(place(0, -96, 0, 0.82), face(look))];
}

/* --------------------------------------------------------------- paperwork */
const form = (ink: string, slip: string, head: string, line: string, seed: number): Cut => ({
  shape: [[-92, -124, 1], [88, -132, 1], [96, 120, 1], [-86, 130, 1]], ink, under: slip, slip: [9, 8], rough: 8,
  inlays: [{ shape: [[-72, -104, 1], [66, -110, 1], [68, -80, 1], [-70, -74, 1]], ink: head }],
  ticks: [-44, -12, 20, 52, 84].flatMap((y, i) => ticks([[-66, y], [66 - (i % 3) * 26, y - 4]], [line, line, head], seed + i, { gap: 30, long: 25, wide: 6, stray: 2 })),
});
Object.assign(cuts, {
  formA: form(CREAM, PERI, RED, TEAL, 681), formB: form(STRAW, RED, TEAL, PLUM, 687),
  /* Blank below the heading, for a page that prints its own words there. */
  card: { shape: [[-150, -58, 1], [146, -64, 1], [152, 56, 1], [-146, 62, 1]], ink: CREAM, under: RED, slip: [9, 8], rough: 8 },
  cardB: { shape: [[-150, -62, 1], [148, -56, 1], [146, 62, 1], [-152, 56, 1]], ink: STRAW, under: PLUM, slip: [-9, 8], rough: 8 },
});
/** Falls the way paper does, side to side. */
export const flutterDown = (t: number, seed: number): Place => place(Math.sin(t * 1.9 + seed) * 70, 0, Math.sin(t * 1.9 + seed + 0.9) * 0.5, 0.35 + 0.65 * Math.abs(Math.cos(t * 1.3 + seed)), 1);

/** A blink now and then. */
export const blink = (t: number, seed = 0) => clamp(1 - Math.abs(((t + seed) % 4.3) - 4) * 9);
