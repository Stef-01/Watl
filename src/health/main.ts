/**
 * Wattle Health, scrolled.
 *
 * The opening is the starburst as an aperture: a gold ground clipped to the
 * typeface's own asterisk. It rolls in across the name, lighting it as it
 * goes, stops where the asterisk belongs, and follows the pointer, rolling by
 * the distance it travels. Scrolling opens it until it is the page.
 *
 * After that the stars are drawn by scene.ts and this file only says how far
 * along each act is, and which words are up.
 */
import Lenis from "lenis";

import { gsap, ScrollTrigger, ease } from "../motion/gsap";
import { createSpring } from "../motion/spring";
import { DUR, LENIS, SCRUB, SPRING } from "../motion/tokens";
import { keepPlace } from "../motion/place";
import { onResize } from "../motion/viewport";
import { clipToStar } from "./aperture";
import { MATCH, Scene } from "./scene";
import { RECORD } from "./record";

const get = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
const all = (selector: string) => gsap.utils.toArray<HTMLElement>(selector);
const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const html = document.documentElement;
const bloom = get("bloom");
const home = get("star-home");
const wipe = get("wipe");
const marks = document.querySelector<HTMLElement>(".marks")!;
const theme = document.getElementById("theme-color")!;
const scene = new Scene(get<HTMLCanvasElement>("stage"));

/** The burst's inner radius over its outer: a circle this size always fits. */
const INNER = 0.69;
/** Aperture under the pointer, in em of the name. The asterisk itself is 0.375. */
const LENS = 0.72;

if (!reduced) html.classList.add("live");
get("wall").innerHTML = RECORD.map(([label, value]) => `<span>${label} <b>${value}</b></span>`).join("");

/* ------------------------------------------------------------ the aperture */
let turn = 0;
let last = 0;
let queued = 0;
/** 0 to 1: how far the scroll has opened it. */
const aperture = { open: 0 };

const draw = () => {
  queued = 0;
  const opened = aperture.open ** 2.4;
  const radius = Math.max(r.value + (cover(x.value, y.value) - r.value) * opened, 1);
  turn += (x.value + y.value - last) / Math.max(r.value, 1);
  last = x.value + y.value;
  clipToStar(bloom, x.value, y.value, radius, turn + aperture.open * 1.2);
};
const schedule = () => {
  if (!queued) queued = requestAnimationFrame(draw);
};
const x = createSpring(SPRING.drift, 0, schedule);
const y = createSpring(SPRING.drift, 0, schedule);
const r = createSpring(SPRING.drift, 0, schedule);

/** Where an asterisk is printed: one cap height square, on the cap line. */
function printed(star: HTMLElement) {
  const box = star.getBoundingClientRect();
  const style = getComputedStyle(star);
  const size = parseFloat(style.fontSize);
  /* Ascender 1, descender 0.21875, caps 0.75: the caps centre sits 0.0156 em
     to the baseline side of the middle of the line box. The name runs down
     the screen on an upright phone. */
  const cx = box.left + box.width / 2;
  const cy = box.top + box.height / 2;
  return style.writingMode.startsWith("vertical")
    ? { x: cx - size * 0.0156, y: cy, r: size * 0.375, size, down: true }
    : { x: cx, y: cy + size * 0.0156, r: size * 0.375, size, down: false };
}

/** Radius that clears every corner from where the burst stands. */
function cover(fromX: number, fromY: number) {
  const far = Math.hypot(Math.max(fromX, window.innerWidth - fromX), Math.max(fromY, window.innerHeight - fromY));
  return (far / INNER) * 1.04;
}

function move(target: { x: number; y: number; r: number }, instant = reduced) {
  if (instant) {
    last = target.x + target.y;
    x.jump(target.x);
    y.jump(target.y);
    r.jump(target.r);
    return;
  }
  x.set(target.x);
  y.set(target.y);
  r.set(target.r);
}

