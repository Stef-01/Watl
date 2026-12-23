/**
 * The arrival. One pinned stretch of scroll and one scrubbed timeline.
 *
 * The type lives in a fixed layer behind the canvas, so the branch grows in
 * front of the letters. The headline starts as a low line along the ground
 * and is drawn upward by the same scroll that raises the shoot. Each later
 * statement takes the whole frame in turn.
 *
 * Every band below is in pin progress `t`; the numbers are `HERO` in tokens.
 */
import { useRef } from "react";

import { gsap, ScrollTrigger, useGSAP, ease } from "../motion/gsap";
import { displayReady, fitLines } from "../motion/fit";
import { DUR, HERO, MOTION_BLUR, POSES, SCRUB } from "../motion/tokens";
import { pose, scrub } from "../scene/scrub";
import { useWatl } from "../state/store";
import { smear } from "./Smear";

const STATEMENTS = [
  { key: "headline", lines: ["Technology", "design"] },
  { key: "bloom", lines: ["Systems that", "grow into form."] },
  { key: "slogan", lines: ["Give power", "to your ideas."] },
];

/** Share of a wide frame the later statements keep to. */
const BESIDE_BRANCH = 0.6;

export function Arrival() {
  const typeRef = useRef<HTMLDivElement>(null);
  const ref = useRef<HTMLElement>(null);
  const reduced = useWatl((s) => s.reduced);
  const setHeroProgress = useWatl((s) => s.setHeroProgress);
  const setSection = useWatl((s) => s.setSection);

  useGSAP((_, contextSafe) => {
    const root = ref.current;
    const type = typeRef.current;
    if (!root || !type) return;
    const statements = [...type.children] as HTMLElement[];
    const [headline, bloom, slogan] = statements;
    /* The headline takes the full measure. Once there are flowers, a wide
       frame gives them the right-hand side. */
    const fits = statements.map((statement) => fitLines([...statement.children] as HTMLElement[], () => ({
      width: type.clientWidth * (statement === headline || window.innerWidth < window.innerHeight ? 1 : BESIDE_BRANCH),
      height: window.innerHeight * 0.9,
    })));
    const grow = { headline: 0, bloom: 0.5, slogan: 0.4 };
    const draw = () => {
      fits[0].set(grow.headline);
      fits[1].set(grow.bloom);
      fits[2].set(grow.slogan);
    };
    const remeasure = () => {
      fits.forEach((fit) => fit.measure());
      draw();
    };
    remeasure();
    window.addEventListener("resize", remeasure);
    const off = () => window.removeEventListener("resize", remeasure);

    if (reduced) {
      Object.assign(scrub, { growth: 1, bloom: 1, focus: 0, bokeh: 0, ...POSES.arrival });
      grow.headline = 0.35;
      displayReady().then(remeasure);
      gsap.set(headline, { autoAlpha: 1 });
      gsap.set([bloom, slogan], { autoAlpha: 0 });
      return off;
    }

    /* First paint: the line opens out of its own bud along the ground. */
    gsap.set(statements, { autoAlpha: 0 });
    displayReady().then(contextSafe!(() => {
      remeasure();
      /* Clipped only while it rises, or the descender loses its foot. */
      gsap.set(headline, { autoAlpha: 1, clipPath: "inset(-20% -5% -16% -5%)" });
      gsap.fromTo(headline.children, { yPercent: 135 }, {
        yPercent: 0,
        duration: DUR.title * 1.4,
        ease: ease("settle"),
        stagger: 0.09,
        delay: 0.15,
        onComplete: () => gsap.set(headline, { clearProps: "clipPath" }),
      });
    }));

    const portrait = window.innerWidth < 720;
    const pinVh = portrait ? HERO.pinVhMobile : HERO.pinVh;
    const timeline = gsap.timeline({
      defaults: { ease: "none" },
      onUpdate: draw,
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
    /* The close-up act: in to the densest raceme, up and around, with depth
       of field rising and falling inside it. */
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
    const [dofIn, dofFull] = HERO.dof;
    timeline.to(scrub, { bokeh: 1, duration: dofFull - dofIn, ease: ease("inOut") }, dofIn);
    const [settleIn, settleOut] = HERO.settle;
    timeline.to(scrub, {
      distance: POSES.arrival.distance,
      azimuth: POSES.arrival.azimuth,
      elevation: POSES.arrival.elevation,
      offset: POSES.arrival.offset,
      focus: 0,
      bokeh: 0,
      bloomIntensity: POSES.arrival.bloomIntensity,
      duration: settleOut - settleIn,
      ease: ease("inOut"),
    }, settleIn);

    /* The type. A statement leaves the way it grew, upward, too fast to read;
       the next is already standing when the smear clears. */
    const leave = (element: HTMLElement, at: number, span: number) => {
      timeline.to(smear, { arrival: MOTION_BLUR.smearMax, duration: span, ease: ease("inOut") }, at);
      timeline.to(element, { yPercent: -34, autoAlpha: 0, duration: span, ease: ease("inOut") }, at);
      timeline.set(smear, { arrival: 0 }, at + span);
    };
    const arrive = (element: HTMLElement, at: number, span: number) => {
      timeline.fromTo(element, { yPercent: 30, autoAlpha: 0 }, { yPercent: 0, autoAlpha: 1, duration: span, ease: ease("settle"), immediateRender: false }, at);
      timeline.fromTo(smear, { arrival: MOTION_BLUR.smearMax }, { arrival: 0, duration: span, ease: ease("out"), immediateRender: false }, at);
    };
    const [exitIn, exitOut] = HERO.headlineExit;
    timeline.to(grow, { headline: 1, duration: HERO.headlineGrow, ease: ease("inOut") }, 0);
    leave(headline, exitIn, exitOut - exitIn);
    const [bloomIn, bloomOut] = HERO.bloomLine;
    arrive(bloom, bloomIn, bloomOut - bloomIn);
    timeline.to(grow, { bloom: 0.85, duration: HERO.bloomExit - bloomIn }, bloomIn);
    leave(bloom, HERO.bloomExit, 0.07);
    const [sloganIn, sloganOut] = HERO.sloganLine;
    arrive(slogan, sloganIn, 0.06);
    timeline.to(grow, { slogan: 0.8, duration: sloganOut - sloganIn }, sloganIn);
    leave(slogan, sloganOut - 0.05, 0.05);

    ScrollTrigger.refresh();
    return off;
  }, { dependencies: [reduced], revertOnUpdate: true });

  return (
    <>
      <div ref={typeRef} className="arrival-type smears">
        {STATEMENTS.map(({ key, lines }) => {
          const Tag = key === "headline" ? "h1" : "p";
          return (
            <Tag key={key} className="arrival-type__statement" aria-label={lines.join(" ")}>
              {lines.map((line) => <span key={line} className="display" aria-hidden="true">{line}</span>)}
            </Tag>
          );
        })}
      </div>
      <section ref={ref} className="arrival" id="arrival" aria-label="WATL" />
    </>
  );
}
