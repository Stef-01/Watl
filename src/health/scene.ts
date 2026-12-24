/**
 * Everything the starburst does once the page has opened, on one flat canvas:
 * the visitor's star, the crowd it is chosen from, the one that nearly fits,
 * the one that does, and the grounds they leave behind them.
 *
 * It keeps no timeline of its own. main.ts writes how far through each act the
 * scroll is and every position follows from that, so it can be entered from
 * anywhere and scrubbed either way.
 */
import { gsap, ease } from "../motion/gsap";
import { SPRING } from "../motion/tokens";
import { APART, RAYS, partnerOutline, personOutline } from "./fit.js";

export const BLUE = "#144eac";
const GOLD = "#ffcc3e";
const CREAM = "#fff8e8";
/** A face in the crowd, warming as the crowd thins. Straight from blue to gold
 *  is mud, so it goes by way of the light. */
const warmth = gsap.utils.interpolate(["#2c64c0", "#a9c1ee", GOLD]);
const STEP = (Math.PI * 2) / RAYS;
const INNER = 0.69;

/** Act four, in its own progress. */
export const MATCH = {
  crowd: [0.015, 0.1],
  /** Six sifts, one after another. */
  sift: [0.1, 0.62],
  near: [0.635, 0.76],
  fit: [0.775, 0.94],
  cover: [0.93, 1],
} as const;
const EACH = (MATCH.sift[1] - MATCH.sift[0]) / 6;

const clamp = (v: number) => Math.max(0, Math.min(1, v));
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const between = (v: number, [from, to]: readonly [number, number]) => clamp((v - from) / (to - from));
const inOut = gsap.parseEase(ease("inOut"));
const settle = gsap.parseEase(ease("settle"));
const hash = (n: number) => { const v = Math.sin(n * 91.17) * 43758.5453; return v - Math.floor(v); };

export function pathOf(ring: number[][]) {
  const path = new Path2D();
  ring.forEach(([x, y], i) => (i ? path.lineTo(x, y) : path.moveTo(x, y)));
  path.closePath();
  return path;
}

interface Pose { x: number; y: number; r: number; turn: number }
interface Cell { x: number; y: number; bits: number; wait: number; path: Path2D }

export class Scene {
  /** Progress. `ask` counts screens: 0 is the title, 1 to 6 the questions. */
  ask = -1;
  match = 0;
  visit = 0;
  end = 0;
  /** Where the asterisk of the last name is printed. */
  home: Pose = { x: 0, y: 0, r: 0, turn: 0 };

  private context: CanvasRenderingContext2D;
  private width = 0;
  private height = 0;
  private unit = 0;
  /** 1, 0, or 0.5 for a question left alone. */
  private answers = [0.5, 0.5, 0.5, 0.5, 0.5, 0.5];
  private shown = this.answers.map((value) => ({ value, speed: 0 }));
  private crowd: Cell[] = [];
  private winner = 0;
  private nearly = 0;
  private spin = 0;
  private partner = pathOf(partnerOutline(this.answers));
  private wrong = this.partner;
  private readonly shapes = Array.from({ length: 64 }, (_, bits) => pathOf(personOutline(
    Array.from({ length: 6 }, (_, bit) => (bits >> bit) & 1),
  )));

  constructor(private canvas: HTMLCanvasElement) {
    this.context = canvas.getContext("2d")!;
  }

  measure() {
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    this.width = this.canvas.clientWidth;
    this.height = this.canvas.clientHeight;
    this.canvas.width = Math.round(this.width * ratio);
    this.canvas.height = Math.round(this.height * ratio);
    this.unit = ratio;
    this.gather();
  }

  answer(index: number, value: number) {
    this.answers[index] = value;
    this.gather();
  }

  /** What the sift looks for: a question left alone counts as its first answer. */
  private get wanted() {
    return this.answers.reduce((bits, value, bit) => bits | (value === 0 ? 0 : 1 << bit), 0);
  }

