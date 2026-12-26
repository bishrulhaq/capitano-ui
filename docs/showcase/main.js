// The scenes behind the pictures in the README. Every one is made of the real
// components from the built package. ?scene=charts&mode=light shows one, and
// mode=color shows it in color, for the page on npm.
import { createElement as h, Fragment } from "react";
import { createRoot } from "react-dom/client";
import "@fontsource-variable/geist";
import "../../package/styles.css";
import * as UI from "../../package/index.js";
import mark from "../images/logo.svg";

const query = new URLSearchParams(location.search);
const colorful = query.get("mode") === "color";
// In color, light and dark tiles take turns.
const bright = ["icons", "chat", "controls", "app"];
const mode = (
  colorful ? bright.includes(query.get("scene")) : query.get("mode") === "light"
)
  ? "light"
  : "dark";
document.documentElement.dataset.capMode = mode;

const dark = mode === "dark";
// Black and white is a theme like any other.
const plain = UI.createTheme({ accent: dark ? "#ffffff" : "#111113", tint: 0 });
const look = colorful ? undefined : "mono";

const row = (...children) => h("div", { className: "row" }, ...children);
const col = (...children) => h("div", { className: "col" }, ...children);
const fill = (width, child) =>
  h("div", { className: "fill", style: { width } }, child);

// Mosaics: squares on a grid. A pattern gives each square a strength from
// 0 to 1, a Bayer matrix turns that into on or off, and size follows strength.
const bayer = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
const noise = (x, y) => {
  const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
  return n - Math.floor(n);
};
const wave = (n) => 0.5 + 0.5 * Math.sin(n);
const { hypot, abs, max, min, sin, atan2 } = Math;
// x and y run from -1 to 1 across the tile. r is the distance in squares.
const patterns = {
  rings: (x, y) => wave(hypot(x * 1.8, y) * 17) * (hypot(x, y) - 0.5),
  scatter: (x, y, i, j) => (noise(i, j) > 0.72 ? 1 : 0.2) * (0.5 + x * y * 0.7),
  stream: (x, y) =>
    wave(x * 5 + sin(y * 4 + x * 3) * 2.4) * (0.25 + abs(x) * 0.7),
  skyline: (x, y, i) => (y > 1 - noise(i >> 1, 7) * 1.7 ? 0.35 + y * 0.45 : 0),
  burst: (x, y) => wave(atan2(y + 0.1, x * 1.8) * 18) * (hypot(x, y) - 0.2),
  terrain: (x, y) =>
    0.25 + 0.75 * wave(sin(x * 3.1 + 1) * 2.6 + sin(y * 2.7) * 2.4 + x * 2),
  stairs: (x, y, i, j) =>
    (((i >> 2) + (j >> 2)) % 3 ? 0.12 : 0.62) * (0.4 + abs(x) * 0.7),
  dusk: (x, y) => max(0, y * 0.75 + 0.05),
};
function planet(x, y) {
  // A lit sphere on the right, its ring, and a field of stars.
  const u = (x - 0.5) * 2.46;
  const v = y * 1;
  const d = hypot(u, v) / 0.74;
  if (d < 1) {
    const z = Math.sqrt(1 - d * d);
    const light = (-u * 0.62 - v * 0.6) / 0.74 + z * 0.5;
    return min(1, max(0.05, light * 0.95 + 0.1 * sin(v * 22 + u * 3)));
  }
  const tilt = v + u * 0.34;
  const ring = hypot(u * 0.72, tilt * 3.1);
  if (ring > 0.78 && ring < 1.02) return 0.62;
  return 0;
}

function Mosaic({
  pattern,
  width,
  height,
  cell = 10,
  strength = 0.42,
  ink,
  colors,
}) {
  const draw = (canvas) => {
    if (!canvas) return;
    canvas.width = width * 2;
    canvas.height = height * 2;
    const pen = canvas.getContext("2d");
    pen.scale(2, 2);
    pen.fillStyle = ink ?? (dark ? "#ffffff" : "#050506");
    if (colorful && colors) {
      const blend = pen.createLinearGradient(0, 0, width, height);
      colors.forEach((color, i) =>
        blend.addColorStop(i / (colors.length - 1), color),
      );
      pen.fillStyle = blend;
    }
    for (let j = 0; j * cell < height; j++)
      for (let i = 0; i * cell < width; i++) {
        const x = ((i + 0.5) * cell * 2) / width - 1;
        const y = ((j + 0.5) * cell * 2) / height - 1;
        const value = pattern(x, y, i, j);
        const on = value > (bayer[(j % 4) * 4 + (i % 4)] + 0.5) / 16;
        const size = on ? cell * (0.5 + 0.36 * min(1, value)) : cell * 0.14;
        pen.globalAlpha = on
          ? strength * (0.55 + 0.45 * noise(j, i))
          : strength * 0.4;
        const gap = (cell - size) / 2;
        pen.fillRect(i * cell + gap, j * cell + gap, size, size);
      }
  };
  return h("canvas", { className: "mosaic", ref: draw });
}

