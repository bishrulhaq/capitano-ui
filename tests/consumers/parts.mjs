// The React components as Vue and Svelte components: every one of them draws,
// and content, events and two-way values work. Both test apps have the same
// page for it, at /?parts.
import assert from "node:assert/strict";
import * as React from "../../package/index.js";
import { fixtures } from "../fixtures.mjs";

const all = Object.keys(React).filter(
  (name) => /^[A-Z]/.test(name) && typeof React[name] === "function",
);
// The test pages are not React, so icons go in as text here.
const props = JSON.parse(
  JSON.stringify(fixtures, (key, value) => (key === "icon" ? "icon" : value)),
);
props.RippleButton = {};

export async function checkParts(p, name) {
  const errors = [];
  p.on("pageerror", (error) => errors.push(String(error)));
  p.on("console", (message) => {
    if (
      message.type() === "error" &&
      !/ERR_|Failed to load/.test(message.text())
    )
      errors.push(message.text());
  });
  await p.goto(new URL("/?parts", p.url()).href);
  await p.waitForSelector("#plain");
  const got = (read, arg) => p.evaluate(read, arg);

  // Vue has CapTheme in place of Theme.
  const known = await got(() => window.capNames);
  const names = known.includes("CapTheme")
    ? all.map((part) => (part === "Theme" ? "CapTheme" : part))
    : all;
  assert.deepEqual(
    names.filter((part) => !known.includes(part)),
    [],
    name + " has every component",
  );

  // Close looks first, while the page is short.
  const plain = await got(() => {
    const el = document.getElementById("plain");
    return {
      tag: el.tagName,
      classes: ["mine", "wide", "not"].map((c) => el.classList.contains(c)),
      kind: el.dataset.kind,
      note: el.getAttribute("aria-describedby"),
      margin: getComputedStyle(el).marginTop,
      padding: getComputedStyle(el).paddingRight,
    };
  });
  assert.deepEqual(
    [plain.tag, plain.classes, plain.kind, plain.note, plain.margin],
    ["BUTTON", [true, true, false], "x", "note", "3px"],
    name + " attributes reach the element",
  );
  if (known.includes("CapTheme"))
    assert.equal(plain.padding, "77px", name + " scoped styles");
  await p.locator("#plain").click();
  await p.locator("#plain").click();
  await p.waitForFunction(() =>
    /Count 2/.test(document.getElementById("plain").textContent),
  );
  await p.waitForFunction(
    () => document.querySelector("#rich .slot-body")?.textContent === "Rich 2",
  );
  assert.equal(await p.locator("#rich .slot-icon").count(), 1);
  await p.locator("#rich .slot-body").click();
  assert.deepEqual(await got(() => window.capLog), ["inner"]);
  // Content after a list of options: once, in the last set, and it follows
  // the page as any other content does.
  assert.equal(await p.locator("#wrong small").innerText(), "Needed");
  await p.waitForFunction(
    () =>
      document.querySelector(
        "#sets fieldset:last-of-type > div > .cu-radio-more .slot-more",
      )?.textContent === "More 2",
  );
  assert.equal(await p.locator("#sets .cu-radio-more").count(), 1);
  const busy = (id) =>
    got((id) => document.getElementById(id).getAttribute("aria-busy"), id);
  assert.equal(await busy("bare"), "true", name + " bare attribute is true");
  assert.notEqual(await busy("plain"), "true");
  await got(() => window.capSet({ loading: true }));
  await p.waitForFunction(
    () => document.getElementById("plain").getAttribute("aria-busy") === "true",
  );
  assert.doesNotMatch(
    await got(() => document.getElementById("hostile").outerHTML),
    /evil\.example/,
    name + " unsafe values are dropped",
  );

  // Two-way values, from the inside and from the outside.
  const shows = (id, value) =>
    p.waitForFunction(
      ([id, value]) => document.getElementById(id).textContent === value,
      [id, value],
      { timeout: 4000 },
    );
  const input = p.locator("#field input, input#field").first();
  assert.equal(await input.inputValue(), "one");
  assert.equal(await p.locator(".slot-prefix").innerText(), "@");
  await input.fill("two");
  await shows("text", "two");
  await got(() => window.capSet({ text: "three", ticked: true, wave: 70 }));
  await shows("text", "three");
  assert.equal(await input.inputValue(), "three");
  const box = p.locator("#check input, input#check").first();
  assert.equal(await box.isChecked(), true, name + " checked from outside");
  await box.click({ force: true });
  await shows("ticked", "false");
  const slide = p.locator("#wave [role=slider], #wave input").first();
  const at = () =>
    slide.evaluate((el) =>
      Number(el.getAttribute("aria-valuenow") ?? el.value),
    );
  assert.equal(await at(), 70, name + " a starting value follows the model");
  await slide.focus();
  await p.keyboard.press("ArrowRight");
  await p.waitForFunction(
    () => Number(document.getElementById("wave-value").textContent) > 70,
  );
  assert.equal(
    await slide.evaluate((el) => el === document.activeElement),
    true,
    name + " keeps focus while the value changes",
  );
  await p.locator("#switch").click();
  await shows("on", "true");
  assert.match(await p.locator("#select").innerText(), /Pear/);

  // Content in lists, and what a server could send in its place.
  assert.equal(await p.locator("#rows .from-h").textContent(), "Drawn");
  await got(() => window.capSet({ row: "Third" }));
  await p.waitForFunction(() =>
    /Third/.test(document.getElementById("rows").textContent),
  );
  assert.equal(await p.locator("#dock .dock-icon").count(), 1);
  assert.ok((await p.locator("#marquee .lap").count()) > 1);
  assert.equal(await p.locator("#reveal li .block").count(), 3);
  await p.locator("#menu button").first().click();
  await p.getByRole("menuitem", { name: "Copy" }).click();
  assert.deepEqual(
    (await got(() => window.capLog)).at(-1),
    ["menu", 0, true],
    name + " hands back the caller's own item",
  );
  await p.locator("#tip-target").hover();
  await p.getByRole("tooltip").first().waitFor();
  await p.getByRole("button", { name: "Open it" }).click();
  await p.locator(".in-modal").waitFor();
  assert.equal(await p.locator(".in-modal").innerText(), "Body 2");
  await p.keyboard.press("Escape");
  await p.locator(".in-modal").waitFor({ state: "hidden" });
  await p.locator("#signal").click();
  assert.equal((await got(() => window.capLog)).at(-1), "native");

  // Attributes, events and styles that are not props of the component.
  const extra = p.locator("#extra");
  assert.deepEqual(
    await extra.evaluate((el) => [
      el.title,
      el.lang,
      el.hidden,
      el.draggable,
      el.getAttribute("aria-expanded"),
      el.getAttribute("data-on"),
      getComputedStyle(el).backgroundColor,
      getComputedStyle(el).color,
      el.style.getPropertyPriority("color"),
    ]),
    [
      "Tip",
      "de",
      false,
      true,
      "false",
      "false",
      "rgb(1, 2, 3)",
      "rgb(4, 5, 6)",
      "important",
    ],
    name + " attributes and styles",
  );
  await got(() => (window.capLog.length = 0));
  await extra.focus();
  await extra.click();
  await extra.click();
  await got(() => window.capMore({ hidden: true }));
  await p.waitForFunction(() => document.getElementById("extra").hidden);
  const heard = await got(() => window.capLog);
  assert.equal(heard[0], "focus", name + " hears the focus");
  assert.equal(heard.filter((what) => what === "down").length, 2);
  assert.equal(heard.filter((what) => what === "once").length, 1);

  // Styles with !important that goes again, and with a picture in them.
  const width = () =>
    got(() => {
      const { style } = document.getElementById("wide");
      return [style.width, style.getPropertyPriority("width")];
    });
  assert.deepEqual(await width(), ["90px", "important"]);
  await got(() => window.capMore({ wide: "width: 90px" }));
  await p.waitForFunction(
    () => !document.getElementById("wide").style.getPropertyPriority("width"),
  );
  assert.deepEqual(await width(), ["90px", ""], name + " keeps the width");
  assert.deepEqual(
    await got(() => {
      const { style } = document.getElementById("picture");
      return [style.color, style.backgroundImage.includes("c:d")];
    }),
    ["rgb(7, 8, 9)", true],
    name + " reads a picture in a style",
  );

  // An event of the component, once and every time.
  await got(() => (window.capLog.length = 0));
  const tick = p.locator("#first input, input#first").first();
  await tick.click({ force: true });
  await tick.click({ force: true });
  assert.deepEqual(
    (await got(() => window.capLog)).toSorted(),
    ["each false", "each true", "first true"],
    name + " events",
  );

  // A value set back to nothing, and one that is rounded on its way in.
  const word = p.locator("#word input, input#word").first();
  await word.fill("typed");
  await shows("word-value", "typed");
  await got(() => window.capMore({ word: undefined }));
  await p.waitForFunction(
    () => document.querySelector("#word input, input#word").value === "",
  );
  await word.fill("again");
  await shows("word-value", "again");
  const tens = p.locator("#tens input").first();
  await tens.focus();
  await p.keyboard.press("ArrowRight");
  await shows("tens-value", "30");
  await p.waitForFunction(
    () => document.querySelector("#tens input").value === "30",
  );
  assert.equal(
    await tens.evaluate((el) => el === document.activeElement),
    true,
    name + " keeps focus when the value is rounded",
  );

  // Content in a list keeps its own state when the entry before it goes.
  const second = p.locator("#kept .counter").nth(1);
  await second.evaluate((el) => el.click());
  await second.evaluate((el) => el.click());
  await p.waitForFunction(
    () => document.querySelectorAll("#kept .counter")[1].textContent === "2",
  );
  await got(() => window.capMore({ drop: true }));
  await p.waitForFunction(
    () => document.querySelectorAll("#kept .counter").length === 1,
  );
  assert.equal(
    await p.locator("#kept .counter").textContent(),
    "2",
    name + " keeps the state of list content",
  );

  // The layout pieces take the same.
  const lay = p.locator("#lay");
  assert.deepEqual(
    await lay.evaluate((el) => [
      el.style.marginTop,
      el.style.borderRadius,
      el.style.background,
      el.dataset.kind,
      el.getAttribute("role"),
      el.title,
      el.dataset.enter,
      el.dataset.capMaterial,
      el.style.getPropertyValue("--cu-speed"),
      el.style.getPropertyValue("--cap-max"),
    ]),
    ["5px", "8px", "", "x", "list", "T", "fade", "glass", "2", "300px"],
    name + " layout attributes",
  );
  await lay.click();
  assert.deepEqual((await got(() => window.capLog)).slice(-2), [
    "caught",
    "lay",
  ]);

  if (known.includes("Theme"))
    assert.deepEqual(
      await got(() => {
        const theme = document.getElementById("themed");
        const stack = document.getElementById("stack");
        return [
          theme.dataset.capTheme,
          theme.dataset.capMode,
          stack.tagName,
          stack.className,
          stack.dataset.capGap,
          stack.style.getPropertyValue("--cap-collapse"),
        ];
      }),
      ["midnight", "light", "DIV", "cap-stack mine", "m", "480px"],
    );
  await got(() => window.capSet({ here: false }));
  await p.waitForSelector("#close", { state: "detached" });

  // Every component, then all of them gone again.
  await got(([names, props]) => window.capShow(names, props), [names, props]);
  await p.waitForFunction(
    (count) => document.querySelectorAll("[data-part]").length === count,
    names.length,
  );
  await p.waitForTimeout(600);
  const empty = await got(() =>
    [...document.querySelectorAll("[data-part]")]
      .filter(
        (el) =>
          !el.querySelector(
            '[class*="cu-"], [class*="cap-"], [data-cap-theme], canvas, svg, button',
          ),
      )
      .map((el) => el.dataset.part),
  );
  const bare = ["CapTheme", "Theme"];
  assert.deepEqual(
    empty.filter((part) => !bare.includes(part)),
    [],
    name + " draws every component",
  );
  const ids = await got(() => {
    const seen = [...document.querySelectorAll("[id]")].map((el) => el.id);
    return seen.filter((id, i) => id && seen.indexOf(id) !== i);
  });
  assert.deepEqual(ids, [], name + " ids are unique");
  await got(() => window.capShow([], {}));
  await p.waitForFunction(() => !document.querySelector("[data-part]"));
  await p.waitForTimeout(100);
  assert.equal(await got(() => window.capHacked), undefined);

  // A page drawn on the server: the browser keeps its markup and fills in
  // the components.
  await p.goto(new URL("/served.html", p.url()).href);
  await p.locator("#count").click();
  await p.waitForFunction(() =>
    /Count 1/.test(document.getElementById("count").textContent),
  );
  assert.equal(
    await got(() => window.capServed === document.getElementById("before")),
    true,
    name + " keeps the server's markup",
  );
  assert.equal(await p.locator("#count").count(), 1);
  assert.equal(await p.locator("#served input").isChecked(), true);
  assert.deepEqual(errors, [], name + " without errors");
}
