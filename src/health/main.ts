/**
 * Wattle Health, scrolled.
 *
 * One window-sized canvas sits behind the page. At the top of it a crocodile
 * does what the headline says; below that, `world` draws the story and this
 * file only says how far along each act is, which words are up, and what you
 * have answered. Your answers stay in this page.
 *
 * With reduced motion nothing is pinned: each act is laid out plainly beside
 * one finished picture of it.
 */
import { DUR, EASE } from "../motion/tokens";
import { cutOut, EXTRA, paint, REACH, type Art as CrocArt, type Pose } from "./croc";
import { wanted, type Art } from "./puppet";
import { gather, get, knife, needs, reduced, restOf, SHEETS, speak, split } from "./words";
import { ground, LINES, live, portrait, pose, tale, world, type Room } from "./world";
import type { Answer } from "./you";

const root = document.documentElement;
const canvas = get<HTMLCanvasElement>(".screen");
const context = canvas.getContext("2d")!;
const hero = get<HTMLElement>("#top");
const heroWords = get<HTMLElement>(".words", hero);
const heroCell = get<HTMLElement>(".picture", hero);
const heroPress = get<HTMLElement>(".press", hero);
const end = get<HTMLElement>("#end");
const endWords = get<HTMLElement>(".words", end);
const theme = get<HTMLMetaElement>("#theme-color");
const logo = get<HTMLElement>(".logo");
const story = tale();
const art: Art = {};
let finest = 2;
let density = 1;

type Name = keyof typeof LINES;
const ACTS = (["chart", "asks", "match", "visit"] as const).map((name) => {
  const element = get<HTMLElement>(`#${name}`);
  return { name, element, says: [...get(".say", element).children] as HTMLElement[] };
});
const asks = ACTS[1];
const groups = [...document.querySelectorAll<HTMLElement>(".ask")];
const nots = ACTS[2].says.slice(1, 7);

/* -------------------------------------------------------- the crocodile */
/** Radians. A tall space gets a wider mouth. */
const WIDE = [0.66, 0.94] as const;
const croc: Pose = { t: reduced ? 60 : 0, wide: WIDE[0], lookX: reduced ? 0 : -0.01, lookY: 0, keen: 0, life: reduced ? 0 : 1, right: 0 };
const target = { lookX: 0, lookY: 0, keen: 0 };
let jaw: CrocArt | null = null;
let unit = 1;
let hinge = { x: 0, y: 0 };
let cell = { x: 0, y: 0, w: 1, h: 1 };

function fitCroc() {
  const box = heroCell.getBoundingClientRect();
  const height = (wide: number) => REACH.tip * Math.sin(wide + REACH.lift + EXTRA) + REACH.below;
  unit = Math.min(box.width / (REACH.left + REACH.right), box.height / height(WIDE[0]));
  croc.wide = WIDE[0];
  while (croc.wide < WIDE[1] && height(croc.wide + 0.01) * unit < box.height) croc.wide += 0.01;
  hinge = { x: REACH.left * unit, y: box.height - REACH.below * unit };
  croc.right = (box.width - hinge.x) / unit;
  cell = { x: box.left, y: box.top + window.scrollY, w: box.width, h: box.height };
}
/** It keeps to its own cell, and goes up with the page. */
function showCroc(to: CanvasRenderingContext2D, x: number, y: number) {
  if (!jaw) return;
  to.save();
  to.setTransform(density, 0, 0, density, 0, 0);
  to.beginPath();
  to.rect(x, y, cell.w, cell.h);
  to.clip();
  to.setTransform(unit * density, 0, 0, unit * density, (x + hinge.x) * density, (y + hinge.y) * density);
  paint(to, jaw, croc);
  to.restore();
}

/* ------------------------------------------------------------------- fit */
let room: Room;
let cutAt = 0;
const sharp = () => Math.min(room.space.w / 1000, room.space.h / 760);
function fit() {
  const [w, h] = [canvas.clientWidth, canvas.clientHeight];
  density = Math.min(window.devicePixelRatio || 1, finest);
  [canvas.width, canvas.height] = [Math.round(w * density), Math.round(h * density)];
  fitCroc();
  /* Every act keeps the same space free, so the picture never moves house. */
  const frame = get(".frame", ACTS[0].element).getBoundingClientRect();
  const free = get(".picture", ACTS[0].element).getBoundingClientRect();
  const box = (x: number, y: number, width: number, height: number) => ({ x: x * density, y: y * density, w: width * density, h: height * density });
  const rest = restOf(endWords, get(".picture", end), w, h);
  room = {
    w: canvas.width, h: canvas.height,
    space: box(free.left, free.top - frame.top, free.width, free.height),
    rest: { x: rest.x * density, y: rest.y * density, r: rest.r * density },
  };
}