/** One pass along the name, wide enough to light both lines, then home. */
function rollIn() {
  const end = printed(home);
  const along = end.down ? "y" : "x";
  const across = end.down ? "x" : "y";
  const at = { x: window.innerWidth / 2, y: window.innerHeight / 2, r: end.size * 0.98 };
  at[along] = -end.size;
  move(at, true);
  return gsap.timeline({ onUpdate: () => { x.jump(at.x); y.jump(at.y); r.jump(at.r); } })
    .to(at, { [along]: end[along], duration: DUR.bloom, ease: ease("inOut") }, 0)
    .to(at, { [across]: end[across], r: end.r, duration: DUR.title, ease: ease("inOut") }, DUR.bloom - DUR.title);
}

let intro: gsap.core.Timeline | null = null;
const resting = () => window.scrollY < window.innerHeight * 0.02;

document.fonts.load('900 32px "Wattle Black"').finally(() => {
  bloom.style.visibility = "visible";
  if (reduced || !resting()) move(printed(home), true);
  else intro = rollIn();
  ScrollTrigger.refresh();
});

function follow(event: PointerEvent) {
  if (reduced || !resting()) return;
  intro?.kill();
  move({ x: event.clientX, y: event.clientY, r: printed(home).size * LENS });
}
window.addEventListener("pointermove", follow, { passive: true });
html.addEventListener("pointerleave", () => {
  if (resting() && !intro?.isActive()) move(printed(home));
});

/* ----------------------------------------------------------- the questions */
const asks = all(".ask");
const NAMES = asks.map((ask) => ask.id.replace("ask-", ""));
const siftLines = all(".match__lines li");
let lenis: Lenis | null = null;

function go(target: HTMLElement | number) {
  if (lenis) {
    const curve = gsap.parseEase(ease("inOut"));
    lenis.scrollTo(target, { duration: DUR.camera, easing: (t: number) => curve(t) });
  } else if (typeof target === "number") window.scrollTo(0, target);
  else target.scrollIntoView();
}

function take(input: HTMLInputElement) {
  const index = NAMES.indexOf(input.name);
  const one = input.value === "1";
  scene.answer(index, one ? 1 : 0);
  const line = siftLines[index];
  line.textContent = (one ? line.dataset.one : line.dataset.zero) ?? "";
  if (reduced) scene.still();
}
let advance: gsap.core.Tween | null = null;
/* `click` and not `change`: arrow keys move between the two answers, and must
   not carry the reader off while they are still choosing. */
get("asks").addEventListener("change", (event) => take(event.target as HTMLInputElement));
get("asks").addEventListener("click", (event) => {
  const input = event.target as HTMLInputElement;
  if (input.type !== "radio" || (event.detail === 0 && !(event as PointerEvent).pointerType)) return;
  const index = NAMES.indexOf(input.name);
  advance?.kill();
  /* Long enough to watch the ray move. */
  advance = gsap.delayedCall(DUR.reveal * 1.2, () => go(asks[index + 1] ?? get("match")));
});
get("asks").addEventListener("submit", (event) => event.preventDefault());
/* A reload can bring answers back with it. */
all(".ask input:checked").forEach((input) => take(input as HTMLInputElement));

/* ------------------------------------------------------------ the last star */
const keep = get<HTMLButtonElement>("keep");
keep.hidden = false;
keep.addEventListener("click", async () => {
  const blob = await scene.poster();
  if (!blob) return;
  const link = document.createElement("a");
  link.href = URL.createObjectURL(blob);
  link.download = "wattle-health-star.png";
  link.click();
  window.setTimeout(() => URL.revokeObjectURL(link.href), 4000);
});

document.querySelector(".open__go")!.addEventListener("click", (event) => {
  event.preventDefault();
  go(get("chart"));
});

