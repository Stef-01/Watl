/**
 * A line of type that climbs the branch like a tendril.
 *
 * The phrases sit on a helix, one turn each, around the branch's own axis.
 * Every point of every letter is bent round the cylinder and projected, so the
 * type has real curvature and real perspective. What is on the far side is
 * drawn on a canvas behind the branch, what is on the near side in front.
 */
import { CAP, advance, at, fitCanvas, kerning, trace } from "./outline";

const TURN = Math.PI * 2;
/** Viewer's distance from the axis, in radii. */
const EYE = 3.4;
const WIDTH = 92;

interface Letter {
  char: string;
  /** Position along the helix, in turns, of the letter's left edge. */
  start: number;
}

export class Vine {
  /** Which phrase faces the reader: 0 is the first, 1 the second. */
  at = -1;
  /** Viewer's height above the ring, in radians. Follows the pointer. */
  tilt = 0.16;

  private letters: Letter[] = [];
  private back!: CanvasRenderingContext2D;
  private front!: CanvasRenderingContext2D;
  private width = 0;
  private height = 0;
  private radius = 0;
  private em = 0;
  private pitch = 0;

  constructor(private canvases: [HTMLCanvasElement, HTMLCanvasElement], private phrases: string[]) {}

  measure() {
    const [back, front] = this.canvases;
    const fitted = fitCanvas(back, 1.5);
    this.back = fitted.context;
    this.width = fitted.width;
    this.height = fitted.height;
    this.front = fitCanvas(front, 1.5).context;
    const portrait = this.width < this.height;
    this.radius = portrait ? this.width * 0.5 : Math.min(this.width * 0.35, this.height * 0.66);
    /* The longest phrase takes most of a turn; the rest is the gap. */
    const lengths = this.phrases.map((phrase) => this.measureText(phrase));
    this.em = (TURN * this.radius * (portrait ? 0.98 : 0.8)) / Math.max(...lengths);
    this.pitch = this.em * CAP * (portrait ? 2.1 : 1.75);
    const around = TURN * this.radius;
    this.letters = [];
    this.phrases.forEach((phrase, index) => {
      let along = index * around - (lengths[index] * this.em) / 2;
      [...phrase].forEach((char, i) => {
        if (i) along += kerning(phrase[i - 1] + char, WIDTH) * this.em;
        if (char !== " ") this.letters.push({ char, start: along / around });
        along += advance(char, WIDTH) * this.em;
      });
    });
  }

  private measureText(text: string) {
    return [...text].reduce((sum, char, i) => sum + advance(char, WIDTH) + (i ? kerning(text[i - 1] + char, WIDTH) : 0), 0);
  }

  clear() {
    this.back.clearRect(0, 0, this.width, this.height);
    this.front.clearRect(0, 0, this.width, this.height);
  }

  draw() {
    const { width, height, radius, em, pitch, tilt } = this;
    const around = TURN * radius;
    const sin = Math.sin(tilt);
    const cos = Math.cos(tilt);
    this.clear();
    for (const letter of this.letters) {
      const start = letter.start - this.at;
      const middle = start + (advance(letter.char, WIDTH) * em) / 2 / around;
      /* It climbs out of the dark, and stays lit for a turn above. */
      const lit = Math.min(1, Math.max(0, (0.86 - middle) / 0.4)) * Math.min(1, Math.max(0, (2.1 + middle) / 0.8));
      if (lit < 0.01) continue;
      const facing = Math.cos(middle * TURN);
      const context = facing < 0 ? this.back : this.front;
      const light = facing < 0 ? 0.42 + facing * 0.24 : 0.5 + facing * 0.5;
      context.fillStyle = `rgba(242, 240, 232, ${(light * lit).toFixed(3)})`;
      context.beginPath();
      trace(context, letter.char, WIDTH, (x, y) => {
        const turn = start + (x * em) / around;
        const angle = turn * TURN;
        const deep = Math.cos(angle) * radius;
        const up = (y - CAP / 2) * em + turn * -pitch;
        const scale = EYE / (EYE - (deep * cos + up * sin) / radius);
        at.x = width / 2 + Math.sin(angle) * radius * scale;
        at.y = height * 0.45 - (up * cos - deep * sin) * scale;
      });
      context.fill();
    }
  }
}
