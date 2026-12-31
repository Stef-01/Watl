/**
 * What you carry: the middle of the film.
 *
 *   room    A party, and then every wall of it is looking at you.
 *   noise   Three in the morning. One thought, and it will not be put down.
 *   fire    The thought pulls tight, and is a horizon, and it burns.
 *   handed  Stones, carried by one person after another. Each of them buckles,
 *           has one more put on, and cannot help handing it on.
 *   mother  A baby, and the stones still at your back. Everyone asks after
 *           the baby.
 *   hearth  Told to somebody: she takes the weight, and the stones are set
 *           down, and are a ring to have a fire in. The knot is wound into a
 *           ball. Under the stones there was wattle seed, which lies in the
 *           ground for years, and opens after fire.
 *
 * Nobody is to blame: the ones who hand it on were handed it too, and they
 * stay standing there with a hand out.
 */
import { bird, cuts, kangaroo, pop, tree, wattle } from "./cast";
import { BARK, BROWN, CREAM, GOLD, MINT, ORANGE, PERI, PLUM, RED, STRAW, TEAL, VIOLET } from "./ink";
import { dice, ticks, type Cut, type Point, type Tick } from "./paper";
import { grip, person, reach, type Arm, type Stance } from "./people";
import { clamp, hang, mix, place, smooth, span, under, type Art, type Bit, type Place } from "./puppet";
import { land, sheet, tornDisc } from "./scenery";
import { blink, caterpillar, face, LENGTH, type Face, type Spot } from "./you";

const TAU = Math.PI * 2;
type Eye = readonly [x: number, y: number, zoom: number];
/** What a shot needs to know about the frame it is in. */
export interface Frame {
  context: CanvasRenderingContext2D;
  art: Art;
  /** Canvas pixels, and canvas pixels to a unit. */
  w: number;
  h: number;
  scale: number;
  /** The frame between the bars, in units. */
  W: number;
  H: number;
  tall: boolean;
  middle: Place;
  lens: (eye: Eye, depth?: number, tilt?: number) => Place;
  flood: (ink: string) => void;
  put: (view: Place, bits: readonly Bit[]) => void;
}
type Pair = readonly [number, number];
const between = (a: Pair, b: Pair, p: number): Pair => [mix(a[0], b[0], p), mix(a[1], b[1], p)];

/* --------------------------------------------------------------- the cuts */
const disc = (r: number, points: number, wobble: number, seed: number): Point[] => {
  const roll = dice(seed);
  return Array.from({ length: points }, (_, i) => { const reach = r * roll(1 - wobble, 1 + wobble); return [Math.cos((i / points) * TAU) * reach, Math.sin((i / points) * TAU) * reach]; });
};
const mark = (x: number, y: number, turn: number, long: number, wide: number, ink: string): Tick => ({ x, y, turn, long, wide, ink });
const spokes = (count: number, from: number, to: number, inks: readonly string[], wide = 6): Tick[] =>
  Array.from({ length: count }, (_, i) => { const a = (i / count) * TAU; const r = (from + to) / 2; return mark(Math.cos(a) * r, Math.sin(a) * r, a, to - from, wide, inks[i % inks.length]); });
const iris = (ink: string, slip: string, inks: readonly string[], seed: number): Cut => ({
  shape: disc(41, 11, 0.05, seed), ink, under: slip, slip: [-4, 5], rough: 8, ticks: spokes(9, 20, 36, inks), dots: [{ x: 0, y: 0, r: 19, ink: PLUM }, { x: -9, y: -9, r: 5.5, ink: CREAM }],
});
const FLAME: Point[] = [[0, 12, 1], [-58, -8], [-78, -78], [-52, -150], [-60, -218, 1], [-22, -190], [-4, -262], [-14, -346, 1], [34, -270], [44, -196], [66, -222, 1], [82, -132], [78, -58], [52, 0]];
const flame = (ink: string, slip: string, heart: string, inks: readonly string[], seed: number): Cut => ({
  shape: FLAME, ink, under: slip, slip: [-9, -7], rough: 13,
  inlays: [{ shape: [[2, 6, 1], [-34, -20], [-40, -76], [-14, -130], [2, -196, 1], [26, -126], [44, -74], [34, -16]], ink: heart }],
  ticks: [...ticks([[-52, -40], [-40, -140], [-14, -240]], inks, seed, { gap: 34, long: 30, wide: 7 }), ...ticks([[56, -40], [54, -130], [14, -230]], inks, seed + 1, { gap: 34, long: 30, wide: 7 })],
});
/** Stone, and broken stone: every corner is a corner, and the top catches the
 *  light. */
