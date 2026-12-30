/**
 * Being understood.
 *
 * Seen from above: a mat is woven, and everyone puts something down on it and
 * says hello, each in the words they grew up with. The doctor puts down a long
 * word nobody else has. She turns it over. On the back it is plain, and there
 * is a picture, and then everyone is saying it, in their own way. After that
 * one of them says nothing, and nobody fills it.
 */
import { cuts, pop, wattle } from "./cast";
import type { Frame } from "./carried";
import { BARK, BROWN, CREAM, GOLD, MINT, ORANGE, PEACH, PERI, PLUM, RED, SAND, STRAW, TAN, TEAL, VIOLET } from "./ink";
import { dice, ticks, type Cut, type Dot, type Point, type Tick } from "./paper";
import { hang, mix, place, smooth, span, under, type Bit, type Place } from "./puppet";
import { SAID, type Said } from "./said";
import { petals, sheet } from "./scenery";

const TAU = Math.PI * 2;
const mark = (x: number, y: number, turn: number, long: number, wide: number, ink: string): Tick => ({ x, y, turn, long, wide, ink });
const round = (x: number, y: number, r: number, seed: number, points = 14, wobble = 0.03, squash = 1): Point[] => {
  const roll = dice(seed);
  return Array.from({ length: points }, (_, i) => { const reach = r * roll(1 - wobble, 1 + wobble); return [x + Math.cos((i / points) * TAU) * reach, y + Math.sin((i / points) * TAU) * reach * squash]; });
};
const about = (x: number, y: number, r: number, count: number, long: number, inks: readonly string[], wide = 6, turn = 0): Tick[] =>
  Array.from({ length: count }, (_, i) => { const a = (i / count) * TAU; return mark(x + Math.cos(a) * r, y + Math.sin(a) * r, a + turn, long, wide, inks[i % inks.length]); });

