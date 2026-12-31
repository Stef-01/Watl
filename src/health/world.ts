/**
 * What happens behind the words as the page is scrolled.
 *
 *   chart   You walk out along a branch. What is on file about you arrives,
 *           and is wound round you until only your eyes show, and then not.
 *   asks    Each answer sends out a colour, takes a sheet of it off again,
 *           and lands on your wing.
 *   match   Seven doctors say hello, each the way they grew up saying it. Then
 *           one line at a time six are not for you. The
 *           last is close. Then someone sits down, and you open.
 *   visit   You walk through wattle country together, at your pace. A long
 *           word is turned over on the way.
 *   end     Everyone you met takes hands round you.
 *
 * Scrolling says where in the story we are. Things that happen because of it
 * (a sheet leaving, a colour spreading, someone walking off) then take their
 * own time, so they keep their weight however the page is scrolled.
 *
 * Units: about 1000 x 760 always fits in the space the words leave free.
 */
import { bird, butterfly, cockatoo, emu, kangaroo, monarch, pop, tree, wattle } from "./cast";
import { CREAM, GOLD, MINT, ORANGE, PERI, PLUM, RED, STRAW, TEAL, VIOLET } from "./ink";
import { grip, person, type Stance } from "./people";
import { clamp, hang, lay, mix, place, smooth, span, under, type Art, type Bit, type Place } from "./puppet";
import { circle, land, listening, petals, rain, RING, scribble, tornDisc } from "./scenery";
import { card, hello } from "./understood";
import { aloft, blink, butterflyOf, caterpillar, cocoon, freed, LENGTH, PEEP, type Answer, type Face, type Spot } from "./you";

export interface Box { x: number; y: number; w: number; h: number }
/** All in canvas pixels. */
export interface Room {
  w: number;
  h: number;
  /** What the words leave free. */
  space: Box;
  /** Where the circle comes to rest beside the last words. */
  rest: { x: number; y: number; r: number };
}

const TAU = Math.PI * 2;
const NIGHT = "#3d2856";

/* ------------------------------------------------------------ the timing */
/** When each line of an act is up, as parts of that act. */
const even = (count: number, from = 0.07, to = 0.95) => Array.from({ length: count }, (_, i) => [(i + from) / count, (i + to) / count] as const);
export const LINES = {
  chart: [[0.05, 0.18], [0.27, 0.565], [0.83, 0.975]],
  asks: even(7, 0.05, 0.97),
  match: even(10),
  visit: even(6),
} as const;

/** The colours the answers bring back, and last the one that listening does. */
const DAWN = [
  { sky: NIGHT, slip: VIOLET, land: PLUM, edge: VIOLET, text: CREAM },
  { sky: VIOLET, slip: PERI, land: NIGHT, edge: PLUM, text: CREAM },
  { sky: TEAL, slip: MINT, land: PLUM, edge: MINT, text: CREAM },
  { sky: PERI, slip: CREAM, land: VIOLET, edge: PLUM, text: PLUM },
  { sky: STRAW, slip: CREAM, land: ORANGE, edge: RED, text: PLUM },
  { sky: GOLD, slip: ORANGE, land: TEAL, edge: PLUM, text: PLUM },
  { sky: MINT, slip: CREAM, land: TEAL, edge: PLUM, text: PLUM },
] as const;

