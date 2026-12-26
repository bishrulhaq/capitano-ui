// The dot charts are worked out by one framework-free core, so the Vue and
// Svelte pages must show exactly the same dots. Both consumer tests run this.
import assert from "node:assert/strict";

export async function checkDots(p, name) {
  await p.waitForSelector("#dot-bars svg[role=img]");
  await p.locator("#dot-bars").scrollIntoViewIfNeeded();
  const bars = () =>
    p.evaluate(() => {
      const el = document.getElementById("dot-bars");
      const svg = el.querySelector(".cu-dots-area svg");
      return {
        cls: el.className,
        tone: el.dataset.tone,
        mode: el.dataset.capMode,
        accent: el.style.getPropertyValue("--cu-accent"),
        label: svg.getAttribute("aria-label"),
        groups: svg.querySelectorAll("g").length,
        lit: svg.querySelectorAll("circle[data-on]").length,
        all: svg.querySelectorAll("circle").length,
        line: !!svg.querySelector(".cu-dots-target"),
        head: el.querySelector(".cu-dots-head .cu-dotread").ariaLabel,
      };
    });
  // 20, 30 and 40 between 15 and 40 on 10 rows light 2, 6 and 10 rows; each
  // bar is 2 dots wide.
  assert.deepEqual(
    await bars(),
    {
      cls: "cu-dots cu-dotbars cu-panel",
      tone: "light",
      mode: "light",
      accent: "#00ff00",
      label: "Noise · per hour. 3 bars",
      groups: 3,
      lit: 36,
      all: 60,
      line: false,
      head: "30",
    },
    name + " bars",
  );
  // Pointing at the last bar shows its value and marks it.
  const box = await p.locator("#dot-bars .cu-dots-area svg").boundingBox();
  await p.mouse.move(box.x + box.width - 3, box.y + box.height / 2);
  await p.waitForSelector("#dot-bars .cu-dots-tip");
  assert.equal(await p.locator("#dot-bars .cu-dots-tip").innerText(), "40");
  assert.equal(
    await p.evaluate(() =>
      [...document.querySelectorAll("#dot-bars .cu-dots-area svg g")]
        .map((g) => (g.hasAttribute("data-hot") ? 1 : 0))
        .join(""),
    ),
    "001",
    name + " marks the bar under the pointer",
  );
  await p.mouse.move(2, 2);
  await p.waitForSelector("#dot-bars .cu-dots-tip", { state: "detached" });
  // New data draws again.
  await p.evaluate(() => window.__bars([40, 40]));
  await p.waitForFunction(
    () =>
      document.querySelectorAll("#dot-bars .cu-dots-area svg g").length === 2,
  );
  assert.equal((await bars()).lit, 40, name + " update");
  // A hostile color never reaches a style, and labels stay text.
  const area = await p.evaluate(() => {
    const el = document.getElementById("dot-area");
    return {
      colors: [...el.querySelectorAll(".cu-dots-area svg g")].map(
        (g) => g.style.color,
      ),
      style: el.getAttribute("style") ?? "",
      title: el.querySelector(".cu-dots-head span").textContent,
      tags: el.querySelectorAll("img, script").length,
    };
  });
  assert.deepEqual(area.colors, ["", "", ""], name + " drops unsafe colors");
  assert.doesNotMatch(area.style, /url|evil/);
  assert.equal(area.title, "<img src=x onerror=alert(1)>");
  assert.equal(area.tags, 0);
  const rest = await p.evaluate(() => ({
    gauge: document
      .querySelector("#dot-gauge svg[role=img]")
      .getAttribute("aria-label"),
    gaugeLit: document.querySelectorAll(
      "#dot-gauge .cu-gauge-dial > svg [data-on]",
    ).length,
    radial: document
      .querySelector("#dot-radial svg[role=img]")
      .getAttribute("aria-label"),
    spokes: document.querySelectorAll("#dot-radial .cu-radial-dial > svg g")
      .length,
    read: document.getElementById("dot-read").getAttribute("aria-label"),
    readTag: document.getElementById("dot-read").tagName,
    readLit: document.querySelectorAll("#dot-read [data-on]").length,
  }));
  assert.deepEqual(
    rest,
    {
      gauge: "Recovery: 50%",
      // 56 dots on the arc: the head sits at round(0.5 * 55) = 28, so 29 lit.
      gaugeLit: 29,
      radial: "Bedtime · 14 nights. 24 values",
      spokes: 24,
      read: "42",
      readTag: "SPAN",
      // "4" has 14 lit dots and "2" has 14.
      readLit: 28,
    },
    name + " other charts",
  );
}
