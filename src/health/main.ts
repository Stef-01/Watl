/**
 * Wattle Health. A line you can do, a picture doing it, and then the film.
 *
 * The page's grid gives the picture its own cell, and while there are words
 * on the page the canvas is clipped to it, so nothing drawn can touch them at
 * any window size. The film takes the whole window: the words leave first and
 * come back after it, and the logo keeps a bar of flat colour to itself.
 *
 * The page is complete before the film starts, and after it. Skip, reduced
 * motion, or no script at all lose nothing but the film.
 */
import { DUR, EASE, STAGGER } from "../motion/tokens";
import { CAST, seen } from "./cast";
import { cutOut, EXTRA, paint, REACH, swing, type Art as CrocArt, type Pose } from "./croc";
import { AT, company, dive, film, SKIP_TO, type Stage } from "./film";
import { draw } from "./paper";
import type { Art } from "./puppet";

const get = <T extends Element>(selector: string) => document.querySelector<T>(selector)!;
const root = document.documentElement;
const cell = get<HTMLElement>(".picture");
const canvas = get<HTMLCanvasElement>(".screen");
const button = get<HTMLElement>(".tooth");
const skip = get<HTMLButtonElement>(".skip");
const context = canvas.getContext("2d")!;
const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/** Radians. A tall space gets a wider mouth. */
const WIDE = [0.66, 0.94] as const;
const pose: Pose = { t: reduced ? 60 : 0, wide: WIDE[0], lookX: reduced ? 0 : -0.01, lookY: 0, keen: 0, life: reduced ? 0 : 1, right: 0 };
const target = { lookX: 0, lookY: 0, keen: 0 };
/** How long the page is read before the film begins, in seconds. */
const HOLD = 4.4;
/** The words are gone before the first frame that could reach them. */
const LEAVE = 0.6;

/* ------------------------------------------------------------------- fit */
let croc: CrocArt | null = null;
const cast: Art = {};
let ready = false;
let stage: Stage = { w: 1, h: 1, unit: 1, hingeX: 0, hingeY: 0, top: 1, bar: 0 };
let clip = { x: 0, y: 0, w: 1, h: 1 };
let finest = 2;

function fit() {
  const [page, space, logo] = [document.body, cell, get(".logo svg")].map((node) => node.getBoundingClientRect());
  const density = Math.min(window.devicePixelRatio || 1, finest);
  canvas.width = Math.round(page.width * density);
  canvas.height = Math.round(page.height * density);
  const height = (wide: number) => REACH.tip * Math.sin(wide + REACH.lift + EXTRA) + REACH.below;
  const unit = Math.min(space.width / (REACH.left + REACH.right), space.height / height(WIDE[0]));
  pose.wide = WIDE[0];
  while (pose.wide < WIDE[1] && height(pose.wide + 0.01) * unit < space.height) pose.wide += 0.01;
  const [x, y] = [space.left - page.left, space.top - page.top];
  pose.right = space.width / unit - REACH.left;
  clip = { x: x * density, y: y * density, w: space.width * density, h: space.height * density };
  stage = {
    w: canvas.width, h: canvas.height, unit: unit * density,
    hingeX: (x + REACH.left * unit) * density, hingeY: (y + space.height - REACH.below * unit) * density,
    /* Under the words the space has a ceiling. Otherwise it is the window's. */
    top: y > 1 ? space.height / unit - REACH.below : Infinity,
    /* Deep enough for the logo to sit in the middle of it. */
    bar: Math.max(logo.top + logo.bottom - page.top * 2, page.height * 0.1) * density,
  };
}

const cut = () => cutOut(stage.unit, pose.right + 40);

/** Cuts the film's cast while the page is being read, a few to a frame. */
async function gather() {
  const scale = Math.min(stage.w / 1000, (stage.h - stage.bar * 2) / 760);
  for (const [i, [name, shape]] of Object.entries(CAST).entries()) {
    cast[name] = await draw(shape, Math.max(0.25, scale * seen(name)), i + 1);
    if (i % 3 === 0) await new Promise(requestAnimationFrame);
  }
  ready = true;
}

/* ------------------------------------------------------------------ show */
/** Seconds into the film; null while the page is just the page. */
let reel: number | null = null;
/** Seconds since everyone came aboard. They stay. */
let aboard = 0;

function show() {
  if (!croc) return;
  if (reel !== null) {
    film(context, reel, stage, { art: cast, croc, pose, look: { x: pose.lookX, y: pose.lookY } });
    return;
  }
  context.setTransform(1, 0, 0, 1, 0, 0);
  context.clearRect(0, 0, canvas.width, canvas.height);
  context.save();
  context.beginPath();
  context.rect(clip.x, clip.y, clip.w, clip.h);
  context.clip();
  context.setTransform(...dive(stage, 0));
  paint(context, croc, pose, aboard ? company(context, cast, aboard, pose.life, stage.top) : {});
  context.restore();
}

/* The old pieces stretch to fit while a new set is cut to size. */
let recut = 0;
new ResizeObserver(() => {
  fit();
  show();
  if (!croc) return;
  window.clearTimeout(recut);
  recut = window.setTimeout(async () => {
    croc = await cut();
    show();
    if (ready) await gather();
  }, 180);
}).observe(document.body);

