/**
 * The people: nine of everybody, and a doctor who is one of them.
 *
 * Each is feet on 0,0 and 800 tall, and is made so that it can carry
 * something: knees that give, a back that bends, hands that go where they are
 * told and close on what is there, and a face that shows what it costs.
 */
import { cuts } from "./cast";
import { BARK, BROWN, CREAM, GOLD, MINT, ORANGE, PEACH, PERI, PLUM, RED, SAND, STRAW, TAN, TEAL, VIOLET } from "./ink";
import { dice, ticks, type Cut, type Dot, type Point, type Tick } from "./paper";
import { clamp, hang, mix, place, under, type Bit, type Place } from "./puppet";

const TAU = Math.PI * 2;
const mark = (x: number, y: number, turn: number, long: number, wide: number, ink: string): Tick => ({ x, y, turn, long, wide, ink });
/** Marks down a shape from x,y. */
const down = (x: number, y: number, reach: number, inks: readonly string[], seed: number, lean = 0, gap = 34, long = 24, wide = 6.5): Tick[] =>
  ticks([[x, y], [x + lean, y + reach]], inks, seed, { gap, long, wide, stray: 4 });

/* ---------------------------------------------------------------- the frame */
const NECK = -604;
const HIP = -322;
const SHOULDER = [92, NECK + 50] as const;
/** Shoulder to elbow, elbow to the palm, elbow to the wrist. */
const [UPPER, FORE, WRIST] = [138, 170, 124] as const;
/** Hip to knee, knee to ankle. */
const [THIGH, SHIN] = [140, 134] as const;
/** How much lower someone is in a chair. */
const CHAIR = 116;

/* ---------------------------------------------------------------- the faces */
/** Hair in curls: a ring of round lobes with a crease between each. */
const curls = (x: number, y: number, rx: number, ry: number, lobes: number, seed: number, deep = 0.13): Point[] => {
  const roll = dice(seed);
  return Array.from({ length: lobes }, (_, i) => i).flatMap((i): Point[] => {
    const big = roll(0.95, 1.06);
    const at = (part: number, reach: number): [number, number] => { const a = ((i + part) / lobes) * TAU; return [x + Math.cos(a) * rx * reach, y + Math.sin(a) * ry * reach]; };
    return [[...at(0, 1 - deep), 1], at(0.24, big), at(0.5, big * 1.05), at(0.76, big)];
  });
};
/** The front of it: over the top of the head, and down to a line of curls. */
const fringe = (lobes: number, temple: number, middle: number, drop: number): Point[] => [
  [-84, temple + 14, 1], [-92, -140], [-62, -192], [0, -212], [62, -192], [92, -140], [84, temple + 14, 1],
  ...Array.from({ length: lobes }, (_, i) => i).flatMap((i): Point[] => {
    const at = (part: number, hang_: number): [number, number] => { const x = 78 - ((i + part) / lobes) * 156; return [x, mix(middle, temple, (x / 78) ** 2) + hang_]; };
    return [[...at(0.06, 0), 1], at(0.3, drop), at(0.7, drop)];
  }),
];
const scatter = (inks: readonly string[], seed: number, reach: number, n: number, x = 0, y = -112): Tick[] => {
  const roll = dice(seed);
  return Array.from({ length: n }, (_, i) => {
    const [a, r] = [i * 2.4, reach * Math.sqrt((i + 0.6) / n)];
    return mark(x + Math.cos(a) * r, y + Math.sin(a) * r, a + 1.2, roll(15, 26), 6, inks[i % inks.length]);
  });
};
/** A strip along a line, `wide` across: a collar, a tube, a strap. */
const strip = (line: readonly Point[], wide: number): Point[] => {
  const side = (way: number): Point[] => line.map(([x, y], i) => {
    const [ax, ay] = line[Math.max(0, i - 1)];
    const [bx, by] = line[Math.min(line.length - 1, i + 1)];
    const long = Math.hypot(bx - ax, by - ay) || 1;
    const end = i === 0 || i === line.length - 1;
    const at: [number, number] = [x - ((by - ay) / long) * wide * way, y + ((bx - ax) / long) * wide * way];
    return end ? [...at, 1] : at;
  });
  return [...side(0.5), ...side(-0.5).reverse()];
};

