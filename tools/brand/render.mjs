/**
 * Rasterise the brand: logo PNGs, social artwork, the teaser card and the
 * guidelines PDF. Run tools/brand/build.py first; it draws the vectors.
 *
 *   node tools/brand/render.mjs
 *   CHROME_PATH=/path/to/chrome node tools/brand/render.mjs
 */
import { createReadStream } from "node:fs";
import { copyFile, mkdir, readdir, readFile } from "node:fs/promises";
import { createServer } from "node:http";
import { basename, dirname, extname, join, normalize, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright-core";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "../..");
const brand = join(root, "brand");
const TYPES = { ".html": "text/html", ".css": "text/css", ".js": "text/javascript", ".json": "application/json", ".svg": "image/svg+xml", ".woff2": "font/woff2", ".png": "image/png", ".webp": "image/webp" };

const server = createServer((request, response) => {
  const path = normalize(decodeURIComponent(new URL(request.url, "http://x").pathname)).replace(/^([/\\.])+/, "");
  const file = createReadStream(join(root, path));
  file.once("open", () => response.writeHead(200, { "Content-Type": TYPES[extname(path)] ?? "application/octet-stream" }));
  file.once("error", () => response.writeHead(404).end());
  file.pipe(response);
});
await new Promise((done) => server.listen(0, "127.0.0.1", done));
const origin = `http://127.0.0.1:${server.address().port}`;

const executablePath = process.env.CHROME_PATH;
const browser = await chromium.launch(executablePath ? { executablePath } : { channel: "chrome" });

async function open(path, deviceScaleFactor = 1) {
  const page = await browser.newPage({ deviceScaleFactor });
  page.on("requestfailed", (request) => { throw new Error(`failed: ${request.url()}`); });
  page.on("response", (reply) => { if (reply.status() >= 400) throw new Error(`${reply.status()}: ${reply.url()}`); });
  await page.goto(`${origin}/brand/${path}`, { waitUntil: "networkidle" });
  await page.waitForSelector("html[data-ready]", { state: "attached" });
  await page.evaluate(() => document.fonts.ready);
  return page;
}

async function artwork() {
  const page = await open("artwork.html");
  for (const frame of await page.locator("[data-out]").all()) {
    const out = join(brand, "wattle-health", await frame.getAttribute("data-out"));
    await mkdir(dirname(out), { recursive: true });
    await frame.screenshot({ path: out });
  }
  await copyFile(join(brand, "wattle-health/social/og-1200x630.png"), join(root, "public/assets/wattle-health-og.png"));
  await page.evaluate(() => document.querySelectorAll("[data-out]").forEach((node) => node.remove()));
  await mkdir(join(brand, "wattle-health/print"), { recursive: true });
  await page.pdf({ path: join(brand, "wattle-health/print/teaser-card-90x55-bleed3.pdf"), width: "96mm", height: "61mm", printBackground: true });
}

/** Every logo SVG at 2048 px on its long side, transparent. */
async function logos() {
  const page = await browser.newPage();
  for (const dir of ["wattle-health/logo", "watl/logo"]) {
    await mkdir(join(brand, dir, "png"), { recursive: true });
    for (const name of (await readdir(join(brand, dir))).filter((file) => file.endsWith(".svg"))) {
      const svg = await readFile(join(brand, dir, name), "utf8");
      const [, , , w, h] = svg.match(/viewBox="([-\d.]+) ([-\d.]+) ([-\d.]+) ([-\d.]+)"/).map(Number);
      const scale = 2048 / Math.max(w, h);
      const [width, height] = [Math.round(w * scale), Math.round(h * scale)];
      await page.setViewportSize({ width, height });
      await page.setContent(`<style>body{margin:0}svg{display:block;width:${width}px;height:${height}px}</style>${svg}`);
      await page.screenshot({ path: join(brand, dir, "png", `${basename(name, ".svg")}.png`), omitBackground: true });
    }
  }
}

async function guidelines() {
  const page = await open("guidelines.html");
  await page.pdf({ path: join(brand, "Wattle-Brand-Guidelines.pdf"), width: "1600px", height: "900px", printBackground: true, tagged: true });
}

try {
  await artwork();
  await Promise.all([logos(), guidelines()]);
  console.log("brand rasters and PDFs written");
} finally {
  await browser.close();
  server.close();
}
