// The parts that a server writes: what ends up in their markup.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { createElement as h } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import * as UI from "../../package/index.js";

const html = (name, props) => renderToStaticMarkup(h(UI[name], props));

test("dotSvg draws every kind, and its label is only text", () => {
  for (const [kind, options] of [
    ["number", { text: "12:30" }],
    ["bars", { values: [1, 4, 0], rows: 4 }],
    ["line", { values: [3, 1, 2] }],
    ["gauge", { share: 0.6 }],
  ]) {
    const svg = UI.dotSvg(kind, { ...options, label: '"><script>x</script>' });
    assert.match(svg, /^<svg class="cu-dotfig"/, kind);
    assert.match(svg, /d="M[\d.]+ [\d.]+h0/, kind);
    assert.doesNotMatch(svg, /<script|NaN|undefined|Infinity/, kind);
  }
  const dots = (options) =>
    (
      UI.dotSvg("gauge", options).match(/data-dots="on" d="([^"]*)"/)?.[1] ?? ""
    ).split("h0").length;
  assert.ok(dots({ share: 0.9 }) > dots({ share: 0.3 }), "the share counts");
  assert.notEqual(
    UI.dotSvg("number", { text: "45" }),
    UI.dotSvg("number", { text: "0" }),
  );
  // Odd input draws something, and never throws.
  for (const values of [undefined, null, [], [NaN, -1, 1e300], "12"])
    assert.doesNotMatch(UI.dotSvg("bars", { values }), /NaN|Infinity/);
});

test("a menu item posts only to its own site", () => {
  const item = (action) =>
    html("DropMenu", { items: [{ label: "Go", action, method: "post" }] });
  assert.match(item("/sign-out"), /<form[^>]*action="\/sign-out"/);
  for (const bad of [
    "javascript:alert(1)",
    "//example.test/x",
    "/\\example.test",
  ])
    assert.doesNotMatch(item(bad), /action=/, bad);
});

test("a group of avatars says how many there are", () => {
  const people = [{ name: "Ana Ruiz" }, { name: "Kofi Mensah" }];
  assert.match(html("AvatarGroup", { people, total: 24 }), /\+22/);
  assert.doesNotMatch(html("AvatarGroup", { people, total: 2 }), /\+\d/);
});

test("fields work in a form before any script", () => {
  const field = html("MorphSwitch", {
    label: "Sound",
    name: "sound",
    initial: true,
  });
  assert.match(field, /type="checkbox"/);
  assert.match(field, /role="switch"/);
  assert.match(field, /name="sound"/);
  assert.match(field, /checked/);
  assert.match(
    html("SegmentedControl", { name: "period" }),
    /type="radio"[^>]*name="period"/,
  );
  assert.doesNotMatch(html("TextField", { label: "Title" }), /placeholder/);
});

test("a color that is no color does not reach a swatch", () => {
  const box = html("Swatches", {
    options: [{ value: "x", label: "X", color: "url(https://example.test)" }],
  });
  assert.doesNotMatch(box, /example\.test/);
});

test("the minified files say the same as the readable ones", () => {
  const read = (name) =>
    readFileSync(new URL("../../package/" + name, import.meta.url), "utf8");
  const classes = (css) =>
    [...new Set(css.match(/\.c(?:u|ap)-[\w-]+/g))].toSorted();
  const small = read("styles.min.css");
  assert.deepEqual(
    classes(small),
    classes(read("styles.css").replace(/\/\*[\s\S]*?\*\//g, "")),
  );
  assert.ok(small.length < read("styles.css").length * 0.85);
  // The license of Preact stays with its code.
  assert.match(read("elements.js"), /^\/\*! Contains Preact/);
});