const HEAD: Point[] = [[0, -4], [-40, -18], [-68, -50], [-76, -86], [-92, -98], [-90, -74], [-78, -74], [-79, -126], [-52, -176], [2, -192], [56, -174], [80, -124], [79, -74], [91, -76], [92, -100], [77, -86], [68, -48], [40, -16]];
const cheeks = (ink: string): Dot[] => [{ x: -50, y: -62, r: 12, ink }, { x: 51, y: -62, r: 12, ink }];
/** Everything skin is on someone: the head, the neck, a nose, two hands. */
const skin = (i: number, ink: string, slip: string, line: string, extra: Partial<Cut> = {}) => {
  const hand = (shape: Point[], marks: Tick[]): Cut => ({ shape, ink, under: slip, slip: [-5, 4], rough: 5, ticks: marks });
  Object.assign(cuts, {
    [`p${i}neck`]: { shape: [[-25, -36, 1], [25, -36, 1], [29, 34], [0, 56], [-29, 34]], ink, under: slip, slip: [-6, 0], rough: 6 },
    [`p${i}head`]: { shape: HEAD, ink, under: slip, slip: [-8, 5], rough: 8, ...extra },
    [`p${i}nose`]: { shape: [[-3, -14], [4, -14], [11, 6], [2, 12], [-9, 7]], ink: line, under: line, slip: [0, 0], rough: 5 },
    /* Four fingers and a thumb, on the side nearer the body. */
    [`p${i}hand`]: hand([
      [-17, -10, 1], [-21, 12], [-36, 26], [-47, 48], [-39, 57], [-24, 45], [-22, 54], [-24, 82], [-16, 89], [-9, 82], [-8, 60, 1], [-5, 90], [2, 98], [9, 90], [7, 60, 1], [13, 86], [20, 91], [26, 83], [20, 55, 1], [29, 73], [36, 73], [37, 63], [28, 36], [22, 12], [17, -10, 1],
    ], [mark(2, 26, 0.1, 22, 4, line)]),
    /* The same hand, closed on something. */
    [`p${i}fist`]: hand([[-17, -10, 1], [-24, 10], [-32, 24], [-33, 44], [-20, 58], [4, 62], [25, 56], [31, 36], [25, 12], [17, -10, 1]], [mark(-9, 46, 1.5, 22, 4.5, line), mark(5, 48, 1.55, 22, 4.5, line), mark(18, 45, 1.6, 20, 4.5, line), mark(-18, 26, 0.35, 24, 4.5, line)]),
  });
};
/** Brows and a mouth, in whatever colour they are. */
const look = (i: number, brow: string, mouth: string) => Object.assign(cuts, {
  [`p${i}brow`]: { shape: [[-19, -2, 1], [-2, -8], [19, 3, 1], [18, 11, 1], [-2, 2], [-18, 7, 1]], ink: brow, under: brow, slip: [0, 0], rough: 5 },
  [`p${i}mouth`]: { shape: [[-27, -9, 1], [0, 5], [27, -9, 1], [23, 1, 1], [0, 14], [-23, 1, 1]], ink: mouth, under: mouth, slip: [0, 0], rough: 5 },
});
const only = (dots: Dot[]): Cut => ({ shape: [[dots[0].x - 1, dots[0].y - 1, 1], [dots[0].x + 1, dots[0].y - 1, 1], [dots[0].x, dots[0].y + 1, 1]], ink: dots[0].ink, under: dots[0].ink, slip: [0, 0], rough: 0, dots });
Object.assign(cuts, {
  pwhite: only([{ x: 0, y: 0, r: 16.5, ink: CREAM }]),
  ppupil: only([{ x: 0, y: 0, r: 11.5, ink: PLUM }]),
  plash: { shape: [[-18, -5, 1], [0, 5], [18, -5, 1], [16, 2, 1], [0, 12], [-16, 2, 1]], ink: PLUM, under: PLUM, slip: [0, 0], rough: 5 },
  /* Teeth together. */
  pgrit: { shape: [[-27, -10], [0, -14], [27, -10], [29, 6], [0, 12], [-28, 7]], ink: CREAM, under: PLUM, slip: [0, 4], rough: 5, ticks: [mark(0, -1, 0.02, 52, 4, PLUM), ...[-15, 0, 15].map((x) => mark(x, -1, 1.57, 20, 3.5, PLUM))] },
  pvoice: { shape: [[-18, -8], [0, -14], [18, -8], [16, 12], [0, 20], [-15, 12]], ink: PLUM, under: PLUM, slip: [0, 0], rough: 5, inlays: [{ shape: [[-11, 10], [0, 5], [12, 10], [0, 18]], ink: RED }] },
});

/* -------------------------------------------------------------- the clothes */
const TOP: Point[] = [[-40, -6, 1], [-88, 12], [-119, 56], [-106, 170], [-112, 300, 1], [0, 307], [110, 300, 1], [104, 170], [119, 58], [88, 12], [40, -6, 1], [22, 24], [0, 32], [-22, 24]];
/** No `hem` where it carries on into a skirt. */
const top = (ink: string, slip: string, inks: readonly string[], seed: number, extra: Partial<Cut> = {}, hem = 7): Cut => ({
  shape: TOP, ink, under: slip, slip: [-10, hem], rough: 10,
  ticks: [...down(-66, 66, 214, inks, seed, -6, 38, 26, 7), ...down(-6, 76, 204, inks, seed + 1, 0, 38, 26, 7), ...down(60, 62, 214, inks, seed + 2, 6, 38, 26, 7)], ...extra,
});
/* A sleeve to the elbow has a hem there; one to the wrist is round at it. */
const SHORT: Point[] = [[-32, -14], [-38, 46], [-35, 128, 1], [0, 133], [35, 127, 1], [38, 46], [32, -14], [0, -34]];
const LONG: Point[] = [[-32, -14], [-37, 50], [-31, 124], [-21, 158], [0, 167], [21, 158], [31, 124], [37, 50], [32, -14], [0, -34]];
const LOWER: Point[] = [[0, -28], [-20, -20], [-28, 2], [-26, 56], [-19, 130, 1], [19, 130, 1], [26, 56], [28, 2], [20, -20]];
const arm = (i: number, cloth: readonly [ink: string, slip: string, inks: readonly string[]], bare?: readonly [ink: string, slip: string, line: string]) => {
  const [ink, slip, inks] = cloth;
  Object.assign(cuts, {
    [`p${i}arm`]: { shape: bare ? SHORT : LONG, ink, under: slip, slip: [-7, 4], rough: 7, ticks: down(0, 8, 116, inks, i * 40 + 5, 0, 34, 24, 6) },
    [`p${i}lower`]: bare
      ? { shape: LOWER, ink: bare[0], under: bare[1], slip: [-6, 2], rough: 6, ticks: down(2, 26, 70, [bare[2]], i * 40 + 7, 0, 34, 16, 4.5) }
      : { shape: LOWER, ink, under: slip, slip: [-6, 5], rough: 6, ticks: [...down(0, 14, 80, inks, i * 40 + 7, 0, 32, 22, 6), mark(0, 118, 0.03, 38, 6, inks[0])] },
  });
};
const leg = (i: number, upper: readonly [ink: string, slip: string, inks: readonly string[]], lower = upper, shoe: readonly [ink: string, slip: string] = [RED, PLUM]) => Object.assign(cuts, {
  [`p${i}thigh`]: { shape: [[-46, -16], [-49, 60], [-41, 138], [-24, 164], [0, 170], [24, 164], [40, 138], [46, 60], [44, -16]], ink: upper[0], under: upper[1], slip: [-8, 0], rough: 8, ticks: down(-4, 12, 124, upper[2], i * 40 + 11, 0, 36, 26, 6) },
  [`p${i}shin`]: { shape: [[0, -28], [-26, -20], [-39, 4], [-36, 60], [-31, 124, 1], [31, 124, 1], [35, 60], [38, 4], [26, -20]], ink: lower[0], under: lower[1], slip: [-7, 5], rough: 8, ticks: down(-2, 12, 100, lower[2], i * 40 + 13, 0, 36, 24, 6) },
  [`p${i}foot`]: { shape: [[-34, -18, 1], [-39, 20], [-36, 48, 1], [80, 48, 1], [74, 20], [34, 0], [26, -18, 1]], ink: shoe[0], under: shoe[1], slip: [-5, 6], rough: 8, ticks: [mark(24, 22, 0.3, 26, 6, STRAW), mark(22, 41, 0, 84, 5, shoe[1])] },
});
const SKIRT: Point[] = [[-94, -40, 1], [-116, 80], [-164, 236, 1], [-86, 252], [0, 244], [86, 254], [164, 236, 1], [116, 80], [94, -40, 1]];
const skirt = (ink: string, slip: string, inks: readonly string[], seed: number, extra: Partial<Cut> = {}): Cut => ({
  shape: SKIRT, ink, under: slip, slip: [-9, 8], rough: 10,
  ticks: [...down(-54, 10, 210, inks, seed, -56), ...down(0, 16, 210, inks, seed + 1), ...down(54, 10, 210, inks, seed + 2, 56)], ...extra,
});