  /** The crowd stands in a plain grid, like a sheet of type. */
  private gather() {
    const { width, height } = this;
    if (!width) return;
    const columns = Math.round(Math.max(9, Math.min(26, width / 58)));
    const size = width / columns;
    const rows = Math.ceil(height / size);
    const wanted = this.wanted;
    this.crowd = Array.from({ length: columns * rows }, (_, i) => {
      const bits = Math.floor(hash(i + 7) * 64);
      return {
        x: (i % columns + 0.5) * size,
        y: (Math.floor(i / columns) + 0.5) * size,
        bits,
        wait: hash(i + 301),
        path: this.shapes[bits],
      };
    });
    /* One of each always stands in the open, clear of the visitor's star. */
    const at = (x: number, y: number) => Math.min(rows - 1, Math.floor(rows * y)) * columns + Math.floor(columns * x);
    const upright = width / height < 2 / 3;
    this.winner = upright ? at(0.06, 0.66) : at(0.13, 0.2);
    this.nearly = upright ? at(0.8, 0.6) : at(0.3, 0.32);
    const place = (index: number, bits: number) => Object.assign(this.crowd[index], { bits, path: this.shapes[bits] });
    this.crowd.forEach((cell, i) => { if (cell.bits === wanted) place(i, wanted ^ (1 << Math.floor(cell.wait * 6))); });
    place(this.winner, wanted);
    place(this.nearly, wanted ^ 32);
    this.partner = pathOf(partnerOutline(this.answers));
    this.wrong = pathOf(partnerOutline(this.answers.map((value, i) => (i === 5 ? 1 - (value === 0 ? 0 : 1) : value))));
  }

  private star(path: Path2D, { x, y, r, turn }: Pose, color: string) {
    const { context, unit } = this;
    const c = Math.cos(turn) * r * unit;
    const s = Math.sin(turn) * r * unit;
    context.setTransform(c, s, -s, c, x * unit, y * unit);
    context.fillStyle = color;
    context.fill(path);
  }

  private ground(color: string) {
    this.context.setTransform(1, 0, 0, 1, 0, 0);
    this.context.fillStyle = color;
    this.context.fillRect(0, 0, this.canvas.width, this.canvas.height);
  }

  /** Radius that clears every corner from (x, y). */
  private cover(x: number, y: number) {
    return (Math.hypot(Math.max(x, this.width - x), Math.max(y, this.height - y)) / INNER) * 1.06;
  }

  /** Steps the rays; true while they are still moving. */
  private settleRays(dt: number) {
    let moving = false;
    this.shown.forEach((ray, i) => {
      const { stiffness, damping, mass } = SPRING.sprout;
      for (let n = 0; n < 4; n += 1) {
        ray.speed += (((this.answers[i] - ray.value) * stiffness - ray.speed * damping) / mass) * (dt / 4);
        ray.value += ray.speed * (dt / 4);
      }
      if (Math.abs(ray.speed) > 0.002 || Math.abs(this.answers[i] - ray.value) > 0.002) moving = true;
    });
    return moving;
  }

  /** The visitor's star beside the question it is being asked. The ray in
   *  play points at the words. */
  private asking(at: number): Pose {
    const { width: w, height: h } = this;
    const upright = w / h < 2 / 3;
    const r = upright ? w * 0.33 : Math.min(w * 0.168, h * 0.33);
    const x = upright ? w * 0.5 : w - r * 1.18 - w * 0.03;
    const roll = settle(clamp((at - 0.12) / 0.75));
    const from = w + r * 1.4;
    return {
      x: mix(from, x, roll),
      y: upright ? h * 0.3 : h * 0.5,
      r,
      turn: (upright ? Math.PI / 2 : Math.PI) - (Math.max(at, 0.75) - 1) * STEP + (1 - roll) * ((from - x) / r),
    };
  }

  still() {
    this.shown.forEach((ray, i) => { ray.value = this.answers[i]; });
    this.ground(BLUE);
    this.star(pathOf(personOutline(this.shown.map((ray) => ray.value))), { ...this.asking(1) }, GOLD);
  }

