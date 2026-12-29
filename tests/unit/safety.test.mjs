// What a component writes into server markup when its props hold something
// they should not: lists and objects from JSON, open brackets, odd numbers.
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { test } from "node:test";
import { createElement as h } from "react";
import { renderToStaticMarkup as render } from "react-dom/server";
import * as UI from "../../package/index.js";
import { dotChart } from "../../package/dots-core.js";
import { iconSets } from "../../package/icons.js";
import { layoutParts } from "../../package/layout-core.js";
import { cleanStyle, cleanValue } from "../../package/motion.js";
import { declarations, styleText } from "../../package/parts/attributes.js";
import { contrast, createTheme, fitContrast } from "../../package/theme.js";
import { toVars } from "../../package/tokens.js";
import { fixtures } from "../fixtures.mjs";

const names = Object.keys(UI).filter(
  (name) => /^[A-Z]/.test(name) && typeof UI[name] === "function",
);
// The build writes down which props a component has. The layout pieces have
// none of their own there and check every value in layout-core.
const propsOf = (name) => {
  const file = new URL(
    "../../package/svelte/" + name + ".svelte",
    import.meta.url,
  );
  const spec = existsSync(file)
    ? readFileSync(file, "utf8").match(/const spec = ({.*});/)?.[1]
    : undefined;
  return spec
    ? JSON.parse(spec).props
    : ["gap", "pad", "min", "width", "maxWidth", "collapse", "sideWidth"];
};
const css = "red;background:url(https://evil.example/x)";

test("a list or an object cannot carry CSS past the filter", (t) => {
  // React warns about these values, and that is not what this is about.
  t.mock.method(console, "error", () => {});
  let tried = 0;
  for (const name of names)
    for (const prop of [...propsOf(name), "speed", "enter", "radius"])
      for (const value of [
        [css],
        [[css]],
        { toString: () => css },
        { x: [css], easing: [css], delay: css },
      ]) {
        let html;
        try {
          html = render(h(UI[name], { ...fixtures[name], [prop]: value }));
        } catch (error) {
          // Refusing it outright is safe too.
          assert.ok(error instanceof Error);
          continue;
        }
        tried++;
        for (const [, style] of html.matchAll(/\sstyle="([^"]*)"/g))
          assert.doesNotMatch(style, /evil\.example/, name + "." + prop);
      }
  assert.ok(tried > 1500, "rendered " + tried);
});

test("only text and finite numbers are style values", () => {
  for (const bad of [
    [css],
    ["red"],
    {},
    null,
    true,
    () => css,
    NaN,
    Infinity,
    "rgb(0 0 0",
    "0 0 4px rgb(0 0 0",
    "red)",
    '"open',
    "it's",
    "src(x)",
  ])
    assert.equal(cleanValue(bad), undefined, String(bad));
  for (const good of [
    0,
    -4.5,
    "0 1px 2px rgb(0 0 0 / 0.4)",
    '"Fira Code", monospace',
    "color-mix(in srgb, var(--cap-fg) 22%, transparent)",
  ])
    assert.equal(cleanValue(good), good);
  assert.deepEqual(cleanStyle({ color: ["red"], width: 4 }), { width: 4 });
});

test("a theme value cannot run over into the rules after it", () => {
  assert.throws(() => toVars({ shadow: "0 0 4px rgb(0 0 0" }), /safe/);
  assert.throws(() => toVars({ accent: '"red' }), /safe/);
  for (const font of ["Inter\nSans", "'Inter", 'Inter, "Fira'])
    assert.throws(() => toVars({}, { font }), /font/, font);
  assert.equal(
    toVars({}, { font: "'Inter', sans-serif" })["--cap-font"],
    "'Inter', sans-serif",
  );
});

test("a theme is valid CSS however its accent is written", () => {
  for (const accent of ["ff6a2b", "#ff6a2b", " #FF6A2B "])
    assert.equal(createTheme({ accent }).accent, "#ff6a2b", accent);
  assert.equal(createTheme({ accent: "#f60" }).accent, "#ff6600");
  assert.throws(() => createTheme({ accent: "ff#6a2b" }), /hex color/);
});

