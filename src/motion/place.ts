/**
 * Turning a phone changes the length of every section, and the browser keeps
 * the scroll in pixels, so the reader comes out somewhere else. This remembers
 * the block at the top of the screen and how far through it they were, and
 * puts them back once everything has been measured again.
 */
import { ScrollTrigger } from "./gsap";
import { onResize } from "./viewport";

/** A refresh later than this belongs to something other than the turn. */
const SOON = 1000;

export function keepPlace(selector: string) {
  const blocks = () => [...document.querySelectorAll<HTMLElement>(selector)];
  let index = 0;
  let through = 0;
  let turned = -SOON;

  window.addEventListener("scroll", () => {
    if (performance.now() - turned < SOON) return;
    const boxes = blocks().map((block) => block.getBoundingClientRect());
    index = Math.max(0, boxes.filter((box) => box.top <= 1).length - 1);
    through = boxes[index] ? -boxes[index].top / boxes[index].height : 0;
  }, { passive: true });

  onResize(() => { turned = performance.now(); });

  ScrollTrigger.addEventListener("refresh", () => {
    if (performance.now() - turned >= SOON) return;
    const box = blocks()[index]?.getBoundingClientRect();
    if (box) window.scrollTo(0, window.scrollY + box.top + through * box.height);
    turned = -SOON;
  });
}
