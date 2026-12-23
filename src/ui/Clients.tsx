/**
 * Clients. The work hangs behind the branch and changes with the scroll, or
 * with the name under the hand. The last sheet opens until it is the
 * ground the next section stands on.
 */
import { useRef } from "react";

import { gsap, ScrollTrigger, useGSAP, ease } from "../motion/gsap";
import { DUR, SCRUB } from "../motion/tokens";
import { useWatl } from "../state/store";
import { useSectionPose } from "./useSectionPose";

const CLIENTS = [
  { name: "Bay Health", href: "https://bayhealth.com.au/", note: "bayhealth.com.au", word: null },
  { name: "Healthy Futures", href: "#healthy-futures", note: "Digital wellbeing for young people", word: "safely" },
  { name: "ADHDme", href: "#adhdme", note: "Finding a clinician who gets you", word: "me" },
];

/** Where the last sheet starts opening, in section progress. */
const OPENS = 0.72;

export function Clients() {
  const ref = useRef<HTMLElement>(null);
  const wallRef = useRef<HTMLDivElement>(null);
  const choose = useRef<(index: number | null) => void>(() => {});
  const reduced = useWatl((s) => s.reduced);
  const finePointer = useWatl((s) => s.finePointer);
  useSectionPose(ref, "clients");

  useGSAP((_, contextSafe) => {
    const root = ref.current;
    const wall = wallRef.current;
    if (!root || !wall) return;
    const sheets = [...wall.children] as HTMLElement[];
    const rows = gsap.utils.toArray<HTMLElement>(".client", root);
    /* One frame shared by every sheet, as insets of the viewport. `open`
       pushes it out to the edges; `up[i]` is how far sheet i has risen. */
    const up = sheets.map((_, i) => ({ value: i === 0 ? 1 : 0 }));
    const last = { open: 0 };
    let scrolled = 0;
    let held: number | null = null;
    let shown = -1;

    const draw = () => {
      const { innerWidth: w, innerHeight: h } = window;
      const wide = w > h;
      const frame = wide ? [0.17, 0.03, 0.17, 0.5] : [0.13, 0.05, 0.47, 0.05];
      sheets.forEach((sheet, i) => {
        const give = i === sheets.length - 1 ? 1 - last.open : 1;
        const top = frame[0] * h * give;
        const bottom = frame[2] * h * give;
        const rise = (h - top - bottom) * (1 - up[i].value);
        sheet.style.clipPath = `inset(${(top + rise).toFixed(1)}px ${(frame[1] * w * give).toFixed(1)}px ${bottom.toFixed(1)}px ${(frame[3] * w * give).toFixed(1)}px)`;
        sheet.style.visibility = up[i].value > 0.001 ? "visible" : "hidden";
        const inside = sheet.firstElementChild as HTMLElement;
        inside.style.transform = `scale(${(1.14 - 0.14 * up[i].value).toFixed(4)})`;
        if (i === sheets.length - 1) inside.style.opacity = String(Math.max(0, 1 - last.open * 4));
      });
    };
    const show = contextSafe!(() => {
      const index = held ?? scrolled;
      if (index === shown) return;
      shown = index;
      rows.forEach((row, i) => { row.dataset.current = String(i === index); });
      up.forEach((sheet, i) => gsap.to(sheet, {
        value: i <= index ? 1 : 0,
        duration: reduced ? 0 : DUR.title,
        ease: ease("settle"),
        overwrite: true,
        onUpdate: draw,
        onComplete: draw,
      }));
    });
    choose.current = (index) => { held = index; show(); };
    show();
    draw();
    window.addEventListener("resize", draw);

    ScrollTrigger.create({
      trigger: root,
      start: "top 45%",
      end: "bottom top",
      onToggle: ({ isActive }) => { wall.dataset.hung = String(isActive); },
    });
    if (!reduced) {
      const list = root.querySelector(".clients__rows");
      gsap.timeline({
        defaults: { ease: "none" },
        scrollTrigger: {
          trigger: root,
          start: "top top",
          end: "bottom bottom",
          scrub: SCRUB.section,
          onUpdate: ({ progress }) => {
            const next = Math.min(CLIENTS.length - 1, Math.floor((progress / OPENS) * CLIENTS.length));
            if (next !== scrolled) held = null;
            scrolled = next;
            show();
          },
        },
      })
        .to(list, { autoAlpha: 0, y: -40, duration: 0.08 }, OPENS)
        .to(last, { open: 1, duration: 0.96 - OPENS, ease: ease("inOut"), onUpdate: draw }, OPENS)
        .to({}, { duration: 0.04 });
    }
    return () => window.removeEventListener("resize", draw);
  }, { scope: ref, dependencies: [reduced], revertOnUpdate: true });

  return (
    <>
      <div ref={wallRef} className="wall" data-hung="false" aria-hidden="true">
        {CLIENTS.map(({ name, word }) => (
          <div key={name} className="wall__sheet">
            {word
              ? <p className="wall__word display">{word}</p>
              : <img src="/assets/work-bay-health.webp" alt="" width="1920" height="1350" loading="lazy" decoding="async" />}
          </div>
        ))}
      </div>
      <section ref={ref} className="clients" id="clients" aria-label="Clients">
        <ul className="clients__rows">
          {CLIENTS.map((client, index) => (
            <li key={client.name} className="client" data-current={index === 0}>
              <a
                className="client__link"
                href={client.href}
                rel={client.href.startsWith("http") ? "noreferrer" : undefined}
                onPointerEnter={() => finePointer && choose.current(index)}
                onPointerLeave={() => finePointer && choose.current(null)}
                onFocus={() => choose.current(index)}
                onBlur={() => choose.current(null)}
              >
                <span className="client__name display">{client.name}</span>
                <span className="client__note">{client.note}</span>
              </a>
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}
