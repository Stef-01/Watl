/**
 * The starburst: a gold ground clipped to the typeface's own asterisk.
 *
 * It rolls in once across the name, lighting it as it goes, and stops where
 * the asterisk belongs. From there it follows the pointer and rolls by the
 * distance it travels, as the type roller it came from would. Opening it
 * grows the clip past the corners of the screen.
 */
import { gsap, ease } from "../motion/gsap";
import { createSpring } from "../motion/spring";
import { DUR, SPRING } from "../motion/tokens";
import POINTS from "../../brand/wattle-health/starburst.json";

const get = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
const root = get("health");
const bloom = get("bloom");
const home = get("star-home");
const button = get<HTMLButtonElement>("open");
const note = get("note-text");
const theme = document.getElementById("theme-color")!;
const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");

/** The burst's inner radius over its outer: a circle this size always fits. */
const INNER = 0.69;
/** Aperture under the pointer, in em of the name. The asterisk itself is 0.375. */
const LENS = 0.72;

let open = false;
let turn = 0;
let last = 0;
let queued = 0;

const draw = () => {
  queued = 0;
  const radius = Math.max(r.value, 1);
  turn += (x.value + y.value - last) / radius;
  last = x.value + y.value;
  const cos = Math.cos(turn) * radius;
  const sin = Math.sin(turn) * radius;
  bloom.style.clipPath = `polygon(${POINTS.map(
    ([px, py]) => `${(x.value + px * cos - py * sin).toFixed(1)}px ${(y.value + px * sin + py * cos).toFixed(1)}px`,
  ).join(",")})`;
};
const schedule = () => {
  if (!queued) queued = requestAnimationFrame(draw);
};

const x = createSpring(SPRING.drift, 0, schedule);
const y = createSpring(SPRING.drift, 0, schedule);
const r = createSpring(SPRING.drift, 0, schedule);

function em() {
  return parseFloat(getComputedStyle(home).fontSize);
}

/** The name runs down the screen on an upright phone. */
function upright() {
  return getComputedStyle(home).writingMode.startsWith("vertical");
}

/** Where the asterisk is printed: one cap height square, on the cap line. */
function rest() {
  const box = home.getBoundingClientRect();
  const size = em();
  /* Ascender 1, descender 0.21875, caps 0.75: the caps centre sits 0.0156 em
     to the baseline side of the middle of the line box. */
  const cx = box.left + box.width / 2;
  const cy = box.top + box.height / 2;
  return upright()
    ? { x: cx - size * 0.0156, y: cy, r: size * 0.375 }
    : { x: cx, y: cy + size * 0.0156, r: size * 0.375 };
}

/** Radius that clears every corner from where the burst stands. */
function cover(fromX: number, fromY: number) {
  const far = Math.hypot(
    Math.max(fromX, window.innerWidth - fromX),
    Math.max(fromY, window.innerHeight - fromY),
  );
  return (far / INNER) * 1.04;
}

function move(target: { x: number; y: number; r: number }, instant = reduced.matches) {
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

function setOpen(next: boolean) {
  intro?.kill();
  open = next;
  root.dataset.open = String(open);
  button.setAttribute("aria-pressed", String(open));
  note.textContent = open ? "In bud." : "Coming soon.";
  theme.setAttribute("content", open ? "#ffcc3e" : "#144eac");
  move(open ? { x: x.value, y: y.value, r: cover(x.value, y.value) } : rest());
}

function follow(event: PointerEvent) {
  if (open || reduced.matches) return;
  intro?.kill();
  move({ x: event.clientX, y: event.clientY, r: em() * LENS });
}

/** One pass along the name, wide enough to light both lines, then home. */
function rollIn() {
  const end = rest();
  const size = em();
  const down = upright();
  const along = down ? "y" : "x";
  const across = down ? "x" : "y";
  const at = { x: window.innerWidth / 2, y: window.innerHeight / 2, r: size * 0.98 };
  at[along] = -size;
  move(at, true);
  return gsap.timeline({ onUpdate: () => { x.jump(at.x); y.jump(at.y); r.jump(at.r); } })
    .to(at, { [along]: end[along], duration: DUR.bloom, ease: ease("inOut") }, 0)
    .to(at, { [across]: end[across], r: end.r, duration: DUR.title, ease: ease("inOut") }, DUR.bloom - DUR.title);
}

let intro: gsap.core.Timeline | null = null;

document.fonts.load('900 32px "Wattle Black"').finally(() => {
  bloom.style.visibility = "visible";
  if (reduced.matches) move(rest(), true);
  else intro = rollIn();
});

button.addEventListener("click", () => setOpen(!open));
window.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && open) setOpen(false);
});
window.addEventListener("pointermove", follow, { passive: true });
window.addEventListener("pointerdown", follow, { passive: true });
document.documentElement.addEventListener("pointerleave", () => {
  if (!open && !intro?.isActive()) move(rest());
});
window.addEventListener("resize", () => {
  intro?.kill();
  if (open) r.jump(cover(x.value, y.value));
  else move(rest(), true);
});
