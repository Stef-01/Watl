/**
 * Titles open rather than fade: each starts with its letters in bud and
 * spreads to its resting width as its section arrives.
 */
import { type RefObject } from "react";

import { gsap, ScrollTrigger, useGSAP, ease } from "../motion/gsap";
import { DUR, STAGGER, WIDTH } from "../motion/tokens";
import { useWatl } from "../state/store";

export function useGrow(ref: RefObject<HTMLElement | null>, selector: string) {
  const reduced = useWatl((s) => s.reduced);

  useGSAP(() => {
    const root = ref.current;
    if (!root || reduced) return;
    const items = gsap.utils.toArray<HTMLElement>(selector, root);
    gsap.set(items, { "--w": WIDTH.bud, clipPath: "inset(-10% 100% -20% -2%)" });
    ScrollTrigger.batch(items, {
      start: "top 88%",
      once: true,
      onEnter: (batch) => gsap.to(batch, {
        "--w": WIDTH.rest,
        clipPath: "inset(-10% -40% -20% -2%)",
        duration: DUR.title * 1.3,
        ease: ease("settle"),
        stagger: STAGGER.rows,
        clearProps: "clipPath",
      }),
    });
  }, { scope: ref, dependencies: [reduced, selector], revertOnUpdate: true });
}