test("a list of selectors keeps its light rules to itself", () => {
  const theme = createTheme({ accent: "#ff6a2b", name: "brand" });
  const [, dark, light] = theme
    .css(":root, .app")
    .match(/^(.*?) \{[^}]*\}\s*(.*?) \{/s);
  assert.equal(
    dark,
    ':is(:root, .app), :is(:root, .app) [data-cap-mode="dark"]',
  );
  assert.equal(
    light,
    ':is(:root, .app)[data-cap-mode="light"], :is(:root, .app) [data-cap-mode="light"]',
  );
  assert.match(theme.css(), /^\[data-cap-theme="brand"\], /);
});

test("a color is moved to the side with more contrast", () => {
  // White reaches 4 on this gray and black 5.2.
  for (const gray of ["#7f7f7f", "#757575", "#808080", "#5a5a5a"]) {
    const best = Math.max(contrast("#ffffff", gray), contrast("#000000", gray));
    const got = contrast(fitContrast(gray, gray, 4.5), gray);
    assert.ok(got >= Math.min(4.5, best), gray + " " + got);
  }
});

test("a box says which material it has", () => {
  assert.equal(
    layoutParts("box", { material: "glass" }).attrs["data-cap-material"],
    "glass",
  );
  assert.equal(
    layoutParts("box", { material: css }).attrs["data-cap-material"],
    undefined,
  );
  assert.match(
    render(h(UI.Box, { material: "glass" })),
    /data-cap-material="glass"/,
  );
});

test("a chart tells its real range", () => {
  const label = (data) =>
    JSON.stringify(dotChart("area", { title: "T", data }).render());
  assert.match(label([-5, -2]), /2 values, from -5 to -2/);
  assert.match(label([3, 9]), /2 values, from 3 to 9/);
  assert.match(label([]), /0 values"/);
});

test("numbers that make no sense do not break a component", () => {
  for (const value of [NaN, Infinity, -Infinity, 1e300, -5]) {
    assert.match(render(h(UI.DotCounter, { value })), /aria-label="\d+"/);
    render(h(UI.DotCounter, { digits: value }));
  }
  assert.match(render(h(UI.DotCounter, { value: 42 })), /aria-label="42"/);
  const text = (items) =>
    render(h(UI.SegmentRing, { items })).replace(/<[^>]+>/g, " ");
  assert.match(text([]), /\s0\s+GB used/);
  assert.match(
    text([
      { label: "a", value: 0.1 },
      { label: "b", value: 0.2 },
    ]),
    /\s0\.3\s+GB used/,
  );
  assert.match(text([{ label: "a", value: NaN }]), /\s0\s+GB used/);
  const dial = (props) => render(h(UI.DialKnob, props));
  assert.match(dial({ max: 1, step: 0.1, value: 0.3 }), /<small>0\.3</);
  assert.doesNotMatch(dial({ step: 0 }), /NaN/);
  assert.match(dial({ max: 1, step: 1e-7, value: 0.5 }), /<small>0\.5</);
  assert.match(render(h(UI.ToastStack, { messages: [] })), /<ol/);
});

test("the shared props do not end up as attributes", (t) => {
  const log = t.mock.method(console, "error", () => {});
  const common = { colorMode: "light", material: "glass", speed: 2 };
  for (const name of names)
    render(h(UI[name], { ...fixtures[name], ...common }));
  assert.deepEqual(
    log.mock.calls.map((call) => call.arguments.join(" ")),
    [],
  );
});

test("icons keep the caller's own style and work on a server", () => {
  const style = { color: "var(--brand)", margin: 4 };
  for (const icon of [
    h(UI.CapIcon, { name: "star", style }),
    h(UI.CapIcon, { name: "star", variant: "ascii", style }),
  ])
    assert.match(render(icon), /style="[^"]*color:var\(--brand\);margin:4px/);
  // What comes from other props is still checked.
  assert.doesNotMatch(
    render(h(UI.CapIcon, { name: "star", size: css, strokeWidth: css })).match(
      /style="([^"]*)"/,
    )?.[1] ?? "",
    /evil/,
  );
  assert.doesNotMatch(
    render(h(UI.CapIcon, { name: "star", color: "url(//evil.example/a#b)" })),
    /evil/,
  );
  // A gradient of the same page is fine, one from another site is not.
  assert.match(
    render(h(UI.CapIcon, { name: "star", color: "url(#mine)" })),
    /"url\(#mine\)"/,
  );
  for (const accent of [
    "url(https://evil.example/x.svg#a)",
    "url(//evil.example#a)",
  ])
    for (const name of ["FocusDial", "CapIcon"])
      assert.doesNotMatch(
        render(h(UI[name], { name: "star", variant: "duet", accent })),
        /evil/,
        name,
      );
  assert.match(UI.capIconText("star"), /##/);
  for (const name of ["nope", "constructor", "", undefined]) {
    assert.equal(render(h(UI.CapIcon, { name })), "");
    assert.equal(UI.capIconText(name), "");
    render(h(UI.AsciiIcon, { name }));
  }
  assert.equal(typeof UI.capIconText("search"), "string");
  // Every pixel icon has a drawing, so there is one way to paint them.
  for (const name of Object.values(iconSets).flatMap(Object.keys))
    assert.match(render(h(UI.CapIcon, { name })), /<path/, name);
});

