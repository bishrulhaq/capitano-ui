// Opens every component from the built package in real browsers.
//   node browser-check.mjs                    Chrome, WebKit (Safari) and Firefox
//   BROWSERS=chromium node browser-check.mjs  one engine
//   PORT=5184 node browser-check.mjs          another port, to run engines side by side
//   ONLY=behaviour node browser-check.mjs     what people do, without the visits
//   TABS=1 node browser-check.mjs             one tab at a time, for slow machines
//   A11Y_REPORT=1 node browser-check.mjs      print every accessibility finding
// Each component must render with no error. In Chrome each one is also
// audited with axe-core in dark and light mode.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { createElement as h, StrictMode } from "react";
import { renderToString } from "react-dom/server";
import { chromium, firefox, webkit } from "playwright";
import { createServer } from "vite";
import * as UI from "./package/index.js";
import { checkBehaviour } from "./tests/behaviour.mjs";
import { checkForms } from "./tests/behaviour-forms.mjs";
import { fixtures } from "./tests/fixtures.mjs";

const root = dirname(fileURLToPath(import.meta.url));
const axe = readFileSync(
  createRequire(import.meta.url).resolve("axe-core/axe.min.js"),
  "utf8",
);
// Parts that only show up after a while. The audit waits for them, so what it
// finds does not depend on how fast the machine is.
const late = { ReasoningTrace: '[aria-label="Run again"]' };
const report = !!process.env.A11Y_REPORT;
const port = Number(process.env.PORT ?? 5183);
const tabs = Number(process.env.TABS ?? 3);

// Findings that are understood and left as they are. Each one says why, and
// the run prints how many it skipped, so the list cannot grow unnoticed.
const known = [
  {
    rule: "color-contrast",
    where: /^FrostFolder$/,
    why: "text on glass over whatever is behind it, which axe cannot measure",
  },
  {
    rule: "color-contrast",
    where: /^StreamMessage$/,
    node: /data-on="true"/,
    why: "words fade in while the message streams; they end at full contrast",
  },
  {
    rule: "color-contrast",
    where: /^TokenCascade$/,
    why: "falling code glyphs are a picture, not text to read; they pass the 3:1 minimum for graphics",
  },
  {
    rule: "label-content-name-mismatch",
    where: /^(Bookshelf|PrismPass|NumberTicker|FrostFolder|CardStack)$/,
    why: "the whole card is the button; its name starts with the card's title",
  },
];

// Runs in the page: waits for entrance motion to end. Looping animations
// never end, so they are left out, and the wait is capped.
const settle = () =>
  Promise.race([
    Promise.allSettled(
      document
        .getAnimations()
        .filter((a) => a.effect?.getComputedTiming().iterations !== Infinity)
        .map((a) => a.finished),
    ),
    new Promise((done) => setTimeout(done, 3000)),
  ]);
// Runs in the page: the size and colors of the first elements of a component.
// Values that a looping animation changes are left out.
const look = () =>
  [...document.querySelectorAll("#root *")].slice(0, 40).map((el) => {
    const css = getComputedStyle(el);
    return [
      el.tagName,
      el.offsetWidth ?? 0,
      el.offsetHeight ?? 0,
      css.color,
      css.backgroundColor,
      css.fontSize,
      css.display,
      css.position,
    ].join(" ");
  });

