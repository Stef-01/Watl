/**
 * Everyone in the film: golden wattle, people, butterflies, birds, and one
 * red-tailed black cockatoo. Each is a handful of cuts and a function that
 * lays them out as a figure. See paper.ts for how a cut is made and
 * puppet.ts for how one figure becomes another.
 */
import { swing } from "./croc";
import { BARK, BROWN, CREAM, GOLD, MINT, ORANGE, PERI, PLUM, RED, STRAW, TEAL, VIOLET } from "./ink";
import { dice, ticks, type Cut, type Point, type Tick } from "./paper";
import { clamp, mix, place, under, type Bit, type Place } from "./puppet";

const TAU = Math.PI * 2;
/** Marks down a shape from x,y. */
const down = (x: number, y: number, reach: number, inks: readonly string[], seed: number, lean = 0, gap = 30, long = 22, wide = 6): Tick[] =>
  ticks([[x, y], [x + lean, y + reach]], inks, seed, { gap, long, wide, stray: 5 });
const mark = (x: number, y: number, turn: number, long: number, wide: number, ink: string): Tick => ({ x, y, turn, long, wide, ink });
export const cuts: Record<string, Cut> = {};

/* ----------------------------------------------------------- the wattle */
/** A blossom: a ragged ball, all stamens. */
const blossom = (ink: string, slip: string, inks: readonly string[], seed: number, size = 1): Cut => {
  const roll = dice(seed);
  const points = Math.round(17 * Math.sqrt(size)) * 2;
  const shape: Point[] = Array.from({ length: points }, (_, i) => {
    const reach = (i % 2 ? roll(84, 92) : roll(99, 112)) * size;
    return [Math.cos((i / points) * TAU) * reach, Math.sin((i / points) * TAU) * reach, 1];
  });
  const count = Math.round(46 * size ** 1.5);
  const rays = Array.from({ length: count }, (_, i): Tick => {
    const [turn, reach] = [i * 2.39996 + roll(-0.2, 0.2), 20 + Math.sqrt(i / count) * (88 * size - 20)];
    return mark(Math.cos(turn) * reach, Math.sin(turn) * reach, turn + roll(-0.2, 0.2), roll(12, 24), roll(4.5, 7), inks[i % inks.length]);
  });
  return { shape, ink, under: slip, slip: [9, 9], rough: 13, ticks: rays };
};
cuts.pomA = blossom(GOLD, ORANGE, [CREAM, STRAW, ORANGE, STRAW], 1);
cuts.pomB = blossom(STRAW, RED, [GOLD, CREAM, GOLD, ORANGE], 2);
cuts.pomC = blossom(GOLD, RED, [STRAW, CREAM, STRAW], 3);
/** The one the size of the sun. */
cuts.sun = blossom(GOLD, ORANGE, [STRAW, CREAM, STRAW, ORANGE, STRAW], 9, 3.4);
const LEAF: Point[] = [[0, 0, 1], [26, -52], [34, -130], [14, -214], [-14, -262, 1], [-20, -190], [-14, -96]];
cuts.leafA = { shape: LEAF, ink: TEAL, under: MINT, slip: [-8, -4], rough: 8, ticks: down(6, -210, 180, [MINT, MINT, STRAW], 4, 4, 34, 24, 5) };
cuts.leafB = { shape: LEAF, ink: MINT, under: TEAL, slip: [8, 5], rough: 8, ticks: down(6, -210, 180, [TEAL, CREAM, TEAL], 5, 4, 34, 24, 5) };
cuts.twig = { shape: [[-7, 8, 1], [7, 8, 1], [6, -150, 1], [-5, -152, 1]], ink: BROWN, under: RED, slip: [5, 0], rough: 6, ticks: down(0, -130, 110, [STRAW, GOLD], 6, 0, 40, 18, 4) };
const POMS = ["pomA", "pomB", "pomC"];

/** The hung-paper swing, for anything that arrives. */
export const pop = (t: number) => (t <= 0 ? 0 : swing(t));

/**
 * A spray of golden wattle from 0,0, growing up the way `bend` curves it.
 * `t` is seconds since it broke bud; everything arrives in growing order.
 */
export function wattle(t: number, { joints = 7, bend = 0.12, seed = 1, pace = 0.13, size = 1, bloom = 1, wind = 0, first = 1 } = {}): Bit[] {
  const roll = dice(seed);
  const [twigs, leaves, poms]: [Bit[], Bit[], Bit[]] = [[], [], []];
  let at = place(0, 0, 0, size);
  for (let i = 0; i < joints; i += 1) {
    const grown = clamp(pop((t - i * pace) * 1.3), 0, 1.1);
    const taper = 1 - (i / joints) * 0.35;
    at = under(at, place(0, 0, bend + roll(-0.09, 0.09) + Math.sin(wind + i * 0.5) * 0.012));
    const side = i % 2 ? 1 : -1;
    const [lean, fork, second, big, lift] = [roll(0.75, 1.15), roll(0.5, 0.9), roll(0.9, 1.4), roll(0.54, 0.74), roll(0.6, 0.95)];
    if (grown > 0.02) {
      twigs.push({ name: "twig", at: under(at, place(0, 0, 0, taper, grown)) });
      const leaf = pop(t - i * pace - 0.12);
      if (leaf > 0.02 && i >= first) {
        leaves.push({ name: i % 3 ? "leafA" : "leafB", at: under(at, place(0, -30 * grown, side * lean + Math.sin(wind * 1.3 + i) * 0.03, taper * 1.15 * Math.min(1, leaf), leaf * taper)) });
        leaves.push({ name: i % 3 ? "leafB" : "leafA", at: under(at, place(0, -96 * grown, -side * (lean + 0.14) + Math.sin(wind * 1.3 + i + 2) * 0.03, taper * 0.8 * Math.min(1, leaf), leaf * taper * 0.66)) });
      }
      for (const [k, [turn, reach, s]] of ([[side * fork, 118 * lift, big], [-side * second, 96 * lift, big * 0.82], [side * second * 1.15, 176 * lift, big * 0.7], [-side * fork * 0.8, 170 * lift, big * 0.6]] as const).entries()) {
        const open = bloom * pop(t - i * pace - 0.34 - k * 0.09);
        if (open > 0.02 && i >= first) poms.push({ name: POMS[(i + k) % 3], at: under(at, under(place(0, -110 * grown, turn), place(0, -reach * taper, i + k + Math.sin(wind + k) * 0.05, s * open * taper))) });
      }
    }
    at = under(at, place(0, -140 * grown * taper));
  }
  const tip = bloom * pop(t - joints * pace - 0.2);
  if (tip > 0.02) poms.push({ name: "pomA", at: under(at, place(0, -14, 0, 0.5 * tip)) });
  return [...twigs, ...leaves, ...poms];
}

