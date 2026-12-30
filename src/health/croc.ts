/**
 * The picture: a crocodile, opening wide for a small bird with a doctor's
 * head mirror.
 *
 * Everything is in one set of units with the hinge of the jaw at 0,0 and the
 * snout out to the left. One unit is one pixel on a 1600 x 900 page.
 */
import { DUR, SPRING, STAGGER } from "../motion/tokens";
import { CREAM, GOLD, MINT, PLUM, RED, STRAW, TEAL } from "./ink";
import { dice, draw, ticks, type Cut, type Piece, type Point, type Tick } from "./paper";

/* ------------------------------------------------------------- the shapes */
const UPPER: Point[] = [
  [70, 34], [-60, 16], [-170, 26], [-290, 6], [-405, 26], [-520, 8], [-625, 26], [-700, 14],
  [-734, -34], [-722, -92], [-672, -126], [-610, -112], [-556, -78], [-430, -88], [-318, -112], [-232, -132],
  [-206, -206], [-134, -252], [-52, -236], [-8, -176], [70, -172], [150, -120], [160, -20],
];
const LOWER: Point[] = [
  [110, -40], [0, 8], [-130, 26], [-270, 10], [-400, 28], [-530, 12], [-640, 20], [-704, 8, 1],
  [-716, 56], [-676, 104], [-540, 124], [-380, 134], [-220, 168], [-70, 226], [80, 300], [200, 300], [200, 0],
];
const CHIN: Point[] = [
  [-690, 72, 1], [-560, 82], [-400, 90], [-240, 122], [-90, 178], [90, 260], [180, 360], [20, 300], [-120, 236], [-250, 182], [-400, 146], [-560, 134], [-660, 112],
];
const TONGUE: Point[] = [
  [40, -30], [-90, -26], [-210, -4], [-330, -22], [-440, -8], [-530, -34], [-590, -26], [-606, 6], [-570, 40], [-440, 66], [-220, 78], [40, 90],
];
const TOOTH: Point[] = [[-31, -16, 1], [-24, 26], [-9, 70], [3, 90], [13, 72], [25, 30], [32, -14, 1]];
const STUB: Point[] = [[-34, -16, 1], [-28, 22], [-14, 54], [2, 62], [16, 50], [28, 18], [33, -16, 1]];
const SCUTE: Point[] = [[-62, 30, 1], [-40, -14], [4, -72], [22, -66], [46, -8], [66, 30, 1]];
const SCALE: Point[] = [[-38, -24, 1], [-36, 8], [-18, 33], [5, 38], [26, 27], [38, 2], [36, -26, 1], [0, -31]];
const LID: Point[] = [[-60, 6, 1], [-54, -34], [-14, -62], [32, -52], [58, -14], [60, 12, 1], [0, 2]];

const crown = (x: number) => -214 - 46 * Math.sin((x + 40) / 260) - x * 0.03;
const BODY: Point[] = [
  [-60, -110], [40, -196], [200, crown(200)], [420, crown(420)], [700, crown(700)], [980, crown(980)], [1300, crown(1300)], [1700, crown(1700)],
  [2200, crown(2200)], [2220, 700, 1], [-40, 700, 1], [-10, 420], [-60, 200],
];

/** One pleat of the mouth: a wedge from the hinge, cut by hand. */
const pleat = (reach: number): Point[] => [
  [70, -26, 1], [-reach * 0.5, -reach * 0.15], [-reach * 0.96, -reach * 0.24, 1], [-reach * 1.02, -reach * 0.04], [-reach * 0.95, reach * 0.2, 1], [-reach * 0.5, reach * 0.13], [70, 40, 1],
];

/** Short marks that run down something from where it is held. */
const down = (x: number, y: number, reach: number, inks: string[], seed: number): Tick[] =>
  ticks([[x, y], [x + 2, y + reach]], inks, seed, { gap: 22, long: 17, wide: 5, stray: 4 });

