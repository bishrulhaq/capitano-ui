// The rules that hold for all markup: what the script may read, and what the
// looks and options add to it.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { createElement as h } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { lettersLeft } from "../../package/form-core.js";
import * as UI from "../../package/index.js";

const read = (path) =>
  readFileSync(new URL("../../" + path, import.meta.url), "utf8");
const html = (name, props) => renderToStaticMarkup(h(UI[name], props));

// The names cannot change once they are published, and a common one meets the
// attributes of a page.
test("html.js reads and writes only attributes with a name of its own", () => {
  const guide = read("HTML.md");
  const seen = new Set();
  for (const file of [
    "html",
    "commands",
    "float",
    "form-core",
    "toast",
    "mosaic",
  ]) {
    const code = read(`lib/${file}.ts`).replace(/^\s*\/\/.*$/gm, "");
    for (const [name] of code.matchAll(/\bdata-[a-z-]*[a-z]/g)) seen.add(name);
    for (const [, name] of code.matchAll(/dataset\.(\w+)/g))
      seen.add("data-" + name.replace(/[A-Z]/g, (c) => "-" + c.toLowerCase()));
  }
  // What the script writes for the styles, or reads of the theme.
  const others = [
    "data-invalid",
    "data-kind",
    "data-position",
    "data-cap-mode",
    "data-cap-theme",
  ];
  const own = [...seen].filter((name) => !others.includes(name));
  assert.ok(own.length > 20, "found " + own.length);
  for (const name of own) {
    assert.match(name, /^data-cu-/);
    assert.ok(guide.includes("`" + name), name + " is in HTML.md");
  }
});

test("every form part is left alone by html.js when React runs it", () => {
  for (const name of [
    "TextField",
    "SelectField",
    "NumberField",
    "CodeField",
    "RangeField",
    "SearchBox",
    "FileDrop",
    "Checkbox",
    "MorphSwitch",
    "RadioGroup",
    "Chips",
    "SegmentedControl",
    "Swatches",
  ])
    assert.match(
      html(name, { label: "Name" }),
      /^<[a-z]+ [^>]*data-cu-live=""/,
      name,
    );
});

test("only the error is marked as one", () => {
  for (const name of [
    "TextField",
    "SelectField",
    "NumberField",
    "CodeField",
    "FileDrop",
    "Checkbox",
    "MorphSwitch",
    "RadioGroup",
    "Chips",
    "SegmentedControl",
    "Swatches",
  ]) {
    const count = (props) =>
      html(name, { label: "Name", ...props }).split("data-cu-error").length - 1;
    assert.equal(count({ hint: "Help" }), 0, name);
    assert.equal(count({ hint: "Help", error: "Wrong" }), 1, name);
    assert.match(html(name, { label: "Name", hint: "Help" }), />Help</, name);
  }
});

test("letters are told only near the limit", () => {
  assert.equal(lettersLeft(10, 80), "");
  assert.equal(lettersLeft(60, 80), "20 letters left");
  assert.equal(lettersLeft(79, 80), "1 letter left");
  assert.equal(lettersLeft(80, 80, "noch {n}"), "noch 0");
  // Half of a short field at most.
  assert.equal(lettersLeft(4, 10), "");
  assert.equal(lettersLeft(5, 10), "5 letters left");
});

test("a look that nobody asked for is not in the markup", () => {
  for (const name of [
    "Card",
    "Table",
    "EmptyState",
    "Pagination",
    "Facts",
    "Mosaic",
    "Chips",
    "PageHeader",
    "Toolbar",
  ])
    assert.doesNotMatch(
      html(name, { look: "made up", size: "huge" }),
      /data-(look|size|sticky|stripes|scroll|wrap|clip)/,
      name,
    );
});

test("a stat says its change in words, and draws only signs it has", () => {
  const stat = html("Stat", {
    label: "Time",
    value: "12:30",
    change: "8%",
    trend: "down",
    tone: "good",
    note: "than last week",
  });
  assert.match(stat, /<svg class="cu-dotfig"[^>]*aria-label="12:30"/);
  assert.match(stat, /data-trend="down" data-tone="good"/);
  assert.match(stat, /<span class="cu-said">Down <\/span>8%<\/b> than last/);
  for (const value of ["€24", "", "1".repeat(41), "constructor"])
    assert.match(html("Stat", { value }), /<div><strong>/, value);
  assert.match(html("Stat", { value: 24, look: "text" }), /<strong>24</);
  // A trend with no change has nothing to point at.
  assert.doesNotMatch(html("Stat", { trend: "up", note: "x" }), /data-trend/);
});

test("the signs of a dot figure are in a file for servers", () => {
  const signs = JSON.parse(read("package/dot-signs.json"));
  assert.equal(Object.keys(signs).join(""), "0123456789:.,-/% ");
  for (const [sign, rows] of Object.entries(signs)) {
    assert.equal(rows.length, 7, sign);
    const lit = rows.join("").split("1").length - 1;
    const path =
      UI.dotSvg("number", { text: sign }).match(
        /data-dots="on" d="([^"]*)"/,
      )?.[1] ?? "";
    assert.equal(path.split("h0").length - 1, lit, sign);
  }
});

test("a small css file loads the parts it needs and does not repeat them", () => {
  const ring = read("package/css/progress-ring.css");
  assert.doesNotMatch(ring, /\.cu-progress\b/);
  const group = read("package/css/avatar-group.css");
  assert.match(group, /^@import "\.\/avatar\.css";/);
  assert.doesNotMatch(group, /--av-hue/);
});

test("an avatar can be read on every hue", () => {
  const css = read("lib/styles.css");
  // The two lightness values, as the styles work them out.
  const light = (name, hue) => {
    const [, base, part, at] = css
      .replace(/\s+/g, " ")
      .match(
        new RegExp(
          `--av-${name}: calc\\( ?(\\d+)% - (\\d+)% \\* cos\\(\\(var\\(--av-hue[^)]*\\) - (\\d+)\\) \\* 1deg\\)`,
        ),
      );
    return base - part * Math.cos(((hue - at) * Math.PI) / 180);
  };
  const contrast = (hue, saturation, lightness) => {
    const part = (n) => {
      const k = (n + hue / 30) % 12;
      const a = saturation * Math.min(lightness, 1 - lightness);
      const c = lightness - a * Math.max(-1, Math.min(k - 3, 9 - k, 1));
      return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
    };
    return (
      1.05 / (0.2126 * part(0) + 0.7152 * part(8) + 0.0722 * part(4) + 0.05)
    );
  };
  for (let hue = 0; hue < 360; hue += 5) {
    const one = contrast(hue, 0.62, light("one", hue) / 100);
    const two = contrast((hue + 28) % 360, 0.56, light("two", hue) / 100);
    assert.ok(Math.min(one, two) >= 4.5, `${hue}: ${one}, ${two}`);
  }
});