/* ------------------------------------------------------------------ motion */
keepPlace("main > *");
if (reduced) {
  html.classList.add("still");
  const still = () => { scene.measure(); scene.still(); move(printed(home), true); };
  still();
  onResize(still);
} else {
  live();
}

function live() {
  lenis = new Lenis({ ...LENIS, autoRaf: false });
  lenis.on("scroll", ScrollTrigger.update);
  gsap.ticker.add((time) => lenis?.raf(time * 1000));
  gsap.ticker.lagSmoothing(0);

  /** One act's progress, scrubbed, handed to whoever draws it. */
  const act = (id: string, apply: (progress: number) => void, span: { start?: string; end?: string } = {}) => {
    const state = { at: 0 };
    gsap.to(state, {
      at: 1,
      ease: "none",
      onUpdate: () => apply(state.at),
      scrollTrigger: { trigger: `#${id}`, start: "top top", end: "bottom bottom", scrub: SCRUB.section, ...span },
    });
  };

  act("open", (at) => {
    if (at > 0.01) intro?.kill();
    if (at === 0) move(printed(home));
    aperture.open = Math.min(1, at / 0.8);
    schedule();
  });

  /* The record fills, the sentence stands on it, and the question no record
     has asked rolls over both. */
  const wall = get("wall");
  gsap.set(".chart__knows", { autoAlpha: 0 });
  const chart = gsap.timeline({
    defaults: { ease: "none" },
    scrollTrigger: { trigger: "#chart", start: "top 60%", end: "bottom bottom", scrub: SCRUB.section },
  });
  const star = { roll: 0 };
  chart
    .fromTo(wall, { clipPath: "inset(0% 0% 100% 0%)" }, { clipPath: "inset(0% 0% 0% 0%)", duration: 0.34 }, 0)
    .to(wall, { opacity: 0.16, duration: 0.08 }, 0.36)
    .fromTo(".chart__knows", { autoAlpha: 0, y: 60 }, { autoAlpha: 1, y: 0, duration: 0.08, ease: ease("settle") }, 0.37)
    .to(star, { roll: 1, duration: 0.3, onUpdate: rollWipe }, 0.55)
    .to({}, { duration: 0.15 });
  function rollWipe() {
    const { innerWidth: w, innerHeight: h } = window;
    const size = Math.min(w, h) * 0.2;
    const grown = size + (cover(w * 0.5, h * 0.5) - size) * star.roll ** 3;
    const at = -size * 1.2 + (w * 0.5 + size * 1.2) * Math.min(1, star.roll * 1.35);
    clipToStar(wipe, at, h * 0.5, grown, at / size);
  }
  rollWipe();

  /* Asks are plain scroll: each question is one screen. */
  const askTop = () => get("asks").getBoundingClientRect().top + window.scrollY;
  const asked = { at: -1 };
  gsap.fromTo(asked, { at: -1 }, {
    at: 6,
    ease: "none",
    onUpdate: () => { scene.ask = asked.at; },
    scrollTrigger: {
      start: () => askTop() - window.innerHeight,
      end: () => askTop() + get("ask-news").offsetHeight * 6,
      scrub: SCRUB.section,
      invalidateOnRefresh: true,
    },
  });

  /* Upright, a question leaves through the star, and cream on yellow cannot be
     read. It has gone by the time it gets there. */
  all(".ask").forEach((ask) => {
    gsap.to(ask.children, {
      opacity: () => (window.innerWidth / window.innerHeight > 2 / 3 ? 1 : 0),
      ease: "none",
      scrollTrigger: { trigger: ask, start: "top -5%", end: "top -18%", scrub: true, invalidateOnRefresh: true },
    });
  });

  /* The match. One line is up at a time; a new one rolls the old one away. */
  const words = [
    { element: document.querySelector<HTMLElement>('[data-line="crowd"]')!, from: 0.012, to: MATCH.sift[0] },
    ...siftLines.map((element, i) => {
      const each = (MATCH.sift[1] - MATCH.sift[0]) / 6;
      return { element, from: MATCH.sift[0] + each * i, to: MATCH.sift[0] + each * (i + 1) };
    }),
    { element: document.querySelector<HTMLElement>('[data-line="near"]')!, from: MATCH.near[0], to: MATCH.near[1] },
    { element: document.querySelector<HTMLElement>('[data-line="fit"]')!, from: MATCH.fit[0] + 0.03, to: MATCH.cover[0] + 0.025 },
  ];
  let up = -1;
  const say = (at: number) => {
    const next = words.findIndex(({ from, to }) => at >= from && at < to);
    if (next === up) return;
    const forward = next > up || next === -1;
    const old = words[up]?.element;
    up = next;
    if (old) gsap.to(old, { rotationX: forward ? 80 : -80, yPercent: forward ? -70 : 70, autoAlpha: 0, duration: DUR.ui * 1.4, ease: ease("inOut"), overwrite: true });
    if (next < 0) return;
    gsap.fromTo(words[next].element, { rotationX: forward ? -80 : 80, yPercent: forward ? 70 : -70, autoAlpha: 0, transformPerspective: 900 }, {
      rotationX: 0, yPercent: 0, autoAlpha: 1, duration: DUR.reveal, delay: old ? DUR.fast : 0, ease: ease("settle"), overwrite: true,
    });
  };
  act("match", (at) => { scene.match = at; say(at); });

  const lines = all(".drum li");
  const copy = document.querySelector<HTMLElement>(".visit__copy")!;
  const visit = (at: number) => {
    scene.visit = at;
    const facing = -0.45 + Math.min(1, at / 0.84) * (lines.length - 1 + 0.45) + Math.max(0, at - 0.86) * 9;
    const radius = window.innerHeight * 0.62;
    lines.forEach((line, i) => {
      const away = i - facing;
      const angle = away * -52;
      line.style.visibility = Math.abs(away) < 1.5 ? "visible" : "hidden";
      line.style.opacity = String(Math.max(0, 1 - Math.max(0, Math.abs(away) - 0.12) * 1.9));
      line.style.transform = `translate3d(0,-50%,${-radius}px) rotateX(${angle.toFixed(2)}deg) translateZ(${radius}px)`;
    });
    copy.style.opacity = String(gsap.utils.clamp(0, 1, (at - 0.56) / 0.06) * gsap.utils.clamp(0, 1, (0.9 - at) / 0.03));
  };
  /* Once before it is reached, or the lines arrive in a pile. */
  visit(0);
  act("visit", visit);

  act("end", (at) => { scene.end = Math.max(at, 0.0001); }, { start: "top 90%" });
  gsap.from(".end__keep, .end__small", {
    autoAlpha: 0,
    duration: DUR.reveal,
    scrollTrigger: { trigger: "#end", start: "bottom 130%", toggleActions: "play none none reverse" },
  });

  /* Labels and browser chrome take the ground they are over. */
  const tick = (_: number, delta: number) => {
    const { scrollY, innerHeight } = window;
    const gold = aperture.open > 0.85 && star.roll < 0.8;
    const cream = scene.match > 0.985 && scene.visit < 0.97;
    const ground = gold ? "#ffcc3e" : cream ? "#fff8e8" : "#144eac";
    if (theme.getAttribute("content") !== ground) {
      theme.setAttribute("content", ground);
      marks.dataset.on = gold || cream ? "light" : "blue";
      get("open").dataset.gold = String(gold);
    }
    if (scrollY < askTop() - innerHeight) return;
    Object.assign(scene.home, printed(get("star-end")));
    if (scene.end <= 0.0001) scene.end = 0;
    scene.draw(Math.min(delta / 1000, 0.05));
  };
  scene.measure();
  gsap.ticker.add(tick);

  onResize(() => {
    intro?.kill();
    scene.measure();
    rollWipe();
    move(printed(home), true);
  });
}