/* ------------------------------------------------------------- what is said */
/** A piece of paper about as big as what is on it. */
const slipOf = (wide: number, high: number, seed: number): Point[] => {
  const roll = dice(seed);
  const at = (x: number, y: number, corner?: 1): Point => { const p = [x * wide * 0.5 + roll(-5, 5), y * high * 0.5 + roll(-4, 4)] as const; return corner ? [...p, 1] : p; };
  return [at(-0.92, -1), at(0, -1.06), at(0.92, -0.98), at(1.03, -0.6), at(1.02, 0.5), at(0.9, 1), at(0, 1.05), at(-0.9, 1), at(-1.03, 0.5), at(-1.02, -0.6)];
};
const PAPERS = [[CREAM, RED], [STRAW, PLUM], [MINT, PLUM], [CREAM, ORANGE]] as const;
const SIZE = 0.62;
const speechOf = (key: Said, paper: number, seed: number): Cut => {
  const [wide, high, path] = SAID[key];
  const [ink, slip] = PAPERS[paper];
  return { shape: slipOf(wide * SIZE + 74, Math.max(104, high * SIZE + 52), seed), ink, under: slip, slip: [7, 8], rough: 8, letters: [{ path, x: 0, y: 0, size: SIZE, ink: PLUM }] };
};
const HEARTED: Point[] = [[0, 62, 1], [-38, 30], [-64, -8], [-58, -46], [-28, -58], [0, -34, 1], [28, -58], [58, -46], [64, -8], [38, 30]];
/** Who says what. The paper it is on, too. */
const HELLO: ReadonlyArray<readonly [key: Said, paper: number]> = [["yarn", 0], ["gday", 1], ["marhaba", 3], ["hello", 2], ["hi", 2], ["geia", 0], ["satsriakal", 1], ["selam", 3], ["nihao", 2]];
HELLO.forEach(([key, paper], who) => { cuts[`hello${who}`] = speechOf(key, paper, 801 + who); });
PAPERS.forEach(([ink, slip], i) => { cuts[`tail${i}`] = { shape: [[-22, -16, 1], [22, -16, 1], [4, 46, 1]], ink, under: slip, slip: [6, 4], rough: 6 }; });
Object.assign(cuts, {
  unsaid_: { shape: slipOf(250, 116, 821), ink: CREAM, under: PERI, slip: [7, 8], rough: 8 },
  ask: speechOf("ask", 1, 823), askarabic: speechOf("askarabic", 1, 824),
  heart: { shape: HEARTED, ink: RED, under: PLUM, slip: [-6, 6], rough: 8, ticks: [mark(-30, -28, -0.7, 26, 7, ORANGE), mark(-40, -4, 1.3, 20, 7, ORANGE), mark(24, -34, 0.5, 22, 7, ORANGE), mark(10, 18, -0.8, 24, 7, PLUM)] },
  /* Both sides of the same card. */
  long: {
    shape: slipOf(680, 220, 825), ink: CREAM, under: PLUM, slip: [9, 10], rough: 9, letters: [{ path: SAID.hypertension[2], x: -34, y: -26, size: 0.58, ink: PLUM }],
    ticks: [38, 66].flatMap((y, i) => ticks([[-290, y], [190 - i * 90, y - 3]], [TEAL, PERI, RED], 826 + i, { gap: 32, long: 26, wide: 6, stray: 1.5 })),
  },
  plain: {
    shape: slipOf(680, 220, 827), ink: GOLD, under: PLUM, slip: [9, 10], rough: 9,
    letters: [{ path: SAID.high[2], x: 56, y: -38, size: 0.6, ink: PLUM }, { path: SAID.pressure[2], x: 23, y: 42, size: 0.6, ink: PLUM }],
  },
  /* One on its own, the way they fall out of people. */
  ...Object.fromEntries((["noncompliant", "idiopathic", "contraindicated", "hypertension"] as const).map((key, i) => {
    const wide = SAID[key][0] * 0.46;
    const [ink, slip, line] = ([[CREAM, RED, PLUM], [STRAW, PLUM, RED], [CREAM, TEAL, PLUM], [CREAM, ORANGE, PLUM]] as const)[i];
    return [`term${i}`, { shape: slipOf(wide + 60, 92, 831 + i), ink, under: slip, slip: [8, 8], rough: 8, letters: [{ path: SAID[key][2], x: 0, y: 0, size: 0.46, ink: line }] } satisfies Cut];
  })),
});
/**
 * Somebody saying hello. The paper opens from the end of its tail, which is
 * at 0,0; `turn` is the way it stands from there, 0 straight up.
 */
export function hello(who: number, open: number, turn = 0, size = 1): Bit[] {
  return said(`hello${who}`, HELLO[who][1], open, turn, size, Math.max(104, SAID[HELLO[who][0]][1] * SIZE + 52));
}
const said = (name: string, paper: number, open: number, turn: number, size: number, high = 116, wide = 0): Bit[] => {
  if (open < 0.02) return [];
  const out = 40 + (Math.abs(Math.cos(turn)) * high + Math.abs(Math.sin(turn)) * wide) / 2;
  return hang(place(0, 0, 0, size * open), [
    { name: `tail${paper}`, at: place(Math.sin(turn) * 40, -Math.cos(turn) * 40, turn) }, { name, at: place(Math.sin(turn) * out, -Math.cos(turn) * out) },
  ]);
};

/**
 * The doctor's card. `flip` 0 is the side with the long word on it, 1 is the
 * side that is plain. The heart on that side beats too hard, `t` seconds in,
 * and then as `calm` goes to 1, not so hard. It turns over on its long edge.
 */
export function card(flip: number, t: number, calm: number): Bit[] {
  const wide = Math.max(0.03, Math.abs(Math.cos(flip * Math.PI)));
  const lift = Math.sin(flip * Math.PI);
  const paper = { name: flip < 0.5 ? "long" : "plain", at: place(0, -lift * 26, 0, 1 + lift * 0.06, wide) };
  if (flip < 0.5) return [paper];
  const beat = 1 + mix(0.17, 0.08, calm) * Math.max(0, Math.sin(t * mix(9.5, 7.4, calm))) ** 3;
  return [
    paper,
    ...Array.from({ length: 7 }, (_, i): Bit => { const a = -2.4 + i * 0.8; const r = 88 + (beat - 1) * 130; return { name: "drop", at: place(-232 + Math.cos(a) * r, (-2 + Math.sin(a) * r * 0.86) * wide, a + Math.PI / 2, 0.8 * (1 - calm * 0.55) * wide) }; }),
    { name: "heart", at: place(-232, 0, -0.05, 0.98 * beat, 0.98 * beat * wide) },
  ];
}

