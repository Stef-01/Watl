/**
 * The arrival. One pinned stretch of scroll and one scrubbed timeline.
 *
 * The type lives in a fixed layer behind the canvas, so the branch grows in
 * front of the letters. Three statements, each doing what it says:
 *   the headline grows, letter by letter, out of the ground;
 *   "Systems that grow into form" starts as a grid and finds its form;
 *   "Give power to your ideas" is dim until the current reaches it.
 *
 * Every band below is in pin progress `t`; the numbers are `HERO` in tokens.
 */
import { useRef } from "react";

import { gsap, ScrollTrigger, SplitText, useGSAP, ease } from "../motion/gsap";
import { displayReady, fitLines } from "../motion/fit";
import { DUR, HERO, POSES, SCRUB } from "../motion/tokens";
import { pose, scrub } from "../scene/scrub";
import { useWatl } from "../state/store";
import { Sprout } from "../type/sprout";

const HEADLINE = ["Technology", "design"];
const FORM = ["Systems that", "grow into form."];
const POWER = ["Give power", "to your ideas."];

/** Share of a wide frame the later statements keep to. */
const BESIDE_BRANCH = 0.6;
/** Where in their range those lines are set, between low and tall. */
const SET_AT = 0.7;

export function Arrival() {
  const typeRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const ref = useRef<HTMLElement>(null);
  const reduced = useWatl((s) => s.reduced);
  const finePointer = useWatl((s) => s.finePointer);
  const setHeroProgress = useWatl((s) => s.setHeroProgress);
  const setSection = useWatl((s) => s.setSection);

  useGSAP((_, contextSafe) => {
    const root = ref.current;
    const type = typeRef.current;
    const canvas = canvasRef.current;
    if (!root || !type || !canvas) return;
    const [form, power] = gsap.utils.toArray<HTMLElement>(".arrival-type__statement", type);
    const inset = () => parseFloat(getComputedStyle(type).left);
    const headline = new Sprout(canvas, HEADLINE, HERO.seedling);
    const fits = [form, power].map((statement) => fitLines(
      gsap.utils.toArray<HTMLElement>(".display", statement),
      () => ({
        width: type.clientWidth * (window.innerWidth < window.innerHeight ? 1 : BESIDE_BRANCH),
        height: window.innerHeight * 0.9,
      }),
    ));
    const measure = () => {
      headline.measure(inset());
      fits.forEach((fit) => { fit.measure(); fit.set(SET_AT); });
    };
    measure();

    if (reduced) {
      Object.assign(scrub, { growth: 1, bloom: 1, focus: 0, ...POSES.arrival });
      const still = () => { measure(); headline.still(); };
      headline.seeded = 1;
      headline.light = 0.62;
      still();
      window.addEventListener("resize", still);
      return () => window.removeEventListener("resize", still);
    }

    /* The letters keep their own time: they are stepped every frame the
       arrival is on screen, wherever the scroll happens to be. */
    let live = true;
    let lastX = 0;
    const tick = (time: number, delta: number) => {
      const showing = live && headline.exit < 1;
      canvas.style.visibility = showing ? "visible" : "hidden";
      if (showing) headline.step(time, Math.min(delta / 1000, 0.05));
    };
    const onPointer = (event: PointerEvent) => {
      headline.wind(event.clientX, gsap.utils.clamp(-0.5, 0.5, (event.clientX - lastX) * 0.02));
      lastX = event.clientX;
    };
    gsap.ticker.add(tick);
    if (finePointer) window.addEventListener("pointermove", onPointer, { passive: true });
    gsap.to(headline, { seeded: 1, duration: DUR.title * 1.6, ease: "none", delay: 0.1 });

    const splits = [form, power].map((statement) => new SplitText(statement.querySelectorAll(".display"), { type: "chars", charsClass: "char" }));
    const [formChars, powerChars] = splits.map((split) => split.chars as HTMLElement[]);

    /* The grid the letters of the second statement wait in, in reading order.
       Offsets are taken from where each letter will end up. */
    let cells: Array<{ x: number; y: number }> = [];
    const grid = () => {
      const columns = window.innerWidth < window.innerHeight ? 4 : 7;
      const rows = Math.ceil(formChars.length / columns);
      const pad = inset();
      gsap.set(formChars, { x: 0, y: 0, scale: 1 });
      const box = type.getBoundingClientRect();
      const width = (box.width * (columns === 4 ? 1 : BESIDE_BRANCH)) / columns;
      const height = (window.innerHeight - pad * 4) / rows;
      cells = formChars.map((char, i) => {
        const at = char.getBoundingClientRect();
        return {
          x: box.left + width * (i % columns) - at.left,
          y: pad * 3 + height * (Math.floor(i / columns) + 0.5) - (at.top + at.height / 2),
        };
      });
    };
    grid();

    const onResize = () => {
      measure();
      grid();
      ScrollTrigger.refresh();
    };
    window.addEventListener("resize", onResize);
    displayReady().then(contextSafe!(onResize));

    const portrait = window.innerWidth < 720;
    const pinVh = portrait ? HERO.pinVhMobile : HERO.pinVh;
    const timeline = gsap.timeline({
      defaults: { ease: "none" },
      onUpdate: () => {
        const t = timeline.time();
        form.style.visibility = t > HERO.formLine[0] && t < HERO.formExit + 0.07 ? "visible" : "hidden";
        power.style.visibility = t > HERO.powerLine[0] && t < HERO.powerLine[1] ? "visible" : "hidden";
      },
      scrollTrigger: {
        trigger: root,
        start: "top top",
        end: () => `+=${(window.innerHeight * pinVh) / 100}`,
        pin: true,
        pinSpacing: true,
        anticipatePin: 1,
        scrub: SCRUB.hero,
        invalidateOnRefresh: true,
        onUpdate: (self) => setHeroProgress(self.progress),
        onToggle: (self) => { live = self.isActive || self.progress === 0; },
        onEnter: () => setSection("arrival"),
        onEnterBack: () => setSection("arrival"),
        onLeave: () => {
          gsap.to(pose, { weight: 1, duration: DUR.camera, ease: ease("settle"), overwrite: "auto" });
        },
        onLeaveBack: () => {
          gsap.to(pose, { weight: 0, duration: DUR.camera, ease: ease("settle"), overwrite: "auto" });
        },
      },
    });

    /* The branch: growth across the first band, then the wave. Both are
       linear in t; the botanical curves live in the engine. immediateRender
       is off so creating the timeline does not stamp the pre-growth value
       over the arrival tween. */
    timeline.fromTo(scrub, { growth: HERO.preGrowth }, { growth: 1, duration: HERO.growthEnd, immediateRender: false }, 0);
    timeline.fromTo(scrub, { bloom: 0 }, { bloom: 1, duration: 1 }, 0);
    timeline.fromTo(
      scrub,
      { distance: POSES.load.distance },
      { distance: POSES.grown.distance, duration: HERO.growthEnd, ease: ease("inOut") },
      0,
    );
    /* The close-up act: in to the densest raceme, up and around. */
    const [closeIn, closeOut] = HERO.closeup;
    timeline.to(scrub, {
      distance: POSES.closeup.distance,
      azimuth: POSES.closeup.azimuth,
      elevation: POSES.closeup.elevation,
      offset: POSES.closeup.offset,
      focus: 1,
      bloomIntensity: POSES.closeup.bloomIntensity,
      duration: (closeOut - closeIn) * 0.55,
      ease: ease("inOut"),
    }, closeIn);
    const [settleIn, settleOut] = HERO.settle;
    timeline.to(scrub, {
      distance: POSES.arrival.distance,
      azimuth: POSES.arrival.azimuth,
      elevation: POSES.arrival.elevation,
      offset: POSES.arrival.offset,
      focus: 0,
      bloomIntensity: POSES.arrival.bloomIntensity,
      duration: settleOut - settleIn,
      ease: ease("inOut"),
    }, settleIn);

    /* The headline: light until the stems are up, then they outgrow the frame. */
    const [exitIn, exitOut] = HERO.headlineExit;
    timeline.to(headline, { light: 1, duration: HERO.headlineGrow }, 0);
    timeline.to(headline, { exit: 1, duration: exitOut - exitIn }, exitIn);

    /* A grid of parts, which stands for a moment, and then the sentence. */
    const [formIn, formSet] = HERO.formLine;
    const scattered = gsap.utils.shuffle(formChars.map((_, i) => i));
    gsap.set(formChars, { opacity: 0 });
    gsap.set(powerChars, { opacity: 0.13 });
    timeline.set(formChars, { x: (i) => cells[i].x, y: (i) => cells[i].y, scale: 0.36 }, formIn);
    timeline.to(formChars, { opacity: 1, duration: 0.012, stagger: 0.0015 }, formIn);
    formChars.forEach((char, i) => {
      timeline.fromTo(char, { x: () => cells[i].x, y: () => cells[i].y, scale: 0.36 }, {
        x: 0,
        y: 0,
        scale: 1,
        duration: (formSet - formIn) * 0.5,
        ease: ease("inOut"),
        immediateRender: false,
      }, formIn + (formSet - formIn) * (0.25 + 0.25 * (scattered[i] / formChars.length)));
    });
    timeline.to(formChars, { y: () => -window.innerHeight * 1.1, duration: 0.05, stagger: 0.0008, ease: ease("inOut") }, HERO.formExit);

    /* The current: each letter flares gold as it is reached, then holds. */
    const [powerIn, powerOut] = HERO.powerLine;
    timeline.to(powerChars, { opacity: 1, duration: 0.012, stagger: 0.0032 }, powerIn + 0.02);
    timeline.fromTo(powerChars, { color: "#ffd45c" }, { color: "#f2f0e8", duration: 0.03, stagger: 0.0032, immediateRender: false }, powerIn + 0.03);
    timeline.to(powerChars, { opacity: 0, duration: 0.008, stagger: 0.0012 }, powerOut - 0.042);

    ScrollTrigger.refresh();
    return () => {
      gsap.ticker.remove(tick);
      window.removeEventListener("pointermove", onPointer);
      window.removeEventListener("resize", onResize);
      splits.forEach((split) => split.revert());
    };
  }, { dependencies: [reduced, finePointer], revertOnUpdate: true });

  return (
    <>
      <div ref={typeRef} className="arrival-type">
        <canvas ref={canvasRef} className="arrival-type__headline" aria-hidden="true" />
        <h1 className="sr-only">{HEADLINE.join(" ")}</h1>
        {[FORM, POWER].map((lines) => (
          <p key={lines[0]} className="arrival-type__statement">
            <span className="sr-only">{lines.join(" ")}</span>
            {lines.map((line) => <span key={line} className="arrival-type__line" aria-hidden="true"><span className="display">{line}</span></span>)}
          </p>
        ))}
      </div>
      <section ref={ref} className="arrival" id="arrival" aria-label="WATL" />
    </>
  );
}