const rock = (wide: number, high: number, ink: string, slip: string, light: string, inks: readonly string[], seed: number): Cut => {
  const roll = dice(seed);
  const shape = [[-1, 0.1], [-0.9, -0.62], [-0.52, -1], [0.1, -0.92], [0.62, -1.02], [0.94, -0.5], [1, 0.2], [0.82, 0.86], [0.2, 1], [-0.4, 0.92], [-0.86, 0.8]].map(([x, y]): Point => [(x + roll(-0.06, 0.06)) * wide, (y + roll(-0.09, 0.09)) * high, 1]);
  const [, a, b, c, d, e] = shape;
  return {
    shape, ink, under: slip, slip: [-8, 7], rough: 10,
    inlays: [{ shape: [a, b, c, d, e, [e[0] - wide * 0.3, -high * 0.36, 1], [0, -high * 0.5, 1], [a[0] + wide * 0.34, -high * 0.3, 1]], ink: light }],
    ticks: [...ticks([[-wide * 0.72, high * 0.16], [0, high * 0.02], [wide * 0.74, high * 0.12]], inks, seed, { gap: 34, long: 24, wide: 7, lean: 0.9 }), ...ticks([[-wide * 0.6, high * 0.62], [wide * 0.62, high * 0.6]], inks, seed + 1, { gap: 40, long: 28, wide: 7, lean: 0.2 })],
  };
};
const EYE: Point[] = [[-116, 8, 1], [-62, -44], [0, -64], [64, -44], [118, -6, 1], [62, 44], [0, 58], [-60, 46]];
Object.assign(cuts, {
  eyewhite: { shape: EYE, ink: CREAM, under: PLUM, slip: [6, 11], rough: 8, ticks: [[-86, -46, -2.2], [-46, -74, -1.9], [0, -86, -1.57], [48, -74, -1.2], [90, -44, -0.9]].map(([x, y, turn]) => mark(x, y, turn, 26, 8, CREAM)) },
  irisA: iris(TEAL, MINT, [MINT, STRAW], 701), irisB: iris(ORANGE, RED, [STRAW, RED], 702), irisC: iris(MINT, TEAL, [CREAM, TEAL], 703), irisD: iris(RED, ORANGE, [GOLD, STRAW], 704), irisE: iris(GOLD, ORANGE, [CREAM, RED], 705),
  /* A door the size of the frame. */
  door: {
    shape: [[-500, -500, 1], [500, -500, 1], [500, 500, 1], [-500, 500, 1]], ink: RED, under: PLUM, slip: [-12, 10], rough: 13,
    inlays: [[-380, -400, -50, -40], [50, -400, 380, -40], [-380, 60, -50, 400], [50, 60, 380, 400]].map(([a, b, c, d]) => ({ shape: [[a, b, 1], [c, b, 1], [c, d, 1], [a, d, 1]] as Point[], ink: ORANGE })),
    ticks: [[-215, -220], [215, -220], [-215, 230], [215, 230]].flatMap(([x, y], i) => [-90, 0, 90].flatMap((dx, k) => ticks([[x + dx, y - 130], [x + dx, y + 130]], [GOLD, RED, STRAW], 710 + i * 3 + k, { gap: 60, long: 46, wide: 9 }))),
    dots: [{ x: 440, y: 20, r: 30, ink: GOLD }, { x: -440, y: 20, r: 30, ink: GOLD }],
  },
  cup: { shape: [[-24, -34, 1], [26, -36, 1], [20, 34, 1], [-17, 34, 1]], ink: ORANGE, under: PLUM, slip: [-5, 5], rough: 6, inlays: [{ shape: [[-24, -34, 1], [26, -36, 1], [24, -20, 1], [-22, -18, 1]], ink: CREAM }], ticks: [mark(0, 6, 1.5, 24, 6, STRAW)] },
  /* Everybody talking at once. */
  talkA: { shape: [[-128, -52], [-70, -86], [40, -90], [126, -56], [132, 18], [70, 58], [-28, 60], [-74, 104, 1], [-72, 54], [-126, 20]], ink: CREAM, under: PLUM, slip: [8, 9], rough: 8, ticks: [mark(-52, -44, 0.03, 88, 13, RED), mark(56, -40, -0.05, 74, 13, TEAL), mark(-34, 0, -0.04, 118, 13, VIOLET), mark(70, 6, 0.05, 48, 13, ORANGE)] },
  talkB: { shape: [[-104, -70], [30, -82], [112, -40], [104, 34], [60, 56], [58, 102, 1], [12, 62], [-88, 54], [-118, -6]], ink: GOLD, under: PLUM, slip: [8, 9], rough: 8, ticks: [mark(-40, -36, 0.04, 96, 13, PLUM), mark(56, -30, -0.05, 44, 13, RED), mark(-46, 10, -0.05, 58, 13, RED), mark(38, 12, 0.04, 78, 13, PLUM)] },
  yarn: { shape: [[-24, -7, 1], [0, -8], [24, -6, 1], [24, 7, 1], [0, 8], [-24, 6, 1]], ink: RED, under: ORANGE, slip: [2, 4], rough: 6, ticks: [mark(-2, 0, 0.05, 20, 4, ORANGE)] },
  ball: { shape: disc(64, 13, 0.04, 720), ink: RED, under: ORANGE, slip: [-7, 7], rough: 8, ticks: [-0.6, 0.1, 0.9].flatMap((turn, k) => [-30, -8, 16, 36].map((d, i) => mark(Math.cos(turn + 1.57) * d, Math.sin(turn + 1.57) * d, turn, 64 - Math.abs(d), 6, [ORANGE, PLUM, STRAW][(i + k) % 3]))) },
  clockface: { shape: disc(112, 16, 0.02, 721), ink: CREAM, under: ORANGE, slip: [-9, 9], rough: 8, ticks: spokes(12, 78, 98, [PLUM, PLUM, RED], 8) },
  clockhand: { shape: [[-7, 12, 1], [7, 12, 1], [5, -74, 1], [-4, -76, 1]], ink: PLUM, under: PLUM, slip: [0, 0], rough: 6 },
  pillow: { shape: [[-250, -70, 1], [-90, -96], [90, -96], [252, -74, 1], [228, 20], [250, 118, 1], [0, 96], [-250, 122, 1], [-226, 16]], ink: CREAM, under: PERI, slip: [-9, 10], rough: 13, ticks: [...ticks([[-200, -44], [0, -66], [200, -46]], [PERI, STRAW], 723, { gap: 44, long: 30, wide: 7 }), ...ticks([[-196, 70], [190, 66]], [PERI, STRAW], 724, { gap: 44, long: 30, wide: 7 })] },
  flameA: flame(ORANGE, PLUM, GOLD, [GOLD, RED, STRAW], 731), flameB: flame(GOLD, ORANGE, STRAW, [ORANGE, CREAM, STRAW], 733),
  /* What is left of a tree. */
  char: { ...cuts.trunk, ink: PLUM, under: ORANGE, ticks: ticks([[2, -20], [0, -130], [10, -240]], [RED, VIOLET, ORANGE], 735, { gap: 26, long: 20, wide: 6 }) },
  ember: { shape: [[-13, -4, 1], [10, -7, 1], [14, 5, 1], [-9, 7, 1]], ink: GOLD, under: RED, slip: [2, 4], rough: 6 },
  ash: { shape: [[-15, -5, 1], [12, -8, 1], [17, 4, 1], [-8, 8, 1]], ink: CREAM, under: VIOLET, slip: [2, 4], rough: 6 },
  puff: { shape: disc(56, 9, 0.1, 737), ink: VIOLET, under: PLUM, slip: [-7, 7], rough: 13, ticks: [[-20, -24, -0.7], [10, -30, 0.2], [30, -2, 1.3], [-6, 8, 0.4]].map(([x, y, turn]) => mark(x, y, turn, 24, 7, PERI)) },
  /* What is handed down. Each of them had one of their own put on it. */
  stone0: rock(132, 46, VIOLET, PLUM, PERI, [PLUM, PERI], 741), stone1: rock(118, 42, TEAL, PLUM, MINT, [PLUM, MINT], 743), stone2: rock(124, 47, BARK, PLUM, BROWN, [PLUM, BROWN], 745), stone3: rock(108, 41, PLUM, PERI, VIOLET, [VIOLET, PERI], 747), stone4: rock(96, 44, RED, PLUM, ORANGE, [PLUM, ORANGE], 749),
  /* Somebody small, wrapped up, with room at the top for a face. */
  swaddle: {
    shape: [[-104, -58], [-66, -96], [-14, -92], [34, -58], [96, -22], [128, 30], [112, 78], [56, 92], [-10, 80], [-72, 44], [-112, 0]], ink: CREAM, under: ORANGE, slip: [-8, 9], rough: 9,
    inlays: [{ shape: [[-60, 50], [-6, 16], [40, -54, 1], [72, -38, 1], [34, 40], [-16, 82]], ink: GOLD }, { shape: [[52, 92], [96, 40], [122, 8, 1], [130, 36], [112, 80]], ink: STRAW }],
    ticks: [...ticks([[-88, 6], [-50, 34], [-20, 8]], [STRAW, ORANGE], 751, { gap: 24, long: 20, wide: 6 }), ...ticks([[52, 62], [82, 20], [92, -8]], [STRAW, ORANGE], 752, { gap: 24, long: 22, wide: 6 }), ...ticks([[-26, 58], [18, 24], [48, -30]], [CREAM, ORANGE], 753, { gap: 24, long: 20, wide: 6 })],
  },
  house: { shape: [[-120, 0, 1], [-120, -150, 1], [-144, -150, 1], [0, -262, 1], [146, -146, 1], [120, -148, 1], [122, 0, 1]], ink: PLUM, under: VIOLET, slip: [-8, -6], rough: 13, ticks: [...ticks([[-110, -160], [0, -240], [110, -160]], [VIOLET, PERI], 755, { gap: 34, long: 28, wide: 7 }), ...ticks([[-90, -30], [90, -30]], [VIOLET], 756, { gap: 40, long: 26, wide: 7 })] },
  lit: { shape: [[-30, -36, 1], [31, -38, 1], [30, 36, 1], [-31, 34, 1]], ink: GOLD, under: RED, slip: [-5, 5], rough: 8, ticks: [mark(0, 0, 1.57, 74, 7, PLUM), mark(0, -4, 0, 62, 7, PLUM)] },
  /* A wattle seed, in halves, with its orange thread. */
  seedL: { shape: [[0, -44, 1], [-24, -30], [-32, 4], [-20, 36], [0, 46, 1]], ink: BARK, under: ORANGE, slip: [-4, 4], rough: 6, ticks: [mark(-16, -6, 1.5, 34, 6, BROWN)] },
  seedR: { shape: [[0, -44, 1], [24, -28], [31, 6], [18, 38], [0, 46, 1]], ink: BARK, under: ORANGE, slip: [4, 4], rough: 6, ticks: [mark(14, -8, 1.6, 26, 6, STRAW)] },
});

/* ---------------------------------------------------------------- threads */
/** Yarn laid along a line of points. */
const yarn = (points: readonly Pair[], size = 1): Bit[] => points.slice(1).map(([x, y], i): Bit => {
  const [px, py] = points[i];
  return { name: "yarn", at: place((x + px) / 2, (y + py) / 2, Math.atan2(y - py, x - px), (Math.hypot(x - px, y - py) + 10) / 48, size) };
});
/** One thought going round and round: where it is `u` of the way along. */
const tangle = (u: number, t: number, rx: number, ry: number): Pair => {
  const a = u * TAU * 8.6;
  const r = 0.36 + 0.64 * Math.abs(Math.sin(u * 7.3 + 1));
  return [Math.cos(a + Math.sin(u * 11 + t * 0.55) * 0.9) * r * rx, Math.sin(a * 1.07 + Math.cos(u * 13 + t * 0.45) * 0.9) * r * ry];
};
const flakes = Array.from({ length: 60 }, (_, i) => { const roll = dice(900 + i); return { x: roll(-0.6, 0.6), y: roll(), fast: roll(0.7, 1.35), size: roll(0.6, 1.25), turn: roll(-3, 3) }; });