/* --------------------------------------------------------------- the hands */
/* From above, the back of the hand, fingers up, the thumb on the right. */
const PALM: Point[] = [
  [-33, 26, 1], [-48, -26], [-58, -66], [-68, -118], [-58, -134], [-45, -124], [-36, -80, 1], [-38, -148], [-26, -164], [-13, -150], [-11, -86, 1], [-7, -164], [6, -180], [19, -164], [16, -84, 1], [34, -146], [48, -156], [57, -142], [44, -70],
  [54, -44], [84, -76], [100, -78], [102, -60], [72, -10], [44, 14], [34, 26, 1],
];
const TIPS = [[-60, -121], [-26, -150], [6, -166], [48, -142], [92, -68]] as const;
const guest = (who: number, skin: readonly [ink: string, slip: string, line: string, nail: string], sleeve: readonly [ink: string, slip: string, inks: readonly string[]] | null, extra: Partial<Cut> = {}, long = 470) => {
  const [ink, slip, line, nail] = skin;
  cuts[`back${who}`] = {
    shape: PALM, ink, under: slip, slip: [-7, 7], rough: 6, ...extra,
    ticks: [mark(-24, -58, 1.75, 22, 5, line), mark(4, -62, 1.57, 24, 5, line), mark(30, -56, 1.35, 22, 5, line), ...(extra.ticks ?? [])], dots: [...TIPS.map(([x, y]): Dot => ({ x, y, r: 6.5, ink: nail })), ...(extra.dots ?? [])],
  };
  const bare: Point[] = [[-32, 6, 1], [32, 6, 1], [46, 200], [50, long, 1], [-50, long, 1], [-46, 200]];
  const worn: Point[] = [[-52, 0, 1], [0, 8], [52, 0, 1], [62, 200], [68, long - 40, 1], [-68, long - 40, 1], [-62, 200]];
  cuts[`fore${who}`] = { shape: bare, ink, under: slip, slip: [-8, 4], rough: 8, ticks: ticks([[0, 60], [4, long - 30]], [line], 840 + who, { gap: 60, long: 22, wide: 5 }) };
  if (sleeve) cuts[`sleeve${who}`] = { shape: worn, ink: sleeve[0], under: sleeve[1], slip: [-9, -8], rough: 9, ticks: [...ticks([[-26, 40], [-30, long - 60]], sleeve[2], 850 + who, { gap: 40, long: 28, wide: 7 }), ...ticks([[28, 34], [32, long - 60]], sleeve[2], 860 + who, { gap: 40, long: 28, wide: 7 }), mark(0, 18, 0.02, 84, 7, sleeve[2][0])] };
};
/** A ring round a wrist. */
const bangle = (y: number, ink: string): { shape: readonly Point[]; ink: string } => ({ shape: [[-38, y - 7, 1], [38, y - 9, 1], [38, y + 7, 1], [-38, y + 9, 1]], ink });
guest(0, [BARK, RED, BROWN, TAN], null, { inlays: [bangle(12, GOLD), bangle(-8, RED)] });
guest(1, [BROWN, PLUM, BARK, SAND], [TEAL, MINT, [MINT, STRAW]]);
/* Henna. */
guest(2, [TAN, BARK, BARK, RED], [VIOLET, PLUM, [GOLD, PERI]], { ticks: [mark(4, -112, 1.57, 26, 5, BARK), mark(34, -106, 1.3, 24, 5, BARK), mark(-26, -108, 1.6, 24, 5, BARK), ...about(0, -24, 20, 8, 12, [BARK], 5)], dots: [{ x: 0, y: -24, r: 7, ink: BARK }, { x: 6, y: -134, r: 4, ink: BARK }, { x: -26, y: -126, r: 4, ink: BARK }] });
guest(4, [BROWN, RED, BARK, SAND], null, { inlays: [bangle(8, MINT)] });
guest(5, [PEACH, RED, RED, CREAM], [RED, PLUM, [ORANGE, STRAW]]);
/* A kara. */
guest(6, [BROWN, PLUM, BARK, SAND], [CREAM, PERI, [PERI, STRAW]], { inlays: [bangle(14, PERI)] });
guest(7, [BARK, RED, BROWN, ORANGE], null, { inlays: [bangle(16, ORANGE), bangle(0, MINT), bangle(-15, GOLD)] });
guest(8, [SAND, RED, RED, CREAM], [CREAM, RED, [RED, GOLD]]);
/* The doctor's, which comes from further off. */
guest(9, [BROWN, BARK, BARK, SAND], [CREAM, PERI, [PERI, STRAW]], {}, 900);

