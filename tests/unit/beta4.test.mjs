// The parts that a server writes: what ends up in their markup.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { transform } from "lightningcss";
import { createElement as h } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { fileProblem } from "../../package/form-core.js";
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

test("a menu item posts to a web address or its own site, and nowhere else", () => {
  const item = (action) =>
    html("DropMenu", { items: [{ label: "Go", action, method: "post" }] });
  for (const good of ["/sign-out", "https://example.test/x"])
    assert.ok(item(good).includes(`action="${good}"`), good);
  for (const bad of [
    "javascript:alert(1)",
    "//example.test/x",
    "/\\example.test",
    "mailto:ann@example.test",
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

test("a checkbox says what is wrong", () => {
  const box = html("Checkbox", {
    label: "Terms",
    hint: "Short",
    error: "You must accept them",
  });
  assert.match(
    box,
    /^<label class="cu-check" data-invalid="" data-cu-live="">/,
  );
  assert.match(box, /aria-invalid="true"/);
  // The words alone name it, and the rest is read after them, once.
  const [, name] = box.match(/aria-labelledby="([^"]+)"/);
  assert.match(box, new RegExp(`<span id="${name}">[^<]+</span>`));
  const [, ids] = box.match(/aria-describedby="([^"]+)"/);
  const [hint, id] = ids.split(" ");
  assert.ok(
    box.includes(
      `<small id="${hint}">Short</small><small id="${id}" data-cu-error="">You must accept them</small>`,
    ),
    box,
  );
  assert.doesNotMatch(
    html("Checkbox", { label: "Terms", hint: "Short" }),
    /data-invalid|aria-invalid|data-cu-error/,
  );
});

test("radios sit under headings, with one more item after the last", () => {
  // Only what holds the options: each option is an L.
  const shape = (props) =>
    html("RadioGroup", { label: "Pick", name: "pick", ...props })
      .replace(/<label[^>]*>.*?<\/label>/g, "L")
      .replace(/ (name|id|aria-[a-z]+|data-cu-live)="[^"]*"/g, "");
  const more = h("b", null, "more");
  const options = [
    { value: "a", label: "A", group: "One" },
    { value: "b", label: "B", group: "One" },
    { value: "c", label: "C" },
    { value: "d", label: "D", group: "Two" },
  ];
  assert.equal(
    shape({ options, children: more }),
    '<fieldset class="cu-radio"><legend>Pick</legend>' +
      "<fieldset><legend>One</legend><div>LL</div></fieldset>L" +
      "<fieldset><legend>Two</legend><div>L" +
      '<div class="cu-radio-more"><b>more</b></div></div></fieldset></fieldset>',
  );
  // With no headings the markup is as it was, and the item is last.
  const plain = options.map(({ value, label }) => ({ value, label }));
  assert.equal(
    shape({ options: plain }),
    '<fieldset class="cu-radio"><legend>Pick</legend>LLLL</fieldset>',
  );
  assert.equal(
    shape({ options: plain, children: more, hint: "Any" }),
    '<fieldset class="cu-radio"><legend>Pick</legend>LLLL' +
      '<div class="cu-radio-more"><b>more</b></div><p>Any</p></fieldset>',
  );
  // It is drawn once, also with no options at all.
  assert.equal(
    shape({ options: [], children: more }),
    '<fieldset class="cu-radio"><legend>Pick</legend>' +
      '<div class="cu-radio-more"><b>more</b></div></fieldset>',
  );
  // A heading is text. Anything else is no heading.
  for (const group of [{ a: 1 }, 7, "", null, ["x"]])
    assert.equal(
      shape({ options: [{ value: "a", label: "A", group }] }),
      '<fieldset class="cu-radio"><legend>Pick</legend>L</fieldset>',
    );
  assert.match(
    html("RadioGroup", {
      options: [{ value: "a", label: "A", group: "<b>x</b>" }],
    }),
    /<legend>&lt;b&gt;x&lt;\/b&gt;<\/legend>/,
  );
});

test("a file is told by how much it is too large", () => {
  const say = (size) => fileProblem([{ name: "a.png", size }], 5 * 1024 * 1024);
  assert.equal(say(5 * 1024 * 1024), "");
  assert.equal(say(8 * 1024 * 1024), "a.png is 8 MB. The limit is 5 MB.");
  assert.equal(
    say(5 * 1024 * 1024 + 7000),
    "a.png is just over the limit of 5 MB.",
  );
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
  const full = read("styles.css").replace(/\/\*[\s\S]*?\*\//g, "");
  assert.deepEqual(classes(small), classes(full));
  assert.ok(small.length < read("styles.css").length * 0.85);
  // Read by a real parser, both are the same rules in the same order.
  const rules = (css) =>
    transform({ filename: "styles.css", code: Buffer.from(css) })
      .code.toString()
      .replace(/\s+/g, " ")
      .replace(/ ?([,()]) ?/g, "$1");
  const [one, other] = [rules(small), rules(full)];
  const at = [...one].findIndex((letter, i) => letter !== other[i]);
  assert.ok(
    one === other,
    `differ at ${at}: ${one.slice(at - 60, at + 60)} | ${other.slice(at - 60, at + 60)}`,
  );
  // And nothing that an older browser needs was taken out on the way: a
  // prefixed twin, or a first value for the ones that do not know the second.
  const count = (css, word) => css.split(word).length - 1;
  for (const word of ["-webkit-", "-moz-", "font-size:", "content:"])
    assert.equal(count(small, word), count(full, word), word);
  // Every declaration is still there. Only the last one of a rule lost its
  // semicolon.
  assert.equal(
    count(small, ";"),
    count(full, ";") - full.match(/;\s*}/g).length,
  );
  // An empty value keeps its space: older browsers refuse "--name:;".
  const empty = (css) => (css.match(/--[\w-]+:\s+[;}]/g) ?? []).length;
  assert.ok(empty(full) > 0);
  assert.equal(empty(small), empty(full));
  assert.doesNotMatch(small, /--[\w-]+:[;}]/);
  // The license of Preact stays with its code.
  assert.match(read("elements.js"), /^\/\*! Contains Preact/);
});