/* ------------------------------------------------------------- the words */
/** Splits a line into words that can slide. */
function words(line: HTMLElement) {
  const text = line.textContent!.trim();
  line.setAttribute("aria-label", text);
  line.innerHTML = text.split(" ").map((word, i) => `<span class="word" aria-hidden="true"><span style="--i: ${i}">${word}</span></span>`).join(" ");
}
/** Which line of each act is up. Those already said have gone up; those to
 *  come are still below. */
function say(name: Name, says: HTMLElement[], at: number) {
  says.forEach((line, i) => {
    const [from, to] = LINES[name][i];
    line.dataset.at = at < from ? "below" : at < to ? "up" : "gone";
  });
}

/* --------------------------------------------------------- the questions */
const topOf = (element: HTMLElement) => element.getBoundingClientRect().top + window.scrollY;
/** Where the page is when line `i` of an act is well up. */
const placeOf = (act: { name: Name; element: HTMLElement }, i: number) => {
  const [from, to] = LINES[act.name][i];
  return topOf(act.element) + (act.element.offsetHeight - window.innerHeight) * (from + (to - from) * 0.45);
};

/** Takes an answer. If it is new it sets off from its own button. */
function take(input: HTMLInputElement, fly = true) {
  const i = groups.indexOf(input.closest<HTMLElement>(".ask")!);
  const way = input.value === "1" ? 1 : 0;
  if (story.answers[i].way === way) return;
  const box = input.getBoundingClientRect();
  story.from[i] = [(box.left + box.width / 2) * density, (box.top + box.height / 2) * density];
  story.answers[i] = { way, size: fly ? 0 : 1 };
  if (fly) story.beat = 0;
  const line = nots[i];
  line.textContent = (way ? line.dataset.one : line.dataset.zero)!;
  if (!reduced) words(line);
}
let onward = 0;
asks.element.addEventListener("change", (event) => { take(event.target as HTMLInputElement, !reduced); if (reduced) void stills(); });
/* `click` and not `change`: arrow keys move between the two answers, and must
   not carry you off while you are still choosing. */
asks.element.addEventListener("click", (event) => {
  const input = event.target as HTMLInputElement;
  if (reduced || input.type !== "radio" || (event.detail === 0 && !(event as PointerEvent).pointerType)) return;
  const i = groups.indexOf(input.closest<HTMLElement>(".ask")!);
  window.clearTimeout(onward);
  /* Long enough to watch it land. Not if you have gone somewhere else by then,
     with the keyboard or the scroll bar. */
  const from = window.scrollY;
  onward = window.setTimeout(() => {
    if (Math.abs(window.scrollY - from) > window.innerHeight * 0.3) return;
    window.scrollTo({ top: i < 5 ? placeOf(asks, i + 2) : placeOf(ACTS[2], 0), behavior: "smooth" });
  }, 2300);
});
/* The keyboard can reach a question that is not up yet. It comes up. */
asks.element.addEventListener("focusin", (event) => {
  const line = (event.target as HTMLElement).closest<HTMLElement>(".ask");
  if (!reduced && line && line.dataset.at !== "up") window.scrollTo({ top: placeOf(asks, asks.says.indexOf(line)), behavior: "smooth" });
});
asks.element.addEventListener("submit", (event) => event.preventDefault());
window.addEventListener("wheel", () => window.clearTimeout(onward), { passive: true });
window.addEventListener("touchmove", () => window.clearTimeout(onward), { passive: true });

