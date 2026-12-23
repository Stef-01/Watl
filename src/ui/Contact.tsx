/**
 * The finale is a rack focus. The camera has gone in close to the open
 * flowers; as the visitor scrolls, focus leaves them and lands on the words.
 * The blur is what makes the sentence the only sharp thing on the screen.
 */
import { useRef } from "react";

import { gsap, ScrollTrigger, useGSAP, ease } from "../motion/gsap";
import { displayReady, fitLines } from "../motion/fit";
import { FINALE, MOTION_BLUR, SCRUB } from "../motion/tokens";
import { useWatl } from "../state/store";
import { smear } from "./Smear";
import { useSectionPose } from "./useSectionPose";

const EMAIL = "info@wattle.tech.au";
const WIDE = ["Help your business", "bloom."];
const TALL = ["Help your", "business", "bloom."];

export function Contact() {
  const ref = useRef<HTMLElement>(null);
  const reduced = useWatl((s) => s.reduced);
  useSectionPose(ref, "contact");

  useGSAP(() => {
    const root = ref.current;
    const stage = document.getElementById("wattle-stage");
    if (!root || !stage) return;
    const media = gsap.matchMedia();
    const state = { focus: 0, grow: 0 };

    media.add({ tall: "(max-aspect-ratio: 1/1)", wide: "(min-aspect-ratio: 1/1)" }, ({ conditions }) => {
      const set = root.querySelector<HTMLElement>(conditions?.tall ? ".contact__title--tall" : ".contact__title--wide")!;
      const lines = [...set.children] as HTMLElement[];
      const fit = fitLines(lines, () => ({
        width: set.clientWidth,
        height: window.innerHeight * (conditions?.tall ? 0.62 : 0.7),
      }));
      const draw = () => {
        fit.set(state.grow);
        const { focus } = state;
        stage.style.setProperty("--defocus", focus.toFixed(3));
        stage.classList.toggle("is-defocused", focus > 0.002);
        root.style.setProperty("--resolve", focus.toFixed(3));
      };
      const remeasure = () => { fit.measure(); draw(); };
      remeasure();
      displayReady().then(remeasure);
      window.addEventListener("resize", remeasure);
      const off = () => {
        window.removeEventListener("resize", remeasure);
        stage.classList.remove("is-defocused");
      };

      if (reduced) {
        state.grow = 1;
        ScrollTrigger.create({
          trigger: root,
          start: "top 60%",
          onToggle: ({ isActive }) => { state.focus = Number(isActive); draw(); },
          end: "bottom top",
        });
        remeasure();
        return off;
      }

      const timeline = gsap.timeline({
        defaults: { ease: "none" },
        onUpdate: draw,
        scrollTrigger: { trigger: root, start: "top bottom", end: "bottom bottom", scrub: SCRUB.hero },
      });
      const span = FINALE.to - FINALE.from;
      timeline
        .to(state, { focus: 1, duration: span, ease: ease("inOut") }, FINALE.from)
        .to(state, { grow: 1, duration: span + 0.1, ease: ease("inOut") }, FINALE.from)
        .fromTo(smear, { contact: MOTION_BLUR.smearMax }, { contact: 0, duration: span, ease: ease("inOut"), immediateRender: false }, FINALE.from)
        .fromTo(".contact__foot", { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.14 }, FINALE.to + 0.04)
        .to({}, { duration: 0.01 }, 0.99);
      return off;
    });
    return () => media.revert();
  }, { scope: ref, dependencies: [reduced], revertOnUpdate: true });

  return (
    <section ref={ref} className="contact" id="contact" aria-label="Contact">
      <div className="contact__frame">
        <h2 className="contact__title" aria-label="Help your business bloom.">
          {[["wide", WIDE] as const, ["tall", TALL] as const].map(([shape, lines]) => (
            <span key={shape} className={`contact__title--${shape} smears`} aria-hidden="true">
              {lines.map((line) => <span key={line} className="display">{line}</span>)}
            </span>
          ))}
        </h2>
        <footer className="contact__foot">
          <p>Bring us your next product, campaign, or ambitious idea.</p>
          <p className="contact__links">
            <a href={`mailto:${EMAIL}?subject=Help%20my%20business%20bloom`}>{EMAIL}</a>
            <a href={`mailto:${EMAIL}?subject=Book%20a%20meeting%20with%20WATL&body=Hi%20WATL%2C%0A%0AWe%27d%20like%20to%20book%20a%20meeting%20about%3A%0A`}>
              Request a meeting
            </a>
          </p>
          <p>WATL, Wattle Technologies</p>
        </footer>
      </div>
    </section>
  );
}
