// Shipmate is worked out by one framework-free core, so the Vue and Svelte
// pages must show the same drawing. Both consumer tests run this.
import assert from "node:assert/strict";

export async function checkMate(p, name) {
  await p.waitForSelector("#mate svg");
  await p.locator("#mate").scrollIntoViewIfNeeded();
  const read = () =>
    p.evaluate(() => {
      const el = document.getElementById("mate");
      const box = el.getBoundingClientRect();
      return {
        cls: el.className,
        role: el.getAttribute("role"),
        label: el.getAttribute("aria-label"),
        look: el.dataset.look,
        shape: el.dataset.shape,
        state: el.dataset.state,
        live: el.hasAttribute("data-live"),
        size: [Math.round(box.width), Math.round(box.height)],
        hidden: el.querySelector("svg").getAttribute("aria-hidden"),
        lit: el.querySelectorAll(".cu-mate-on").length,
        badge: el.querySelector(".cu-mate-badge text")?.textContent,
        // The outline really is painted by the style sheet.
        painted: getComputedStyle(el.querySelector(".cu-mate-case")).fill,
      };
    });
  const first = await read();
  assert.notEqual(first.painted, "rgb(0, 0, 0)", name + " styles reach it");
  delete first.painted;
  assert.deepEqual(
    first,
    {
      cls: "cu-mate",
      role: "img",
      label: "Scout, 3 new",
      look: "matrix",
      shape: "helm",
      state: "idle",
      live: true,
      size: [80, 80],
      hidden: "true",
      lit: 12,
      badge: "3",
    },
    name + " mate",
  );
  // A new state draws a new face: three bars of two dots while thinking.
  await p.evaluate(() => window.__mate("thinking"));
  await p.waitForFunction(
    () => document.getElementById("mate").dataset.state === "thinking",
  );
  const next = await read();
  assert.equal(next.label, "Scout, thinking, 3 new");
  assert.equal(next.lit, 6, name + " thinking face");
  // The eyes follow the pointer: whole cells on the dot display.
  await p.evaluate(() => window.__mate("idle"));
  const box = await p.locator("#mate").boundingBox();
  await p.mouse.move(box.x + box.width / 2 + 400, box.y + box.height / 2);
  await p.waitForFunction(
    () =>
      document.getElementById("mate").style.getPropertyValue("--cu-mate-cx") ===
      "1",
  );
  // Each mate has its own ids, and every reference points at one of them.
  const ids = await p.evaluate(() => {
    const all = [...document.querySelectorAll(".cu-mate [id]")].map(
      (n) => n.id,
    );
    const used = [
      ...document.querySelectorAll(
        ".cu-mate [fill^=url], .cu-mate [clip-path]",
      ),
    ]
      .flatMap((n) => [n.getAttribute("fill"), n.getAttribute("clip-path")])
      .filter((v) => v?.startsWith("url("))
      .map((v) => v.slice(5, -1));
    return { all, used };
  });
  assert.equal(new Set(ids.all).size, ids.all.length, name + " unique ids");
  assert.ok(ids.used.length >= 3);
  for (const id of ids.used) assert.ok(ids.all.includes(id), id);
  // Unsafe input: the color is dropped and the label stays text.
  const two = await p.evaluate(() => {
    const el = document.getElementById("mate-two");
    return {
      style: el.getAttribute("style"),
      label: el.getAttribute("aria-label"),
      tags: document.querySelectorAll(".cu-mate img, .cu-mate script").length,
      still: document.getElementById("mate-still").hasAttribute("data-live"),
    };
  });
  assert.doesNotMatch(two.style, /evil|url/);
  assert.equal(two.label, "<img src=x onerror=alert(1)>");
  assert.equal(two.tags, 0);
  assert.equal(two.still, false, name + " paused");
}