export const CUTS = {
  body: {
    shape: BODY, ink: TEAL, under: MINT, slip: [-6, -13], rough: 13,
    ticks: [
      ...ticks([[60, -168], [400, -226], [800, -214], [1400, -260], [2100, -260]], [MINT, STRAW, MINT], 3, { gap: 46, long: 30, wide: 7 }),
      ...ticks([[20, 260], [60, 420], [120, 640]], [MINT, STRAW], 4, { gap: 40, long: 28, wide: 7 }),
    ],
  },
  upper: {
    shape: UPPER, ink: TEAL, under: MINT, slip: [-5, -13], rough: 13,
    ticks: [
      ...ticks([[-690, -66], [-600, -66], [-430, -48], [-250, -70]], [MINT, GOLD, MINT], 11, { gap: 36, long: 26, wide: 6 }),
      ...ticks([[-640, -22], [-480, -20], [-300, -30], [-120, -26], [40, -40]], [MINT, STRAW], 12, { gap: 40, long: 28, wide: 6 }),
      ...ticks([[-170, -120], [-60, -110], [70, -110]], [MINT, GOLD], 13, { gap: 36, long: 24, wide: 6 }),
    ],
    dots: [
      { x: -672, y: -84, r: 13, ink: PLUM },
      { x: 34, y: -92, r: 9, ink: GOLD }, { x: 66, y: -66, r: 12, ink: GOLD }, { x: 38, y: -48, r: 7, ink: STRAW }, { x: 84, y: -106, r: 7, ink: STRAW }, { x: 98, y: -34, r: 9, ink: GOLD },
    ],
  },
  lower: {
    shape: LOWER, ink: TEAL, under: MINT, slip: [-11, 10], rough: 13,
    ticks: ticks([[-660, 46], [-500, 52], [-330, 58], [-150, 86], [20, 130]], [MINT, GOLD, MINT], 21, { gap: 38, long: 28, wide: 6 }),
  },
  chin: {
    shape: CHIN, ink: STRAW, under: RED, slip: [-4, 11], rough: 8,
    ticks: ticks([[-640, 98], [-480, 110], [-300, 136], [-120, 200], [60, 284]], [GOLD, RED, GOLD], 22, { gap: 27, long: 24, wide: 6, lean: 1.45, stray: 3 }),
  },
  tongue: {
    shape: TONGUE, ink: RED, under: STRAW, slip: [-3, -10], rough: 13,
    ticks: ticks([[-566, -2], [-440, 14], [-320, 2], [-200, 18], [-60, 4]], [STRAW, GOLD, PLUM], 31, { gap: 32, long: 24, wide: 6 }),
  },
  pleatA: { shape: pleat(640), ink: PLUM, under: RED, slip: [-8, -12], rough: 13, ticks: ticks([[-120, 0], [-610, -10]], [RED, RED, GOLD], 41, { gap: 44, long: 34, wide: 7 }) },
  pleatB: { shape: pleat(590), ink: PLUM, under: RED, slip: [-8, -12], rough: 13, ticks: ticks([[-90, 6], [-560, 14]], [RED, GOLD, RED], 42, { gap: 46, long: 32, wide: 7 }) },
  toothA: { shape: TOOTH, ink: CREAM, under: RED, slip: [8, 4], rough: 8, ticks: down(-4, 6, 56, [STRAW, GOLD], 51) },
  toothB: { shape: STUB, ink: CREAM, under: MINT, slip: [-8, 5], rough: 8, ticks: down(2, 2, 40, [STRAW, RED], 52) },
  toothC: { shape: TOOTH, ink: STRAW, under: RED, slip: [8, 4], rough: 8, ticks: down(-4, 6, 56, [CREAM, GOLD], 53) },
  scuteA: { shape: SCUTE, ink: RED, under: STRAW, slip: [-9, -5], rough: 8, ticks: [...down(-12, -26, 46, [GOLD, STRAW], 61), ...down(18, -30, 48, [PLUM, GOLD], 62)] },
  scuteB: { shape: SCUTE, ink: MINT, under: PLUM, slip: [-9, -4], rough: 8, ticks: [...down(-14, -20, 40, [TEAL, CREAM], 63), ...down(16, -32, 50, [TEAL, STRAW], 64)] },
  scuteC: { shape: SCUTE, ink: STRAW, under: RED, slip: [-9, -4], rough: 8, ticks: [...down(-12, -22, 42, [GOLD, RED], 65), ...down(18, -30, 48, [GOLD, TEAL], 66)] },
  scaleA: { shape: SCALE, ink: MINT, under: PLUM, slip: [6, 7], rough: 8, ticks: [...down(-14, -14, 36, [TEAL, CREAM], 71), ...down(13, -16, 34, [TEAL], 72)] },
  scaleB: { shape: SCALE, ink: GOLD, under: RED, slip: [6, 7], rough: 8, ticks: [...down(-14, -14, 36, [RED, STRAW], 73), ...down(13, -16, 34, [STRAW], 74)] },
  scaleC: { shape: SCALE, ink: STRAW, under: TEAL, slip: [6, 8], rough: 8, ticks: [...down(-14, -14, 36, [GOLD, TEAL], 75), ...down(13, -16, 34, [GOLD], 76)] },
  scaleD: { shape: SCALE, ink: RED, under: PLUM, slip: [6, 7], rough: 8, ticks: [...down(-14, -14, 36, [GOLD, STRAW], 77), ...down(13, -16, 34, [GOLD], 78)] },
  lid: { shape: LID, ink: MINT, under: PLUM, slip: [3, 8], rough: 8, ticks: ticks([[-38, -20], [-6, -40], [36, -28]], [TEAL, STRAW], 81, { gap: 20, long: 14, wide: 5, stray: 3 }) },
  /* The bird stands on its feet at 0,0 and looks right, down the throat. */
  bird: {
    shape: [[-134, -98, 1], [-84, -116], [-50, -152], [-34, -196], [0, -236], [46, -246], [84, -224], [94, -178], [86, -118], [56, -58], [8, -28], [-46, -36], [-88, -64], [-138, -74, 1]],
    ink: STRAW, under: RED, slip: [-10, 7], rough: 8,
    ticks: [
      ...ticks([[70, -168], [64, -118], [30, -66]], [GOLD, RED, GOLD], 91, { gap: 21, long: 18, wide: 6, stray: 7 }),
      ...ticks([[-22, -176], [4, -216]], [GOLD, CREAM], 92, { gap: 18, long: 16, wide: 5 }),
      ...ticks([[-60, -48], [0, -42]], [GOLD, RED], 95, { gap: 20, long: 15, wide: 5 }),
    ],
    dots: [{ x: 58, y: -190, r: 10, ink: PLUM }],
  },
  wing: {
    shape: [[22, -148, 1], [38, -106], [6, -70], [-60, -62], [-150, -88, 1], [-90, -104], [-38, -136]],
    ink: GOLD, under: PLUM, slip: [3, 9], rough: 8,
    ticks: [...ticks([[8, -116], [-36, -96], [-112, -86]], [RED, CREAM, RED], 93, { gap: 22, long: 19, wide: 6, stray: 3 }), ...ticks([[10, -88], [-50, -76]], [CREAM, RED], 96, { gap: 22, long: 15, wide: 5, stray: 2 })],
  },
  beak: { shape: [[84, -212, 1], [122, -204], [170, -172, 1], [122, -166], [86, -170, 1]], ink: RED, under: PLUM, slip: [-2, 8], rough: 8, ticks: ticks([[96, -192], [144, -178]], [GOLD, STRAW], 94, { gap: 16, long: 13, wide: 5, stray: 3 }) },
  band: {
    shape: [[-30, -208, 1], [10, -232], [58, -238], [94, -214, 1], [90, -198, 1], [54, -220], [12, -214], [-30, -190, 1]],
    ink: PLUM, under: RED, slip: [-1, 6], rough: 6,
    dots: [{ x: 66, y: -248, r: 27, ink: CREAM }, { x: 66, y: -248, r: 7, ink: PLUM }],
  },
  leg: { shape: [[-6, -40, 1], [6, -40, 1], [8, 30, 1], [-6, 30, 1]], ink: RED, under: GOLD, slip: [6, 1], rough: 6 },
} satisfies Record<string, Cut>;

