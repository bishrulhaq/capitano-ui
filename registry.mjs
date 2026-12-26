// Build standalone examples from the same declarations used in the package.
import ts from "typescript";
import { readFileSync, writeFileSync } from "node:fs";
const input = readFileSync("lib/index.tsx", "utf8");
const ast = ts.createSourceFile(
  "index.tsx",
  input,
  ts.ScriptTarget.Latest,
  true,
  ts.ScriptKind.TSX,
);
// Shared entrance and speed helpers are copied into every standalone file.
const motion = ts.createSourceFile(
  "motion.ts",
  readFileSync("lib/motion.ts", "utf8"),
  ts.ScriptTarget.Latest,
  true,
  ts.ScriptKind.TS,
);
const shell = motion.statements
  .filter((s) => !ts.isImportDeclaration(s))
  .map((s) => s.getFullText(motion).trim())
  .join("\n\n");
const functions = ast.statements.filter(ts.isFunctionDeclaration);
// Each standalone file gets the drawing code and only the icons it uses.
const glyphs = ts.createSourceFile(
  "glyphs.tsx",
  readFileSync("lib/glyphs.tsx", "utf8"),
  ts.ScriptTarget.Latest,
  true,
  ts.ScriptKind.TSX,
);
const label = (s) =>
  s.name?.text ?? s.declarationList?.declarations[0].name.text;
