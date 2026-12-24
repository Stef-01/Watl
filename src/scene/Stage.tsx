/**
 * The fixed stage: a keyboard-focusable wrapper around the canvas, the
 * still-image fallback, and the loader. Branch.tsx owns the canvas and arrives
 * on its own; this component owns the accessible contract around it.
 */
import { Component, Suspense, useCallback, useRef, useState, type ReactNode } from "react";

import { useWatl } from "../state/store";
import { Branch } from "./branchChunk";

class SceneBoundary extends Component<{ onError(error: Error): void; children: ReactNode }, { failed: boolean }> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidCatch(error: Error) {
    this.props.onError(error);
  }

  render() {
    return this.state.failed ? null : this.props.children;
  }
}

export function Stage() {
  const stageRef = useRef<HTMLDivElement>(null);
  const sceneState = useWatl((s) => s.sceneState);
  const section = useWatl((s) => s.section);
  const setSceneState = useWatl((s) => s.setSceneState);
  const brushHover = useWatl((s) => s.brushHover);
  const treeMature = useWatl((s) => s.treeMature);
  const treeStage = useWatl((s) => s.treeStage);
  const finale = useWatl((s) => s.finale);
  const [pointerFocus, setPointerFocus] = useState(false);

  const onError = useCallback((error: Error) => {
    console.error("Wattle 3D initialization failed", error);
    setSceneState("error", String(error?.message ?? error));
  }, [setSceneState]);

  return (
    <section
      ref={stageRef}
      className="stage"
      id="wattle-stage"
      data-testid="wattle-stage"
      data-state={sceneState}
      data-bloom-hover={brushHover ? "true" : "false"}
      data-bloom-finale={finale ? "true" : "false"}
      data-tree-stage={treeStage}
      data-tree-mature={treeMature ? "true" : "false"}
      data-pointer-focus={pointerFocus ? "true" : undefined}
      tabIndex={0}
      role="group"
      aria-label="Interactive 3D Golden Wattle branch growing from young shoot to bloom"
      aria-describedby="scene-description scene-pointer-instructions keyboard-instructions"
      aria-keyshortcuts="Enter Space ArrowUp ArrowDown ArrowLeft ArrowRight + - Home"
      aria-busy={sceneState === "loading"}
      onPointerDown={() => setPointerFocus(true)}
      onKeyDown={() => setPointerFocus(false)}
      onBlur={() => setPointerFocus(false)}
    >
      {sceneState !== "error" && (
        <SceneBoundary onError={onError}>
          <Suspense fallback={null}>
            <Branch stageRef={stageRef} />
          </Suspense>
        </SceneBoundary>
      )}

      <img
        className="stage__fallback"
        id="scene-fallback"
        data-testid="scene-fallback"
        src={sceneState === "error" ? "/assets/wattle-golden-poster.webp" : undefined}
        width="1440"
        height="900"
        decoding="async"
        alt="A mature Golden Wattle branch with a slight diagonal lean, long narrow green phyllodes, and dense strings of spherical yellow flower heads."
        hidden={sceneState !== "error"}
      />

      <div className="loader" id="scene-loading" data-testid="scene-loading" aria-hidden="true" data-visible={sceneState === "loading" && section === "arrival" ? "true" : "false"}>
        <p>Growing the 3D wattle branch</p>
        <span className="loader__track"><span /></span>
      </div>

      {sceneState === "error" && (
        <div className="scene-error" id="scene-error" data-testid="scene-error">
          <p className="scene-error__title">The 3D branch could not open.</p>
          <p className="scene-error__copy">A still Golden Wattle is shown instead.</p>
          <button id="retry-button" type="button" onClick={() => window.location.reload()}>Reload</button>
        </div>
      )}
    </section>
  );
}
