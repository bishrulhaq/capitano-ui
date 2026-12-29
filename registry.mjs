// Build standalone examples from the same declarations used in the package.
import ts from "typescript";
import { readFileSync, writeFileSync } from "node:fs";
const parse = (file) =>
  ts.createSourceFile(
    file,
    readFileSync("lib/" + file, "utf8"),
    ts.ScriptTarget.Latest,
    true,
    file.endsWith("x") ? ts.ScriptKind.TSX : ts.ScriptKind.TS,
  );
// A whole module without its imports, to paste into a standalone file.
const whole = (file) => {
  const source = parse(file);
  return source.statements
    .filter((s) => !ts.isImportDeclaration(s))
    .map((s) => s.getFullText(source).trim())
    .join("\n\n");
};
// The package imports of a module, cut down to the names a file uses. Every
// standalone file needs CSSProperties, also when its module does not.
const importsFor = (module, identifiers) =>
  module.statements
    .filter(ts.isImportDeclaration)
    .filter((s) => !s.moduleSpecifier.text.startsWith("./"))
    .map((s) => {
      const used = s.importClause.namedBindings.elements.filter((n) =>
        identifiers.has(n.name.text),
      );
      const names = used.map((n) => n.getText(module));
      if (
        s.moduleSpecifier.text === "react" &&
        !used.some((n) => n.name.text === "CSSProperties")
      )
        names.push("type CSSProperties");
      return names.length
        ? `import { ${names.join(", ")} } from ${s.moduleSpecifier.getText(module)};`
        : "";
    })
    .filter(Boolean);
// Shared entrance and speed helpers are copied into every standalone file.
const shell = whole("motion.ts");
// Each standalone file gets the drawing code and only the icons it uses.
const glyphs = parse("glyphs.tsx");
const label = (s) =>
  s.name?.text ?? s.declarationList?.declarations[0].name.text;
// The canvas drawings live in their own module with no framework in it. A
// standalone file gets only the drawings and helpers its component reaches.
const canvas = parse("canvas.ts");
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
// Components that are drawn by a helper take their styles from it.
const drawnBy = ["Activity", "InkCanvas", "Bars", "Field"];
const hooks = parse("use-initial.ts").statements;
const registry = {};
for (const module of ["cards", "controls", "glass", "art", "agents"].map(
  (group) => parse(group + ".tsx"),
)) {
  const top = [...hooks, ...module.statements].filter((s) => s.name);
  for (const fn of module.statements.filter(
    (s) =>
      ts.isFunctionDeclaration(s) &&
      s.modifiers?.some((m) => m.kind === ts.SyntaxKind.ExportKeyword),
  )) {
    const name = fn.name.text;
    const id = name.replace(/([a-z])([A-Z])/g, "$1-$2").toLowerCase();
    // Collect identifiers from declarations only. Text such as "Pause" in a
    // button caption must not pull a similarly named icon into a source file.
    const identifiers = new Set(["CSSProperties"]);
    const needed = new Set([fn]);
    for (const node of needed)
      (function collect(child) {
        if (ts.isIdentifier(child)) {
          identifiers.add(child.text);
          const local = top.find((s) => label(s) === child.text);
          if (local) needed.add(local);
        }
        ts.forEachChild(child, collect);
      })(node);
    const icons = iconsFor(module, identifiers);
    const body = [
      shell,
      ...icons,
      ...canvasFor([...identifiers]),
      ...top
        .filter((s) => needed.has(s))
        .map((s) =>
          hooks.includes(s) ? s.getText().replace(/^export /, "") : s.getText(),
        ),
    ].join("\n\n");
    const imports = importsFor(module, identifiers);
    const key = drawnBy.find((helper) => identifiers.has(helper)) ?? name;
    if (!styles[key] && key !== "Field")
      throw Error("Missing styles for " + name);
    const style =
      key === "Field"
        ? styles.motion + styles.Enter
        : styles.base +
          styles[key] +
          (key === "Activity" ? styles.AgentMotion : "") +
          styles.motion +
          styles.Enter;
    imports.push('import "./' + id + '.css";');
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
const panel = whole("panel.ts");
// The framework-free layout code, copied in with every layout piece.
const layCore = whole("layout-core.ts");
// The framework-free chart code, copied in with every dot chart.
const dotCore = whole("dots-core.ts");
// The framework-free Shipmate code, copied in with the component.
const mateCore = whole("mate-core.ts");
// Styles a component borrows from another one.
const borrows = {
  AvatarGroup: ["Avatar"],
  SpotlightCard: ["BentoGrid"],
  IconButton: ["Button"],
  SelectField: ["TextField"],
  NumberField: ["TextField"],
  CodeField: ["TextField"],
  ToggleGroup: ["Toggle"],
  FileButton: ["Button"],
  Dialog: ["Button"],
  Popover: ["DropMenu"],
  Stat: ["DotFigure"],
  PageHeader: ["BarLook"],
  Toolbar: ["BarLook"],
};
// Framework-free modules that are copied in with what imports from them.
const cores = Object.fromEntries(
  [
    "basic",
    "float",
    "commands",
    "form-core",
    "toast",
    "mosaic",
    "dots-svg",
  ].map((name) => [name, whole(name + ".ts")]),
);
// What a core itself imports from another one.
const coreNeeds = { commands: ["float"] };
const coresFor = (module, identifiers) => {
  const wanted = module.statements
    .filter(ts.isImportDeclaration)
    .filter((s) => {
      const name = s.moduleSpecifier.text.slice(2, -3);
      return (
        Object.hasOwn(cores, name) &&
        s.importClause.namedBindings.elements.some((n) =>
          identifiers.has(n.name.text),
        )
      );
    })
    .map((s) => s.moduleSpecifier.text.slice(2, -3));
  const all = wanted.flatMap((name) => [...(coreNeeds[name] ?? []), name]);
  return [...new Set(all)].map((name) => cores[name]);
};
for (const group of [
  "chat",
  "app",
  "landing",
  "charts",
  "showpiece",
  "mate",
  "layout",
  "basics",
  "fields",
  "surfaces",
  "overlays",
]) {
  const module = parse(group + ".tsx");
  const top = module.statements.filter(
    (s) => !ts.isImportDeclaration(s) && label(s),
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
          const local = top.find((s) => label(s) === child.text);
          if (local) needed.add(local);
        }
        ts.forEachChild(child, collect);
      })(node);
    }
    const imports = importsFor(module, identifiers);
    imports.push('import "./' + id + '.css";');
    const icons = iconsFor(module, identifiers);
    const body = [
      shell,
      panel,
      ...(group === "layout" ? [layCore] : []),
      ...(group === "charts" ? [dotCore] : []),
      ...(group === "mate" ? [mateCore] : []),
      ...coresFor(module, identifiers),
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
          (borrows[name] ?? []).map((other) => styles[other]).join("") +
          styles[name] +
          styles.motion +
          styles.Enter,
    };
  }
}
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

  let { color, reach, speed, density, paused = $bindable(false) } = $props();
  let canvas;
  let handle;

  $effect(() => {
    handle = mountScene(canvas, "${scene}", {});
    return () => handle.destroy();
  });
  $effect(() => handle.update({ color, reach, speed, density, paused }));