/* ---------------------------------------------------- what they brought it in */
const dish = (r: number, ink: string, slip: string, seed: number, extra: Partial<Cut>): Cut => ({ shape: round(0, 0, r, seed), ink, under: slip, slip: [-8, 9], rough: 8, ...extra });
Object.assign(cuts, {
  /* Damper, out of the coals. */
  dish0: dish(78, TAN, BARK, 871, { inlays: [{ shape: [[-60, -8, 1], [0, -14], [60, -6, 1], [60, 8, 1], [0, 4], [-60, 8, 1]], ink: CREAM }, { shape: [[-8, -60, 1], [8, -60, 1], [6, 60, 1], [-8, 60, 1]], ink: CREAM }], ticks: [...about(0, 0, 54, 12, 20, [BROWN, CREAM, BARK], 7, 1.3), ...about(0, 0, 32, 6, 16, [BROWN, STRAW], 6, 1)] }),
  /* A mug of tea, black. */
  dish1: { shape: [...round(0, 0, 60, 872)], ink: CREAM, under: PLUM, slip: [-8, 9], rough: 8, inlays: [{ shape: [[48, -22, 1], [92, -26], [96, 24], [50, 22, 1], [52, 8, 1], [78, 8], [76, -10], [52, -8, 1]], ink: TEAL }, { shape: round(0, 0, 61, 873), ink: TEAL }, { shape: round(0, 0, 53, 874), ink: CREAM }, { shape: round(1, 1, 45, 875), ink: BARK }], ticks: [mark(-12, -16, -0.5, 26, 6, BROWN), mark(12, 14, -0.4, 30, 6, ORANGE)] },
  /* Dates. */
  dish2: dish(80, MINT, PLUM, 876, { inlays: Array.from({ length: 6 }, (_, i) => { const a = (i / 6) * TAU; const [c, s] = [Math.cos(a), Math.sin(a)]; return { shape: ([[-12, -26], [12, -26], [15, 0], [11, 26], [-11, 26], [-15, 0]] as const).map(([x, y]): Point => [c * 42 - s * x + c * y * 0.9, s * 42 + c * x + s * y * 0.9]), ink: i % 2 ? BARK : BROWN }; }), ticks: [...about(0, 0, 42, 6, 24, [ORANGE, STRAW], 5), ...about(0, 0, 71, 14, 10, [TEAL, CREAM], 6)] }),
  /* Fairy bread. */
  dish4: { shape: [[-84, 52, 1], [-6, -78, 1], [88, 46, 1], [70, 62], [-66, 68]], ink: CREAM, under: ORANGE, slip: [-7, 9], rough: 8, ticks: Array.from({ length: 34 }, ((roll) => (_, i): Tick => { const v = Math.sqrt(roll(0.04, 0.94)); return mark(mix(0, roll(-70, 70), v), mix(-62, 50, v), roll(0, 3), 13, 7, [RED, TEAL, GOLD, VIOLET, MINT, ORANGE][i % 6]); })(dice(877))) },
  /* Coffee, small and strong, and two almond biscuits. */
  dish5: dish(74, PERI, PLUM, 878, { inlays: [{ shape: round(-14, 4, 46, 879), ink: CREAM }, { shape: round(-14, 4, 34, 880), ink: BARK }, { shape: [[34, -50], [58, -40], [62, -14], [46, -20]], ink: STRAW }, { shape: [[52, 4], [66, 20], [52, 44], [44, 26]], ink: STRAW }], ticks: [mark(-22, -4, -0.6, 22, 6, BROWN), mark(-8, 14, -0.5, 24, 6, ORANGE), ...about(0, 0, 66, 12, 9, [CREAM, VIOLET], 6)] }),
  /* Chai, and something fried to go with it. */
  dish6: dish(82, ORANGE, PLUM, 881, { inlays: [{ shape: round(-20, -14, 42, 882), ink: GOLD }, { shape: round(-20, -14, 32, 883), ink: TAN }, { shape: [[22, 12, 1], [66, 20, 1], [30, 60, 1]], ink: STRAW }, { shape: [[-22, 40, 1], [16, 32, 1], [2, 72, 1]], ink: STRAW }], ticks: [mark(-28, -22, -0.5, 20, 6, CREAM), mark(-12, -8, -0.5, 24, 6, BROWN), mark(38, 32, 0.6, 18, 5, BROWN), mark(-2, 48, 0.9, 18, 5, BROWN), ...about(0, 0, 73, 16, 9, [RED, GOLD], 6)] }),
  /* Injera, for everyone to eat from. */
  dish7: dish(94, SAND, PLUM, 884, { inlays: [{ shape: round(-38, -30, 27, 885), ink: RED }, { shape: round(36, -36, 25, 886), ink: GOLD }, { shape: round(44, 26, 26, 887), ink: BARK }, { shape: round(-34, 38, 27, 888), ink: TEAL }, { shape: round(2, 2, 22, 889), ink: CREAM }], ticks: [...about(-38, -30, 13, 5, 12, [ORANGE, GOLD], 6), ...about(36, -36, 12, 5, 11, [ORANGE, CREAM], 6), ...about(44, 26, 12, 5, 11, [BROWN, ORANGE], 6), ...about(-34, 38, 13, 5, 12, [MINT, STRAW], 6), ...about(0, 0, 84, 22, 7, [TAN, BROWN], 6)] }),
  /* Dumplings in a steamer. */
  dish8: dish(84, STRAW, BARK, 890, { inlays: [{ shape: round(0, 0, 68, 891), ink: BROWN }, ...([[-28, -24], [28, -26], [-26, 28], [30, 26]] as const).map(([x, y], i) => ({ shape: round(x, y, 27, 892 + i, 9, 0.06), ink: CREAM }))], ticks: [...([[-28, -24], [28, -26], [-26, 28], [30, 26]] as const).flatMap(([x, y]) => about(x, y, 11, 6, 12, [ORANGE, STRAW], 4.5)), ...about(0, 0, 77, 18, 12, [ORANGE, BROWN], 6, 1.57)] }),
});

