/**
 * The icon: the same crocodile in ten big pieces, so it still opens at 16 px.
 * Drawn on a 512 square with the page's own paper, into every canvas.icon.
 * data-size is its pixels; data-fit is how much of the square the head takes,
 * 0.9 for an icon and 0.78 where a round crop will take the corners.
 */
import { draw, ticks } from "../src/health/paper.ts";

const colour = (name) => getComputedStyle(document.documentElement).getPropertyValue(`--wh-color-${name}`).trim();
const [TEAL, RED, MINT, STRAW, CREAM, PLUM, GOLD] = ["teal", "red", "mint", "straw", "cream", "plum", "gold"].map(colour);

const tooth = (under, slip, seed) => ({
  shape: [[-46, -22, 1], [-35, 40], [-13, 92], [3, 112], [19, 88], [38, 34], [47, -20, 1]],
  ink: CREAM, under, slip, rough: 8,
  ticks: [...ticks([[-15, 2], [-9, 62]], [STRAW, GOLD], seed, { gap: 26, long: 20, wide: 6 }), ...ticks([[15, 0], [11, 56]], [STRAW], seed + 1, { gap: 30, long: 18, wide: 6 })],
});

const CUTS = {
  mouth: {
    shape: [[380, 330, 1], [230, 190], [96, 74, 1], [58, 210], [74, 330], [52, 420, 1], [240, 404], [380, 372, 1]],
    ink: PLUM, under: RED, slip: [-14, -4], rough: 13,
    ticks: ticks([[356, 352], [296, 330]], [RED], 5, { gap: 44, long: 32, wide: 8 }),
  },
  upper: {
    shape: [[372, 344, 1], [290, 262], [196, 172], [84, 112], [62, 52], [108, 8], [178, 18], [262, 84], [312, 92], [346, 34], [416, 14], [474, 58], [492, 128], [600, 150], [600, 440], [440, 420]],
    ink: TEAL, under: MINT, slip: [-6, -15], rough: 13,
    ticks: [
      ...ticks([[126, 62], [210, 118], [300, 196], [392, 280]], [MINT, STRAW, MINT], 11, { gap: 46, long: 32, wide: 9 }),
      ...ticks([[448, 200], [486, 300]], [MINT, STRAW], 12, { gap: 48, long: 32, wide: 9 }),
    ],
    dots: [{ x: 116, y: 50, r: 13, ink: PLUM }],
  },
  lower: {
    shape: [[620, 300], [400, 342], [230, 378], [60, 384], [22, 424], [52, 464], [220, 474], [400, 506], [620, 580]],
    ink: TEAL, under: MINT, slip: [-14, 8], rough: 13,
    ticks: ticks([[74, 432], [230, 436], [400, 410], [500, 392]], [MINT, STRAW, MINT], 21, { gap: 50, long: 34, wide: 9 }),
  },
  toothA: tooth(RED, [10, 5], 31),
  toothB: tooth(MINT, [-10, 6], 41),
  lid: {
    shape: [[-62, 2, 1], [-54, -40], [-14, -66], [36, -56], [64, -14], [62, 14, 1], [0, -8]],
    ink: MINT, under: PLUM, slip: [3, 10], rough: 8,
    ticks: ticks([[-34, -30], [2, -46], [38, -30]], [TEAL, STRAW], 51, { gap: 26, long: 20, wide: 7, stray: 3 }),
  },
};

for (const canvas of document.querySelectorAll("canvas.icon")) {
  const size = Number(canvas.dataset.size);
  const fit = Number(canvas.dataset.fit ?? 0.9);
  canvas.width = canvas.height = size;
  const scale = (size / 512) * fit;
  /* Down and to the right, so it always runs off those two edges. */
  const [left, top] = [512 * (1 / fit - 1) * 0.94, 512 * (1 / fit - 1) * 0.86];
  const names = Object.keys(CUTS);
  const art = Object.fromEntries(await Promise.all(names.map(async (name, i) => [name, await draw(CUTS[name], Math.max(scale, 1), i + 2, name === "upper" || name === "lower" ? 540 : Infinity)])));
  const context = canvas.getContext("2d");
  context.imageSmoothingQuality = "high";
  context.fillStyle = GOLD;
  context.fillRect(0, 0, size, size);
  const put = (name, x = 0, y = 0, turn = 0, wide = 1, long = wide) => {
    context.setTransform(scale, 0, 0, scale, (x + left) * scale, (y + top) * scale);
    context.rotate(turn);
    context.scale(wide, long);
    const piece = art[name];
    context.drawImage(piece.canvas, piece.x, piece.y, piece.w, piece.h);
  };
  put("mouth");
  put("toothB", 128, 392, 0.06, 0.92, -0.86);
  put("toothA", 232, 384, -0.05, 0.84, -0.74);
  put("lower");
  put("toothA", 128, 128, 0.42, 0.98);
  put("toothB", 212, 186, 0.6, 1.02, 0.98);
  put("toothA", 290, 262, 0.72, 0.86, 0.76);
  put("upper");
  /* The eye is clean, like every eye. */
  const dot = (x, y, r, ink) => {
    context.setTransform(scale, 0, 0, scale, left * scale, top * scale);
    context.fillStyle = ink;
    context.beginPath();
    context.arc(x, y, r, 0, Math.PI * 2);
    context.fill();
  };
  dot(404, 112, 56, CREAM);
  dot(392, 122, 27, PLUM);
  put("lid", 404, 92);
}
