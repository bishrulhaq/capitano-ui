// The parts of the custom elements that need no browser. How they behave on a
// page is in elements-check.mjs.
//   npm run library && node --test tests/unit/
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import ts from "typescript";
import * as UI from "../../package/index.js";
import { readAttribute } from "../../package/parts/element-part.js";

const folder = new URL("../../package/elements/", import.meta.url);
const made = readdirSync(folder)
  .filter((name) => name.endsWith(".js") && name !== "all.js")
  .map((name) => [
    name,
    ...readFileSync(new URL(name, folder), "utf8")
      .match(/capElement\("([\w-]+)", (\w+)/)
      .slice(1),
  ]);

test("every component has a tag, apart from the layout pieces", () => {
  const layout = ["Stack", "Grid", "Split", "Box", "Text", "Divider", "Spacer"];
  const names = Object.keys(UI).filter(
    (name) => /^[A-Z]/.test(name) && typeof UI[name] === "function",
  );
  assert.deepEqual(
    made.map(([, , name]) => name).sort(),
    names.filter((name) => ![...layout, "Theme"].includes(name)).sort(),
  );
  const tags = made.map(([, tag]) => tag);
  assert.equal(new Set(tags).size, tags.length, "no tag is there twice");
  for (const [file, tag] of made) assert.equal("cap-" + file, tag + ".js");
  // These are taken: the theme, and the two the drawing itself uses.
  for (const own of ["cap-theme", "cap-view", "cap-spot"])
    assert.ok(!tags.includes(own));
});

test("loading the elements on a server does nothing", async () => {
  await import("../../package/elements/all.js");
  await import("../../package/elements.js");
});

test("attributes become the values a component wants", () => {
  for (const [text, kinds, value] of [
    [null, "s", undefined],
    ["", "s", ""],
    ["12", "s", "12"],
    ["", "b", true],
    ["false", "b", false],
    ["disabled", "b", true],
    ["tick", "bs", "tick"],
    ["true", "bs", true],
    ["1.5", "n", 1.5],
    ["", "n", undefined],
    ["wide", "n", undefined],
    ["Infinity", "n", undefined],
    ["NaN", "n", undefined],
    ["Day, Week,", "l", ["Day", "Week"]],
    ['["a, b"]', "l", ["a, b"]],
    ['[{"a":1}]', "j", [{ a: 1 }]],
    ['[{"a":1}]', "a", [{ a: 1 }]],
    ["words", "j", undefined],
    ["rise", "js", "rise"],
  ])
    assert.deepEqual(readAttribute(text, kinds), value, `${text} as ${kinds}`);
});

test("bad JSON is told and left out", (t) => {
  const warn = t.mock.method(console, "warn", () => {});
  assert.equal(readAttribute("[{", "j", "cap-x items"), undefined);
  assert.match(warn.mock.calls[0].arguments[0], /cap-x items/);
  // PHP writes a list with gaps in it as an object.
  assert.equal(readAttribute('{"1":{}}', "a", "cap-x items"), undefined);
  assert.equal(readAttribute('{"1":"a"}', "l", "cap-x items"), undefined);
  assert.equal(warn.mock.callCount(), 3);
});

test("the types accept what is right and refuse what is wrong", () => {
  const file = fileURLToPath(new URL("../elements.types.ts", import.meta.url));
  const program = ts.createProgram([file], {
    strict: true,
    noEmit: true,
    types: [],
    target: ts.ScriptTarget.ES2022,
    module: ts.ModuleKind.ESNext,
    moduleResolution: ts.ModuleResolutionKind.Bundler,
    lib: ["lib.es2022.d.ts", "lib.dom.d.ts", "lib.dom.iterable.d.ts"],
  });
  assert.deepEqual(
    ts
      .getPreEmitDiagnostics(program)
      .map(({ messageText }) =>
        ts.flattenDiagnosticMessageText(messageText, "\n"),
      ),
    [],
  );
});
