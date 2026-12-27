// Every component can be drawn on a server, and a page drawn there is saved
// so that the browser test can take it over. Shared by Vue and Svelte:
//   node ssr.mjs <name of the theme component>
import assert from "node:assert/strict";
import { readFileSync, writeFileSync } from "node:fs";
import { draw, names, page } from "./server/ssr.js";

assert.ok(names.length > 100, "found " + names.length + " components");
for (const name of names)
  assert.equal(typeof (await draw(name, { name: "network" })), "string", name);
const html = await page();
assert.match(html, /cap-stack/);
// The theme is in the markup, so the page has its colors before any script.
const { createTheme } = await import("capitano-ui/core");
const themed = await draw(process.argv[2], {
  theme: createTheme({ accent: "#ff6a2b", name: "brand", material: "glass" }),
  mode: "light",
});
for (const part of [
  /data-cap-theme="brand"/,
  /data-cap-mode="light"/,
  /data-cap-material="glass"/,
  /--cap-accent:/,
])
  assert.match(themed, part);
const shell = readFileSync("dist/index.html", "utf8");
writeFileSync(
  "dist/served.html",
  shell.replace('<div id="app"></div>', () => `<div id="app">${html}</div>`),
);
