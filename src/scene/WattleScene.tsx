/**
 * Inside the canvas. Builds the engine once, mounts its scene graph as a
 * primitive, and runs the one frame loop that advances growth, bloom, sway,
 * the camera rig and the effects.
 */
import { useEffect, useMemo, useRef, type RefObject } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { HalfFloatType, WebGLRenderTarget, type PerspectiveCamera } from "three";

import { createWattleEngine, type WattleEngine } from "./engine/wattle-engine.js";
import type { Profile } from "./profile";
import { sceneConfig } from "./profile";
import { EngineContext, engineHandle } from "./engineContext";
import { CameraRig } from "./CameraRig";
import { Effects } from "./Effects";
import { Lighting } from "./Lighting";
import { Interaction } from "./Interaction";
import { QaBridge } from "./QaBridge";
import { ScenePerf } from "../dev/ScenePerf";
import { createGovernor } from "./quality.js";
import { scrub } from "./scrub";
import { pageQuery, useWatl, type Cultivation } from "../state/store";
import { gsap, ease } from "../motion/gsap";
import { DUR, HERO, QUALITY } from "../motion/tokens";
import { AUTHORED_DRIFT_VALUE } from "./engine/wattle-engine.js";

interface Props {
  profile: Profile;
  stageRef: RefObject<HTMLDivElement | null>;
  /** How often to draw, and who to tell when the quality should change. */
  fps: number;
  onRung: (rung: number) => void;
}

