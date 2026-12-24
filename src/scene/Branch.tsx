/**
 * Everything that needs Three.js, in one chunk of its own: the engine and the
 * canvas it is drawn on. The page is readable before any of it arrives.
 */
import { useEffect, useState } from "react";
import { Canvas } from "@react-three/fiber";
import { NoToneMapping, SRGBColorSpace } from "three";

import { QUALITY } from "../motion/tokens";
import { pageQuery, useWatl } from "../state/store";
import { createWattleEngine } from "./engine/wattle-engine.js";
import { chooseProfile, sceneConfig } from "./profile";
import { useStageKeyboard } from "./useStageKeyboard";
import { WattleScene } from "./WattleScene";
import type { BranchProps } from "./branchChunk";

const profile = chooseProfile(window.innerWidth, pageQuery);
const { ladder, start } = QUALITY[profile.id];
const poster = pageQuery.get("poster") === "1";

/** Grow the geometry. It holds the main thread, so the caller picks when. The
 *  scene picks the same engine up by its key. */
export function build() {
  const { reduced, finePointer } = useWatl.getState();
  createWattleEngine(sceneConfig(pageQuery, reduced, finePointer), {});
}

export default function Branch({ stageRef }: BranchProps) {
  const covered = useWatl((s) => s.covered);
  const setProfile = useWatl((s) => s.setProfile);
  const setSceneState = useWatl((s) => s.setSceneState);
  const [rung, setRung] = useState<number>(start);

  useStageKeyboard(stageRef);
  useEffect(() => setProfile(profile.id), [setProfile]);

  /* The watchdog. If the GPU never produces a context the still is shown
     rather than an empty frame. Eight seconds is the floor, not a timeout on
     a slow phone: a scene that is still building keeps its loader. */
  useEffect(() => {
    const timer = window.setTimeout(() => {
      if (useWatl.getState().sceneState === "loading" && !document.querySelector("canvas[data-engine='wattle']")) {
        setSceneState("error", "The 3D branch did not start.");
      }
    }, 8000);
    return () => window.clearTimeout(timer);
  }, [setSceneState]);

  return (
    <Canvas
      id="wattle-canvas"
      className="stage__canvas"
      dpr={Math.min(window.devicePixelRatio || 1, ladder[rung].ratio)}
      frameloop={covered ? "never" : "demand"}
      flat
      gl={{
        antialias: false,
        alpha: true,
        powerPreference: "high-performance",
        preserveDrawingBuffer: poster,
        stencil: false,
      }}
      camera={{ fov: 34, near: 0.04, far: 40, position: [0, 0, 6] }}
      onCreated={({ gl }) => {
        gl.setClearColor(0x000000, 0);
        gl.outputColorSpace = SRGBColorSpace;
        gl.toneMapping = NoToneMapping;
        gl.toneMappingExposure = 1.1;
        /* Reading a program's log waits for the GPU. */
        gl.debug.checkShaderErrors = import.meta.env.DEV;
        gl.domElement.dataset.engine = "wattle";
        gl.domElement.setAttribute("aria-hidden", "true");
      }}
      style={{ touchAction: "pan-y" }}
    >
      <WattleScene profile={profile} stageRef={stageRef} fps={ladder[rung].fps} onRung={setRung} />
    </Canvas>
  );
}
