/**
 * Wattle Health. One screen: a line you can do, and a picture doing it.
 *
 * The page's grid gives the picture its own cell and the canvas never leaves
 * it, so nothing drawn can touch the words at any window size. This file fits
 * the crocodile to that cell, starts everything on the same beat, and lets it
 * breathe afterwards.
 */
import { DUR, EASE, STAGGER } from "../motion/tokens";
import { cutOut, EXTRA, paint, REACH, swing, type Art, type Pose } from "./croc";

const get = <T extends Element>(selector: string) => document.querySelector<T>(selector)!;
const stage = get<HTMLElement>(".picture");
const canvas = get<HTMLCanvasElement>(".picture canvas");
const button = get<HTMLElement>(".tooth");
const context = canvas.getContext("2d")!;
const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/** Radians. A tall space gets a wider mouth. */
const WIDE = [0.66, 0.94] as const;
const pose: Pose = { t: reduced ? 60 : 0, wide: WIDE[0], lookX: reduced ? 0 : -0.01, lookY: 0, keen: 0, life: reduced ? 0 : 1, right: 0 };
const target = { lookX: 0, lookY: 0, keen: 0 };

/* ------------------------------------------------------------------- fit */
let art: Art | null = null;
let unit = 1;
let hinge = { x: 0, y: 0 };
let density = 1;

function fit() {
  const { clientWidth: w, clientHeight: h } = stage;
  density = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = Math.round(w * density);
  canvas.height = Math.round(h * density);
  const height = (wide: number) => REACH.tip * Math.sin(wide + REACH.lift + EXTRA) + REACH.below;
  unit = Math.min(w / (REACH.left + REACH.right), h / height(WIDE[0]));
  pose.wide = WIDE[0];
  while (pose.wide < WIDE[1] && height(pose.wide + 0.01) * unit < h) pose.wide += 0.01;
  hinge = { x: REACH.left * unit, y: h - REACH.below * unit };
  pose.right = (w - hinge.x) / unit;
}

const cut = () => cutOut(unit * density, pose.right + 40);

function show() {
  if (!art) return;
  context.setTransform(1, 0, 0, 1, 0, 0);
  context.clearRect(0, 0, canvas.width, canvas.height);
  context.setTransform(unit * density, 0, 0, unit * density, hinge.x * density, hinge.y * density);
  paint(context, art, pose);
}

/* The old pieces stretch to fit while a new set is cut to size. */
let recut = 0;
new ResizeObserver(() => {
  fit();
  show();
  if (!art) return;
  window.clearTimeout(recut);
  recut = window.setTimeout(async () => { art = await cut(); show(); }, 180);
}).observe(stage);

/* ----------------------------------------------------------------- words */
const headline = get<HTMLElement>(".headline");
for (const line of headline.querySelectorAll<HTMLElement>(".line")) {
  line.innerHTML = [...line.textContent!].map((letter) => `<span class="letter">${letter}</span>`).join("");
}

/** Each letter opens on its own corner, the way the jaw does. */
function speak() {
  document.documentElement.classList.remove("waiting");
  const open = { duration: DUR.open * 1000, easing: EASE.paper.css, fill: "backwards" } as const;
  const letters = [...headline.querySelectorAll<HTMLElement>(".letter")];
  letters.forEach((letter, i) => letter.animate(
    [{ transform: "translateY(165%) rotate(38deg)" }, { transform: "none" }],
    { ...open, delay: 180 + i * STAGGER.paper * 1000 },
  ));
  get(".what > span").animate([{ transform: "translateY(110%)" }, { transform: "none" }], { ...open, delay: 760 });
  /* The tooth drops out of the line above, too far, and swings back. */
  const frames = Array.from({ length: 41 }, (_, i) => {
    const s = swing((i / 40) * DUR.open);
    return { transform: `scale(${(0.5 + s * 0.5).toFixed(3)}, ${s.toFixed(3)}) rotate(${((1 - s) * -16).toFixed(2)}deg)` };
  });
  button.animate(frames, { duration: DUR.open * 1000, delay: 980, fill: "backwards" });
}

/* ------------------------------------------------------------------ start */
let last = 0;
function frame(now: number) {
  const step = Math.min((now - last) / 1000, 0.05);
  last = now;
  pose.t += step;
  const ease = 1 - Math.exp(-step * 5);
  pose.lookX += (target.lookX - pose.lookX) * ease;
  pose.lookY += (target.lookY - pose.lookY) * ease;
  pose.keen += (target.keen - pose.keen) * ease;
  show();
  requestAnimationFrame(frame);
}

async function start() {
  fit();
  const fonts = Promise.all([document.fonts.load('400 100px "Newsreader Variable"'), document.fonts.load('500 20px "Inter Variable"')]);
  /* The words do not depend on the picture: if it cannot be drawn they still arrive. */
  const [picture] = await Promise.all([cut().catch(() => null), fonts.catch(() => null)]);
  art = picture;
  fit();
  show();
  if (reduced) return;
  speak();
  requestAnimationFrame((now) => { last = now; frame(now); });
  window.addEventListener("pointermove", ({ clientX, clientY }) => {
    const box = stage.getBoundingClientRect();
    const [x, y] = [box.left + hinge.x - 128 * unit, box.top + hinge.y - 176 * unit];
    target.lookX = Math.max(-1, Math.min(1, (clientX - x) / (window.innerWidth * 0.4)));
    target.lookY = Math.max(-1, Math.min(1, (clientY - y) / (window.innerHeight * 0.5)));
  }, { passive: true });
  for (const [type, keen] of [["pointerenter", 1], ["focus", 1], ["pointerleave", 0], ["blur", 0]] as const) {
    button.addEventListener(type, () => { target.keen = keen; });
  }
}
void start();