/** How ragged a tear is, all the way round. Fixed, so it never flickers. */
const RAGGED = Array.from({ length: 900 }, ((roll) => () => roll(-1, 1))(dice(61)));
/** A shape torn round a point, `reach` out in each direction. Canvas pixels. */
const torn = (x: number, y: number, reach: (turn: number) => number, px: number) => {
  const path = new Path2D();
  /* About as many teeth to the inch, however big it is. */
  const skip = Math.round(clamp((RAGGED.length * 9 * px) / (TAU * Math.max(1, reach(0))), 1, 30));
  RAGGED.forEach((stray, i) => { if (i % skip) return; const turn = (i / RAGGED.length) * TAU; const r = Math.max(0, reach(turn)); const out = r + stray * Math.min(7 * px, r * 0.1); path.lineTo(x + Math.cos(turn) * out, y + Math.sin(turn) * out); });
  path.closePath();
  return path;
};

/** You, along the ground from `x`, facing right or left. */
const along = (x: number, y: number, own: Face, { facing = 1, gap = 46, sink = 0, stride = 0, ripple = 0, size = 1 } = {}): Bit[] => hang(place(x, y, 0, size), caterpillar(
  Array.from({ length: LENGTH }, (_, i): Spot => [-i * gap * facing, -34 + sink * 10 - (i ? 0 : 26 * (1 - sink)), 0]), own, { stride, ripple },
));

/* ------------------------------------------------------------------- room */
/** A door comes to across the day, and opens on somewhere else. */
export function door({ W, H, middle, put }: Frame, p: number) {
  const [hinge, turn] = p < 0.5 ? [1, 1 - smooth(p * 2)] : [-1, smooth(p * 2 - 1)];
  const wide = Math.cos(turn * Math.PI * 0.5);
  if (wide < 0.01) return;
  const [w, h] = [(W * 1.16) / 1000, (H * 1.62) / 1000];
  const swing: Place = [w * wide, hinge * turn * -0.16 * w, 0, h, hinge * W * 0.58, 0];
  put(middle, [{ name: "door", at: under(swing, place(-hinge * 500, 0)) }]);
}
const IRIS = ["irisA", "irisB", "irisC", "irisD", "irisE"];
export function room(frame: Frame, s: number) {
  const { context, w, h, scale, W, H, tall, lens, flood, put } = frame;
  const great = { x: 0, y: tall ? -H * 0.2 : -112, size: tall ? 1.9 : 1.55 };
  const eye: Eye = [great.x * smooth(span(s, 11.8, 14.6)), great.y * smooth(span(s, 11.8, 14.6)), mix(1, 1.08, smooth(span(s, 1, 9))) + 2.6 * smooth(span(s, 12, 15.2)) ** 2];
  const view = lens(eye);
  const floor = H / 2 - (tall ? 250 : 74);
  flood(VIOLET);
  land(context, w, h, under(view, place(0, floor - 40))[5], PLUM, PERI, scale * eye[2]);

  /* It shuffles one way, and the other, and they all come with it. */
  const x = mix(-W * 0.34, -10, smooth(span(s, 0.6, 3))) - 130 * smooth(span(s, 6.4, 7.4)) + 210 * smooth(span(s, 8.2, 9.4)) - 80 * smooth(span(s, 10, 10.8));
  const moving = [[0.6, 3], [6.4, 7.4], [8.2, 9.4], [10, 10.8]].some(([from, to]) => s > from && s < to) ? 1 : 0;
  const seen = smooth(span(s, 4, 9.5));

  /* Paper lanterns, until they go out. */
  put(view, Array.from({ length: 9 }, (_, i) => i).flatMap((i): Bit[] => {
    const out = 1 - smooth(span(s, 3.6 + ((i * 5) % 9) * 0.12, 4.1 + ((i * 5) % 9) * 0.12));
    const lx = ((i - 4) / 8) * W * 1.04;
    const ly = -H / 2 + 60 + Math.sin(((i + 0.5) / 9) * Math.PI) * 70;
    return out < 0.02 ? [] : [{ name: "thread", at: place(lx, ly - 40, 0, 1, 0.3) }, { name: ["pomA", "pomC", "pomB"][i % 3], at: place(lx, ly, Math.sin(s + i) * 0.1, 0.42 * out) }];
  }));
  /* Then the walls. */
  const [cols, rows] = tall ? [4, 6] : [8, 3];
  const roll = dice(77);
  const wall = Array.from({ length: cols * rows }, (_, n) => {
    const [cx, cy] = [n % cols, Math.floor(n / cols)];
    return { x: ((cx + 0.5 + roll(-0.22, 0.22) + (cy % 2 ? 0.18 : -0.18)) / cols - 0.5) * W * 1.04, y: -H / 2 + 34 + ((cy + 0.5 + roll(-0.2, 0.2)) / rows) * (floor + H / 2 - (tall ? 330 : 210)), size: roll(0.5, 0.92), when: 4.2 + roll(0, 3.8), kind: n % 5, turn: roll(-0.14, 0.14) };
  }).filter((one) => Math.hypot((one.x - great.x) / 1.6, one.y - great.y) > 100 * great.size);
  const together = Math.max(0, 1 - Math.abs(s - 11.3) * 7);
  for (const one of [...wall, { ...great, when: 8.2, kind: 1, turn: 0 }]) {
    const open = Math.min(1.12, pop((s - one.when) * 1.1)) * (1 - together);
    if (open < 0.03) continue;
    const [dx, dy] = [x - one.x, floor - 60 - one.y];
    const far = Math.max(1, Math.hypot(dx, dy));
    put(view, hang(place(one.x, one.y, one.turn, one.size, one.size * open), [{ name: "eyewhite", at: place(0, 0) }, { name: IRIS[one.kind], at: place((dx / far) * 40, (dy / far) * 15, 0, 1, 1 / Math.max(0.4, open)) }]));
  }
  /* All talk, until you are near. */
  for (const [i, [x, y, kind, from]] of ([[-0.2, 0.2, "talkA", 0.4], [0.17, 0.3, "talkB", 0.9], [-0.03, 0.08, "talkB", 1.5], [0.3, 0.1, "talkA", 1.9], [-0.33, 0.06, "talkB", 2.3], [0.06, 0.44, "talkA", 2.7]] as const).entries()) {
    const said = pop((s - from) * 1.2) * (1 - smooth(span(s, 3.7 + i * 0.07, 4.05 + i * 0.07)));
    if (said > 0.02) put(view, [{ name: kind, at: under(place(x * W, -H / 2 + (tall ? 250 : 96) + y * (tall ? 460 : 300), Math.sin(s * 2.4 + i * 2) * 0.05, said * (tall ? 1.05 : 0.86)), place(0, 0)) }]);
  }
  /* The people at it, close enough to be cut off by the frame. */
  const size = tall ? 1.12 : 0.94;
  for (const [who, side, out, big, arm] of [[8, -1, 0.31, 0.8, 1], [5, 1, 0.31, 0.8, -1], [6, -1, 0.47, 1, 1], [2, 1, 0.47, 1, -1]] as const) {
    const hold = reach(arm, [arm * 192, -424 + Math.sin(s * 1.1 + who) * 8], {}, { who, way: 1 });
    const rest: Arm = [0.16, 0.24];
    /* They talk, and then they do not, and look. */
    const stance: Stance = {
      arms: 0.2, bend: 0.3, left: arm < 0 ? hold : rest, right: arm > 0 ? hold : rest, nod: -side * mix(Math.sin(s * 1.4 + who) * 0.07, 0.17, seen),
      look: [-side * mix(0.9, 0.6, seen), seen], voice: Math.max(0, Math.sin(s * 7 + who * 1.9)) * 0.8 * (1 - seen), mood: mix(0.8, -0.1, seen), shut: blink(s, who * 0.6),
    };
    const fist = grip(arm, hold, {}, who);
    put(view, hang(place(side * out * W, floor + (big === 1 ? 60 : 10), 0, size * big), [...person(who, stance), { name: "cup", at: place(fist[4], fist[5] - 14, arm * 0.06) }]));
  }
  const shy = smooth(span(s, 4.6, 9.8));
  const shake = Math.sin(s * 34) * 2.2 * shy;
  put(view, along(x + 80 + shake, floor + 20, { t: s, look: [Math.sin(s * mix(1, 3.4, shy)) * 0.9, mix(-0.5, -0.9, shy)], shut: Math.max(blink(s, 1.2), together), mood: mix(0.7, -0.9, shy), up: mix(1.2, 0.1, shy) }, { gap: mix(46, 27, shy), stride: s * 9, ripple: moving * 0.9, sink: shy * 0.6 }));
  /* And drops of it come off you. */
  if (s > 6.2) put(view, [0, 1, 2, 3].map((i): Bit => { const u = ((s * 0.9 + i * 0.27) % 1); const side = i % 2 ? 1 : -1; return { name: "drop", at: place(x + 80 + side * (56 + u * 44), floor - 66 - Math.sin(u * Math.PI) * 46 + u * 20, side * (0.7 + u), 0.62 * (1 - u) + 0.1) }; }));

  /* In through the biggest one. */
  const into = smooth(span(s, 12.9, 15.2));
  if (into > 0) {
    const pit = under(view, place(great.x + 2, great.y + 15 * great.size));
    context.setTransform(1, 0, 0, 1, 0, 0);
    context.fillStyle = PLUM;
    context.beginPath();
    context.arc(pit[4], pit[5], (19 * great.size * eye[2] + into ** 2 * Math.hypot(w, h) / scale) * scale, 0, TAU);
    context.fill();
  }
}