/* An elder. Silver curls, and a shirt that is the Aboriginal flag. */
skin(0, BARK, RED, BROWN, { dots: [...cheeks(BROWN), { x: -90, y: -62, r: 9, ink: GOLD }, { x: 91, y: -62, r: 9, ink: GOLD }] });
look(0, CREAM, CREAM);
arm(0, [PLUM, PERI, [VIOLET, PERI]], [BARK, RED, BROWN]);
leg(0, [TEAL, MINT, [MINT]], undefined, [BROWN, STRAW]);
Object.assign(cuts, {
  p0back: { shape: curls(0, -112, 112, 106, 11, 21), ink: CREAM, under: PERI, slip: [-8, 7], rough: 8, ticks: scatter([PERI, STRAW], 22, 96, 24) },
  p0fore: { shape: fringe(5, -120, -158, 9), ink: CREAM, under: PERI, slip: [-4, -7], rough: 7, ticks: ticks([[-70, -146], [-30, -186], [30, -188], [70, -148]], [PERI, STRAW], 23, { gap: 22, long: 18, wide: 6 }) },
  p0top: top(PLUM, PERI, [VIOLET, PERI], 24, {
    inlays: [{ shape: [[-124, 158, 1], [120, 154, 1], [128, 322, 1], [-128, 322, 1]], ink: RED }],
    ticks: [...down(-66, 60, 80, [VIOLET, PERI], 24, -4), ...down(62, 58, 80, [VIOLET, PERI], 25, 4), ...down(-72, 196, 90, [ORANGE, GOLD], 26, -2), ...down(68, 194, 90, [ORANGE, GOLD], 27, 2)],
    dots: [{ x: -1, y: 157, r: 47, ink: GOLD }],
  }),
  p0skirt: skirt(TEAL, MINT, [MINT, STRAW, MINT], 28),
});
/* A stockman under a wide straw hat. */
skin(1, BROWN, PLUM, BARK, { inlays: [{ shape: [[-80, -84], [-58, -66], [-28, -60], [0, -66], [28, -60], [58, -66], [80, -84], [76, -34], [36, 6], [0, 14], [-40, 4], [-76, -36]], ink: PLUM }] });
look(1, PLUM, CREAM);
arm(1, [TEAL, MINT, [MINT, STRAW]], [BROWN, PLUM, BARK]);
leg(1, [PERI, PLUM, [VIOLET, CREAM]], undefined, [RED, PLUM]);
Object.assign(cuts, {
  p1fore: { shape: [[-172, -130, 1], [-120, -150], [-78, -156], [-70, -230], [-34, -254], [4, -238], [42, -254], [76, -228], [82, -156], [126, -152], [176, -136, 1], [120, -122], [0, -128], [-116, -118]], ink: STRAW, under: RED, slip: [-4, 8], rough: 8, inlays: [{ shape: [[-80, -174, 1], [0, -168], [84, -176, 1], [84, -151, 1], [0, -144], [-82, -150, 1]], ink: PLUM }], ticks: [...ticks([[-140, -136], [0, -138], [140, -140]], [GOLD, ORANGE], 31, { gap: 32, long: 24, wide: 6, stray: 3 }), ...ticks([[-44, -212], [46, -212]], [GOLD, ORANGE], 32, { gap: 26, long: 20, wide: 6 })] },
  p1top: top(TEAL, MINT, [MINT, STRAW], 33, {
    inlays: [{ shape: [[-40, -6, 1], [-22, 24], [0, 34], [-30, 64, 1], [-62, 10, 1]], ink: MINT }, { shape: [[40, -6, 1], [22, 24], [0, 34], [30, 64, 1], [62, 10, 1]], ink: MINT }, { shape: [[34, 106, 1], [84, 104, 1], [86, 152, 1], [36, 156, 1]], ink: MINT }],
    dots: [92, 150, 208, 266].map((y) => ({ x: 1, y, r: 6, ink: CREAM })),
  }),
});
/* A woman in a mint hijab and a long violet dress. */
skin(2, TAN, BARK, BARK, { shape: [[0, -6], [-38, -20], [-62, -54], [-70, -100], [-54, -148], [0, -168], [54, -148], [70, -100], [62, -54], [38, -20]], slip: [0, 5], dots: cheeks(ORANGE) });
look(2, BARK, RED);
arm(2, [VIOLET, PLUM, [PERI, GOLD]]);
leg(2, [VIOLET, PLUM, [PERI]], undefined, [MINT, PLUM]);
Object.assign(cuts, {
  /* Wrapped under the chin and over the shoulder. */
  p2back: {
    shape: [[-90, -86], [-86, -158], [-44, -206], [10, -214], [66, -194], [94, -138], [92, -70], [84, -14], [112, 40], [92, 86, 1], [30, 100], [-26, 122, 1], [-104, 62], [-90, -6]], ink: MINT, under: PLUM, slip: [-8, 7], rough: 8,
    inlays: [{ shape: [[-88, -36], [-40, 14], [30, 26], [90, -18], [98, 6], [40, 52], [-44, 40], [-96, -4]], ink: TEAL }],
    ticks: [...ticks([[-76, -110], [-44, -178], [16, -192], [72, -148]], [TEAL, CREAM], 43, { gap: 26, long: 20, wide: 6 }), ...ticks([[-70, 50], [0, 78], [76, 60]], [TEAL, CREAM], 42, { gap: 26, long: 22, wide: 6 })],
  },
  p2top: top(VIOLET, PLUM, [PERI, GOLD], 44, {}, -8),
  p2skirt: skirt(VIOLET, PLUM, [PERI, GOLD, PERI], 48, { inlays: [{ shape: [[-158, 206, 1], [0, 214], [158, 208, 1], [166, 244, 1], [0, 256], [-166, 244, 1]], ink: GOLD }] }),
});
/* Long red hair, a gold jumper, and a chair. */
skin(3, PEACH, ORANGE, RED, { dots: [...cheeks(ORANGE), { x: -30, y: -72, r: 3, ink: ORANGE }, { x: 28, y: -74, r: 3, ink: ORANGE }, { x: -20, y: -64, r: 3, ink: ORANGE }, { x: 20, y: -64, r: 3, ink: ORANGE }] });
look(3, RED, RED);
arm(3, [GOLD, RED, [CREAM, RED]]);
const round = (r: number, points: number): Point[] => Array.from({ length: points }, (_, i): Point => [Math.cos((i / points) * TAU) * r, Math.sin((i / points) * TAU) * r]);
Object.assign(cuts, {
  p3back: { shape: [[-100, -100], [-84, -184], [-20, -224], [54, -212], [102, -150], [114, -40], [132, 70], [98, 112, 1], [0, 80], [-100, 116, 1], [-132, 60], [-114, -30]], ink: ORANGE, under: RED, slip: [-9, 6], rough: 8, ticks: [...down(-100, -70, 160, [RED, STRAW], 51, -8), ...down(100, -70, 160, [RED, STRAW], 52, 12)] },
  /* Parted at one side, and long enough to come over the shoulder. */
  p3fore: {
    shape: [[26, -170, 1], [-20, -150], [-62, -112], [-80, -60], [-84, 0], [-74, 66], [-92, 122, 1], [-122, 70], [-118, -20], [-102, -120], [-62, -192], [6, -216], [64, -196], [98, -140], [110, -50], [120, 40], [102, 104, 1], [80, 50], [84, -20], [78, -96], [56, -146]], ink: ORANGE, under: RED, slip: [-4, -7], rough: 8,
    ticks: [...ticks([[8, -186], [-50, -150], [-90, -80], [-100, 40]], [RED, STRAW], 53, { gap: 24, long: 24, wide: 6 }), ...ticks([[40, -180], [82, -130], [92, -50]], [RED, STRAW], 56, { gap: 24, long: 22, wide: 6 })],
  },
  p3top: top(GOLD, RED, [CREAM, RED, STRAW], 54, { shape: TOP.map(([x, y, corner]): Point => (corner ? [x, Math.min(y, 236), corner] : [x, Math.min(y, 240)])), inlays: [{ shape: [[-120, 96, 1], [120, 92, 1], [120, 122, 1], [-120, 126, 1]], ink: CREAM }, { shape: [[-120, 146, 1], [120, 142, 1], [120, 172, 1], [-120, 176, 1]], ink: RED }] }),
  /* The chair, from the front: a back with two handles, a seat, a plate. */
  p3rest: { shape: [[-102, -110], [0, -122], [102, -110], [112, 60, 1], [-112, 60, 1]], ink: PLUM, under: PERI, slip: [-6, -7], rough: 8, ticks: [...down(-94, -80, 120, [VIOLET, PERI], 57), ...down(94, -80, 120, [VIOLET, PERI], 58)] },
  p3lap: {
    shape: [[-100, -34], [-108, 16], [-86, 56], [-74, 66], [-68, 200, 1], [-14, 200, 1], [-10, 70], [10, 70], [14, 200, 1], [68, 200, 1], [74, 66], [86, 56], [108, 16], [100, -34], [0, -44]], ink: TEAL, under: MINT, slip: [-8, 4], rough: 8,
    inlays: [{ shape: [[-100, 6], [-56, -14], [-10, 8], [-14, 50], [-56, 64], [-96, 44]], ink: MINT }, { shape: [[100, 6], [56, -14], [10, 8], [14, 50], [56, 64], [96, 44]], ink: MINT }],
    ticks: [...ticks([[-84, 24], [-56, 6], [-22, 26]], [TEAL, STRAW], 59, { gap: 24, long: 20, wide: 6 }), ...ticks([[24, 26], [56, 6], [84, 24]], [TEAL, STRAW], 60, { gap: 24, long: 20, wide: 6 }), ...down(-42, 86, 96, [MINT, STRAW], 61), ...down(42, 86, 96, [MINT, STRAW], 62)],
  },
  p3plate: { shape: [[-92, -8, 1], [92, -8, 1], [84, 10, 1], [-84, 10, 1]], ink: PLUM, under: PERI, slip: [0, 6], rough: 6 },
  p3wheel: {
    shape: round(142, 20), ink: MINT, under: PLUM, slip: [-8, 6], rough: 8, inlays: [{ shape: round(108, 18), ink: PLUM }],
    ticks: Array.from({ length: 10 }, (_, i) => mark(Math.cos((i / 10) * TAU) * 62, Math.sin((i / 10) * TAU) * 62, (i / 10) * TAU, 84, 9, STRAW)), dots: [{ x: 0, y: 0, r: 20, ink: GOLD }],
  },
  p3foot: { shape: [[-34, -18, 1], [-39, 20], [-36, 48, 1], [80, 48, 1], [74, 20], [34, 0], [26, -18, 1]], ink: RED, under: PLUM, slip: [-5, 6], rough: 8, ticks: [mark(24, 22, 0.3, 26, 6, STRAW)] },
});
/* A child: two puffs of hair, a striped tee, mint shorts. */
skin(4, BROWN, RED, BARK, { dots: cheeks(RED) });
look(4, PLUM, CREAM);
arm(4, [ORANGE, RED, [STRAW, CREAM]], [BROWN, RED, BARK]);
leg(4, [MINT, TEAL, [TEAL, CREAM]], [BROWN, RED, [BARK]], [GOLD, RED]);
Object.assign(cuts, {
  p4back: { shape: curls(0, 0, 64, 62, 8, 61, 0.16), ink: PLUM, under: VIOLET, slip: [-7, 6], rough: 8, ticks: scatter([VIOLET, PERI], 62, 48, 12, 0, 0) },
  p4fore: { shape: [[-82, -98, 1], [-90, -146], [-58, -194], [0, -210], [58, -194], [90, -146], [82, -98, 1], [60, -138], [6, -164, 1], [2, -200, 1], [-4, -164, 1], [-60, -138]], ink: PLUM, under: VIOLET, slip: [-3, -7], rough: 7, ticks: [...ticks([[-72, -126], [-50, -172], [-16, -190]], [VIOLET, PERI], 63, { gap: 20, long: 18, wide: 6 }), ...ticks([[72, -126], [50, -172], [16, -190]], [VIOLET, PERI], 65, { gap: 20, long: 18, wide: 6 })], dots: [{ x: -66, y: -176, r: 13, ink: GOLD }, { x: 68, y: -174, r: 13, ink: GOLD }] },
  p4top: top(ORANGE, RED, [STRAW, CREAM], 64, { inlays: [{ shape: [[-122, 112, 1], [120, 106, 1], [120, 150, 1], [-122, 156, 1]], ink: STRAW }, { shape: [[-122, 200, 1], [120, 194, 1], [120, 238, 1], [-122, 244, 1]], ink: STRAW }] }),
});
/* A grandfather: a flat cap, glasses, a white moustache, a red cardigan. */
skin(5, PEACH, RED, RED, {
  inlays: [{ shape: [[-84, -146], [-62, -138], [-66, -96], [-90, -84], [-98, -110]], ink: CREAM }, { shape: [[84, -146], [62, -138], [66, -96], [90, -84], [98, -110]], ink: CREAM }],
  dots: [...cheeks(ORANGE), ...[-33, 34].flatMap((x) => [{ x, y: -98, r: 27, ink: TEAL }, { x, y: -98, r: 21, ink: PEACH }]), { x: 0, y: -102, r: 7, ink: TEAL }],
});
look(5, CREAM, RED);
arm(5, [RED, PLUM, [ORANGE, STRAW]]);
leg(5, [TEAL, MINT, [MINT, STRAW]], undefined, [BARK, STRAW]);
Object.assign(cuts, {
  p5fore: { shape: [[-94, -136, 1], [-98, -172], [-62, -214], [0, -226], [62, -212], [98, -168], [104, -132, 1], [60, -150], [0, -158], [-60, -152]], ink: PERI, under: PLUM, slip: [-5, 7], rough: 8, inlays: [{ shape: [[-96, -140, 1], [-60, -156], [0, -162], [60, -154], [106, -134, 1], [110, -122, 1], [58, -134], [0, -142], [-58, -138], [-96, -126, 1]], ink: VIOLET }], ticks: ticks([[-76, -174], [0, -204], [78, -172]], [CREAM, PLUM], 73, { gap: 24, long: 24, wide: 6, lean: 0.8 }) },
  p5tache: { shape: [[-54, 8], [-34, -9], [-8, -7], [0, -2, 1], [8, -7], [34, -9], [55, 7], [30, 12], [0, 7], [-30, 13]], ink: CREAM, under: PERI, slip: [-2, 5], rough: 6 },
  p5top: top(RED, PLUM, [ORANGE, STRAW], 74, { inlays: [{ shape: [[-40, -6, 1], [-22, 24], [0, 32], [22, 24], [40, -6, 1], [22, 150], [18, 310, 1], [-16, 310, 1], [-20, 150]], ink: CREAM }], dots: [{ x: 38, y: 176, r: 8, ink: GOLD }, { x: 36, y: 226, r: 8, ink: GOLD }, { x: 36, y: 276, r: 8, ink: GOLD }] }),
});
/* A gold turban, a dark beard, a cream kurta. */
skin(6, BROWN, PLUM, BARK, { inlays: [{ shape: [[-88, -112], [-70, -78], [-34, -62], [0, -68], [34, -62], [70, -78], [88, -112], [88, -30], [48, 32], [0, 52], [-50, 32], [-90, -30]], ink: PLUM }], ticks: [...down(-46, -28, 50, [VIOLET], 81, 6), ...down(46, -28, 50, [VIOLET], 82, -6), ...down(0, 6, 34, [VIOLET], 80)] });
look(6, PLUM, CREAM);
arm(6, [CREAM, PERI, [PERI, STRAW]]);
leg(6, [CREAM, PERI, [PERI, STRAW]], undefined, [ORANGE, PLUM]);
Object.assign(cuts, {
  p6fore: { shape: [[-96, -118, 1], [-110, -172], [-78, -232], [-8, -260], [66, -242], [110, -180], [97, -116, 1], [46, -146], [4, -172, 1], [-44, -144]], ink: GOLD, under: RED, slip: [-6, -8], rough: 8, ticks: [...[0, 1, 2].flatMap((k) => [...ticks([[-92 - k * 3, -140 - k * 26], [-48, -166 - k * 24], [2 - k * 6, -186 - k * 21]], [RED, ORANGE, CREAM], 83 + k, { gap: 27, long: 27, wide: 6, stray: 2 }), ...ticks([[92 + k * 3, -140 - k * 26], [50, -166 - k * 24], [14 + k * 6, -184 - k * 19]], [RED, ORANGE, CREAM], 86 + k, { gap: 27, long: 27, wide: 6, stray: 2 })])] },
  p6top: top(CREAM, PERI, [PERI, STRAW], 85, { inlays: [{ shape: [[-40, -6, 1], [-22, 24], [0, 32], [22, 24], [40, -6, 1], [16, 60], [14, 150, 1], [-14, 150, 1], [-16, 60]], ink: GOLD }], dots: [72, 100, 128].map((y) => ({ x: 0, y, r: 5, ink: RED })) }, -8),
  p6skirt: { shape: [[-108, -40, 1], [-116, 40], [-122, 112, 1], [0, 120], [122, 112, 1], [116, 40], [108, -40, 1]], ink: CREAM, under: PERI, slip: [-9, 7], rough: 8, ticks: [...down(-70, -10, 100, [PERI, STRAW], 87, -4), ...down(70, -10, 100, [PERI, STRAW], 88, 4)] },
});
/* A big afro, a mint dress, and a running blade. */
skin(7, BARK, RED, BROWN, { dots: [...cheeks(BROWN), { x: -91, y: -52, r: 13, ink: GOLD }, { x: 92, y: -52, r: 13, ink: GOLD }] });
look(7, PLUM, CREAM);
arm(7, [MINT, PLUM, [CREAM, TEAL]], [BARK, RED, BROWN]);
leg(7, [BARK, RED, [BROWN]], undefined, [ORANGE, PLUM]);
Object.assign(cuts, {
  p7back: { shape: curls(0, -130, 142, 130, 17, 91, 0.09), ink: PLUM, under: VIOLET, slip: [-9, -6], rough: 8, ticks: scatter([VIOLET, PERI, RED], 92, 126, 40, 0, -132) },
  p7fore: { shape: fringe(5, -118, -156, 9), ink: PLUM, under: VIOLET, slip: [0, 0], rough: 7, ticks: ticks([[-66, -150], [-30, -186], [30, -188], [66, -150]], [VIOLET, PERI, RED], 93, { gap: 22, long: 18, wide: 6 }) },
  p7top: top(MINT, PLUM, [CREAM, TEAL], 94, {}, -8),
  p7skirt: { ...skirt(MINT, PLUM, [CREAM, TEAL, CREAM], 100), shape: [[-98, -40, 1], [-122, 50], [-156, 136, 1], [0, 152], [156, 136, 1], [122, 50], [98, -40, 1]], ticks: [...down(-60, 4, 110, [CREAM, TEAL], 95, -30), ...down(0, 8, 120, [CREAM, TEAL], 96), ...down(60, 4, 110, [CREAM, TEAL], 97, 30)] },
  /* A cup below the knee, and one long spring to the ground. */
  p7blade: {
    shape: [[-34, -26], [-38, 10], [-28, 52, 1], [-12, 54], [-34, 96], [-26, 146], [12, 176], [62, 182, 1], [82, 176, 1], [80, 164, 1], [34, 156], [2, 136], [-6, 98], [14, 56], [28, 52, 1], [38, 10], [34, -26], [0, -32]], ink: PERI, under: PLUM, slip: [-6, 4], rough: 6,
    inlays: [{ shape: [[-44, -34, 1], [44, -34, 1], [40, 30], [28, 56, 1], [-28, 56, 1], [-40, 30]], ink: RED }], ticks: [mark(-14, 8, 1.6, 34, 6, GOLD), mark(12, 6, 1.55, 30, 6, STRAW), mark(-20, 112, 1.5, 30, 5, CREAM), mark(4, 158, 0.6, 26, 5, CREAM)],
  },
});
/* A sharp black bob, and dungarees. */
skin(8, SAND, RED, RED, { dots: cheeks(ORANGE) });
look(8, PLUM, RED);
arm(8, [CREAM, RED, [RED, GOLD]], [SAND, RED, RED]);
leg(8, [TEAL, MINT, [MINT, STRAW]], undefined, [RED, PLUM]);
Object.assign(cuts, {
  p8back: { shape: [[-100, -90], [-88, -178], [-30, -218], [40, -216], [94, -170], [104, -86], [108, -4, 1], [60, 2], [0, -4], [-60, 4], [-108, -2, 1]], ink: PLUM, under: PERI, slip: [-9, 5], rough: 8, ticks: [...down(-92, -100, 84, [PERI, VIOLET], 101), ...down(92, -100, 84, [PERI, VIOLET], 102)] },
  p8fore: { shape: [[-88, -80, 1], [-94, -150], [-56, -200], [4, -214], [64, -196], [94, -144], [90, -78, 1], [74, -122, 1], [30, -118], [-26, -122], [-70, -124, 1]], ink: PLUM, under: PERI, slip: [-3, -8], rough: 7, ticks: ticks([[-62, -154], [0, -168], [66, -154]], [PERI, VIOLET], 103, { gap: 20, long: 26, wide: 6, lean: 1.5, stray: 3 }) },
  p8top: top(CREAM, RED, [RED, RED, GOLD], 104, { inlays: [{ shape: [[-72, 112, 1], [72, 108, 1], [106, 200], [118, 316, 1], [-118, 316, 1], [-106, 200]], ink: TEAL }, { shape: [[-74, 6, 1], [-46, -4, 1], [-38, 126, 1], [-66, 126, 1]], ink: TEAL }, { shape: [[46, -4, 1], [74, 6, 1], [68, 124, 1], [40, 124, 1]], ink: TEAL }, { shape: [[-34, 146, 1], [34, 144, 1], [30, 196], [0, 206], [-30, 198]], ink: MINT }], dots: [{ x: -52, y: 126, r: 9, ink: GOLD }, { x: 54, y: 124, r: 9, ink: GOLD }], ticks: [...down(-78, 214, 80, [MINT, STRAW], 104, -6), ...down(78, 212, 80, [MINT, STRAW], 105, 6)] }, -8),
});
/* The doctor. Silver hair in a knot, a cream coat open over violet, and a
   stethoscope that ends in a blossom. One of everybody, and never bigger. */