// Runs in the page: things that only go wrong over time or when props change.
const behave = async () => {
  const wait = (ms) => new Promise((done) => setTimeout(done, ms));
  const until = async (ok) => {
    for (let i = 0; i < 100 && !ok(); i++) await wait(20);
    return ok();
  };
  const result = {};

  // A reply that grows while it streams in carries on, and never stands still
  // because new text keeps arriving.
  let view = window.capMount("StreamMessage");
  const lit = () => view.box.querySelectorAll('[data-on="true"]').length;
  const words = "one two three four five six seven eight".split(" ");
  view.render({ text: "one two three", rate: 40 });
  result.streamStarts = await until(() => lit() === 3);
  view.render({ text: words.join(" "), rate: 2 });
  await wait(60);
  result.streamCarriesOn = lit() === 3;
  view.render({ text: "Another reply", rate: 2 });
  await wait(60);
  result.streamStartsOver = lit() === 0;
  view.remove();
  view = window.capMount("StreamMessage");
  let text = "go";
  for (let i = 0; i < 30; i++) {
    view.render({ text: (text += " on"), rate: 20 });
    await wait(20);
  }
  result.streamKeepsPace = lit() >= 3;
  view.remove();

  // The newest onDone is the one that is called, and it is called once.
  for (const [name, props] of [
    ["StreamMessage", { text: "one two three", rate: 10 }],
    ["ReasoningTrace", { steps: ["one", "two"], stepTime: 0.15 }],
  ]) {
    const calls = [];
    view = window.capMount(name);
    view.render({ ...props, onDone: () => calls.push("old") });
    await wait(60);
    view.render({ ...props, onDone: () => calls.push("new") });
    await until(() => calls.length);
    await wait(200);
    result[name + "Done"] = calls.join() === "new";
    view.remove();
  }

  // The page gets its own theme back.
  const page = document.documentElement.dataset;
  page.capTheme = "mint";
  page.capMode = "light";
  view = window.capMount("ThemeSwitcher");
  view.render({});
  await until(() => view.box.querySelector("[aria-pressed=true]"));
  view.box.querySelector("[aria-pressed=false]").click();
  await until(() => page.capMaterial);
  view.remove();
  await wait(60);
  result.themeRestored =
    page.capTheme === "mint" && page.capMode === "light" && !page.capMaterial;
  delete page.capTheme;

  // Never more files inside than there are.
  view = window.capMount("FrostFolder");
  view.render({ files: ["a", "b", "c"], initial: 3, auto: false });
  await wait(60);
  view.render({ files: ["a"], initial: 3, auto: false });
  await wait(60);
  result.folderCount =
    view.box.querySelector("em").textContent.trim() === "1 / 1 files";
  view.remove();

  // The filled part of a slider takes the color of the theme it is in.
  for (const name of ["WaveSlider", "TickSlider"]) {
    view = window.capMount(name);
    view.box.dataset.capTheme = "mint";
    view.render({ initial: 50 });
    await until(() => view.box.querySelector("i"));
    const probe = view.box.appendChild(document.createElement("p"));
    probe.style.background = "var(--cap-accent)";
    result[name + "Theme"] =
      getComputedStyle(view.box.querySelector("i")).backgroundColor ===
      getComputedStyle(probe).backgroundColor;
    view.remove();
  }

  // In a parent that is as wide as its content, a panel's share of that width
  // is less than the panel needs. It must still hold everything inside it.
  for (const [name, props] of [
    ["DotCounter", { digits: 6, auto: false }],
    ["VoiceDots", {}],
    ["SlidingTabs", { items: ["Day", "Week", "Month"] }],
  ]) {
    view = window.capMount(name);
    view.box.style.width = "max-content";
    view.render(props);
    await until(() => view.box.firstElementChild);
    const panel = view.box.firstElementChild;
    const edge = panel.getBoundingClientRect();
    result[name + "Holds"] = [...panel.querySelectorAll("b, button")].every(
      (el) => {
        const box = el.getBoundingClientRect();
        return (
          el.scrollWidth <= el.clientWidth + 1 &&
          box.left >= edge.left - 1 &&
          box.right <= edge.right + 1
        );
      },
    );
    view.remove();
  }
  return result;
};
// Runs in the page with reduced motion on: everything shows at once, and the
// app still hears that it is done.
const behaveQuiet = async () => {
  const result = {};
  for (const name of ["StreamMessage", "ReasoningTrace"]) {
    const view = window.capMount(name);
    let calls = 0;
    view.render({ onDone: () => calls++ });
    await new Promise((done) => setTimeout(done, 100));
    result[name] = calls === 1;
    view.remove();
  }
  return result;
};
const allTrue = (result, engine) =>
  assert.deepEqual(
    Object.keys(result).filter((key) => !result[key]),
    [],
    "behavior in " + engine,
  );

const server = await createServer({
  root: join(root, "tests/harness"),
  configFile: false,
  logLevel: "error",
  // One for each port, so that runs side by side do not share it.
  cacheDir: join(root, "node_modules/.vite-" + port),
  server: { port, strictPort: true, fs: { allow: [root] } },
});
await server.listen();
const base = "http://localhost:" + port + "/";

