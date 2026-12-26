// Draws the pictures in the README from the built components.
//   npm run library && node docs/images.mjs
//   ONLY=hero,charts node docs/images.mjs   only these
//   MODES=color node docs/images.mjs        only the ones in color, for npm
// Needs Chrome, and cwebp and img2webp from libwebp (brew install webp).
import { execFileSync } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";
import { createServer } from "vite";

const root = dirname(dirname(fileURLToPath(import.meta.url)));
const images = join(root, "docs/images");
const work = mkdtempSync(join(tmpdir(), "capitano-images-"));
const port = Number(process.env.PORT ?? 5185);
const server = await createServer({
  root: join(root, "docs/showcase"),
  configFile: false,
  logLevel: "error",
  server: { port, strictPort: true, fs: { allow: [root] } },
});
await server.listen();
const base = "http://localhost:" + port + "/";
const browser = await chromium.launch({ channel: "chrome", headless: true });

async function open(scene, mode, scale) {
  const page = await browser.newPage({
    viewport: { width: 1280, height: 700 },
    deviceScaleFactor: scale,
  });
  page.on("pageerror", (error) => {
    throw error;
  });
  return { page, url: base + "?scene=" + scene + "&mode=" + mode };
}
async function still(scene, mode) {
  const { page, url } = await open(scene, mode, 2);
  await page.goto(url);
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(2600);
  // Nothing may leave the stage, or it would touch or cross the tile's edge.
  const spill = await page.evaluate(() => {
    const stage = document.querySelector(".stage");
    if (!stage) return [];
    const edge = stage.getBoundingClientRect();
    // A part that its own card cuts off cannot reach the edge.
    const cut = (el) => {
      for (let up = el.parentElement; up !== stage; up = up.parentElement)
        if (getComputedStyle(up).overflowX !== "visible") return true;
      return false;
    };
    return [...stage.querySelectorAll("*")]
      .filter((el) => el.checkVisibility() && !el.closest("svg, canvas"))
      .filter((el) => !cut(el))
      .map((el) => [el, el.getBoundingClientRect()])
      .filter(
        ([, box]) =>
          box.left < edge.left - 1 ||
          box.right > edge.right + 1 ||
          box.top < edge.top - 1 ||
          box.bottom > edge.bottom + 1,
      )
      .map(([el]) => el.className || el.tagName);
  });
  if (spill.length)
    throw new Error(scene + " leaves its margins: " + spill.join(", "));
  const png = join(work, scene + "-" + mode + ".png");
  await page.locator("#tile").screenshot({ path: png, omitBackground: true });
  await page.close();
  const out = join(images, scene + "-" + mode + ".webp");
  execFileSync("cwebp", ["-quiet", "-q", "86", "-m", "6", png, "-o", out]);
}

// The page clock is stepped by hand, so every frame is the same distance
// apart. The last frames fade into the first ones to close the loop.
async function motion(mode) {
  const step = 50;
  const count = 80;
  const fade = 16;
  const { page, url } = await open("motion", mode, 1.5);
  await page.clock.install();
  await page.goto(url);
  await page.clock.runFor(1500);
  const shots = [];
  for (let i = 0; i < count + fade; i++) {
    await page.clock.runFor(step);
    const png = await page
      .locator("#tile")
      .screenshot({ omitBackground: true, animations: "allow" });
    shots.push(png.toString("base64"));
  }
  await page.close();
  const mixer = await browser.newPage();
  const files = [];
  for (let i = 0; i < count; i++) {
    let frame = shots[i];
    if (i < fade)
      frame = await mixer.evaluate(
        async ([under, over, amount]) => {
          const load = async (data) => {
            const image = new Image();
            image.src = "data:image/png;base64," + data;
            await image.decode();
            return image;
          };
          const [a, b] = [await load(under), await load(over)];
          const canvas = document.createElement("canvas");
          canvas.width = a.width;
          canvas.height = a.height;
          const draw = canvas.getContext("2d");
          draw.drawImage(a, 0, 0);
          draw.globalAlpha = amount;
          draw.drawImage(b, 0, 0);
          return canvas.toDataURL("image/png").split(",")[1];
        },
        [shots[count + i], shots[i], (i + 1) / (fade + 1)],
      );
    const file = join(work, mode + String(i).padStart(3, "0") + ".png");
    writeFileSync(file, Buffer.from(frame, "base64"));
    files.push(file);
  }
  const options = ["-loop", "0", "-lossy", "-q", "50", "-m", "4"];
  execFileSync("img2webp", [
    ...options,
    ...["-d", String(step)],
    ...files,
    ...[
      "-o",
      join(images, mode === "color" ? "motion-color.webp" : "motion.webp"),
    ],
  ]);
}

try {
  const { page, url } = await open("hero", "dark", 1);
  await page.goto(url);
  const names = await page.evaluate(() => window.sceneNames);
  await page.close();
  const only = process.env.ONLY?.split(",");
  const wanted = (name) => !only || only.includes(name);
  const modes = process.env.MODES?.split(",") ?? ["dark", "light", "color"];
  const queue = ["hero", ...names]
    .filter(wanted)
    .flatMap((scene) => modes.map((mode) => [scene, mode]));
  const worker = async () => {
    while (queue.length) await still(...queue.shift());
  };
  await Promise.all([
    ...["dark", "color"]
      .filter((mode) => wanted("motion") && modes.includes(mode))
      .map(motion),
    worker(),
    worker(),
    worker(),
  ]);
  // The picture for link previews. GitHub takes it as a PNG, by hand, under
  // Settings, Social preview.
  const social = await open("social", "dark", 1);
  await social.page.goto(social.url);
  await social.page.evaluate(() => document.fonts.ready);
  await social.page.addStyleTag({
    content: "#tile{border-radius:0!important;border:0!important}",
  });
  await social.page
    .locator("#tile")
    .screenshot({ path: join(images, "social-preview.png") });
} finally {
  await browser.close();
  await server.close();
  rmSync(work, { recursive: true, force: true });
}