test("the guides are in the package, and their links lead somewhere", () => {
  const folder = new URL("../../package/", import.meta.url);
  const text = (name) => readFileSync(new URL(name, folder), "utf8");
  const { files } = JSON.parse(text("package.json"));
  const slug = (heading) =>
    heading
      .toLowerCase()
      .replace(/[^\p{L}\p{N} -]/gu, "")
      .replaceAll(" ", "-");
  const anchors = (name) =>
    [...text(name).matchAll(/^#+ (.+)$/gm)].map(([, heading]) => slug(heading));
  for (const name of ["HTML.md", "THEMING.md", "CHANGELOG.md"]) {
    assert.ok(files.includes(name), name + " is in files");
    for (const [, link] of text(name).matchAll(/\]\((?!https?:)([^)\s]+)\)/g)) {
      const [file, anchor] = link.split("#");
      assert.ok(!file || files.includes(file), name + " links to " + file);
      if (anchor)
        assert.ok(
          anchors(file || name).includes(anchor),
          name + ": #" + anchor,
        );
    }
  }
});

test("every token in THEMING.md is one that the styles or a script read", () => {
  const read = (path) =>
    readFileSync(new URL("../../" + path, import.meta.url), "utf8");
  const guide = read("THEMING.md");
  const from = guide.indexOf("### Tokens of single parts");
  const table = guide.slice(from, guide.indexOf("\n### ", from + 5));
  const names = [...table.matchAll(/^\|([^|]*)\|/gm)].flatMap(([, cell]) =>
    [...cell.matchAll(/`(--[\w-]+)`/g)].map(([, name]) => name),
  );
  assert.ok(names.length > 50, "found " + names.length);
  const code = read("lib/styles.css") + read("lib/mosaic.ts");
  for (const name of names)
    assert.match(code, new RegExp(`(var\\(\\s*|")${name}\\b(?!-)`), name);
});