/* ----------------------------------------------------------------- words */
const headline = get<HTMLElement>(".headline");
for (const line of headline.querySelectorAll<HTMLElement>(".line")) {
  line.innerHTML = [...line.textContent!].map((letter) => `<span class="letter">${letter}</span>`).join("");
}
const letters = [...headline.querySelectorAll<HTMLElement>(".letter")];
const shut = "translateY(165%) rotate(38deg)";
let leaving: Animation[] = [];

/** Each letter opens on its own corner, the way the jaw does. */
function speak() {
  leaving.forEach((animation) => animation.cancel());
  leaving = [];
  root.classList.remove("waiting");
  const open = { duration: DUR.open * 1000, easing: EASE.paper.css, fill: "backwards" } as const;
  letters.forEach((letter, i) => letter.animate([{ transform: shut }, { transform: "none" }], { ...open, delay: 180 + i * STAGGER.paper * 1000 }));
  get(".what > span").animate([{ transform: "translateY(110%)" }, { transform: "none" }], { ...open, delay: 760 });
  /* The tooth drops out of the line above, too far, and swings back. */
  const frames = Array.from({ length: 41 }, (_, i) => {
    const s = swing((i / 40) * DUR.open);
    return { transform: `scale(${(0.5 + s * 0.5).toFixed(3)}, ${s.toFixed(3)}) rotate(${((1 - s) * -16).toFixed(2)}deg)` };
  });
  button.animate(frames, { duration: DUR.open * 1000, delay: 980, fill: "backwards" });
}

/** And closes the same way, for the film. */
function hush() {
  const close = { duration: LEAVE * 640, easing: EASE.inOut.css, fill: "forwards" } as const;
  leaving = [
    ...letters.map((letter, i) => letter.animate([{ transform: "none" }, { transform: shut }], { ...close, delay: i * 16 })),
    get(".what > span").animate([{ transform: "none" }, { transform: "translateY(110%)" }], close),
    button.animate([{ transform: "none" }, { transform: "scale(0.5, 0)" }], close),
  ];
}

/* ------------------------------------------------------------------ film */
const tint = get<HTMLMetaElement>("#theme-color");
const say = (state: "on" | "over", label: string, colour: string) => {
  root.dataset.film = state;
  skip.textContent = label;
  tint.content = colour;
};

function roll() {
  if (reel !== null || !ready) return;
  reel = -LEAVE;
  aboard = 0;
  say("on", "Skip", "#2c1b3d");
  hush();
}

function wrap() {
  aboard = AT.page - AT.aboard;
  reel = null;
  say("over", "Play the film again", "#f0a81c");
}

skip.addEventListener("click", () => {
  if (reel === null) roll();
  else reel = Math.max(reel, SKIP_TO);
});
cell.addEventListener("click", () => { if (root.dataset.film === "over") roll(); });

/* ------------------------------------------------------------------ start */
let last = 0;
let spoken = true;
let heavy = 0;
function frame(now: number) {
  const gap = (now - last) / 1000;
  const step = Math.min(gap, 0.05);
  last = now;
  pose.t += step;
  if (reel !== null) {
    reel += step;
    if (reel > 0 && reel < AT.page - 1 && spoken) { spoken = false; root.classList.add("waiting"); }
    if (reel >= AT.page) wrap();
    /* A screen that cannot keep up gets fewer pixels, not fewer frames. */
    heavy = Math.max(0, heavy + (gap > 0.034 && gap < 0.4 ? 1 : -0.5));
    if (heavy > 14 && finest > 1) { finest = Math.max(1, finest - 0.5); heavy = 0; fit(); }
  } else if (aboard) {
    aboard += step;
  } else if (pose.t > HOLD && ready && !target.keen) {
    roll();
  }
  if (!spoken && reel === null) { spoken = true; speak(); }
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
  fit();
  /* Held still, the page shows where the film ends: everyone aboard. */
  if (reduced) { await gather().catch(() => null); aboard = ready ? 60 : 0; }
  croc = picture;
  show();
  if (reduced) return;
  speak();
  requestAnimationFrame((now) => { last = now; frame(now); });
  /* Once the first big move is over, and never before it. */
  window.setTimeout(() => { void gather().catch(() => null); }, DUR.open * 1000);
  window.addEventListener("pointermove", ({ clientX, clientY }) => {
    const scale = canvas.width / document.body.clientWidth;
    const filming = reel !== null;
    const [x, y] = filming ? [window.innerWidth / 2, window.innerHeight / 2] : [(stage.hingeX - 128 * stage.unit) / scale, (stage.hingeY - 176 * stage.unit) / scale - window.scrollY];
    target.lookX = Math.max(-1, Math.min(1, (clientX - x) / (window.innerWidth * 0.4)));
    target.lookY = Math.max(-1, Math.min(1, (clientY - y) / (window.innerHeight * 0.5)));
  }, { passive: true });
  for (const [type, keen] of [["pointerenter", 1], ["focus", 1], ["pointerleave", 0], ["blur", 0]] as const) {
    button.addEventListener(type, () => { target.keen = keen; });
  }
}
void start();