/* --------------------------------------------------------- the butterflies */
Object.assign(cuts, {
  fore: {
    shape: [[0, -10, 1], [40, -120], [150, -286], [318, -396], [452, -414], [496, -352], [462, -230], [372, -104], [230, -22], [60, 26, 1]], ink: PLUM, under: MINT, slip: [9, -9], rough: 13,
    inlays: [
      { shape: [[36, -40, 1], [96, -150], [196, -262], [226, -210], [170, -110], [78, -20, 1]], ink: GOLD },
      { shape: [[222, -282], [304, -346], [352, -330], [330, -262], [262, -206], [236, -230]], ink: ORANGE },
      { shape: [[196, -90], [252, -178], [330, -230], [372, -208], [330, -128], [240, -58]], ink: GOLD },
      { shape: [[92, -8, 1], [168, -80], [206, -52], [150, -8]], ink: ORANGE },
    ],
    ticks: [...ticks([[70, -70], [180, -210]], [CREAM, RED], 201, { gap: 34, long: 30, wide: 8 }), ...ticks([[226, -84], [340, -196]], [CREAM, RED], 202, { gap: 34, long: 30, wide: 8 }), ...ticks([[260, -260], [320, -310]], [STRAW], 203, { gap: 26, long: 24, wide: 7 })],
    dots: [{ x: 392, y: -376, r: 15, ink: CREAM }, { x: 444, y: -346, r: 12, ink: CREAM }, { x: 440, y: -286, r: 10, ink: CREAM }, { x: 408, y: -218, r: 9, ink: CREAM }, { x: 416, y: -322, r: 8, ink: STRAW }],
  },
  hind: {
    shape: [[0, 0, 1], [120, -16], [270, 6], [366, 80], [372, 186], [316, 262], [262, 296], [236, 372], [200, 300], [128, 262], [54, 150]], ink: PLUM, under: MINT, slip: [9, 9], rough: 13,
    inlays: [{ shape: [[40, 26, 1], [136, 14], [250, 44], [310, 112], [286, 196], [216, 232], [132, 194], [70, 106]], ink: GOLD }, { shape: [[92, 46], [170, 46], [236, 92], [214, 150], [150, 150], [106, 106]], ink: ORANGE }],
    ticks: [...ticks([[90, 50], [240, 190]], [CREAM, RED], 204, { gap: 34, long: 30, wide: 8 }), ...ticks([[130, 40], [280, 110]], [STRAW, RED], 205, { gap: 34, long: 28, wide: 8 })],
    dots: [{ x: 338, y: 130, r: 11, ink: CREAM }, { x: 324, y: 196, r: 11, ink: CREAM }, { x: 280, y: 250, r: 10, ink: CREAM }, { x: 226, y: 284, r: 9, ink: CREAM }],
  },
  bug: {
    shape: [[-18, -104], [-30, -138], [-20, -168], [6, -172], [28, -146], [20, -106], [28, -40], [22, 80], [4, 196], [-14, 190], [-26, 70], [-28, -40]], ink: BARK, under: GOLD, slip: [-7, 4], rough: 8,
    ticks: ticks([[0, -80], [0, 160]], [GOLD, STRAW], 206, { gap: 26, long: 24, wide: 7, lean: 1.5, stray: 2 }), dots: [{ x: -14, y: -146, r: 7, ink: CREAM }, { x: 14, y: -148, r: 7, ink: CREAM }],
  },
  feeler: { shape: [[-3, 0, 1], [4, 0, 1], [16, -90], [50, -150], [70, -148, 1], [66, -160, 1], [40, -166], [4, -100]], ink: BARK, under: GOLD, slip: [4, 2], rough: 6 },
});
const FLUTTER: Point[] = [[0, -12, 1], [24, -82], [82, -142], [142, -146], [146, -84], [92, -10], [122, 34], [106, 96], [58, 112], [18, 56], [0, 18, 1]];
const flutter = (ink: string, slip: string, patch: string, inks: readonly string[], dot: string, seed: number): Cut => ({
  shape: FLUTTER, ink, under: slip, slip: [7, 7], rough: 8,
  inlays: [{ shape: [[22, -22, 1], [48, -82], [94, -112], [104, -74], [62, -22]], ink: patch }, { shape: [[24, 16, 1], [78, 22], [88, 60], [56, 80], [30, 48]], ink: patch }],
  ticks: [...ticks([[34, -36], [88, -96]], inks, seed, { gap: 22, long: 18, wide: 6, stray: 3 }), ...ticks([[36, 28], [72, 62]], inks, seed + 1, { gap: 20, long: 16, wide: 6, stray: 3 })],
  dots: [{ x: 124, y: -126, r: 8, ink: dot }, { x: 128, y: -98, r: 6, ink: dot }, { x: 100, y: 74, r: 7, ink: dot }],
});
Object.assign(cuts, {
  wingA: flutter(GOLD, RED, STRAW, [ORANGE, CREAM], PLUM, 211),
  wingB: flutter(PLUM, PERI, VIOLET, [PERI, CREAM], CREAM, 213),
  wingC: flutter(ORANGE, PLUM, GOLD, [CREAM, RED], CREAM, 215),
  wingD: flutter(CREAM, ORANGE, STRAW, [GOLD, ORANGE], ORANGE, 217),
  wingE: flutter(RED, PLUM, ORANGE, [STRAW, CREAM], GOLD, 219),
  mite: { shape: [[-9, -44], [0, -60], [11, -44], [9, 20], [1, 62], [-8, 20]], ink: PLUM, under: GOLD, slip: [-5, 3], rough: 6, ticks: down(0, -30, 70, [STRAW], 221, 0, 22, 12, 5) },
});
const WINGS = ["wingA", "wingB", "wingC", "wingD", "wingE"];

