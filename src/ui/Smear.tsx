/**
 * Vertical motion blur for type. One SVG filter, driven by the scroll's own
 * velocity plus whatever a transition adds, and removed from the page
 * entirely while nothing is moving. Fine pointers only: a phone scrolls with
 * its own momentum and needs the frame time more.
 */
import { useEffect, useRef } from "react";

import { gsap } from "../motion/gsap";
import { MOTION_BLUR } from "../motion/tokens";
import { useWatl } from "../state/store";

/** Extra blur, in px. Each timeline owns one channel, so a section that is
 *  not on screen can never leave its blur on another. */
export const smear = { arrival: 0, contact: 0 };

export function Smear() {
  const blur = useRef<SVGFEGaussianBlurElement>(null);
  const live = useWatl((s) => s.finePointer && !s.reduced);

  useEffect(() => {
    if (!live) return undefined;
    const root = document.documentElement;
    let current = 0;
    let shown = 0;
    let last = window.scrollY;
    const tick = () => {
      const target = Math.min(MOTION_BLUR.smearMax, Math.abs(window.scrollY - last) * MOTION_BLUR.smear + smear.arrival + smear.contact);
      last = window.scrollY;
      current += (target - current) * 0.35;
      const next = current < 0.4 ? 0 : Math.round(current * 2) / 2;
      if (next === shown) return;
      shown = next;
      blur.current?.setAttribute("stdDeviation", `0 ${next}`);
      root.classList.toggle("is-smeared", next > 0);
    };
    gsap.ticker.add(tick);
    return () => {
      gsap.ticker.remove(tick);
      root.classList.remove("is-smeared");
    };
  }, [live]);

  return (
    <svg className="defs" aria-hidden="true" focusable="false">
      <filter id="smear" x="-2%" y="-30%" width="104%" height="160%" colorInterpolationFilters="sRGB">
        <feGaussianBlur ref={blur} in="SourceGraphic" stdDeviation="0 0" />
      </filter>
    </svg>
  );
}
