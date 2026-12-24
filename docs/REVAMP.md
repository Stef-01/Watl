# WATL revamp — R3F + drei + postprocessing + GSAP ScrollTrigger + Lenis

This document is the art-direction and motion contract for the rebuild. Every
number here is the number in the code; when a value is retuned by eye it is
changed here first, then in `src/motion/tokens.ts`.

## 1. What is being kept, what is being replaced

| Kept (the bespoke asset) | Replaced |
| --- | --- |
| The seeded L-system Golden Wattle branch (`wattle-lsystem.js`, `tree-growth.js`, `bloom-motion.js`, `flower-scale.js`) and every geometry, material, shader, and typed-array upload path from `script.js` | Vanilla renderer, `OrbitControls`, hand-rolled rAF loop → React Three Fiber |
| The eight-act 2.7 s bloom morph, the 72 % bud threshold, the 8.4 s growth curves | Time-driven growth on load → **scroll-driven growth and bloom** via GSAP ScrollTrigger scrub |
| The seven CSS grounds (strata / contours / ember / grain) and their dissolve rule | Web Animations dissolve → GSAP timeline through the shared tokens |
| Accessibility contract: keyboard orbit, live region, reduced motion, poster fallback | Vendored Framer Motion springs → a 40-line spring integrator on the GSAP ticker |
| Search identity: title, description, OG/Twitter, JSON-LD graph, robots, sitemap | Vendored Three.js → npm `three@0.185.1`, bundled by Vite |
| Ground switch, bloom brush cursor | Client rail (tiny scroll box) → a real Clients section |
| Node regression tests for bloom math, growth, L-system | HTTP smoke test → smoke test against the Vite build |

The glb in `assets/` is a Three.js export of an earlier bouquet (1.77 M
vertices, 26 MB). It is not the hero asset and is moved out of the public
folder so it never ships.

## 2. Page architecture

The canvas is fixed and full-bleed. The document scrolls over it. Lenis owns
the scroll; ScrollTrigger reads Lenis; one master timeline drives the branch.

```
fixed   Arrival type   three statements, z-index -1, behind the canvas
fixed   <Canvas>       branch, star field, effects; z-index 0, alpha over CSS ground
fixed   Chrome         wordmark, nav, in difference blend; leaves on scroll down,
                       returns on scroll up and at the end. Ground dot beside it
fixed   Scroll cue     under the wordmark, gone after 4 % scroll

flow    #arrival          100vh, pinned for 420vh (340vh < 720px)
flow    #practice         400vh, sticky: three phrases on a helix round the branch
flow    #clients          420vh, sticky: the work hangs behind the branch; the
                          last sheet opens into the yellow below it
flow    #adhdme           1150vh hold: three sentences that act themselves out,
                          736 calls, the idea; then the reels and the findings
flow    #healthy-futures  daylight ground, no branch, the client's own words
flow    Wattle Health     blue band, rolling starburst, links to /wattle-health
flow    #contact          260vh with a sticky frame: the rack focus
```

Lenis: `lerp 0.085`, `wheelMultiplier 1`, `touchMultiplier 1.35`,
`smoothWheel true`, `syncTouch false`. Reduced motion: Lenis is not created,
the pin is removed, the branch renders mature and fully open, every camera
move is instant.

## 3. Motion tokens (`src/motion/tokens.ts`)

Every GSAP call and every CSS transition reads these. No literal ease strings
anywhere else; the smoke test greps for it.

```
EASE.out      CustomEase  M0,0 C0.23,1 0.32,1 1,1      the site's strong ease-out (kept)
EASE.inOut    CustomEase  M0,0 C0.77,0 0.175,1 1,1     the site's strong ease-in-out (kept)
EASE.settle   CustomEase  M0,0 C0.16,1 0.30,1 1,1      heavy things: camera, section titles
EASE.lift     CustomEase  M0,0 C0.34,1.42 0.64,1 1,1   light things: labels, arrows (overshoot)
EASE.expo     expo.out                                  reveals that should feel instant then land

DUR.press 0.12  DUR.fast 0.16  DUR.ui 0.22  DUR.reveal 0.68  DUR.title 1.1
DUR.camera 1.6  DUR.bloom 2.7 (BLOOM_DURATION_MS)  DUR.dissolve 0.5

SCRUB.hero 0.9  SCRUB.section 0.6
STAGGER.letters 0.056  STAGGER.lines 0.08  STAGGER.rows 0.08  STAGGER.heads 0.135

SPRING.drift  { stiffness 42,  damping 22, mass 1.4 }   pointer parallax on light / atmosphere
SPRING.orbit  { stiffness 38,  damping 14, mass 1.6 }   user drag offset on the camera rig
```

