/**
 * ADHDme. The problem is felt before it is counted, and counted before
 * anything is offered.
 *
 * One frame is held while three sentences each do what they say: the good GP
 * gets further away, the walls close on the person being judged, trial and
 * error is crossed out and tried again. The walls stay shut for the evidence
 * and open again on the idea. After that the page scrolls normally and the
 * visitor meets three ways of saying hello.
 */
import { useRef } from "react";

import { gsap, useGSAP, ease } from "../motion/gsap";
import { displayReady, fitLines } from "../motion/fit";
import { createSpring } from "../motion/spring";
import { DUR, SCRUB, SPRING, STAGGER } from "../motion/tokens";
import { frameHeight, onResize } from "../motion/viewport";
import { useWatl } from "../state/store";
import { drawCalls } from "../type/calls";
import { fitCanvas } from "../type/outline";
import { Reels } from "./Reels";

const STUDY = "https://journals.sagepub.com/doi/abs/10.1177/10870547261421983";
const ALLIANCE = "https://doi.org/10.1037/pst0000172";
const ERRORS = 5;

/** Each part of the held frame, in its progress. */
const PART = {
  lost: [0, 0.15],
  judged: [0.15, 0.34],
  error: [0.35, 0.54],
  calls: [0.55, 0.77],
  room: [0.78, 0.9],
  open: [0.905, 0.955],
} as const;
const CALLS = [0.57, 0.64, 0.7] as const;

const clamp = (v: number) => Math.max(0, Math.min(1, v));
const within = (v: number, [from, to]: readonly [number, number]) => clamp((v - from) / (to - from));

