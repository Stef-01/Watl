/**
 * Post-processing, selective by design.
 *
 * Bloom is thresholded at 1.0 in linear light. Nothing on the branch reaches
 * that except the flower layers, which the engine writes un-tone-mapped at
 * `FX.emissiveGain`; the phyllodes, bark and stars stay below it and never
 * glow. That is the whole chain: bloom, vignette, tone mapping. They merge
 * into one full-screen pass, with multisampled edges. Nothing here blurs the
 * flowers; the only blur on the page is the rack focus at the end.
 *
 * Every pass keeps alpha: the arrival type is behind this canvas. The composer
 * tone-maps at the end, since the renderer is `flat`.
 */
import { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import {
  Bloom,
  EffectComposer,
  ToneMapping,
  Vignette,
} from "@react-three/postprocessing";
import { ToneMappingMode } from "postprocessing";
import type { BloomEffect } from "postprocessing";

import { FX } from "../motion/tokens";
import { useEngine } from "./engineContext";
import { pose, scrub } from "./scrub";
import { pageQuery, useWatl } from "../state/store";

/** Live overrides written by the tuning panel. Production never touches it. */
export const fxLive: {
  bloomIntensity: number | null;
  bloomThreshold: number;
  bloomRadius: number;
  emissiveGain: number;
} = {
  bloomIntensity: null,
  bloomThreshold: FX.bloom.threshold,
  bloomRadius: FX.bloom.radius,
  emissiveGain: FX.emissiveGain,
};

/* `?tone=agx` trials the AgX curve; neutral is the authored default. */
const toneMode = pageQuery.get("tone") === "agx" ? ToneMappingMode.AGX : ToneMappingMode.NEUTRAL;

export function Effects() {
  const engine = useEngine();
  const profile = useWatl((s) => s.profile);
  const bloomRef = useRef<BloomEffect>(null);
  const high = profile === "high";
  const appliedGain = useRef(-1);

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
  });

  return (
    <EffectComposer multisampling={high ? 4 : 0} enableNormalPass={false}>
      <Bloom
        ref={bloomRef}
        mipmapBlur
        luminanceThreshold={FX.bloom.threshold}
        luminanceSmoothing={FX.bloom.smoothing}
        intensity={FX.bloom.intensity}
        radius={FX.bloom.radius}
        levels={FX.bloom.levels}
      />
      <Vignette eskil={false} offset={FX.vignette.offset} darkness={FX.vignette.darkness} />
      <ToneMapping mode={toneMode} />
    </EffectComposer>
  );
}
