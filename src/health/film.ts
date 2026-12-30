/**
 * The film. One take, about half a minute, on one thread of golden wattle.
 *
 *   Into the crocodile's mouth. In the dark a wattle grows and flowers. The
 *   flowers turn over and are a person; the person is everyone in turn, then
 *   opens her arms and is a butterfly; the butterfly is many; they are the
 *   birds of the country they fly over; the birds are one black cockatoo.
 *   She opens her wings and is a storm of wattle, and when it clears we back
 *   out of the crocodile, and everyone is aboard.
 *
 * `film` is a function of time and nothing else, so any frame can be drawn on
 * its own. Units are the same as the page's: about 1000 x 760 always fits.
 */
import { bird, BIRD_KINDS, butterfly, cockatoo, emu, kangaroo, monarch, person, pop, tree, wattle, type Stance } from "./cast";
import { paint, type Art as CrocArt, type Guests, type Pose } from "./croc";
import { GOLD, MINT, PLUM, TEAL } from "./ink";
import { dice } from "./paper";
import { become, clamp, hang, lay, mix, place, smooth, span, under, type Art, type Bit, type Place } from "./puppet";

export interface Stage {
  /** Canvas size, in canvas pixels. */
  w: number;
  h: number;
  /** The page's own framing of the crocodile, in canvas pixels. */
  unit: number;
  hingeX: number;
  hingeY: number;
  /** How far the crocodile's space reaches above the hinge, in its units. */
  top: number;
  /** How tall the bars are when they are shut. */
  bar: number;
}
export interface Look { x: number; y: number }

/** When each thing happens, in seconds. */
export const AT = {
  dive: 0.3,
  grow: 1.1,
  gather: 4.3,
  faces: 5.9,
  arms: 12,
  butterfly: 12.9,
  many: 15.7,
  land: 17.8,
  birds: 18.2,
  cockatoo: 23.1,
  dusk: 23.3,
  wings: 25.4,
  storm: 29.4,
  aboard: 30.7,
  back: 32.3,
  page: 35.1,
} as const;
/** Skipping lands here: the storm, and then everyone. */
export const SKIP_TO = AT.storm + 0.5;

const TAU = Math.PI * 2;
/** The middle of the open mouth, in the crocodile's units. */
const MOUTH = { x: -430, y: -120 } as const;

/* ------------------------------------------------------- everyone aboard */
/** `hands` is which of theirs they wave: never one that would cross a face. */
interface Seat { who: number; x: number; size: number; at: number; hands: readonly [number, number] }
const SEATS: readonly Seat[] = [
  { who: 4, x: -306, size: 0.2, at: 0.8, hands: [0, 1] },
  { who: 3, x: -376, size: 0.265, at: 0.68, hands: [0, 0] },
  { who: 7, x: -556, size: 0.35, at: 0.44, hands: [0, 0] },
  { who: 1, x: -634, size: 0.4, at: 0.56, hands: [1, 0] },
  { who: 0, x: -466, size: 0.32, at: 0.3, hands: [0, 0] },
];

const greet = (t: number, { who, hands: [left, right] }: Seat): Stance => {
  const up = smooth(span(Math.sin(t * 0.8 + who * 1.7), 0.1, 0.6)) * (1 + Math.sin(t * 8 + who) * 0.16);
  return { arms: 0.28 + Math.sin(t * 1.1 + who) * 0.04, bend: 0.3, nod: Math.sin(t * 1.3 + who * 2) * 0.06, wave: [up * left, up * right] };
};

/**
 * The crocodile's company. `t` is seconds since they began to arrive; `life`
 * 0 holds everything still. Nothing grows or settles higher than `top`.
 */