export function WattleScene({ profile, stageRef, fps, onRung }: Props) {
  const camera = useThree((s) => s.camera) as PerspectiveCamera;
  const gl = useThree((s) => s.gl);
  const size = useThree((s) => s.size);
  const invalidate = useThree((s) => s.invalidate);
  const viewport = useThree((s) => s.viewport);

  const setCultivation = useWatl((s) => s.setCultivation);
  const setStatus = useWatl((s) => s.setStatus);
  const setTree = useWatl((s) => s.setTree);
  const setBrushHover = useWatl((s) => s.setBrushHover);
  const setFinale = useWatl((s) => s.setFinale);
  const setOrbiting = useWatl((s) => s.setOrbiting);
  const setSceneState = useWatl((s) => s.setSceneState);

  const qa = useWatl((s) => s.qa);
  const reduced = useWatl((s) => s.reduced);
  const finePointer = useWatl((s) => s.finePointer);
  const hidden = useWatl((s) => s.hidden);
  const covered = useWatl((s) => s.covered);
  const ground = useWatl((s) => s.ground);
  const tune = useWatl((s) => s.tune);

  /* The engine is built once. Its hooks write to the store only on change,
     so the React tree re-renders on state, never on frames. */
  const engine = useMemo<WattleEngine>(() => {
    const query = pageQuery;
    const config = sceneConfig(query, reduced, finePointer);
    const created = createWattleEngine(
      { ...config, profile, camera },
      {
        cultivation: (report) => setCultivation(report as Cultivation),
        status: (message) => setStatus(message),
        stageData: (key, value) => {
          const stage = stageRef.current;
          if (!stage) return;
          if (key === "treeStage" || key === "treeMature") {
            setTree(
              key === "treeMature" ? value === "true" : useWatl.getState().treeMature,
              key === "treeStage" ? value ?? "shoot" : useWatl.getState().treeStage,
            );
          } else if (key === "bloomHover") {
            setBrushHover(value === "true");
          } else if (value === null) {
            delete stage.dataset[key];
          } else {
            stage.dataset[key] = value;
          }
        },
        finale: () => setFinale(true),
        invalidate: () => invalidate(),
        flag: (name, value) => {
          if (name === "orbiting") setOrbiting(value);
        },
      },
    );
    if (config.initialGrowth && config.initialGrowth > 0) {
      scrub.growth = config.initialGrowth;
      scrub.bloom = query.get("qaBloomWave") === "0" ? 0 : reduced ? 1 : 0;
    }
    return created;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const rootScene = useThree((s) => s.scene);
  const warmFrames = useRef(0);
  const compileStarted = useRef(false);
  const readyRef = useRef(false);

  useEffect(() => {
    engine.attach({ camera, renderer: gl });
    engineHandle.current = engine;
    setStatus(engine.growth.complete
      ? "The Golden Wattle branch is mature. Scroll, or move across its buds, to help it bloom."
      : "A young Golden Wattle shoot is ready to grow as you scroll.");
    if (qa) engine.qa.applyQuery();
    /* The shoot pre-grows as the canvas fades in, so the first frame has
       life before the visitor scrolls. Growth beyond this is the scroll's. */
    if (!qa && !reduced && scrub.growth < HERO.preGrowth) {
      gsap.fromTo(scrub, { growth: scrub.growth }, {
        growth: HERO.preGrowth,
        duration: DUR.preGrow,
        ease: ease("out"),
        delay: 0.2,
        overwrite: false,
        onUpdate: () => invalidate(),
      });
    }
    /* No dispose on cleanup: StrictMode runs this cleanup once on mount, and
       the engine is a document-lifetime singleton. `createWattleEngine`
       disposes a stale engine itself when a new one is needed. */
    return () => {
      if (engineHandle.current === engine) engineHandle.current = null;
    };
  }, [engine, camera, gl, qa, reduced, invalidate, setSceneState, setStatus]);

  /* Resize: the engine's authored fit is recomputed and the point-sprite
     materials learn the real pixel ratio. */
  useEffect(() => {
    const rect = gl.domElement.getBoundingClientRect();
    engine.resize(size.width, size.height, viewport.dpr, {
      left: rect.left,
      top: rect.top,
      width: rect.width,
      height: rect.height,
    });
    invalidate();
  }, [engine, gl, size.width, size.height, viewport.dpr, invalidate]);

  useEffect(() => {
    engine.setReduced(reduced);
    if (reduced) {
      scrub.growth = 1;
      scrub.bloom = 1;
    }
    invalidate();
  }, [engine, reduced, invalidate]);

  useEffect(() => {
    engine.setFinePointer(finePointer);
  }, [engine, finePointer]);

  useEffect(() => {
    engine.setHidden(hidden);
    if (!hidden) invalidate();
  }, [engine, hidden, invalidate]);

  useEffect(() => {
    if (!covered) invalidate();
  }, [covered, invalidate]);

  useEffect(() => {
    engine.setThreadsVisible(ground !== "night");
    invalidate();
  }, [engine, ground, invalidate]);

  useEffect(() => {
    engine.setBreeze(AUTHORED_DRIFT_VALUE);
  }, [engine]);

  /* The frame loop. The canvas runs on demand; this schedules the next frame
     only while something is moving, and at the quality's cadence. */
  const lastFrame = useRef(0);
  const lastGrowth = useRef(-1);
  const lastBloom = useRef(-1);
  const pending = useRef(0);
  const governor = useMemo(() => createGovernor(QUALITY[profile.id].ladder, QUALITY[profile.id].start), [profile]);

  useFrame((_, delta) => {
    const now = performance.now();

    /* Warm-up: the first frame lets drei finish the environment map, with the
       branch left out so that it is not compiled on the spot, then
       every program compiles in parallel off the main thread, then two more
       frames run the composer's own shaders. Only then does the canvas fade
       in, so no compile ever stalls a visible frame. */
    if (!readyRef.current) {
      warmFrames.current += 1;
      if (warmFrames.current === 1) {
        engine.scene.visible = false;
        invalidate();
      } else if (!compileStarted.current) {
        compileStarted.current = true;
        engine.scene.visible = true;
        /* The composer draws the scene into a linear buffer, and three keys a
           program on that. Compiled for the screen instead, every leaf and
           flower would compile again on the scroll that first shows it. */
        const buffer = new WebGLRenderTarget(1, 1, { type: HalfFloatType });
        gl.setRenderTarget(buffer);
        const compiled = gl.compileAsync(rootScene, camera);
        gl.setRenderTarget(null);
        engine.scene.visible = false;
        compiled.catch(() => undefined).then(() => {
          buffer.dispose();
          engine.scene.visible = true;
          warmFrames.current = 2;
          invalidate();
        });
      } else if (warmFrames.current >= 4) {
        readyRef.current = true;
        setSceneState("ready");
        performance.mark("wattle-scene-ready");
      } else {
        invalidate();
      }
    }

    if (lastGrowth.current !== scrub.growth) {
      lastGrowth.current = scrub.growth;
      engine.setGrowth(scrub.growth);
    }
    if (lastBloom.current !== scrub.bloom) {
      lastBloom.current = scrub.bloom;
      engine.setScrollBloom(scrub.bloom);
    }
    const autonomous = !hidden;
    const result = engine.update(now, Math.min(delta, 0.05), { autonomous });
    lastFrame.current = now;

    if (readyRef.current) onRung(governor.frame(now / 1000));

    if (result.animating || result.autonomous) {
      if (fps === 60) invalidate();
      else if (!pending.current) {
        /* The timer has to end a little before the refresh it is meant for,
           or the frame waits for the one after and 30 fps becomes 20. */
        pending.current = window.setTimeout(() => {
          pending.current = 0;
          invalidate();
        }, 1000 / fps - 8);
      }
    }
  }, 0);

  useEffect(() => () => {
    if (pending.current) window.clearTimeout(pending.current);
  }, []);

  return (
    <EngineContext.Provider value={engine}>
      <primitive object={engine.scene} />
      <Lighting />
      <CameraRig />
      <Interaction stageRef={stageRef} />
      <Effects />
      {qa && <QaBridge />}
      {tune && <ScenePerf />}
    </EngineContext.Provider>
  );
}