/* ------------------------------------------------------------------ noise */
/** Where the thought, pulled tight, becomes the edge of the land. */
const horizon = (tall: boolean) => (tall ? 130 : 60);
export function noise({ context, w, h, scale, W, H, tall, middle, flood, put }: Frame, s: number) {
  flood(PLUM);
  const gone = smooth(span(s, 12, 13.8)) * 560;
  const beat = 1 + Math.max(0, Math.sin(s * mix(4, 8.4, span(s, 2, 11)))) ** 6 * 0.045;
  const low = H / 2 - (tall ? 210 : 134) + (1 - smooth(span(s, 0, 1.1))) * 330;
  const head = tall ? 2.2 : 1.85;
  const tight = smooth(span(s, 9.8, 10.8)) * (1 - smooth(span(s, 11.8, 12.4)));

  /* It is ten past three. It is always ten past three. */
  const clock = { x: tall ? W * 0.27 : W * 0.37, y: -H / 2 + (tall ? 210 : 150) };
  const second = Math.floor(s * 2) + smooth(clamp(((s * 2) % 1) * 3));
  const dial = pop(s - 1) * (1 - smooth(span(s, 11.6, 12.6)));
  if (dial > 0.02) put(middle, hang(place(clock.x, clock.y, Math.sin(second * Math.PI) * 0.03, dial), [
    { name: "clockface", at: place(0, 0) }, { name: "clockhand", at: place(0, 0, 1.68, 1.1, 0.72) }, { name: "clockhand", at: place(0, 0, 1.05 + Math.sin(second * Math.PI) * 0.03) },
  ]));

  put(middle, [{ name: "pillow", at: place(0, low + 26 + gone, 0, tall ? 1.35 : 1.2) }]);
  const tip = span(s, 1.4, 9.4) ** 1.25;
  const heart: Pair = [tall ? 0 : -20, tall ? -H * 0.14 : -132];
  /* It gets bigger the longer it goes on. */
  const swell = mix(0.62, 1, smooth(span(s, 2.4, 10)));
  const reach: Pair = [Math.min(W * 0.43, 700) * swell, Math.min(H * 0.32, tall ? 380 : 236) * swell];
  const crown: Pair = [4, low - 62 * head];
  const count = 300;
  const pulled = span(s, 11.9, 15);
  const at = (u: number): Pair => {
    const [tx, ty] = tangle(u, s, ...reach);
    const loose = between(crown, [heart[0] + tx, heart[1] + ty], smooth(u * 14));
    return between(loose, [mix(-W * 0.64, W * 0.64, u), horizon(tall)], smooth(span(pulled, u * 0.34, u * 0.34 + 0.66)));
  };
  const drawn = Math.floor(tip * count);
  if (drawn > 1) put(middle, yarn(Array.from({ length: drawn + 1 }, (_, i) => at(i / count)), mix(1.25, 1, pulled)));
  /* Everything else that is up there. */
  for (const [u, name, big] of [[0.16, "formA", 0.62], [0.31, "eye", 0.7], [0.45, "clip", 0.7], [0.6, "formB", 0.6], [0.74, "eye", 0.9], [0.9, "formC", 0.66]] as const) {
    const up = pop((tip - u) * 7);
    if (up < 0.02) continue;
    const [ix, iy] = at(u);
    const fall = Math.max(0, s - 11.9 - u * 0.5);
    const bits: Bit[] = name === "eye" ? [{ name: "eyewhite", at: place(0, 0) }, { name: IRIS[Math.round(u * 10) % 5], at: place(Math.sin(s * 2 + u * 9) * 30, 6) }] : [{ name, at: place(0, 0) }];
    put(middle, hang(place(ix, iy + fall * fall * 620, Math.sin(s * 1.1 + u * 20) * 0.3 + fall, big * up), bits));
  }
  const last = at(clamp(tip));
  const wake = smooth(span(s, 0.5, 0.9));
  const own: Face = { t: s, look: [clamp(last[0] / 260, -1, 1), clamp((last[1] - low + 200) / 200, -1, 0.2)], shut: Math.max(1 - wake, tight, blink(s, 0.8)), mood: mix(-0.3, -0.95, span(s, 2, 9)), up: 0.3 + Math.sin(s * 9) * 0.06 };
  put(middle, hang(place(Math.sin(s * 40) * tight * 3, low + gone, Math.sin(s * 1.2) * 0.02, head * beat, head * beat), face(own)));
  /* The covers, up to the chin. */
  land(context, w, h, h / 2 + (low + 62 * head * 0.72 + gone) * scale, TEAL, MINT, scale);
}