export function company(context: CanvasRenderingContext2D, art: Art, t: number, life: number, top: number): Guests {
  const clock = life ? t : 2.2;
  const tall = Math.min(1, (top - 190) / 680);
  const view = (): Place => { const m = context.getTransform(); return [m.a, m.b, m.c, m.d, m.e, m.f]; };
  return {
    bird: { x: -238, size: 0.44 },
    behind() {
      const at = view();
      const wind = clock * 1.2 * life;
      const since = t - 1.1;
      lay(context, art, hang(place(214, -170, 0.1), wattle(since - 0.5, { joints: 5, bend: 0.03, seed: 14, size: 0.62 * tall, wind })), at);
      lay(context, art, hang(place(40, -180, -0.1), wattle(since, { joints: 5, bend: -0.1, seed: 9, size: 0.72 * tall, wind: wind + 1 })), at);
      lay(context, art, hang(place(128, -190, 0.05), wattle(since - 0.25, { joints: 6, bend: 0.05, seed: 5, size: 0.8 * tall, wind: wind + 2 })), at);
    },
    aboard(low) {
      const at = view();
      for (const seat of SEATS) {
        const { who, x, size, at: late } = seat;
        const up = pop(t - late);
        if (up > 0.02) lay(context, art, hang(place(x * Math.cos(low), x * Math.sin(low) - 2, 0, size, size * up), person(who, greet(clock, seat))), at);
      }
    },
    atop(up) {
      const at = view();
      /* Small birds along the snout, upright whatever the jaw does. */
      for (const [i, [x, y, kind]] of ([[-560, -92, 6], [-470, -102, 0], [-372, -116, 1]] as const).entries()) {
        const here = pop(t - 2.4 - i * 0.16);
        if (here < 0.02) continue;
        const spot = under(place(0, 0, up), place(x, y));
        const flit = Math.max(0, Math.sin(clock * 0.7 + i * 2.1)) ** 30 * life;
        lay(context, art, hang(place(spot[4], spot[5] - 26 - flit * 30 - (1 - here) * 160, -0.3, 0.27 * Math.min(1, here)), bird(kind, flit > 0.02 ? Math.sin(clock * 20) : -0.42, 0)), at);
      }
      /* She comes in with her wings spread, folds them, and now and then
         opens them again. */
      const land = smooth(span(t, 2.1, 3.9));
      const stretch = Math.max(0, Math.sin(clock * 0.42 - 3.2)) ** 6 * life;
      const open = clamp(1 - smooth(span(t, 3.4, 4.3)) + stretch * 0.8);
      if (land > 0) {
        const beat = Math.sin(clock * 5) * (1 - land) + Math.sin(clock * 2.6) * stretch * 0.5;
        lay(context, art, hang(place(mix(-620, 150, land), mix(-1150, -330, land) - Math.sin(land * Math.PI) * 40, (1 - land) * 0.4 + Math.sin(clock * 0.9) * 0.015 * life, mix(0.72, 0.46, land)),
          cockatoo({ open, beat, crest: 0.25 + stretch * 0.75, fan: 0.1 + open * 0.9, nod: Math.sin(clock * 0.8) * 0.06 * life })), at);
      }
      /* Butterflies over the gold. */
      for (let i = 0; i < 5; i += 1) {
        const here = clamp(pop(t - 1.9 - i * 0.14), 0, 1.1);
        if (here < 0.02) continue;
        const s = clock * (0.5 + i * 0.07) + i * 1.9;
        const [x, y] = [[-664, -480], [-120, -470], [-660, -372], [-30, -540], [-190, -560]][i];
        lay(context, art, hang(place(mix(-430, x, Math.min(1, here)) + Math.sin(s) * 26, mix(-340, Math.max(y, 90 - top), Math.min(1, here)) + Math.cos(s * 1.4) * 20, Math.sin(s) * 0.4 + 0.2, 0.16 + (i % 2) * 0.07), butterfly(i, 0.55 + 0.45 * Math.cos(clock * (7 + i) + i))), at);
      }
    },
  };
}

/* ----------------------------------------------------------- the camera */
/** Where the crocodile is drawn when the camera is `p` of the way in. */
export function dive({ w, h, unit, hingeX, hingeY }: Stage, p: number): Place {
  const close = Math.max(h / 330, w / 460);
  const scale = unit * (close / unit) ** p;
  const [x, y] = [mix(hingeX + MOUTH.x * unit, w / 2, smooth(p)), mix(hingeY + MOUTH.y * unit, h / 2, smooth(p))];
  return place(x - MOUTH.x * scale, y - MOUTH.y * scale, 0, scale);
}