test("a screen reader hears each marquee item once", () => {
  const html = render(h(UI.Marquee, { items: ["Alpha", "Beta"], rows: 1 }));
  const [list] = html.match(/<ul aria-hidden="false">.*?<\/ul>/s);
  assert.equal(list.match(/<li(?![^>]*aria-hidden="true")/g).length, 2);
});

test("the style reader for Vue and Svelte", () => {
  const picture = `url("data:image/svg+xml;utf8,<svg fill='rgb(0,0,0)' style='a:b;c:d'/>")`;
  assert.deepEqual(declarations(`a: ${picture}; b: url(x;y); c: "\\";"`), [
    `a: ${picture}`,
    " b: url(x;y)",
    ' c: "\\";"',
  ]);
  assert.equal(
    styleText({ borderRadius: 8, flexBasis: 200, gridGap: 4, "--n": 2 }),
    "border-radius: 8px; flex-basis: 200px; grid-gap: 4px; --n: 2",
  );
  assert.equal(
    styleText({ opacity: 0.5, flexGrow: 1, order: 2, lineHeight: 1.4 }),
    "opacity: 0.5; flex-grow: 1; order: 2; line-height: 1.4",
  );
  // One value cannot bring a second one along.
  assert.equal(
    styleText({ color: "red; background: blue", width: 3 }),
    "width: 3px",
  );
});

test("a name that no table has does not stop a component", () => {
  for (const name of names)
    for (const odd of ["typo", "constructor", "__proto__"])
      for (const prop of ["enter", "phase", "state", "charm"])
        if (propsOf(name).includes(prop))
          render(h(UI[name], { ...fixtures[name], [prop]: odd }));
  assert.match(
    render(h(UI.InkPulse, { phase: "__proto__" })),
    /data-phase="thinking".*Thinking/,
  );
  assert.doesNotMatch(render(h(UI.Badge, { enter: "typo" })), /data-enter/);
  assert.match(render(h(UI.Badge, { enter: "pop" })), /data-enter="pop"/);
});

test("a huge number does not make a page without end", () => {
  for (const [name, props] of [
    ["DialKnob", { ticks: 1e9 }],
    ["Marquee", { rows: 1e9 }],
    ["SignalCard", { slices: 1e9 }],
    ["TickSlider", { bars: 1e9 }],
    ["WaveSlider", { bars: 1e9 }],
    ["NeedleField", { cols: 1e9, rows: 1e9 }],
    ["NumberTicker", { decimals: 1e9 }],
  ])
    assert.ok(render(h(UI[name], props)).length < 2e6, name);
});
