/**
 * Things a scene can do, whoever is in it: a ground torn over another, a page
 * scribbled out, rain, and a circle of people holding hands. The film and the
 * page both use them.
 */
import { dice } from "./paper";
import { DOCTOR, grip, person, reach as reachFor, seated, tube, type Arm, type Stance } from "./people";
import { clamp, hang, lay, mix, place, smooth, span, under, type Art, type Bit, type Place } from "./puppet";
import { blink } from "./you";

const TAU = Math.PI * 2;
type Context = CanvasRenderingContext2D;

/* --------------------------------------------------------------- grounds */
const roll = dice(4242);
/** How far a torn edge strays, all the way round. Fixed, so it never flickers. */
const STRAY = Array.from({ length: 360 }, () => roll(-1, 1));

/** A disc torn out of paper, with a sliver of a second colour. Canvas pixels. */
export function tornDisc(context: Context, x: number, y: number, r: number, ink: string, slip: string, px: number) {
  if (r <= 0) return;
  context.setTransform(1, 0, 0, 1, 0, 0);
  for (const [colour, off] of [[slip, 13 * px], [ink, 0]] as const) {
    context.beginPath();
    STRAY.forEach((stray, i) => {
      const [turn, reach] = [(i / STRAY.length) * TAU, Math.max(1, r + off + stray * Math.min(9 * px, r * 0.08))];
      context.lineTo(x + Math.cos(turn) * reach, y + Math.sin(turn) * reach);
    });
    context.fillStyle = colour;
    context.fill();
  }
}
/** The outline of a torn sheet from corner to corner. Canvas pixels. */
export function sheet(x: number, y: number, w: number, h: number, px: number, seed = 0) {
  const path = new Path2D();
  const edge = (ax: number, ay: number, bx: number, by: number, from: number) => {
    const count = Math.max(2, Math.ceil(Math.hypot(bx - ax, by - ay) / (15 * px)));
    for (let i = 0; i < count; i += 1) {
      const stray = STRAY[(seed * 37 + from + i) % 360] * 5 * px;
      path.lineTo(ax + ((bx - ax) * i) / count + stray, ay + ((by - ay) * i) / count + stray * 0.8);
    }
  };
  edge(x, y, x + w, y, 0); edge(x + w, y, x + w, y + h, 90); edge(x + w, y + h, x, y + h, 180); edge(x, y + h, x, y, 270);
  path.closePath();
  return path;
}
/** Land from `top` down, with a torn edge that rises and falls. */
export function land(context: Context, w: number, h: number, top: number, ink: string, slip: string, px: number, slide = 0) {
  context.setTransform(1, 0, 0, 1, 0, 0);
  const step = 16 * px;
  const first = Math.floor(slide / step);
  for (const [colour, off] of [[slip, -14 * px], [ink, 0]] as const) {
    context.beginPath();
    context.moveTo(-step, h + 9);
    for (let i = -1; i <= w / step + 2; i += 1) {
      const n = i + first;
      const hill = Math.sin(n * 0.021) * 26 + Math.sin(n * 0.047 + 2) * 12;
      context.lineTo(n * step - slide, top + off + (hill + STRAY[((n % 360) + 360) % 360] * 5) * px);
    }
    context.lineTo(w + step, h + 9);
    context.fillStyle = colour;
    context.fill();
  }
}

/** The page scribbled out, top to bottom and back and forth. From 0 to 1 it
 *  goes on; from 1 to 2 it is rubbed off again, the same way. */
export function scribble(context: Context, art: Art, p: number, W: number, H: number, view: Place) {
  if (p <= 0 || p >= 2) return;
  const rows = Math.ceil(H / 74) + 2;
  const long = (W * 1.2) / 1500;
  /* Pressed harder at the end, until nothing shows between the strokes. */
  const thick = 1 + 0.6 * smooth(span(p, 0.6, 1));
  const bits: Bit[] = [];
  for (let i = 0; i < rows; i += 1) {
    const through = (v: number) => smooth(clamp((v * (rows + 1.6) - i) / 1.6));
    const off = p > 1;
    const drawn = off ? 1 - through(p - 1) : through(p);
    if (drawn <= 0) continue;
    /* A stroke starts at one side and is drawn to the other. */
    const way = (i % 2 ? 1 : -1) * (off ? -1 : 1);
    bits.push({ name: "scrawl", at: under(place(0, (i - 0.5) * 74 - H / 2, -0.07 * (i % 2 ? 1 : -1)), under(place(way * W * 0.6, 0, 0, long * drawn, thick), place(-way * 750, 0))) });
  }
  lay(context, art, bits, view);
}

/* ----------------------------------------------------------------- weather */
const DROPS = Array.from({ length: 84 }, () => ({ x: roll(-0.62, 0.62), y: roll(0, 1), fast: roll(0.75, 1.25), size: roll(0.6, 1.2), kind: Math.floor(roll(0, 3)) }));
/** Rain, everywhere `falls` says it does. */
export const rain = (t: number, W: number, H: number, much: number, falls: (x: number, y: number) => boolean): Bit[] =>
  DROPS.slice(0, Math.round(DROPS.length * much)).flatMap(({ x, y, fast, size }) => {
    const down = (y + t * fast * 0.62) % 1;
    const [px, py] = [x * W * 1.1 - (down - 0.5) * 110, (down - 0.5) * (H + 120)];
    return falls(px, py) ? [{ name: "drop", at: place(px, py, 0.14, size, size * 1.2) }] : [];
  });