type Name = keyof typeof CUTS;
export type Art = Record<Name, Piece>;

/** Cuts everything out. `right` is the last unit the page can show. */
export async function cutOut(scale: number, right: number): Promise<Art> {
  const names = Object.keys(CUTS) as Name[];
  const pieces = await Promise.all(names.map((name, i) => draw(CUTS[name], scale, i + 2, name === "body" ? right : Infinity)));
  return Object.fromEntries(names.map((name, i) => [name, pieces[i]])) as Art;
}

/* ------------------------------------------------------------- the pieces */
interface Placed { name: Name; x: number; y: number; turn: number; size: number; flip?: boolean; at: number }

/** Where a jaw's lip is at x, near enough to plant a tooth in it. */
const lip = (x: number, line: readonly Point[]) => line.reduce((near, point) => (Math.abs(point[0] - x) < Math.abs(near[0] - x) ? point : near))[1];

const roll = dice(7);
const teeth = (from: number, to: number, step: number, line: readonly Point[], names: Name[], size: number, start: number): Placed[] => {
  const row: Placed[] = [];
  for (let x = from, i = 0; x > to; x -= step * roll(0.86, 1.16), i += 1) {
    row.push({ name: names[i % names.length], x, y: lip(x, line), turn: roll(-0.14, 0.14), size: size * roll(0.8, 1.2), flip: roll() > 0.5, at: start + i * STAGGER.paper });
  }
  return row;
};
const UPPER_NEAR = teeth(-128, -700, 76, UPPER.slice(0, 8), ["toothA", "toothB"], 1.04, 0.16);
const UPPER_FAR = teeth(-250, -690, 82, UPPER.slice(0, 8), ["toothC"], 0.74, 0.3);
const LOWER_NEAR = teeth(-166, -690, 80, LOWER.slice(0, 8), ["toothB", "toothA"], 0.98, 0.22).filter(({ x }) => Math.abs(x + 512) > 62);
const LOWER_FAR = teeth(-440, -690, 74, LOWER.slice(0, 8), ["toothC"], 0.74, 0.36);

