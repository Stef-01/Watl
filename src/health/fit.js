/**
 * What a match is.
 *
 * A person is a starburst. Each of six answers moves two of its twelve rays:
 * one way and the ray reaches out while the one opposite draws in, the other
 * way and they swap. A partner is the star that fits: the same twelve rays,
 * with the space between them cut exactly as deep as the person's rays are
 * long. Turned together they mesh like gears and never touch. Change one
 * answer and somewhere in the turn a ray has nowhere to go.
 *
 * Radii are in units of the person's resting radius; angles in radians.
 * tools/star-fit.test.mjs turns every pair to prove it.
 */
export const RAYS = 12;
const STEP = (Math.PI * 2) / RAYS;
/** Half-widths of a ray, at its tip and at its foot. */
const TIP = STEP * 0.125;
const FOOT = STEP * 0.375;

const VALLEY = 0.69;
const REACH = 0.17;
/** Distance between the two centres when they mesh. */
export const APART = 2.06;
const PARTNER_TIP = 1.2;
const CLEARANCE = 0.05;
/** A gap is never cut shallower than this, or the partner stops being a star. */
const SHALLOW = 0.99;

/**
 * Ray lengths for six answers. Each is 1, 0, or anything between; 0.5 is a
 * question not answered yet, and leaves its rays at rest.
 */
export function raysOf(answers) {
  return Array.from({ length: RAYS }, (_, i) => {
    const lean = (answers[i % 6] * 2 - 1) * (i < 6 ? 1 : -1);
    return 1 + REACH * lean;
  });
}

/** Closed ring of [x, y], four points a ray. `gaps[i]` follows ray i. */
export function outline(tips, gaps, turn = 0) {
  const ring = [];
  for (let i = 0; i < RAYS; i += 1) {
    const at = i * STEP + turn;
    const before = gaps[(i + RAYS - 1) % RAYS];
    ring.push(
      [Math.cos(at - FOOT) * before, Math.sin(at - FOOT) * before],
      [Math.cos(at - TIP) * tips[i], Math.sin(at - TIP) * tips[i]],
      [Math.cos(at + TIP) * tips[i], Math.sin(at + TIP) * tips[i]],
      [Math.cos(at + FOOT) * gaps[i], Math.sin(at + FOOT) * gaps[i]],
    );
  }
  return ring;
}

export function personOutline(answers) {
  return outline(raysOf(answers), new Array(RAYS).fill(VALLEY));
}

/** The star that fits `answers`, standing to the person's right and turned so
 *  that its gaps face their rays. It counter-rotates as the person turns. */
export function partnerOutline(answers) {
  const rays = raysOf(answers);
  /* The gap after partner ray k meets the person's ray -(k + 1). */
  const gaps = rays.map((_, k) => Math.min(SHALLOW, APART - rays[(RAYS * 2 - k - 1) % RAYS] - CLEARANCE));
  return outline(new Array(RAYS).fill(PARTNER_TIP), gaps, Math.PI + STEP / 2);
}
