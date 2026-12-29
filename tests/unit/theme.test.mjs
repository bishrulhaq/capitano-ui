// The theme layer in Node: readable colors, and values that could come from a
// user, a URL or a database. Themes end up in CSS and in selectors, so unsafe
// ones have to be refused, not repaired. Also the Tailwind preset and the CLI.
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import {
  cleanHref,
  cleanSrc,
  cleanStyle,
  cleanValue,
} from "../../package/motion.js";
import {
  applyTheme,
  contrast,
  createTheme,
  defineTheme,
  fitContrast,
  parseColor,
} from "../../package/theme.js";
import { safeNumber, toCss, toVars } from "../../package/tokens.js";

test("themes stay readable in both modes", () => {
  const brand = createTheme({ accent: "#ffe14d", name: "sun" });
  for (const mode of ["dark", "light"]) {
    const c = brand.colors[mode];
    assert.ok(contrast(c.fg, c.surface) >= 7, mode + " text contrast");
    assert.ok(contrast(c.muted, c.surface) >= 4.5, mode + " muted contrast");
    assert.ok(contrast(c.accent, c.surface) >= 3, mode + " accent contrast");
  }
  assert.ok(
    brand.warnings.length > 0,
    "a pale yellow accent needs a fix on white",
  );
  assert.match(brand.css(), /--cap-accent/);
  const custom = defineTheme("blue", {
    accent: "#1155ff",
    dark: { bg: "#000011" },
  });
  assert.equal(custom.vars("dark")["--cap-bg"], "#000011");
  assert.equal(custom.vars("light")["--cap-bg"], "#f3f2f6");
  assert.equal(custom.vars("light")["--cap-accent"], "#1155ff");
});

test("contrast and color math", () => {
  assert.equal(contrast("#000", "#fff"), 21);
  assert.deepEqual(parseColor("#f00"), [255, 0, 0, 1]);
  assert.equal(parseColor("#11223300")[3], 0);
  for (const bad of ["", "red", "#12", "#gggggg", "#1234567"])
    assert.throws(() => parseColor(bad), /hex color/, bad);
  assert.equal(fitContrast("#000000", "#ffffff", 4.5), "#000000");
  assert.ok(contrast(fitContrast("#fff27a", "#ffffff", 4.5), "#ffffff") >= 4.5);
  assert.ok(contrast(fitContrast("#10103a", "#0b0b10", 4.5), "#0b0b10") >= 4.5);
});

test("unsafe theme values are refused", () => {
  for (const name of [
    'x"] { } body{',
    "a b",
    "../x",
    "",
    "1abc",
    "a".repeat(41),
  ])
    assert.throws(
      () => defineTheme(name, { accent: "#1155ff" }),
      /Theme names/,
      "name " + name,
    );
  for (const value of [
    "red; } body { display:none",
    "url(https://evil.test/x)",
    "red /* */",
    "expression(alert(1))",
    "red\n}",
    "a@import",
  ])
    assert.throws(
      () => defineTheme("ok", { accent: "#1155ff", dark: { bg: value } }),
      /safe CSS/,
      value,
    );
  assert.throws(
    () => defineTheme("ok", { accent: "#1155ff", font: "x; } body{" }),
    /font stack/,
  );
  assert.throws(
    () => defineTheme("ok", { accent: "#1155ff", font: "url(x)" }),
    /font stack/,
  );
  assert.throws(() => createTheme({ accent: "red; } body{" }), /hex color/);
  assert.throws(
    () => createTheme({ accent: "#1155ff" }).css('x"] { } body{'),
    /safe CSS selector/,
  );
  assert.throws(() => applyTheme('x"]{'), /Theme names/);
  assert.doesNotThrow(() =>
    defineTheme("ok", {
      accent: "#1155ff",
      font: "Inter, 'Segoe UI', system-ui, sans-serif",
      dark: { shadow: "0 10px 30px #00000040" },
    }),
  );
  assert.equal(defineTheme("n", { accent: "#1155ff", radius: 99 }).radius, 4);
});

test("unsafe variables and numbers are refused", () => {
  assert.throws(() => toCss("a{}", {}), /safe CSS selector/);
  assert.throws(() => toCss("a", { "--x;y": "red" }), /variable name/);
  assert.throws(() => toCss("a", { "--x": "red;y:z" }), /safe CSS/);
  assert.throws(() => toVars({ bg: "url(x)" }), /safe CSS/);
  assert.throws(() => toVars({ bg: 4 }), /safe CSS/);
  for (const bad of [NaN, Infinity, "2", null])
    assert.throws(() => safeNumber(bad, 0, 1, "size"), /must be a number/);
  assert.equal(safeNumber(-5, 0, 1, "size"), 0);
});