Mass rule: anything heavier than a label uses `EASE.settle` or a spring with
mass ≥ 1.4 and a duration ≥ 1.1 s; anything lighter uses `EASE.lift` or
`EASE.out` at ≤ 0.68 s.

## 4. The hero scrub (pin 420vh, `scrub: SCRUB.hero`)

`t` is pin progress 0 → 1. One GSAP timeline tweens a plain object
`{ growth, bloom, dolly, azimuth, elevation, targetLift, focus }`;
`useFrame` reads the object.

| t | Branch | Camera | Type |
| --- | --- | --- | --- |
| load | growth 0 → 0.28 over 1.4 s `EASE.out` (the first two phyllodes unfold at 0.28), started by the scene the moment it is ready; canvas opacity 0 → 1 over 0.9 s | authored portrait × 1.34 distance | letters seed and come up to 0.42 of their height over 1.76 s, each on `SPRING.sprout`; scroll cue at 1.6 s |
| 0.00 – 0.52 | growth 0.28 → 1.00 (linear in t; the stage curves in `tree-growth.js` do the easing) | distance 1.34× → 1.06× on `EASE.inOut`; target.y tracks the growing tip: `bounds.min.y + 0.22 h` → authored centre | 0 – 0.34: the letters grow, each in its own order; 0.37 – 0.52: they outgrow the frame |
| 0.52 – 0.90 | bloom wave in t-space: heads ranked by `0.62 · height + 0.38 · birth`, head *i* starts at `0.52 + 0.20 · rank` and runs 0.18 of t through the eight acts; the wave scrub is t itself | 0.55 – 0.90: distance → 0.62×, azimuth 24° → 40°, elevation 4.5° → 9°, target → densest raceme centroid, then slid 0.24 of the frame to the right of centre so it sits beside the type | 0.50 – 0.68: a grid of letters becomes "Systems that grow into form."; from 0.82 a gold current reads out "Give power to your ideas." Both keep to the left 60 % of a wide frame |
| 0.90 – 1.00 | settle | distance → 1.06×, azimuth → 30° | text exits, pin releases |

Interactive bloom stays on top: a head's rendered progress is
`max(scroll progress, hover/click progress)`. The hover brush (fine pointers
only, 4 heads per 90 ms step, 135 ms head stagger, 20 vmin ring) is armed as
soon as growth reaches 1.

## 5. Section camera poses (`DUR.camera`, `EASE.settle`, `overwrite: "auto"`)

Poses are spherical offsets from the authored portrait. `offset` is the
composition offset as a fraction of projected width (positive pushes the
branch right).

| Section | distance | azimuth | elevation | offset | notes |
| --- | --- | --- | --- | --- | --- |
| arrival end | 1.06 | 30° | 4.5° | 0.38 | |
| practice | 1.02 | 24° | 9° | 0.02 | centred, inside the ribbon; turns 46° for each phrase |
| clients | 0.92 | 46° | 8° | 0.44 | the work hangs behind it |
| contact | 0.44 | 40° | 9° | 0.02 | in close, then out of focus: see section 6b |

Section text keeps to the left six columns with its rules ending where the
text ends; the branch composes into the right six.

Portrait viewports (< 720 px) use offset 0.08 everywhere and the text sits on
a bottom scrim.

## 6. Post-processing (one `EffectComposer`, high profile: MSAA 4; low: 0)

Order: `Bloom` → `Vignette` → `ToneMapping(NEUTRAL)`, merged into one pass. The
lens blur, chromatic aberration and SMAA were removed: each was another full-screen
pass, and together they read as a soft picture rather than a cinematic one.

```
Bloom       mipmapBlur, luminanceThreshold 1.0, luminanceSmoothing 0.12,
            intensity 0.42 (0.50 in the close-up, 0.62 in #contact), radius
            0.62, levels 6. Only the flower layers exceed the threshold: the
            pom-pom mass, fuzz and anther sprites carry an emissive gain of
            1.32 in linear light; petals and cups get 0.20 and 0.12 of it as
            emissive intensity. 1.7 blew the cores out to white.
Vignette / grain / strata stay in CSS behind the transparent canvas.
```

