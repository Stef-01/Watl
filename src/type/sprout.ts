/**
 * Two words that grow.
 *
 * Every letter is a plant in its own plot. It comes up from a point on the
 * ground, spreads until it fills the plot, then goes up, and because the plot
 * does not get any wider it has to grow tall. Each has its own spring, so the
 * scroll only says how much light there is; the letters keep growing, lean and
 * settle in their own time. The line above is carried up by whatever is
 * growing under it.
 */
import { SPRING, type SpringConfig } from "../motion/tokens";
import {
  ASCENDER, CAP, DESCENDER, NARROW, WIDE, X_HEIGHT, advance, at, fitCanvas, kerning, trace, widthFor,
} from "./outline";
import { drawBlossom } from "./blossom";

interface Letter {
  char: string;
  line: number;
  /** The plot, in px. */
  left: number;
  plot: number;
  /** Full size, px per em. */
  size: number;
  /** 0 first up, 1 last. */
  order: number;
  phase: number;
  grown: number;
  speed: number;
  lean: number;
  bend: number;
}

const GAP = 0.05;
/** How much of the scroll the last letter waits for. */
const SPREAD = 0.42;
const TALL = new Set("Tdlhi");
const DEEP = new Set("gy");

const clamp = (value: number) => Math.max(0, Math.min(1, value));
const smooth = (value: number) => value * value * (3 - 2 * value);

function spring(value: number, speed: number, target: number, config: SpringConfig, dt: number) {
  return speed + ((target - value) * config.stiffness - speed * config.damping) / config.mass * dt;
}

export class Sprout {
  /** 0 to 1. Time drives `seeded` on load; the scroll drives the rest. */
  seeded = 0;
  light = 0;
  exit = 0;

  private letters: Letter[] = [];
  private context!: CanvasRenderingContext2D;
  private width = 0;
  private height = 0;
  private pointer = { x: -1e4, push: 0 };

  constructor(private canvas: HTMLCanvasElement, private lines: string[], private seedling: number) {}

  /** @param inset the page margin, in px */
  measure(inset: number) {
    ({ context: this.context, width: this.width, height: this.height } = fitCanvas(this.canvas, 2));
    const span = this.width - inset * 2;
    const em = (text: string, width: number) => [...text].reduce(
      (sum, char, i) => sum + advance(char, width) + (i ? kerning(text[i - 1] + char, width) : 0), 0);

    /* Each line is as tall as the narrowest cut allows, within its share. */
    const tallest = this.lines.map((line) => span / em(line, NARROW));
    let left = this.height * 0.94;
    const sizes: number[] = [];
    tallest.map((size, index) => ({ size, index })).sort((a, b) => a.size - b.size).forEach(({ size, index }, taken) => {
      sizes[index] = Math.min(size, left / (this.lines.length - taken));
      left -= sizes[index] * 0.9;
    });

    const old = this.letters;
    this.letters = [];
    this.lines.forEach((text, line) => {
      const size = sizes[line];
      const thin = em(text, NARROW);
      const width = NARROW + (WIDE - NARROW) * clamp((span / size - thin) / (em(text, WIDE) - thin));
      let x = inset;
      [...text].forEach((char, i) => {
        if (i) x += kerning(text[i - 1] + char, width) * size;
        const plot = advance(char, width) * size;
        const n = this.letters.length;
        this.letters.push({
          char, line, left: x, plot, size,
          order: (n * 0.61803399) % 1,
          phase: n * 1.7,
          grown: old[n]?.grown ?? 0,
          speed: 0, lean: 0, bend: 0,
        });
        x += plot;
      });
    });
    this.inset = inset;
  }

  private inset = 0;

  wind(x: number, push: number) {
    this.pointer.x = x;
    this.pointer.push = push;
  }

  private target(letter: Letter) {
    const up = smooth(clamp(this.seeded * (1 + SPREAD) - letter.order * SPREAD)) * this.seedling;
    const more = smooth(clamp(this.light * (1 + SPREAD) - letter.order * SPREAD));
    return up + (1 - this.seedling) * more;
  }

  /** Stands every letter at its target, for reduced motion. */
  still() {
    for (const letter of this.letters) letter.grown = this.target(letter);
    this.draw(0);
  }

  step(time: number, delta: number) {
    this.pointer.push *= Math.exp(-delta * 5);
    const steps = Math.max(1, Math.ceil(delta * 120));
    const dt = delta / steps;
    for (const letter of this.letters) {
      const target = this.target(letter);
      /* Growing pushes a stem off the vertical, alternately left and right. */
      const near = Math.exp(-(((letter.left + letter.plot / 2 - this.pointer.x) / (this.width * 0.13)) ** 2));
      for (let i = 0; i < steps; i += 1) {
        letter.speed = spring(letter.grown, letter.speed, target, SPRING.sprout, dt);
        letter.grown += letter.speed * dt;
        const push = letter.speed * (letter.phase % 2 < 1 ? 0.06 : -0.06)
          + near * this.pointer.push
          + Math.sin(time * 0.9 + letter.left * 0.004) * 0.007;
        letter.bend = spring(letter.lean, letter.bend, push, SPRING.stem, dt);
        letter.lean += letter.bend * dt;
      }
    }
    this.draw(time);
  }

  private draw(time: number) {
    const { context, letters, height } = this;
    context.clearRect(0, 0, this.width, height);
    const ground = height - this.inset * 0.75 - this.letters[letters.length - 1].size * DESCENDER * clamp(this.light * 1.4 + 0.5);
    /* What each lower letter reaches, so the line above can stand on it. */
    let shelf = 0;
    for (const upper of letters) {
      if (upper.line !== 0) continue;
      const foot = DEEP.has(upper.char) ? DESCENDER * upper.size * upper.grown : 0;
      for (const lower of letters) {
        if (lower.line === 0 || lower.left > upper.left + upper.plot || lower.left + lower.plot < upper.left) continue;
        const top = (TALL.has(lower.char) ? ASCENDER : X_HEIGHT) * lower.size * Math.max(0, lower.grown);
        shelf = Math.max(shelf, top + foot + GAP * lower.size * Math.max(0.35, lower.grown));
      }
    }

    context.fillStyle = "#f2f0e8";
    context.beginPath();
    let flower: { x: number; y: number; radius: number; open: number } | null = null;
    for (const letter of letters) {
      const size = letter.size * Math.max(0, letter.grown);
      if (size < 0.5) continue;
      const width = widthFor(letter.char, letter.plot / size);
      const left = letter.left + (letter.plot - advance(letter.char, width) * size) / 2;
      const gone = clamp(this.exit * 1.5 - letter.order * 0.5);
      const base = ground - (letter.line === 0 ? shelf : 0) - gone * gone * (height * 1.15 + size * DESCENDER);
      const { lean } = letter;
      const place = (x: number, y: number) => {
        const rise = Math.max(0, y) / CAP;
        at.x = left + x * size + lean * rise * rise * size;
        at.y = base - y * size;
      };
      if (letter.char === "i") {
        trace(context, "i", width, place, 1);
        place(advance("i", width) / 2, 0.75);
        flower = { x: at.x, y: at.y, radius: size * 0.07, open: Math.max(0, (letter.grown - 0.55) / 0.45) };
      } else {
        trace(context, letter.char, width, place);
      }
    }
    context.fill();
    if (flower) drawBlossom(context, flower.x, flower.y, flower.radius, flower.open, Math.sin(time * 0.5) * 0.06);
  }
}
