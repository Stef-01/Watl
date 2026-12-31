/**
 * The film. "Open up.", about four minutes, in cut paper.
 *
 *   morning   A caterpillar walks out along a wattle branch and looks at us.
 *   passed    Everyone goes by, too close and too busy. They drop long words.
 *   room, noise, fire, handed, mother
 *             What it has been through. These are in carried.ts.
 *   alone     It is wound in the paperwork, and hangs there. It rains.
 *   someone   One person stops, sits down on the ground, and listens to it all.
 *   open      It comes out. It has the same face. It has wings.
 *   yourself  So does everyone else, each their own.
 *   understood
 *             Hello, in everyone's own words, over a shared mat; and a long
 *             word turned over until it is plain. In understood.ts.
 *   circle    They take hands. The doctor is one of them, and closes the ring.
 *
 * It is paced like breathing: things move on the second, then rest. Every way
 * from one shot to the next is a different thing paper can do: a coat too
 * close to the lens, a door, the black of an eye, a tangle pulled tight into
 * a horizon, a page burning through, a stone come down, a night scribbled out,
 * colour spreading on a heartbeat, a spot on a wing that opens, banners let
 * down, a mat woven over everything, a paper chain unfolded.
 *
 * `film` is a function of time and nothing else, so any frame can be drawn on
 * its own. Units: about 1000 x 760 always fits.
 */
import { bird, butterfly, cockatoo, monarch, pop, wattle } from "./cast";
import { burn, door, fire, handed, HEARTH, hearth, mother, noise, ring, room, SET, sprouts, TAKEN, tied, type Frame } from "./carried";
import { CREAM, GOLD, MINT, ORANGE, PERI, PLUM, RED, TEAL, VIOLET } from "./ink";
import { grip, person, type Stance } from "./people";
import { clamp, hang, lay, mix, place, smooth, span, under, type Art, type Bit, type Place } from "./puppet";
import { understood, weave } from "./understood";
import { circle, land, listening, petals, rain, RING, scribble, sheet, tornDisc } from "./scenery";
import { aloft, answered, blink, butterflyOf, caterpillar, cocoon, flutterDown, freed, LENGTH, PEEP, type Face, type Spot } from "./you";

export interface Stage {
  /** Canvas size, in canvas pixels. */
  w: number;
  h: number;
  /** How tall the bars are when they are shut. */
  bar: number;
  /** Where the circle comes to rest, clear of the words. Canvas pixels. */
  rest: { x: number; y: number; r: number };
  /** Where the words will be. Nothing is drawn there. */
  words: { x: number; y: number; w: number; h: number };
}
export interface Look { x: number; y: number }

/** When each shot begins, in seconds. */
export const AT = {
  morning: 0, passed: 11, room: 23.2, noise: 38.5, fire: 54, handed: 77, mother: 95, alone: 112, someone: 126.8, open: 171.8, yourself: 185.3, understood: 196.9, circle: 224.1, words: 243.6, end: 251.3,
} as const;

/** What the film says, and when. Short lines, then the headline. */
export const LINES: ReadonlyArray<readonly [from: number, to: number, line: string]> = [
  [0.9, 5.4, "There is a bushfire in this film, and some hard nights."],
  [7.2, 10.6, "This is you."],
  [13.4, 19.4, "Some days, nobody asks how you are."],
  [26.8, 32.6, "Some rooms are all eyes."],
  [41.4, 47.8, "Some nights, your head won’t put it down."],
  [57.2, 62.4, "Then there was the fire."],
  [67.8, 73.6, "You still smell the smoke."],
  [79.4, 84.6, "Some of it was handed to you,"],
  [86, 91.2, "from before you were born."],
  [97.8, 103, "Everyone asks after the baby."],
  [105, 109.2, "And who holds you?"],
  [119, 124.4, "So you keep it in."],
  [132.8, 138, "Then someone sits down and listens."],
  [139.2, 143.4, "They help you put it down."],
  [145, 149.6, "You tell it your own way."],
  [151, 155, "They stay for all of it."],
  [156.2, 161.4, "Wattle seed opens after fire."],
  [172.6, 177.8, "And you open up,"],
  [186, 191.6, "as yourself."],
  [199.4, 204.8, "Hello comes in every language."],
  [207, 212.4, "Long words get turned over."],
  [217.6, 222.4, "Quiet is an answer too."],
  [229, 235.8, "Nobody was meant to carry it alone."],
];