const icons =
  "heart star home search bell settings network feather galaxy orbit microscope telescope".split(
    " ",
  );
const looks = ["plain", "duet", "shaded", "3d"];

const WIDE = 800;
const SLIM = 474;
const TALL = 440;
const scenes = {
  agents: {
    width: WIDE,
    colors: ["#ff9a3d", "#d24bc0"],
    title: "Agents",
    note: "Shipmate / AgentSteps / NeuralMesh",
    pattern: patterns.rings,
    body: () => [
      row(
        h(UI.Shipmate, { look: "jelly", state: "talking", size: 132 }),
        h(UI.Shipmate, {
          look: "matrix",
          shape: "helm",
          state: "listening",
          size: 156,
        }),
        h(UI.Shipmate, {
          look: "holo",
          shape: "star",
          state: "done",
          size: 140,
        }),
      ),
      row(
        fill(320, h(UI.AgentSteps)),
        col(
          h(UI.PixelMind, { phase: "pondering" }),
          h(UI.NeuralMesh, { phase: "researching" }),
        ),
      ),
    ],
  },
  icons: {
    width: SLIM,
    colors: ["#ffb02e", "#ff4f5e"],
    title: "Icons",
    note: "CapIcon",
    pattern: patterns.scatter,
    strength: 0.3,
    body: () =>
      h(
        "div",
        { className: "icons" },
        looks.flatMap((variant, line) =>
          icons.slice((line % 2) * 6, (line % 2) * 6 + 6).map((name) =>
            h(UI.CapIcon, {
              key: variant + name,
              name,
              variant,
              size: 42,
              ...(variant === "plain"
                ? {}
                : {
                    color: colorful ? "#ff8a2b" : dark ? "#ffffff" : "#3c3c42",
                    accent: colorful ? "#c23bb0" : dark ? "#77777f" : "#0b0b0d",
                  }),
            }),
          ),
        ),
      ),
  },
  chat: {
    width: SLIM,
    colors: ["#4da3ff", "#8b5cff"],
    title: "Chat",
    note: "StreamMessage / PromptBox",
    pattern: patterns.stream,
    body: () => [
      fill(
        400,
        h(UI.StreamMessage, {
          rate: 60,
          text: "Your build passed. The release notes are ready for review.",
        }),
      ),
      fill(400, h(UI.PromptBox)),
    ],
  },
  charts: {
    width: WIDE,
    colors: ["#2fd6a0", "#3aa0ff"],
    title: "Charts",
    note: "DotArea / DotBars / DotGauge",
    pattern: patterns.skyline,
    body: () =>
      row(
        h(
          "div",
          {
            className: "fill",
            style: { width: 400, display: "grid", gap: 18 },
          },
          h(UI.DotArea),
          h(UI.DotBars),
        ),
        fill(280, h(UI.DotGauge)),
      ),
  },
  controls: {
    width: WIDE,
    colors: ["#ff5a7a", "#ffb13d"],
    title: "Controls",
    note: "FocusDial / DialKnob / TideMeter",
    pattern: patterns.burst,
    body: () =>
      h(
        "div",
        { className: "row", style: { gap: 44 } },
        h(UI.FocusDial, {
          accent: colorful ? "#ff9a3d" : dark ? "#ffffff" : "#d9d9de",
        }),
        h(UI.DialKnob),
        h(UI.TideMeter),
      ),
  },
  glass: {
    width: SLIM,
    colors: ["#8b5cff", "#ff5aa8"],
    title: "Glass",
    note: "GlassFolder / LiquidToast",
    pattern: patterns.terrain,
    strength: 0.95,
    body: () =>
      col(
        h(
          "div",
          { style: { paddingTop: 44 } },
          h(UI.GlassFolder, {
            title: "Brand direction",
            files: ["Logo", "Colors", "Type"],
            defaultOpen: true,
          }),
        ),
        h(UI.LiquidToast, {
          title: "Anchor dropped",
          detail: "Lisbon harbor",
          tint: colorful ? "#a06bff" : "#8a8a92",
        }),
      ),
  },
  themes: {
    width: SLIM,
    colors: ["#ff9a3d", "#8b5cff"],
    title: "Themes",
    note: "Theme / createTheme",
  },
  app: {
    width: WIDE,
    colors: ["#37c8e8", "#6a6bff"],
    title: "App",
    note: "CommandMenu / SegmentRing / Accordion",
    pattern: patterns.stairs,
    strength: 0.34,
    body: () =>
      row(
        fill(310, h(UI.CommandMenu)),
        h(
          "div",
          {
            className: "fill",
            style: { width: 370, display: "grid", gap: 16 },
          },
          h(UI.SegmentRing),
          h(UI.Accordion, {
            items: [
              {
                title: "Is it accessible?",
                body: "Every control works with a keyboard.",
              },
              { title: "Can I restyle it?", body: "" },
            ],
          }),
        ),
      ),
  },
};

