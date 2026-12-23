/**
 * The fixed chrome. It is drawn in difference, so it stays legible over
 * night, daylight, blue and the flowers without a bar behind it. The ground
 * switch sits outside that blend: its swatches have to show true colour.
 */
import { useEffect, useRef } from "react";
import { useLenis } from "lenis/react";

import { gsap, useGSAP, ease } from "../motion/gsap";
import { DUR } from "../motion/tokens";
import { useWatl } from "../state/store";
import { GroundSwitch } from "./GroundSwitch";

const NAV = [
  { id: "practice", label: "Practice" },
  { id: "clients", label: "Clients" },
  { id: "contact", label: "Contact" },
] as const;

export function Chrome() {
  const ref = useRef<HTMLElement>(null);
  const orbiting = useWatl((s) => s.orbiting);
  const section = useWatl((s) => s.section);
  const reduced = useWatl((s) => s.reduced);
  const lenis = useLenis();

  useGSAP(() => {
    if (reduced) return;
    /* The header itself carries a CSS opacity transition, so the entrance
       belongs to its children. */
    gsap.from([".wordmark", ".chrome__link", ".ground-switch__toggle"], { opacity: 0, duration: DUR.reveal, ease: ease("out"), delay: 0.7 });
  }, { dependencies: [reduced], revertOnUpdate: true });

  /* Past the arrival, scrolling down puts the chrome away. The end of the
     page brings it back, because there is nowhere further to read. */
  useEffect(() => {
    let last = window.scrollY;
    const onScroll = () => {
      const y = window.scrollY;
      if (Math.abs(y - last) < 6) return;
      const practice = document.getElementById("practice")?.getBoundingClientRect().top ?? 0;
      const ending = y > document.documentElement.scrollHeight - window.innerHeight * 1.6;
      ref.current!.dataset.away = String(y > last && practice < 0 && !ending);
      last = y;
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  /* Section links travel on the same smoothed scroll the wheel uses, on the
     heavy settle curve, so a click reads as the page moving rather than a
     jump. Reduced motion, or no Lenis, is an instant move. */
  const onNav = (event: React.MouseEvent<HTMLAnchorElement>, id: string) => {
    const target = document.getElementById(id);
    if (!target) return;
    event.preventDefault();
    const box = target.getBoundingClientRect();
    /* Contact is a stretch of scroll that ends in focus; go to its end. */
    const top = window.scrollY + (id === "contact" ? box.bottom - window.innerHeight : box.top);
    if (reduced || !lenis) {
      window.scrollTo({ top, behavior: "auto" });
      return;
    }
    const curve = gsap.parseEase(ease("settle"));
    lenis.scrollTo(top, { duration: DUR.camera, easing: (t: number) => curve(t) });
  };

  return (
    <>
      <header ref={ref} className="chrome interface-layer" data-orbiting={orbiting ? "true" : "false"}>
        <a className="wordmark display" href="#main" aria-label="WATL, back to the top" onClick={(event) => onNav(event, "main")}>
          WATL
        </a>
        <nav className="chrome__nav" aria-label="Sections">
          {NAV.map((item) => (
            <a
              key={item.id}
              className="chrome__link"
              href={`#${item.id}`}
              aria-current={section === item.id ? "true" : undefined}
              onClick={(event) => onNav(event, item.id)}
            >
              {item.label}
            </a>
          ))}
        </nav>
      </header>
      <GroundSwitch />
    </>
  );
}