const TAU = Math.PI * 2;
/** The ground in the dark: plum with a little violet in it. */
const NIGHT = "#3d2856";
/** The wings in the film. Everyone's are different; the page makes yours. */
const WAYS = [1, 1, 1, 0, 1, 1] as const;
type Key = readonly [t: number, x: number, y: number, zoom: number];
/** A camera that eases from key to key. */
const track = (t: number, keys: readonly Key[]) => {
  let i = 0;
  while (i < keys.length - 1 && t > keys[i + 1][0]) i += 1;
  const [a, b] = [keys[i], keys[Math.min(i + 1, keys.length - 1)]];
  const p = smooth(span(t, a[0], b[0] + 0.0001));
  return [mix(a[1], b[1], p), mix(a[2], b[2], p), mix(a[3], b[3], p)] as const;
};
/** Moves on the second: go, then rest. */
const paced = (t: number, beat = 1) => { const n = Math.floor(t / beat); return n + smooth(clamp((t / beat - n) / 0.72)); };
/** One breath of a heart: two quick beats and a rest. */
const pulse = (s: number) => (s < 0 ? 0 : Math.exp(-(((s - 0.1) / 0.075) ** 2)) + 0.6 * Math.exp(-(((s - 0.36) / 0.09) ** 2)));

/** The beats the doctor hears, and the colour that comes back with each. In
 *  seconds since `alone`, leaving out the telling. */
const HEART: ReadonlyArray<readonly [when: number, ink: string, slip: string]> = [[27.8, VIOLET, PERI], [29.6, TEAL, MINT], [31.4, MINT, CREAM]];

export interface Reel { art: Art; look: Look }

