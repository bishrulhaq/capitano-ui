// What a project can import, write or style stays there from one version to
// the next. tests/api.json lists every public name that was ever shipped: a
// name that is gone fails here, and a new one has to be written down.
//   npm run library && node --test tests/unit/
//   UPDATE=1 node --test tests/unit/api.test.mjs   add the new names
// Updating only adds. To take a name away on purpose, delete it from
// tests/api.json by hand and say so in the changelog.
import assert from "node:assert/strict";
import { readFileSync, readdirSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { test } from "node:test";
import ts from "typescript";

const pkg = fileURLToPath(new URL("../../package/", import.meta.url));
const list = new URL("../api.json", import.meta.url);
const read = (name) => readFileSync(pkg + name, "utf8");
const manifest = JSON.parse(read("package.json"));

function current() {
  const found = {};
  const add = (group, names) => (found[group] = [...new Set(names)].sort());

  // Every name an entry point exports, types included.
  const entries = Object.entries(manifest.exports)
    .filter(([path, to]) => to.types && !path.includes("*"))
    .map(([path, to]) => [path, pkg + to.types.slice(2)]);
  const types = pkg + "parts/types.d.ts";
  const program = ts.createProgram(
    [...entries.map(([, file]) => file), types],
    {
      module: ts.ModuleKind.ESNext,
      moduleResolution: ts.ModuleResolutionKind.Bundler,
      jsx: ts.JsxEmit.ReactJSX,
      skipLibCheck: true,
      noEmit: true,
    },
  );
  const checker = program.getTypeChecker();
  const exportsOf = (file) => {
    const symbol = checker.getSymbolAtLocation(program.getSourceFile(file));
    return symbol ? checker.getExportsOfModule(symbol) : [];
  };
  for (const [path, file] of entries)
    add(
      "import " + path,
      exportsOf(file).map((symbol) => symbol.name),
    );

  // The props of each component, as Vue, Svelte and the tags take them.
  for (const symbol of exportsOf(types)) {
    if (!symbol.name.endsWith("Props")) continue;
    const props = checker
      .getDeclaredTypeOfSymbol(symbol)
      .getProperties()
      .map((prop) => prop.name);
    if (props.length) add("props " + symbol.name.slice(0, -5), props);
  }

  add("paths", Object.keys(manifest.exports));
  add("add", Object.keys(JSON.parse(read("registry.json"))));
  const files = (folder, end) =>
    readdirSync(pkg + folder)
      .filter((name) => name.endsWith(end))
      .map((name) => name.slice(0, -end.length));
  add(
    "tags",
    files("elements", ".js")
      .filter((name) => name !== "all")
      .map((name) => "cap-" + name),
  );
  add("svelte files", files("svelte", ".svelte"));
  add("css files", files("css", ".css"));

  // Class names are what plain HTML is written with, and properties are what
  // a theme sets.
  const css = read("styles.css").replace(/\/\*[\s\S]*?\*\//g, "");
  add("classes", css.match(/\.c(?:u|ap)-[\w-]+/g));
  add("properties", css.match(/--c(?:u|ap)-[\w-]+/g));
  return found;
}

const words = (text) => (text ? text.split(" ") : []);

test("no public name was lost, and each new one is written down", () => {
  const now = current();
  const kept = JSON.parse(readFileSync(list, "utf8"));
  if (process.env.UPDATE) {
    for (const [group, names] of Object.entries(now))
      kept[group] = [...new Set([...words(kept[group]), ...names])]
        .sort()
        .join(" ");
    const sorted = Object.fromEntries(
      Object.keys(kept)
        .sort()
        .map((group) => [group, kept[group]]),
    );
    writeFileSync(list, JSON.stringify(sorted, null, 2) + "\n");
    return;
  }
  const lost = [];
  const unlisted = [];
  for (const group of new Set([...Object.keys(kept), ...Object.keys(now)])) {
    const before = words(kept[group]);
    const after = now[group] ?? [];
    for (const name of before)
      if (!after.includes(name)) lost.push(group + ": " + name);
    for (const name of after)
      if (!before.includes(name)) unlisted.push(group + ": " + name);
  }
  assert.deepEqual(lost, [], "these were public and are gone");
  assert.deepEqual(
    unlisted,
    [],
    "new public names: UPDATE=1 node --test tests/unit/api.test.mjs",
  );
  assert.ok(Object.keys(now).length > 140 && now["import ."].length > 200);
});