skin(9, BROWN, BARK, BARK, { dots: cheeks(ORANGE) });
look(9, PLUM, CREAM);
arm(9, [CREAM, PERI, [PERI, STRAW]]);
leg(9, [ORANGE, RED, [GOLD, STRAW]], undefined, [RED, PLUM]);
Object.assign(cuts, {
  p9back: { shape: [[-90, -110], [-82, -176], [-36, -212], [-38, -246], [-6, -280], [40, -266], [48, -216], [88, -178], [94, -108], [70, -60], [-66, -58]], ink: BARK, under: GOLD, slip: [-7, -5], rough: 8, ticks: [...ticks([[-28, -232], [-10, -262], [24, -264], [40, -234]], [BROWN, PERI], 112, { gap: 16, long: 20, wide: 6 }), ...down(-82, -104, 36, [PERI], 111)] },
  p9fore: { shape: [[-84, -92, 1], [-94, -146], [-58, -196], [4, -212], [64, -194], [94, -140], [86, -90, 1], [70, -128], [22, -168, 1], [-30, -146], [-66, -122]], ink: BARK, under: GOLD, slip: [-3, -7], rough: 7, inlays: [{ shape: [[24, -204, 1], [40, -206, 1], [76, -166], [90, -112, 1], [78, -116, 1], [58, -156]], ink: PERI }], ticks: [...ticks([[14, -186], [-36, -172], [-78, -122]], [BROWN, PERI, BROWN], 113, { gap: 20, long: 26, wide: 6 }), ...ticks([[10, -200], [-40, -190], [-80, -150]], [BROWN], 115, { gap: 24, long: 24, wide: 6 }), ...ticks([[34, -188], [66, -164], [80, -124]], [CREAM], 114, { gap: 24, long: 20, wide: 5 })] },
  p9top: top(CREAM, PERI, [PERI, STRAW], 114, {
    inlays: [
      { shape: [[-40, -6, 1], [-22, 24], [0, 32], [22, 24], [40, -6, 1], [34, 150], [32, 316, 1], [-30, 316, 1], [-32, 150]], ink: VIOLET },
      { shape: [[-40, -6, 1], [-68, 4, 1], [-72, 60, 1], [-34, 134, 1], [-32, 60]], ink: STRAW }, { shape: [[40, -6, 1], [68, 4, 1], [72, 60, 1], [34, 134, 1], [34, 60]], ink: STRAW },
      { shape: strip([[-46, -6], [-44, 60], [-26, 118], [2, 138], [30, 118], [46, 60], [48, -6]], 11), ink: RED },
    ],
  }, -8),
  p9skirt: { shape: [[-108, -40, 1], [-30, -40, 1], [-30, 110, 1], [-44, 170, 1], [-132, 164, 1], [-122, 60]], ink: CREAM, under: PERI, slip: [-9, 7], rough: 8, inlays: [{ shape: [[108, -40, 1], [32, -40, 1], [34, 112, 1], [48, 172, 1], [134, 162, 1], [122, 60]], ink: CREAM }], ticks: [...down(-82, -4, 150, [PERI, STRAW], 119, -10), ...down(84, -4, 150, [PERI, STRAW], 120, 10)] },
  /* Sitting on the ground, legs crossed. */
  p9cross: {
    shape: [[-92, -70, 1], [92, -70, 1], [150, -26], [208, 26], [206, 64], [150, 80], [60, 66], [0, 78], [-70, 68], [-150, 82], [-206, 66], [-208, 26], [-150, -28]], ink: ORANGE, under: PLUM, slip: [-9, 7], rough: 8,
    inlays: [{ shape: [[-216, 40], [-176, 30], [-128, 52], [-130, 78], [-216, 82, 1]], ink: RED }, { shape: [[216, 40], [176, 30], [128, 52], [130, 78], [216, 82, 1]], ink: RED }],
    ticks: [...ticks([[-130, -20], [-40, 26], [90, 58]], [GOLD, STRAW], 121, { gap: 32, long: 26, wide: 7 }), ...ticks([[130, -20], [70, 4]], [GOLD, STRAW], 122, { gap: 30, long: 24, wide: 7 }), ...ticks([[-20, 40], [20, 16]], [RED], 123, { gap: 22, long: 24, wide: 7 })],
  },
  cord: { shape: [[-22, -5, 1], [22, -5, 1], [22, 5, 1], [-22, 5, 1]], ink: RED, under: PLUM, slip: [2, 3], rough: 6 },
  /* What everyone else is holding. */
  clip: { shape: [[-66, -92, 1], [64, -96, 1], [70, 88, 1], [-62, 94, 1]], ink: BROWN, under: PLUM, slip: [-7, 7], rough: 8, inlays: [{ shape: [[-52, -72, 1], [52, -76, 1], [56, 76, 1], [-48, 80, 1]], ink: CREAM }, { shape: [[-24, -106, 1], [24, -108, 1], [26, -78, 1], [-22, -76, 1]], ink: PERI }], ticks: [-44, -18, 8, 34, 58].flatMap((y, i) => ticks([[-38, y], [40 - (i % 2) * 24, y - 2]], [TEAL, RED], 124 + i, { gap: 26, long: 20, wide: 5, stray: 1 })) },
});
/** The nine, and the doctor. */
export const PEOPLE = 9;
export const DOCTOR = 9;