const engines = { chromium, firefox, webkit };
const wanted = (process.env.BROWSERS ?? "chromium,webkit,firefox").split(",");
const found = [];
let skipped = 0;
let count = 0;
try {
  for (const engine of wanted) {
    assert.ok(Object.hasOwn(engines, engine), "unknown browser " + engine);
    const browser = await engines[engine].launch(
      engine === "chromium" ? { channel: "chrome" } : {},
    );
    const page = await browser.newPage();
    page.setDefaultTimeout(10000);
    await page.setViewportSize({ width: 1100, height: 800 });
    await page.goto(base);
    await page.waitForSelector("body[data-ready]");
    const names = await page.evaluate(() => window.capNames);
    assert.ok(names.length > 90, "the page lists the components");
    count = names.length;
    // Server markup must match what each engine works out for itself.
    for (const name of names) {
      const html = renderToString(
        h(StrictMode, null, h(UI[name], fixtures[name])),
      );
      const problems = await page.evaluate(
        ([name, html]) => window.capHydrate(name, html),
        [name, html],
      );
      assert.deepEqual(problems, [], name + " hydrates in " + engine);
    }
    allTrue(await page.evaluate(behave), engine);
    const second = await browser.newPage({
      viewport: { width: 1100, height: 800 },
    });
    second.setDefaultTimeout(10000);
    await second.goto(base);
    await second.waitForSelector("body[data-ready]");
    await Promise.all([
      checkBehaviour(page, engine),
      checkForms(second, engine),
    ]);
    await second.close();
    await page.emulateMedia({ reducedMotion: "reduce" });
    allTrue(await page.evaluate(behaveQuiet), engine + ", reduced motion");
    await page.emulateMedia({ reducedMotion: null });
    // Every component has a page of its own, so a few tabs share the work.
    const rest = process.env.ONLY === "behaviour" ? [] : [...names];
    const visit = async (page) => {
      let errors = [];
      page.on("pageerror", (e) => errors.push(e.message));
      page.on(
        "console",
        (m) => m.type() === "error" && errors.push(m.text().slice(0, 200)),
      );
      for (let name; (name = rest.shift());) {
        // Only Chrome runs the audit, so only Chrome needs both modes.
        for (const mode of engine === "chromium"
          ? ["dark", "light"]
          : ["dark"]) {
          errors = [];
          await page.goto(base + "?c=" + name + "&mode=" + mode);
          await page.waitForSelector("body[data-ready]");
          assert.ok(
            await page.locator("#root > *").count(),
            name + " renders something in " + engine,
          );
          // Entrance motion ends before the colors are measured.
          await page.waitForTimeout(250);
          await page.evaluate(settle);
          assert.deepEqual(errors, [], name + " logs no error in " + engine);
          if (engine !== "chromium") continue;
          // The small css files must style a component like styles.css does.
          if (mode === "dark") {
            const whole = await page.evaluate(look);
            await page.goto(base + "?c=" + name + "&css=split");
            await page.waitForSelector("body[data-ready]");
            await page.waitForTimeout(250);
            await page.evaluate(settle);
            const split = await page.evaluate(look);
            const at = split.findIndex((line, n) => line !== whole[n]);
            if (at >= 0 || split.length !== whole.length)
              found.push(
                `${name}: looks different with css/base.css and its own file\n    styles.css: ${whole[at]}\n    split:      ${split[at]}`,
              );
            await page.goto(base + "?c=" + name + "&mode=" + mode);
            await page.waitForSelector("body[data-ready]");
            await page.waitForTimeout(250);
            await page.evaluate(settle);
          }
          if (late[name]) await page.waitForSelector(late[name]);
          await page.evaluate(axe);
          const result = await page.evaluate(() =>
            window.axe.run(document.getElementById("root"), {
              runOnly: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"],
              // One component is a fragment, not a page.
              rules: { region: { enabled: false } },
            }),
          );
          for (const v of result.violations) {
            const before = v.nodes.length;
            v.nodes = v.nodes.filter(
              (n) =>
                !known.some(
                  (k) =>
                    k.rule === v.id &&
                    (!k.where || k.where.test(name)) &&
                    (!k.node || k.node.test(n.html)),
                ),
            );
            skipped += before - v.nodes.length;
            if (!v.nodes.length) continue;
            found.push(
              `${name} (${mode}): ${v.id} (${v.impact}) ${v.help}\n    ` +
                v.nodes
                  .slice(0, 3)
                  .map((n) => {
                    const d = n.any[0]?.data;
                    return (
                      n.html.replace(/\s+/g, " ").slice(0, 140) +
                      (d?.contrastRatio
                        ? ` [${d.fgColor} on ${d.bgColor}, ${d.contrastRatio}:1]`
                        : "")
                    );
                  })
                  .join("\n    "),
            );
          }
        }
      }
    };
    await Promise.all(
      Array.from({ length: tabs }, async () => {
        const page = await browser.newPage({
          viewport: { width: 1100, height: 800 },
        });
        page.setDefaultTimeout(10000);
        await visit(page);
      }),
    );
    await browser.close();
    console.log("ok   ", engine, count, "components");
  }
} finally {
  await server.close();
}
if (report) console.log(found.join("\n") || "no findings");
assert.equal(found.length, 0, found.length + " findings\n" + found.join("\n"));
console.log(
  "Browser checks passed:",
  count,
  "components,",
  skipped,
  "known accessibility exceptions skipped",
);
