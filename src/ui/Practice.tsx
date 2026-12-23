/**
 * The practice. Three lines at rest in a narrow cut; the one under the hand
 * opens until it spans the column, and the branch turns to face it.
 */
import { useRef } from "react";

import { gsap, ease } from "../motion/gsap";
import { stretchToSpan } from "../motion/fit";
import { DUR, POSES, PRACTICE_AZIMUTHS, PRACTICE_HOVER_DURATION, WIDTH } from "../motion/tokens";
import { pose } from "../scene/scrub";
import { useWatl } from "../state/store";
import { useGrow } from "./useGrow";
import { useSectionPose } from "./useSectionPose";

const ROWS = [
  {
    title: ["Digital products"],
    copy: "Products built end to end: the strategy, the interface, and the engineering underneath it.",
  },
  {
    title: ["Social media", "marketing strategy"],
    copy: "Strategy, content systems and campaigns that give a brand one voice across every platform.",
  },
  {
    title: ["Product design"],
    copy: "Research, interface and design systems, shaped with weight and restraint and shipped from the browser.",
  },
];

/** Opens one line to the full measure, or returns it to rest. */
export function spread(title: HTMLElement, open: boolean, reduced: boolean) {
  const column = title.parentElement!.clientWidth;
  const target = open ? stretchToSpan(title, column) : WIDTH.rest;
  gsap.to(title, { "--w": target, duration: reduced ? 0 : DUR.reveal, ease: ease("settle"), overwrite: "auto" });
}

export function Practice() {
  const ref = useRef<HTMLElement>(null);
  const finePointer = useWatl((s) => s.finePointer);
  const reduced = useWatl((s) => s.reduced);
  useSectionPose(ref, "practice");
  useGrow(ref, ".practice__title .display");

  const face = (row: HTMLElement, index: number, open: boolean) => {
    if (!finePointer) return;
    row.parentElement!.dataset.hovered = String(open);
    row.dataset.hovered = String(open);
    row.querySelectorAll<HTMLElement>(".practice__title .display").forEach((line) => spread(line, open, reduced));
    if (reduced) return;
    gsap.to(pose, {
      azimuthNudge: open ? PRACTICE_AZIMUTHS[index] - POSES.practice.azimuth : 0,
      duration: PRACTICE_HOVER_DURATION,
      ease: ease("settle"),
      overwrite: "auto",
    });
  };

  return (
    <section ref={ref} className="practice section" id="practice" aria-label="Practice">
      <ul className="practice__rows">
        {ROWS.map((row, index) => (
          <li
            key={row.title[0]}
            className="practice__row"
            onPointerEnter={(event) => face(event.currentTarget, index, true)}
            onPointerLeave={(event) => face(event.currentTarget, index, false)}
          >
            <h2 className="practice__title" aria-label={row.title.join(" ")}>
              {row.title.map((line) => <span key={line} className="display" aria-hidden="true">{line}</span>)}
            </h2>
            <p className="practice__copy">{row.copy}</p>
          </li>
        ))}
      </ul>
    </section>
  );
}
