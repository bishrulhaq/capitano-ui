// Dot charts: one framework-free core feeds React, Vue and the DOM renderer.
//   npm run library && node --test tests/unit/
import assert from "node:assert/strict";
import { test } from "node:test";
import { createElement as h } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { dotChart } from "../../package/dots-core.js";
import { DotBars, DotArea, DotReadout } from "../../package/charts.js";

// Every node of a chart, flattened.
const walk = (nodes, out = []) => {
  for (const node of nodes) {
    if (typeof node === "string") continue;
    out.push(node);
    walk(node.children ?? [], out);
  }
  return out;
};
const lit = (nodes) =>
  walk(nodes).filter((n) => n.tag === "circle" && n.attrs["data-on"]).length;

test("the core and React draw the same dots", () => {
  const options = { data: [20, 30, 40], rows: 10, min: 15, max: 40 };
  const chart = dotChart("bars", options);
  const plot = chart.render(null)[1];
  // 2, 6 and 10 rows lit, each bar 2 dots wide.
  assert.equal(lit([plot]), 36);
  const html = renderToStaticMarkup(h(DotBars, options));
  // The head readout "30" adds its own lit dots; the plot comes after it.
  const plotHtml = html.slice(html.indexOf("cu-dots-plot"));
  assert.equal(plotHtml.match(/data-on="true"/g).length, 36);
  assert.match(html, /class="cu-dots cu-dotbars cu-panel"/);
  assert.equal(chart.base, "cu-dots cu-dotbars");
});

test("pointer position maps to a value", () => {
  const box = { left: 100, top: 0, width: 300, height: 100 };
  const bars = dotChart("bars", { data: [1, 2, 3], barWidth: 2, gap: 1 });
  assert.equal(bars.hit(box, 101, 50), 0);
  assert.equal(bars.hit(box, 250, 50), 1);
  assert.equal(bars.hit(box, 399, 50), 2);
  assert.equal(bars.hit(box, 9999, 50), 2);
  assert.equal(dotChart("bars", { data: [] }).hit(box, 150, 50), null);
  const tip = walk(bars.render(2)).find(
    (n) => n.attrs?.class === "cu-dots-tip",
  );
  assert.deepEqual(tip.children, ["3"]);
  // Four spokes over the full circle: straight right is inside the first.
  const radial = dotChart("radial", { data: [1, 2, 3, 4] });
  const square = { left: 0, top: 0, width: 100, height: 100 };
  assert.equal(radial.hit(square, 90, 40), 0);
  assert.equal(radial.hit(square, 10, 40), 3);
  assert.equal(dotChart("gauge").hit(square, 50, 50), null);
});

test("bad options are limited and unsafe colors are dropped", () => {
  const huge = Array.from({ length: 5000 }, () => 1);
  assert.equal(
    walk(dotChart("area", { data: huge, rows: 1e9 }).render(null)).filter(
      (n) => n.tag === "g",
    ).length,
    200,
  );
  for (const kind of ["readout", "area", "bars", "gauge", "radial"]) {
    for (const options of [
      undefined,
      null,
      { data: "nope", rows: NaN, dots: Infinity, rings: -4, sweep: NaN },
      { data: [NaN, Infinity, -1], min: NaN, max: NaN, value: NaN },
      { yLabels: "x", xLabels: 3, labels: {}, levels: "red", start: NaN },
    ]) {
      const nodes = walk(dotChart(kind, options).render(0));
      assert.ok(nodes.length > 0, kind);
      for (const node of nodes)
        for (const value of Object.values(node.attrs ?? {}))
          assert.doesNotMatch(String(value), /NaN|Infinity/, kind);
    }
  }
  const evil = "red;background:url(https://evil.example/x)";
  const area = dotChart("area", {
    data: [1, 2],
    levels: [{ min: 0, color: evil }],
  });
  for (const node of walk(area.render(null)))
    assert.doesNotMatch(JSON.stringify(node.style ?? {}), /evil/);
  assert.deepEqual(dotChart("readout", { color: evil }).vars, {});
  assert.doesNotMatch(
    renderToStaticMarkup(h(DotReadout, { color: evil })) +
      renderToStaticMarkup(
        h(DotArea, { color: evil, levels: [{ min: 0, color: evil }] }),
      ),
    /evil/,
  );
});