/* ------------------------------------------------------------------- fire */
export function fire({ context, w, h, scale, W, H, tall, middle, lens, flood, put }: Frame, s: number) {
  const eye: Eye = [0, 0, mix(1, 1.07, smooth(span(s, 2, 11)))];
  const view = lens(eye);
  const far = lens(eye, 0.7);
  const line = horizon(tall);
  const px = scale * eye[2];
  const edge = under(view, place(0, line))[5];
  flood(PLUM);
  /* The sky goes up like paper: red, and afterwards what smoke leaves. */
  const curtain = (from: number, to: number, ink: string, slip: string, seed: number) => {
    context.setTransform(1, 0, 0, 1, 0, 0);
    for (const [colour, off] of [[slip, 14], [ink, 0]] as const) { context.fillStyle = colour; context.fill(sheet(-40 * px, from - off * px, w + 80 * px, to - from + off * 2 * px, px, seed)); }
  };
  const up = smooth(span(s, 0.9, 3.2));
  if (up > 0) curtain(mix(edge, -80 * px, up), edge + 60 * px, RED, ORANGE, 1);
  const smoke = smooth(span(s, 9.4, 13));
  if (smoke > 0) curtain(-90 * px, mix(-60 * px, edge + 60 * px, smoke), PERI, VIOLET, 5);

  const spark = mix(-W * 0.62, W * 0.62, span(s, 0.3, 2.6));
  /* It is over. Then an ember goes by, and it is not. */
  const again = smooth(span(s, 16.3, 17.1)) * (1 - smooth(span(s, 17.9, 19.3)));
  if (again > 0) curtain(edge - again * (edge + 80 * px), edge + 60 * px, RED, ORANGE, 1);
  const heat = Math.max(smooth(span(s, 1.2, 5)) * (1 - smooth(span(s, 8.4, 12))), again * 0.9);
  /** A row of it, along the edge of the land. */
  const blaze = (name: string, gap: number, size: number, seed: number): Bit[] => Array.from({ length: Math.ceil((W * 1.3) / gap) }, (_, i) => i).flatMap((i): Bit[] => {
    const roll = dice(seed + i);
    const x = -W * 0.65 + (i + roll(0.1, 0.9)) * gap;
    const own = heat * smooth(clamp((spark - x) / 120)) * roll(0.62, 1.2) * size;
    if (own < 0.03) return [];
    const lick = 0.82 + 0.2 * Math.sin(s * roll(6, 9) + i * 2.1) + 0.1 * Math.sin(s * 13 + i);
    return [{ name, at: place(x, line + 34, Math.sin(s * roll(2.4, 4) + i) * 0.1, own * (i % 2 ? 1 : -1), own * lick * 1.15) }];
  });
  if (heat > 0) put(far, blaze("flameA", 96, tall ? 1.7 : 1.35, 40));

  /* The trees. They were just coming out. */
  const trees = tall ? [[-390, 0.9], [-170, 1.12], [200, 0.96], [400, 1.16]] : [[-W * 0.44, 1], [-W * 0.27, 0.8], [W * 0.2, 0.86], [W * 0.4, 1.12]];
  trees.forEach(([x, size], i) => {
    const grown = pop((s - 0.1 - i * 0.16) * 1.3);
    const burnt = smooth(span(s, 3.6 + i * 0.5, 5.4 + i * 0.5));
    if (grown < 0.02) return;
    put(view, hang(place(x, line + 26, 0, size * (tall ? 1.2 : 1), size * grown * (tall ? 1.2 : 1)), tree(31 + i, s).flatMap((bit): Bit[] => (bit.name === "trunk" ? [{ ...bit, name: burnt > 0.3 ? "char" : "trunk" }] : burnt < 0.98 ? [{ ...bit, at: under(place(0, -burnt * 60), under(bit.at, place(0, 0, 0, 1 - burnt))) }] : []))));
  });
  if (heat > 0) put(view, blaze("flameB", 118, tall ? 1.1 : 0.84, 80));
  if (smoke > 0) put(view, trees.flatMap(([x, size], i): Bit[] => [0, 1, 2, 3].map((k): Bit => { const u = (s * 0.085 + k * 0.25 + i * 0.13) % 1; return { name: "puff", at: place(x + Math.sin(u * 5 + i * 2) * 26 + u * 46, line - 216 * size * (tall ? 1.2 : 1) - u * 190, u * 2 + i, smooth(span(s, 10 + k * 0.5, 12 + k * 0.5)) * (0.3 + u * 0.8) * smooth((1 - u) * 4)) }; })));

  land(context, w, h, under(view, place(0, line + 12))[5], PLUM, smoke > 0.6 && again < 0.3 ? VIOLET : RED, px);
  /* The thread, as far as it has not burned. */
  if (spark < W * 0.62) {
    const from = Math.max(spark, -W * 0.62);
    put(view, yarn(Array.from({ length: 40 }, (_, i) => [mix(from, W * 0.64, i / 39), line] as const)));
    put(view, [{ name: "flameB", at: place(from, line + 22, 0.5, 0.34 + Math.sin(s * 30) * 0.05) }, { name: "sun", at: place(from, line, s * 5, 0.13) }]);
  }
  /* Everyone who can get away does. */
  for (const [i, kind] of [3, 0, 4, 1, 0].entries()) {
    const u = (s - 3 - i * 0.42) / 3.4;
    if (u > 0 && u < 1) put(view, hang(place(mix(-W * 0.66, W * 0.68, u), -H * 0.2 - (i % 3) * 66 - Math.sin(u * Math.PI) * 70, -0.12, 0.42), bird(kind, Math.sin(s * 13 + i * 2))));
  }
  for (const [late, size, y] of [[3.4, 0.66, 96], [4.3, 0.8, 128]] as const) {
    const u = (s - late) / 3.1;
    const hop = Math.abs(Math.sin(u * 13));
    if (u > 0 && u < 1) put(view, hang(place(mix(-W * 0.68, W * 0.72, u), line + y - hop * 110, 0, size), kangaroo(hop)));
  }
  /* You do not. */
  const [mx, my] = [40, Math.min(H / 2 - (tall ? 330 : 62), line + (tall ? 330 : 250))];
  const fear = Math.max(smooth(span(s, 2.4, 5)) * (1 - smooth(span(s, 11.5, 14))), smooth(span(s, 16.2, 16.7)) * (1 - smooth(span(s, 18.6, 20.4))));
  const after = smooth(span(s, 12.5, 15)) * (1 - again);
  const sat = { facing: 1, gap: mix(44, 27, fear), sink: 0.35 + fear * 0.5, size: tall ? 1.25 : 1.1 };
  put(view, along(mx + Math.sin(s * 37) * 2.6 * fear, mix(H / 2 + 260, my, smooth(span(s, 1, 2.4))), {
    t: s, look: after > 0 ? [mix(-0.2, Math.sin((s - 14) * 0.9), after), mix(-0.8, -0.5, after)] : [mix(0.6, -0.5, smooth(span(s, 2.6, 3.4))), -0.8],
    shut: Math.max(blink(s, 0.6), smooth(span(s, 6.2, 7)) * (1 - smooth(span(s, 12.4, 13.6))), 0.26 * after), mood: mix(-0.6, -0.85, fear), up: mix(0.5, 0.05, fear),
  }, sat));
  /* It settles on you, too. */
  put(view, Array.from({ length: 11 }, (_, i): Bit => { const roll = dice(300 + i); const back = 34 + ((i * 7) % 11) * (sat.gap * 5 - 20) / 11; const here = pop(s - 12.4 - i * 0.34); return { name: "ash", at: place(mx - back * sat.size, my + (-64 + sat.sink * 10 + roll(-6, 10)) * sat.size, roll(-0.7, 0.7), 0.95 * here) }; }).filter(() => s > 12.4));
  /* Seed in the ground, that nobody has noticed. */
  if (after > 0) put(view, [[-250, 26, 0.5], [250, 34, 1.9], [330, -14, 0.9], [-330, -20, 2.4]].flatMap(([x, y, turn], i) => hang(place(x, my + y - 20, turn, 0.42 * pop(s - 13 - i * 0.2)), [{ name: "seedL", at: place(0, 0) }, { name: "seedR", at: place(0, 0) }])));

  const rising = Math.max(smooth(span(s, 1.6, 4)) * (1 - smooth(span(s, 10, 13))), again);
  if (rising > 0.02) put(middle, flakes.slice(0, Math.round(60 * rising)).map(({ x, y, fast, size, turn }, i): Bit => { const u = (y + s * 0.2 * fast) % 1; return { name: "ember", at: place(x * W + Math.sin(s * 2 + i) * 22, mix(line + 90, -H * 0.62, u), turn + s * 2, size * (1 - u * 0.6)) }; }));
  const falling = smooth(span(s, 11, 14));
  if (falling > 0.02) put(middle, flakes.slice(0, Math.round(54 * falling)).map(({ x, y, fast, size, turn }, i): Bit => { const u = (y + s * 0.055 * fast) % 1; return { name: i % 9 && again < 0.5 ? "ash" : "ember", at: place(x * W + Math.sin(s * 0.8 + i) * 34, mix(-H * 0.6, H * 0.6, u), turn + s * 0.6 * fast, size * 0.9) }; }));
}
/** The picture burns through, from more than one place, and `next` is behind it. */
export function burn({ context, w, h, scale, W, H, middle }: Frame, p: number, next: () => void) {
  const far = Math.hypot(w, h);
  const holes = [[0.24, -0.16, 0, 1], [-0.32, 0.2, 0.14, 0.8], [-0.12, -0.36, 0.26, 0.7], [0.42, 0.36, 0.34, 0.7]].map(([x, y, late, size], i) => {
    const [, , , , ox, oy] = under(middle, place(x * W, y * H));
    const r = smooth(span(p, late, 1)) ** 1.35 * size * far * 1.15;
    /* It goes faster some ways than others. */
    return (off: number) => torn(ox, oy, (turn) => (r <= 0 ? 0 : r * (1 + 0.17 * Math.sin(turn * 3 + i * 2) + 0.1 * Math.sin(turn * 5 + i + p * 3) + 0.06 * Math.sin(turn * 11 + i * 5)) + off * scale * Math.min(1, r / (50 * scale)) * (1 + 0.5 * Math.sin(turn * 7 + i))), scale);
  });
  context.setTransform(1, 0, 0, 1, 0, 0);
  for (const [ink, off] of [[BARK, 40], [PLUM, 30], [RED, 14], [GOLD, 7]] as const) { context.fillStyle = ink; for (const hole of holes) context.fill(hole(off)); }
  const through = new Path2D();
  for (const hole of holes) through.addPath(hole(0));
  context.save();
  context.clip(through);
  next();
  context.restore();
}

