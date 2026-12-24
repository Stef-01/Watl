/**
 * The size things are laid out in.
 *
 * A phone's address bar slides away as the page is read. That changes
 * `innerHeight` and fires `resize`, but nothing the type is measured against
 * has moved: frames are 100svh, and what stands behind them is 100lvh. So the
 * bar is ignored, as ScrollTrigger ignores it. Measuring again would restart
 * the letters and change the length of the page under the thumb.
 */
const probe = document.createElement("div");
probe.style.cssText = "position:absolute;top:0;width:0;height:100vh;height:100svh;visibility:hidden";
document.body.append(probe);

const coarse = window.matchMedia("(pointer: coarse)");
let width = window.innerWidth;
let height = window.innerHeight;
let frame = 0;
const listeners = new Set<() => void>();

window.addEventListener("resize", () => {
  const onlyTheBar = coarse.matches && window.innerWidth === width && Math.abs(window.innerHeight - height) < height * 0.25;
  if (onlyTheBar) return;
  width = window.innerWidth;
  height = window.innerHeight;
  frame = 0;
  listeners.forEach((listener) => listener());
});

/** The height of a full frame with the address bar showing, in px. Read when
 *  first asked for, since reading it lays the page out. */
export const frameHeight = () => (frame ||= probe.offsetHeight);

/** Called when the window really changes size. Returns its own undo. */
export function onResize(listener: () => void) {
  listeners.add(listener);
  return () => { listeners.delete(listener); };
}
