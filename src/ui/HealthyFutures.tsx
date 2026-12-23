/**
 * Healthy Futures, in daylight. The one stretch of the page with no branch,
 * no night and nothing moving behind the words. Each passage comes into focus
 * as it is reached, which is the subject of the work.
 *
 * The words are the client's own.
 */
import { useRef } from "react";

import { gsap, SplitText, useGSAP, ease } from "../motion/gsap";
import { displayReady, fitLines } from "../motion/fit";
import { SCRUB, STAGGER } from "../motion/tokens";
import { useWatl } from "../state/store";

const FOCUS = [
  "Digital wellbeing",
  "Social media awareness",
  "AI literacy",
  "Cyber safety",
  "Mental health",
  "Healthier technology habits",
];

export function HealthyFutures() {
  const ref = useRef<HTMLElement>(null);
  const reduced = useWatl((s) => s.reduced);

  useGSAP(() => {
    const root = ref.current;
    if (!root) return;
    const lines = gsap.utils.toArray<HTMLElement>(".futures__title span", root);
    const title = root.querySelector<HTMLElement>(".futures__title")!;
    const fit = fitLines(lines, () => ({ width: title.clientWidth, height: window.innerHeight * 0.74 }));
    const grow = { at: reduced ? 0.6 : 0 };
    const draw = () => { fit.measure(); fit.set(grow.at); };
    draw();
    displayReady().then(draw);
    window.addEventListener("resize", draw);
    const off = () => window.removeEventListener("resize", draw);
    if (reduced) return off;

    gsap.to(grow, {
      at: 1,
      ease: "none",
      onUpdate: () => fit.set(grow.at),
      scrollTrigger: { trigger: root, start: "top 90%", end: "top 5%", scrub: SCRUB.section },
    });
    const splits = gsap.utils.toArray<HTMLElement>("[data-focus]", root).map((passage) => {
      const split = new SplitText(passage, { type: "lines", linesClass: "line" });
      gsap.from(split.lines, {
        filter: "blur(9px)",
        opacity: 0.25,
        stagger: STAGGER.lines,
        ease: ease("out"),
        scrollTrigger: { trigger: passage, start: "top 92%", end: "bottom 62%", scrub: SCRUB.section },
      });
      return split;
    });
    return () => {
      off();
      splits.forEach((split) => split.revert());
    };
  }, { scope: ref, dependencies: [reduced], revertOnUpdate: true });

  return (
    <section ref={ref} className="futures" id="healthy-futures" aria-labelledby="futures-title">
      <h2 className="futures__title" id="futures-title" aria-label="Healthy Futures">
        <span className="display" aria-hidden="true">Healthy</span>
        <span className="display" aria-hidden="true">Futures</span>
      </h2>
      <p className="futures__lead" data-focus>
        As technology becomes increasingly embedded in everyday life, we aim to raise awareness of its impact on mental
        health, attention, sleep, social development and overall wellbeing.
      </p>
      <div className="futures__body">
        <div className="futures__aside">
          <p>Healthy Futures Initiative is run by Stephanie Khan. It works on young people’s relationship with technology.</p>
          <ul className="futures__focus">
            {FOCUS.map((item) => <li key={item} className="display">{item}</li>)}
          </ul>
        </div>
        <div className="futures__text">
          <p>
            Through accessible education, community engagement and collaboration, we want to equip young people, families
            and educators with the knowledge and practical tools to navigate an increasingly digital world.
          </p>
          <p>
            We believe prevention starts with education. By bringing together healthcare perspectives, research and
            community education, Healthy Futures Initiative aims to contribute to a generation that can engage with
            technology safely, consciously and confidently.
          </p>
          <h3>Our vision</h3>
          <p>
            To educate, empower and advocate for healthier futures through evidence-informed education, community
            engagement and proactive approaches to emerging public health challenges.
          </p>
        </div>
      </div>
    </section>
  );
}
