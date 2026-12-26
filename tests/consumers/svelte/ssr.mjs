// Every component can be drawn on a server, and a page drawn there is saved
// so that the browser test can take it over.
import assert from "node:assert/strict";
import { readFileSync, writeFileSync } from "node:fs";
import { draw, names, page } from "./server/ssr.js";

assert.ok(names.length > 100, "found " + names.length + " components");
for (const name of names)
  assert.equal(typeof (await draw(name, { name: "network" })), "string", name);
const html = await page();
assert.match(html, /cap-stack/);
const shell = readFileSync("dist/index.html", "utf8");
writeFileSync(
  "dist/served.html",
  shell.replace('<div id="app"></div>', () => `<div id="app">${html}</div>`),
);
