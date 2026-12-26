// Makes the Vue and Svelte versions of the React components. Runs after the
// library is built, as the last step of `npm run library`:
//   1. bundles the small React stand-in (Preact) into package/parts/runtime.js
//   2. copies the built component files so that they import it, not React
//   3. reads every component's props from its TypeScript types and writes a
//      Vue component, a Svelte component and their types from that
// Nothing is listed by hand here, so a new component or prop shows up in all
// three frameworks at once.
import {
  copyFileSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import ts from "typescript";
import { build } from "vite";

const root = dirname(fileURLToPath(import.meta.url));
const pkg = join(root, "package");
const parts = join(pkg, "parts");
const svelte = join(pkg, "svelte");
for (const dir of [parts, svelte]) {
  rmSync(dir, { recursive: true, force: true });
  mkdirSync(dir, { recursive: true });
}
const note = "Written by parts.mjs. Do not edit.";

// 1. The runtime.
const license = readFileSync(
  join(
    dirname(fileURLToPath(import.meta.resolve("preact/package.json"))),
    "LICENSE",
  ),
  "utf8",
).trim();
const bundled = await build({
  configFile: false,
  logLevel: "error",
  root,
  build: {
    write: false,
    minify: true,
    lib: { entry: join(root, "lib/parts/runtime.js"), formats: ["es"] },
  },
});
const [chunk] = (Array.isArray(bundled) ? bundled[0] : bundled).output;
writeFileSync(
  join(parts, "runtime.js"),
  "/*! Contains Preact (https://preactjs.com).\n" +
    license +
    "\n*/\n" +
    chunk.code,
);

// 2. The component files: those that import React, and those that import one
// of these. The rest have no framework in them and are shared.
const built = readdirSync(pkg).filter(
  (name) => name.endsWith(".js") && !["vue.js", "svelte.js"].includes(name),
);
const sources = new Map(
  built.map((name) => [name, readFileSync(join(pkg, name), "utf8")]),
);
// Whole statements at the start of a line, as sample code in a string can hold
// the word "from" as well.
const statement = /^((?:import\s|export\s*[{*])[^;"'=(]*\bfrom )"([^"]+)"/gm;
const importsOf = (code) =>
  [...code.matchAll(statement)].map((match) => match[2]);
const needs = new Set(
  built.filter((name) =>
    importsOf(sources.get(name)).some((from) => /^react(\/|$)/.test(from)),
  ),
);
for (let size = -1; size !== needs.size;) {
  size = needs.size;
  for (const name of built)
    if (importsOf(sources.get(name)).some((from) => needs.has(from.slice(2))))
      needs.add(name);
}
for (const name of needs)
  writeFileSync(
    join(parts, name),
    sources
      .get(name)
      .replace(/^"use client";\n/, "")
      .replace(statement, (_, start, from) => {
        if (/^react(\/jsx-runtime)?$/.test(from))
          return start + '"./runtime.js"';
        if (!from.startsWith("./"))
          throw new Error(
            name + " imports " + from + ", which has no stand-in",
          );
        return start + (needs.has(from.slice(2)) ? `"${from}"` : `".${from}"`);
      }),
  );
for (const name of ["attributes.js", "bridge.js", "vue-part.js"])
  copyFileSync(join(root, "lib/parts", name), join(parts, name));
for (const name of [
  "Part.svelte",
  "Spot.svelte",
  "Layout.svelte",
  "Theme.svelte",
])
  copyFileSync(join(root, "lib/parts", name), join(svelte, name));

// 3. The props.
const program = ts.createProgram([join(root, "lib/index.tsx")], {
  jsx: ts.JsxEmit.ReactJSX,
  strict: true,
  skipLibCheck: true,
  module: ts.ModuleKind.ESNext,
  moduleResolution: ts.ModuleResolutionKind.Bundler,
  target: ts.ScriptTarget.ES2020,
});
const checker = program.getTypeChecker();
const entry = program.getSourceFile(join(root, "lib/index.tsx"));
const lib = join(root, "lib") + "/";
const ours = (declaration) =>
  !!declaration && declaration.getSourceFile().fileName.startsWith(lib);

// Named types that props mention, written out once.
const named = new Map();
const long = ts.TypeFormatFlags.NoTruncation;
function write(node) {
  const text = node.getText();
  const visit = (child) => {
    if (ts.isTypeReferenceNode(child) && ts.isIdentifier(child.typeName))
      remember(child.typeName);
    ts.forEachChild(child, visit);
  };
  visit(node);
  return text.replace(/\bReactNode\b/g, "Content");
}
function remember(identifier) {
  const name = identifier.text;
  if (name === "ReactNode" || named.has(name)) return;
  let symbol = checker.getSymbolAtLocation(identifier);
  if (symbol && symbol.flags & ts.SymbolFlags.Alias)
    symbol = checker.getAliasedSymbol(symbol);
  const declaration = symbol?.declarations?.[0];
  if (!ours(declaration)) return;
  named.set(name, "");
  // A type worked out from a value, such as the list of icon names, is
  // spelled out in full.
  const text = ts.isTypeAliasDeclaration(declaration)
    ? /\b(typeof|keyof)\b/.test(declaration.type.getText())
      ? checker.typeToString(
          checker.getDeclaredTypeOfSymbol(symbol),
          undefined,
          long | ts.TypeFormatFlags.InTypeAlias,
        )
      : write(declaration.type)
    : ts.isInterfaceDeclaration(declaration)
      ? "{ " + declaration.members.map((m) => write(m)).join(" ") + " }"
      : undefined;
  if (text === undefined) throw new Error("Cannot write the type " + name);
  named.set(name, text);
}

const components = [];
for (const exported of checker.getExportsOfModule(
  checker.getSymbolAtLocation(entry),
)) {
  const { name } = exported;
  const symbol =
    exported.flags & ts.SymbolFlags.Alias
      ? checker.getAliasedSymbol(exported)
      : exported;
  if (!/^[A-Z]/.test(name) || !(symbol.flags & ts.SymbolFlags.Function))
    continue;
  const signature = checker
    .getTypeOfSymbolAtLocation(symbol, entry)
    .getCallSignatures()[0];
  const [parameter] = signature.getParameters();
  const file = symbol.declarations[0]
    .getSourceFile()
    .fileName.slice(lib.length)
    .replace(/\.tsx?$/, "");
  const spec = {
    props: [],
    flags: [],
    nodes: [],
    many: [],
    lists: {},
    events: [],
  };
  const members = [];
  const properties = parameter
    ? checker.getTypeOfSymbolAtLocation(parameter, entry).getProperties()
    : [];
  for (const property of properties) {
    const key = property.name;
    const declaration = property.valueDeclaration ?? property.declarations?.[0];
    // className and style have their own spelling in each framework. Props
    // that only come from React's own list of SVG attributes stay out.
    if (!ours(declaration) || ["className", "style"].includes(key)) continue;
    const text = declaration.type.getText();
    const type = checker.getNonNullableType(
      checker.getTypeOfSymbolAtLocation(property, entry),
    );
    if (/^on[A-Z]/.test(key)) spec.events.push(key);
    else if (text === "ReactNode" || text === "ReactNode[]") {
      if (key === "children" || text === "ReactNode") spec.nodes.push(key);
      if (text === "ReactNode[]") {
        if (key === "children") spec.many.push(key);
        else spec.lists[key] = true;
      }
      if (key !== "children") spec.props.push(key);
    } else {
      spec.props.push(key);
      const kinds = type.isUnion() ? type.types : [type];
      if (kinds.some((kind) => kind.flags & ts.TypeFlags.BooleanLike))
        spec.flags.push(key);
      if (checker.isArrayType(type)) {
        const [item] = checker.getTypeArguments(type);
        const content = item
          .getProperties()
          .filter((p) => p.valueDeclaration?.type?.getText() === "ReactNode")
          .map((p) => p.name);
        if (content.length) spec.lists[key] = content;
      }
    }
    const about = ts.displayPartsToString(
      property.getDocumentationComment(checker),
    );
    if (key === "children") continue;
    members.push(
      (about ? "  /** " + about.replace(/\s*\n\s*/g, " ") + " */\n" : "") +
        "  " +
        key +
        (property.flags & ts.SymbolFlags.Optional ? "?" : "") +
        ": " +
        write(declaration.type) +
        ";",
    );
  }
  if (spec.events.includes("onChange")) {
    const value = ["checked", "value", "initial"].find((key) =>
      spec.props.includes(key),
    );
    if (value) spec.model = [value, "onChange"];
  }
  components.push({ name, file, spec, members });
}

const specText = (spec) => JSON.stringify(spec);
const types = [
  "// " + note,
  `/** Attributes that go onto the element of a component. */
export type Attributes = {
  id?: string;
  title?: string;
  role?: string;
  tabindex?: number | string;
  hidden?: boolean | "until-found";
  dir?: "ltr" | "rtl" | "auto";
  lang?: string;
  inert?: boolean;
  draggable?: boolean | "true" | "false";
  translate?: "yes" | "no";
  spellcheck?: boolean | "true" | "false";
  accesskey?: string;
};`,
  "/** What a prop that holds content takes. Each framework adds its own. */",
  ...components.map(
    ({ name, members }) =>
      `export interface ${name}Props<Content = string | number> {\n${members.join("\n")}\n}`,
  ),
];
const usesContent = [...named].filter(([, text]) => /\bContent\b/.test(text));
for (const [name, text] of named)
  types.push(
    usesContent.some(([other]) => other === name)
      ? `export type ${name}<Content = string | number> = ${text};`
      : `export type ${name} = ${text};`,
  );
// A named type with content in it has to be told what content is.
let typeText = types.join("\n\n") + "\n";
for (const [name] of usesContent)
  typeText = typeText.replace(
    new RegExp(`(?<!type )\\b${name}\\b(?!<)`, "g"),
    name + "<Content>",
  );
writeFileSync(join(parts, "types.d.ts"), typeText);

// Vue. Components that vue.js draws itself are left to it.
const native = new Set(
  [
    ...readFileSync(join(pkg, "vue.js"), "utf8").matchAll(
      /^export const (\w+) =/gm,
    ),
  ].map((match) => match[1]),
);
const forVue = components.filter(
  ({ name }) => name !== "Theme" && !native.has(name),
);
const byFile = (list) =>
  [...new Set(list.map(({ file }) => file))].map(
    (file) =>
      `import {\n${list
        .filter((c) => c.file === file)
        .map(({ name }) => `  ${name} as ${name}Part,`)
        .join("\n")}\n} from "./${file}.js";`,
  );
writeFileSync(
  join(parts, "vue.js"),
  [
    "// " + note,
    'import { vuePart } from "./vue-part.js";',
    ...byFile(forVue),
    ...forVue.map(
      ({ name, spec }) =>
        `export const ${name} = /*#__PURE__*/ vuePart("${name}", ${name}Part, ${specText(spec)});`,
    ),
  ].join("\n") + "\n",
);
const slotNames = ({ spec }) =>
  spec.nodes.map((key) => (key === "children" ? "default" : key));
writeFileSync(
  join(parts, "vue.d.ts"),
  `// ${note}
import type {
  AllowedComponentProps,
  Component,
  ComponentCustomProps,
  VNodeProps,
} from "vue";
import type * as P from "./types.js";
/** Text or a component. A function that returns h() counts as one. */
export type VueContent = string | number | Component;
type Part<Props, Slots extends string = never> = new () => {
  $props: Props &
    Omit<P.Attributes, keyof Props> &
    AllowedComponentProps &
    ComponentCustomProps &
    VNodeProps;
  $slots: { [Name in Slots]?: () => any };
};
type Model<Value> = {
  modelValue?: Value;
  "onUpdate:modelValue"?: (value: Value) => void;
};
${forVue
  .map((component) => {
    const slots = slotNames(component)
      .map((slot) => `"${slot}"`)
      .join(" | ");
    const model = component.spec.model
      ? ` & Model<NonNullable<P.${component.name}Props["${component.spec.model[0]}"]>>`
      : "";
    return `export declare const ${component.name}: Part<${partial(component)}${model}${slots && ", " + slots}>;`;
  })
  .join("\n")}
`,
);
// With v-model or a slot, the prop it stands in for may be left out.
function partial({ name, spec }, content = "VueContent") {
  const type = `P.${name}Props<${content}>`;
  const open = [...spec.nodes.filter((key) => key !== "children")];
  return open.length
    ? `Omit<${type}, ${open.map((key) => `"${key}"`).join(" | ")}> & Partial<Pick<${type}, ${open.map((key) => `"${key}"`).join(" | ")}>>`
    : type;
}

// Svelte. One file per component, and an index that exports them all.
const layout = components.filter(({ file }) => file === "layout");
const forSvelte = components.filter(
  ({ name, file }) => name !== "Theme" && file !== "layout",
);
for (const { name } of layout)
  writeFileSync(
    join(svelte, name + ".svelte"),
    `<!-- ${note} -->
<script>
  import Layout from "./Layout.svelte";
  let props = $props();
</script>

<Layout piece="${name.toLowerCase()}" given={props} />
`,
  );
for (const { name, file, spec } of forSvelte) {
  // bind:checked where the component has it, and bind:value elsewhere.
  const bound =
    spec.model && (spec.model[0] === "checked" ? "checked" : "value");
  writeFileSync(
    join(svelte, name + ".svelte"),
    `<!-- ${note} -->
<script module>
  const spec = ${specText(spec)};
</script>

<script>
  import Part from "./Part.svelte";
  import { ${name} } from "../parts/${file}.js";
  let ${bound ? `{ ${bound} = $bindable(), ...props }` : "props"} = $props();
</script>

<Part component={${name}} {spec} given={props}${
      bound
        ? `${bound === "value" ? " {value}" : ` value={${bound}}`} set={(next) => (${bound} = next)}`
        : ""
    } />
`,
  );
}
writeFileSync(
  join(svelte, "index.js"),
  "// " +
    note +
    '\nexport * from "../svelte.js";\n' +
    components
      .map(
        ({ name }) => `export { default as ${name} } from "./${name}.svelte";`,
      )
      .join("\n") +
    "\n",
);
writeFileSync(
  join(svelte, "index.d.ts"),
  `// ${note}
import type { Component, Snippet } from "svelte";
import type { ClassValue, DOMAttributes } from "svelte/elements";
import type * as P from "../parts/types.js";
export * from "../svelte.js";
/** Text or a snippet. */
export type SvelteContent = string | number | Snippet;
type Common = {
  class?: ClassValue;
  style?: string | Record<string, string | number>;
  [name: \`data-\${string}\`]: unknown;
  [name: \`aria-\${string}\`]: unknown;
};
// onclick works as well as onClick, and so does every event of the browser.
type Lower<Props> = {
  [Name in keyof Props as Name extends \`on\${string}\`
    ? Lowercase<Name>
    : never]: Props[Name];
};
type Part<Props, Bound extends string = ""> = Component<
  Props &
    Common &
    Omit<P.Attributes, keyof Props> &
    Lower<Props> &
    Omit<DOMAttributes<HTMLElement>, keyof Lower<Props> | keyof Props | "children">,
  {},
  Bound
>;
${components
  .map((component) => {
    const { name, spec } = component;
    const bound =
      spec.model && (spec.model[0] === "checked" ? "checked" : "value");
    const extra =
      (spec.nodes.includes("children") ? " & { children?: Snippet }" : "") +
      (bound
        ? ` & { ${bound}?: NonNullable<P.${name}Props["${spec.model[0]}"]> }`
        : "");
    return `export declare const ${name}: Part<P.${name}Props<SvelteContent>${extra}${bound ? `, "${bound}"` : ""}>;`;
  })
  .join("\n")}
`,
);
console.log(
  `Made ${forVue.length} Vue and ${components.length} Svelte components`,
);