/** The great one. `open` 1 is spread flat, 0 is folded shut. */
export function monarch(open: number): Bit[] {
  const half = (side: 1 | -1): Bit[] => [
    { name: "hind", at: under(place(side * 12, 10, 0, side * Math.max(0.05, open), 1), place(0, 0, (1 - open) * -0.2)) },
    { name: "fore", at: under(place(side * 12, -20, 0, side * Math.max(0.05, open), 1), place(0, 0, (1 - open) * 0.24)) },
  ];
  return [...half(-1), ...half(1), { name: "feeler", at: place(10, -156) }, { name: "feeler", at: place(-10, -156, 0, -1, 1) }, { name: "bug", at: place(0, 0) }];
}
export const butterfly = (kind: number, open: number): Bit[] => [
  { name: WINGS[kind % 5], at: place(-4, 0, 0, -Math.max(0.06, open), 1) }, { name: WINGS[kind % 5], at: place(4, 0, 0, Math.max(0.06, open), 1) }, { name: "mite", at: place(0, 0) },
];

/* --------------------------------------------------------------- the birds */
/* In flight, facing right, wing joint near 0,0. About 400 long. */
/** The front edge, shoulder to tip, and the feathers that hang from it: long
 *  ones in `ink`, and a short row over them in `row`. */