// The same parts in both modes, side by side.
function Half({ side }) {
  const night = side === "dark";
  const theme = UI.createTheme({
    accent: colorful
      ? night
        ? "#ff9a3d"
        : "#7a4dff"
      : night
        ? "#ffffff"
        : "#111113",
    ...(colorful ? {} : { tint: 0 }),
  });
  return h(
    UI.Theme,
    {
      theme,
      mode: side,
      className: "half",
      style: { background: night ? "#050506" : "#ffffff" },
    },
    h(Mosaic, {
      pattern: patterns.dusk,
      width: SLIM / 2,
      height: TALL - 52,
      ink: night ? "#ffffff" : "#050506",
      colors: night ? ["#ff9a3d", "#ff4f5e"] : ["#4da3ff", "#8b5cff"],
      strength: colorful ? 0.8 : 0.4,
    }),
    h(UI.Shipmate, { look: "matrix", shape: "helm", state: "idle", size: 92 }),
    h(UI.Button, null, "Set sail"),
    h(UI.AvatarGroup, { max: 3, size: 42 }),
    h(UI.Badge, { dot: true }, night ? "Night watch" : "Day watch"),
  );
}

function Tile({ width, title, note, pattern, strength = 0.42, colors, body }) {
  return h(
    UI.Theme,
    {
      theme: colorful ? UI.createTheme({ accent: colors[0] }) : plain,
      mode,
    },
    h(
      "div",
      { id: "tile", className: look, style: { width, height: TALL } },
      pattern &&
        h(Mosaic, {
          pattern,
          strength: colorful ? min(1, strength * 1.7) : strength,
          colors,
          width,
          height: TALL,
        }),
      body
        ? h(
            "div",
            { className: "stage" },
            h(Fragment, null, ...[body()].flat()),
          )
        : h(
            "div",
            { className: "halves" },
            h(Half, { side: "dark" }),
            h(Half, { side: "light" }),
          ),
      h(
        "div",
        { className: "name" },
        h("b", null, title),
        h("span", null, note),
      ),
    ),
  );
}

function Hero({ width, height }) {
  return h(
    "div",
    { id: "tile", style: { width, height } },
    h(Mosaic, {
      pattern: planet,
      width,
      height,
      cell: 10,
      strength: 1,
      colors: ["#4da3ff", "#8b5cff", "#d24bc0", "#ff5a3c", "#ffc24a"],
    }),
    h(
      "div",
      { className: "hero" },
      h("img", { src: mark, width: 104, height: 104, alt: "" }),
      h("h1", null, "Capitano UI"),
      h("p", null, "Animated, themeable components for React, Vue and Svelte"),
    ),
  );
}

// Four drawings side by side, for the moving picture.
const reel = {
  ThinkingBloom: "#ff9a3d",
  AsciiKnot: "#ff7ae6",
  DotOrb: "#4da3ff",
  AsciiDonut: "#5dffc4",
};
function Motion() {
  return h(
    "div",
    {
      id: "tile",
      className: look,
      style: { width: 960, height: 260, background: "#050506" },
    },
    h(
      "div",
      {
        style: {
          height: "100%",
          display: "grid",
          gridTemplateColumns: "repeat(4, 240px)",
          placeItems: "center",
        },
      },
      Object.entries(reel).map(([name, color]) =>
        h(
          "div",
          { key: name, style: { width: 230 } },
          h(UI[name], { color: colorful ? color : "#ffffff" }),
        ),
      ),
    ),
  );
}

const scene = query.get("scene") ?? "hero";
const page =
  scene === "hero"
    ? h(Hero, { width: 1280, height: 520 })
    : scene === "social"
      ? h(Hero, { width: 1280, height: 640 })
      : scene === "motion"
        ? h(Motion)
        : Object.hasOwn(scenes, scene)
          ? h(Tile, scenes[scene])
          : null;
window.sceneNames = Object.keys(scenes);
createRoot(document.getElementById("root")).render(page);