export function Adhdme() {
  const ref = useRef<HTMLElement>(null);
  const reduced = useWatl((s) => s.reduced);
  const finePointer = useWatl((s) => s.finePointer);

  useGSAP(() => {
    const root = ref.current;
    if (!root) return;
    const get = <T extends HTMLElement>(selector: string) => root.querySelector<T>(selector)!;
    const all = (selector: string) => gsap.utils.toArray<HTMLElement>(selector, root);
    const frame = get(".adhdme__frame");
    const canvas = get<HTMLCanvasElement>(".adhdme__calls canvas");
    const parts = Object.fromEntries(all("[data-part]").map((part) => [part.dataset.part, part])) as Record<string, HTMLElement>;
    const walls = all(".adhdme__wall");
    const errors = all(".adhdme__try");
    const counts = all(".adhdme__count");
    const good = get(".adhdme__good");
    const settle = gsap.parseEase(ease("settle"));
    const inOut = gsap.parseEase(ease("inOut"));

    const block = (selector: string, height: number, above?: HTMLElement) => {
      const element = get(selector);
      return fitLines(gsap.utils.toArray<HTMLElement>(".display", element), () => ({
        width: element.clientWidth,
        /* A phone on its side, or a very small one, keeps room for the rest. */
        height: Math.min(
          frameHeight() * height * (frameHeight() < 620 ? 0.74 : 1),
          /* Set from the foot of the frame, it stops short of the line above. */
          above ? element.offsetTop + element.offsetHeight - (above.offsetTop + above.offsetHeight * 1.4) : Infinity,
        ),
      }));
    };
    const lost = block(".adhdme__lost", 0.7);
    const judged = block(".adhdme__judged", 0.78);
    const room = block(".adhdme__room-title", 0.5);
    const opened = block(".adhdme__open-title", 0.56);
    const tries = block(".adhdme__tries", 0.56, get(".adhdme__lead"));
    const fits = [lost, judged, room, opened, tries];

    let surface: ReturnType<typeof fitCanvas>;
    const state = { at: 0 };
    let shown = -2;
    const dodge = { near: 0, x: 0 };
    const draw = () => {
      const { at } = state;
      const { clientWidth: w, clientHeight: h } = frame;
      for (const [name, element] of Object.entries(parts)) {
        const [from, to] = PART[name as keyof typeof PART];
        const last = name === "open";
        element.dataset.on = String(at >= from && (last || at < to));
      }

      /* It is right there, and then it is not. */
      const away = inOut(within(at, [0.025, 0.135]));
      good.style.transform = `translate3d(${(dodge.x * (1 - away) * w).toFixed(1)}px, ${(away * h * -0.1).toFixed(1)}px, 0) scale(${((1 - away * 0.965) * (1 - dodge.near * 0.5)).toFixed(4)})`;

      /* The words have only the room the walls leave them. */
      const shut = inOut(within(at, [PART.judged[0] + 0.035, PART.judged[1]]));
      const free = inOut(within(at, PART.open));
      const gap = at < PART.open[0] ? 1 - shut : free;
      walls.forEach((wall, i) => { wall.style.transform = `translate3d(${((i ? 1 : -1) * gap * 101).toFixed(2)}%, 0, 0)`; });
      if (at >= PART.judged[0] && at < PART.judged[1]) judged.squeeze(Math.max(0.004, gap * 1.02 - 0.02));

      errors.forEach((row, i) => {
        const from = PART.error[0] + 0.012 + i * 0.024;
        const rise = settle(within(at, [from, from + 0.016]));
        const strike = inOut(within(at, [from + 0.014, from + 0.03]));
        row.style.setProperty("--rise", rise.toFixed(3));
        row.style.setProperty("--strike", strike.toFixed(3));
      });
      parts.error.style.setProperty("--quit", within(at, [0.488, 0.505]).toFixed(3));

      const fallen = [within(at, [PART.calls[0], CALLS[0]]), within(at, [CALLS[1] - 0.012, CALLS[1] + 0.03]), within(at, [CALLS[2] - 0.012, CALLS[2] + 0.03])];
      if (at >= PART.calls[0] && at < PART.calls[1]) drawCalls(surface, fallen);
      const count = CALLS.reduce((n, start, i) => (at >= start - 0.012 ? i : n), 0);
      if (count !== shown) {
        shown = count;
        counts.forEach((line, i) => { line.dataset.up = String(i === count); });
      }
      parts.room.style.setProperty("--rise", settle(within(at, [PART.room[0], PART.room[0] + 0.03])).toFixed(3));
      parts.room.style.setProperty("--more", within(at, [PART.room[0] + 0.03, PART.room[0] + 0.045]).toFixed(3));
      opened.set(settle(within(at, [0.915, 0.985])));
    };

    const measure = () => {
      surface = fitCanvas(canvas, 2);
      fits.forEach((fit) => { fit.measure(); fit.set(1); });
      if (reduced) drawCalls(surface, [1, 1, 1]);
      else draw();
    };
    measure();
    displayReady().then(measure);
    const off = onResize(measure);
    if (reduced) return off;

    gsap.to(state, {
      at: 1,
      ease: "none",
      onUpdate: draw,
      scrollTrigger: { trigger: get(".adhdme__hold"), start: "top top", end: "bottom bottom", scrub: SCRUB.section },
    });

    /* Reach for it and it backs away to the other side. */
    const near = createSpring(SPRING.drift, 0, (value) => { dodge.near = value; draw(); });
    const x = createSpring(SPRING.drift, 0, (value) => { dodge.x = value; draw(); });
    const reach = (event: PointerEvent) => {
      if (state.at > PART.lost[1]) return;
      const row = good.offsetParent!.getBoundingClientRect();
      const middle = row.top + good.offsetTop + good.offsetHeight / 2;
      const close = clamp(1.25 - Math.abs(middle - event.clientY) / (window.innerHeight * 0.3));
      near.set(close);
      x.set(event.clientX > window.innerWidth / 2 ? close * -0.36 : 0);
    };
    if (finePointer) window.addEventListener("pointermove", reach, { passive: true });

    /* Hidden parts can still be reached by keyboard, so go to them. */
    const onFocus = (event: FocusEvent) => {
      const name = (event.target as HTMLElement).closest<HTMLElement>("[data-part]")?.dataset.part;
      if (!name || parts[name].dataset.on === "true") return;
      const [from, to] = PART[name as keyof typeof PART];
      const hold = get(".adhdme__hold");
      window.scrollTo({ top: hold.offsetTop + root.offsetTop + (hold.offsetHeight - frame.offsetHeight) * (from + (to - from) * 0.8) });
    };
    frame.addEventListener("focusin", onFocus);

    gsap.from(all(".adhdme__stroke"), {
      scaleY: 0,
      duration: DUR.title,
      ease: ease("settle"),
      stagger: STAGGER.lines,
      scrollTrigger: { trigger: ".adhdme__rates", start: "top 78%", once: true },
    });
    return () => {
      off();
      x.stop();
      near.stop();
      window.removeEventListener("pointermove", reach);
      frame.removeEventListener("focusin", onFocus);
    };
  }, { scope: ref, dependencies: [reduced, finePointer], revertOnUpdate: true });

  const lines = (words: string[], extra = "") => words.map((line) => <span key={line} className={`display ${extra}`}>{line}</span>);
  return (
    <section ref={ref} className="adhdme" id="adhdme" aria-labelledby="adhdme-title">
      <div className="adhdme__hold">
        <div className="adhdme__frame">
          <h2 className="adhdme__name" id="adhdme-title">ADHDme</h2>

          <blockquote data-part="lost" className="adhdme__part" aria-label="I just can’t find a good GP.">
            <p className="adhdme__lost" aria-hidden="true">
              {lines(["I just", "can’t find a"])}
              <span className="adhdme__good">{lines(["good GP."])}</span>
            </p>
          </blockquote>

          <blockquote data-part="judged" className="adhdme__part" aria-label="Most of the time I feel judged, and I can’t express how I feel.">
            <p className="adhdme__judged" aria-hidden="true">{lines(["Most of the time", "I feel judged, and", "I can’t express", "how I feel."])}</p>
          </blockquote>

          <div data-part="open" className="adhdme__part adhdme__open">
            <h3 className="adhdme__open-title" aria-label="See who they are before you book.">
              {lines(["See who they are", "before you book."])}
            </h3>
            <p>ADHDme films clinicians, so you hear how they talk before you decide who to tell. The first are on the Gold Coast and in Sydney.</p>
          </div>

          <span className="adhdme__wall adhdme__wall--left" aria-hidden="true"><span className="adhdme__name">ADHDme</span></span>
          <span className="adhdme__wall adhdme__wall--right" aria-hidden="true" />

          <blockquote data-part="error" className="adhdme__part adhdme__dark" aria-label="Finding a doctor who just gets me takes too much trial and error. It’s not worth it.">
            <p className="adhdme__lead" aria-hidden="true">Finding a doctor who just gets me takes too much</p>
            <p className="adhdme__tries" aria-hidden="true">
              {Array.from({ length: ERRORS }, (_, i) => (
                <span key={i} className="adhdme__try"><span className="display">trial and error</span></span>
              ))}
            </p>
            <p className="adhdme__quit" aria-hidden="true">It’s not worth it.</p>
          </blockquote>

          <div data-part="calls" className="adhdme__part adhdme__dark adhdme__calls">
            <canvas aria-hidden="true" />
            <div className="adhdme__counts">
              <p className="adhdme__count display" data-up="true">Researchers rang 736 ADHD clinicians.</p>
              <p className="adhdme__count display" data-up="false">59% answered.</p>
              <p className="adhdme__count display" data-up="false">Fewer than a third could book an assessment.</p>
            </div>
            <p className="adhdme__source">
              The average wait for a psychiatrist was 16 weeks. <a href={STUDY}>Journal of Attention Disorders, 2026</a>
            </p>
          </div>

          <div data-part="room" className="adhdme__part adhdme__dark adhdme__room">
            <h3 className="adhdme__room-title" aria-label="Then you tell a stranger everything.">
              {lines(["Then you tell a", "stranger everything."])}
            </h3>
            <div className="adhdme__room-text">
              <p>A search shows you postcode, price and the next free slot. It can’t show you whether you’ll feel safe saying the hard part.</p>
              <p>
                Across <a href={ALLIANCE}>295 studies</a>, therapy tended to go better when patient and therapist had a stronger bond.
              </p>
            </div>
          </div>
        </div>
      </div>

      <Reels />

      <div className="adhdme__found">
        <h3 className="adhdme__found-title" aria-label="13 times the booking rate">
          <span className="display" aria-hidden="true">13×</span>
        </h3>
        <div className="adhdme__found-text">
          <p className="adhdme__found-lead">
            People who came to ADHDme through ChatGPT booked at 13 times the rate of people who came from Google or social media.
          </p>
          <p className="adhdme__why">ChatGPT can weigh what it already knows about you against every clinician’s profile. It’s an early sign that a personal match gets people to book.</p>
          <dl className="adhdme__rates">
            {([["Google and social media", 1], ["ChatGPT", 13]] as const).map(([label, rate]) => (
              <div key={label}>
                <dt>{label}</dt>
                <dd><span className="sr-only">{rate}</span>{Array.from({ length: rate }, (_, i) => <span key={i} className="adhdme__stroke" />)}</dd>
              </div>
            ))}
          </dl>
          <ul className="adhdme__findings">
            <li>The founders have spoken with all 90 clinicians, about an hour each, to learn what a bio leaves out.</li>
            <li>No clinician can pay to be shown first.</li>
            <li>Clinicians now write in, asking to join.</li>
          </ul>
          <p className="adhdme__foot">
            ADHDme’s own count to December 2026. People chose how they arrived, so the two groups may differ.
          </p>
          <a className="adhdme__visit" href="https://www.adhdme.au/">Visit ADHDme</a>
        </div>
      </div>
    </section>
  );
}
