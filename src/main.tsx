import { StrictMode } from "react";
import { createRoot } from "react-dom/client";

import "@fontsource-variable/anybody/wdth.css";
import "@fontsource-variable/geist/wght.css";
import "../brand/typeface/wattle-black.css";
import "./styles/tokens.css";
import "./styles/base.css";
import "./styles/grounds.css";
import "./styles/chrome.css";
import "./styles/sections.css";
import "./styles/adhdme.css";

import { applyMotionTokens } from "./motion/cssVars";
import { App } from "./App";
import { firstPaint } from "./scene/branchChunk";

applyMotionTokens();

if (import.meta.env.DEV) {
  const { exposeDebug } = await import("./dev/expose");
  exposeDebug();
}

await firstPaint();

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