/* ----------------------------------------------------------------- the mat */
/** Strips of paper, woven. `on` 0 to 1 lays them; `off` 0 to 1 draws them out
 *  again. Each goes over one and under the next, all the way. */
export function weave({ context, w, h, scale, W, H }: Frame, on: number, off: number) {
  const [cols, rows] = [Math.max(5, Math.round(W / 150)), Math.max(5, Math.round(H / 150))];
  const [cw, rh] = [w / cols, (H * scale) / rows];
  const top = (h - H * scale) / 2;
  const gone = (p: number, i: number, n: number, late: number) => smooth(span(p, late + (i / n) * 0.3, late + 0.32 + (i / n) * 0.3));
  /** How far each strip still has to come, or has gone. */
  const down = Array.from({ length: cols }, (_, i) => { const k = (i * 5) % cols; return ((i % 2 ? 1 : -1) * (1 - gone(on, k, cols, 0)) + (i % 2 ? -1 : 1) * gone(off, k, cols, 0.38)) * h * 1.1; });
  const across = Array.from({ length: rows }, (_, j) => ((j % 2 ? 1 : -1) * (1 - gone(on, j, rows, 0.36)) + (j % 2 ? -1 : 1) * gone(off, j, rows, 0)) * w * 1.1);
  context.setTransform(1, 0, 0, 1, 0, 0);
  /* A strip, with ticks along it the way it runs. */
  const strip = (x: number, y: number, long: number, wide: number, upright: boolean, ink: string, tick: string, seed: number) => {
    const piece = (from: number, off_: number, length: number, thick: number, n: number) => (upright ? sheet(x + off_, y + from, thick, length, scale, n) : sheet(x + from, y + off_, length, thick, scale, n));
    context.fillStyle = PLUM;
    context.fill(piece(0, 0, long, wide, seed));
    context.fillStyle = ink;
    context.fill(piece(0, 9 * scale, long, wide - 16 * scale, seed + 3));
    context.fillStyle = tick;
    for (let n = 0; n * 74 * scale < long; n += 1) {
      const odd = (n * 7 + seed * 5) % 11;
      context.fill(piece((n * 74 + odd * 4) * scale, wide * (0.24 + ((n + seed) % 3) * 0.22), (24 + odd * 2) * scale, 6 * scale, seed + n));
    }
  };
  const edge = 20 * scale;
  const upright = (i: number) => strip(i * cw, top - edge + down[i], H * scale + edge * 2, cw, true, TEAL, i % 3 ? MINT : STRAW, i);
  if (on >= 1 && off <= 0) { context.fillStyle = PLUM; context.fillRect(0, 0, w, h); }
  down.forEach((y, i) => { if (Math.abs(y) < h * 1.09) upright(i); });
  across.forEach((x, j) => { if (Math.abs(x) < w * 1.09) strip(x - edge, top + j * rh, w + edge * 2, rh, false, VIOLET, PERI, 20 + j); });
  /* Where the one going down is on top. */
  down.forEach((dy, i) => {
    context.save();
    context.beginPath();
    across.forEach((dx, j) => { if ((i + j) % 2 === 0 && Math.abs(dx) < w * 0.99) context.rect(Math.round(i * cw - edge), Math.round(top + j * rh - 4 * scale), Math.round(cw + edge * 2), Math.round(rh + 8 * scale)); });
    context.clip();
    if (Math.abs(dy) < h * 1.09) upright(i);
    context.restore();
  });
}

