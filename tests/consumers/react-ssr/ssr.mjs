import assert from "node:assert/strict";
import { renderToString } from "react-dom/server";
import { createElement as h } from "react";
import * as UI from "capitano-ui";
// Importing and rendering on the server must not touch window or document.
const html = renderToString(
  h(
    UI.Theme,
    { theme: "midnight", mode: "dark", material: "glass" },
    h(UI.PromptBox, { onSubmit() {} }),
    h(UI.GlassWeather, { place: "Oslo", temperatures: [1, 2, 3, 4, 5] }),
    h(UI.ThemeSwitcher, {}),
    h(UI.Modal, { open: false, onClose() {}, title: "x" }, "y"),
  ),
);
assert.match(html, /data-cap-theme="midnight"/);
assert.match(html, /data-cap-material="glass"/);
assert.doesNotMatch(html, /<script/i);
// Unsafe theme name on the server throws instead of rendering.
assert.throws(
  () => renderToString(h(UI.Theme, { theme: 'x" onload="alert(1)' })),
  /Theme names/,
);
assert.doesNotThrow(() => UI.applyTheme("midnight"));
assert.throws(() => UI.applyTheme('x"]{'), /Theme names/);
// Every export loads.
const names = Object.keys(UI);
assert.ok(names.length > 90, "exports " + names.length);
console.log("SSR ok,", names.length, "exports");
