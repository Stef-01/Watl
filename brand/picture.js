/**
 * Paints the crocodile into every canvas.croc, with the page's own code.
 * The canvas fills its box. data-unit is CSS px to one unit of the drawing,
 * data-x/-y put the hinge of the jaw in the box, data-wide is how far the
 * mouth opens in radians, data-t stops the opening at that many seconds.
 */
import { cutOut, paint } from "../src/health/croc.ts";

/** Canvas pixels to a CSS pixel. The card is printed, so it needs 400 dpi. */
const density = (canvas) => (canvas.closest("[data-card]") ? 4.2 : 2);

for (const canvas of document.querySelectorAll("canvas.croc")) {
  const { unit = 1, x = 0, y = 0, wide = 0.66, t = 60 } = Object.fromEntries(Object.entries(canvas.dataset).map(([key, value]) => [key, Number(value)]));
  const { clientWidth, clientHeight } = canvas;
  const fine = density(canvas);
  const scale = unit * fine;
  const right = (clientWidth - x) / unit;
  [canvas.width, canvas.height] = [Math.round(clientWidth * fine), Math.round(clientHeight * fine)];
  const art = await cutOut(scale, right + 40);
  const context = canvas.getContext("2d");
  context.setTransform(scale, 0, 0, scale, x * fine, y * fine);
  paint(context, art, { t, wide, lookX: 0, lookY: 0, keen: 0, life: 0, right });
}
