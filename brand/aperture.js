/* Clips every .lens to the starburst: data-x/-y/-r in CSS px, data-turn in degrees. */
const points = await (await fetch("./wattle-health/starburst.json")).json();
for (const lens of document.querySelectorAll(".lens")) {
  const [x, y, r, turn] = ["x", "y", "r", "turn"].map((key) => Number(lens.dataset[key] ?? 0));
  const c = Math.cos((turn * Math.PI) / 180) * r;
  const s = Math.sin((turn * Math.PI) / 180) * r;
  lens.style.clipPath = `polygon(${points.map(([px, py]) => `${x + px * c - py * s}px ${y + px * s + py * c}px`).join(",")})`;
}
document.documentElement.dataset.ready = "true";