const EDGE: Point[] = [[56, 24], [70, -56], [56, -134], [14, -206], [-34, -262]];
const flight = (ink: string, slip: string, row: string, inks: readonly string[], seed: number): Cut => {
  const roll = dice(seed);
  const along = (u: number): Point => { const [i, v] = [Math.min(3, Math.floor(u * 4)), u * 4]; return [mix(EDGE[i][0], EDGE[i + 1][0], v - i), mix(EDGE[i][1], EDGE[i + 1][1], v - i)]; };
  /* Each its own feather: where it starts, which way it goes, how long. */
  const blades = Array.from({ length: 8 }, (_, i) => {
    const u = i / 7;
    const turn = mix(2.86, 4.02, u ** 1.15) + roll(-0.03, 0.03);
    return { x: along(u)[0], y: along(u)[1], turn, long: (150 + Math.sin(u * 2.7) * 62) * roll(0.95, 1.05) };
  });
  const out = ({ x, y, turn, long }: (typeof blades)[number], v: number, aside: number): Point => [x + Math.cos(turn) * long * v - Math.sin(turn) * aside, y + Math.sin(turn) * long * v + Math.cos(turn) * aside];
  const round = (v: number, wide: number, notch: number): Point[] => [...blades].reverse().flatMap((blade, k): Point[] => {
    const next = [...blades].reverse()[k + 1];
    const cleft = next ? ([out(blade, notch, 0), out(next, notch, 0)] as const) : null;
    return [out(blade, v * 0.86, wide), out(blade, v, wide * 0.3), out(blade, v * 0.99, -wide * 0.5), out(blade, v * 0.84, -wide), ...(cleft ? [[(cleft[0][0] + cleft[1][0]) / 2, (cleft[0][1] + cleft[1][1]) / 2, 1] as Point] : [])];
  });
  return {
    shape: [...EDGE, ...round(1, 19, 0.72), [-40, 40], [10, 46]], ink, under: slip, slip: [-8, -7], rough: 8,
    inlays: [{ shape: [...EDGE.map(([x, y]): Point => [x + 14, y - 8]), ...round(0.5, 17, 0.4), [-10, 60], [60, 60]], ink: row }],
    ticks: blades.flatMap((blade, i) => [[0.62, 0], [0.8, 0], [0.24, 1]].map(([v, short]): Tick => { const [x, y] = out(blade, v, 0); return mark(x, y, blade.turn, short ? 20 : 26, 6, inks[(i + (short ? 1 : 0)) % inks.length]); })),
  };
};
const TAIL: Point[] = [[24, -16, 1], [-90, -26], [-170, -30, 1], [-184, 4], [-168, 38, 1], [-86, 30], [24, 20, 1]];
const tail = (ink: string, slip: string, inks: readonly string[], seed: number, extra: Partial<Cut> = {}): Cut => ({ shape: TAIL, ink, under: slip, slip: [-6, 7], rough: 8, ticks: [...ticks([[0, -6], [-160, -14]], inks, seed, { gap: 32, long: 26, wide: 6, stray: 3 }), ...ticks([[0, 10], [-160, 22]], inks, seed + 1, { gap: 32, long: 26, wide: 6, stray: 3 })], ...extra });
const FOWL: Point[] = [[-150, 14], [-96, -34], [-14, -56], [50, -64], [94, -104], [142, -108], [172, -76], [170, -34], [138, -2], [92, 32], [16, 60], [-80, 52]];
const fowl = (ink: string, slip: string, inks: readonly string[], seed: number, extra: Partial<Cut> = {}): Cut => ({
  shape: FOWL, ink, under: slip, slip: [-6, 9], rough: 13,
  ticks: [...ticks([[-110, 14], [0, 36], [90, 10]], inks, seed, { gap: 32, long: 26, wide: 7 }), ...ticks([[-60, -14], [40, -14]], inks, seed + 1, { gap: 32, long: 24, wide: 7 })], ...extra,
  dots: [...(extra.dots ?? []), { x: 134, y: -70, r: 12, ink: CREAM }, { x: 137, y: -69, r: 7, ink: PLUM }],
});
const HOOK: Point[] = [[156, -84, 1], [194, -80], [208, -50], [196, -26, 1], [180, -44], [158, -42, 1]];
Object.assign(cuts, {
  /* Galah. */
  galahbody: fowl(RED, CREAM, [ORANGE, CREAM], 301, { inlays: [{ shape: [[92, -104], [142, -112], [160, -92], [124, -92], [96, -80]], ink: CREAM }] }),
  galahwing: flight(PERI, CREAM, CREAM, [VIOLET, PLUM], 303), galahtail: tail(PERI, PLUM, [VIOLET, CREAM], 306), galahbeak: { shape: HOOK, ink: CREAM, under: PLUM, slip: [3, 6], rough: 6 },
  galahcrest: { shape: [[86, -96, 1], [98, -140], [138, -152, 1], [152, -108], [150, -98, 1]], ink: CREAM, under: RED, slip: [-6, 2], rough: 8, ticks: [mark(118, -122, -1, 24, 6, ORANGE)] },
  /* Rainbow lorikeet. */
  lorybody: fowl(MINT, PLUM, [TEAL, STRAW], 311, { inlays: [{ shape: [[84, -88], [130, -114], [176, -86], [176, -30], [136, -6], [104, -40]], ink: VIOLET }, { shape: [[104, -36], [136, -6], [96, 32], [30, 56], [10, 20], [60, -10]], ink: ORANGE }] }),
  lorywing: flight(TEAL, GOLD, RED, [MINT, STRAW], 313), lorytail: tail(MINT, GOLD, [TEAL, STRAW], 316), lorybeak: { shape: HOOK, ink: RED, under: PLUM, slip: [3, 6], rough: 6 },
  /* Kookaburra. */
  kookbody: fowl(CREAM, BROWN, [STRAW, BROWN], 321, { shape: [[-140, 16], [-90, -34], [-10, -56], [36, -78], [74, -130], [138, -142], [184, -108], [186, -48], [146, -6], [92, 34], [16, 62], [-76, 54]], inlays: [{ shape: [[70, -92], [120, -96], [188, -84], [188, -58], [120, -66], [76, -64]], ink: BARK }] }),
  kookwing: flight(BROWN, PLUM, PERI, [STRAW, BARK], 323), kooktail: tail(ORANGE, PLUM, [PLUM, CREAM], 326),
  kookbeak: { shape: [[168, -88, 1], [240, -82], [318, -58, 1], [240, -54], [170, -54, 1]], ink: PLUM, under: STRAW, slip: [2, -7], rough: 6, ticks: ticks([[186, -70], [280, -64]], [PERI], 328, { gap: 26, long: 20, wide: 5, stray: 2 }) },
  kookjaw: { shape: [[168, -58, 1], [236, -50], [304, -46, 1], [230, -22], [168, -26, 1]], ink: STRAW, under: RED, slip: [2, -6], rough: 6 },
  /* Magpie. */
  magpiebody: fowl(PLUM, PERI, [VIOLET, PERI], 331, { inlays: [{ shape: [[36, -62], [86, -102], [118, -96], [92, -56], [50, -34]], ink: CREAM }] }),
  magpiewing: flight(PLUM, PERI, CREAM, [VIOLET, PERI], 333), magpietail: tail(CREAM, PLUM, [PERI], 336, { inlays: [{ shape: [[-190, -36, 1], [-130, -30, 1], [-128, 36, 1], [-190, 44, 1]], ink: PLUM }] }),
  magpiebeak: { shape: [[160, -80, 1], [220, -64], [262, -44, 1], [210, -40], [160, -44, 1]], ink: PERI, under: PLUM, slip: [2, 6], rough: 6 },
  /* Sulphur-crested cockatoo. */
  sulphurbody: fowl(CREAM, ORANGE, [STRAW, GOLD], 341), sulphurwing: flight(CREAM, GOLD, STRAW, [GOLD, ORANGE], 343), sulphurtail: tail(CREAM, GOLD, [STRAW, GOLD], 346), sulphurbeak: { shape: HOOK, ink: PERI, under: PLUM, slip: [3, 6], rough: 6 },
  sulphurcrest: { shape: [[100, -98, 1], [66, -138], [58, -190, 1], [96, -168], [110, -212, 1], [128, -166], [158, -196, 1], [154, -136], [152, -96, 1]], ink: GOLD, under: RED, slip: [-6, 4], rough: 8, ticks: [mark(92, -140, -1.9, 32, 6, CREAM), mark(118, -152, -1.6, 36, 6, CREAM), mark(142, -146, -1.2, 30, 6, CREAM)] },
  /* Superb fairy-wren. */
  wrenbody: fowl(CREAM, PLUM, [STRAW, PERI], 351, { shape: [[-90, 4], [-50, -50], [20, -80], [70, -116], [130, -110], [156, -66], [140, -14], [90, 40], [10, 62], [-60, 48]], inlays: [{ shape: [[34, -84], [76, -120], [134, -114], [160, -66], [140, -20], [96, -4], [60, -30]], ink: PLUM }, { shape: [[52, -96], [84, -122], [132, -114], [142, -92], [100, -88], [84, -70]], ink: PERI }, { shape: [[88, -62], [124, -62], [120, -36], [92, -32]], ink: PERI }] }),
  wrenwing: flight(BROWN, PLUM, ORANGE, [STRAW, BARK], 353), wrentail: tail(PERI, PLUM, [PLUM, VIOLET], 356), wrenbeak: { shape: [[146, -76, 1], [196, -62, 1], [148, -52, 1]], ink: PLUM, under: GOLD, slip: [1, 5], rough: 6 },
  /* Pelican. */
  pelibody: fowl(CREAM, PERI, [PERI, STRAW], 361, { shape: [[-170, 10], [-110, -44], [-10, -58], [54, -40], [96, -86], [84, -152], [116, -190], [162, -182], [176, -144], [150, -120], [146, -60], [104, 24], [16, 64], [-90, 54]], dots: [{ x: 0, y: 0, r: 0.01, ink: CREAM }] }),
  peliwing: flight(PLUM, PERI, CREAM, [PERI, VIOLET], 363), pelitail: tail(PLUM, PERI, [PERI], 366),
  pelibeak: { shape: [[158, -172, 1], [270, -140], [398, -104, 1], [270, -114], [160, -136, 1]], ink: STRAW, under: PLUM, slip: [1, -7], rough: 6, ticks: ticks([[176, -152], [350, -112]], [ORANGE], 368, { gap: 34, long: 26, wide: 6, stray: 2 }) },
  pelijaw: { shape: [[158, -140, 1], [270, -116], [394, -100, 1], [330, -62], [250, -36], [184, -58], [156, -100]], ink: ORANGE, under: PLUM, slip: [-3, 8], rough: 8, ticks: ticks([[190, -96], [330, -84]], [STRAW, CREAM], 369, { gap: 30, long: 24, wide: 6 }) },
});
const BIRDS = ["galah", "lory", "kook", "sulphur", "magpie", "peli", "wren"] as const;
export const BIRD_KINDS = BIRDS.length;