</script>

<button
  class="cu-ink"
  type="button"
  aria-label="${label}"
  aria-pressed={paused}
  onclick={() => (paused = !paused)}
>
  <canvas bind:this={canvas} aria-hidden="true" width="540" height="360"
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

  let { color, reach, dotSize, amplitude, speed } = $props();
  let canvas;
  let handle;

  $effect(() => {
    handle = mountField(canvas, { orb: ${orb} });
    return () => handle.destroy();
  });
  $effect(() =>
    handle.update({ orb: ${orb}, color, reach, dotSize, amplitude, speed }),
  );
</script>

<canvas
  bind:this={canvas}
  class="cu-field"
  aria-hidden="true"
  style="width: ${width}; max-height: 100%"
></canvas>
`;
  }
}
// The same shared file, for pages that do not use React.
writeFileSync("package/theme.css", registry.$theme.style);
// The signs of dot figures, for a server that draws them itself.
{
  const { dotSigns } = await import("./package/dots-svg.js");
  const signs = Object.fromEntries(
    Object.entries(dotSigns).map(([sign, rows]) => [sign, rows.split(" ")]),
  );
  writeFileSync("package/dot-signs.json", JSON.stringify(signs, null, 2));
}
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
  const fileOf = (name) =>
    name.replace(/([a-z])([A-Z])/g, "$1-$2").toLowerCase();
  writeFileSync("package/css/bar-look.css", styles.BarLook);
  for (const [id, entry] of Object.entries(registry)) {
    if (id.startsWith("$") || !entry.style) continue;
    let own = entry.style.replace('@import "./capitano-theme.css";\n', "");
    for (const block of common) own = own.split(block).join("");
    // What it takes from another part stays in the file of that part, so that
    // a page with both does not get the same rules twice.
    for (const other of [...(borrows[entry.name] ?? [])].reverse())
      own =
        '@import "./' +
        fileOf(other) +
        '.css";\n' +
        own.split(styles[other]).join("");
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
