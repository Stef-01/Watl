/**
 * The finale is a rack focus. The camera has gone in close to the open
 * flowers; as the visitor scrolls, focus leaves them and lands on the words.
 * It is the only blur on the page, which is why it means something. The full
 * stop is a bud until then, and opens. Once the branch is soft the canvas
 * stops drawing.
 */
import { useEffect, useRef, useState } from "react";

import { gsap, ScrollTrigger, useGSAP, ease } from "../motion/gsap";
import { displayReady, fitLines } from "../motion/fit";
import { DUR, FINALE, SCRUB } from "../motion/tokens";
import { frameHeight, onResize } from "../motion/viewport";
import { useWatl } from "../state/store";
import { drawBlossom } from "../type/blossom";
import { fitCanvas } from "../type/outline";
import { useSectionPose } from "./useSectionPose";

/** How soft the branch is when it stops being drawn. */
const HOLD = 0.3;
const EMAIL = "info@adhdme.au";
const WIDE = ["Help your business", "bloom"];
const TALL = ["Help your", "business", "bloom"];

export function Contact() {
  const ref = useRef<HTMLElement>(null);
  const reduced = useWatl((s) => s.reduced);
  const setCovered = useWatl((s) => s.setCovered);
  const [copied, setCopied] = useState(false);
  useSectionPose(ref, "contact");

  useEffect(() => {
    if (!copied) return undefined;
    const timer = window.setTimeout(() => setCopied(false), 2000);
    return () => window.clearTimeout(timer);
  }, [copied]);

  useGSAP(() => {
    const root = ref.current;
    const stage = document.getElementById("wattle-stage");
    if (!root || !stage) return;
    const media = gsap.matchMedia();
    const state = { focus: 0, flower: 0 };

    media.add({ tall: "(max-aspect-ratio: 1/1)", wide: "(min-aspect-ratio: 1/1)" }, ({ conditions }) => {
      const set = root.querySelector<HTMLElement>(conditions?.tall ? ".contact__title--tall" : ".contact__title--wide")!;
      const lines = [...set.children] as HTMLElement[];
      const frame = root.querySelector<HTMLElement>(".contact__frame")!;
      const foot = root.querySelector<HTMLElement>(".contact__foot")!;
      const fit = fitLines(lines, () => {
        /* The words are as tall as they like, once the foot has its room. */
        const { paddingTop, paddingBottom, rowGap } = getComputedStyle(frame);
        const left = frame.clientHeight - foot.offsetHeight - parseFloat(paddingTop) - parseFloat(paddingBottom) - parseFloat(rowGap);
        return { width: set.clientWidth, height: Math.min(left * 0.95, frameHeight() * (conditions?.tall ? 0.62 : 0.7)) };
      });
      const stop = set.querySelector("canvas")!;
      let flower: ReturnType<typeof fitCanvas>;
      let still: gsap.core.Tween | null = null;
      const draw = () => {
        const { focus } = state;
        stage.style.setProperty("--defocus", focus.toFixed(3));
        stage.classList.toggle("is-defocused", focus > 0.002);
        root.style.setProperty("--resolve", focus.toFixed(3));
        foot.style.pointerEvents = focus > 0.99 ? "" : "none";
        flower.context.clearRect(0, 0, flower.width, flower.height);
        drawBlossom(flower.context, flower.width / 2, flower.height / 2, flower.width * 0.12, state.flower, state.flower * 0.6);
        /* Let the camera land before the picture is held. By then it is soft
           enough that nobody can see the leaves stop moving. */
        if (focus > HOLD) still ??= gsap.delayedCall(reduced ? 0 : DUR.camera, () => setCovered(true));
        else if (still) {
          still.kill();
          still = null;
          setCovered(false);
        }
      };
      const remeasure = () => { fit.measure(); fit.set(0.9); flower = fitCanvas(stop, 2); draw(); };
      remeasure();
      displayReady().then(remeasure);
      const unlisten = onResize(remeasure);
      const off = () => {
        unlisten();
        stage.classList.remove("is-defocused");
        if (still) setCovered(false);
        still?.kill();
      };

      if (reduced) {
        state.flower = 1;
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
        .to(state, { flower: 1, duration: 0.3, ease: ease("lift") }, FINALE.to - 0.08)
        .fromTo(foot, { opacity: 0 }, { opacity: 1, duration: 0.14 }, FINALE.to + 0.04)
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
            <span key={shape} className={`contact__title--${shape}`} aria-hidden="true">
              {lines.map((line, i) => (
                <span key={line} className="display">
                  {line}
                  {i === lines.length - 1 && <canvas className="contact__stop" />}
                </span>
              ))}
            </span>
          ))}
        </h2>
        {/* Not yet visible, the links can still be reached by keyboard, so go to them. */}
        <footer
          className="contact__foot"
          onFocus={({ target }) => {
            if (target.matches(":focus-visible")) window.scrollTo({ top: document.documentElement.scrollHeight });
          }}
        >
          <p>Tell us what you’re making and who it’s for.</p>
          <p className="contact__links">
            <a href={`mailto:${EMAIL}?subject=Help%20my%20business%20bloom`}>{EMAIL}</a>
            <button type="button" className="contact__copy" aria-live="polite" onClick={() => navigator.clipboard.writeText(EMAIL).then(() => setCopied(true), () => {})}>
              <span aria-hidden={copied}>Copy address</span>
              <span aria-hidden={!copied}>Copied</span>
            </button>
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
