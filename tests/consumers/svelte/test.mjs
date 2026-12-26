import assert from "node:assert/strict";
import { checkDots } from "../dots.mjs";
import { checkMate } from "../mate.mjs";
import { checkParts } from "../parts.mjs";
export default async function (p, name) {
  await p.waitForSelector("#s1");
  const read = () =>
    p.evaluate(() => {
      const h = document.getElementById("host");
      return h
        ? {
            t: h.dataset.capTheme,
            m: h.dataset.capMode,
            mat: h.dataset.capMaterial,
            blur: getComputedStyle(document.getElementById("s1"))
              .backdropFilter,
          }
        : null;
    });
  let r = await read();
  assert.deepEqual([r.t, r.m, r.mat], ["midnight", "dark", "glass"], name);
  assert.match(r.blur, /blur/);
  await p.evaluate(() => window.__set("light", "plain", "mint"));
  await p.waitForTimeout(100);
  r = await read();
  assert.deepEqual(
    [r.t, r.m, r.mat],
    ["mint", "light", "plain"],
    name + " update",
  );
  assert.equal(r.blur, "none");
  const el = await p.evaluate(() => {
    const e = document.getElementById("el");
    return [e.dataset.capTheme, e.dataset.capMode, e.dataset.capMaterial];
  });
  assert.deepEqual(el, ["rose", "light", "solid"], name + " element");
  await checkDots(p, name);
  await checkMate(p, name);
  // Canvas drawings: actions from the package and CLI copy-in components.
  const drawn = (sel) =>
    p.waitForFunction(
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
  for (const sel of [
    "#pkg-ink",
    "#pkg-field",
    "#pkg-voice",
    "#cli-ink",
    "#cli-field",
  ]) {
    await p.locator(sel).scrollIntoViewIfNeeded();
    await drawn(sel);
  }
  await p.evaluate(() => window.__scene("veil", true));
  await drawn("#pkg-ink");
  await p.locator("#cli-ink button").click();
  assert.equal(
    await p.locator("#cli-ink button").getAttribute("aria-pressed"),
    "true",
    name + " pause",
  );
  assert.match(
    await p.evaluate(() => window.__bad()),
    /Unknown scene/,
    name + " scene names are checked",
  );
  // The layout action: sets the piece, follows changes, keeps other classes.
  const lay = () =>
    p.evaluate(() => {
      const el = document.getElementById("lay");
      return [
        el.className,
        el.dataset.capGap,
        el.style.getPropertyValue("--cap-collapse"),
        el.style.getPropertyValue("--cap-columns"),
        getComputedStyle(el).display,
      ];
    });
  assert.deepEqual(await lay(), ["mine cap-stack", "m", "480px", "", "flex"]);
  assert.equal(
    await p.evaluate(() => document.getElementById("lay-box").className),
    "cap-box cap-surface",
  );
  await p.evaluate(() => window.__lay("grid", "<script>"));
  await p.waitForTimeout(100);
  assert.deepEqual(
    await lay(),
    ["mine cap-grid", undefined, "", "3", "grid"],
    name + " layout action update",
  );
  await p.evaluate(() => window.__scene("veil", false));
  await p.waitForTimeout(100);
  assert.equal(await p.locator("#pkg-ink").count(), 0);
  await p.evaluate(() => window.__hide());
  await p.waitForTimeout(100);
  assert.equal(await read(), null, "removed with the element");
  assert.equal(await p.evaluate(() => window.__err), undefined);
  await checkParts(p, name);
}
