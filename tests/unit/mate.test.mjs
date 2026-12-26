// Shipmate: one framework-free core feeds React, Vue and the DOM renderer.
//   npm run library && node --test tests/unit/
import assert from "node:assert/strict";
import { test } from "node:test";
import { createElement as h } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import {
  mateParts,
  mateLooks,
  mateShapes,
  mateStates,
  mateMoods,
} from "../../package/mate-core.js";
import { Shipmate } from "../../package/mate.js";

const walk = (nodes, out = []) => {
  for (const node of nodes) {
    if (typeof node === "string") continue;
    out.push(node);
    walk(node.children ?? [], out);
  }
  return out;
};

test("every look, shape, state and mood draws without bad numbers", () => {
  for (const look of mateLooks)
    for (const shape of mateShapes)
      for (const state of mateStates)
        for (const mood of mateMoods) {
          const nodes = walk(mateParts({ look, shape, state, mood }).render());
          assert.ok(nodes.length > 8, look + " " + shape);
          for (const node of nodes)
            for (const value of Object.values(node.attrs ?? {}))
              if (value !== undefined)
                assert.doesNotMatch(value, /NaN|Infinity|undefined/);
        }
});

test("the dot display keeps every dim dot inside the outline", () => {
  for (const shape of mateShapes) {
    const nodes = walk(mateParts({ look: "matrix", shape }).render());
    const dim = nodes.find((n) => n.attrs?.class === "cu-mate-dim").children;
    assert.ok(dim.length > 60, shape + " has " + dim.length + " dots");
    for (const dot of dim) {
      const far = Math.hypot(dot.attrs.cx - 50, dot.attrs.cy - 48);
      assert.ok(far < 41, shape);
    }
    // Six lit cells per eye, each with a glow under it.
    const lit = nodes.filter((n) => n.attrs?.class === "cu-mate-on");
    assert.equal(lit.length, 12, shape);
  }
});

test("state, badge and label reach the accessible name", () => {
  const name = (options) => mateParts(options).attrs["aria-label"];
  assert.equal(name(), "Shipmate");
  assert.equal(name({ state: "thinking" }), "Shipmate, thinking");
  assert.equal(name({ label: "Scout", badge: true }), "Scout, new");
  assert.equal(name({ state: "done", badge: 3 }), "Shipmate, done, 3 new");
  assert.equal(name({ badge: 5000 }), "Shipmate, 99+ new");
  assert.equal(name({ badge: 0 }), "Shipmate");
  assert.equal(name({ badge: -2 }), "Shipmate");
  assert.equal(name({ badge: NaN }), "Shipmate");
  assert.equal(name({ label: "x".repeat(500) }).length, 80);
  const html = renderToStaticMarkup(h(Shipmate, { state: "error", badge: 2 }));
  assert.match(html, /role="img"/);
  assert.match(html, /aria-label="Shipmate, something went wrong, 2 new"/);
  assert.match(html, /<svg[^>]*aria-hidden="true"/);
});

test("bad options fall back and nothing unsafe is written", () => {
  const evil = 'x" onload="alert(1)';
  const css = "red;background:url(https://evil.example/x)";
  const mate = mateParts(
    {
      look: evil,
      shape: evil,
      state: evil,
      mood: evil,
      size: 1e9,
      color: css,
      label: "<img src=x onerror=alert(1)>",
    },
    'a"><script>alert(1)</script>',
  );
  assert.equal(mate.attrs["data-look"], "jelly");
  assert.equal(mate.attrs["data-shape"], "buoy");
  assert.equal(mate.attrs["data-state"], "idle");
  assert.deepEqual(mate.vars, { "--cu-mate-size": "512px" });
  // The id only keeps letters, digits, _ and -.
  for (const node of walk(mate.render()))
    for (const value of Object.values(node.attrs ?? {}))
      assert.doesNotMatch(String(value), /[<>"]/);
  assert.equal(mateParts({ size: NaN }).vars["--cu-mate-size"], "96px");
  assert.equal(mateParts({ size: -5 }).vars["--cu-mate-size"], "12px");
  assert.doesNotThrow(() => mateParts(null).render());
  const html = renderToStaticMarkup(
    h(Shipmate, { color: css, look: evil, label: "<b>hi</b>" }),
  );
  assert.doesNotMatch(html, /evil|onload=|<b>|<script/);
  assert.match(html, /aria-label="&lt;b&gt;hi&lt;\/b&gt;"/);
});

test("two mates on a page never share an id, and paused holds still", () => {
  const html = renderToStaticMarkup(
    h("div", null, h(Shipmate), h(Shipmate, { paused: true })),
  );
  const ids = [...html.matchAll(/ id="([^"]+)"/g)].map((m) => m[1]);
  assert.ok(ids.length >= 4);
  assert.equal(new Set(ids).size, ids.length);
  for (const used of html.matchAll(/url\(#([^)]+)\)/g))
    assert.ok(ids.includes(used[1]), used[1]);
  assert.equal(html.match(/data-live=""/g).length, 1);
});