  draw(delta: number) {
    this.settleRays(delta);
    const { width: w, height: h, match } = this;
    const me = pathOf(personOutline(this.shown.map((ray) => ray.value)));
    if (this.visit > 0 && this.visit < 1) return this.leave(me);
    this.ground(BLUE);
    if (this.end > 0 || this.visit >= 1) return this.finish(me);

    const upright = w / h < 2 / 3;
    const alone = this.asking(Math.min(6, this.ask));
    if (match <= 0) return this.star(me, alone, GOLD);

    /* The sift. */
    const here = between(match, MATCH.crowd);
    const sifted = (match - MATCH.sift[0]) / EACH;
    const wanted = this.wanted;
    const away = between(match, [MATCH.near[0] - 0.02, MATCH.near[0] + 0.03]);
    const small = this.crowd[1].x - this.crowd[0].x;
    this.crowd.forEach((cell, i) => {
      const { bits, wait } = cell;
      if (i === this.winner || i === this.nearly) return;
      const missed = bits ^ wanted;
      const out = missed ? Math.log2(missed & -missed) : 6;
      const left = 1 - inOut(clamp((sifted - out - 0.12 - wait * 0.4) / 0.35));
      const size = settle(clamp(here * 1.8 - wait * 0.8)) * left * (1 - away);
      if (size < 0.01) return;
      const lit = clamp((sifted - 1.5) / 4);
      this.star(cell.path, { x: cell.x, y: cell.y, r: small * 0.37 * size * (1 + lit * 0.12), turn: wait * 0.5 + (1 - left) * 2 }, warmth(lit));
    });

    /* The visitor's star steps round one answer at a time, then goes to meet. */
    const meet = inOut(between(match, [MATCH.near[0] - 0.035, MATCH.near[0] + 0.035]));
    const lean = upright ? Math.PI / 2 : 0;
    const r = upright ? Math.min(w * 0.3, h * 0.135) : Math.min(w * 0.15, h * 0.24);
    const hub = { x: upright ? w * 0.5 : w * 0.62 - (APART * r) / 2, y: upright ? h * 0.36 - (APART * r) / 2 : h * 0.36 };
    const nearing = between(match, MATCH.near);
    const fitting = between(match, MATCH.fit);
    const engaged = clamp((fitting - 0.3) / 0.1);
    this.spin += engaged * delta * 0.21;
    /* A jam is a turn that keeps starting and stopping. */
    const caught = nearing > 0.38 && nearing < 0.72 ? Math.sin(nearing * 150) * 0.035 : 0;
    const steps = clamp(sifted / 6) * 6;
    const turn = alone.turn - (Math.floor(steps) + inOut(steps % 1)) * STEP + caught + (fitting > 0.3 ? (fitting - 0.3) * 3.4 : 0) + this.spin;
    /* For the sift it stands higher and smaller, clear of the words. */
    const above = inOut(here);
    const wait = upright ? { x: w * 0.5, y: h * 0.29, r: w * 0.3 } : { x: w * 0.75, y: h * 0.32, r: Math.min(w * 0.15, h * 0.22) };
    const mine = {
      x: mix(mix(alone.x, wait.x, above), hub.x, meet),
      y: mix(mix(alone.y, wait.y, above), hub.y, meet),
      r: mix(mix(alone.r, wait.r, above), r, meet),
      turn,
    };
    this.star(me, mine, GOLD);

    const beside = (distance: number) => ({ x: hub.x + Math.cos(lean) * distance * r, y: hub.y + Math.sin(lean) * distance * r });
    const travel = (index: number, amount: number, path: Path2D, distance: number, color: string, mesh: number) => {
      const cell = this.crowd[index];
      const to = beside(distance);
      const waiting = settle(clamp(here * 1.8 - cell.wait * 0.8)) * small * 0.37;
      const pose = {
        x: mix(cell.x, to.x, amount),
        y: mix(cell.y, to.y, amount),
        r: mix(waiting * (1 + clamp((sifted - 1.5) / 4) * 0.12), r, amount),
        /* Mirrored about the line between the two centres. */
        turn: 2 * lean - turn + (1 - amount) * 2 + mesh,
      };
      if (pose.r > 0.2) this.star(amount > 0.02 ? path : cell.path, pose, color);
      return pose;
    };
    const lit = warmth(clamp((sifted - 1.5) / 4));
    /* It gets as far as its rays allow, which is not far enough. */
    if (nearing < 1) {
      const come = inOut(clamp(nearing / 0.35));
      const go = inOut(clamp((nearing - 0.74) / 0.26));
      travel(this.nearly, come, this.wrong, APART + 0.17 + go * 9, gsap.utils.interpolate(lit, CREAM, come), -2 * caught);
    }
    const arrive = inOut(clamp(fitting / 0.3));
    const cover = inOut(between(match, MATCH.cover));
    const theirs = travel(this.winner, arrive, this.partner, APART, gsap.utils.interpolate(lit, CREAM, arrive), 0);
    if (cover > 0) this.star(this.partner, { ...theirs, r: mix(r, this.cover(theirs.x, theirs.y), cover ** 2.2) }, CREAM);
  }

