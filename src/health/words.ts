/**
 * What both Wattle Health pages do with their words: each letter of a headline
 * opens on its own corner, the line slides out from under it, and the button
 * drops out of that, too far, and swings back.
 */
import { DUR, EASE, STAGGER } from "../motion/tokens";
import { CAST, seen, pop } from "./cast";
import { draw } from "./paper";
import { wanted, type Art } from "./puppet";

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
  /* Its middle stays in the window, however short the window is. */
  const r = Math.min(w * 0.56, (h * 1.3 - (free.top - top)) / (FLIGHT + 1), (h * 0.97 - (free.top - top)) / FLIGHT);
  return { x: w * 0.5, y: free.top - top + r * FLIGHT, r };
}

/** Every sheet there is. */
export const SHEETS = Object.keys(CAST);
const scrap = document.createElement("canvas").getContext("2d")!;
/** What a picture is made of, back to front. */
export function needs(paint: (to: CanvasRenderingContext2D, none: Art) => void) {
  wanted.clear();
  paint(scrap, {});
  const names = [...wanted];
  wanted.clear();
  return names;
}

/** Milliseconds spent cutting so far, so a frame that waited for the scissors is
 *  not taken for a slow screen. */
export const knife = { spent: 0 };
/** Milliseconds of cutting between frames when something on screen is missing. */
const HURRY = 24;
/** Cuts `names` into `art`, but whatever is missing from the screen first.
 *  `scale` is canvas pixels to a unit; what is already cut at it is left alone.
 *  `spare` is how long it may cut before it lets a frame through. Gives up,
 *  quietly, when `stale` says a newer cut has begun. */
export async function gather(art: Art, scale: number, names: Iterable<string> = SHEETS, spare = HURRY, stale: () => boolean = () => false) {
  let since = performance.now();
  const cut = async (name: string) => {
    if (performance.now() - since > (wanted.size ? HURRY : spare)) {
      await new Promise(requestAnimationFrame);
      since = performance.now();
    }
    const size = Math.max(0.25, scale * seen(name));
    if (art[name]?.scale === size) return;
    const sheet = () => draw(CAST[name], size, SHEETS.indexOf(name) + 1);
    /* One sheet that will not cut is left out. The rest go on without it. */
    const from = performance.now();
    art[name] = await sheet().catch(sheet).catch(() => ({ canvas: scrap.canvas, x: 0, y: 0, w: 0, h: 0, scale: size }));
    knife.spent += performance.now() - from;
  };
  for (const name of names) {
    for (const first of wanted) {
      wanted.delete(first);
      await cut(first);
      if (stale()) return;
    }
    await cut(name);
    if (stale()) return;
  }
}