/** `beat` is where the wing is, -1 down to 1 up; `gape` opens the beak. */
export function bird(kind: number, beat: number, gape = 0): Bit[] {
  const own = BIRDS[kind % BIRDS.length];
  const bits: Bit[] = [];
  const add = (name: string, at: Place) => { if (cuts[`${own}${name}`]) bits.push({ name: `${own}${name}`, at }); };
  const reach = Math.abs(beat) < 0.12 ? 0.12 * (beat < 0 ? -1 : 1) : beat;
  const hop = own === "wren" ? 0.72 : own === "peli" ? 1.2 : 1;
  add("wing", place(26, -30, 0.16 + beat * 0.12, 0.84 * hop, reach * 0.86 * hop));
  add("tail", own === "wren" ? place(-70, 10, 1) : place(-120, 14, 0.04 - beat * 0.05));
  add("jaw", under(place(162, -60, gape * 0.5), place(-162, 60)));
  add("beak", under(place(162, -72, gape * -0.42), place(-162, 72)));
  add("crest", under(place(130, -90, -gape * 0.3), place(-130, 90)));
  add("body", place(0, 0));
  add("wing", place(0, -20, beat * 0.12, hop, reach * hop));
  return own === "peli" ? [...bits.filter(({ name }) => name !== "pelijaw" && name !== "pelibeak"), ...bits.filter(({ name }) => name === "pelijaw" || name === "pelibeak")] : bits;
}
cuts.pelibody.dots = [{ x: 142, y: -154, r: 12, ink: GOLD }, { x: 145, y: -153, r: 7, ink: PLUM }];