/* ----------------------------------------------------------------- handed */
/** How far up the pile each stone sits, and how it was put there. */
const STACK = [[0, -44, -0.02], [-8, -126, 0.05], [10, -208, -0.05], [-10, -290, 0.06], [6, -370, -0.05]] as const;
const HIGH = STACK.length;
/** `count` stones, one on another, from the middle of the underside. The last
 *  is `falls` above where it will land. They shift when it does. */
const pile = (count: number, { falls = 0, shift = 0 } = {}): Bit[] => STACK.slice(0, count).map(([x, y, turn], i): Bit => (
  { name: `stone${i}`, at: place(x + shift * i * 5, y - (i === count - 1 ? falls : 0), turn + shift * 0.035 * (i % 2 ? 1 : -1)) }));
/** How big they are to somebody carrying them. */
const BULK = 1.32;
const LINE = [5, 0, 2, 7] as const;
/** When each of them gets under it, and last when you do. */
const HAD = [-0.8, 2.6, 5.8, 9, 12.3] as const;
/** How long after that it takes to be handed on, and to have one more put on
 *  it. */
const [GIVE, MORE] = [1, 1.05] as const;
/** Down under it, and not all the way back. */
const knock = (u: number) => (u <= 0 ? 0 : Math.exp(-u * 4.2) * Math.sin(u * 13));
export function handed({ context, w, h, scale, W, H, tall, middle, lens, flood, put }: Frame, s: number) {
  const size = tall ? 0.6 : 0.66;
  const gap = tall ? 290 : clamp((W - 330) / 4, 230, 318);
  const spot = (i: number) => (i - 2) * gap - (tall ? 0 : 46);
  const floor = tall ? 250 : 312;
  const last = HAD.length - 1;
  const has = HAD.filter((when) => s >= when).length - 1;
  /* The weight of it, for each of them, and how far they get under it. */
  const load = (i: number, u: number) => {
    const under_ = smooth(span(u, -0.3, 0.1)) * (1 - smooth(span(u, HAD[i + 1] - HAD[i] - 0.7, HAD[i + 1] - HAD[i])));
    const extra = u > MORE ? 1 : 0;
    const walk = smooth(span(u, 1.5, HAD[i + 1] - HAD[i] - 0.9));
    const sunk = under_ * (62 + i * 17 + extra * 16) + (knock(u) * 34 + knock(u - MORE) * 46) * under_;
    return { under_, walk, squat: Math.max(0, sunk) + (u > 0 ? (1 - under_) * 5 : 0) };
  };
  const walked = (i: number, u: number) => spot(i) + load(i, u).walk * gap * 0.3 * (i === last - 1 ? 0.6 : 1);
  /* Where the underside of it is: on somebody's shoulders, or between two. */
  const shoulders = (i: number): Pair => { const u = s - HAD[i]; const at = load(i, u); return [walked(i, u) + Math.sin(u * 5.2) * 5 * at.walk, floor + (-586 + at.squat) * size]; };
  const crawl = [13.4, 14.5, 15.7].reduce((sum, from, i) => sum + smooth(span(s, from, from + 0.7)) * (62 - i * 17), 0);
  const heave = [13.4, 14.5, 15.7].reduce((most, from) => Math.max(most, Math.sin(Math.PI * span(s, from, from + 0.75))), 0);
  const youX = spot(last) + 96 + crawl;
  const back: Pair = [youX - 128, floor - 44 + heave * -9];
  const handing = has < last ? smooth(span(s, HAD[has + 1] - GIVE, HAD[has + 1])) : 0;
  let base: Pair;
  if (has >= last) base = back;
  else if (has + 1 === last) { const from = shoulders(has); const p = span(s, HAD[last] - GIVE, HAD[last]); base = [mix(from[0], back[0], smooth(p)), mix(from[1], back[1], p ** 2.4) - Math.sin(p * Math.PI) * 26]; }
  else { const [from, to] = [shoulders(has), shoulders(has + 1)]; base = handing > 0 ? [mix(from[0], to[0], handing), mix(from[1], to[1], handing) - Math.sin(handing * Math.PI) * 34] : from; }
  const since = s - HAD[Math.max(0, has)];
  const count = Math.min(HIGH, has >= last ? HIGH : has + 1 + (since > MORE - 0.55 ? 1 : 0));
  const falls = has < last && since > MORE - 0.55 && since < MORE ? (1 - ((since - MORE + 0.55) / 0.55) ** 2) * 620 : 0;
  const settled = smooth(span(s, HAD[last] - 0.05, HAD[last] + 0.3));
  const thud = Math.max(0, ...HAD.slice(0, last).map((when) => 1 - Math.abs(s - when - MORE) * 6)) * 0.7 + Math.max(0, 1 - Math.abs(s - HAD[last] - 0.05) * 4.5);

  const follow = clamp(mix(spot(0), spot(4), span(s, 0.4, 12)), spot(0) + 120, spot(4) - 40);
  const near = smooth(span(s, 12.8, 16.4));
  const eye: Eye = [mix(tall ? follow : 0, back[0] + 40, near), mix(tall ? -110 : 0, back[1] - 122, near) - thud * 9, mix(tall ? 1.24 : 1, tall ? 1.7 : 1.5, near)];
  const view = lens(eye);
  flood(STRAW);
  /* A lifetime goes over for each of them. */
  for (let i = 0; i < last; i += 1) {
    const u = (s - HAD[i] + 0.4) / 3;
    if (u <= 0 || u >= 1) continue;
    const at = under(lens(eye, 0.5), place(mix(-W * 0.66, W * 0.66, u), -H * 0.1 - Math.sin(u * Math.PI) * (tall ? 330 : 210)));
    tornDisc(context, at[4], at[5], 74 * scale, i % 2 ? CREAM : GOLD, i % 2 ? PERI : ORANGE, scale);
  }
  land(context, w, h, under(view, place(0, floor - 26))[5], ORANGE, RED, scale * eye[2]);

  const width = 124 * size * BULK;
  const heap = hang(place(base[0], base[1] + knock(since) * 6, Math.sin(s * 5.2) * 0.012 + knock(since - MORE) * 0.04, size * BULK), pile(count, { falls, shift: knock(since - MORE) }));
  /* Those who have it, or are taking it, are in front of it. */
  const busy = (i: number) => i === has || (i === has + 1 && handing > 0);
  const stand = (i: number) => {
    const who = LINE[i];
    const u = s - HAD[i];
    const { under_, walk, squat } = load(i, u);
    const x = walked(i, u);
    const [given, takes] = [u > HAD[i + 1] - HAD[i], u < 0 && u > -GIVE - 0.2];
    const held = { squat: squat + (takes ? smooth(span(u, -GIVE - 0.2, -0.3)) * 30 : 0), lean: under_ * Math.sin(u * 5.2) * 0.03 * walk + (given ? 0.05 : 0) };
    /* Taking it, they get a hand to the near side of it first. */
    const across = takes ? mix(0.7, 1, smooth(span(u, -0.5, 0))) : 1;
    const near_ = (side: 1 | -1): Pair => [(base[0] + (side < 0 ? mix(0.6, -1, takes ? smooth(span(u, -0.6, 0)) : 1) : across) * width - x) / size, (base[1] - floor) / size - 58];
    const hold = (side: 1 | -1, much: number, rest: Arm): Arm => {
      if (much <= 0.01) return rest;
      const [lift, crook, , closed] = reach(side, near_(side), held, { who, way: 1 });
      return [mix(rest[0], lift, much), mix(rest[1], crook, much), 0, closed && much > 0.7];
    };
    const [left, right] = i === has && handing > 0 ? [1 - smooth(span(handing, 0, 0.5)), 1 - smooth(span(handing, 0.7, 1))]
      : takes ? [smooth(span(u, -GIVE - 0.2, -GIVE + 0.2)), smooth(span(u, -0.5, -0.05))] : [u >= 0 && !given ? 1 : 0, u >= 0 && !given ? 1 : 0];
    const spent = given ? smooth(span(u - (HAD[i + 1] - HAD[i]), 0, 1.2)) : 0;
    /* And a hand stays out, after it. */
    const after: Arm = [mix(0.16, 0.62, spent * (1 - smooth(span(u, 6.6, 9)) * 0.6)), 0.12, 0];
    const strain = u >= -0.2 && !given ? 0.55 + i * 0.08 + 0.4 * Math.max(0, knock(u), knock(u - MORE)) : 0;
    put(view, hang(place(x, floor, 0, size), person(who, {
      ...held, arms: 0.16, bend: 0.22, step: Math.sin(u * 5.2) * 0.5 * under_ * (walk > 0.02 && walk < 0.98 ? 1 : 0),
      left: hold(-1, left, [0.16, 0.22]), right: hold(1, right, given ? after : [0.16, 0.22]),
      nod: under_ * 0.05 + spent * 0.14 + Math.sin(s * 0.8 + i * 2) * 0.02, strain: clamp(strain),
      look: given ? [0.9, 0.4] : u < 0 ? [-0.9, -0.2] : [0.3, 0.8], shut: given ? 0.34 : 0, mood: given ? -0.7 : mix(0.5, -0.8, smooth(span(u, -3, -0.4))),
    })));
    /* It comes off them in drops. */
    if (u > 0.2 && !given) put(view, [0, 1, 2].map((k): Bit => { const v = (u * 1.3 + k * 0.33) % 1; const side = k % 2 ? 1 : -1; return { name: "drop", at: place(x + side * (74 + v * 52) * size, floor + (-690 + held.squat - Math.sin(v * Math.PI) * 60 + v * 60) * size, side * (0.8 + v), 0.62 * (1 - v)) }; }));
  };
  LINE.forEach((_, i) => { if (!busy(i)) stand(i); });
  if (has < last) put(view, heap);
  LINE.forEach((_, i) => { if (busy(i)) stand(i); });

  const waits = smooth(span(s, 8.4, 9.6)) * (1 - settled);
  const press = settled * (1 - heave * 0.4);
  put(view, along(youX, floor + 18, { t: s, look: [mix(-0.9, 0.4, settled), mix(-0.7, 0.3, settled)], shut: Math.max(blink(s, 0.2), settled * (0.34 + heave * 0.4)), mood: mix(0.4, -0.95, settled) - waits * 0.5, up: mix(0.9, 0.02, settled) }, { gap: mix(44, 50, press) - heave * 8, sink: press + knock(s - HAD[last]) * 0.4, stride: s * 7, ripple: heave * 0.35 }));
  if (has >= last) {
    put(view, heap);
    /* It knocks the dust up, and again each time you pull. */
    for (const from of [HAD[last], 13.5, 14.6, 15.8]) {
      const dust = span(s, from, from + 0.9);
      if (dust > 0 && dust < 1) put(view, [-3, -2, -1, 1, 2, 3].map((i): Bit => ({ name: "ash", at: place(back[0] + i * (40 + dust ** 0.5 * 54), floor + 20 - Math.sin(dust * Math.PI) * (70 - Math.abs(i) * 14) * (from === HAD[last] ? 1.2 : 0.5), i + dust * 3, 1.2 * (1 - dust)) })));
    }
  }
  /* One of the stones comes down over all of it. */
  const over = span(s, 16.3, 18);
  if (over <= 0) return;
  const [ox, oy] = under(middle, place(mix(W * 0.1, 0, over), mix(-H * 0.5 - 220, 0, smooth(over)))).slice(4);
  const roll = over * 2.4;
  const far = (180 + smooth(over) * Math.hypot(W, H) * 0.82) * scale;
  /* Seven flat sides. */
  const sides = (turn: number) => { const a = ((((turn + roll) % 0.8976) + 0.8976) % 0.8976) - 0.4488; return (far * 0.9) / Math.cos(a); };
  context.setTransform(1, 0, 0, 1, 0, 0);
  for (const [colour, off] of [[PLUM, 26], [MINT, 12], [TEAL, 0]] as const) { context.fillStyle = colour; context.fill(torn(ox, oy, (turn) => sides(turn) + off * scale, scale)); }
}

