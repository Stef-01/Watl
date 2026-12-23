/**
 * The lens: camera motion blur and depth of field in one gather.
 *
 * Motion is twelve taps along the direction the frame is actually travelling,
 * a straight component for pans and a radial one for dollies. Focus is a
 * twenty-four tap spiral whose radius comes from depth. Both carry alpha, so
 * the type and the ground behind the canvas survive them. With neither in
 * play the pass is a single texture read.
 */
import { BlendFunction, Effect, EffectAttribute } from "postprocessing";
import { Uniform, Vector2 } from "three";

const fragment = /* glsl */ `
  uniform vec2 velocity;
  uniform float zoom;
  uniform float focusDistance;
  uniform float aperture;

  float dither(vec2 p) {
    return fract(52.9829189 * fract(dot(p, vec2(0.06711056, 0.00583715))));
  }

  float distanceAt(vec2 at) {
    return -getViewZ(readDepth(at));
  }

  /* Blur radius in px. The sharp band is a tenth of the focus distance. */
  float circleOfConfusion(float away) {
    float relative = abs(away - focusDistance) / max(away, 1e-3);
    return aperture * smoothstep(0.05, 0.5, relative);
  }

  void mainImage(const in vec4 inputColor, const in vec2 uv, const in float depth, out vec4 outputColor) {
    vec2 path = velocity + (uv - 0.5) * zoom;
    bool moving = dot(path, path) > 1e-7;
    float jitter = dither(gl_FragCoord.xy);
    vec4 color = inputColor;

    if (moving) {
      vec4 sum = vec4(0.0);
      for (int i = 0; i < 12; i++) {
        sum += texture2D(inputBuffer, uv + path * ((float(i) + jitter) / 12.0 - 0.5));
      }
      color = sum / 12.0;
    }

    if (aperture > 0.25) {
      float here = -getViewZ(depth);
      float own = circleOfConfusion(here);
      float total = 1.0;
      for (int i = 1; i <= 24; i++) {
        float radius = aperture * sqrt((float(i) - 0.5) / 24.0);
        float angle = float(i) * 2.39996323 + jitter * 6.2831853;
        vec2 at = uv + vec2(cos(angle), sin(angle)) * radius * texelSize;
        float there = distanceAt(at);
        float spread = circleOfConfusion(there);
        /* Something behind this point cannot smear over it. */
        if (there > here) spread = min(spread, own * 2.0);
        float reach = smoothstep(radius - 1.0, radius + 1.0, spread);
        color += mix(color / total, texture2D(inputBuffer, at), reach);
        total += 1.0;
      }
      color /= total;
    }

    outputColor = color;
  }
`;

export class LensEffect extends Effect {
  constructor() {
    super("LensEffect", fragment, {
      blendFunction: BlendFunction.NORMAL,
      attributes: EffectAttribute.CONVOLUTION | EffectAttribute.DEPTH,
      uniforms: new Map<string, Uniform>([
        ["velocity", new Uniform(new Vector2())],
        ["zoom", new Uniform(0)],
        ["focusDistance", new Uniform(1)],
        ["aperture", new Uniform(0)],
      ]),
    });
  }

  move(x: number, y: number, zoom: number) {
    (this.uniforms.get("velocity")!.value as Vector2).set(x, y);
    this.uniforms.get("zoom")!.value = zoom;
  }

  /** @param aperture blur radius, in device px, of the furthest-out point */
  focus(distance: number, aperture: number) {
    this.uniforms.get("focusDistance")!.value = distance;
    this.uniforms.get("aperture")!.value = aperture;
  }
}