// The canvas drawings live in their own module with no framework in it. A
// standalone file gets only the drawings and helpers its component reaches.
const canvas = ts.createSourceFile(
  "canvas.ts",
  readFileSync("lib/canvas.ts", "utf8"),
  ts.ScriptTarget.Latest,
  true,
  ts.ScriptKind.TS,
);
function canvasFor(names) {
  const wanted = new Set();
  const visit = (name) => {
    const found = canvas.statements.find((s) => label(s) === name);
    if (!found || wanted.has(found)) return;
    wanted.add(found);
    (function walk(node) {
      if (ts.isIdentifier(node)) visit(node.text);
      ts.forEachChild(node, walk);
    })(found);
  };
  names.forEach(visit);
  return canvas.statements
    .filter((s) => wanted.has(s))
    .map((s) => s.getText(canvas).replace(/^export /, ""));
}
function iconsFor(module, identifiers) {
  const used = module.statements
    .filter(ts.isImportDeclaration)
    .filter((s) => s.moduleSpecifier.text === "./glyphs.js")
    .flatMap((s) => s.importClause.namedBindings.elements)
    .map((n) => n.name.text)
    .filter((name) => identifiers.has(name));
  if (!used.length) return [];
  const needed = ["charms", "CapIconCharm", "CapIconVariant", "GlyphProps"];
  needed.push("Art", "tilt", "Glyph", "make", ...used);
  return glyphs.statements
    .filter((s) => !ts.isImportDeclaration(s) && needed.includes(label(s)))
    .map((s) =>
      s
        .getFullText(glyphs)
        .trim()
        .replace(/^export /, ""),
    );
}
// One import line for react, with what the icons need added to it.
function withReact(imports, icons) {
  if (!icons.length) return imports;
  const names = new Set();
  const rest = imports.filter((line) => {
    const match = line.match(/^import \{([^}]*)\} from "react";$/);
    match?.[1].split(",").forEach((n) => n.trim() && names.add(n.trim()));
    return !match;
  });
  names.add("useId");
  names.add("type SVGProps");
  return ["import { " + [...names].join(", ") + ' } from "react";', ...rest];
}
const css = readFileSync("lib/styles.css", "utf8");
const styles = Object.fromEntries(
  css
    .split(/\/\* component: /)
    .slice(1)
    .map((part) => {
      const end = part.indexOf(" */\n");
      return [part.slice(0, end), part.slice(end + 4)];
    }),
);
const activity = ["AgentPhase", "Activity", "ActivityProps"];
const shared = {
  ThoughtHalo: activity,
  PixelMind: activity,
  AgentSteps: activity,
  AsciiDonut: ["InkFrame", "InkCanvas", "InkProps", "DenseProps", "drawDonut"],
  AsciiRain: [
    "InkFrame",
    "InkCanvas",
    "InkProps",
    "DenseProps",
    "noise",
    "drawRain",
  ],
  AsciiGlobe: ["InkFrame", "InkCanvas", "InkProps", "DenseProps", "drawGlobe"],
  AsciiRipple: ["InkFrame", "InkCanvas", "InkProps", "DenseProps", "drawWaves"],
  StarWarp: [
    "InkFrame",
    "InkCanvas",
    "InkProps",
    "DenseProps",
    "noise",
    "drawWarp",
  ],
  AuroraVeil: [
    "InkFrame",
    "InkCanvas",
    "InkProps",
    "DenseProps",
    "hueOf",
    "drawVeil",
  ],
  OrbitSwarm: [
    "InkFrame",
    "InkCanvas",
    "InkProps",
    "DenseProps",
    "noise",
    "hueOf",
    "drawSwarm",
  ],
  GridPulse: [
    "InkFrame",
    "InkCanvas",
    "InkProps",
    "DenseProps",
    "hueOf",
    "drawGrid",
  ],
  AsciiKnot: ["InkFrame", "InkCanvas", "InkProps", "DenseProps", "drawKnot"],
  AsciiTerrain: [
    "InkFrame",
    "InkCanvas",
    "InkProps",
    "DenseProps",
    "drawTerrain",
  ],
  ThinkingBloom: [
    "InkFrame",
    "InkCanvas",
    "InkProps",
    "DenseProps",
    "drawBloom",
  ],
  WaveSlider: ["SliderProps", "Bars"],
  TickSlider: ["SliderProps", "Bars"],
  DotOrb: ["FieldProps", "Field"],
  ParticleWave: ["FieldProps", "Field"],
};
const registry = {};
for (const fn of functions.filter((f) =>
  f.modifiers?.some((m) => m.kind === ts.SyntaxKind.ExportKeyword),
)) {
  const name = fn.name.text;
  const id = name.replace(/([a-z])([A-Z])/g, "$1-$2").toLowerCase();
  // Collect identifiers from declarations only. Text such as "Pause" in a
  // button caption must not pull a similarly named icon into a source file.
  const identifiers = new Set();
  function collect(node) {
    if (ts.isIdentifier(node)) identifiers.add(node.text);
    ts.forEachChild(node, collect);
  }
  collect(fn);
  const indicator = identifiers.has("Activity");
  const needed = [name, ...(indicator ? activity : shared[name] || [])];
  const declarations = ast.statements.filter(
    (s) => s.name && needed.includes(s.name.text),
  );
  declarations.forEach(collect);
  identifiers.add("CSSProperties");
  const icons = iconsFor(ast, identifiers);
  const body = [
    shell,
    ...icons,
    ...canvasFor([...identifiers, ...needed]),
    ...declarations.map((s) => s.getText(ast)),
  ].join("\n\n");
  const imports = ast.statements
    .filter(ts.isImportDeclaration)
    .filter((s) => !s.moduleSpecifier.text.startsWith("./"))
    .map((s) => {
      const names = s.importClause.namedBindings.elements.filter((n) =>
        identifiers.has(n.name.text),
      );
      return names.length
        ? "import { " +
            names.map((n) => n.getText(ast)).join(", ") +
            " } from " +
            s.moduleSpecifier.getText(ast) +
            ";"
        : "";
    })
    .filter(Boolean);
  const key = indicator ? "Activity" : shared[name]?.[1] || name;
  if (!styles[key] && key !== "Field")
    throw Error("Missing styles for " + name);
  const style =
    key === "Field"
      ? styles.motion + styles.Enter
      : styles.base +
        styles[key] +
        (indicator ? styles.AgentMotion : "") +
        styles.motion +
        styles.Enter;
  if (style) imports.push('import "./' + id + '.css";');
  registry[id] = {
    name,
    source:
      '"use client";\n' +
      withReact(imports, icons).join("\n") +
      "\n\n" +
      body +
      "\n",
    style,
  };
}
registry["ascii-icon"] = {
  name: "AsciiIcon",
  source: readFileSync("lib/icons.tsx", "utf8")
    .replace(/"use client";?/, '"use client";\nimport "./ascii-icon.css";')
    .replace(/import \{ motionProps[^\n]*\n/, shell + "\n"),
  style: styles.AsciiIcon + styles.motion + styles.Enter,
};
// Chat, app and landing components live in their own modules. Whatever a
// component refers to in its module is copied along with it.
const panelSource = ts.createSourceFile(
  "panel.ts",
  readFileSync("lib/panel.ts", "utf8"),
  ts.ScriptTarget.Latest,
  true,
  ts.ScriptKind.TS,
);
const panel = panelSource.statements
  .filter((s) => !ts.isImportDeclaration(s))
  .map((s) => s.getFullText(panelSource).trim())
  .join("\n\n");
// The framework-free layout code, copied in with every layout piece.
const layCoreSource = ts.createSourceFile(
  "layout-core.ts",
  readFileSync("lib/layout-core.ts", "utf8"),
  ts.ScriptTarget.Latest,
  true,
  ts.ScriptKind.TS,
);
const layCore = layCoreSource.statements
  .filter((s) => !ts.isImportDeclaration(s))
  .map((s) => s.getFullText(layCoreSource).trim())
  .join("\n\n");
// The framework-free chart code, copied in with every dot chart.
const dotCoreSource = ts.createSourceFile(
  "dots-core.ts",
  readFileSync("lib/dots-core.ts", "utf8"),
  ts.ScriptTarget.Latest,
  true,
  ts.ScriptKind.TS,
);
const dotCore = dotCoreSource.statements
  .filter((s) => !ts.isImportDeclaration(s))
  .map((s) => s.getFullText(dotCoreSource).trim())
  .join("\n\n");
// The framework-free Shipmate code, copied in with the component.
const mateCoreSource = ts.createSourceFile(
  "mate-core.ts",
  readFileSync("lib/mate-core.ts", "utf8"),
  ts.ScriptTarget.Latest,
  true,
  ts.ScriptKind.TS,
);
const mateCore = mateCoreSource.statements
  .filter((s) => !ts.isImportDeclaration(s))
  .map((s) => s.getFullText(mateCoreSource).trim())
  .join("\n\n");
const declared = (s) =>
  s.name?.text ?? s.declarationList?.declarations[0].name.text;
// Styles a component borrows from another one.
const borrows = { AvatarGroup: "Avatar", SpotlightCard: "BentoGrid" };
for (const group of [
  "chat",
  "app",
  "landing",
  "charts",
  "showpiece",
  "mate",
  "layout",
  "basics",
]) {
  const module = ts.createSourceFile(
    group + ".tsx",
    readFileSync("lib/" + group + ".tsx", "utf8"),
    ts.ScriptTarget.Latest,
    true,
    ts.ScriptKind.TSX,
  );
  const top = module.statements.filter(
    (s) => !ts.isImportDeclaration(s) && declared(s),
  );
  for (const fn of top.filter(
    (s) =>
      ts.isFunctionDeclaration(s) &&
      /^[A-Z]/.test(s.name.text) &&
      s.modifiers?.some((m) => m.kind === ts.SyntaxKind.ExportKeyword),
  )) {
    const name = fn.name.text;
    const id = name.replace(/([a-z])([A-Z])/g, "$1-$2").toLowerCase();
    const needed = new Set([fn]);
    const identifiers = new Set(["CSSProperties"]);
    for (const node of needed) {
      (function collect(child) {
        if (ts.isIdentifier(child)) {
          identifiers.add(child.text);
          const local = top.find((s) => declared(s) === child.text);
          if (local) needed.add(local);
        }
        ts.forEachChild(child, collect);
      })(node);
    }
    const imports = module.statements
      .filter(ts.isImportDeclaration)
      .filter((s) => !s.moduleSpecifier.text.startsWith("./"))
      .map((s) => {
        const names = s.importClause.namedBindings.elements.filter((n) =>
          identifiers.has(n.name.text),
        );
        if (
          s.moduleSpecifier.text === "react" &&
          !names.some((n) => n.name.text === "CSSProperties")
        )
          return (
            "import { " +
            [...names.map((n) => n.getText(module)), "type CSSProperties"].join(
              ", ",
            ) +
            ' } from "react";'
          );
        return names.length
          ? "import { " +
              names.map((n) => n.getText(module)).join(", ") +
              " } from " +
              s.moduleSpecifier.getText(module) +
              ";"
          : "";
      })
      .filter(Boolean);
    imports.push('import "./' + id + '.css";');
    const icons = iconsFor(module, identifiers);
    const body = [
      shell,
      panel,
      ...(group === "layout" ? [layCore] : []),
      ...(group === "charts" ? [dotCore] : []),
      ...(group === "mate" ? [mateCore] : []),
      ...icons,
      // Only what the file imports from the canvas module, so a local name
      // such as noise never pulls in a drawing with the same name.
      ...canvasFor(
        module.statements
          .filter(ts.isImportDeclaration)
          .filter((s) => s.moduleSpecifier.text === "./canvas.js")
          .flatMap((s) => s.importClause.namedBindings.elements)
          .filter((n) => !n.isTypeOnly)
          .map((n) => n.name.text),
      ),
      ...top.filter((s) => needed.has(s)).map((s) => s.getText(module)),
    ];
    // Layout rules are shared and live in the theme file.
    const layout = group === "layout";
    if (!layout && !styles[name]) throw Error("Missing styles for " + name);
    registry[id] = {
      name,
      source:
        '"use client";\n' +
        withReact(imports, icons).join("\n") +
        "\n\n" +
        body.join("\n\n") +
        "\n",
      style: layout
        ? '@import "./capitano-theme.css";\n' + styles.motion + styles.Enter
        : styles.base +
          styles.Panel +
          (group === "charts" ? styles.Dots + styles.DotReadout : "") +
          (borrows[name] ? styles[borrows[name]] : "") +
          styles[name] +
          styles.motion +
          styles.Enter,
    };
  }
}
const parse = (file) =>
  ts.createSourceFile(
    file,
    readFileSync("lib/" + file, "utf8"),
    ts.ScriptTarget.Latest,
    true,
    ts.ScriptKind.TSX,
  );
const pick = (module, only) =>
  module.statements
    .filter(
      (s) =>
        !ts.isImportDeclaration(s) &&
        !ts.isExpressionStatement(s) &&
        (!only || only.includes(label(s))),
    )
    .map((s) => s.getFullText(module).trim());
registry["cap-icon"] = {
  name: "CapIcon",
  source:
    [
      '"use client";',
      'import { useEffect, useId, useState, type SVGProps, type CSSProperties } from "react";\nimport "./cap-icon.css";',
      shell,
      ...pick(glyphs),
      ...pick(parse("icons.tsx"), [
        "iconSets",
        "IconName",
        "IconMode",
        "masks",
        "asciiText",
      ]),
      ...pick(parse("glyphs-extra.ts")),
      ...pick(parse("cap-icon.tsx")),
    ].join("\n\n") + "\n",
  style: styles.CapIcon + styles.AsciiIcon + styles.motion + styles.Enter,
};
// Tokens, themes, materials and utility classes live in one shared file. Every
// component that reads them imports it, and bundlers load it once.
registry.$theme = {
  name: "Theme",
  source: "",
  style:
    styles.Tokens +
    styles.Themes +
    styles.Materials +
    styles.Utilities +
    styles.Layout,
};
for (const [id, entry] of Object.entries(registry))
  if (
    id !== "$theme" &&
    /--cap-/.test(entry.style ?? "") &&
    !entry.style.startsWith("@import")
  )
    entry.style = '@import "./capitano-theme.css";\n' + entry.style;
// Vue and Svelte copies of the canvas components. Each is a small wrapper
// around the shared drawing file, which the CLI writes next to it once.
{
  const { inkScenes } = await import("./package/canvas.js");
  registry.$canvas = {
    name: "Canvas",
    source: readFileSync("package/canvas.js", "utf8"),
  };
  const scenes = {
    "ascii-knot": "knot",
    "ascii-terrain": "terrain",
    "thinking-bloom": "bloom",
    "ascii-donut": "donut",
    "ascii-rain": "rain",
    "ascii-globe": "globe",
    "ascii-ripple": "ripple",
    "star-warp": "warp",
    "aurora-veil": "veil",
    "orbit-swarm": "swarm",
    "grid-pulse": "grid",
  };
  for (const [id, scene] of Object.entries(scenes)) {
    if (!registry[id] || !inkScenes[scene]) throw Error("No scene for " + id);
    const label = inkScenes[scene].label + " paused";
    registry[id].vue = `<script setup>
import { onBeforeUnmount, onMounted, ref, watch } from "vue";
import { mountScene } from "./capitano-canvas.js";
import "./${id}.css";

const props = defineProps({
  color: { type: String, default: undefined },
  reach: { type: Number, default: undefined },
  speed: { type: Number, default: undefined },
  density: { type: Number, default: undefined },
  paused: { type: Boolean, default: false },
});
const emit = defineEmits(["update:paused"]);
const canvas = ref(null);
const held = ref(props.paused);
let handle;
const options = () => ({
  color: props.color,
  reach: props.reach,
  speed: props.speed,
  density: props.density,
  paused: held.value,
});
function toggle() {
  held.value = !held.value;
  emit("update:paused", held.value);
}
watch(
  () => props.paused,
  (value) => (held.value = value),
);
onMounted(() => {
  handle = mountScene(canvas.value, "${scene}", options());
});
watch(options, (next) => handle?.update(next));
onBeforeUnmount(() => handle?.destroy());
</script>

<template>
  <button
    class="cu-ink"
    type="button"
    aria-label="${label}"
    :aria-pressed="held"
    @click="toggle"
  >
    <canvas ref="canvas" aria-hidden="true" width="540" height="360" />
  </button>
</template>
`;
    registry[id].svelte = `<script>
  import { mountScene } from "./capitano-canvas.js";
  import "./${id}.css";

  export let color = undefined;
  export let reach = undefined;
  export let speed = undefined;
  export let density = undefined;
  export let paused = false;

  function scene(node, options) {
    const handle = mountScene(node, "${scene}", options);
    return {
      update: (next) => handle.update(next),
      destroy: () => handle.destroy(),
    };
  }
</script>

<button
  class="cu-ink"
  type="button"
  aria-label="${label}"
  aria-pressed={paused}
  on:click={() => (paused = !paused)}
>
  <canvas
    use:scene={{ color, reach, speed, density, paused }}
    aria-hidden="true"
    width="540"
    height="360"
  ></canvas>
</button>
`;
  }
  for (const [id, orb] of [
    ["dot-orb", true],
    ["particle-wave", false],
  ]) {
    if (!registry[id]) throw Error("No field for " + id);
    const width = orb ? "min(90%, 240px)" : "100%";
    registry[id].vue = `<script setup>
import { onBeforeUnmount, onMounted, ref, watch } from "vue";
import { mountField } from "./capitano-canvas.js";
import "./${id}.css";

const props = defineProps({
  color: { type: String, default: undefined },
  reach: { type: Number, default: undefined },
  dotSize: { type: Number, default: undefined },
  amplitude: { type: Number, default: undefined },
  speed: { type: Number, default: undefined },
});
const canvas = ref(null);
let handle;
const options = () => ({
  orb: ${orb},
  color: props.color,
  reach: props.reach,
  dotSize: props.dotSize,
  amplitude: props.amplitude,
  speed: props.speed,
});
onMounted(() => {
  handle = mountField(canvas.value, options());
});
watch(options, (next) => handle?.update(next));
onBeforeUnmount(() => handle?.destroy());
</script>

<template>
  <canvas
    ref="canvas"
    class="cu-field"
    aria-hidden="true"
    style="width: ${width}; max-height: 100%"
  />
</template>
`;
    registry[id].svelte = `<script>
  import { mountField } from "./capitano-canvas.js";
  import "./${id}.css";

  export let color = undefined;
  export let reach = undefined;
  export let dotSize = undefined;
  export let amplitude = undefined;
  export let speed = undefined;

  function field(node, options) {
    const handle = mountField(node, options);
    return {
      update: (next) => handle.update(next),
      destroy: () => handle.destroy(),
    };
  }
</script>

<canvas
  use:field={{ orb: ${orb}, color, reach, dotSize, amplitude, speed }}
  class="cu-field"
  aria-hidden="true"
  style="width: ${width}; max-height: 100%"
></canvas>
`;
  }
}
// The same shared file, for pages that do not use React.
writeFileSync("package/theme.css", registry.$theme.style);
writeFileSync("package/registry.json", JSON.stringify(registry, null, 2));

// The same styles in small files, for apps that use a few components and do
// not want all of styles.css: css/base.css once, then one file per component.
{
  const { mkdirSync, rmSync } = await import("node:fs");
  rmSync("package/css", { recursive: true, force: true });
  mkdirSync("package/css");
  const common = [
    styles.base,
    styles.Panel,
    styles.motion,
    styles.Enter,
    styles.AgentMotion,
  ];
  writeFileSync(
    "package/css/base.css",
    '@import "../theme.css";\n' + common.join(""),
  );
  for (const [id, entry] of Object.entries(registry)) {
    if (id.startsWith("$") || !entry.style) continue;
    let own = entry.style.replace('@import "./capitano-theme.css";\n', "");
    for (const block of common) own = own.split(block).join("");
    // Layout pieces are styled by the theme file alone.
    if (own.trim()) writeFileSync("package/css/" + id + ".css", own);
  }
}

// Every file the build writes must be listed in package.json "files", or it is
// left out of the published package and imports of it break for consumers.
{
  const { readdirSync } = await import("node:fs");
  const listed = new Set(
    JSON.parse(readFileSync("package/package.json", "utf8")).files,
  );
  const missing = readdirSync("package").filter(
    (f) => /\.(js|d\.ts|css)$/.test(f) && !listed.has(f),
  );
  if (missing.length)
    throw Error("Not in package.json files: " + missing.join(", "));
}