/* ------------------------------------------------ emu and kangaroo */
/* On the run, feet on 0,0, facing right. About 400 tall. */
Object.assign(cuts, {
  emubody: { shape: [[-150, -200], [-120, -262], [-40, -296], [50, -286], [104, -246], [110, -200], [70, -156], [-10, -140], [-80, -148], [-160, -128, 1], [-138, -164], [-176, -170, 1]], ink: BARK, under: STRAW, slip: [-8, -8], rough: 13, ticks: [...ticks([[70, -250], [-50, -258], [-130, -200]], [BROWN, STRAW], 371, { gap: 26, long: 34, wide: 7, lean: 0.4 }), ...ticks([[70, -200], [-40, -196], [-120, -168]], [BROWN, STRAW], 372, { gap: 26, long: 34, wide: 7, lean: 0.4 })] },
  emuneck: { shape: [[64, -240, 1], [92, -330], [100, -420], [92, -462], [116, -486], [150, -478], [204, -452, 1], [152, -444], [138, -420], [134, -320], [112, -216, 1]], ink: PERI, under: PLUM, slip: [-7, 4], rough: 8, ticks: down(116, -410, 160, [PLUM, VIOLET], 373, -14, 28, 20, 6), dots: [{ x: 128, y: -462, r: 11, ink: CREAM }, { x: 131, y: -461, r: 6, ink: PLUM }] },
  emuleg: { shape: [[-24, -10, 1], [-10, 60], [-26, 118], [-10, 176, 1], [44, 176, 1], [44, 164, 1], [4, 160], [-8, 118], [16, 58], [26, -10, 1]], ink: BROWN, under: PLUM, slip: [-5, 3], rough: 6, ticks: down(2, 0, 130, [STRAW], 374, 0, 34, 18, 5) },
  roobody: { shape: [[-130, -120], [-116, -196], [-50, -240], [30, -262], [92, -300], [120, -290], [112, -240], [76, -190], [20, -140], [-30, -96], [-96, -84]], ink: BROWN, under: PLUM, slip: [-8, 7], rough: 13, inlays: [{ shape: [[104, -262], [90, -214], [30, -150], [-10, -120], [20, -170], [70, -236]], ink: STRAW }], ticks: [...ticks([[-100, -140], [-40, -196], [50, -230]], [BARK, STRAW], 381, { gap: 32, long: 26, wide: 7 }), ...ticks([[-80, -110], [-10, -150]], [BARK], 382, { gap: 32, long: 24, wide: 7 })] },
  roohead: { shape: [[84, -270, 1], [84, -330], [74, -420, 1], [104, -396], [112, -352], [130, -426, 1], [144, -390], [142, -346], [196, -316], [204, -296], [176, -282], [130, -282], [112, -252, 1]], ink: BROWN, under: PLUM, slip: [-7, 5], rough: 8, ticks: ticks([[100, -300], [170, -300]], [BARK, STRAW], 383, { gap: 24, long: 18, wide: 6 }), dots: [{ x: 142, y: -322, r: 11, ink: CREAM }, { x: 145, y: -321, r: 6, ink: PLUM }] },
  rootail: { shape: [[14, -24, 1], [-90, -14], [-190, 20], [-280, 26, 1], [-190, 48], [-80, 30], [14, 30, 1]], ink: BROWN, under: PLUM, slip: [-4, 8], rough: 8, ticks: ticks([[-10, 4], [-220, 30]], [BARK, STRAW], 384, { gap: 32, long: 26, wide: 6 }) },
  rooleg: { shape: [[-62, -14], [-38, -52], [10, -64], [56, -40], [70, 6], [48, 46], [6, 68], [-16, 92], [-10, 104], [60, 102], [122, 104], [136, 118], [118, 130, 1], [-42, 132, 1], [-58, 114], [-54, 86], [-30, 54], [-56, 26]], ink: BROWN, under: PLUM, slip: [-7, 6], rough: 8, ticks: [...ticks([[-34, -8], [6, -38], [44, -6]], [BARK, STRAW], 385, { gap: 28, long: 24, wide: 7 }), ...ticks([[-20, 24], [28, 22]], [BARK], 386, { gap: 28, long: 22, wide: 6 }), ...ticks([[-20, 118], [104, 116]], [STRAW, BARK], 387, { gap: 30, long: 22, wide: 6 })] },
  rooarm: { shape: [[-18, -14], [12, -18], [24, 14], [14, 44], [34, 56], [54, 58], [62, 72], [48, 82], [16, 82], [-10, 62], [-16, 24]], ink: BROWN, under: PLUM, slip: [-6, 5], rough: 6, ticks: [mark(4, 6, 1.5, 20, 6, STRAW), mark(4, 40, 1.8, 18, 6, BARK), mark(34, 70, 0.1, 16, 6, BARK)] },
});
export const emu = (stride: number): Bit[] => [
  { name: "emuleg", at: place(-16, -170, Math.sin(stride) * 0.75) }, { name: "emubody", at: place(0, 0, Math.sin(stride * 2) * 0.03) },
  { name: "emuneck", at: under(place(80, -230, Math.sin(stride * 2) * 0.06), place(-80, 230)) }, { name: "emuleg", at: place(16, -166, -Math.sin(stride) * 0.75) },
];
/** `hop` 0 is on the ground, 1 at the top of the leap. */
export const kangaroo = (hop: number): Bit[] => [
  { name: "rootail", at: place(-104, -110, 0.24 - hop * 0.5) }, { name: "roobody", at: place(0, 0, hop * 0.1) },
  { name: "roohead", at: under(place(100, -270, -hop * 0.12), place(-100, 270)) }, { name: "rooleg", at: place(-60, -124, hop * 0.85) },
  { name: "rooarm", at: place(76, -210, 0.1 - hop * 0.7) },
];

/* ------------------------------------------------- the black cockatoo */
const QUILL: Point[] = [[-20, 6, 1], [-34, -110], [-36, -270], [-14, -396], [6, -416], [26, -384], [38, -260], [32, -110], [20, 6, 1]];
const quill = (ink: string, slip: string, inks: readonly string[], seed: number, extra: Partial<Cut> = {}): Cut => ({ shape: QUILL, ink, under: slip, slip: [8, -5], rough: 8, ticks: [...down(-14, -370, 330, inks, seed, 0, 46, 32, 6), ...down(14, -360, 320, inks, seed + 1, 0, 46, 32, 6)], ...extra });
Object.assign(cuts, {
  quillA: quill(PLUM, VIOLET, [VIOLET, PERI, VIOLET], 401),
  quillB: quill(PLUM, TEAL, [VIOLET, TEAL, PERI], 403),
  pane: quill(PLUM, GOLD, [VIOLET], 405, {
    inlays: [{ shape: [[-44, -140, 1], [44, -140, 1], [44, -330, 1], [-44, -330, 1]], ink: RED }],
    ticks: [...[-172, -212, -252, -294].flatMap((y, i) => [mark(-15, y, 0.12, 30, 7, i % 2 ? GOLD : PLUM), mark(16, y + 12, -0.12, 30, 7, i % 2 ? PLUM : GOLD)]), ...down(0, -120, 90, [VIOLET], 406)],
  }),
  covert: { shape: [[-20, 4, 1], [-42, -60], [-38, -140], [0, -184], [38, -140], [42, -60], [20, 4, 1]], ink: PLUM, under: PERI, slip: [7, -6], rough: 8, ticks: [...down(-14, -140, 110, [VIOLET, PERI], 407), ...down(14, -136, 110, [VIOLET], 408)] },
  mantle: { shape: [[-104, -132], [-40, -172], [40, -172], [104, -132], [118, -20], [92, 110], [40, 220], [0, 262], [-44, 214], [-94, 104], [-118, -20]], ink: PLUM, under: VIOLET, slip: [-9, 7], rough: 13, ticks: [-66, -34, 0, 34, 66].flatMap((x, i) => down(x, -110 + Math.abs(x) * 0.3, 270 - Math.abs(x) * 1.6, [VIOLET, PERI, VIOLET], 411 + i, -x * 0.3, 42, 26, 7)), dots: [{ x: -58, y: -76, r: 8, ink: GOLD }, { x: 62, y: -58, r: 8, ink: GOLD }, { x: 18, y: -104, r: 7, ink: GOLD }, { x: -14, y: -28, r: 7, ink: GOLD }] },
  mask: { shape: [[-70, 26, 1], [-88, -50], [-74, -124], [-22, -166], [44, -162], [88, -118], [92, -52], [74, 26, 1], [0, 46]], ink: PLUM, under: VIOLET, slip: [-9, 5], rough: 13, ticks: [...ticks([[-60, -90], [-20, -136], [44, -132]], [VIOLET, PERI], 421, { gap: 26, long: 24, wide: 7 }), ...ticks([[-58, -20], [-40, 20]], [VIOLET], 422, { gap: 24, long: 22, wide: 6 })], dots: [{ x: -46, y: -20, r: 7, ink: GOLD }, { x: -26, y: 4, r: 6, ink: GOLD }, { x: -58, y: -52, r: 6, ink: GOLD }, { x: -14, y: -112, r: 7, ink: GOLD }, { x: 24, y: -72, r: 25, ink: PERI }, { x: 24, y: -72, r: 18, ink: BARK }, { x: 24, y: -72, r: 11, ink: PLUM }, { x: 29, y: -78, r: 4.5, ink: CREAM }] },
  bill: { shape: [[58, -86, 1], [108, -92], [146, -58], [146, -6], [120, 28, 1], [112, -4], [84, -16], [56, -14, 1]], ink: STRAW, under: RED, slip: [5, 7], rough: 8, ticks: [mark(108, -62, 0.6, 30, 6, GOLD), mark(126, -36, 1.2, 26, 6, GOLD), mark(82, -50, 0.4, 26, 6, CREAM)] },
  billlow: { shape: [[54, -22, 1], [92, -10], [104, 14], [84, 34], [54, 24, 1]], ink: GOLD, under: RED, slip: [2, 6], rough: 6 },
});