const SCUTES: Placed[] = Array.from({ length: 19 }, (_, i) => {
  const x = 206 + i * 104;
  return { name: (["scuteA", "scuteB", "scuteC"] as const)[i % 3], x, y: crown(x) + 4, turn: roll(-0.08, 0.1), size: roll(0.86, 1.2), flip: roll() > 0.5, at: 0.12 + i * STAGGER.paper };
});
const SNOUT: Placed[] = ([[-262, -138, 0.7], [-350, -118, 0.62], [-436, -100, 0.56], [-514, -98, 0.48]] as const).map(([x, y, size], i) => (
  { name: (["scuteC", "scuteA", "scuteB"] as const)[i % 3], x, y, turn: roll(-0.1, 0.1), size, at: 0.1 + i * STAGGER.paper }
));
/** Scales, laid in courses like roof tiles, from the head back. */
const SCALES: Placed[] = [];
for (let column = 0; column < 29; column += 1) {
  for (let row = 0; row < 8; row += 1) {
    const x = 96 + column * 74 + roll(-7, 7);
    const y = crown(x) + 92 + row * 78 + (column % 2) * 39 + roll(-6, 6);
    const name = (["scaleA", "scaleB", "scaleA", "scaleC", "scaleD"] as const)[Math.floor(roll(0, 5))];
    SCALES.push({ name, x, y, turn: roll(-0.16, 0.16), size: roll(0.88, 1.1), at: 0.18 + column * STAGGER.paper + row * 0.03 });
  }
}

