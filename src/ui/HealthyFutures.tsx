/**
 * Healthy Futures, in daylight. The one stretch of the page with no branch,
 * no night and nothing moving behind the words: the subject is attention, so
 * the page stops asking for it. The branch is not even drawn from here until
 * the venture has passed.
 *
 * The words are the client's own.
 */
import { useRef } from "react";

import { gsap, ScrollTrigger, SplitText, useGSAP, ease } from "../motion/gsap";
import { displayReady, fitLines } from "../motion/fit";
import { DUR, SCRUB, STAGGER } from "../motion/tokens";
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
  const setCovered = useWatl((s) => s.setCovered);

  useGSAP(() => {
    const root = ref.current;
    if (!root) return;
    const title = root.querySelector<HTMLElement>(".futures__title")!;
    const lines = gsap.utils.toArray<HTMLElement>(".display", title);
    const fit = fitLines(lines, () => ({ width: title.clientWidth, height: window.innerHeight * 0.74 }));
    const draw = () => { fit.measure(); fit.set(0.75); };
    draw();
    displayReady().then(draw);
    window.addEventListener("resize", draw);
    const off = () => window.removeEventListener("resize", draw);

    ScrollTrigger.create({
      trigger: root,
      start: "top top",
      endTrigger: "#wattle-health",
      end: "bottom bottom",
      onToggle: ({ isActive }) => setCovered(isActive),
    });
    if (reduced) return off;

    gsap.from(lines, {
      yPercent: 112,
      duration: DUR.title,
      ease: ease("settle"),
      stagger: STAGGER.lines,
      scrollTrigger: { trigger: title, start: "top 72%", once: true },
    });
    /* The lead is read at the pace it is scrolled. */
    const split = new SplitText(root.querySelector(".futures__lead"), { type: "words" });
    gsap.from(split.words, {
      opacity: 0.16,
      stagger: STAGGER.lines,
      ease: "none",
      scrollTrigger: { trigger: ".futures__lead", start: "top 82%", end: "bottom 48%", scrub: SCRUB.section },
    });
    return () => {
      off();
      split.revert();
    };
  }, { scope: ref, dependencies: [reduced], revertOnUpdate: true });

  return (
    <section ref={ref} className="futures" id="healthy-futures" aria-labelledby="futures-title">
      <h2 className="futures__title" id="futures-title" aria-label="Healthy Futures">
        {["Healthy", "Futures"].map((line) => (
          <span key={line} className="futures__line" aria-hidden="true"><span className="display">{line}</span></span>
        ))}
      </h2>
      <p className="futures__lead">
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