/** Blossom coming down where the rain was. */
export const petals = (t: number, W: number, H: number, much: number, falls: (x: number, y: number) => boolean, size = 1): Bit[] =>
  DROPS.slice(0, Math.round(DROPS.length * much)).flatMap(({ x, y, fast, size: own, kind }, i) => {
    const down = (y + t * fast * 0.075) % 1;
    const [px, py] = [x * W * 1.1 + Math.sin(t * 0.7 + i) * 34, (down - 0.5) * (H + 120)];
    return falls(px, py) ? [{ name: kind ? ["pomA", "pomC"][kind - 1] : "fleckA", at: place(px, py, t * 0.4 * fast + i, own * size * (kind ? 0.16 : 0.7)) }] : [];
  });

/* --------------------------------------------------------------- the doctor */
/** Sitting on the ground beside someone, `reach` of the way to touching them.
 *  From where they sit; they reach to their left. `lift` puts that hand under
 *  something, so far, and they lean into it. */
export function listening(t: number, down: number, reach: number, nod = 0, face: Partial<Stance> = {}, lift?: { to: readonly [number, number]; much: number }): Bit[] {
  const drop = down * 262;
  const much = lift?.much ?? 0;
  const lean = -0.36 * much;
  const under_ = lift ? reachFor(-1, lift.to, { squat: drop, lean }, { closed: false }) : [0, 0];
  const arm: Arm = [mix(mix(0.3, 1.3, smooth(reach)), under_[0], much), mix(mix(0.35, 0.1, smooth(reach)), under_[1], much), 0, reach > 0.4];
  const stance: Stance = { arms: 0.3, bend: mix(0.3, -1.1, down), left: arm, right: [mix(0.3, 0.52, down), mix(0.3, -1.25, down)], nod: nod - lean * 0.5 + Math.sin(t * 0.9) * 0.02, lean, look: [-0.8, 0.1], ...face };
  const hand = grip(-1, arm, { squat: drop });
  return [
    ...seated(stance, down),
    ...(reach > 0.02 ? [...tube([4, -470 + drop], [hand[4] + 6, hand[5]], mix(20, 96, 1 - reach * 0.5)), { name: "pomA", at: place(hand[4] - 12, hand[5], t * 0.2, 0.34 * clamp(reach * 4)) }] : []),
  ];
}

/* --------------------------------------------------------------- the circle */
/** Everyone, in the order they hold hands. The doctor is one of them, on the
 *  end, and is the one who closes it. */
const HANDS = [0, 6, 4, 3, 5, 7, 2, 8, 1, DOCTOR] as const;
const PITCH = 330;
/** The ring's radius at their feet, and to the tops of their heads. */
export const RING = { feet: (HANDS.length * PITCH) / TAU, tall: 800 } as const;

/**
 * Ten people hand in hand. `unfold` 0 is folded flat, the way a paper chain
 * is cut; 1 is a row. `curl` bends the row round until the two ends meet.
 * From the middle of the row's feet, or once it is a ring from its centre.
 */
export function circle(t: number, unfold: number, curl: number, spin: number): Bit[] {
  const round = Math.max(0.0001, curl) * TAU;
  const R = (HANDS.length * PITCH) / round;
  const gap = (PITCH / 2) * (1 + (300 / R) * Math.min(1, curl * 1.4));
  const arms = Math.asin(clamp((gap - 86) / 316, 0.05, 0.95));
  const centre = mix(0, -RING.feet, curl) + R;
  /* It turns about the middle of itself, row or ring. */
  const pivot = centre - (R * Math.sin(round / 2)) / (round / 2);
  return HANDS.flatMap((who, i) => {
    const along = (i - (HANDS.length - 1) / 2) / HANDS.length;
    const turn = along * round;
    const own = smooth(clamp(unfold * 1.9 - Math.abs(along) * 1.8));
    const flat = along * HANDS.length * PITCH;
    const [x, y] = curl < 0.002 ? [flat * smooth(unfold), 0] : [Math.sin(turn) * R, centre - Math.cos(turn) * R];
    const child = who === 4 ? 0.78 : 1;
    const sway = Math.sin(t * 1.05 + i * 0.7) * 0.03;
    const lift = who === 4 ? arms + 0.22 : arms;
    const at = under(place(0, pivot, spin), place(x, y - pivot, turn + sway * (1 - curl * 0.5), child * Math.max(0.03, own), child));
    const arm: Arm = [lift + sway, 0.06];
    /* Whoever is sitting puts their hands up to where everyone else's are. */
    const up = (side: 1 | -1): Arm => { const at_ = grip(side, arm); return who === 3 ? reachFor(side, [at_[4], at_[5]], {}, { who, closed: false }) : arm; };
    return hang(at, person(who, { arms: 0, bend: 0, left: up(-1), right: up(1), nod: Math.sin(t * 0.8 + i * 1.9) * 0.05, look: [Math.sin(t * 0.5 + i * 2.3) * 0.8, 0], shut: blink(t, i * 0.77) }));
  });
}