/** Where along the lower jaw the bird stands. The near teeth leave it room. */
const PERCH = -520;
const BIRD = 0.84;

/* ------------------------------------------------------------- the motion */
const clamp = (v: number) => Math.max(0, Math.min(1, v));

/** The one big move. Same curve as EASE.paper, which the headline uses. */
function unfold(p: number) {
  const x = clamp(p);
  let [low, high] = [0, 1];
  for (let i = 0; i < 20; i += 1) {
    const s = (low + high) / 2;
    if (3 * (1 - s) ** 2 * s * 0.24 + 3 * (1 - s) * s * s * 0.28 + s ** 3 < x) low = s;
    else high = s;
  }
  return 3 * (1 - low) ** 2 * low * 0.36 + 3 * (1 - low) * low * low + low ** 3;
}

/** 0 to 1 the way hung paper gets there: too far, and back. */
export function swing(t: number) {
  if (t <= 0) return 0;
  const { stiffness, damping, mass } = SPRING.hang;
  const fade = damping / (2 * mass);
  const rate = Math.sqrt(stiffness / mass - fade * fade);
  return 1 - Math.exp(-fade * t) * (Math.cos(rate * t) + (fade / rate) * Math.sin(rate * t));
}

export interface Pose {
  /** Seconds since the drawing was ready. */
  t: number;
  /** How far the upper jaw opens, in radians. */
  wide: number;
  /** Where the cursor is: -1 to 1 across and down. */
  lookX: number;
  lookY: number;
  /** 1 while the button is under the hand. */
  keen: number;
  /** 0 when nothing may move. */
  life: number;
  /** The last unit the page can show; nothing past it is painted. */
  right: number;
}

/** Where the snout can get to, for the layout. */
export const REACH = { left: 764, right: 214, below: 318, tip: 762, lift: 0.17 } as const;
/** The most the jaw ever adds to `wide`: breath, cursor and button. */
export const EXTRA = 0.075;
const DROP = 0.15;

/** Whoever else is in the picture. Each is handed the jaw it stands on. */
export interface Guests {
  /** Where the bird stands when it has made room for them. */
  bird?: { x: number; size: number };
  /** Behind the whole animal. */
  behind?: () => void;
  /** On the tongue, behind the near teeth. The bird is among them. */
  aboard?: (low: number) => void;
  /** On top, with the upper jaw. */
  atop?: (up: number) => void;
}