/* -------------------------------------------------------------- the story */
export interface Tale {
  /** Seconds, always running. */
  t: number;
  look: { x: number; y: number };
  /** How far down the window the first act still is, in canvas pixels. */
  below: number;
  /** How far through each act we are, 0 to 1. */
  chart: number;
  asks: number;
  match: number;
  visit: number;
  end: number;
  /** The answers, each as far as it has landed, and where it set off from. */
  answers: Answer[];
  from: Array<readonly [x: number, y: number]>;
  /** How many answers' worth it has opened. */
  open: number;
  /** How far each colour has spread. */
  rings: number[];
  /** How long each sheet has been in the air. */
  ages: number[];
  /** How long each doctor has been there, and has been leaving. */
  came: number[];
  left: number[];
  /** Seconds since someone listened. */
  heard: number;
  /** Seconds since the last answer. */
  beat: number;
}
export const tale = (): Tale => ({
  t: 0, look: { x: 0, y: 0 }, below: 0, chart: 0, asks: 0, match: 0, visit: 0, end: 0,
  answers: Array.from({ length: 6 }, () => ({ way: null, size: 0 })), from: Array.from({ length: 6 }, () => [0, 0] as const),
  open: 0, rings: DAWN.map(() => 0), ages: Array.from({ length: 7 }, () => 0),
  came: DOCTORS.map(() => 0), left: DOCTORS.map(() => 0), heard: 0, beat: 9,
});
const LISTENED = 6;
/** Lets everything that has been set off carry on, by `step` seconds. */
export function live(tale: Tale, step: number) {
  tale.t += step;
  tale.beat += step;
  const toward = (value: number, yes: boolean, up: number, down: number, most: number) => clamp(value + (yes ? step * up : -step * down), 0, most);
  const slot = tale.match * 10;
  const said = tale.match > 0.004 ? 6 : tale.answers.filter(({ way }) => way !== null).length;
  tale.open += clamp(said - tale.open, -step * 4, step * 0.85);
  /* What was not said is left as it is, once the asking is over. */
  tale.answers.forEach((answer) => { answer.size = answer.way !== null || slot > 0.3 ? Math.min(1, answer.size + step / 1.5) : 0; });
  /* Someone who has gone back up the page finds it as they left it. */
  tale.heard = toward(tale.heard, slot >= 8.8, 1, slot < 6 ? 14 : 3, LISTENED);
  tale.rings = tale.rings.map((ring, i) => toward(ring, i < 6 ? tale.open > i + 0.3 : tale.heard > 0.2, 1 / 2.2, 1 / 0.6, 1));
  tale.ages = aloft(tale.open * 0.72 + tale.heard * 1.3).map((own, i) => toward(tale.ages[i], own > 0, 1, 10, 6));
  DOCTORS.forEach((_, i) => {
    tale.came[i] = toward(tale.came[i], slot > 0.12 + ((i * 4) % 7) * 0.09, 1, 2, 3);
    tale.left[i] = toward(tale.left[i], slot > (i < 6 ? i + 1.2 : 7.72), 1, 2.4, 4);
  });
}
/** The same story held still, at the moment that says each act best. */
export function pose(act: "chart" | "asks" | "match" | "visit" | "end", ways: Answer[]): Tale {
  const still = tale();
  still.t = 31.3;
  /* The first picture comes before the questions. */
  still.answers = act === "chart" ? ways.map(() => ({ way: null, size: 0 })) : ways;
  const reach = { chart: 0.9, asks: 0.5, match: 0.97, visit: 0.82, end: 1 } as const;
  const acts = ["chart", "asks", "match", "visit", "end"] as const;
  for (const name of acts.slice(0, acts.indexOf(act) + 1)) still[name] = name === act ? reach[name] : 1;
  still.open = act === "asks" ? 2 : acts.indexOf(act) > 1 ? 6 : 0;
  for (let i = 0; i < 400; i += 1) { live(still, 0.05); if (act === "asks") still.open = 2; }
  still.t = 31.3;
  return still;
}

/** What colour the window is, and what colour reads on it. */
export function ground(tale: Tale): { sky: string; text: string } {
  if (tale.end > 0.1) return { sky: GOLD, text: PLUM };
  const level = tale.rings.reduce((last, ring, i) => (ring > 0.24 ? i : last), -1);
  if (level >= 0) return DAWN[level];
  return tale.chart > 0.655 ? { sky: PLUM, text: CREAM } : { sky: GOLD, text: PLUM };
}

/* --------------------------------------------------------------- the cast */
const HOOK = -250;
const GROUND = 332;
const BOUGH = HOOK - 54;
const HER = 0.6;
/** What is on file, and where each card hangs in the air first. */
const RECORD = [
  ["Blood type", "O+", -322, -128], ["Form", "Page 3 of 7", 330, -170], ["Last visit", "11 minutes", 346, 8], ["Allergies", "Penicillin", -340, 46],
  ["Medicare no.", "On file", 322, 184], ["Next of kin", "On file", -312, 218], ["Preferred name", "Blank", 84, 306],
] as const;
/** The order the sheets go on. */
const ORDER = [0, 6, 1, 5, 2, 4, 3] as const;
/** Who comes: which of the nine, where they stand, how near, how they go. */
const DOCTORS = [
  { who: 1, x: 238, near: 0, go: "walk" }, { who: 2, x: 86, near: 1, go: "fold" }, { who: 7, x: 400, near: 1, go: "blown" }, { who: 5, x: -12, near: 0, go: "turn" },
  { who: 3, x: 316, near: 1, go: "rush" }, { who: 8, x: 470, near: 0, go: "fall" }, { who: 6, x: 170, near: 1, go: "walk" },
] as const;
/** Anyone, in a white coat with a stethoscope. */
const coat = (bits: readonly Bit[]): Bit[] => bits.flatMap((bit) => {
  const name = bit.name.replace(/^p\d(top|arm|lower)$/, "p9$1");
  return name === "p9top" ? [...(bits.some((other) => other.name === "p3lap") ? [] : [{ name: "p9skirt", at: under(bit.at, place(0, 312)) }]), { name, at: bit.at }] : [{ name, at: bit.at }];
});

