/**
 * What both Wattle Health pages do with their words: each letter of a headline
 * opens on its own corner, the line slides out from under it, and the button
 * drops out of that, too far, and swings back.
 */
import { DUR, EASE, STAGGER } from "../motion/tokens";
import { CAST, seen, pop } from "./cast";
import { draw } from "./paper";
import type { Art } from "./puppet";

export const get = <T extends Element>(selector: string, from: ParentNode = document) => from.querySelector<T>(selector)!;
export const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/** Splits a headline so its letters can move. Its label says it whole. */
export function split(headline: HTMLElement) {
  for (const line of headline.querySelectorAll<HTMLElement>(".line")) {
    line.innerHTML = [...line.textContent!].map((letter) => `<span class="letter">${letter}</span>`).join("");
  }
}

/** Brings in the headline, the line and the button inside `words`. */
export function speak(words: HTMLElement) {
  words.classList.remove("waiting");
  const open = { duration: DUR.open * 1000, easing: EASE.paper.css, fill: "backwards" } as const;
  words.querySelectorAll<HTMLElement>(".letter").forEach((letter, i) => letter.animate(
    [{ transform: "translateY(165%) rotate(38deg)" }, { transform: "none" }],
    { ...open, delay: 180 + i * STAGGER.paper * 1000 },
  ));
  const slide = [{ transform: "translateY(110%)" }, { transform: "none" }];
  get(".what > span", words).animate(slide, { ...open, delay: 760 });
  words.querySelectorAll(".also > *").forEach((link, i) => link.animate(slide, { ...open, delay: 1180 + i * 90 }));
  words.querySelector(".small")?.animate([{ clipPath: "inset(0 0 100%)" }, { clipPath: "inset(0)" }], { ...open, delay: 1360 });
  const frames = Array.from({ length: 41 }, (_, i) => {
    const s = pop((i / 40) * DUR.open);
    return { transform: `scale(${(0.5 + s * 0.5).toFixed(3)}, ${s.toFixed(3)}) rotate(${((1 - s) * -16).toFixed(2)}deg)` };
  });
  get(".press", words).animate(frames, { duration: DUR.open * 1000, delay: 980, fill: "backwards" });
}

/** How far out the last butterfly flies, over the size of the ring. */
const FLIGHT = 1.36;
/** Where the circle comes to rest: off the right of a wide window or the foot
 *  of a tall one, with the last thing flying round it still clear of `words`. */
export function restOf(words: Element, cell: Element, w: number, h: number) {
  const [box, free] = [words.getBoundingClientRect(), cell.getBoundingClientRect()];
  const top = box.top;
  if (free.top < box.bottom - 1) {
    const r = Math.min(h * 0.56, (w * 1.06 - free.left) / (FLIGHT + 1));
    return { x: Math.max(w * 0.73, free.left + r * FLIGHT), y: h * 0.585, r };
  }
  const r = Math.min(w * 0.56, (h * 1.3 - (free.top - top)) / (FLIGHT + 1));
  return { x: w * 0.5, y: free.top - top + r * FLIGHT, r };
}

/** Cuts the whole cast into `art`, a few to a frame. `scale` is canvas pixels
 *  to a unit. Gives up, quietly, when `stale` says a newer cut has begun. */
export async function gather(art: Art, scale: number, stale: () => boolean = () => false) {
  for (const [i, [name, shape]] of Object.entries(CAST).entries()) {
    if (stale()) return;
    art[name] = await draw(shape, Math.max(0.25, scale * seen(name)), i + 1);
    if (i % 4 === 0) await new Promise(requestAnimationFrame);
  }
}
