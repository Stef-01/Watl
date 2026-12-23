/**
 * Post-processing, selective by design.
 *
 * Bloom is thresholded at 1.0 in linear light. Nothing on the branch reaches
 * that except the flower layers, which the engine writes un-tone-mapped at
 * `FX.emissiveGain`; the phyllodes, bark and stars stay below it and never
 * glow. Chromatic aberration is radially masked so the centre of the frame is
 * clean. The lens pass, on the high profile, blurs with the camera's own
 * movement and, in the close-up act, throws everything but the raceme out of
 * focus. Every pass keeps alpha: the arrival type is behind this canvas.
 *
 * The composer tone-maps at the end (the renderer is `flat`), then SMAA.
 */
import { useMemo, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import {
  Bloom,
  ChromaticAberration,
  EffectComposer,
  SMAA,
  ToneMapping,
  Vignette,
} from "@react-three/postprocessing";
import { BlendFunction, ToneMappingMode } from "postprocessing";
import { MathUtils, Vector2, Vector3 } from "three";
import type { BloomEffect } from "postprocessing";

import { FX, MOTION_BLUR } from "../motion/tokens";
import { useEngine } from "./engineContext";
import { LensEffect } from "./LensEffect";
import { pose, scrub } from "./scrub";
import { pageQuery, useWatl } from "../state/store";

/** Live overrides written by the tuning panel. Production never touches it. */
export const fxLive: {
  bloomIntensity: number | null;
  bloomThreshold: number;
  bloomRadius: number;
  chromatic: number;
  bokehMax: number;
  emissiveGain: number;
} = {
  bloomIntensity: null,
  bloomThreshold: FX.bloom.threshold,
  bloomRadius: FX.bloom.radius,
  chromatic: FX.chromatic.x,
  bokehMax: FX.dof.bokehMax,
  emissiveGain: FX.emissiveGain,
};

const chromaticOffset = new Vector2(FX.chromatic.x, FX.chromatic.y);

/* `?tone=agx` trials the AgX curve; neutral is the authored default. */
const toneMode = pageQuery.get("tone") === "agx" ? ToneMappingMode.AGX : ToneMappingMode.NEUTRAL;

export function Effects() {
  const engine = useEngine();
  const profile = useWatl((s) => s.profile);
  const bloomRef = useRef<BloomEffect>(null);
  const high = profile === "high";
  const reduced = useWatl((s) => s.reduced);

  const appliedGain = useRef(-1);
  const camera = useThree((s) => s.camera);
  const lens = useMemo(() => new LensEffect(), []);
  const height = useThree((s) => s.size.height * s.viewport.dpr);
  const travel = useRef({ point: new Vector3(), x: 0, y: 0, distance: 0, zoom: 0, vx: 0, vy: 0, primed: false });

  /* Where the canopy sits on screen now, against where it sat last frame, is
     the frame's velocity. It is normalised to a 60 Hz shutter so a dropped
     frame does not double the streak. */
  useFrame(({ invalidate }, delta) => {
    if (!high) return;
    const t = travel.current;
    t.point.copy(engine.focusTarget).project(camera);
    const distance = camera.position.distanceTo(engine.focusTarget);
    if (t.primed && !reduced) {
      const shutter = Math.min(1, 1 / 60 / Math.max(delta, 1e-3));
      const ease = 0.45;
      t.vx = MathUtils.lerp(t.vx, (t.point.x - t.x) * 0.5 * shutter * MOTION_BLUR.streak, ease);
      t.vy = MathUtils.lerp(t.vy, (t.point.y - t.y) * 0.5 * shutter * MOTION_BLUR.streak, ease);
      t.zoom = MathUtils.lerp(t.zoom, (1 - distance / t.distance) * shutter * MOTION_BLUR.zoom, ease);
      const limit = (value: number) => (Math.abs(value) < 3e-4 ? 0 : MathUtils.clamp(value, -0.09, 0.09));
      lens.move(limit(t.vx), limit(t.vy), limit(t.zoom));
      /* The canvas renders on demand: without another frame the last streak
         would stay on screen. */
      if (limit(t.vx) || limit(t.vy) || limit(t.zoom)) invalidate();
    }
    t.x = t.point.x;
    t.y = t.point.y;
    t.distance = distance;
    t.primed = true;
    lens.focus(distance, scrub.bokeh * (1 - pose.weight) * fxLive.bokehMax * height);
  });

  useFrame(() => {
    if (appliedGain.current !== fxLive.emissiveGain) {
      appliedGain.current = fxLive.emissiveGain;
      engine.setEmissiveGain(fxLive.emissiveGain);
    }
    const bloom = bloomRef.current;
    if (bloom) {
      const scrubbed = scrub.bloomIntensity;
      const sectioned = pose.bloomIntensity;
      const target = fxLive.bloomIntensity ?? (scrubbed * (1 - pose.weight) + sectioned * pose.weight);
      if (Math.abs(bloom.intensity - target) > 0.0005) bloom.intensity = target;
      if (bloom.luminanceMaterial.threshold !== fxLive.bloomThreshold) {
        bloom.luminanceMaterial.threshold = fxLive.bloomThreshold;
      }
    }
    if (chromaticOffset.x !== fxLive.chromatic) {
      chromaticOffset.set(fxLive.chromatic, fxLive.chromatic * (FX.chromatic.y / FX.chromatic.x));
    }
  });

  return (
    <EffectComposer multisampling={high ? 4 : 0} enableNormalPass={false}>
      {high ? <primitive object={lens} dispose={null} /> : <></>}
      <Bloom
        ref={bloomRef}
        mipmapBlur
        luminanceThreshold={FX.bloom.threshold}
        luminanceSmoothing={FX.bloom.smoothing}
        intensity={FX.bloom.intensity}
        radius={FX.bloom.radius}
        levels={FX.bloom.levels}
      />
      <ChromaticAberration
        blendFunction={BlendFunction.NORMAL}
        offset={chromaticOffset}
        radialModulation
        modulationOffset={FX.chromatic.modulationOffset}
      />
      <Vignette eskil={false} offset={FX.vignette.offset} darkness={FX.vignette.darkness} />
      <ToneMapping mode={toneMode} />
      {high ? <SMAA /> : <></>}
    </EffectComposer>
  );
}
