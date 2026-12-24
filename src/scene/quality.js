/**
 * How sharp the branch is drawn, and how often.
 *
 * A quality ladder with the best rung first. The branch steps down only when
 * frames are really being missed, and back up when they are not. A rung that
 * has failed twice is not tried again, so it always settles.
 */

/** Seconds of drawing each decision is based on. */
const WINDOW = 2.5;
/** A longer gap than this is a pause, not a slow frame. */
const PAUSE = 0.5;
const TRIES = 2;

/**
 * @typedef {{ ratio: number, fps: 60 | 30 }} Rung
 * @param {readonly Rung[]} ladder best first
 * @param {number} start the rung to begin on
 */
export function createGovernor(ladder, start) {
  const failed = ladder.map(() => 0);
  let rung = start;
  let last = 0;
  let time = 0;
  let frames = 0;

  return {
    /**
     * Call once per drawn frame.
     * @param {number} now seconds
     * @returns {number} the rung to draw the next frame on
     */
    frame(now) {
      const gap = now - last;
      last = now;
      if (gap <= 0 || gap > PAUSE) return rung;
      time += gap;
      frames += 1;
      if (time < WINDOW) return rung;

      const rate = frames / time;
      const { fps } = ladder[rung];
      time = 0;
      frames = 0;
      if (rate < fps * 0.7 && rung < ladder.length - 1) {
        failed[rung] += 1;
        rung += 1;
      } else if (rate > fps * 0.93 && rung > 0 && failed[rung - 1] < TRIES) {
        rung -= 1;
      }
      return rung;
    },
  };
}
