/**
 * The studio's own venture, on its own ground. The starburst rolls across the
 * band as the page scrolls past, and its opening is the only place the name
 * can be read. The whole band is the link.
 */
import { useRef } from "react";

import { gsap, ScrollTrigger, useGSAP } from "../motion/gsap";
import { SCRUB } from "../motion/tokens";
import { clipToStar } from "../health/aperture";
import { useWatl } from "../state/store";

export function Venture() {
  const ref = useRef<HTMLAnchorElement>(null);
  const reduced = useWatl((s) => s.reduced);
  const setCovered = useWatl((s) => s.setCovered);

  useGSAP(() => {
    const band = ref.current;
    const lens = band?.querySelector<HTMLElement>(".venture__lens");
    const name = band?.querySelector<HTMLElement>(".venture__name");
    if (!band || !lens || !name) return;
    /* From ADHDme to the end of this band the ground is solid, so neither the
       branch nor the sky behind it is drawn. This is the last of those sections to mount. */
    ScrollTrigger.create({
      trigger: document.getElementById("adhdme"),
      start: "top top",
      endTrigger: band,
      end: "bottom bottom",
      onToggle: ({ isActive }) => {
        setCovered(isActive);
        document.documentElement.dataset.covered = String(isActive);
      },
    });
    const roll = { at: reduced ? 0.5 : 0 };
    const draw = () => {
      const { clientWidth: width } = band;
      const radius = name.offsetHeight * 0.74;
      const from = -radius;
      const x = from + (width + radius * 2) * roll.at;
      clipToStar(lens, x, name.offsetTop + name.offsetHeight / 2, radius, (x - from) / radius);
    };
    draw();
    ScrollTrigger.addEventListener("refresh", draw);
    if (!reduced) {
      gsap.to(roll, {
        at: 1,
        ease: "none",
        onUpdate: draw,
        scrollTrigger: { trigger: band, start: "top 85%", end: "bottom 15%", scrub: SCRUB.hero },
      });
    }
    return () => ScrollTrigger.removeEventListener("refresh", draw);
  }, { scope: ref, dependencies: [reduced], revertOnUpdate: true });

  const words = <><span>Wattle </span><span>Health</span></>;
  return (
    <a ref={ref} className="venture" id="wattle-health" href="/wattle-health">
      <span className="sr-only">Wattle Health, a WATL venture. Coming soon.</span>
      <span className="venture__name" aria-hidden="true">{words}</span>
      <span className="venture__lens" aria-hidden="true"><span className="venture__name">{words}</span></span>
      <span className="venture__note" aria-hidden="true"><i>*</i> Coming soon.</span>
    </a>
  );
}