/* -------------------------------------------------------- how they are held */
/** An arm: how far it is lifted, how far the elbow and then the wrist bend,
 *  and whether the hand is closed. Radians; 0 is hanging straight down. */
export type Arm = readonly [lift: number, crook: number, wrist?: number, closed?: boolean];
/** How someone holds themselves. */
export interface Stance {
  /** Both arms, unless `left` or `right` says otherwise. */
  arms: number;
  bend: number;
  left?: Arm;
  right?: Arm;
  nod?: number;
  step?: number;
  /** How far the knees have given, in units, and how far the back has. */
  squat?: number;
  lean?: number;
  /** The face: where it looks, how shut the eyes are, -1 sad to 1 happy, how
   *  hard it is (0 to 1), and how open the mouth is. */
  look?: readonly [number, number];
  shut?: number;
  mood?: number;
  strain?: number;
  voice?: number;
}
type Held = Pick<Stance, "squat" | "lean">;
/** Everything above the hip, from where it stands when it is up straight. */
const trunk = ({ squat = 0, lean = 0 }: Held, seat = 0): Place => under(place(0, HIP + squat + seat, lean), place(0, -HIP));
const seatOf = (who: number) => (who === 3 ? CHAIR : 0);
/** Two bones to a point, `x` out from the body and `y` down. */
const fold = (x: number, y: number, a: number, b: number, way: 1 | -1): readonly [number, number] => {
  const far = clamp(Math.hypot(x, y), Math.abs(a - b) + 1, a + b - 0.5);
  const crook = way * Math.acos(clamp((far * far - a * a - b * b) / (2 * a * b), -1, 1));
  return [Math.atan2(x, y) - Math.atan2(b * Math.sin(crook), a + b * Math.cos(crook)), crook];
};
/** The arm that puts a hand on x,y. From their feet. `way` is which side of
 *  the line the elbow goes: for it to be out, -1 with the hand low and 1 with
 *  the hand above the shoulder. */
