import assert from "node:assert/strict";
import { checkDots } from "../dots.mjs";
import { checkMate } from "../mate.mjs";
import { checkParts } from "../parts.mjs";
export default async function (p, name) {
  await p.waitForSelector("#v1");
  const read = () =>
    p.evaluate(() => {
      const el = document.getElementById("vue-theme");
      const s = document.getElementById("svelte-like");
      return {
        theme: el.dataset.capTheme,
        mode: el.dataset.capMode,
        material: el.dataset.capMaterial,
        blur: getComputedStyle(document.getElementById("v1")).backdropFilter,
        bad: document.getElementById("vue-bad").dataset.capTheme,
        err: window.__err,
        sTheme: s.dataset.capTheme,
        sMat: s.dataset.capMaterial,
        sBlur: getComputedStyle(document.getElementById("s1")).backdropFilter,
      };
    });
  let r = await read();
  assert.deepEqual(
    [r.theme, r.mode, r.material],
    ["midnight", "dark", "glass"],
    name,
  );
  assert.match(r.blur, /blur/);
  assert.deepEqual(
    [r.sTheme, r.sMat, r.sBlur],
    ["rose", "solid", "none"],
    name + " action",
  );
  await p.evaluate(() => window.__set("light", "plain"));
  await p.waitForTimeout(100);
  r = await read();
  assert.deepEqual([r.mode, r.material], ["light", "plain"]);
  assert.equal(r.blur, "none");
  assert.equal(r.bad, undefined, "unsafe name refused");
  assert.equal(r.err, undefined, "and the page goes on");
  assert.equal(
    await p.evaluate(() => document.querySelectorAll("style").length),
    0,
  );
  // Canvas components: from the package and from the CLI copy-in files.
  const inked = (sel) =>
    p.evaluate((sel) => {
      const c = document.querySelector(sel);
      const canvas = c.tagName === "CANVAS" ? c : c.querySelector("canvas");
      const d = canvas
        .getContext("2d")
        .getImageData(0, 0, canvas.width, canvas.height).data;
      let n = 0;
      for (let i = 3; i < d.length; i += 4) if (d[i]) n++;
      return n;
    }, sel);
  for (const sel of ["#pkg-ink", "#pkg-field", "#cli-ink", "#cli-field"]) {
    await p.locator(sel).scrollIntoViewIfNeeded();
    await p.waitForFunction(
      (sel) => {
        const c = document.querySelector(sel);
        const canvas = c.tagName === "CANVAS" ? c : c.querySelector("canvas");
        const d = canvas
          .getContext("2d")
          .getImageData(0, 0, canvas.width, canvas.height).data;
        for (let i = 3; i < d.length; i += 4) if (d[i]) return true;
        return false;
      },
      sel,
      { timeout: 5000 },
    );
    assert.ok((await inked(sel)) > 50, name + " draws " + sel);
  }
  assert.equal(
    await p.locator("#pkg-ink").getAttribute("aria-label"),
    "ASCII rain paused",
  );
  await p.locator("#pkg-ink").click();
  assert.equal(
    await p.locator("#paused").innerText(),
    "true",
    name + " v-model:paused",
  );
  assert.equal(
    await p.locator("#pkg-ink").getAttribute("aria-pressed"),
    "true",
  );
  await p.locator("#cli-ink").click();
  assert.equal(
    await p.locator("#cli-ink").getAttribute("aria-pressed"),
    "true",
  );
  // Voice Dots: the shared meter draws, and the mic button toggles it.
  await p.locator("#voice").scrollIntoViewIfNeeded();
  await p.waitForFunction(() => {
    const canvas = document.querySelector("#voice canvas");
    const d = canvas
      .getContext("2d")
      .getImageData(0, 0, canvas.width, canvas.height).data;
    for (let i = 3; i < d.length; i += 4) if (d[i]) return true;
    return false;
  });
  assert.equal(
    await p.locator("#voice").getAttribute("style"),
    null,
    name + " drops an unsafe color",
  );
  const mic = p.locator("#voice").getByRole("button", {
    name: "Stop listening",
  });
  assert.equal(await mic.getAttribute("aria-pressed"), "true");
  await mic.click();
  assert.equal(await p.locator("#listening").innerText(), "false");
  assert.equal(await p.locator("#voice p").innerText(), "Paused");
  assert.equal(
    await p
      .locator("#voice")
      .getByRole("button", { name: "Start listening" })
      .getAttribute("aria-pressed"),
    "false",
  );
  await checkDots(p, name);
  await checkMate(p, name);
  // Layout pieces: the same markup as React, values checked on the way in.
  const lay = (id) =>
    p.evaluate((id) => {
      const el = document.getElementById(id);
      const css = getComputedStyle(el);
      return {
        tag: el.tagName,
        cls: el.className,
        data: { ...el.dataset },
        label: el.getAttribute("aria-label"),
        hidden: el.getAttribute("aria-hidden"),
        style: el.getAttribute("style"),
        // True when the children sit side by side.
        row:
          el.children.length > 1 &&
          el.children[0].getBoundingClientRect().top ===
            el.children[1].getBoundingClientRect().top,
        columns: css.gridTemplateColumns.split(" ").length,
      };
    }, id);
  let stack = await lay("lay-stack");
  assert.equal(stack.tag, "DIV", name + " refuses as=script");
  assert.equal(stack.cls, "cap-stack");
  assert.equal(stack.label, "Tools");
  assert.equal(stack.data.capGap, "m");
  assert.match(stack.style, /--cap-collapse:\s*480px/);
  assert.equal(stack.row, true, name + " row while there is room");
  await p.evaluate(() => window.__lay(900, 'x"onmouseover="alert(1)'));
  await p.waitForTimeout(100);
  stack = await lay("lay-stack");
  assert.equal(stack.row, false, name + " column when it is narrow");
  assert.equal(stack.data.capGap, undefined, name + " drops an unknown gap");
  const box = await lay("lay-box");
  assert.equal(box.cls, "cap-box cap-surface");
  assert.match(box.style, /--cap-max:\s*4000px/, name + " clamps numbers");
  assert.equal((await lay("lay-grid")).columns, 3);
  const title = await lay("lay-text");
  assert.deepEqual(
    [title.tag, title.data.capSize, title.data.capTone, title.data.capClamp],
    ["H2", "xl", "muted", ""],
  );
  assert.equal((await lay("lay-rule")).hidden, "true");
  // Bad numbers are clamped, and unmounting cleans up without errors.
  await p.evaluate(() => window.__canvas(NaN, true));
  await p.evaluate(() => window.__canvas(1, false));
  await p.waitForTimeout(100);
  assert.equal(await p.locator("#pkg-ink").count(), 0);
  assert.equal(await p.evaluate(() => window.__err), undefined);
  await p.evaluate(() => window.__action.destroy());
  assert.equal(
    await p.evaluate(
      () => document.getElementById("svelte-like").dataset.capTheme,
    ),
    undefined,
  );
  await checkParts(p, name);
}
