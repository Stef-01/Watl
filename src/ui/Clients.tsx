/**
 * Clients. A name opens to the width of the column under the hand, and the
 * branch's selection light warms: the page answers with light and with type
 * rather than with chrome.
 */
import { useRef } from "react";

import { gsap, ease } from "../motion/gsap";
import { SELECTION_LIGHT } from "../motion/tokens";
import { engineHandle } from "../scene/engineContext";
import { useWatl } from "../state/store";
import { spread } from "./Practice";
import { useGrow } from "./useGrow";
import { useSectionPose } from "./useSectionPose";

const CLIENTS = [
  { name: "Bay Health", href: "https://bayhealth.com.au/", note: "bayhealth.com.au" },
  { name: "ADHDme", href: "https://www.adhdme.au/", note: "adhdme.au" },
  { name: "Healthy Futures", href: "#healthy-futures", note: "Digital wellbeing for young people" },
];

export function Clients() {
  const ref = useRef<HTMLElement>(null);
  const reduced = useWatl((s) => s.reduced);
  const finePointer = useWatl((s) => s.finePointer);
  useSectionPose(ref, "clients");
  useGrow(ref, ".client__name");

  const warm = (link: HTMLElement, on: boolean) => {
    const row = link.parentElement!;
    row.dataset.hovered = String(on);
    row.parentElement!.dataset.hovered = String(on);
    if (finePointer) spread(link.querySelector<HTMLElement>(".client__name")!, on, reduced);
    const engine = engineHandle.current;
    if (!engine) return;
    /* Light the canopy from its densest raceme; the row is the reason, the
       branch is the answer. */
    if (on) engine.selectionLight.position.copy(engine.focusTarget);
    gsap.to(engine.selectionLight, {
      intensity: on ? SELECTION_LIGHT.intensity : 0,
      duration: reduced ? 0 : SELECTION_LIGHT.duration,
      ease: ease("out"),
      overwrite: "auto",
    });
  };

  return (
    <section ref={ref} className="clients section" id="clients" aria-label="Clients">
      <ul className="clients__rows">
        {CLIENTS.map((client) => (
          <li key={client.name} className="client">
            <a
              className="client__link"
              href={client.href}
              rel={client.href.startsWith("http") ? "noreferrer" : undefined}
              onPointerEnter={(event) => warm(event.currentTarget, true)}
              onPointerLeave={(event) => warm(event.currentTarget, false)}
              onFocus={(event) => warm(event.currentTarget, true)}
              onBlur={(event) => warm(event.currentTarget, false)}
            >
              <span className="client__name display">{client.name}</span>
              <span className="client__note">{client.note}</span>
            </a>
          </li>
        ))}
      </ul>
    </section>
  );
}