Vignette     in-scene, offset 0.28, darkness 0.5, on top of the CSS vignette.
Tone         Neutral. AgX was trialled (`?tone=agx`) and rejected: it
             desaturates the pom-poms to cream and greys the phyllodes.

Lighting: a procedural environment rendered once from four drei
light-formers (warm key 2.2 upper-left, cool rim 1.6 behind-right, earth
bounce 0.6 below, sky 0.5 above; map intensity 0.85) plus the analytic rig
(hemisphere 0.7, key 2.1, rim 1.5, fill 0.28). Phyllodes are a physical
material with sheen 0.55 and roughness 0.6; bark 0.84; cups and petals 0.62.
No HDRI is fetched; nothing leaves the origin.

Renderer: `NoToneMapping` on the renderer (the composer tone-maps), exposure
1.1, `SRGBColorSpace`, `dpr` governed between 0.8 and 1.4 high / 1.5 low,
`frameloop="demand"`, or `"never"` while the branch is covered, with a ticker that invalidates only while something is
moving (scroll, tween, pointer, autonomous sway).

## 6b. Type that moves, and the rack focus

One idea per section, and no idea twice. Nothing on the scroll path is blurred
and nothing changes a font size per frame; what grows or bends is drawn from
outlines on a 2D canvas.

- `src/type/sprout.ts`, the headline. A letter fills its plot sideways, then has
  only up to go. The upper line stands on whatever has grown beneath it.
- `src/type/vine.ts`, the practice. Every point of every letter is wrapped on a
  cylinder and projected. Far side on a canvas behind the branch, near side on
  one in front.
- `src/type/blossom.ts`, the dot of the i and the last full stop.

The outlines are in `src/type/anybody.json`, written by `tools/build-glyphs.py`.
The width axis is linear, so two masters per letter are enough.

`#contact` ends the page as a rack focus. `--defocus` runs 0 → 1 on the stage
(1.9 vmax of blur, 40 % darker, 25 % more saturated) while `--resolve` brings
"Help your business bloom." from 1.4 vmax of blur to sharp. It is CSS on the
canvas, so it is the same on both profiles. With reduced motion the branch is
already soft and the words already sharp.

## 6a. Where the lag was, and the budget that removed it

Measured with `tools/bench-engine.mjs` on a quiet machine, high profile:

| | before | after |
| --- | --- | --- |
| engine build on load | 273 ms | 186 ms |
| wave frame, average | 18.0 ms | 6.1 ms |
| wave frame, worst | 42.3 ms | 12.6 ms |

- The bloom upload path was written for four heads opening at a time; the
  scroll wave moves up to sixty-five at once. Each frame now uploads at most
  `bloomHeadsPerFrame` heads (14 high, 8 low), the ones that moved furthest
  first; the rest stay dirty and follow next frame, a lag the 0.9 s scrub
  already hides. A head is dirty when its timeline is more than 0.0025 from
  what the GPU holds.
- The QA packing metrics were computed at build time; they are now measured
  on first read.
- Three.js and the engine are one chunk, `src/scene/Branch.tsx`, that the
  interface never waits for. `branchChunk.ts` builds the geometry on the black
  page if the chunk is there within 300 ms; otherwise the words go first and
  the build waits until the headline has come up.
- The canvas fades in only after one frame for the environment map, a
  parallel `compileAsync` of every program, and two composer warm-up frames,
  so no shader compile ever stalls a visible frame.
- A phone's address bar never causes a measurement. `src/motion/viewport.ts`
  drops the resize it fires, type is set against `frameHeight()` (100svh), and
  what stands behind the page (canvas, wall, held frames) is 100lvh.
- Turning a phone keeps the reader's place. `src/motion/place.ts` remembers the
  block at the top of the screen and how far through it they were.

Second pass, with the denser flowers (`bench-engine.mjs`, before → after):
wave frame average 27 → 7 ms high, 5 → 3 ms low.

- The line stamens and three kinds of pollen point were computed and uploaded
  every frame and never drawn. They now run only for the QA metrics.
