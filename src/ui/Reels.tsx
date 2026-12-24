/**
 * Three clinicians say hello. The information is the same each time; the
 * manner is not, and the type carries it: one is cut hard and set tall, one
 * is wide and slow, one cannot keep still. Each plays once and then rests
 * with its whole line readable. Choosing takes seconds, which is the point.
 */
import { useEffect, useRef, useState } from "react";

import { gsap, ScrollTrigger, useGSAP, ease } from "../motion/gsap";
import { displayReady } from "../motion/fit";
import { DUR } from "../motion/tokens";
import { useWatl } from "../state/store";

const REELS = [
  {
    id: "straight",
    choose: "Tell the straight one",
    words: "Right. Forty minutes. What’s not working? We’ll leave with a plan.",
    beats: ["Right.", "Forty", "minutes.", "What’s", "not", "working?", "We’ll", "leave", "with a", "plan."],
    beat: 0.4,
  },
  {
    id: "gentle",
    choose: "Tell the gentle one",
    words: "Take your time. Start anywhere. There’s no wrong order.",
    beats: ["Take", "your time.", "Start", "anywhere.", "There’s no", "wrong", "order."],
    beat: 0.85,
  },
  {
    id: "candid",
    choose: "Tell the candid one",
    words: "I lost my keys twice today. I have ADHD too. How’s your week?",
    beats: ["I lost", "my keys", "twice", "today.", "I have", "ADHD", "too.", "How’s", "your", "week?"],
    beat: 0.52,
  },
] as const;

export function Reels() {
  const ref = useRef<HTMLDivElement>(null);
  const play = useRef<(index: number) => void>(() => {});
  const begun = useRef(0);
  const [picked, setPicked] = useState<{ index: number; seconds: number } | null>(null);
  const reduced = useWatl((s) => s.reduced);
  const finePointer = useWatl((s) => s.finePointer);

  useGSAP((_, contextSafe) => {
    const root = ref.current;
    if (!root) return;
    ScrollTrigger.create({ trigger: root, start: "top 55%", once: true, onEnter: () => { begun.current ||= performance.now(); } });
    if (reduced) return;
    const cards = gsap.utils.toArray<HTMLElement>(".reel__screen", root);
    const wide = window.matchMedia("(min-width: 861px)");
    let running: gsap.core.Timeline | null = null;

    /* Every beat fills the screen it is on, whatever its length. */
    const fit = () => cards.forEach((card) => {
      const room = card.clientWidth * 0.86;
      card.querySelectorAll<HTMLElement>(".reel__beat").forEach((beat) => {
        beat.style.fontSize = "100px";
        beat.style.fontSize = `${((room / beat.offsetWidth) * 100).toFixed(1)}px`;
      });
    });
    fit();
    displayReady().then(fit);
    window.addEventListener("resize", fit);

    const start = (index: number, onward: boolean) => {
      running?.progress(1, true).kill();
      cards.forEach((other) => { other.dataset.playing = "false"; });
      const card = cards[index];
      const { id, beat } = REELS[index];
      const beats = card.querySelectorAll<HTMLElement>(".reel__beat");
      card.dataset.playing = "true";
      running = gsap.timeline({
        onComplete: () => {
          card.dataset.playing = "false";
          if (onward && wide.matches && index < cards.length - 1) start(index + 1, true);
        },
      });
      running.fromTo(card.querySelector(".reel__time"), { scaleX: 0 }, { scaleX: 1, duration: beats.length * beat + 0.5, ease: "none" }, 0);
      beats.forEach((word, i) => {
        const at = i * beat;
        running!.set(word, { visibility: "visible" }, at);
        if (id === "gentle") running!.fromTo(word, { opacity: 0, yPercent: 16 }, { opacity: 1, yPercent: 0, duration: DUR.reveal, ease: ease("settle") }, at);
        if (id === "candid") running!.fromTo(word, { rotation: i % 2 ? 9 : -8, scale: 0.72 }, { rotation: i % 2 ? -3 : 3, scale: 1, duration: DUR.ui * 1.6, ease: ease("lift") }, at);
        running!.set(word, { visibility: "hidden" }, at + beat + (i === beats.length - 1 ? 0.5 : 0));
      });
    };
    play.current = contextSafe!((index: number) => start(index, false));

    ScrollTrigger.create({ trigger: ".reels__row", start: "top 62%", once: true, onEnter: contextSafe!(() => start(0, true)) });
    /* On a phone the reel in front is the one that plays. */
    const seen = new Set<number>([0]);
    const watch = new IntersectionObserver((entries) => entries.forEach(({ isIntersecting, target }) => {
      const index = cards.indexOf(target as HTMLElement);
      if (!isIntersecting || wide.matches || seen.has(index)) return;
      seen.add(index);
      play.current(index);
    }), { threshold: 0.8 });
    cards.forEach((card) => watch.observe(card));
    return () => {
      watch.disconnect();
      window.removeEventListener("resize", fit);
      cards.forEach((card) => { card.dataset.playing = "false"; });
    };
  }, { scope: ref, dependencies: [reduced], revertOnUpdate: true });

  /* The answer replaces the question above the row, so bring it into view on
     a phone, where the row may have pushed it off. */
  const said = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (picked && said.current && said.current.getBoundingClientRect().top < 0) said.current.scrollIntoView({ block: "center" });
  }, [picked]);

  const pick = (index: number) => {
    const seconds = begun.current ? Math.max(1, Math.round((performance.now() - begun.current) / 1000)) : 0;
    setPicked((was) => ({ index, seconds: was?.seconds ?? seconds }));
    play.current(index);
  };
  const quick = picked && picked.seconds > 0 && picked.seconds < 100;

  return (
    <div ref={ref} className="reels" data-picked={picked ? "true" : "false"}>
      <div ref={said} className="reels__said" aria-live="polite">
        {picked ? (
          <>
            <h3 key="answer" className="reels__title">{quick ? `You knew in ${picked.seconds} second${picked.seconds === 1 ? "" : "s"}.` : "You knew."}</h3>
            <p key="why">One person wants it straight. Another needs time. Neither is wrong, and a postcode search can’t tell you which one you are.</p>
          </>
        ) : (
          <>
            <h3 key="question" className="reels__title">Who would you tell?</h3>
            <p key="what">The first minute of an appointment, three ways.</p>
          </>
        )}
      </div>
      <ul className="reels__row">
        {REELS.map(({ id, words, beats, choose }, index) => (
          <li key={id} className={`reel reel--${id}`} data-chosen={picked?.index === index}>
            <div className="reel__screen" data-playing="false" onPointerEnter={() => finePointer && play.current(index)} onClick={() => play.current(index)}>
              <p className="reel__words">{words}</p>
              <span className="reel__beats" aria-hidden="true">
                {beats.map((beat, i) => <span key={i} className="reel__beat">{beat}</span>)}
              </span>
              <span className="reel__time" aria-hidden="true" />
            </div>
            <button type="button" className="reel__choose" aria-pressed={picked?.index === index} onClick={() => pick(index)}>{choose}</button>
          </li>
        ))}
      </ul>
      <p className="reels__note">Written examples. On ADHDme, the clinicians speak for themselves.</p>
    </div>
  );
}