/**
 * The cockatoo from the front, looking right. `open` 0 is perched with its
 * wings shut, 1 is every feather spread. `beat` lifts the wings, `fan` the
 * tail, `crest` the crest.
 */
export function cockatoo({ open, beat = 0, fan = open, crest = open, nod = 0, gape = 0 }: { open: number; beat?: number; fan?: number; crest?: number; nod?: number; gape?: number }): Bit[] {
  const wing = (side: 1 | -1): Bit[] => {
    const root = place(side * 74, -96, 0, side, 1);
    const [quills, coverts]: [Bit[], Bit[]] = [[], []];
    const lift = mix(1.36, -0.34 - beat * 0.42, open);
    const reach = mix(150, 520, open);
    const count = 13;
    for (let i = 0; i < count; i += 1) {
      const e = i / (count - 1);
      /* The leading feathers go first, the way a fan is flicked open. */
      const own = clamp(open * 1.5 - (1 - e) * 0.5);
      const along = mix(0.02, 0.96, e) * reach;
      const crook = Math.sin(e * Math.PI) * 46 * open;
      const [x, y] = [Math.cos(lift) * along + Math.sin(lift) * crook, Math.sin(lift) * along - Math.cos(lift) * crook];
      const aim = mix(mix(1.52, 1.4, e), mix(1.42, lift - 0.3 - beat * 0.2, e ** 0.85), own);
      const long = mix(mix(0.74, 0.86, e), mix(0.72, 1.12, e ** 0.7), own);
      quills.push({ name: i % 2 ? "quillA" : "quillB", at: under(root, place(x, y, aim + Math.PI / 2, mix(0.8, 1.06, own), long)) });
      if (i < 11) coverts.push({ name: "covert", at: under(root, place(x + 2, y - 4, aim * 0.94 + Math.PI / 2, mix(0.9, 1.16, own), mix(0.92, 1.2, own))) });
      if (i % 2 === 0 && i < 11) coverts.push({ name: "covert", at: under(root, place(x + 8, y - 16, aim * 0.9 + Math.PI / 2 + 0.1, mix(0.76, 0.96, own), mix(0.6, 0.72, own))) });
    }
    return [...quills, ...coverts];
  };
  const feathers = Array.from({ length: 7 }, (_, i): Bit => {
    const turn = (i - 3) * mix(0.05, 0.25, fan);
    const outer = Math.abs(i - 3);
    return { name: outer === 0 ? "quillA" : "pane", at: place((i - 3) * 13, 170, Math.PI - turn, mix(0.9, 1.1, fan), 1.06 - outer * 0.03) };
  }).sort((a, b) => Number(b.name === "pane") - Number(a.name === "pane"));
  const head = under(place(4, -186, nod), place(0, 0));
  const plumes = Array.from({ length: 6 }, (_, i): Bit => ({ name: "covert", at: under(head, place(34 - i * 19, -136 + i * i * 2.6, mix(-1.35, 0.42 - i * 0.24, crest), 0.52, mix(0.6, 0.92 - i * 0.03, crest))) }));
  return [
    ...feathers, ...wing(-1), ...wing(1), { name: "mantle", at: place(0, 0) }, ...plumes,
    { name: "billlow", at: under(head, under(place(60, 0, gape * 0.4), place(-60, 0))) }, { name: "bill", at: head }, { name: "mask", at: head },
  ];
}