export function world(context: CanvasRenderingContext2D, art: Art, room: Room, tale: Tale) {
  const { w, h, space } = room;
  const { t, look, chart, asks, match, visit, end } = tale;
  /** Whether the words are beside us, and not above. */
  const beside = space.x > w * 0.2;
  /* Under the words it comes in closer, and needs headroom for the flowers. */
  const scale = beside ? Math.min(space.w / 1000, space.h / 760) : Math.min(space.w / 900, space.h / 1000);
  const [W, H] = [space.w / scale, space.h / scale];
  const [cx, cy] = [space.x + space.w / 2, space.y + (beside ? H / 2 : Math.max(620, H * 0.58 - 80)) * scale];
  /* We look up at the branch first, and come down it with you. */
  const crane = 130 * (1 - smooth(span(chart, 0.18, 0.27)));
  const view = place(cx + look.x * -7 * scale, cy + tale.below + (crane + look.y * -5) * scale, 0, scale);
  const put = (at: Place, bits: readonly Bit[]) => lay(context, art, bits, at);
  const flood = (ink: string) => { context.setTransform(1, 0, 0, 1, 0, 0); context.fillStyle = ink; context.fillRect(0, 0, w, h); };
  /** The top of what the words leave free. Weather keeps inside it. */
  const top = (space.y - cy) / scale;
  const free = (x: number, y: number) => x > -W / 2 + 12 && y > top + 12;
  /** The right and the foot of the window, from the middle of the space. */
  const right = (w - cx) / scale;
  const foot = (h - cy) / scale;
  /** The middle of the whole window. */
  const whole = place(w / 2, h / 2, 0, scale);

  /* ------------------------------------------------------------- the end */
  const risen = smooth(span(end, 0, 0.15));
  const together = () => {
    flood(GOLD);
    const s = span(end, 0.15, 1);
    const [unfold, curl, settle] = [span(s, 0, 0.26), 0.5 - 0.5 * Math.cos(Math.PI * span(s, 0.28, 0.7)), smooth(span(s, 0.66, 0.84))];
    const size = RING.feet + RING.tall;
    const [fullW, fullH] = [w / scale, h / scale];
    const tall = fullH > fullW;
    const row = tall ? (fullW * 2.2) / 3300 : Math.min((fullW * 0.96) / 3300, (fullH * 0.6) / 800);
    const ringed = (Math.min(fullW, fullH) * (tall ? 0.5 : 0.46)) / size;
    const step = 1 - 0.3 * Math.sin(Math.PI * smooth(span(curl, 0.05, 1)));
    const along = tall ? -0.6 * fullW * smooth(span(s, 0.1, 0.24)) * (1 - smooth(span(s, 0.3, 0.52))) : 0;
    const from = { x: w / 2 + along * scale, y: h / 2 + mix(row * 380, 0, smooth(span(curl, 0, 0.5))) * scale, r: mix(row, ringed, curl) * step * scale };
    const at = { x: mix(from.x, room.rest.x, settle), y: mix(from.y, room.rest.y, settle), r: mix(from.r, room.rest.r / size, settle) };
    const ring = place(at.x, at.y, 0, at.r);
    const spin = (0.5 - 0.5 * Math.cos(Math.PI * span(s, 0.36, 0.72))) * Math.PI + settle * 0.24 + Math.sin(t * 0.12) * 0.1 * settle;
    const joined = smooth(span(s, 0.68, 0.8));
    if (joined > 0.02) {
      put(ring, Array.from({ length: 9 }, (_, i): Bit => { const a = (i / 9) * TAU - spin; return { name: i % 2 ? "leafA" : "leafB", at: place(Math.cos(a) * 200 * joined, Math.sin(a) * 200 * joined, a + Math.PI / 2, 1.05 * joined) }; }));
      put(ring, [{ name: "sun", at: place(0, 0, -spin, 1.02 * joined) }]);
      put(ring, Array.from({ length: 10 }, (_, i) => i).flatMap((i) => {
        const a = (i / 10) * TAU + spin;
        return hang(place(Math.sin(a) * 500, -Math.cos(a) * 500, a), wattle(span(s, 0.7, 0.96) * 3.4 - i * 0.12, { joints: 4, bend: i % 2 ? 0.07 : -0.07, seed: 90 + i, size: 1.5, pace: 0.34, wind: t * 0.8 + i }));
      }));
    }
    put(ring, circle(t, unfold, curl, spin));
    const flying = smooth(span(s, 0.66, 0.84));
    if (flying > 0.01) {
      put(ring, Array.from({ length: 12 }, (_, i) => i).flatMap((i) => {
        const a = (i / 12) * TAU + spin + t * 0.03;
        const out = mix(2600, size + (i % 3 === 1 ? 215 : 165) + Math.sin(t * 0.9 + i * 2) * 22, flying);
        const spot = place(Math.cos(a) * out, Math.sin(a) * out, a + Math.PI / 2);
        return i % 3 === 1 ? hang(under(spot, place(0, 0, 0, 0.8)), bird([1, 0, 6, 3][(i - 1) / 3], Math.sin(t * 6 + i))) : hang(under(spot, place(0, 0, Math.sin(t + i) * 0.3, 1.2)), butterfly(i, 0.6 + 0.4 * Math.cos(t * 5 + i * 1.7)));
      }));
      /* And you, in the middle of it. */
      const own: Face = { t, look: [look.x, look.y], shut: blink(t, 0.4), mood: 1, up: 1 };
      put(ring, hang(place(0, mix(tall ? 1500 : -1500, -10, flying) + Math.sin(t * 1.3) * 8, Math.sin(t * 0.7) * 0.03, 0.76), butterflyOf(tale.answers, 0.86 + Math.sin(t * 1.6) * 0.14, own, 0, 1)));
    }
  };
  if (risen >= 1) { together(); return; }

  /* ------------------------------------------------------------- the sky */
  const dark = chart > 0.71;
  flood(dark ? PLUM : GOLD);
  const pan = -250 * smooth(span(match, 0.004, 0.09)) * (1 - smooth(span(tale.heard, 0.2, 2.4)));
  const heart = under(view, place(pan, 60));
  const far = Math.hypot(w, h);
  const slide = visit * 6;
  /* We walk, and stop for the third line, and walk on. */
  const gone = 640 * (smooth(span(slide, 0, 0.5)) * 0.25 + Math.min(slide, 2.02) + Math.max(0, slide - 2.98));
  /* We make room for whoever joins us. */
  const company = smooth(span(gone, 2250, 2700));
  const settle = smooth(span(visit, 0, 0.1));
  const floor = under(view, place(0, GROUND - 34))[5];
  if (dark) {
    land(context, w, h, floor, NIGHT, VIOLET, scale);
    DAWN.forEach(({ sky, slip, land: earth, edge }, i) => {
      const ring = tale.rings[i];
      if (ring <= 0 || tale.rings[i + 1] >= 1) return;
      const r = (1 - (1 - ring) ** 2.2) * far;
      if (ring >= 1) flood(sky); else tornDisc(context, heart[4], heart[5], r, sky, slip, scale);
      context.save();
      if (ring < 1) { context.beginPath(); context.arc(heart[4], heart[5], r, 0, TAU); context.clip(); }
      if (i === 6 && visit > 0) {
        const rise = smooth(span(visit, 0, 0.12));
        /* Laid end to end, as far as the window goes. */
        const range = (name: string, y: number, size: number, speed: number): Bit[] => {
          const wide = 2970 * size;
          const from = -cx / scale - ((gone * speed) % wide);
          return Array.from({ length: Math.ceil((w / scale) / wide) + 1 }, (_, n): Bit => ({ name, at: place(from + (n + 0.5) * wide, y, 0, size) }));
        };
        put(under(view, place(0, GROUND + 330 * (1 - rise))), [...range("ridgeB", -120, 0.6, 0.1), ...range("ridgeA", -64, 0.54, 0.2)]);
      }
      land(context, w, h, floor, earth, edge, scale, i === 6 ? gone * scale : 0);
      context.restore();
    });
  }
  const wet = dark ? smooth(span(chart, 0.71, 0.8)) * (1 - tale.open / 3.4) : 0;
  if (wet > 0.02) put(view, rain(t, W, H * 1.2, wet * 0.8, free));
  const bright = clamp(tale.open / 5) * 0.55 + (tale.heard > 0 ? 0.35 : 0);
  if (dark && bright > 0.05) put(view, petals(t, W, H * 1.2, bright, free));
  if (!dark) {
    put(view, [{ name: "sun", at: place(right * 0.56, mix(200, -150, smooth(span(chart, -0.1, 0.2))), t * 0.03, 1) }]);
    put(view, petals(t, W, H * 1.2, 0.4, free, 0.8));
  }

  /* ------------------------------------------------------------ the bough */
  const lift = smooth(span(visit, 0, 0.05));
  const tip = -W / 2 + 74;
  const long = right + 60 - tip;
  if (lift < 1) {
    const flower = dark ? tale.heard * 1.2 - 0.6 : 30;
    /* Up and away, unless that is where the words are. */
    const outside = under(view, beside ? place(0, lift * -(H / 2 + 200)) : place(lift * -(right * 2 + 400), 0));
    if (flower > 0) put(outside, [[0.16, 1, 0.62], [0.34, 0, 0.8], [0.52, 1, 0.5], [0.68, 0, 0.62], [0.86, 0, 0.44]].flatMap(([from, below, size], i) => hang(
      place(right + 60 - from * long, BOUGH + (below ? 10 : -10), (below ? Math.PI : 0) + (i % 2 ? 0.24 : -0.2)),
      wattle(flower - i * 0.3, { joints: 4, bend: i % 2 ? 0.1 : -0.1, seed: 40 + i, size, pace: 0.3, wind: t * 0.8 + i }),
    )));
    put(outside, [{ name: "bough", at: under(place(right + 60, BOUGH, 0.012), place(0, 0, 0, -long / 1600, 1)) }]);
  }

  const pointer: readonly [number, number] = [look.x, look.y];

  /* ------------------------------------------------------------ the visit */
  if (visit > 0.001) {
    const near = under(view, place(0, GROUND));
    const at = (x: number) => x - gone;
    const inView = (x: number) => x > -cx / scale - 260 && x < right + 260;
    const wood = Array.from({ length: 12 }, (_, i) => ({ x: 820 + i * 390 + (i % 3) * 60, size: 0.42 + ((i * 7) % 5) * 0.035, seed: 11 + i })).filter(({ x }) => inView(at(x)));
    /* The things that pass, then the people who do not. */
    put(near, wood.flatMap(({ x, size, seed }) => hang(place(at(x), -30, 0, size), tree(seed, t * 0.8))));
    const run = (from: number, back: number, slow = 1) => { const x = right + 200 - (gone - from) * slow - back; return inView(x) && gone > from - 40 ? x : null; };
    for (const back of [0, -170, -300]) { const x = run(560, back, 1.35); if (x !== null) put(near, hang(place(x, -8, 0, -0.52, 0.52), emu(gone / 26 + back))); }
    for (const back of [0, -230]) {
      const x = run(1980, back, 1.3);
      const hop = Math.abs(Math.sin(gone / 95 + back));
      if (x !== null) put(near, hang(place(x, -4 - hop * 90, 0, -0.56, 0.56), kangaroo(hop)));
    }
    /* Overhead: up and out before the words, or along under them. */
    const cross = (from: number, lead: number, height: number) => {
      const p = (gone - from) / 900 - lead;
      if (p <= 0 || p >= 1) return null;
      return beside ? place(mix(right + 220, -W * 0.12, p), mix(-250, top - 280, p ** 1.6) + height, -0.3 + p * 0.5)
        : place(mix(right + 260, -right - 260, p), top + 230 + height - Math.sin(p * Math.PI) * 40, -0.1 + p * 0.2);
    };
    for (const [i, kind] of [1, 0, 1, 3].entries()) { const spot = cross(260, i * 0.12, (i % 2) * 70); if (spot) put(view, hang(under(spot, place(0, 0, 0, -0.42, 0.42)), bird(kind, Math.sin(t * 7 + i)))); }
    const black = cross(1700, 0, beside ? -20 : 110);
    if (black) put(view, hang(under(black, place(0, 0, 0.1, 0.46)), cockatoo({ open: 1, beat: Math.sin(t * 2.6), crest: 0.4, nod: 0.05 })));
  }

  /* ----------------------------------------------------------------- you */
  const sway = Math.sin(t * 0.95) * 0.03 * (1 - smooth(span(tale.heard, 0, 1)));
  const hung = under(view, place(pan, HOOK, sway));
  const heartbeat = Math.exp(-(((tale.beat - 1.35) / 0.12) ** 2)) + 0.6 * Math.exp(-(((tale.beat - 1.65) / 0.13) ** 2));
  const swell = place(0, 0, 0, 1 + heartbeat * 0.05, 1 + heartbeat * 0.03);

  if (chart < 0.3 && !dark) {
    /* Out along the branch, and then down off it on a thread. */
    const x = mix(right - 40, 0, smooth(span(chart, -0.12, 0.13)));
    const stopped = smooth(span(chart, 0.1, 0.14));
    const spots = Array.from({ length: LENGTH }, (_, i): Spot => {
      const drop = smooth(span(chart, 0.185 + i * 0.006, 0.25 + i * 0.006));
      const [ax, ay] = [x + i * 46, BOUGH - 62 - (i ? 0 : 14 + stopped * 26)];
      const [bx, by] = i ? [Math.sin(i * 1.1) * 14, HOOK + 56 + (LENGTH - 1 - i) * 62] : [0, HOOK + PEEP - 20];
      return [mix(ax, bx, drop) - Math.sin(drop * Math.PI) * 40, mix(ay, by, drop), 0];
    });
    const down = smooth(span(chart, 0.2, 0.28));
    if (down > 0) put(view, [{ name: "thread", at: place(0, HOOK, 0, 1, 0.3) }]);
    put(view, caterpillar(spots, { t, look: [mix(-0.9, pointer[0], stopped), pointer[1] * stopped], shut: blink(t, 0.1), mood: mix(0.6, 1, stopped), up: mix(1, 0, down) }, { stride: x / 24, ripple: 1 - stopped, feet: 1 - down, head: mix(1, 0.94, down) }));
  } else {
    /* Wound up, and let out, and then off for a walk. */
    const wrap = span(chart, 0.4, 0.58) * 7;
    const wound = Math.floor(wrap) + clamp((wrap % 1) * 2 - 1);
    const glimpse = smooth(span(chart, 0.85, 0.89)) * (1 - smooth(span(chart, 0.955, 0.985)));
    const peep = Math.max(glimpse, smooth(span(asks, 0.02, 0.06)));
    const watched = DOCTORS.reduce((last, { x }, i) => (tale.left[i] > 0 && tale.left[i] < 1.6 ? (x + 250) / 420 : last), pointer[0]);
    const near = smooth(span(match, 0.7, 0.74)) - smooth(span(match, 0.76, 0.79));
    const hope = near > 0 ? near : match > 0.78 && match < 0.86 ? -0.7 : 0.1 + tale.open * 0.1;
    const own: Face = {
      t, shut: Math.max(blink(t, 1), wrap > 6 ? 0 : 0),
      look: tale.heard > 2 || match === 0 ? [mix(pointer[0], 0.7, settle * 0.5), pointer[1]] : [match > 0.7 ? 0.9 : clamp(watched, -1, 1), 0.2],
      mood: tale.heard > 0 ? mix(0.2, 1, smooth(span(tale.heard, 0, 2))) : dark ? (tale.open > 0.5 ? hope : -0.7) : mix(0.8, -0.7, smooth(span(chart, 0.3, 0.46))),
      up: smooth(span(tale.heard, 1, 3)),
    };
    const loose = smooth(span(tale.heard, 0.5, 2));
    /* The thread reaches as far as the topmost sheet. */
    const bare = 62 * smooth(clamp(tale.ages[0] * 2)) + 50 * smooth(clamp(tale.ages[1] * 2));
    if (loose < 1) put(hung, [{ name: "thread", at: place(0, bare - loose * 320, 0, 1, 0.3 + bare / 400) }]);
    const sheets = cocoon({ wound, peep, ages: tale.ages, look: own });
    if (tale.open < 0.02) put(under(hung, swell), sheets);
    else {
      const rise = smooth(span(tale.heard, 1.6, 4.8));
      const [x, y] = [mix(-36, -190 - company * 55, settle), mix(-96, -110 - company * 50, settle) + Math.sin(gone / 160) * 14];
      const size = mix(0.94 / 0.82, mix(0.84, 0.52 - company * 0.06, settle), rise);
      const grown = mix(mix(0.3, 0.54, tale.open / 6), 1, smooth(span(tale.heard, 0.6, 3.6)));
      const flap = Math.sin(t * 1.9);
      const wide = mix(mix(0.05, 0.5, tale.open / 6) + flap * 0.02, 1 - Math.max(0, flap) * 0.16, smooth(span(tale.heard, 0.8, 3.2)));
      const at = under(under(view, place(pan, HOOK, sway * (1 - rise))), place(mix(0, x, rise), mix(PEEP + 96 * size, y - HOOK - flap * 8, rise), settle * 0.06, size));
      const still = tale.answers.map(({ way, size: landed }): Answer => (landed < 1 ? { way: null, size: 0 } : { way, size: 1 }));
      put(under(at, swell), butterflyOf(still, wide, own, flap * rise * 0.3, grown));
      put(under(hung, swell), sheets.filter(({ name }) => name.startsWith("sheet")));
      /* An answer on its way from where it was given. */
      tale.answers.forEach(({ way, size: landed }, i) => {
        if (way === null || landed >= 1) return;
        const only = tale.answers.map((_, k): Answer => (k === i ? { way, size: 1 } : { way: null, size: 0 }));
        const p = smooth(landed);
        put(place(0, 0), butterflyOf(only, wide, own, flap * rise * 0.3, grown).filter(({ name }) => name.startsWith("way")).map(({ name, at: spot }, side) => {
          const to = under(at, spot);
          const piece = art[name];
          /* Not cut yet: ask for it, and it joins in on the way. */
          if (!piece) return { name, at: to };
          const [mx, my] = [piece.x + piece.w / 2, piece.y + piece.h / 2];
          const start = under(place(tale.from[i][0], tale.from[i][1], side ? 0.5 : -0.4, scale * 0.55 * smooth(clamp(landed * 7))), place(-mx, -my));
          /* Down and under the words it was given to. */
          const dip = beside ? Math.sin(p * Math.PI) * (side ? 190 : 130) * scale : 0;
          return { name, at: to.map((v, k) => mix(start[k], v, p) + (k === 5 ? dip : 0)) as unknown as Place };
        }));
      });
    }
    put(hung, freed(tale.ages, butterfly, t, beside ? W / 2 - 170 + pan : undefined));

    /* What is on file. */
    if (chart > 0.26 && chart < 0.6) RECORD.forEach(([label, value, x, y], n) => {
      const here = smooth(span(chart, 0.27 + n * 0.013, 0.32 + n * 0.013));
      const go = smooth(clamp((wrap - n) * 2));
      if (here <= 0 || go >= 1) return;
      const side = n % 2 ? 1 : -1;
      const float = place(x * Math.min(1, W / 1000) + (1 - here) * 240, y + (1 - here) * (foot + 260) + Math.sin(t * 1.1 + n * 2) * 9, Math.sin(t * 0.8 + n) * 0.03 + side * 0.05 + (1 - here) * 0.7);
      const on = place(side * 260, HOOK + ((ORDER[n] + 0.5) / 7) * 430 - 14, side * 0.9);
      const at = under(float.map((v, k) => mix(v, on[k], go)) as unknown as Place, place(0, 0, 0, Math.max(0.05, 1 - go), mix(1, 0.7, go)));
      put(view, [{ name: n % 2 ? "card" : "cardB", at }]);
      if (go > 0.6) return;
      context.setTransform(...under(view, at));
      context.fillStyle = PLUM;
      context.letterSpacing = "-0.6px";
      context.font = '500 25px "Inter Variable", sans-serif';
      context.fillText(label, -126, -14);
      context.font = '600 40px "Inter Variable", sans-serif';
      context.fillText(value, -127, 31);
    });
  }

  /* ----------------------------------------------------------- the doctors */
  if (match > 0 && tale.heard < LISTENED) {
    const row = DOCTORS.map((one, i) => ({ ...one, i })).sort((a, b) => a.near - b.near);
    for (const { who, x, near, go, i } of row) {
      const up = pop(tale.came[i] * 0.8);
      const u = tale.left[i];
      if (up <= 0.01) continue;
      const last = i === 6;
      const close = last ? smooth(span(match, 0.695, 0.735)) : 0;
      const size = (near ? 0.6 : 0.54) + close * 0.04;
      const ease = smooth(clamp(u / 1.3));
      let [dx, dy, turn, wide, tall, step] = [0, 0, 0, 1, 1, last ? Math.sin(span(match, 0.695, 0.735) * Math.PI * 4) * 0.7 * (close < 1 ? 1 : 0) : 0];
      if (go === "walk") { dx = 170 * Math.max(0, u - 0.2) + 60 * Math.max(0, u - 0.2) ** 2; step = u > 0 ? Math.sin(u * 5) : step; }
      if (go === "rush") { dx = 260 * u * u; turn = Math.min(0.12, u * 0.2); step = u * u * 4; }
      if (go === "fold") { tall = 1 - ease; }
      if (go === "turn") { wide = Math.cos(ease * Math.PI * 0.5); dx = ease * 40; }
      if (go === "blown") { dx = 330 * u * u; dy = -160 * u * u - Math.sin(u * 3) * 30 * clamp(u); turn = u * 1.1; }
      if (go === "fall") { turn = 1.52 * (1 - Math.abs(Math.cos(Math.min(u, 1.1) * 1.43)) * (u < 1.1 ? 1 : 0)); dy = 700 * Math.max(0, u - 1.3) ** 2; }
      if (wide < 0.02 || tall < 0.02 || x + dx > right + 340) continue;
      const lean = last ? close * 0.05 : 0;
      const stance: Stance = {
        arms: 0.18, bend: 0.3, step, nod: last ? -0.12 * close : Math.sin(t * 0.9 + i * 1.7) * 0.05, right: last ? [0.3, -1.5, 0, true] : undefined,
        look: [mix(-0.8, 0.9, smooth(clamp(u * 2))), last ? close * 0.5 : 0], shut: blink(t, i * 1.3), mood: mix(0.8, 0.1, smooth(clamp(u * 2))),
      };
      const at = under(view, place(mix(x, 34, close) + dx, GROUND + (near ? 8 : -20) + dy, turn - lean, size * wide, size * tall * up));
      put(at, coat(person(who, stance)));
      if (last) put(at, [{ name: "clip", at: under(grip(1, [0.3, -1.5]), place(-6, 26, 0.5, 0.92)) }]);
    }
    /* They all say hello first, in two rows so that every one can be read. */
    const quiet = 1 - smooth(span(match, 0.084, 0.1));
    if (quiet > 0) for (const back of [true, false]) DOCTORS.forEach(({ who }, i) => {
      if ((i < 3) !== back) return;
      put(under(view, place(Math.min([238, 86, 400, -46, 304, 470, 142][i], right - 53), back ? -212 : -130, Math.sin(t * 1.3 + i) * 0.02)), hello(who, Math.min(1.06, pop((tale.came[i] - 0.6) * 1.1)) * quiet, 0, 0.44));
    });
  }
  /* They were waiting up ahead, and fall in behind. */
  if (visit > 0.001) {
    const near = under(view, place(0, GROUND));
    const pace = Math.sin((gone / (2 * 0.42 * 290 * 0.56)) * Math.PI);
    const joined = ([[0, 2320, 262], [4, 2560, 380], [3, 2800, 486]] as const).flatMap(([who, from, stay]) => {
      const beyond = stay * Math.min(1, right / 560);
      const x = Math.max(beyond, right + 200 - (gone - from));
      if (gone < from - 60 || x > right + 260) return [];
      const settled = x === beyond ? 1 : 0;
      const spot = under(near, place(x, 8 - Math.abs(Math.cos((gone / 137) * Math.PI)) * 4 * settled, 0, who === 4 ? 0.44 : 0.56));
      return [{ who, spot, settled, wings: who === 0 ? smooth(span(gone, from + 540, from + 800)) : smooth(span(gone, from + 300, from + 620)) }];
    });
    /* What they are when they are themselves opens behind all of them. */
    for (const { who, spot, wings } of [...joined].reverse()) {
      if (wings < 0.02) continue;
      const open = 1 - Math.max(0, Math.sin(t * 2.1 + who)) * 0.16;
      if (who === 0) put(spot, hang(place(0, -750, 0, 0.5), cockatoo({ open: wings, beat: Math.sin(t * 2.1) * 0.7, crest: wings, fan: wings * 0.7 })));
      if (who === 3) put(spot, hang(place(0, -470, 0, 0.94), monarch(clamp(wings * open, 0.05, 1)).filter(({ name }) => name === "fore" || name === "hind")));
      if (who === 4) put(spot, ([-1, 1] as const).flatMap((side) => [0.62, 0].map((late, k): Bit => ({ name: "lorywing", at: under(place(side * 54, -500, 0, -side, 1), place(0, 0, mix(-2.5, -0.28 - late, wings) + Math.sin(t * 2.6) * 0.1, 1.12 - k * 0.16)) }))));
    }
    for (const { who, spot, settled, wings } of joined) {
      put(spot, person(who, { arms: mix(0.2, 0.9, wings), bend: 0.2, step: who === 3 ? gone / 90 : pace * settled, nod: Math.sin(t * 0.8 + who) * 0.05, look: [mix(-0.8, 0, wings), 0], shut: blink(t, who) }));
    }
    /* They say hello as they come up to you, and then they are themselves. */
    joined.forEach(({ who, spot }, i) => {
      const from = [2320, 2560, 2800][i];
      put(under(spot, place(0, who === 3 ? -640 : -790)), hello(who, smooth(span(gone, from + 40, from + 150)) * (1 - smooth(span(gone, from + 460, from + 580))), 0, 0.84));
    });
  }
  /* The one who sits down. */
  if (match > 0.79) {
    const s = match * 10;
    const stride = 2 * 0.42 * 290 * HER;
    const steps = span(s, 7.86, 8.2) * 7;
    const down = smooth(span(s, 8.24, 8.46)) * (1 - smooth(span(visit, 0.004, 0.05)));
    const reach = smooth(span(s, 8.5, 8.72)) * (1 - smooth(span(tale.heard, 1, 2.2)));
    const seat = mix(20, W < 950 ? 320 : 370, smooth(span(tale.heard, 0.6, 3.4)));
    const x = mix(seat + (7 - steps) * stride, 170 - company * 130, settle);
    const walking = gone / stride;
    const swing = visit > 0.05 && slide < 5.98 ? Math.sin(walking * Math.PI) : Math.sin(steps * Math.PI) * (steps < 7 ? 1 : 0);
    const arm = (side: number) => [0.2 + side * swing * 0.2, 0.3] as const;
    put(under(view, place(x, GROUND + 6 - Math.abs(Math.cos((visit > 0.05 ? walking : steps) * Math.PI)) * 5, 0, HER)), down > 0
      ? listening(t, down, reach, -0.1 * (1 - smooth(span(tale.heard, 2, 4))))
      : person(9, { arms: 0.2, bend: 0.3, step: swing, nod: Math.sin(t * 0.8) * 0.04 - 0.05, left: arm(1), right: arm(-1), look: [-0.7, 0], shut: blink(t, 2.2) }));
  }
  /* A long word comes up. It is turned over before it can land. */
  const held = smooth(span(slide, 1.04, 1.2)) * (1 - smooth(span(slide, 1.84, 1.98)));
  if (held > 0) {
    const up = beside ? -262 : -330;
    put(under(view, place(170, up - (1 - held) * (slide < 1.5 ? -40 : 160), -0.03 + Math.sin(t * 0.9) * 0.012, 0.64 * held)), card(smooth(span(slide, 1.4, 1.56)), t, smooth(span(slide, 1.56, 1.8))));
  }

  /* The day scribbled out, and rubbed off again. */
  const out = span(chart, 0.6, 0.71) + span(chart, 0.71, 0.82);
  if (out > 0 && out < 2) scribble(context, art, out, w / scale, h / scale, whole);
  /* The wattle comes up over everything. */
  if (risen > 0) land(context, w, h, mix(h + 90 * scale, -90 * scale, risen), GOLD, ORANGE, scale, t * 8);
}

/** Your butterfly, to keep: 1080 by 1350, with nothing on it but the name. */
export function portrait(context: CanvasRenderingContext2D, art: Art, answers: readonly Answer[]) {
  const { width: w, height: h } = context.canvas;
  context.setTransform(1, 0, 0, 1, 0, 0);
  context.fillStyle = GOLD;
  context.fillRect(0, 0, w, h);
  const ways = answers.map(({ way }): Answer => ({ way, size: way === null ? 0 : 1 }));
  for (const [x, turn, seed, size] of [[90, 0.42, 71, 1], [1000, -0.4, 72, 1.08], [300, 0.12, 73, 0.72], [800, -0.16, 74, 0.7]] as const) {
    lay(context, art, wattle(30, { joints: 6, bend: turn * 0.3, seed, size }), place(x, h + 40, turn * 0.6, 1.1));
  }
  lay(context, art, butterflyOf(ways, 1, { mood: 1, look: [0, 0] }, 0.1), place(w / 2, 640, 0.04, 0.94));
}
