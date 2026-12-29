// Makes the Vue, Svelte and plain HTML versions of the React components. Runs after the
// library is built, as the last step of `npm run library`:
//   1. bundles the small React stand-in (Preact) into package/parts/runtime.js
//   2. copies the built component files so that they import it, not React
//   3. reads every component's props from its TypeScript types and writes a
//      Vue component, a Svelte component, a custom element and their types
//      from that
//   4. bundles the custom elements into one file for a <script> tag
//   5. bundles the script for plain HTML into one file
//   6. writes styles.min.css
// Nothing is listed by hand here, so a new component or prop shows up
// everywhere at once.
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
import { build, minifySync } from "vite";

const root = dirname(fileURLToPath(import.meta.url));
const pkg = join(root, "package");
const parts = join(pkg, "parts");
const svelte = join(pkg, "svelte");
const elements = join(pkg, "elements");
for (const dir of [parts, svelte, elements]) {
  rmSync(dir, { recursive: true, force: true });
  mkdirSync(dir, { recursive: true });
}
const note = "Written by parts.mjs. Do not edit.";

// 1. The runtime.
// Vite leaves the spaces in a library, as an app will minify it once more.
// These files go straight to a browser.
function squeeze(name, code) {
  const result = minifySync(name, code, { module: true });
  if (result.errors.length) throw new Error(result.errors[0].message);
  return result.code;
}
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
  (name) =>
    name.endsWith(".js") &&
    !["vue.js", "svelte.js", "elements.js"].includes(name),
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
for (const name of [
  "attributes.js",
  "bridge.js",
  "element-part.js",
  "vue-part.js",
])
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

// The types a value can have.
const choices = (type) => (type.isUnion() ? type.types : [type]);

// What an attribute can say, for the custom elements. The letters are explained
// at readAttribute in lib/parts/element-part.js.
function kindsOf(type) {
  const found = new Set();
  for (const kind of choices(type)) {
    if (kind.flags & ts.TypeFlags.BooleanLike) found.add("b");
    else if (kind.flags & ts.TypeFlags.NumberLike) found.add("n");
    else if (kind.flags & ts.TypeFlags.StringLike) found.add("s");
    else if (checker.isArrayType(kind) || checker.isTupleType(kind))
      found.add(
        choices(checker.getTypeArguments(kind)[0]).some(
          (item) => item.flags & ts.TypeFlags.StringLike,
        )
          ? "l"
          : "a",
      );
    else found.add("j");
  }
  return [...found].sort().join("");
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
  const kinds = {};
  const calls = {};
  const needs = [];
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
    if (/^on[A-Z]/.test(key)) {
      spec.events.push(key);
      calls[key] = declaration.type;
    } else if (text === "ReactNode" || text === "ReactNode[]") {
      if (key === "children" || text === "ReactNode") spec.nodes.push(key);
      if (text === "ReactNode[]") {
        if (key === "children") spec.many.push(key);
        else spec.lists[key] = true;
      }
      if (key !== "children") spec.props.push(key);
    } else {
      spec.props.push(key);
      const letters = kindsOf(type);
      // Text needs no mention.
      if (letters !== "s") kinds[key] = letters;
      const union = type.isUnion() ? type.types : [type];
      if (union.some((kind) => kind.flags & ts.TypeFlags.BooleanLike))
        spec.flags.push(key);
      if (checker.isArrayType(type)) {
        // An entry can be a word or an object. Words hold no content.
        const items = choices(checker.getTypeArguments(type)[0]).filter(
          (item) =>
            item.flags & (ts.TypeFlags.Object | ts.TypeFlags.Intersection),
        );
        const content = items.flatMap((item) =>
          item
            .getProperties()
            .filter((p) => p.valueDeclaration?.type?.getText() === "ReactNode")
            .map((p) => p.name),
        );
        if (content.length) spec.lists[key] = content;
        // Every value of a table row is content, whatever its name.
        else if (
          items.some((item) =>
            checker
              .getIndexInfoOfType(item, ts.IndexKind.String)
              ?.declaration?.type?.getText()
              .includes("ReactNode"),
          )
        )
          spec.lists[key] = "*";
      }
    }
    // A list it cannot do without. The tag waits for it.
    if (
      !(property.flags & ts.SymbolFlags.Optional) &&
      (spec.lists[key] || /^[al]$/.test(kinds[key]))
    )
      needs.push(key);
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
  components.push({ name, file, spec, members, kinds, calls, needs });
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
// Types with content in them, also through another named type.
const all = [...named];
let usesContent = [];
for (let before = -1; before !== usesContent.length;) {
  before = usesContent.length;
  const words = ["Content", ...usesContent.map(([name]) => name)];
  const mentions = new RegExp(`\\b(${words.join("|")})\\b`);
  usesContent = all.filter(([, text]) => mentions.test(text));
}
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
// Custom elements. One file per component, one that has them all for a
// bundler, and one for a <script> tag. The layout pieces are left out: they
// are classes and attributes of theme.css, which need no script.
const forHtml = forSvelte;
const tagOf = (name) =>
  "cap-" +
  name
    .replace(/^Cap(?=[A-Z])/, "")
    .replace(/(?<=[a-z])[A-Z]|(?<!^)[A-Z](?=[a-z])/g, "-$&")
    .toLowerCase();
const fileOf = (name) => tagOf(name).slice(4);
for (const { name, file, spec, kinds, needs } of forHtml) {
  writeFileSync(
    join(elements, fileOf(name) + ".js"),
    `// ${note}
import { capElement } from "../parts/element-part.js";
import { ${name} } from "../parts/${file}.js";
capElement("${tagOf(name)}", ${name}, ${specText({ ...spec, kinds, needs })});
`,
  );
  writeFileSync(
    join(elements, fileOf(name) + ".d.ts"),
    `// ${note}\nimport "./types.js";\n`,
  );
}
writeFileSync(
  join(elements, "all.js"),
  `// ${note}
import { defineCapitanoElements } from "../element.js";
${forHtml.map(({ name }) => `import "./${fileOf(name)}.js";`).join("\n")}
defineCapitanoElements();
`,
);
// What a listener finds in event.detail.
const detailOf = (node) => {
  const types = node.parameters.map(({ type }) => write(type));
  return types.length > 1 ? `[${types.join(", ")}]` : (types[0] ?? "undefined");
};
const imported = (text) =>
  text.replace(
    new RegExp(
      `(?<![\\w."'])(${[...named.keys()].join("|")})\\b(?!["'?:])`,
      "g",
    ),
    (_, type) =>
      "P." +
      type +
      (usesContent.some(([other]) => other === type) ? "<HtmlContent>" : ""),
  );
writeFileSync(
  join(elements, "types.d.ts"),
  `// ${note}
import type * as P from "../parts/types.js";
/** Text or a node of the page. */
export type HtmlContent = string | number | Node;
/** An element with the props of its component as properties. */
export type CapElement<Props, Events = {}> = {
  addEventListener<Name extends keyof Events>(
    type: Name,
    listener: (event: CustomEvent<Events[Name]>) => void,
    options?: boolean | AddEventListenerOptions,
  ): void;
} & Omit<Props, keyof HTMLElement> &
  HTMLElement;
declare global {
  interface HTMLElementTagNameMap {
${forHtml
  .map(({ name, spec, kinds, calls }) => {
    const events = spec.events.map(
      (event) =>
        `"cap-${event
          .slice(2)
          .replace(/(?!^)[A-Z]/g, "-$&")
          .toLowerCase()}": ${imported(detailOf(calls[event]))}`,
    );
    const own = spec.events.map((event) => `"${event}"`).join(" | ");
    const props = `P.${name}Props<HtmlContent>`;
    const alias =
      spec.model?.[0] === "initial"
        ? ` & { ${kinds.initial?.includes("b") ? "checked" : "value"}?: ${props}["initial"] }`
        : "";
    return `    "${tagOf(name)}": CapElement<${own ? `Omit<${props}, ${own}>` : props}${alias}${events.length ? `, { ${events.join("; ")} }` : ""}>;`;
  })
  .join("\n")}
  }
}
`,
);
writeFileSync(
  join(pkg, "elements.d.ts"),
  `// ${note}\nexport type { CapElement, HtmlContent } from "./elements/types.js";\n`,
);

