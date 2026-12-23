/** Clips an element to the Wattle Black starburst, in the element's own px. */
import POINTS from "../../brand/wattle-health/starburst.json";

export function clipToStar(element: HTMLElement, x: number, y: number, radius: number, turn: number) {
  const cos = Math.cos(turn) * radius;
  const sin = Math.sin(turn) * radius;
  element.style.clipPath = `polygon(${POINTS.map(
    ([px, py]) => `${(x + px * cos - py * sin).toFixed(1)}px ${(y + px * sin + py * cos).toFixed(1)}px`,
  ).join(",")})`;
}