/* ----------------------------------------------------------------- mother */
export function mother({ context, w, h, scale, W, H, tall, lens, flood, put }: Frame, s: number) {
  const alone = smooth(span(s, 9.4, 12));
  const eye: Eye = [0, mix(0, tall ? 40 : 20, alone), mix(1.12, 0.94, smooth(span(s, 0, 12)))];
  const view = lens(eye);
  const floor = H / 2 - (tall ? 260 : 96);
  flood(TEAL);
  put(lens(eye, 0.4), [{ name: "moon", at: place(W * (tall ? 0.2 : 0.29), -H * (tall ? 0.3 : 0.27), 0.2, (tall ? 1.05 : 0.82) * Math.min(1, pop(s - 0.3))) }]);
  /* Everybody else's light goes out. */
  const street = Array.from({ length: 9 }, (_, i) => ({ x: ((i - 4) / 8) * W * 1.16, size: 0.72 + ((i * 7) % 5) * 0.09, off: 9.6 + ((i * 4) % 9) * 0.42 }));
  put(lens(eye, 0.7), street.flatMap(({ x, size, off }, i) => hang(place(x, floor + 12, 0, size, size * Math.max(0.01, pop((s - 0.1 - ((i * 5) % 9) * 0.07) * 1.1))), [
    { name: "house", at: place(0, 0) }, ...(s < off ? [{ name: "lit", at: place(-46, -86) }, { name: "lit", at: place(44, -84) }] : s < off + 0.8 ? [{ name: "lit", at: place(44, -84) }] : []),
  ])));
  land(context, w, h, under(view, place(0, floor - 10 + (1 - smooth(span(s, 0, 0.8))) * 320))[5], PLUM, VIOLET, scale * eye[2]);

  /* You go all the way round it. */
  const size = tall ? 1.4 : 1.22;
  const [mx, my] = [0, floor - 116 * size + 10 + (1 - Math.min(1.03, pop((s - 0.25) * 0.9))) * 620];
  const rock = Math.sin(s * 1.35) * 0.075;
  const cradle = under(place(mx, my + 150 * size, rock), place(0, -150 * size, 0, size));
  const visits = smooth(span(s, 1.6, 2.6)) * (1 - smooth(span(s, 8.6, 9.8)));
  const spots = Array.from({ length: LENGTH }, (_, i): Spot => { const a = ((i ? 186 - i * 34 : 214) / 180) * Math.PI; const r = i ? 122 : 142; return [Math.cos(a) * r, Math.sin(a) * r, 0]; });
  const parts = caterpillar(spots, {
    t: s, look: visits > 0.5 ? [Math.sin(s * 1.3) * 0.95, -0.9] : [mix(0.8, 0.5, alone), mix(0.7, 0.9, alone)],
    shut: Math.max(blink(s, 0.4), mix(0.1, 0.46, alone)), mood: visits > 0.5 ? 0.35 : mix(0.8, -0.35, alone), up: mix(0.8, 0.15, alone) + visits * 0.3,
  }, { feet: 0 });
  const body = parts.filter(({ name }) => name.startsWith("grub"));
  const head = parts.filter(({ name }) => !name.startsWith("grub"));
  const breath = 1 + Math.sin(s * 2.1) * 0.012;
  /* Down they come, all of them, to have a look at it. On an upright frame
     there is only room for them behind. */
  const visitors = () => {
    const guests = tall
      ? [[5, -1, 0.5, 80, 2.2, 1.16], [2, 1, 0.5, 80, 2.7, 1.16], [6, -1, 0.33, 10, 3.3, 1.46], [8, 1, 0.31, 10, 3.8, 1.42]] as const
      : [[5, -1, 0.35, 390, 2.2, 1.06], [2, 1, 0.36, 380, 2.7, 1.06], [6, -1, 0.5, 280, 3.3, 1.06], [8, 1, 0.5, 260, 3.8, 1.06]] as const;
    for (const [who, side, out, y, when, big] of [...guests].reverse()) {
      const come = Math.min(1.04, pop((s - when) * 0.46)) * (1 - smooth(span(s, 8.3 + (when - 2.2) * 0.4, 9.7 + (when - 2.2) * 0.4)));
      if (come < 0.01) continue;
      const at = place(side * (out * W + (1 - come) * 620), floor + y + (1 - come) * 90, -side * (0.14 + Math.sin(s * 1.6 + who) * 0.03), big);
      const point = tall && big > 1.2 ? undefined : ([mix(0.5, tall ? 1.42 : 1.12, come), -0.5 + Math.sin(s * 3 + who) * 0.12] as const);
      put(view, hang(at, person(who, { arms: 0.2, bend: 0.3, nod: -side * 0.2, look: [-side * 0.9, 0.9], voice: Math.max(0, Math.sin(s * 5 + who * 2)) * 0.7, shut: blink(s, who * 0.7), left: side > 0 ? point : undefined, right: side < 0 ? point : undefined })));
    }
  };
  /* It has not gone anywhere. Nobody mentions it. */
  put(view, hang(place(mx - 222 * size, floor + 16, 0.12 + rock * 0.3, 0.8 * size * Math.min(1, pop((s - 0.1) * 0.8))), pile(HIGH)));
  if (tall) visitors();
  put(view, hang(cradle, [
    ...body, ...hang(place(8, 10, -0.06 + rock * 0.8, 0.96 * breath), [
      { name: "swaddle", at: place(0, 0) }, ...hang(place(-52, -34, -0.1, 0.6), face({ t: s, look: [-0.7, -0.4], shut: Math.max(blink(s, 2.6), smooth(span(s, 9, 11))), mood: 0.9, up: 0.9 })),
    ]), ...head,
  ]));
  if (!tall) visitors();
  /* Later, one drop, and it does not wake. */
  const tear = span(s, 13, 14.2);
  if (tear > 0 && tear < 1) put(view, [{ name: "drop", at: under(under(cradle, place(...(spots[0].slice(0, 2) as [number, number]))), place(-24, 12 + tear ** 2 * 120, 0, 0.7)) }]);
}