/* ---------------------------------------------------------- one to keep */
const keep = get<HTMLButtonElement>(".keep");
keep.hidden = false;
keep.addEventListener("click", async () => {
  const page = document.createElement("canvas");
  [page.width, page.height] = [1080, 1350];
  const to = page.getContext("2d")!;
  /* Cut again for this, at the size it is printed. */
  const own: Art = {};
  await gather(own, 1.05, needs((scrap, none) => portrait(scrap, none, story.answers)));
  portrait(to, own, story.answers);
  to.setTransform(1, 0, 0, 1, 0, 0);
  to.fillStyle = "#2c1b3d";
  const mark = get<SVGPathElement>(".logo svg");
  to.translate(72, 72);
  to.scale(0.034, 0.034);
  mark.querySelectorAll("path").forEach((path) => to.fill(new Path2D(path.getAttribute("d")!)));
  const blob = await new Promise<Blob | null>((done) => page.toBlob(done, "image/png"));
  if (!blob) return;
  const link = document.createElement("a");
  link.href = URL.createObjectURL(blob);
  link.download = "my-wattle-butterfly.png";
  link.click();
  window.setTimeout(() => URL.revokeObjectURL(link.href), 4000);
});

/* ------------------------------------------------------------ each frame */
let shown = window.scrollY;
let spoken = false;
const through = (element: HTMLElement, at: number) => (at - element.offsetTop) / Math.max(1, element.offsetHeight - window.innerHeight);

function show() {
  context.setTransform(1, 0, 0, 1, 0, 0);
  context.clearRect(0, 0, canvas.width, canvas.height);
  wanted.clear();
  if (story.below < room.h) world(context, art, room, story);
  if (window.scrollY < cell.y + cell.h) showCroc(context, cell.x, cell.y - window.scrollY);
}

let [last, heavy, spent, tint] = [0, 0, 0, ""];
function frame(now: number) {
  const gap = (now - last) / 1000;
  const step = Math.min(gap, 0.05);
  last = now;
  shown += (window.scrollY - shown) * (1 - Math.exp(-step * 7));
  if (Math.abs(window.scrollY - shown) < 0.3) shown = window.scrollY;

  for (const { name, element, says } of ACTS) {
    const at = through(element, shown);
    story[name] = name === "chart" ? Math.min(1, at) : Math.max(0, Math.min(1, at));
    say(name, says, at);
  }
  story.below = Math.max(0, ACTS[0].element.offsetTop - window.scrollY) * density;
  story.end = Math.max(0, Math.min(1, through(end, shown)));
  if (story.end > 0.88 !== spoken) {
    spoken = !spoken;
    if (spoken) speak(endWords); else endWords.classList.add("waiting");
  }
  /* The name steps out of the way of anything that would go under it. */
  const jaws = cell.y - window.scrollY < 90 && cell.y + cell.h > window.scrollY && cell.x < window.innerWidth * 0.2;
  const saying = window.scrollY > 12 && window.scrollY < heroWords.offsetHeight;
  logo.classList.toggle("away", saying || jaws || (story.chart > 0.6 && story.chart < 0.74));
  live(story, step);
  croc.t += step;
  const ease = 1 - Math.exp(-step * 5);
  croc.lookX += (target.lookX - croc.lookX) * ease;
  croc.lookY += (target.lookY - croc.lookY) * ease;
  croc.keen += (target.keen - croc.keen) * ease;
  story.look = { x: croc.lookX, y: croc.lookY };

  const { sky, text } = ground(story);
  if (sky + text !== tint) {
    tint = sky + text;
    theme.content = sky;
    root.style.setProperty("--ground", sky);
    root.style.setProperty("--ink", text);
  }
  /* A screen that cannot keep up gets fewer pixels, not fewer frames. One held to
     thirty, to save a battery, is keeping up. */
  const slow = gap - (knife.spent - spent) / 1000;
  spent = knife.spent;
  heavy = Math.max(0, heavy + (slow > 0.04 && gap < 0.4 ? 1 : -0.5));
  if (heavy > 16 && finest > 1) { finest = Math.max(1, finest - 0.5); heavy = 0; fit(); }
  show();
  requestAnimationFrame(frame);
}

/* --------------------------------------------------------------- cutting */
const PARTS = ["chart", "asks", "match", "visit", "end"] as const;
const answered = () => story.answers.map(({ way }): Answer => ({ way, size: way === null ? 0 : 1 }));
/** What the story is made of, in the order it is told. */
function* sheets() {
  for (const name of PARTS) {
    const part = pose(name, answered());
    for (part[name] = 0; part[name] < 1; part[name] += 0.1) yield* needs((scrap, none) => world(scrap, none, room, part));
  }
  yield* SHEETS;
}
let turn = 0;
async function cut() {
  const mine = ++turn;
  await gather(art, cutAt, sheets(), 8, () => mine !== turn);
}