// 4. One file with everything in it, which works from any address.
const whole = await build({
  configFile: false,
  logLevel: "error",
  root,
  build: {
    write: false,
    minify: true,
    target: "es2022",
    lib: { entry: join(elements, "all.js"), formats: ["es"] },
  },
});
const { output } = Array.isArray(whole) ? whole[0] : whole;
if (output.length !== 1) throw new Error("elements.js has to be one file");
writeFileSync(
  join(pkg, "elements.js"),
  "/*! Contains Preact (https://preactjs.com).\n" +
    license +
    "\n*/\n" +
    squeeze("elements.js", output[0].code),
);

// 5. The script for plain HTML in one file as well, so it can be copied alone.
const page = await build({
  configFile: false,
  logLevel: "error",
  root,
  build: {
    write: false,
    minify: true,
    target: "es2022",
    lib: { entry: join(pkg, "html.js"), formats: ["es"] },
  },
});
const [script] = (Array.isArray(page) ? page[0] : page).output;
writeFileSync(join(pkg, "html.js"), squeeze("html.js", script.code));

// 6. The styles without comments and spaces, for a <link> to a CDN. Nothing
// else changes: every rule and value stays as written, in its order. A tool
// that rewrites styles for a list of browsers took out the -webkit- twin of
// backdrop-filter, which Safari before 18 needs, and fallback values.
function squeezeCss(css) {
  // Text in quotes is set aside, so that no space in it is touched.
  const quoted = [];
  return (
    css
      .replace(
        /\/\*[\s\S]*?\*\/|"(?:[^"\\\n]|\\.)*"|'(?:[^'\\\n]|\\.)*'/g,
        (part) =>
          part.startsWith("/*") ? " " : `\0${quoted.push(part) - 1}\0`,
      )
      .replace(/\s+/g, " ")
      // "--name: ;" is an empty value, and keeps its space.
      .replace(/: (?=[;}])/g, ":\0s\0")
      .replace(/ ?([{};,]) ?/g, "$1")
      .replace(/\( /g, "(")
      .replace(/ \)/g, ")")
      .replace(/: /g, ":")
      .replace(/;}/g, "}")
      .replace(/\0s\0/g, " ")
      .trim()
      .replace(/\0(\d+)\0/g, (_, at) => quoted[at]) + "\n"
  );
}
writeFileSync(
  join(pkg, "styles.min.css"),
  squeezeCss(readFileSync(join(pkg, "styles.css"), "utf8")),
);

console.log(
  `Made ${forVue.length} Vue and ${components.length} Svelte components and ${forHtml.length} custom elements`,
);
