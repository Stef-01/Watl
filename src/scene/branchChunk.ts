/**
 * When the branch loads, and when it is built.
 *
 * Growing the geometry holds the main thread for a few hundred milliseconds.
 * If the chunk is already here that happens on the black page, before the
 * headline moves. If the network is slower, the words go first and the build
 * waits until the headline has finished coming up, so it never stutters.
 */
import { lazy, type RefObject } from "react";

import { DUR } from "../motion/tokens";
import { useWatl } from "../state/store";

export interface BranchProps {
  stageRef: RefObject<HTMLDivElement | null>;
}

/** How long the page may wait for the branch before showing the words. */
const PATIENCE = 300;

const wait = (ms: number) => new Promise<void>((resolve) => { window.setTimeout(resolve, ms); });

const chunk = import("./Branch");
let wordsFirst = 0;

/** Resolves when the page should appear. */
export async function firstPaint() {
  await Promise.race([chunk.then(({ build }) => { if (!wordsFirst) build(); }).catch(() => undefined), wait(PATIENCE)]);
  wordsFirst = performance.now();
}

/** Asked first, because a renderer that cannot start fails out of reach of
 *  the error boundary that would show the still. */
function requireWebGL() {
  const context = document.createElement("canvas").getContext("webgl2");
  if (!context) throw new Error("WebGL 2 is not available.");
  context.getExtension("WEBGL_lose_context")?.loseContext();
}

export const Branch = lazy(async () => {
  requireWebGL();
  const module = await chunk;
  if (!useWatl.getState().reduced) await wait(Math.max(0, wordsFirst + DUR.seed * 1000 - performance.now()));
  module.build();
  return module;
});
