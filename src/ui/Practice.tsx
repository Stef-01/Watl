/**
 * The practice. Three disciplines on one ribbon that twines round the branch;
 * scrolling turns the ribbon and the branch together, and whichever phrase is
 * facing the reader has its description beside it.
 */
import { useRef } from "react";

import { gsap, useGSAP } from "../motion/gsap";
import { createSpring } from "../motion/spring";
import { PRACTICE_TURN, SCRUB, SPRING } from "../motion/tokens";
import { pose } from "../scene/scrub";
import { onResize } from "../motion/viewport";
import { useWatl } from "../state/store";
import { Vine } from "../type/vine";
import { useSectionPose } from "./useSectionPose";

const ROWS = [
  {
    title: "Digital products",
    copy: "Websites and apps, planned, designed and coded by the same people.",
  },
  {
    title: "Social media marketing strategy",
    copy: "What to say, where and how often, so your brand sounds like itself on every platform.",
  },
  {
    title: "Product design",
    copy: "We watch people use it, then redraw it until nothing needs explaining.",
  },
];

/** Scroll given to entering and leaving, in phrases either side. */
const LEAD = 0.75;

export function Practice() {
  const ref = useRef<HTMLElement>(null);
  const backRef = useRef<HTMLCanvasElement>(null);
  const frontRef = useRef<HTMLCanvasElement>(null);
  const reduced = useWatl((s) => s.reduced);
  const finePointer = useWatl((s) => s.finePointer);
  useSectionPose(ref, "practice");

  useGSAP(() => {
    const root = ref.current;
    if (!root || reduced || !backRef.current || !frontRef.current) return;
    const vine = new Vine([backRef.current, frontRef.current], ROWS.map((row) => row.title));
    const rows = gsap.utils.toArray<HTMLElement>(".practice__row", root);
    const turn = { at: -LEAD };
    let active = false;
    let shown = -2;
    const draw = () => {
      vine.at = turn.at;
      vine.draw();
      /* The branch turns with the words, and is square on again at either end,
         where the next section takes it. */
      const inside = gsap.utils.clamp(0, 1, Math.min(turn.at + LEAD, ROWS.length - 1 + LEAD - turn.at) / LEAD);
      pose.azimuthNudge = inside * (turn.at - 1) * -PRACTICE_TURN;
      const facing = Math.abs(turn.at - Math.round(turn.at)) < 0.36 ? Math.round(turn.at) : -1;
      if (facing === shown) return;
      shown = facing;
      rows.forEach((row, index) => { row.dataset.facing = String(index === facing); });
    };
    const tilt = createSpring(SPRING.drift, vine.tilt, (value) => { vine.tilt = value; if (active) draw(); });
    const measure = () => { vine.measure(); if (active) draw(); };
    measure();
    const off = onResize(measure);
    const onPointer = (event: PointerEvent) => {
      if (active) tilt.set(0.16 + (event.clientY / window.innerHeight - 0.5) * 0.24);
    };
    if (finePointer) window.addEventListener("pointermove", onPointer, { passive: true });

    gsap.to(turn, {
      at: ROWS.length - 1 + LEAD,
      ease: "none",
      onUpdate: () => { if (active) draw(); },
      scrollTrigger: {
        trigger: root,
        start: "top 70%",
        end: "bottom 30%",
        scrub: SCRUB.section,
        onToggle: (self) => {
          active = self.isActive;
          if (active) draw();
          else vine.clear();
        },
      },
    });
    return () => {
      tilt.stop();
      off();
      window.removeEventListener("pointermove", onPointer);
    };
  }, { scope: ref, dependencies: [reduced, finePointer], revertOnUpdate: true });

  return (
    <>
      <canvas ref={backRef} className="vine vine--back" aria-hidden="true" />
      <canvas ref={frontRef} className="vine vine--front" aria-hidden="true" />
      <section ref={ref} className="practice" id="practice" aria-label="Practice">
        <ul className="practice__rows">
          {ROWS.map((row) => (
            <li key={row.title} className="practice__row">
              <h2 className="practice__title display">{row.title}</h2>
              <p className="practice__copy">{row.copy}</p>
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}