test("unsafe style values are dropped", () => {
  for (const bad of [
    "red;color:blue",
    "url(https://evil.example/x)",
    "URL (x)",
    "image-set('x' 1x)",
    "expression(alert(1))",
    "red/**/",
    "a}b{",
    "var(--secret)",
    "x".repeat(301),
  ])
    assert.equal(cleanValue(bad), undefined, bad);
  for (const good of ["#ff6a2b", "var(--cap-accent)", "calc(1px + 2%)", 4])
    assert.equal(cleanValue(good), good);
  assert.deepEqual(cleanStyle({ color: "red", background: "url(x)" }), {
    color: "red",
  });
  assert.deepEqual(cleanStyle(undefined), {});
});

test("only picture addresses are let through", () => {
  for (const bad of [
    "javascript:alert(1)",
    " javascript:alert(1)",
    "JaVaScRiPt:alert(1)",
    "data:text/html;base64,AAAA",
    "data:image/svg+xml;base64,AAAA",
    "//evil.example/x.png",
    "vbscript:x",
    "",
    null,
    {},
  ])
    assert.equal(cleanSrc(bad), undefined, String(bad));
  for (const good of [
    "https://example.com/a.png",
    "/a.png",
    "./a.png",
    "../a.png",
    "blob:https://example.com/1",
    "data:image/png;base64,AAAA",
  ])
    assert.equal(cleanSrc(good), good);
});

test("the Tailwind preset handles both opacity forms of version 3", async () => {
  const preset = (await import("../../package/tailwind.js")).default;
  const accent = preset.theme.extend.colors.cap.accent;
  assert.equal(accent({}), "var(--cap-accent)");
  assert.match(accent({ opacityValue: "0.2" }), /calc\(0\.2 \* 100%\)/);
  assert.match(
    accent({ opacityValue: "var(--tw-bg-opacity, 1)" }),
    /calc\(var\(--tw-bg-opacity, 1\) \* 100%\)/,
  );
  assert.ok(!JSON.stringify(preset).includes("NaN"));
});

test("the CLI takes plain names and writes the shared theme file once", (t) => {
  const cli = fileURLToPath(new URL("../../package/cli.mjs", import.meta.url));
  const work = mkdtempSync(join(tmpdir(), "cap-cli-"));
  t.after(() => rmSync(work, { recursive: true, force: true }));
  const run = (...args) => {
    try {
      return {
        out: execFileSync("node", [cli, ...args], {
          cwd: work,
          encoding: "utf8",
          stdio: ["ignore", "pipe", "pipe"],
        }),
        code: 0,
      };
    } catch (e) {
      return { out: String(e.stderr), code: e.status };
    }
  };
  for (const id of ["../../evil", "$theme", "a/b", "..", "glass-player/../x"])
    assert.equal(run("add", id).code, 1, "refused " + id);
  assert.ok(
    !run("list").out.includes("$theme"),
    "theme file is not a component",
  );
  const added = run("add", "glass-player", "prompt-box");
  assert.equal(added.code, 0, added.out);
  for (const f of [
    "glass-player.tsx",
    "glass-player.css",
    "prompt-box.css",
    "capitano-theme.css",
  ])
    assert.ok(existsSync(join(work, "components/capitano", f)), f);
  assert.match(
    readFileSync(join(work, "components/capitano/glass-player.css"), "utf8"),
    /^@import "\.\/capitano-theme\.css";/,
  );
});

test("a link leads to the web, to mail, to a phone or into this site", () => {
  for (const bad of [
    "javascript:alert(1)",
    " javascript:alert(1)",
    "java\tscript:alert(1)",
    "JaVaScRiPt:alert(1)",
    "data:text/html,<script>alert(1)</script>",
    "vbscript:x",
    "//evil.example",
    "/\\evil.example",
    "/\t/evil.example",
    "page",
    "",
    null,
    {},
    ["https://a.example"],
  ])
    assert.equal(cleanHref(bad), undefined, String(bad));
  for (const good of [
    "https://a.example/x?y=1#z",
    "http://a.example",
    "mailto:ann@example.test",
    "tel:+441234",
    "/",
    "/notes/4",
    "./next",
    "../up",
    "?page=2",
    "#top",
  ])
    assert.equal(cleanHref(good), good);
});