export function film(context: CanvasRenderingContext2D, t: number, stage: Stage, { art, look }: Reel) {
  const { w, h, bar } = stage;
  const inner = h - bar * 2;
  const scale = Math.min(w / 1000, inner / 760);
  const [W, H] = [w / scale, inner / scale];
  const tall = H > W;
  const middle = place(w / 2, h / 2, 0, scale);
  const lens = ([x, y, zoom]: readonly [number, number, number], depth = 1, tilt = 0): Place => (
    under(under(middle, place(look.x * -12 * depth, look.y * -8 * depth, tilt, 1 + (zoom - 1) * depth)), place(-x * depth, -y))
  );
  const flood = (ink: string) => { context.setTransform(1, 0, 0, 1, 0, 0); context.fillStyle = ink; context.fillRect(0, 0, w, h); };
  const put = (view: Place, bits: readonly Bit[]) => lay(context, art, bits, view);
  const frame: Frame = { context, art, w, h, scale, W, H, tall, middle, lens, flood, put };
  /** A branch across the frame, with wattle on it. `out` is seconds since it
   *  began to grow, `flower` since it began to flower. */
  const branch = (view: Place, y: number, out: number, flower: number, wind: number, seeds: number, bare = 0) => {
    const reach = (W * 1.18) / 1600;
    const grown = smooth(span(out, 0, 3));
    const from = -W * 0.62;
    const sprays = [[0.1, 0, 0.78, 0.2], [0.24, 1, 0.6, 0.7], [0.36, 0, 0.42, 1.3], [0.66, 1, 0.5, 1.6], [0.78, 0, 0.66, 1.9], [0.9, 1, 0.74, 2.3], [0.97, 0, 0.9, 2.7]] as const;
    put(view, sprays.flatMap(([along, below, size, late], i) => (grown < along - 0.02 ? [] : hang(
      place(from + along * reach * 1600, y + (below ? 10 : -10), (below ? Math.PI : 0) + (0.5 - along) * (below ? -0.7 : 0.7)),
      wattle(flower - late, { joints: 4, bend: (i % 2 ? 0.1 : -0.1) * (below ? -1 : 1), seed: seeds + i, size: size * (tall ? 1.15 : 1), pace: 0.3, wind: wind + i, bloom: 1 - bare }),
    ))));
    /* It comes from out of frame, however far back the camera goes. */
    if (grown === 1) put(view, [{ name: "bough", at: place(from + 90, y + 1, -0.02, -reach, 1) }]);
    put(view, [{ name: "bough", at: place(from, y, 0.012, reach * Math.max(0.002, grown), 1) }]);
  };

  /* ------------------------------------------------------------- morning */
  const morning = (s: number) => {
    flood(GOLD);
    const eye = track(s, [[0, -120, 0, 1], [4, -60, 0, 1], [9, 0, -10, 1.3], [12, 0, -14, 1.36]]);
    const y = tall ? 120 : 96;
    const sun = smooth(span(s, 0.2, 5.5));
    put(lens(eye, 0.45), [{ name: "sun", at: place(W * 0.2, mix(H * 0.75, -H * 0.12, sun), s * 0.035, tall ? 1.3 : 1.02) }]);
    put(lens(eye, 0.7), petals(s, W, H, 0.4, () => true, 0.8));
    branch(lens(eye), y, s + 0.5, s, s * 0.9, 20);
    /* A step a second, and the body follows like a wave. */
    const steps = clamp(paced(s - 1.6), 0, 6);
    const x = mix(-W * 0.62 - 60, 110, steps / 6);
    const stopped = smooth(span(s, 7.6, 8.5));
    const spots = Array.from({ length: LENGTH }, (_, i): Spot => [x - i * 46, y - 62 - (i === 0 ? 14 + stopped * 26 : 0), 0]);
    const own: Face = { t: s, look: [mix(0.9, 0, stopped), mix(-0.1, 0.05, stopped)], shut: blink(s, 0.1), mood: 0.5 + stopped * 0.5, up: 0.8 + stopped * 0.3 };
    put(lens(eye), caterpillar(spots, own, { stride: (s - 1.6) * TAU, ripple: 1 - smooth(span(s, 7.2, 7.8)) }));
  };

  /* -------------------------------------------------------------- passed */
  /* Who goes by: when they are level with you, which way, how near. */
  const CROWD: ReadonlyArray<readonly [who: number, when: number, way: 1 | -1, size: number, hand: number]> = [[5, 2.4, 1, 1.5, 1], [8, 4.5, -1, 1.7, 1], [6, 6.6, 1, 2, -1], [2, 8.7, -1, 1.75, 1], [1, 10.4, 1, 1.6, -1]];
  const passed = (s: number) => {
    flood(GOLD);
    const eye = track(s, [[0, 0, 40, 1.12], [6, 0, 30, 1], [12.6, 0, 60, 1.18]]);
    const floor = H / 2 - (tall ? 330 : 116);
    const view = lens(eye);
    const near = Math.abs(view[0]) / scale;
    land(context, w, h, under(view, place(0, floor - 26))[5], ORANGE, RED, scale * near);
    let gaze: readonly [number, number] = [0, 0.1];
    let strongest = 0;
    for (const [who, when, way, size, hand] of CROWD) {
      const away = (s - when) * way;
      if (Math.abs(s - when) > 3.4) continue;
      /* A foot stays where it is put down: a step is as long as the leg swings. */
      const pace = 0.86;
      const x = away * ((2 * 0.42 * 290 * size) / pace);
      const swing = Math.sin(((s - when) / pace) * Math.PI);
      const walk: Stance = { arms: 0.16, bend: 0.22, step: swing * 1.05, left: [0.12 + swing * 0.12, 0.3, 0, hand < 0], right: [0.12 - swing * 0.12, 0.3, 0, hand > 0], look: [0.9, -0.2], mood: 0.15, shut: blink(s, who) };
      const at = place(x, floor + 4 - Math.abs(Math.cos(((s - when) / pace) * Math.PI)) * 9 * size, 0, size * way, size);
      put(view, hang(at, [...person(who, walk), { name: "clip", at: under(grip(hand as 1 | -1, hand < 0 ? walk.left! : walk.right!, {}, who), place(0, 40, 0.1)) }]));
      const pull = 1 - Math.abs(s - when) / 1.9;
      if (pull > strongest) { strongest = pull; gaze = [clamp(x / 260, -1, 1), -0.95]; }
    }
    /* It stands up to be seen. Each time a little less. */
    const hope = [[1.6, 1], [3.9, 0.85], [6, 0.55], [8.2, 0.22]].reduce((most, [from, size]) => Math.max(most, size * smooth(span(s, from, from + 0.7)) * (1 - smooth(span(s, from + 1.2, from + 1.9)))), 0);
    const low = smooth(span(s, 6, 10));
    const spots = Array.from({ length: LENGTH }, (_, i): Spot => {
      const rise = hope * Math.max(0, 3.4 - i) ** 1.35 * 25;
      return [94 - i * 45 - rise * 0.32, floor - 32 - rise - (i === 0 ? 24 * (1 - low * 0.7) : 0), hope * Math.max(0, 3 - i) * -0.1];
    });
    put(view, caterpillar(spots, { t: s, look: gaze, shut: Math.max(blink(s, 2), low * 0.3), mood: mix(0.7, -0.85, smooth(span(s, 3, 9.4))), up: mix(1, 0.15, low) + hope * 0.3 }, { ripple: hope * 0.6, stride: s * 9 }));
    /* What they said comes down on you. */
    for (const [i, [when, x, name]] of ([[3, -60, "term0"], [5.2, -170, "term1"], [7.4, 10, "term2"], [9.4, -90, "term3"]] as const).entries()) {
      const u = (s - when) / 2.1;
      if (u <= 0) continue;
      const fallen = smooth(clamp(u));
      const [ax, ay] = [x, floor - 40 - i * 8];
      const air = 1 - fallen;
      const drift = flutterDown(s - when, i);
      put(view, [{ name, at: under(place(ax + drift[4] * air * 1.4, mix(-H / 2 - 220, ay, fallen), mix(Math.atan2(drift[1], drift[0]), 0.16 - i * 0.12, fallen)), place(0, 0, 0, mix(Math.hypot(drift[0], drift[1]), 1, fallen), 1)) }]);
    }
  };
  /** A coat, so close it is all there is. */
  const coats = (p: number) => {
    const size = Math.max((W / 1000) * 1.34, (H / 1000) * 1.12);
    const x = mix(-W / 2 - 620 * size, W / 2 + 620 * size, p);
    put(middle, [{ name: "coat", at: place(x, Math.sin(p * TAU) * 12, -0.05, size) }]);
  };

  /* --------------------------------------------------- alone, and someone */
  /* One long take. The world is set around the ground at the cocoon's feet. */
  const HOOK = -250;
  const GROUND = 332;
  const SIT = 300;
  const HER = 0.62;
  /** When it begins to tell it. The rest waits until it is told. */
  const TOLD = 25;
  const alone = (s: number) => {
    const z = s < TOLD ? s : Math.max(TOLD, s - HEARTH);
    const q = s - TOLD;
    const stood = track(z, [
      [0, 0, 6, 1.5], [6.6, 0, 6, 1.5], [12.6, tall ? 60 : 130, tall ? -60 : 24, 0.6], [18, tall ? 60 : 130, tall ? -60 : 24, 0.62], [25, 120, 16, tall ? 0.92 : 0.98], [27.4, 140, 16, 1.02], [31.6, 130, 0, 1.12], [34.8, 60, 0, 1.02],
    ]);
    /* It listens too: over to her hands, and down to what is in the ground. */
    const lean = track(q, [[0, 120, 16, 0.98], [2.4, 96, 130, 1.32], [6.6, 120, 124, 1.34], [9.4, 40, -2, 1.06], [15, 110, 40, 1.12], [18, 112, 186, 1.5], [21.6, 112, 180, 1.56], [HEARTH - 0.2, 120, 16, 0.98]]);
    const eye = q > 0 && q < HEARTH - 0.2 ? ([lean[0], lean[1], lean[2] * (tall ? 0.94 : 1)] as const) : stood;
    const view = lens(eye);
    const near = Math.hypot(view[0], view[1]) / scale;
    const px = scale * near;
    const [ox, oy] = [view[4] + 60 * view[0], view[5]];
    flood(PLUM);
    /* The moon goes over while nothing else does. It is behind her head when
       she sits, and nobody mentions it. */
    const over = smooth(span(s, 7, 23.5));
    const moonAt = place(mix(-980, SIT + 8, over), mix(70, 46, over) - Math.sin(over * Math.PI) * 330, 0.2, 1.06);
    if (s > 6.4 && z < 33) {
      put(view, [{ name: "moon", at: moonAt }]);
      const waxed = smooth(span(s, 9, 21));
      if (waxed < 1) {
        const [mx, my] = under(view, moonAt).slice(4);
        context.setTransform(1, 0, 0, 1, 0, 0);
        context.fillStyle = PLUM;
        context.beginPath();
        context.arc(mx + mix(-74, -400, waxed) * px, my - 26 * px, 172 * px, 0, TAU);
        context.fill();
      }
    }
    /* Each beat sends a colour out, and it stays. */
    let [reached, dawn] = [0, 0];
    const far = Math.hypot(w, h) * 0.72;
    HEART.forEach(([when, ink, slip], i) => {
      const u = span(z, when + 0.1, when + 3);
      if (u <= 0) return;
      const r = (1 - (1 - u) ** 2.4) * (far + Math.hypot(ox - w / 2, oy - h / 2));
      tornDisc(context, ox, oy, r, ink, slip, px);
      if (i === 0) reached = r / px;
      if (i === 1) dawn = r;
    });
    const ground = under(view, place(0, GROUND - 34))[5];
    land(context, w, h, ground, NIGHT, VIOLET, px);
    if (dawn > 0) {
      context.save();
      context.beginPath();
      context.arc(ox, oy, dawn, 0, TAU);
      context.clip();
      land(context, w, h, ground, TEAL, PLUM, px);
      context.restore();
    }

    /* It stops raining round the fire first. */
    const warm = 330 * smooth(span(q, 6, 9.4));
    const outside = (x: number, y: number) => Math.hypot(x / near + eye[0] - 60, y / near + eye[1]) > Math.max(reached, warm);
    const wet = smooth(span(s, 1.5, 4)) * mix(1, 0.45, smooth(span(s, 24, 28)));
    put(middle, rain(s, W, H, wet, outside));
    if (reached > 0) put(middle, petals(s, W, H, 0.9, (x, y) => Math.hypot(x / near + eye[0] - 60, y / near + eye[1]) < reached));

    const flower = z - 32.2;
    branch(view, HOOK - 54, 9, flower, s * 0.8, 60, 0);

    /* Wound on, one sheet a second, and then the last one. */
    const wound = clamp(paced(s - 1.4), 0, 6) + smooth(span(s, 8.6, 9.6));
    const lonely = smooth(span(s, 7.4, 8.4));
    const heard = smooth(span(z, 30, 31.2));
    const trusts = smooth(span(q, 1.6, 3.2));
    const swayed = Math.sin(s * 0.95) * mix(0.05, 0.012, smooth(span(s, 24, 27)));
    const heart = HEART.reduce((sum, [when]) => sum + pulse(z - when), 0) + (z > 32.8 ? pulse((z - 33.2) % 1.8) * 0.7 : 0);
    const glance: readonly [number, number] = q > 0
      ? [mix(mix(0, 0.9, trusts), -0.8, smooth(span(q, 7.4, 8.2)) * (1 - smooth(span(q, 10.4, 11.4)))), mix(0.7, 0.25, smooth(span(q, 23, 25)))]
      : [Math.sin(clamp(s - 2.4, 0, 6.28)) * 0.9, mix(-0.5, 0.8, lonely)];
    const peep = Math.max(1 - smooth(span(s, 9.2, 10.4)), trusts);
    const own = cocoon({ wound: clamp(wound, 0, 7), peep, look: { t: s, look: glance, shut: Math.max(blink(s, 1), lonely * 0.55 * (1 - trusts)), mood: mix(mix(-0.8, -0.2, smooth(span(q, 3, 18))), 0.4, heard), up: 0 } });
    /* It hangs lower than it should, until she has the weight of it. */
    const eased = q < TAKEN ? 0 : 1 - Math.exp(-(q - TAKEN) * 2.2) * Math.cos((q - TAKEN) * 7);
    const heavy = 1 - eased;
    put(view, hang(place(0, HOOK + heavy * 12, swayed, 1 + heart * 0.045, (1 + heart * 0.03) * (1 + heavy * 0.012)), [{ name: "thread", at: place(0, 0, 0, 1, 0.3) }, ...own]));
    if (q < SET) put(view, hang(place(0, HOOK + mix(12, 10, smooth(span(q, TAKEN, SET))), swayed * (1 - smooth(span(q, 1, TAKEN)))), tied(smooth(span(q, TAKEN, SET)))));

    /* She is walking home like everyone else. Then she stops. */
    const start = 13.4;
    const pace = 0.94;
    const length = 2 * 0.42 * 290 * HER;
    const stop = start + pace * 8;
    const steps = (Math.min(s, stop) - start) / pace;
    const reach = smooth(span(z, stop + 5.1, stop + 6.7)) * (1 - smooth(span(z, 33, 34.4)));
    if (s > start) {
      const x = SIT + length * 8 - length * steps;
      const going = 1 - smooth(span(s, stop - 0.3, stop + 0.3));
      const down = smooth(span(s, stop + 1.5, stop + 3.5));
      const swing = Math.sin(steps * Math.PI) * going;
      const looks = smooth(span(s, stop - 0.2, stop + 0.8)) * -0.1 + Math.max(0, Math.sin(q * 1.1)) ** 4 * 0.09 * smooth(span(q, 2, 4));
      const at = place(x, GROUND + Math.abs(Math.cos(steps * Math.PI)) * -5 * going, 0, HER);
      const takes = smooth(span(q, 1.1, TAKEN - 0.2)) * (1 - smooth(span(q, SET + 0.1, SET + 1.2)));
      const hears = { shut: blink(s, 2.2), mood: mix(0.35, 0.9, smooth(span(z, 28, 32))), strain: takes * 0.4 * smooth(span(q, TAKEN - 0.4, TAKEN)), look: [-0.9, takes > 0.3 ? 0.8 : -0.1] as const };
      const bits = down > 0
        ? listening(s, down, reach, looks, hears, { to: [(66 - SIT) / HER, -16 / HER], much: takes })
        : person(9, { shut: blink(s, 2.2), mood: 0.5, look: [s < stop - 1.4 ? -0.4 : -0.9, 0], arms: 0.2, bend: 0.25, step: swing * -1.05, nod: looks, left: [0.2 + swing * 0.2, 0.3], right: [0.2 - swing * 0.2, 0.3] });
      put(view, hang(at, bits));
    }
    if (q > 0) {
      hearth(frame, view, q, s, [0, HOOK + PEEP], [SIT - 10, GROUND - 74], HOOK, GROUND, smooth(span(z, 26, 31)));
      put(view, sprouts(q - 20, smooth(span(z, 31, 34)), GROUND, s * 0.8));
    }
  };

  /* ---------------------------------------------------------------- open */
  const open = (s: number) => {
    const eye = track(s, [[0, 60, 0, 1.02], [3.4, 0, 10, 1.12], [8.6, 0, tall ? -40 : -8, tall ? 0.94 : 0.86], [12, 0, tall ? -40 : -8, tall ? 0.96 : 0.88], [14, -150, -120, 1.5]]);
    const view = lens(eye);
    const near = Math.hypot(view[0], view[1]) / scale;
    flood(MINT);
    land(context, w, h, under(view, place(0, GROUND - 34))[5], TEAL, PLUM, scale * near);
    put(middle, petals(s + AT.open - AT.alone, W, H, 0.9, () => true));
    branch(view, HOOK - 54, 9, s + 2.6, (s + AT.open - AT.alone) * 0.8, 60);
    put(view, hang(place(mix(SIT, tall ? 330 : 500, smooth(span(s, 2, 7))), GROUND, 0, HER), listening(s, 1, 0, -0.1, { shut: blink(s, 2.2), look: [-0.9, -0.6], mood: 1 })));
    for (const front of [false, true]) put(view, ring(99, HOOK, GROUND, front));
    put(view, sprouts(s + AT.open - AT.alone - TOLD - 20, 1, GROUND, (s + AT.open - AT.alone) * 0.8));

    /* The sheets come away by themselves, and are butterflies. */
    const peel = s * 1.15;
    const ages = aloft(peel);
    const out = smooth(span(s, 2.2, 3.4));
    const breath = [[4.2, 0.36], [6.4, 1]] as const;
    const wide = breath.reduce((v, [when, size]) => mix(v, size, smooth(span(s, when, when + 1.7))), 0.05);
    const grown = mix(0.36, 1, smooth(span(s, 3, 7.8)));
    const flap = Math.sin((s - 8) * 1.9) * 0.16 * smooth(span(s, 8, 9));
    const rise = smooth(span(s, 6, 9.4));
    const own: Face = { t: s, look: [mix(0.9, 0, smooth(span(s, 3.4, 5))), mix(0.25, 0, rise)], shut: blink(s, 0.5), mood: mix(0.4, 1, out), up: mix(0, 1, smooth(span(s, 3, 4.6))) };
    const size = mix(0.94 / 0.82, 0.9, rise);
    const high = tall ? -150 : 26;
    if (s > 1.4) put(view, hang(place(0, mix(HOOK + PEEP + 96 * size, high - Math.sin((s - 8) * 1.9) * 9, rise), Math.sin(s * 0.8) * 0.02, size), butterflyOf(answered(WAYS), clamp(wide - Math.max(0, flap), 0.05, 1), own, flap * 2, grown)));
    const loose = smooth(span(peel, 1, 2.4));
    if (loose < 1) put(view, [{ name: "thread", at: place(0, HOOK - loose * 150, 0, 1, 0.3) }]);
    if (peel < 6) put(view, hang(place(0, HOOK), cocoon({ wound: 7, peep: 1, ages, look: own }).filter(({ name }) => s <= 1.4 || name.startsWith("sheet"))));
    put(view, hang(place(0, HOOK), freed(ages, butterfly, s)));
    /* A spot on the wing opens, and we go through it. */
    const through = smooth(span(s, 12.1, 13.9));
    if (through > 0) {
      const spot = under(view, place(-388 * 0.9, high - 322 * 0.9));
      tornDisc(context, spot[4], spot[5], (40 * near + through ** 2 * Math.hypot(W, H) * 1.1) * scale, GOLD, ORANGE, scale);
    }
  };

  /* ------------------------------------------------------------ yourself */
  const THREE: ReadonlyArray<readonly [who: number, ink: string, slip: string]> = [[4, PERI, VIOLET], [0, ORANGE, RED], [3, VIOLET, PERI]];
  const yourself = (s: number) => {
    flood(GOLD);
    const cells = THREE.map(([who, ink, slip], i) => {
      const drop = pop((s + 0.1 - [0.7, 0, 1.4][i]) * 0.62);
      const gone = 1 - Math.min(1.04, drop);
      const cell = tall
        ? { x: -W / 2 + gone * (i % 2 ? 1 : -1) * W * 1.1, y: -H / 2 + (i * H) / 3, w: W, h: H / 3 }
        : { x: -W / 2 + (i * W) / 3, y: -H / 2 - gone * H * 1.08, w: W / 3, h: H };
      return { who, ink, slip, ...cell, cx: tall ? cell.x + W / 2 : cell.x + W / 6 };
    });
    for (const { ink, slip, x, y, w: cw, h: ch } of cells) {
      for (const [colour, off] of [[slip, 12], [ink, 0]] as const) {
        const path = sheet(w / 2 + (x + off) * scale, h / 2 + (y - (tall ? 0 : 20) + off) * scale, cw * scale, (ch + (tall ? 0 : 40)) * scale, scale, Math.round(ch + cw));
        context.setTransform(1, 0, 0, 1, 0, 0);
        context.fillStyle = colour;
        context.fill(path);
      }
    }
    const size = tall ? (H / 3) / 1020 : Math.min(H / 1130, W / 3 / 560);
    const floor = (y: number, ch: number) => y + ch - (tall ? 26 : 40);
    const turns = [3.2, 5, 6.8];
    const when = [turns[0], turns[1], turns[2]];
    const spread = when.map((from) => smooth(span(s, from, from + 1.7)));
    const back = (i: number): Bit[] => {
      const u = spread[i];
      if (u <= 0.01) return [];
      const beat = Math.sin((s - when[i]) * 2.1) * smooth(span(s, when[i] + 1.4, when[i] + 2.2));
      if (i === 1) return hang(place(0, -690 - u * 40, 0, 0.62 + u * 0.1), cockatoo({ open: clamp(u), beat: beat * 0.8, crest: u, fan: u * 0.7, nod: Math.sin(s * 0.9) * 0.05 }));
      if (i === 2) return hang(place(0, -470, 0, 0.94), monarch(clamp(u - Math.max(0, beat) * 0.16, 0.05, 1)).filter(({ name }) => name === "fore" || name === "hind"));
      return ([-1, 1] as const).flatMap((side) => [0.5, 0].map((late, k): Bit => ({
        name: "lorywing", at: under(place(side * 54, -500, 0, -side, 1), place(0, 0, mix(-2.5, -0.28 - k * 0.62, u) + beat * 0.16, 1.12 - k * 0.16)) })));
    };
    cells.forEach(({ cx, y, h: ch }, i) => put(middle, hang(place(cx, floor(y, ch), 0, size), back(i))));
    cells.forEach(({ who, cx, y, h: ch }, i) => {
      const u = spread[i];
      const arms = mix(0.2, i === 1 ? 1.25 : 1.1, u);
      put(middle, hang(place(cx, floor(y, ch), 0, size), person(who, { arms: arms + Math.sin(s * 1.1 + i) * 0.03, bend: mix(0.3, 0.12, u), nod: Math.sin(s * 0.8 + i * 2) * 0.05, shut: blink(s, i * 1.4) })));
    });
  };

  /* -------------------------------------------------------------- circle */
  const together = (s: number) => {
    flood(GOLD);
    const curl = 0.5 - 0.5 * Math.cos(Math.PI * span(s, 4, 10.6));
    const unfold = span(s, 0, 2.8);
    const settle = smooth(span(s, AT.words - AT.circle - 2.8, AT.words - AT.circle + 0.3));
    const whole = RING.feet + RING.tall;
    /* First a row across the frame, then a ring in the middle of it, then
       wherever the words have left room. */
    /* The camera steps back to let it turn over. */
    const step = 1 - 0.3 * Math.sin(Math.PI * smooth(span(curl, 0.05, 1)));
    const row = tall ? (W * 2.5) / (10 * 330) : (W * 0.96) / (10 * 330);
    const ringed = (Math.min(W, H) * (tall ? 0.5 : 0.46)) / whole;
    /* An upright frame is too narrow for ten, so it looks along the row. */
    const along = tall ? -0.72 * W * smooth(span(s, 1.6, 4.4)) * (1 - smooth(span(s, 4.6, 8))) : 0;
    const from = { x: w / 2 + along * scale, y: h / 2 + mix(row * 380, 0, smooth(span(curl, 0, 0.5))) * scale, r: mix(row, ringed, curl) * step * scale };
    const at = { x: mix(from.x, stage.rest.x, settle), y: mix(from.y, stage.rest.y, settle), r: mix(from.r, stage.rest.r / whole, settle) };
    const view = place(at.x, at.y, 0, at.r);
    /* Doctor and elder take hands last, and the middle flowers. */
    const joined = pop((s - 10.5) * 0.7);
    /* It rolls as it closes, so the last two hands meet at the top. */
    const turned = Math.max(0, s - 11);
    const spin = (0.5 - 0.5 * Math.cos(Math.PI * span(s, 5.6, 10.8))) * Math.PI + (turned ** 2 / (turned + 3)) * 0.06;
    put(middle, petals(s + 30, w / scale, h / scale, 0.45, (x, y) => {
      const [px, py] = [x * scale + w / 2, y * scale + h / 2];
      const { words } = stage;
      const inWords = settle > 0 && px > words.x - 40 * scale && px < words.x + words.w + 40 * scale && py > words.y - 40 * scale && py < words.y + words.h + 40 * scale;
      return !inWords && Math.hypot(px - at.x, py - at.y) > whole * at.r * 1.05 * smooth(span(s, 7, 11));
    }));
    if (joined > 0.02) {
      const gust = 1 + pulse(((s - 10.8) % 3.6)) * 0.03;
      put(view, Array.from({ length: 9 }, (_, i): Bit => { const a = (i / 9) * TAU - spin * 1.6; const out = 366 * joined; return { name: i % 2 ? "leafA" : "leafB", at: place(Math.cos(a) * out * 0.55, Math.sin(a) * out * 0.55, a + Math.PI / 2, 1.05 * joined) }; }));
      put(view, [{ name: "sun", at: place(0, 0, -spin * 1.6, 1.02 * joined * gust) }]);
    }
    /* And wattle grows out between every two of them. */
    if (s > 11) put(view, Array.from({ length: 10 }, (_, i) => i).flatMap((i) => {
      const a = (i / 10) * TAU + spin;
      return hang(place(Math.sin(a) * 500, -Math.cos(a) * 500, a), wattle(s - 11.2 - i * 0.16, { joints: 4, bend: i % 2 ? 0.07 : -0.07, seed: 90 + i, size: 1.5, pace: 0.34, wind: s * 0.8 + i }));
    }));
    put(view, circle(s, unfold, curl, spin));
    /* And in the middle of them all, on the wattle, you. */
    const home = smooth(span(s, 11.6, 14.8));
    if (home > 0) put(view, hang(place(0, mix(-3000, -10, home) + Math.sin(s * 1.3) * 8, Math.sin(s * 0.7) * 0.03, 0.76), butterflyOf(answered(WAYS), 0.86 + Math.sin(s * mix(7, 1.6, home)) * 0.14, { t: s, look: [0, 0], shut: blink(s, 1.7), mood: 1, up: 1 }, 0, 1)));
    /* Everyone who came out of a cocoon goes round them. */
    const flying = smooth(span(s, 11, 14));
    if (flying > 0.01) {
      put(view, Array.from({ length: 12 }, (_, i) => i).flatMap((i) => {
        const a = (i / 12) * TAU + spin * 2.2 + 0.2;
        const out = mix(2600, whole + (i % 3 === 1 ? 215 : 165) + Math.sin(s * 0.9 + i * 2) * 22, flying);
        const spot = place(Math.cos(a) * out, Math.sin(a) * out, a + Math.PI);
        if (i % 3 === 1) return hang(under(spot, place(0, 0, -Math.PI / 2, 0.8)), bird([1, 0, 6, 3][(i - 1) / 3], Math.sin(s * 6 + i)));
        return hang(under(spot, place(0, 0, -Math.PI / 2 + Math.sin(s + i) * 0.3, 1.2)), butterfly(i, 0.6 + 0.4 * Math.cos(s * 5 + i * 1.7)));
      }));
    }
  };

  /* ------------------------------------------------------------- the cut */
  if (t < AT.passed + 0.9) morning(t);
  else if (t < AT.room) passed(t - AT.passed - 0.2);
  else if (t < AT.noise) room(frame, t - AT.room);
  else if (t < AT.fire) noise(frame, t - AT.noise);
  else if (t < AT.handed) fire(frame, t - AT.fire);
  else if (t < AT.mother) handed(frame, t - AT.handed);
  else if (t < AT.alone + 0.05) mother(frame, t - AT.mother);
  else if (t < AT.open) alone(t - AT.alone);
  else if (t < AT.yourself + 0.4) open(t - AT.open);
  else if (t < AT.understood + 2.4) yourself(t - AT.yourself - 0.4);
  else if (t > AT.circle - 1) together(Math.max(0, t - AT.circle));
  if (t > AT.understood && t <= AT.circle - 1) understood(frame, t - AT.understood);

  const crossing = span(t, AT.passed, AT.passed + 1.8);
  if (crossing > 0 && crossing < 1) coats(crossing);
  const swung = span(t, AT.room - 1.1, AT.room + 1.3);
  if (swung > 0 && swung < 1) door(frame, span(t, AT.room - 1.1, AT.room) * 0.5 + span(t, AT.room, AT.room + 1.3) * 0.5);
  const burning = span(t, AT.handed - 2.9, AT.handed);
  if (burning > 0 && burning < 1) burn(frame, burning, () => handed(frame, t - AT.handed));
  const unwoven = span(t, AT.circle - 1, AT.circle + 1.4);
  if (unwoven > 0 && unwoven < 1) weave(frame, 1, unwoven);
  /* The night scribbled out. It lifts off the same way it went on. */
  const dark = span(t, AT.alone - 2.6, AT.alone) + span(t, AT.alone, AT.alone + 2.4);
  if (dark > 0 && dark < 2) scribble(context, art, dark, W, H, middle);

  /* The bars open when there is something to read. */
  const shut = 1 - smooth(span(t, AT.words - 2.4, AT.words - 0.4));
  context.setTransform(1, 0, 0, 1, 0, 0);
  context.fillStyle = PLUM;
  context.fillRect(0, 0, w, bar * shut);
  context.fillRect(0, h - bar * shut, w, bar * shut);
}
