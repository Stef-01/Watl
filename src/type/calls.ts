/**
 * 736 phone calls, one stroke each, set in rows like a tally. A stroke stands
 * while there is still a chance of an appointment and topples when there is
 * not. The counts are the study's: 59% answered, 49.8% of those could book.
 */
import { gsap, ease } from "../motion/gsap";
import type { fitCanvas } from "./outline";

const CALLED = 736;
const ANSWERED = Math.round(CALLED * 0.59);
const BOOKABLE = Math.round(ANSWERED * 0.498);

/** A fixed shuffle, so who answers looks like chance and never changes. */
const LUCK = (() => {
  const order = Array.from({ length: CALLED }, (_, i) => i);
  let seed = 7;
  for (let i = CALLED - 1; i > 0; i -= 1) {
    seed = (seed * 16807) % 2147483647;
    const j = seed % (i + 1);
    [order[i], order[j]] = [order[j], order[i]];
  }
  const rank = new Array<number>(CALLED);
  order.forEach((call, place) => { rank[call] = place; });
  return rank;
})();

/** @param acts progress of the ringing, the silence and the full books */
export function drawCalls({ context, width, height }: ReturnType<typeof fitCanvas>, [ringing, silence, full]: number[]) {
  if (!width || !height) return;
  const drop = gsap.parseEase(ease("inOut"));
  const columns = Math.round(Math.sqrt((CALLED * width * 2.1) / height));
  const rows = Math.ceil(CALLED / columns);
  const cell = { x: width / columns, y: height / rows };
  const tall = cell.y * 0.74;
  const thick = Math.max(1.5, cell.x * 0.26);
  context.clearRect(0, 0, width, height);
  context.fillStyle = "#f1bc31";
  for (let i = 0; i < CALLED; i += 1) {
    const rung = Math.max(0, Math.min(1, (ringing * 1.15 - i / CALLED) / 0.15));
    if (rung <= 0) break;
    const luck = LUCK[i];
    const lost = luck >= ANSWERED ? silence : luck >= BOOKABLE ? full : 0;
    const late = ((luck * 37) % 100) / 100;
    const fall = drop(Math.max(0, Math.min(1, lost * 1.7 - late * 0.7)));
    context.save();
    context.translate((i % columns + 0.5) * cell.x, (Math.floor(i / columns) + 1) * cell.y - cell.y * 0.13);
    context.rotate(fall * (luck % 2 ? 1 : -1) * Math.PI * 0.47);
    context.globalAlpha = 1 - fall * 0.78;
    context.fillRect(-thick / 2, -tall * rung, thick, tall * rung);
    context.restore();
  }
}