/* ------------------------------------------------------------- held still */
/** One finished picture for each act, beside its words. */
async function stills() {
  const mine = ++turn;
  for (const name of PARTS) {
    const home = get<HTMLElement>(".picture", get(`#${name}`));
    let own = home.querySelector("canvas");
    if (!own) { own = document.createElement("canvas"); own.setAttribute("aria-hidden", "true"); home.append(own); }
    const { width, height } = home.getBoundingClientRect();
    [own.width, own.height] = [Math.round(width * density), Math.round(height * density)];
    const all = { x: 0, y: 0, w: own.width, h: own.height };
    const ring = { x: own.width * 0.52, y: own.height * 0.54, r: Math.min(own.width, own.height) * 0.42 };
    const [view, tale] = [{ w: own.width, h: own.height, space: all, rest: ring }, pose(name, answered())];
    await gather(art, cutAt, needs((scrap, none) => world(scrap, none, view, tale)), undefined, () => mine !== turn);
    if (mine !== turn) return;
    world(own.getContext("2d")!, art, view, tale);
  }
}

/* ------------------------------------------------------------------ start */
let recut = 0;
new ResizeObserver(() => {
  if (!jaw) return;
  fit();
  if (reduced) showStill(); else show();
  window.clearTimeout(recut);
  recut = window.setTimeout(async () => {
    jaw = await cutOut(unit * density, croc.right + 40);
    if (reduced) showStill();
    /* The old pieces stretch to fit unless they would show it. */
    const other = Math.abs(sharp() / cutAt - 1) > 0.08;
    if (other) cutAt = sharp();
    if (reduced) await stills(); else if (other) await cut();
  }, 240);
}).observe(document.body);

/** The crocodile alone, on a canvas that stays with the top of the page. */
function showStill() {
  context.setTransform(1, 0, 0, 1, 0, 0);
  context.clearRect(0, 0, canvas.width, canvas.height);
  showCroc(context, cell.x, cell.y);
}

async function start() {
  document.querySelectorAll<HTMLElement>(".headline").forEach(split);
  if (!reduced) {
    heroWords.classList.add("waiting");
    endWords.classList.add("waiting");
    root.style.setProperty("--slide", EASE.settle.css);
    document.querySelectorAll<HTMLElement>(".say .huge").forEach(words);
  }
  /* A reload can bring answers back with it. */
  document.querySelectorAll<HTMLInputElement>(".ask input:checked").forEach((input) => take(input, false));
  fit();
  const fonts = Promise.all([document.fonts.load('400 100px "Newsreader Variable"'), document.fonts.load('500 20px "Inter Variable"'), document.fonts.load('600 20px "Inter Variable"')]);
  /* The words do not depend on the picture: if it cannot be drawn they still arrive. */
  const [picture] = await Promise.all([cutOut(unit * density, croc.right + 40).catch(() => null), fonts.catch(() => null)]);
  fit();
  jaw = picture;
  cutAt = sharp();
  if (reduced) {
    showStill();
    await stills();
    return;
  }
  show();
  speak(heroWords);
  requestAnimationFrame((now) => { last = now; frame(now); });
  endWords.addEventListener("focusin", () => { if (!spoken) window.scrollTo({ top: end.offsetTop + end.offsetHeight - window.innerHeight }); });
  window.addEventListener("pointermove", ({ clientX, clientY }) => {
    const top = window.scrollY < window.innerHeight * 0.6;
    const [x, y] = top ? [cell.x + hinge.x - 128 * unit, cell.y + hinge.y - 176 * unit - window.scrollY] : [(room.space.x + room.space.w / 2) / density, (room.space.y + room.space.h / 2) / density];
    target.lookX = Math.max(-1, Math.min(1, (clientX - x) / (window.innerWidth * 0.4)));
    target.lookY = Math.max(-1, Math.min(1, (clientY - y) / (window.innerHeight * 0.5)));
  }, { passive: true });
  for (const [type, keen] of [["pointerenter", 1], ["focus", 1], ["pointerleave", 0], ["blur", 0]] as const) {
    heroPress.addEventListener(type, () => { target.keen = keen; });
  }
  /* Straight away if we have come back part way down; otherwise once the
     first big move is over. */
  window.setTimeout(() => { void cut(); }, window.scrollY > 40 ? 0 : DUR.open * 700);
}
void start();