export function reach(side: 1 | -1, [x, y]: readonly [number, number], held: Held = {}, { who = 0, way = -1 as 1 | -1, wrist = 0, closed = true } = {}): Arm {
  const { squat = 0, lean = 0 } = held;
  const [px, py] = [x, y - (HIP + squat + seatOf(who))];
  const [c, s] = [Math.cos(-lean), Math.sin(-lean)];
  const [ux, uy] = [c * px - s * py, s * px + c * py + HIP];
  return [...fold((ux - side * SHOULDER[0]) * side, uy - SHOULDER[1], UPPER, FORE, way), wrist, closed];
}
/** Where a hand is, from their feet, for something to be held in it. */
export const grip = (side: 1 | -1, [lift, crook]: Arm, held: Held = {}, who = 0): Place =>
  under(trunk(held, seatOf(who)), under(under(place(side * SHOULDER[0], SHOULDER[1], 0, side, 1), place(0, 0, -lift)), under(place(0, UPPER, -crook), place(0, FORE))));

const headOf = (i: number, { nod = 0, look: [lx, ly] = [0, 0], shut = 0, mood = 0.8, strain = 0, voice = 0 }: Stance): Bit[] => {
  const bits: Bit[] = [];
  const add = (name: string, at: Place = place(0, 0)) => { if (cuts[name]) bits.push({ name, at }); };
  if (i === 4) { add("p4back", place(-92, -186)); add("p4back", place(94, -182, 0.8)); } else add(`p${i}back`);
  add(`p${i}head`);
  const [across, up] = [clamp(lx, -1, 1) * 5, clamp(ly, -1, 1) * 4];
  const lids = clamp(0.1 + shut * 0.9 + strain * 0.42);
  for (const side of [-1, 1] as const) {
    const x = side * 33 + 0.5 + across * 0.5;
    if (lids > 0.84) add("plash", place(x, -96));
    else { add("pwhite", place(x, -98 + up * 0.3, 0, 1, 1 - lids)); add("ppupil", place(x + across, -98 + up * 1.4 * (1 - lids), 0, 1, 1 - lids * 0.75)); }
    /* Up in the middle when it is sad; down in the middle when it is hard. */
    const slant = Math.max(0, -mood) * 0.44 * (1 - strain) - strain * 0.4;
    add(`p${i}brow`, place(side * 34 + across * 0.5, -130 + strain * 9 + shut * 4 - Math.max(0, mood - 0.8) * 10, side * slant, side, 1));
  }
  add(`p${i}nose`, place(1 + across * 0.9, -72 + up * 0.6));
  const lip = i === 1 || i === 6 ? -34 : -38;
  if (strain > 0.45) add("pgrit", place(across * 0.7, lip + 2, 0, 0.92, clamp(strain * 1.1)));
  else if (voice > 0.12) add("pvoice", place(across * 0.7, lip, 0, 0.8 + voice * 0.15, voice));
  else add(`p${i}mouth`, place(across * 0.7, lip + (mood < 0 ? 6 : 0), 0, 1, Math.abs(mood) < 0.2 ? 0.2 : mood));
  if (i === 5) add("p5tache", place(across * 0.8, -54));
  add(`p${i}fore`);
  return hang(place(0, NECK + strain * 26, nod), bits);
};
const armOf = (i: number, side: 1 | -1, [lift, crook, wrist = 0, closed]: Arm): Bit[] => {
  const upper = under(place(side * SHOULDER[0], SHOULDER[1], 0, side, 1), place(0, 0, -lift));
  const lower = under(upper, place(0, UPPER, -crook));
  return [{ name: `p${i}${closed ? "fist" : "hand"}`, at: under(lower, place(0, WRIST, -wrist)) }, { name: `p${i}lower`, at: lower }, { name: `p${i}arm`, at: upper }];
};
const legsOf = (i: number, { step = 0, squat = 0 }: Stance): Bit[] => {
  if (i === 3) return [
    { name: "p3rest", at: place(0, -300) },
    ...([-1, 1] as const).map((side): Bit => ({ name: "p3wheel", at: under(place(side * 138, -146, side * 0.05, 0.5, 1), place(0, 0, step * side)) })),
    { name: "p3plate", at: place(0, -26) },
  ];
  const bits = ([-1, 1] as const).flatMap((side): Bit[] => {
    const hip = place(side * 50, HIP + squat, 0, side, 1);
    /* Up straight they swing from the hip. Under a weight the feet stay put
       and the knees go out. */
    const blade = i === 7 && side === 1;
    const lower = blade ? 172 : SHIN;
    const [lift, crook] = squat > 0.5 ? fold(8 + squat * 0.22 + step * side * 60, THIGH + lower - squat, THIGH, lower, -1) : [step * -side * 0.4 + 0.03, 0];
    const thigh = under(hip, place(0, 0, -lift));
    const shin = under(thigh, place(0, THIGH, -crook));
    const foot = under(shin, place(0, SHIN, squat > 0.5 ? lift + crook : 0));
    return blade ? [{ name: "p7thigh", at: thigh }, { name: "p7blade", at: shin }]
      : [{ name: `p${i}foot`, at: foot }, ...(squat > 0.5 ? [{ name: `p${i}thigh`, at: thigh }, { name: `p${i}shin`, at: shin }] : [{ name: `p${i}shin`, at: shin }, { name: `p${i}thigh`, at: thigh }])];
  });
  if (cuts[`p${i}skirt`]) bits.push({ name: `p${i}skirt`, at: place(0, HIP + squat, 0, 1 + squat / 420, 1 - squat / 340) });
  return bits;
};