/* --------------------------------------------------------------- the land */
const ridge = (points: readonly Point[], ink: string, slip: string, inks: readonly string[], seed: number): Cut => ({
  shape: [...points, [1500, 620, 1], [-1500, 620, 1]], ink, under: slip, slip: [-6, -14], rough: 13,
  ticks: [30, 90, 170].flatMap((dy, k) => ticks(points.map(([x, y]): Point => [x, y + dy + 16]), inks, seed + k, { gap: 90 + k * 30, long: 44, wide: 9, stray: 12 })),
});
Object.assign(cuts, {
  ridgeA: ridge([[-1500, 40, 1], [-1260, -60], [-980, -30], [-720, -150], [-560, -160], [-380, -40], [-60, -10], [240, -110], [480, -170], [640, -160], [860, -30], [1160, -20], [1330, 20], [1500, 40, 1]], ORANGE, RED, [RED, STRAW], 501),
  ridgeB: ridge([[-1500, 60, 1], [-1180, 0], [-840, 60], [-460, -30], [-120, 30], [260, 80], [640, -10], [960, 40], [1260, 10], [1500, 60, 1]], RED, PLUM, [ORANGE, GOLD, PLUM], 511),
  trunk: { shape: [[-20, 10, 1], [-14, -120], [-70, -220, 1], [-52, -230, 1], [-4, -160], [4, -270, 1], [22, -270, 1], [18, -150], [66, -236, 1], [82, -224, 1], [26, -110], [22, 10, 1]], ink: BARK, under: CREAM, slip: [-6, 2], rough: 8, ticks: down(2, -110, 110, [BROWN, STRAW], 531) },
  /* A long bare branch, growing right from 0,0. */
  bough: { shape: [[0, -26, 1], [260, -20], [520, -30], [820, -16], [1120, -20], [1420, -10], [1600, -3, 1], [1603, 2, 1], [1400, 9], [1140, 15], [800, 20], [500, 14], [240, 26], [0, 30, 1]], ink: BROWN, under: RED, slip: [-4, 10], rough: 13, ticks: [...ticks([[30, -8], [500, -14], [1000, -6], [1560, -4]], [BARK, STRAW, GOLD], 531, { gap: 56, long: 44, wide: 8 }), ...ticks([[60, 12], [560, 2], [1100, 6]], [BARK, RED], 532, { gap: 70, long: 40, wide: 8 })] },
  drop: { shape: [[-5, -34, 1], [4, -36, 1], [6, 32, 1], [-4, 36, 1]], ink: PERI, under: VIOLET, slip: [3, 2], rough: 6 },
  moon: { shape: Array.from({ length: 16 }, (_, i): Point => { const r = 150 * (i % 2 ? 0.98 : 1.03); return [Math.cos((i / 16) * TAU) * r, Math.sin((i / 16) * TAU) * r]; }), ink: STRAW, under: PERI, slip: [-10, 9], rough: 13, ticks: [...ticks([[-90, -50], [0, -90], [80, -60]], [CREAM, GOLD], 541, { gap: 44, long: 34, wide: 8 }), ...ticks([[-100, 20], [10, 60], [90, 30]], [CREAM, GOLD], 542, { gap: 44, long: 34, wide: 8 })] },
  /* One long stroke of a crayon held on its side. */
  scrawl: { shape: [[-760, -52, 1], [-500, -60], [-200, -50], [120, -62], [420, -50], [752, -58, 1], [764, 48, 1], [460, 60], [140, 50], [-180, 62], [-480, 52], [-752, 58, 1]], ink: PLUM, under: VIOLET, slip: [6, 10], rough: 13, ticks: [-26, 4, 30].flatMap((y, i) => ticks([[-700, y], [0, y + 6], [700, y]], [VIOLET, VIOLET, TEAL], 551 + i, { gap: 150, long: 90, wide: 7 })) },
  /* Somebody's coat, going past too close. */
  coat: { shape: [[-430, -560, 1], [420, -560, 1], [470, -200], [500, 240], [560, 520, 1], [-560, 540, 1], [-500, 220], [-470, -200]], ink: TEAL, under: PLUM, slip: [-14, 10], rough: 13, inlays: [{ shape: [[-20, -560, 1], [24, -560, 1], [36, 530, 1], [-34, 532, 1]], ink: RED }], ticks: [-380, -270, -150, 130, 260, 390].flatMap((x, i) => down(x, -520, 1010, [MINT, MINT, STRAW], 561 + i, x * 0.18, 84, 60, 12)), dots: [-380, -140, 100, 340].map((y) => ({ x: 74, y, r: 21, ink: GOLD })) },
  fleckA: { shape: [[-20, -4, 1], [20, -5, 1], [19, 5, 1], [-19, 4, 1]], ink: GOLD, under: ORANGE, slip: [2, 3], rough: 6 },
});
/** A gum with a wattle's canopy. */
export function tree(seed: number, wind: number): Bit[] {
  const roll = dice(seed);
  const crown = Array.from({ length: 9 }, (_, i): Bit => ({
    name: POMS[(i + seed) % 3],
    at: place(roll(-120, 120) * (1 - i * 0.03) + Math.sin(wind + i) * 3, -250 - roll(0, 130), roll(0, 6), roll(0.5, 0.86)),
  })).sort((a, b) => a.at[5] - b.at[5]);
  return [{ name: "trunk", at: place(0, 0) }, ...crown];
}

/** Every cut in the film, with how large it is ever seen, so none is drawn
 *  finer than it needs to be. */
export const CAST: Readonly<Record<string, Cut>> = cuts;
const SEEN: ReadonlyArray<readonly [RegExp, number]> = [
  [/^(ridge|coat)/, 0.6], [/^(bough|scrawl)/, 0.8], [/^p(\d|white|pupil|lash|grit|voice)/, 1.5], [/^clip$/, 1.7], [/^(you|white|pupil|lash|mouth|grub|sheet|thread)/, 1.35],
  [/^(wing[A-E]|mite|card)/, 1.1], [/^(own|way)/, 1.15], [/^(galah|lory|kook|magpie|sulphur|wren|peli)/, 0.9], [/^(emu|roo)/, 0.8],
];
export const seen = (name: string) => SEEN.find(([match]) => match.test(name))?.[1] ?? 1;