/** A value that eases from key to key: [when, value] in order. */
const track = (t: number, keys: ReadonlyArray<readonly [number, number]>) => {
  let i = 0;
  while (i < keys.length - 1 && t > keys[i + 1][0]) i += 1;
  if (i === keys.length - 1) return keys[i][1];
  return mix(keys[i][1], keys[i + 1][1], smooth(span(t, keys[i][0], keys[i + 1][0])));
};

/* ------------------------------------------------------------ the shots */
const roll = dice(77);
/** Specks of wattle in the air, at every depth. */
const MOTES = Array.from({ length: 46 }, () => ({ x: roll(-0.6, 0.6), y: roll(0, 1), depth: roll(0.25, 1.5), turn: roll(0, TAU), kind: Math.floor(roll(0, 5)) }));
const motes = (t: number, W: number, H: number, rise: number, size: number, way = 1): Bit[] => MOTES.map(({ x, y, depth, turn, kind }) => {
  const down = ((y + (t * rise * depth) / 900) % 1 + 1) % 1;
  return { name: ["pomA", "fleckA", "pomC", "fleckA", "pomB"][kind], at: place(x * W * 1.1 + Math.sin(t * 0.7 + turn) * 30 * way, (down - 0.5) * (H + 200), turn + t * 0.5 * depth, depth * size * (kind % 2 ? 0.7 : 0.17)) };
});

/* Everyone, one part at a time: [when, head, top, legs]. */
const FACES: ReadonlyArray<readonly [number, number, number, number]> = (() => {
  const order = [4, 8, 3, 2, 1, 7, 6, 5, 0];
  const list: Array<readonly [number, number, number, number]> = [[0, order[0], order[0], order[0]]];
  let when = 0.35;
  for (let i = 1; i < order.length; i += 1) {
    const [a, b] = [order[i - 1], order[i]];
    const quick = i === order.length - 1 ? 0.24 : mix(0.22, 0.13, i / order.length);
    list.push([when, b, a, a], [when + quick, b, b, a], [when + quick * 2, b, b, b]);
    when += quick * 2 + mix(0.5, 0.22, i / order.length);
  }
  return list;
})();
const FLIP = 0.22;

function everyone(t: number): Bit[] {
  let step = 0;
  while (step < FACES.length - 1 && t >= FACES[step + 1][0]) step += 1;
  const now = FACES[step];
  const past = FACES[Math.max(0, step - 1)];
  const turn = span(t, now[0], now[0] + FLIP);
  const arms = pop((t - (AT.arms - AT.faces)) * 0.9);
  const beat = Math.sin(t * 7) * 0.12 * (1 - arms);
  const stance: Stance = { arms: 0.42 + beat + arms * 1.35, bend: 0.22 + beat - arms * 0.2, nod: Math.sin(t * 5) * 0.05 * (1 - arms) };
  const shown = [1, 2, 3].map((k) => (turn < 0.5 ? past[k] : now[k])) as [number, number, number];
  const turning = [1, 2, 3].map((k) => (step > 0 && past[k] !== now[k] ? Math.max(0.04, Math.abs(Math.cos(turn * Math.PI))) : 1));
  return person(shown, stance).map((bit) => {
    const own = /(back|head|fore)$/.test(bit.name) ? 0 : /(top|arm|hand)$/.test(bit.name) ? 1 : 2;
    return turning[own] === 1 ? bit : { name: bit.name, at: under(place(0, 0, 0, turning[own], 1), bit.at) };
  });
}