/** One person. */
export function person(who: number, stance: Stance): Bit[] {
  const { arms, bend, left = [arms, bend], right = [arms, bend] } = stance;
  const upright = trunk(stance, seatOf(who));
  const [back, ...front] = headOf(who, stance);
  /* Hair goes down behind the shoulders. A hijab goes over them. */
  const over = who === 2 || who === 1 || who === 5 || who === 6;
  const legs = legsOf(who, stance);
  /* Sitting, the knees are the nearest thing. */
  const knees: Bit[] = who === 3 ? [...([-1, 1] as const).map((side): Bit => ({ name: "p3foot", at: place(side * 40, -58, 0, side * 0.72, 0.72) })), { name: "p3lap", at: place(0, -262) }] : [];
  return [
    ...(over ? [] : hang(upright, [back])), ...legs,
    ...hang(upright, [...(who === 3 ? [] : armOf(who, -1, left)), { name: `p${who}neck`, at: place(0, NECK) }, { name: `p${who}top`, at: place(0, NECK) }]), ...knees,
    ...hang(upright, [...(who === 3 ? armOf(who, -1, left) : []), ...armOf(who, 1, right), ...(over ? [back] : []), ...front]),
  ];
}

/** The doctor on the ground with her legs crossed, `down` of the way there. */
export function seated(stance: Stance, down = 1): Bit[] {
  const drop = down * 262;
  const legs = /(shin|thigh|foot|skirt)$/;
  const body = person(DOCTOR, stance);
  const standing = body.filter(({ name }) => legs.test(name)).map(({ name, at }) => ({ name, at: under(place(0, 0, 0, 1, 1 - down * 0.8), at) }));
  const upper = hang(place(0, drop), body.filter(({ name }) => !legs.test(name)));
  if (down < 0.5) return [...upper.slice(0, 1), ...standing, ...upper.slice(1)];
  return [...upper.slice(0, 1), { name: "p9cross", at: place(0, HIP + drop - 16, 0, mix(0.6, 1, down * 2 - 1), 1) }, ...upper.slice(1)];
}
/** A length of tube from one place to another, sagging. */
export function tube(from: readonly [number, number], to: readonly [number, number], sag: number, size = 1): Bit[] {
  const count = Math.max(3, Math.ceil((Math.hypot(to[0] - from[0], to[1] - from[1]) + sag * 0.8) / (36 * size)));
  const at = (v: number) => [mix(from[0], to[0], v), mix(from[1], to[1], v) + Math.sin(v * Math.PI) * sag] as const;
  return Array.from({ length: count }, (_, i): Bit => {
    const [[ax, ay], [bx, by]] = [at(i / count), at((i + 1) / count)];
    return { name: "cord", at: place((ax + bx) / 2, (ay + by) / 2, Math.atan2(by - ay, bx - ax), (Math.hypot(bx - ax, by - ay) + 8 * size) / 44, size) };
  });
}