  /** Cream while the visit is described, then the blue rolls back over it. */
  private leave(me: Path2D) {
    this.ground(CREAM);
    const { width: w, height: h } = this;
    const roll = clamp((this.visit - 0.86) / 0.14);
    /* The pair stay together through the visit, turning as it goes. */
    const upright = w / h < 2 / 3;
    const size = (upright ? w * 0.13 : Math.min(w * 0.075, h * 0.115)) * settle(clamp(this.visit / 0.08)) * (1 - inOut(clamp(roll * 2.5)));
    if (size > 0.2) {
      const at = { x: upright ? w * 0.5 - size : w - APART * size - size * 1.9, y: upright ? h * 0.2 : h * 0.83 };
      const turn = this.visit * 14;
      this.star(me, { ...at, r: size, turn }, GOLD);
      this.star(this.partner, { x: at.x + APART * size, y: at.y, r: size, turn: -turn }, BLUE);
    }
    if (roll <= 0) return;
    const r = mix(Math.min(w, h) * 0.16, this.cover(w * 0.5, h * 0.5), roll ** 3);
    const x = mix(-r, w * 0.5, settle(roll));
    this.star(this.shapes[this.wanted], { x, y: h * 0.5, r, turn: x / (Math.min(w, h) * 0.3) }, BLUE);
  }

  /** It rolls along the last line and stops where an asterisk belongs. */
  private finish(me: Path2D) {
    const { home, width, height } = this;
    const upright = width / height < 2 / 3;
    const roll = settle(clamp(this.end / 0.75));
    const start = -home.r * 2.5;
    const x = upright ? home.x : mix(start, home.x, roll);
    const y = upright ? mix(start, home.y, roll) : home.y;
    const left = (upright ? home.y - y : home.x - x) / Math.max(1, home.r);
    this.star(me, { x, y, r: home.r, turn: -left }, GOLD);
  }

  /** A poster of the visitor's star, ready to keep. */
  async poster() {
    await document.fonts.load('900 32px "Wattle Black"');
    const canvas = document.createElement("canvas");
    canvas.width = 1080;
    canvas.height = 1350;
    const context = canvas.getContext("2d")!;
    context.fillStyle = BLUE;
    context.fillRect(0, 0, 1080, 1350);
    context.save();
    context.translate(540, 520);
    context.scale(372, 372);
    context.fillStyle = GOLD;
    context.fill(pathOf(personOutline(this.answers)));
    context.restore();
    context.fillStyle = CREAM;
    context.font = '900 168px "Wattle Black"';
    context.fillText("Wattle", 64, 1130);
    context.fillText("Health*", 64, 1130 + 168 * 0.86);
    return new Promise<Blob | null>((resolve) => { canvas.toBlob(resolve, "image/png"); });
  }
}