const MANY = 22;
function swarm(t: number, W: number, H: number): Bit[][] {
  return Array.from({ length: MANY }, (_, k) => {
    const out = pop(t * 0.7) * 0.9 + t * 0.07;
    const reach = (0.2 + Math.sqrt((k + 0.5) / MANY) * 0.9) * out;
    const turn = k * 2.39996 + t * 0.34;
    const [x, y] = [Math.cos(turn) * reach * W * 0.46, Math.sin(turn) * reach * H * 0.4 + Math.sin(t * 2 + k) * 16];
    return hang(place(x, y, Math.sin(t * 1.1 + k) * 0.5 + (x / W) * 0.8, 0.5 + ((k * 7) % 5) * 0.17), butterfly((k * k + (k >> 2)) % 5, 0.55 + 0.45 * Math.cos(t * (8 + (k % 4)) + k)));
  });
}

/* Where each bird flies: across, down (both in halves of the frame), size. */
const FLOCK: ReadonlyArray<readonly [kind: number, x: number, y: number, size: number]> = [
  [2, 0.02, 0.02, 1.22], [0, -0.52, -0.44, 0.62], [5, 0.56, -0.42, 0.74], [1, -0.56, 0.3, 0.6], [3, 0.66, 0.34, 0.66], [4, -0.12, -0.66, 0.54], [6, 0.22, 0.56, 0.5], [0, -0.92, -0.06, 0.42], [1, 0.9, -0.16, 0.4], [3, -0.3, 0.5, 0.42],
];
function flock(t: number, W: number, H: number): Bit[][] {
  return FLOCK.map(([kind, x, y, size], i) => {
    const drift = Math.sin(t * 0.5 + i * 1.7);
    const laugh = kind === 2 ? smooth(span(t, 1.7, 2.1)) * (1 - smooth(span(t, 3.6, 4))) * (0.75 + 0.25 * Math.sin(t * 22)) : 0;
    const beat = Math.sin(t * (kind === 6 ? 15 : kind === 5 ? 5 : 8 - size * 2) + i * 1.3);
    return hang(place(x * W * 0.46 + drift * 34 + (kind === 2 ? mix(-300, 80, smooth(span(t, 0, 5.4))) : (t - 2) * 9 * (i % 3 - 1)), y * H * 0.4 + Math.cos(t * 0.9 + i) * 18 - beat * 9 * size, -0.06 - laugh * 0.22 + drift * 0.05, size), bird(kind % BIRD_KINDS, beat, laugh));
  });
}

/** Golden wattle all round the frame, growing in from its edges. */
function garland(t: number, W: number, H: number, wind: number, seeds: number): Bit[] {
  const [x, y] = [W / 2, H / 2];
  const from = [
    [-x * 0.98, y + 20, 0.5, 0.02, 1], [x * 0.98, y + 20, -0.5, -0.02, 1], [-x - 10, -y * 0.2, 1.1, 0.14, 0.85], [x + 10, -y * 0.2, -1.1, -0.14, 0.85],
    [-x * 0.4, y + 40, 0.1, 0.16, 0.8], [x * 0.4, y + 40, -0.1, -0.16, 0.8],
  ] as const;
  /* A tall frame has room for more, hanging from the top. */
  const hung = H > W * 1.2 ? ([[-x * 0.62, -y - 30, Math.PI - 0.16, 0.05, 1.15], [x * 0.62, -y - 30, Math.PI + 0.16, -0.05, 1.15], [0, -y - 60, Math.PI, 0.04, 0.8]] as const) : [];
  return [...from, ...hung].flatMap(([fx, fy, turn, bend, size], i) => hang(place(fx, fy, turn), wattle(t - i * 0.16, { joints: 6, bend, seed: seeds + i, size, wind: wind + i })));
}

/** Every change throws up a puff of blossom. */
function puff(t: number, reach: number, seed: number, count = 30): Bit[] {
  if (t <= 0 || t >= 1.5) return [];
  const cast = dice(seed);
  return Array.from({ length: count }, (_, i) => {
    const [turn, far, size, late] = [i * 2.39996 + cast(-0.3, 0.3), cast(0.35, 1), cast(0.34, 0.86), cast(0, 0.16)];
    const out = 1 - (1 - span(t, late, 1.4)) ** 3;
    const grown = Math.min(1, span(t, late, late + 0.22) * 1.2) * (1 - smooth(span(t, 0.65 + late, 1.35 + late * 0.5)));
    return { name: ["pomA", "pomB", "pomC"][i % 3], at: place(Math.cos(turn) * reach * far * out, Math.sin(turn) * reach * far * out * 0.8 + t * t * 90, turn + t * 2, size * grown) };
  });
}