/* -------------------------------------------------------------- the chapter */
/** Round the mat: along the near side, then the far side. The second and
 *  third are an elder and a child. */
const ROUND = [6, 0, 4, 7, 2, 5, 1, 8] as const;
/** The one who does not say. */
const QUIET = 6;
/** Where the doctor puts the card down, turns it, and takes it away. */
const [CARD, TURN, DONE] = [9, 13.6, 19] as const;
export function understood(frame: Frame, s: number) {
  const { W, H, tall, middle, lens, put } = frame;
  weave(frame, span(s, 0, 2.4), 0);
  if (s < 1.8) return;
  const view = lens([0, 0, mix(1, 1.035, smooth(span(s, 2, 24)))], 1, Math.sin(s * 0.11) * 0.006);
  const size = tall ? 0.96 : 1;
  const pause = smooth(span(s, 19.6, 20.6)) * (1 - smooth(span(s, 24.4, 25.4)));
  const spots = ROUND.map((who, i) => {
    const near = i < 4;
    const n = i % 4;
    /* Which way they reach in from, and where they put it. */
    return tall ? { who, turn: near ? Math.PI / 2 : -Math.PI / 2, x: (near ? -1 : 1) * (W / 2 - 128), y: (n - 1.5) * Math.min(330, H * 0.23) + (near ? -26 : 26) }
      : { who, turn: near ? Math.PI : 0, x: (n - 1.5) * Math.min(410, W * 0.235) + (near ? -30 : 30), y: (near ? -1 : 1) * (H / 2 - 134) };
  });
  const comes = (i: number) => 1.9 + ((i * 3) % 8) * 0.6;
  const leaves = (i: number) => 24.9 + ((i * 5) % 8) * 0.14;
  const papers: Bit[] = [];
  const hands: Bit[] = [];
  const dishes: Bit[] = [];
  spots.forEach(({ who, turn, x, y }, i) => {
    const from = comes(i);
    const into = smooth(span(s, from, from + 0.9)) * (1 - smooth(span(s, leaves(i), leaves(i) + 0.9)));
    if (into <= 0.001) return;
    const back = 1 - into;
    /* Out of the frame is behind each of them, whichever way they face. */
    const out: Place = place(x, y, turn);
    const bump = 1 + 0.08 * Math.max(0, 1 - Math.abs(s - from - 0.9) * 7);
    dishes.push({ name: `dish${who}`, at: under(out, place(0, back * 520, i * 0.7 - turn, size * bump)) });
    /* It lets go, and rests at the side. When the long word comes it draws
       back; when the word is turned over it comes in again. */
    const free = smooth(span(s, from + 1, from + 1.7)) * (1 - smooth(span(s, leaves(i) - 0.7, leaves(i) - 0.1)));
    const wary = smooth(span(s, CARD + 1.1, CARD + 1.9)) * (1 - smooth(span(s, TURN + 0.8 + i * 0.09, TURN + 1.5 + i * 0.09)));
    const met = (i === 1 || i === 2) ? smooth(span(s, 19.4, 20.6)) * (1 - smooth(span(s, leaves(i) - 1, leaves(i) - 0.3))) : 0;
    const [rx, ry, rt] = [112 * free, 78 + free * -6 + wary * 92 + back * 520 + Math.sin(s * 1.1 + i * 2) * 2 * free, -0.16 * free + Math.sin(s * 1.3 + i) * 0.012];
    /* An old hand, and a small one that takes it. */
    const to = tall ? [i === 1 ? 24 : 24, 0] : [0, 24];
    const mate = spots[i === 1 ? 2 : 1];
    const [cx, cy] = [(x + mate.x) / 2 + to[0] * 1.2, (y + mate.y) / 2 + to[1] * 1.2];
    const rest = under(out, place(rx, ry, rt));
    const hold = under(place(cx, cy, turn + (i === 1 ? -1 : 1) * (tall ? -1 : 1) * 0.86), place((i === 1 ? 1 : -1) * 10, 74));
    const at: Place = met > 0 ? [0, 1, 2, 3, 4, 5].map((k) => mix(rest[k], hold[k], met)) as unknown as Place : rest;
    const own = (who === 4 ? 0.74 : 0.96) * size;
    const limb = hang(under(at, place(0, 0, 0, own)), [{ name: `fore${who}`, at: place(0, 0) }, { name: `back${who}`, at: place(0, 0) }, ...(cuts[`sleeve${who}`] ? [{ name: `sleeve${who}`, at: place(0, 44) }] : [])]);
    if (who === 4) hands.push(...limb); else hands.unshift(...limb);
    /* Hello; and later the same thing, back. */
    const mouth = under(out, place(-20, -96));
    const greet = Math.min(1.06, pop((s - from - 1.25) * 1.3)) * (1 - smooth(span(s, 8.2 + i * 0.05, 8.7 + i * 0.05)));
    const small = tall ? 0.74 : 0.86;
    const wide = SAID[HELLO[who][0]][0] * SIZE + 74;
    papers.push(...hang(place(mouth[4], mouth[5], Math.sin(s * 1.6 + i) * 0.02), said(`hello${who}`, HELLO[who][1], greet, turn, Math.min(small, tall ? (W * 0.36) / wide : 1), Math.max(104, SAID[HELLO[who][0]][1] * SIZE + 52), wide)));
    /* The ones at the ends ask what it means. Everyone's middle is taken up
       with the card. */
    if (i % 4 === 0 || i === 3 || (tall && i === 7)) {
      const asks = Math.min(1.06, pop((s - CARD - 1.9 - i * 0.09) * 1.3)) * (1 - smooth(span(s, TURN - 0.5, TURN)));
      papers.push(...hang(place(mouth[4], mouth[5]), said(who === 2 ? "askarabic" : "ask", 1, asks, turn, tall ? 0.74 : 0.86, 126, 110)));
    }
    /* Then they have it. */
    const got = Math.min(1.1, pop((s - TURN - 1.9 - ((i * 3) % 8) * 0.17) * 1.4)) * (1 - smooth(span(s, 24, 24.6)));
    if (got > 0.02) hands.push({ name: "heart", at: under(under(at, place(-2 * own, -34 * own)), place(0, 0, -Math.atan2(at[1], at[0]), 0.56 * own * got * (1 + 0.1 * Math.max(0, Math.sin(s * 3.7 + i * 0.2)) ** 4))) });
    if (i === QUIET) {
      const open = Math.min(1.04, pop((s - 20.2) * 0.9)) * (1 - smooth(span(s, 24.3, 24.8)));
      papers.push(...hang(place(mouth[4], mouth[5]), said("unsaid_", 3, open, turn, tall ? 0.8 : 1.1, 116, 250)));
      /* Not a word. A sprig of wattle, put down beside it. */
      const laid = smooth(span(s, 22, 23));
      if (laid > 0) {
        const [sx, sy] = tall ? [mouth[4] - 170, mouth[5] + 236] : [mouth[4] + 210, mouth[5] - 96];
        const gone = smooth(span(s, 25, 25.8));
        const [bx, by] = [sx + (1 - laid) * W * 0.62, sy - gone * H * 0.3];
        dishes.push(...hang(place(bx, by, -0.9 + (1 - laid) * 0.3, 0.6 * (1 - gone)), wattle(30, { joints: 3, bend: 0.12, seed: 97, size: 1, wind: 0 })));
        const lets = smooth(span(s, 23.2, 24.2));
        if (lets < 1) hands.push(...limbOf(9, place(sx + 78 + (1 - laid) * W * 0.62 + lets * W * 0.55, sy + 82 + lets * 30, -1.3)));
      }
    }
  });
  put(view, dishes);
  put(view, papers);
  put(view, hands);

  /* The card, and the hand it is in. */
  const down = smooth(span(s, CARD, CARD + 1.1));
  const off = smooth(span(s, DONE - 0.1, DONE + 1));
  if (down > 0 && off < 1) {
    const flip = smooth(span(s, TURN, TURN + 0.9));
    const big = tall ? Math.min(0.86, (W - 470) / 680) : 1;
    const [hx, hy] = [(1 - down) * (tall ? 0 : W * 0.8), (1 - down) * (tall ? H * 0.8 : 40)];
    const at = place(hx + off * (tall ? 0 : W * 0.9), hy + off * (tall ? H * 0.9 : 0), -0.03 + flip * 0.05 + (1 - down) * 0.2, big);
    const lift = Math.sin(flip * Math.PI);
    put(view, hang(at, card(flip, s - TURN, smooth(span(s, TURN + 2, TURN + 4.6)))));
    const rest = smooth(span(s, CARD + 1.3, CARD + 2)) * (1 - smooth(span(s, TURN - 0.8, TURN - 0.1))) + smooth(span(s, TURN + 1.1, TURN + 1.9)) * (1 - smooth(span(s, DONE - 0.8, DONE - 0.1)));
    const hand = tall ? place(at[4] + 60, at[5] + 236 * big + rest * 60 - lift * 40, -0.1) : place(at[4] + 470 * big + rest * 46, at[5] + 26 - lift * 40, -Math.PI / 2 + 0.12);
    put(view, limbOf(9, hand));
  }
  if (pause > 0) put(middle, petals(s, W, H, 0.4 * pause, () => true, 0.8));
}
/** Somebody's arm from above, reaching the way it is turned. */
const limbOf = (who: number, at: Place): Bit[] => hang(at, [{ name: `fore${who}`, at: place(0, 0) }, { name: `back${who}`, at: place(0, 0) }, { name: `sleeve${who}`, at: place(0, 44) }]);
