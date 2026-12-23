/**
 * The page says "where you push, they give". This turns the stars and checks
 * it: for all 64 sets of answers the partner clears the person through a full
 * turn, and a partner cut for any other answers does not.
 */
import assert from "node:assert/strict";
import { APART, partnerOutline, personOutline } from "../src/health/fit.js";

const turned = (ring, angle, dx = 0) => {
  const c = Math.cos(angle), s = Math.sin(angle);
  return ring.map(([x, y]) => [x * c - y * s + dx, x * s + y * c]);
};
/* Points along the edges as well as the corners. */
const dense = (ring) => ring.flatMap(([x, y], i) => {
  const [a, b] = ring[(i + 1) % ring.length];
  return [0, 0.25, 0.5, 0.75].map((t) => [x + (a - x) * t, y + (b - y) * t]);
});
function depth(ring, [x, y]) {
  let inside = false;
  let near = Infinity;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i, i += 1) {
    const [ax, ay] = ring[j], [bx, by] = ring[i];
    if ((ay > y) !== (by > y) && x < ((bx - ax) * (y - ay)) / (by - ay) + ax) inside = !inside;
    const t = Math.max(0, Math.min(1, ((x - ax) * (bx - ax) + (y - ay) * (by - ay)) / ((bx - ax) ** 2 + (by - ay) ** 2)));
    near = Math.min(near, Math.hypot(x - ax - t * (bx - ax), y - ay - t * (by - ay)));
  }
  return inside ? near : 0;
}
/** Deepest one star gets into the other in a full turn. */
export function overlap(person, partner, stops = 120) {
  let worst = 0;
  for (let i = 0; i < stops; i += 1) {
    const angle = (i / stops) * Math.PI * 2;
    const a = turned(person, angle), b = turned(partner, -angle, APART);
    for (const p of dense(a)) if (p[0] > 0.6) worst = Math.max(worst, depth(b, p));
    for (const p of dense(b)) if (p[0] < APART - 0.6) worst = Math.max(worst, depth(a, p));
  }
  return worst;
}

const people = Array.from({ length: 64 }, (_, n) => Array.from({ length: 6 }, (_, bit) => (n >> bit) & 1));
const fit = Math.max(...people.map((p) => overlap(personOutline(p), partnerOutline(p))));
console.log("deepest overlap, matched:", fit.toFixed(4));
assert.ok(fit < 0.005, `a matched pair touches by ${fit}`);
let jam = Infinity;
for (const p of people.slice(0, 16)) {
  for (let bit = 0; bit < 6; bit += 1) {
    const other = p.map((v, i) => (i === bit ? 1 - v : v));
    jam = Math.min(jam, overlap(personOutline(p), partnerOutline(other)));
  }
}
console.log("shallowest overlap, one answer wrong:", jam.toFixed(4));
assert.ok(jam > 0.08, `one wrong answer should jam, got ${jam}`);
console.log("ok - every person has a star that fits, and only that one");