export function paint(context: CanvasRenderingContext2D, art: Art, { t, wide, lookX, lookY, keen, life, right }: Pose, guests: Guests = {}) {
  const put = (name: Name) => {
    const { canvas, x, y, w, h } = art[name];
    context.drawImage(canvas, x, y, w, h);
  };
  const group = (x: number, y: number, turn: number, body: () => void) => {
    context.save();
    context.translate(x, y);
    context.rotate(turn);
    body();
    context.restore();
  };
  /* A piece grows out of the edge it is held by. */
  const plant = (list: Placed[], way: 1 | -1, sway: (i: number) => number) => list.forEach((piece, i) => {
    const grown = swing(t - piece.at);
    if (grown <= 0.01 || piece.x > right + 80) return;
    group(piece.x, piece.y, piece.turn + sway(i), () => {
      context.scale(piece.size * (piece.flip ? -1 : 1) * Math.min(1, 0.5 + grown * 0.5), piece.size * grown * way);
      put(piece.name);
    });
  });

  const opened = unfold(t / DUR.open);
  const breath = life * Math.sin(t * 1.15) * 0.014;
  const up = opened * (wide + breath + life * (keen * 0.035 - lookY * 0.024));
  const low = -opened * (DROP + breath * 0.5 + life * keen * 0.02);
  const still = () => 0;
  const dangle = (i: number) => life * Math.sin(t * 1.9 + i * 1.3) * 0.028;

  const invite = (guest: (() => void) | undefined) => { context.save(); guest?.(); context.restore(); };
  invite(guests.behind);
  group(0, life * Math.sin(t * 1.15 + 0.6) * 3, 0, () => {
    plant(SCUTES, 1, (i) => life * Math.sin(t * 1.4 - i * 0.55) * 0.05);
    put("body");
    plant(SCALES, 1, still);
  });

  /* The mouth is a paper fan between the jaws. */
  for (let i = 0; i < 5; i += 1) {
    const part = i / 4;
    group(0, 12, low * (1 - part) + up * part + (0.5 - part) * 0.16 * opened, () => {
      /* Shut, the fan is folded flat between the lips. */
      context.scale(1, 0.06 + opened * 0.94);
      put(i % 2 ? "pleatB" : "pleatA");
    });
  }

  group(0, 0, up, () => plant(UPPER_FAR, 1, dangle));
  group(0, 0, low, () => plant(LOWER_FAR, -1, still));

  /* The bird was in there all along. */
  const rise = swing(t - 0.62);
  const { x: perch, size } = guests.bird ?? { x: PERCH, size: BIRD };
  const [birdX, birdY] = [perch * Math.cos(low), perch * Math.sin(low) - 36];
  if (rise > 0.01) {
    const hop = life * Math.max(0, Math.sin(t * 0.9)) ** 24 * 16 + life * keen * 10;
    const facing = lookX < -0.02 ? Math.max(-1, 1 + (lookX + 0.02) * 40) : 1;
    group(birdX, birdY + (1 - rise) * 300 - hop, life * Math.sin(t * 1.7) * 0.03, () => {
      context.scale(size * (facing || 0.01), size);
      group(-14, 0, 0, () => put("leg"));
      group(24, 0, 0, () => put("leg"));
      put("beak");
      put("bird");
      put("band");
      group(12, -124, life * (Math.max(0, Math.sin(t * 0.9 + 0.2)) ** 24 * 0.4 + keen * 0.3), () => {
        context.translate(-12, 124);
        put("wing");
      });
    });
  }

  invite(() => guests.aboard?.(low));
  group(0, 0, low, () => {
    const roll = unfold((t - 0.08) / DUR.open);
    group(40, 20, life * Math.sin(t * 1.3) * 0.008, () => {
      context.scale(0.35 + roll * 0.65, 1);
      context.translate(-40, -20);
      put("tongue");
    });
    plant(LOWER_NEAR, -1, still);
    put("lower");
    put("chin");
  });

  group(0, 0, up, () => {
    plant(UPPER_NEAR, 1, dangle);
    plant(SNOUT, 1, (i) => life * Math.sin(t * 1.4 + i * 0.6) * 0.04);
    put("upper");
    /* The eye stays clean. It follows the cursor; the lid comes down over it. */
    group(-128, -176, -up * 0.55, () => {
      context.fillStyle = CREAM;
      context.beginPath();
      context.arc(0, 0, 46, 0, Math.PI * 2);
      context.fill();
      context.fillStyle = PLUM;
      context.beginPath();
      /* Never past the edge of the white. */
      const [glanceX, glanceY] = [-10 + lookX * 14 * life, 8 + lookY * 12 * life];
      const near = Math.min(1, 21 / Math.hypot(glanceX, glanceY));
      context.arc(glanceX * near, glanceY * near, 22, 0, Math.PI * 2);
      context.fill();
      const blink = life * Math.max(0, Math.sin(t * 1.31 + 1.1) * Math.sin(t * 0.47 + 0.5)) ** 40;
      group(0, -12 + blink * 44, 0, () => put("lid"));
    });
  });
  invite(() => guests.atop?.(up));
}
