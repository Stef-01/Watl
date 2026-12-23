/**
 * One wattle flower, drawn flat: a ball that is nothing but stamens. It is the
 * dot of the i in the headline and the full stop of the last sentence.
 */
const TURN = Math.PI * 2;
const COUNT = 460;
/** A repeatable scatter: the flower must not flicker between frames. */
const hash = (n: number) => { const v = Math.sin(n * 127.1) * 43758.5453; return v - Math.floor(v); };

const stamens = Array.from({ length: COUNT }, (_, i) => ({
  angle: (i + hash(i) * 0.9) * 2.39996323,
  reach: 0.18 + 0.82 * Math.sqrt(hash(i + 400)),
  curl: (hash(i + 800) - 0.5) * 0.5,
  size: 0.6 + hash(i + 1200) * 0.7,
}));

/* Shaded from the heart out: the stamens facing the reader are the light. */
const LAYERS = [
  { from: 0, line: "#c08c1a", tip: "#e2b034" },
  { from: COUNT * 0.35, line: "#d6a024", tip: "#f3c443" },
  { from: COUNT * 0.7, line: "#efc041", tip: "#ffe07a" },
];

/**
 * @param radius the closed bud, in px
 * @param open 0 a plain gold dot, 1 in full flower; it may overshoot
 */
export function drawBlossom(context: CanvasRenderingContext2D, x: number, y: number, radius: number, open: number, turn = 0) {
  const spread = radius * (1 + open * 1.25);
  context.fillStyle = open < 0.02 ? "#e8b93c" : "#b98516";
  context.beginPath();
  context.arc(x, y, radius * (1 + Math.min(1, open) * 0.1), 0, TURN);
  context.fill();
  if (open < 0.02) return;

  context.lineWidth = Math.max(0.5, radius * 0.03);
  const dot = Math.max(0.6, radius * 0.07);
  LAYERS.forEach((layer, index) => {
    const end = LAYERS[index + 1]?.from ?? COUNT;
    /* Upper layers are nearer, so foreshortened. */
    const depth = 1 - index * 0.17;
    const tips = new Path2D();
    context.strokeStyle = layer.line;
    context.beginPath();
    for (let i = Math.ceil(layer.from); i < end; i += 1) {
      const { angle, reach, curl, size } = stamens[i];
      const length = spread * (index === 0 ? 0.78 + reach * 0.22 : reach) * depth;
      const a = angle + turn;
      const tipX = x + Math.cos(a + curl * 0.4) * length;
      const tipY = y + Math.sin(a + curl * 0.4) * length;
      context.moveTo(x + Math.cos(a) * length * 0.25, y + Math.sin(a) * length * 0.25);
      context.quadraticCurveTo(x + Math.cos(a - curl) * length * 0.6, y + Math.sin(a - curl) * length * 0.6, tipX, tipY);
      tips.moveTo(tipX + dot * size, tipY);
      tips.arc(tipX, tipY, dot * size, 0, TURN);
    }
    context.stroke();
    context.fillStyle = layer.tip;
    context.fill(tips);
  });
}
