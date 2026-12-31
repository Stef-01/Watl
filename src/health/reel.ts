/**
 * The film's own page. It plays when you come to it, and stops where you tell
 * it to. When it ends the bars open and the words arrive beside the circle,
 * which goes on turning.
 *
 * With reduced motion it opens on that last picture, and only plays if asked.
 */
import { DUR, EASE } from "../motion/tokens";
import { AT, film, LINES, type Stage } from "./film";
import { wanted, type Art } from "./puppet";
import { gather, get, knife, needs, reduced, restOf, SHEETS, speak, split } from "./words";

const canvas = get<HTMLCanvasElement>(".screen");
const context = canvas.getContext("2d")!;
const words = get<HTMLElement>(".words");
const cell = get<HTMLElement>(".picture");
const play = get<HTMLButtonElement>(".play");
const again = get<HTMLButtonElement>(".again");
const caption = get<HTMLElement>(".caption");
const root = document.documentElement;

const art: Art = {};
let stage: Stage;
let finest = 2;
let ready = false;

function fit() {
  const [w, h] = [window.innerWidth, window.innerHeight];
  const density = Math.min(window.devicePixelRatio || 1, finest);
  [canvas.width, canvas.height] = [Math.round(w * density), Math.round(h * density)];
  const box = words.getBoundingClientRect();
  const rest = restOf(words, cell, w, h);
  root.style.setProperty("--bar", `${barOf(w, h)}px`);
  stage = {
    w: canvas.width, h: canvas.height, bar: barOf(w, h) * density,
    rest: { x: rest.x * density, y: rest.y * density, r: rest.r * density },
    words: { x: box.left * density, y: box.top * density, w: box.width * density, h: box.height * density },
  };
}
/** Room for two lines of caption; on a phone on its side, no more than that. */
const barOf = (w: number, h: number) => (h > w ? Math.max(76, h * 0.12) : Math.max(52, h * 0.105));
const sharp = () => Math.min(stage.w / 1000, (stage.h - stage.bar * 2) / 760);

/* -------------------------------------------------------------- captions */
let said = "";
function say(line: string) {
  if (line === said) return;
  said = line;
  const old = caption.lastElementChild;
  const move = { duration: DUR.title * 1000, easing: EASE.settle.css, fill: "both" } as const;
  if (old) old.animate([{ transform: "none" }, { transform: "translateY(-115%)" }], { ...move, duration: DUR.reveal * 1000 }).onfinish = () => old.remove();
  if (!line) return;
  const next = document.createElement("span");
  next.textContent = line;
  caption.append(next);
  next.animate([{ transform: "translateY(115%)" }, { transform: "none" }], { ...move, delay: old ? 260 : 0 });
}

/* -------------------------------------------------------------- playing */
let t = reduced ? AT.words + 1 : 0;
let playing = !reduced;
let ended = false;
const look = { x: 0, y: 0 };
const target = { x: 0, y: 0 };

/** When there is more picture than bar behind the logo. */
const LIFTED = AT.words - 1.7;
const label = () => {
  play.textContent = playing ? "Pause" : "Play";
  root.dataset.film = ended ? "over" : "on";
  root.dataset.bars = t > LIFTED ? "open" : "shut";
};
const show = () => { if (ready) { wanted.clear(); film(context, t, stage, { art, look }); } };

function finish() {
  ended = true;
  label();
  if (reduced && !playing) words.classList.remove("waiting");
  else speak(words);
}
play.addEventListener("click", () => { playing = !playing; label(); });
again.addEventListener("click", () => {
  t = 0;
  [playing, ended] = [true, false];
  words.classList.add("waiting");
  label();
  play.focus({ preventScroll: true });
  if (reduced && !running) requestAnimationFrame(begin);
});
canvas.addEventListener("click", () => { if (!ended) play.click(); });

let [last, heavy, spent, running] = [0, 0, 0, false];
function begin(now: number) { running = true; last = now; frame(now); }
function frame(now: number) {
  const gap = (now - last) / 1000;
  const step = Math.min(gap, 0.12);
  last = now;
  if (playing) t += step;
  say(LINES.find(([from, to]) => t >= from && t < to)?.[2] ?? "");
  if ((t > LIFTED) !== (root.dataset.bars === "open")) label();
  if (!ended && t >= AT.words) finish();
  /* A screen that cannot keep up gets fewer pixels, not fewer frames. One held to
     thirty, to save a battery, is keeping up. */
  const slow = gap - (knife.spent - spent) / 1000;
  spent = knife.spent;
  heavy = Math.max(0, heavy + (slow > 0.04 && gap < 0.4 ? 1 : -0.5));
  if (heavy > 14 && finest > 1) { finest = Math.max(1, finest - 0.5); heavy = 0; fit(); }
  const ease = 1 - Math.exp(-step * 3);
  look.x += (target.x - look.x) * ease;
  look.y += (target.y - look.y) * ease;
  show();
  requestAnimationFrame(frame);
}

/* -------------------------------------------------------------- cutting */
/** What the film is made of from one second to another, in order. */
function* sheets(from: number, to: number, step: number) {
  for (let s = from; s <= to; s += step) yield* needs((scrap, none) => film(scrap, s, stage, { art: none, look }));
}
let turn = 0;
let cutAt = 0;
/** Cuts the whole film, a little ahead of where it has got to. */
async function cut() {
  const mine = ++turn;
  cutAt = sharp();
  await gather(art, cutAt, (function* () { yield* sheets(t, AT.end, 1); yield* SHEETS; })(), 8, () => mine !== turn);
}

let recut = 0;
window.addEventListener("resize", () => {
  if (!ready) return;
  fit();
  show();
  window.clearTimeout(recut);
  recut = window.setTimeout(async () => { if (sharp() !== cutAt) await cut(); show(); }, 240);
});

async function start() {
  split(get(".headline"));
  await Promise.all([document.fonts.load('400 100px "Newsreader Variable"'), document.fonts.load('500 20px "Inter Variable"')]).catch(() => null);
  fit();
  /* Held still, the words need not wait for the picture. */
  if (reduced) finish();
  /* Only enough to begin with. The rest is cut while it plays. */
  await gather(art, sharp(), [...sheets(t, reduced ? t : t + 4, 0.5)]);
  ready = true;
  label();
  show();
  void cut();
  if (reduced) return;
  requestAnimationFrame(begin);
  window.addEventListener("pointermove", ({ clientX, clientY }) => {
    target.x = (clientX / window.innerWidth) * 2 - 1;
    target.y = (clientY / window.innerHeight) * 2 - 1;
  }, { passive: true });
}
void start();
