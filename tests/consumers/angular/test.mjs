import assert from "node:assert/strict";
export default async function (p, name) {
  await p.waitForSelector("#a1");
  const read = () =>
    p.evaluate(() => {
      const e = document.getElementById("el");
      return {
        t: e.dataset.capTheme,
        m: e.dataset.capMode,
        mat: e.dataset.capMaterial,
        blur: getComputedStyle(document.getElementById("a1")).backdropFilter,
        plain: getComputedStyle(document.getElementById("plain"))
          .backdropFilter,
      };
    });
  let r = await read();
  assert.deepEqual([r.t, r.m, r.mat], ["midnight", "dark", "glass"], name);
  assert.match(r.blur, /blur/);
  assert.match(r.plain, /blur/);
  await p.evaluate(() => window.__set("rose", "light", "solid"));
  await p.waitForTimeout(150);
  r = await read();
  assert.deepEqual([r.t, r.m, r.mat], ["rose", "light", "solid"]);
  assert.equal(r.blur, "none");
  await p.evaluate(() => window.__custom());
  assert.equal(
    await p.evaluate(() => document.getElementById("el").dataset.capTheme),
    "brand",
  );
  await p.evaluate(() => window.__set('x"] body{', "<img>", 'glass"]{'));
  await p.waitForTimeout(150);
  assert.equal(
    await p.evaluate(
      () => document.querySelectorAll("style[id^=cap-theme]").length,
    ),
    0,
  );
  assert.equal(
    await p.evaluate(() => document.getElementById("el").dataset.capTheme),
    "brand",
    "the theme object wins and the bad attribute is ignored",
  );
}