/** Blossom enough to bury the frame. */
function storm(t: number, W: number, H: number): Bit[] {
  const step = 172;
  const [across, down] = [Math.ceil(W / step) + 2, Math.ceil(H / step) + 2];
  const cast = dice(5);
  const list: Array<Bit & { late: number }> = [];
  for (let i = 0; i < across * down; i += 1) {
    const x = ((i % across) - (across - 1) / 2) * step + (Math.floor(i / across) % 2) * step * 0.4 + cast(-24, 24);
    const y = (Math.floor(i / across) - (down - 1) / 2) * step + cast(-24, 24);
    const far = Math.hypot(x / W, y / H);
    const [spin, size, kind] = [cast(0, TAU), cast(1.45, 1.85), Math.floor(cast(0, 3))];
    const grown = clamp(pop((t - far * 0.75) * 1.4), 0, 1.15);
    const gone = smooth(span(t, 1.3 + (0.75 - far) * 0.35, 2.3 + (0.75 - far) * 0.35));
    if (grown < 0.02 || gone >= 1) continue;
    const throwOut = 1 + t * 0.09 + gone * (1.6 + 0.9 / (far + 0.18));
    list.push({ late: far, name: ["pomA", "pomB", "pomC"][kind], at: place(x * throwOut, y * throwOut + (gone ** 2) * 120, spin + gone * 2.4 + t * 0.6 * (i % 2 ? 1 : -1), size * grown * (1 + t * 0.08 + gone * 0.7)) });
  }
  return list.sort((a, b) => b.late - a.late);
}

/* -------------------------------------------------------------- the film */
export interface Reel { art: Art; croc: CrocArt; pose: Pose; look: Look }