/* ----------------------------------------------------------------- hearth */
/** From the first word to the last seed, in seconds. */
export const HEARTH = 25;
/** When she has the weight of it, and when it is on the ground. */
export const [TAKEN, SET] = [2.4, 3.8] as const;
const PLACE = 148;
/** Where each seed is, and how tall what comes out of it gets. */
const SEEDS = [[-150, 34, 0.62], [30, 62, 0.32], [262, 70, 0.28], [610, 36, 0.66]] as const;
/** What grows where the fire was. `age` is seconds since the seeds opened. */
export const sprouts = (age: number, bloom: number, ground: number, wind: number): Bit[] => SEEDS.flatMap(([x, y, size], i) => (
  age - i * 0.4 <= 0 ? [] : hang(place(x, ground + y - 4), wattle((age - i * 0.4) * 0.42, { joints: 3, bend: i % 2 ? 0.1 : -0.1, seed: 130 + i, size: size * mix(0.5, 1, smooth(age / 14)), pace: 0.5, bloom, wind: wind + i, first: 0 }))
));
const PEBBLE = 0.48;
/** Tied under you: from the hook, each stone's middle. And round a fire. */
const TIED = [[-56, 557, 0.06], [2, 514, -0.04], [58, 556, -0.08], [-6, 474, 0.09], [6, 436, -0.06]] as const;
const RINGED = [[-112, 28, -0.1], [-58, 66, 0.05], [118, 34, 0.1], [58, 70, -0.06], [2, 6, 0.02]] as const;
/** The cord they hang by, the same red as the thought. */
const CORD: readonly Pair[] = [[-4, 400], [-40, 440], [-58, 500], [-116, 540], [-108, 580], [0, 586], [112, 582], [118, 540], [64, 500], [44, 436], [-4, 400], [-30, 452], [40, 500], [-20, 540], [-30, 584]];
/** What you have been holding up, from the hook. `loose` undoes the cord. */
export const tied = (loose: number): Bit[] => [
  ...TIED.map(([x, y, turn], i): Bit => ({ name: `stone${i}`, at: place(x, y, turn, PEBBLE) })),
  ...yarn(CORD.slice(0, Math.max(1, Math.ceil(CORD.length * (1 - loose)))), 0.6),
];
/** The stones where they end up: a ring, with the fire in it. `q` is seconds
 *  since the telling began. Those behind the fire, or those in front. */
export const ring = (q: number, hook: number, ground: number, front: boolean): Bit[] => RINGED.flatMap(([x, y, turn], i): Bit[] => {
  if (q < SET || front !== y > 30) return [];
  const [tx, ty, was] = TIED[i];
  /* The top one comes off first. */
  const u = smooth(span(q, SET + 0.25 + (4 - i) * 0.24, SET + 1.35 + (4 - i) * 0.24));
  const [ax, ay] = [tx, hook + ty + 10];
  return [{ name: `stone${i}`, at: place(mix(ax, PLACE + x, u), mix(ay, ground + y - 8, u) - Math.sin(u * Math.PI) * (12 + i * 5), mix(was, turn, u) + Math.sin(u * Math.PI) * 0.5, PEBBLE) }];
});
/**
 * Beside the cocoon, while it is told. `q` is seconds since it began, `gap`
 * where the eyes look out, `lap` where she keeps the thread, `hook` what you
 * hang from.
 */
export function hearth({ put }: Frame, view: Place, q: number, s: number, gap: Pair, lap: Pair, hook: number, ground: number, spent: number) {
  /* Under where the stones were, all along. */
  SEEDS.forEach(([x, y], i) => {
    const here = Math.min(1, pop(q - SET - 0.4 - i * 0.2));
    const crack = Math.min(1.1, pop(q - 19.2 - i * 0.4));
    const small = 0.42 * here * (1 - smooth(span(q, 23 + i * 0.3, 25 + i * 0.3)));
    if (small > 0.01) put(view, hang(place(x, ground + y - 12, 0.5 + i * 1.3 + Math.sin(s * 22) * 0.05 * smooth(span(q, 17.6, 19)) * (crack > 0 ? 0 : 1), small), [
      { name: "seedL", at: place(-crack * 9, 0, -crack * 0.42) }, { name: "seedR", at: place(crack * 9, 0, crack * 0.42) },
    ]));
  });
  put(view, ring(q, hook, ground, false));
  /* A fire, but one you can sit next to. */
  const lit = Math.min(1.05, pop((q - 6.1) * 0.8)) * (1 - smooth(span(q, 20, 26)));
  const logs = Math.min(1, pop(q - 5.7)) * (1 - spent);
  if (logs > 0.02) put(view, hang(place(PLACE, ground + 38, 0, logs), [{ name: "twig", at: place(-56, 6, 1.42, 1.7, 0.74) }, { name: "twig", at: place(56, 10, -1.4, 1.7, 0.74) }]));
  if (lit > 0.02) put(view, hang(place(PLACE, ground + 40), [[-26, 0.3, 0.9, "flameA"], [28, 0.34, 1.7, "flameA"], [2, 0.32, 0.2, "flameB"]].map(([x, size, phase, name]): Bit => (
    { name: name as string, at: place(x as number, 0, Math.sin(s * 3 + (phase as number)) * 0.08, (size as number) * lit * 1.1, (size as number) * lit * (0.94 + 0.14 * Math.sin(s * 8 + (phase as number) * 3))) }))));
  if (lit > 0.3) put(view, flakes.slice(0, 7).map(({ x, y, fast }, i): Bit => { const u = (y + s * 0.24 * fast) % 1; return { name: "ember", at: place(PLACE + x * 50 + Math.sin(s * 2 + i) * 12, ground - 40 - u * 230, i + s, lit * 0.62 * (1 - u)) }; }));
  put(view, ring(q, hook, ground, true));
  /* The knot comes out through the gap, and she winds it up. */
  const out = smooth(span(q, 7.2, 9.6));
  const wound = smooth(span(q, 10, 16.6));
  const kept = 1 - smooth(span(q, 25.4, 27));
  if (out <= 0 || kept <= 0) return;
  const heart: Pair = [-196, -96];
  const at = (u: number): Pair => { const [x, y] = tangle(u, s, 118, 96); return between(gap, [heart[0] + x, heart[1] + y], smooth(u * 9)); };
  if (wound < 1) {
    const loops = Array.from({ length: 101 }, (_, i) => at(mix(wound, out, i / 100)));
    if (wound > 0) {
      /* Over the fire, from where it has got to, into her hands. */
      const [a, b] = [loops[0], lap];
      put(view, yarn(Array.from({ length: 25 }, (_, i): Pair => { const v = i / 24; return [mix(a[0], b[0], v), mix(a[1], b[1], v) - Math.sin(v * Math.PI) * 60 + Math.sin(v * 9 - s * 5) * 5]; }), 0.62));
    }
    put(view, yarn(loops, 0.7));
  }
  if (wound > 0.01) put(view, [{ name: "ball", at: place(lap[0], lap[1], wound * 16, 0.62 * Math.sqrt(wound) * kept) }]);
}
