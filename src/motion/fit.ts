/**
 * Type that grows.
 *
 * Anybody's width axis runs from 50 to 150, so a line can be made to span the
 * measure at almost any height: low and wide, or tall and narrow. `fitLines`
 * measures each line once, then `set(grow)` draws the whole block anywhere
 * between the two. At 0 the lines lie along the ground; at 1 they are as tall
 * as the frame allows. Every step fills the same width.
 */
const STOPS = [50, 100, 150] as const;

/** Anybody's line box, in em, that keeps a descender off the caps below. */
const LEADING = 0.95;

interface Line {
  element: HTMLElement;
  /** Advance in em at each of STOPS. */
  em: number[];
}

function measure(element: HTMLElement): Line {
  const { fontSize, fontVariationSettings, width, transform } = element.style;
  element.style.transform = "none";
  element.style.fontSize = "100px";
  element.style.width = "max-content";
  const em = STOPS.map((stop) => {
    element.style.setProperty("--w", String(stop));
    return element.getBoundingClientRect().width / 100;
  });
  element.style.fontSize = fontSize;
  element.style.fontVariationSettings = fontVariationSettings;
  element.style.width = width;
  element.style.transform = transform;
  return { element, em };
}

/** The width-axis value at which a line of this font size spans `width`. */
function stretchFor(line: Line, em: number) {
  const [narrow, normal, wide] = line.em;
  if (em <= narrow) return STOPS[0];
  if (em >= wide) return STOPS[2];
  return em < normal
    ? 50 + (50 * (em - narrow)) / (normal - narrow)
    : 100 + (50 * (em - normal)) / (wide - normal);
}

export interface FittedBlock {
  set(grow: number): void;
  /** Keep the full height and press the block into a share of the width: the
   *  letters condense as far as they are drawn to, then buckle. */
  squeeze(share: number): void;
  measure(): void;
}

/**
 * @param elements one element per line, in reading order
 * @param box the measure and the tallest the block may be, in px
 */
export function fitLines(elements: HTMLElement[], box: () => { width: number; height: number }): FittedBlock {
  let lines: Line[] = [];
  let low: number[] = [];
  let high: number[] = [];
  let width = 0;

  return {
    measure() {
      lines = elements.map(measure);
      const size = box();
      width = size.width;
      low = lines.map((line) => width / line.em[2]);
      /* Shortest natural height first: each line takes an even share of what
         is left, and gives back whatever it cannot use. */
      let left = size.height / LEADING;
      high = [];
      const order = lines.map((line, index) => ({ index, tallest: width / line.em[0] })).sort((a, b) => a.tallest - b.tallest);
      order.forEach(({ index, tallest }, taken) => {
        const share = left / (order.length - taken);
        high[index] = Math.max(low[index] * 0.6, Math.min(tallest, share));
        left -= high[index];
      });
    },
    squeeze(share) {
      lines.forEach((line, index) => {
        const em = (width * share) / high[index];
        line.element.style.fontSize = `${high[index].toFixed(2)}px`;
        line.element.style.setProperty("--w", stretchFor(line, em).toFixed(2));
        line.element.style.transform = `scaleX(${Math.min(1, em / line.em[0]).toFixed(4)})`;
      });
    },
    set(grow) {
      lines.forEach((line, index) => {
        const size = low[index] + (high[index] - low[index]) * grow;
        line.element.style.fontSize = `${size.toFixed(2)}px`;
        line.element.style.setProperty("--w", stretchFor(line, width / size).toFixed(2));
      });
    },
  };
}

export const displayReady = () => document.fonts.load('600 100px "Anybody Variable"');