export function film(context: CanvasRenderingContext2D, t: number, stage: Stage, { art, croc, pose, look }: Reel) {
  const { w, h, bar } = stage;
  const inner = h - bar * 2;
  const scale = Math.min(w / 1000, inner / 760);
  const [W, H] = [w / scale, inner / scale];
  const middle = place(w / 2 + look.x * -10 * scale, h / 2 + look.y * -7 * scale, 0, scale);
  /* Where a person stands: closer, in a tall frame. */
  const near = clamp(H / W, 1, 1.24);
  const figure = place(0, 366 * near, 0, 0.84 * near);
  /** The lens: how close, and where it is pointed. Nearer things move more. */
  const lens = (depth = 1): Place => {
    const zoom = track(t, [[AT.grow, 1.5], [AT.gather - 0.4, 1], [AT.gather + 0.8, 0.96], [AT.arms, 1.05], [AT.butterfly + 0.6, 0.94], [AT.many, 1.04], [AT.birds, 0.96], [AT.cockatoo, 1.04], [AT.cockatoo + 1.1, 1.04], [AT.wings - 0.2, 1.62], [AT.wings + 1.6, 0.8], [AT.storm, 0.9], [AT.storm + 1.4, 1.02]]);
    const tilt = Math.sin(t * 0.31) * 0.018;
    const y = track(t, [[AT.grow, -170], [AT.gather - 0.4, 0], [AT.cockatoo + 0.5, 0], [AT.cockatoo + 1.3, 90], [AT.wings - 0.2, 196], [AT.wings + 1.6, 24], [AT.storm, 0]]);
    return under(under(middle, place(look.x * -14 * depth, look.y * -9 * depth, tilt, 1 + (zoom - 1) * depth)), place(0, y));
  };
  const flood = (ink: string) => { context.setTransform(1, 0, 0, 1, 0, 0); context.fillStyle = ink; context.fillRect(0, 0, w, h); };
  /** One ground torn up over another, from the bottom of the frame. */
  const tear = (name: string, ink: string, from: number) => {
    const p = smooth(span(t, from, from + 0.95));
    if (p <= 0) return;
    const edge = mix(h + 40 * scale, -160 * scale, p);
    const wide = Math.max(1, w / scale / 1100);
    context.setTransform(1, 0, 0, 1, 0, 0);
    context.fillStyle = ink;
    context.fillRect(0, edge + 60 * scale, w, h);
    lay(context, art, [{ name, at: place(0, 0, -0.012, wide * 1.04, 1) }], place(w / 2, edge, 0, scale));
  };

  /* The way in, and the way out. */
  const boarding = t - AT.aboard;
  if (t < AT.grow + 0.2 || boarding > 0) {
    const p = boarding > 0 ? 1 - smooth(span(t, AT.back, AT.page - 0.1)) : span(t, AT.dive, AT.grow + 0.2) ** 1.7;
    context.setTransform(1, 0, 0, 1, 0, 0);
    context.clearRect(0, 0, w, h);
    context.setTransform(...dive(stage, p));
    paint(context, croc, pose, boarding > 0 ? company(context, art, boarding, 1, stage.top) : {});
  }
  if (t >= AT.dive + 0.35 && t < AT.aboard - 0.1) {
    const shut = span(t, AT.dive + 0.35, AT.grow + 0.12);
    if (shut >= 1) flood(PLUM);
    else {
      const at = dive(stage, span(t, AT.dive, AT.grow + 0.2) ** 1.7);
      const reach = (Math.hypot(w, h) * 1.05) / 290;
      lay(context, art, [{ name: "hole", at: place(0, 0, t * 0.5, 0.02 + shut ** 2.2 * reach) }], place(at[4] + MOUTH.x * at[0], at[5] + MOUTH.y * at[3]));
    }
    tear("tearTeal", TEAL, AT.butterfly - 0.1);
    tear("tearGold", GOLD, AT.land - 0.3);
    tear("tearMint", MINT, AT.dusk);
  }

  const wind = t * 1.1;
  /* Golden wattle, growing out of the dark. */
  if (t > AT.grow - 0.2 && t < AT.butterfly + 2.4) {
    const since = t - AT.grow;
    const lift = smooth(span(t, AT.butterfly - 0.2, AT.butterfly + 1.7));
    const fall = place(0, lift * H * 1.7);
    lay(context, art, motes(since, W, H, -26, smooth(span(since, 0.6, 2.4))), lens(0.6));
    const sun = clamp(pop((t - AT.gather + 1.5) * 0.9), 0, 1.2) * (1 - smooth(span(t, AT.butterfly, AT.butterfly + 0.9)));
    if (sun > 0.02) lay(context, art, [{ name: "sun", at: place(0, -60, t * 0.06, sun * (1 + Math.sin(t * 7) * 0.006 * Number(t > AT.faces && t < AT.arms))) }], lens(0.8));
    lay(context, art, garland(since - 1.5, W, H, wind, 20), under(lens(1.15), fall));
    /* The first stem of all. Its flowers are the first person. */
    const stem = hang(place(-30, H / 2 + 30, -0.02), wattle(since * 1.05, { joints: 6, bend: 0.03, seed: 3, size: 1.08, wind, bloom: 1 }));
    if (t < AT.gather) lay(context, art, stem, lens());
    else if (t < AT.gather + 1.6) {
      const sink = smooth(span(t, AT.gather + 0.1, AT.gather + 1.2));
      const [green, gold] = [stem.filter(({ name }) => !name.startsWith("pom")), stem.filter(({ name }) => name.startsWith("pom"))];
      lay(context, art, green, under(lens(), place(0, sink * H * 1.1)));
      lay(context, art, become(art, gold, hang(figure, everyone(0)), span(t, AT.gather, AT.gather + 1.5), { arc: 0.45 }), lens());
    }
  }

  /* The person, and everyone they are. */
  if (t >= AT.gather + 1.6 && t < AT.butterfly) lay(context, art, hang(figure, everyone(Math.max(0, t - AT.faces))), lens());

  /* Arms, then wings. */
  const flap = (s: number) => clamp(0.6 + 0.42 * Math.cos(s * 4.2), 0.08, 1);
  if (t >= AT.butterfly && t < AT.many + 1.2) {
    const s = t - AT.butterfly;
    lay(context, art, motes(s, W, H, 300, smooth(span(s, 0.3, 1.2)) * (1 - smooth(span(t, AT.land - 0.6, AT.land + 0.2)))), lens(1.2));
    const clap = 1 - smooth(span(t, AT.many - 0.42, AT.many - 0.02));
    const great = hang(place(Math.sin(s * 1.1) * 40, 34 - Math.sin(s * 4.2) * 16 - smooth(span(s, 0.8, 2.6)) * 20, Math.sin(s * 0.9) * 0.12, 1), monarch(Math.max(0.06, flap(s) * clap)));
    /* She is never taken apart. She turns over whole, and is the butterfly. */
    const turn = smooth(span(s, 0.1, 0.95));
    if (turn < 1) lay(context, art, hang(place(0, 0, 0, Math.max(0.04, Math.abs(Math.cos(turn * Math.PI))), 1), turn < 0.5 ? hang(figure, everyone(AT.butterfly - AT.faces)) : great), lens());
    else if (t < AT.many) lay(context, art, great, lens());
    else lay(context, art, become(art, great, swarm(t - AT.many, W, H).flat(), span(t, AT.many, AT.many + 1.2), { arc: 0.5, each: 0.5 }), lens());
  }

  /* The country the birds fly over. It scrolls; they stay with us. */
  if (t > AT.land - 0.4 && t < AT.dusk + 1.6) {
    const s = t - AT.land;
    const sink = smooth(span(t, AT.dusk - 0.1, AT.dusk + 1.3)) * H * 0.9;
    const rise = (late: number) => (1 - pop((s - late) * 0.8)) * H * 0.55 + sink;
    const pass = (speed: number, length: number) => ((-s * speed) % length + length) % length - length / 2;
    const base = H / 2;
    const wide = Math.max(1, W / 1500);
    for (const [name, speed, late, up] of [["ridgeA", 24, 0, 250], ["ridgeB", 54, 0.14, 130]] as const) {
      lay(context, art, [{ name, at: place(140 - s * speed, base - up + rise(late), 0, wide) }], lens(0.4));
    }
    for (let i = 0; i < 7; i += 1) lay(context, art, hang(place(pass(120, W + 900) + i * ((W + 900) / 7) - (i * ((W + 900) / 7) + pass(120, W + 900) > (W + 900) / 2 ? W + 900 : 0), base - 46 + (i % 3) * 26 + rise(0.3 + i * 0.05), Math.sin(wind + i) * 0.02, 0.62 + (i % 3) * 0.16), tree(i + 1, wind)), lens(0.7));
    /* Below, everyone who does not fly. */
    for (const [i, [when, y, size]] of ([[0.7, -40, 0.5], [1.15, -14, 0.62], [1.7, -34, 0.44]] as const).entries()) {
      const run = -W / 2 - 240 + (s - when) * (W * 0.27 + i * 24);
      lay(context, art, hang(place(run, base + y + rise(0.3), 0, size), emu((s + i) * 9)), lens(0.75));
    }
    for (const [i, [when, y, size]] of ([[2, 10, 0.6], [2.45, -12, 0.46]] as const).entries()) {
      const hop = Math.abs(Math.sin((s + i * 0.3) * 4.4));
      lay(context, art, hang(place(-W / 2 - 260 + (s - when) * (W * 0.34), base + y - hop * 90 * size + rise(0.3), -0.08 + hop * 0.02, size), kangaroo(hop)), lens(0.75));
    }
    lay(context, art, [{ name: "ridgeC", at: place(200 - s * 110, base - 24 + rise(0.28), 0, wide) }], lens(0.8));
    for (let i = 0; i < 4; i += 1) {
      const length = W + 1500;
      const x = ((i * (length / 4) - s * 330) % length + length) % length - length / 2;
      lay(context, art, hang(place(x, base + 90 + rise(0.4), 0.14), wattle(9, { joints: 5, bend: 0.1 * (i % 2 ? 1 : -1), seed: 40 + i, size: 0.95, wind: wind * 1.6 + i })), lens(1.3));
    }
  }

  /* Many, and then the birds. */
  if (t >= AT.many + 1.2 && t < AT.cockatoo) {
    const wings = swarm(t - AT.many, W, H);
    const birds = flock(t - AT.birds, W, H);
    const away = smooth(span(t, AT.birds, AT.birds + 1.8));
    for (let k = birds.length * 2; k < MANY; k += 1) if (away < 1) lay(context, art, wings[k], under(lens(), place(0, 0, 0, 1 + away * 2.4)));
    /* Far ones first, so the kookaburra is nearest. */
    for (let i = birds.length - 1; i >= 0; i -= 1) lay(context, art, become(art, [...wings[i * 2], ...wings[i * 2 + 1]], birds[i], span(t, AT.birds - 0.2 + i * 0.1, AT.birds + 0.8 + i * 0.1), { arc: 0.4, each: 0.7 }), lens());
  }

  /* All of them, her. */
  if (t >= AT.cockatoo && t < AT.aboard - 0.1) {
    const s = t - AT.wings;
    /* A blossom the size of the sun comes up behind her. */
    const dawn = pop((t - AT.cockatoo - 1.5) * 0.8);
    if (dawn > 0.02) lay(context, art, [{ name: "sun", at: place(0, -70, -t * 0.05, dawn * 1.12) }], lens(0.7));
    if (t > AT.cockatoo + 0.9) {
      lay(context, art, garland(t - AT.cockatoo - 0.9, W * 1.2, H * 1.2, wind, 60), lens(0.9));
      lay(context, art, motes(t, W, H, 90, smooth(span(s, 0, 1.2))), lens(1.4));
    }
    const open = 0.1 + pop(s * 0.82) * 0.9;
    const beat = Math.sin((s - 1.5) * 2.7) * smooth(span(s, 1.3, 2));
    const call = smooth(span(s, 1.5, 1.8)) * (1 - smooth(span(s, 2.6, 3)));
    const her = hang(place(0, 70 - beat * 26, Math.sin(t * 0.7) * 0.03, 0.96), cockatoo({ open: clamp(open, 0, 1.06), beat, crest: clamp(pop(s + 0.2) * 0.9 + 0.1), fan: clamp(open, 0, 1.1), nod: Math.sin(t * 1.1) * 0.05 - call * 0.12, gape: call }));
    const birds = [...flock(t - AT.birds, W, H)].reverse().flat();
    lay(context, art, become(art, birds, her, span(t, AT.cockatoo, AT.cockatoo + 1.6), { arc: 0.6, each: 0.62 }), lens());
  }

  for (const [i, [when, reach]] of ([[AT.gather + 0.5, 560], [AT.butterfly + 0.12, 620], [AT.many + 0.1, 700], [AT.birds + 0.25, 640], [AT.cockatoo + 0.55, 700], [AT.wings + 0.1, 900]] as const).entries()) lay(context, art, puff(t - when, reach, 90 + i), lens(1.1));

  /* It hides one scene while the next is set. */
  if (t > AT.storm && t < AT.storm + 3.4) lay(context, art, storm(t - AT.storm, w / scale, h / scale), middle);

  /* The bars shut as we go in and open wide as we come out. */
  const shut = smooth(span(t, 0, 0.9)) * (1 - smooth(span(t, AT.page - 0.9, AT.page)));
  context.setTransform(1, 0, 0, 1, 0, 0);
  context.fillStyle = PLUM;
  context.fillRect(0, 0, w, bar * shut);
  context.fillRect(0, h - bar * shut, w, bar * shut);
}