- Behind ADHDme, Healthy Futures and Wattle Health, and once the last blur has landed,
  the canvas stops altogether.

Third pass (software renderer, 1440×900, before → after):

- JavaScript needed before the words appear, gzipped: 540 → 148 KB.
- Scrolling through the covered sections: 23 to 26 → 61 fps in the slowest.
  `data-covered` on the root hides the sky as well as stopping the canvas.
- Night sky no longer composites the grain and drift it had at zero opacity.
- Shaders compiled during the first scroll: 7 → 0. The warm-up now compiles
  against a linear buffer like the composer's, which is part of three's key.

## 7. Type and layout

- Display: Anybody variable (self-hosted), weight 600, width axis 50 to 150.
  `src/motion/fit.ts` measures each line and sets it to fill the measure at
  any height, so growing a line is moving along the axis, never scaling.
  Titles rest at width 64 and open to the column under the hand.
- Text: Geist variable (self-hosted), sentence case, 15 px and up. There are
  no small capitals, numerals or eyebrows.
- The venture keeps its own face, Wattle Black. See `brand/README.md`.
- Grid: 12 columns, gutter 1.5rem, page padding `clamp(1.25rem, 3vw, 3rem)`.
  Titles live in the left half; the branch composes into the right.
- Ink `#f2f0e8`, gold `#b59a4d`, night `#090909`; the seven ground palettes
  are unchanged.

## 8. Instrument before polish

`?tune=1` (or dev) mounts Leva with every value from sections 4–6, and
r3f-perf inside the canvas for draw calls, triangles and GPU time. Values
are copied back into `tokens.ts` by hand; nothing reads Leva in production.
`src/scene/quality.js` governs the branch in production: a ladder of pixel
ratio and frame rate (`QUALITY` in `tokens.ts`), judged every 2.5 s of
drawing. It steps down when under 70% of the frames arrive, up when over 93%
do, and gives up on a rung after two failures. It replaced drei's
`PerformanceMonitor`, which counts every good reading as a flip-flop: a
machine holding 60 fps was dropped to 0.8 for good after ten seconds.

## 9. Capture loop

`npm run qa:capture` drives the installed Chrome headlessly at 1440×900 and
390×844, writing frames at pin progress 0 / 0.12 / 0.30 / 0.52 / 0.70 / 0.85 /
1 and at each section into `qa/captures/<tag>/`. Every number above was
changed at least once after looking at those frames.

## 10. Lessons the frames taught

- React StrictMode double-invokes memo initialisers and effect cleanups. The
  engine is a document-lifetime singleton, so creation is idempotent and
  nothing disposes it on cleanup.
- `useGSAP` does not revert on dependency change unless `revertOnUpdate` is
  set. Without it the arrival pinned twice and every section sat 420vh late.
- An element GSAP animates must not carry a CSS transition on the same
  property. A reverted `from` tween reads the mid-transition value as its end
  state; hover dims and exit fades live on child elements instead.
- An instanced mesh with morph attributes and no instances must stay
  invisible, or three.js throws mid-frame and every later draw call is lost.
- The bloom wave and the camera acts share one t-space; scrubbing the wave
  over half the pin compressed it into the last quarter.
- The canvas renders on demand, so any effect that depends on velocity must
  ask for frames until it is back at zero, or its last streak stays put.
- `body` must not paint a background. The grounds and the arrival type sit
  below zero, and a painted `body` covers both.
- A selector string inside a scoped `useGSAP` only searches that component. A
  trigger that points at another section needs the element itself.
- A pseudo-element inside `:is()` is invalid, and the browser drops it without
  a word. Write those selectors out as a list.
- three.js sets `data-engine` on its canvas before it has a context, so its
  presence says nothing about whether WebGL started.
- Anything measured with `getBoundingClientRect` includes its own transform.
  Clear it first, as `fit.ts` does.
- A 33 ms timer followed by `requestAnimationFrame` is 20 fps, not 30. End the
  timer before the refresh it is meant for.
- A slow software renderer hides every fault that needs a fast machine. Stub
  the draw calls to imitate one.
- Test every scroll position twice, once from above and once from below. The
  arrival had never handed its camera back on the way up.
- A pin with `anticipatePin` fires its callbacks early when the page moves
  fast. Only use them for the pin itself.
