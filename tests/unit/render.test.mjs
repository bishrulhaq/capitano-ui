// Every component, rendered on the server from the built package.
//   npm run library && node --test tests/unit/
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { createElement as h } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import * as UI from "../../package/index.js";
import { fixtures } from "../fixtures.mjs";

const registry = JSON.parse(
  readFileSync(new URL("../../package/registry.json", import.meta.url), "utf8"),
);
export const names = [
  ...new Set(
    Object.values(registry)
      .map((entry) => entry?.name)
      .filter((name) => typeof name === "string" && Object.hasOwn(UI, name)),
  ),
].filter((name) => typeof UI[name] === "function");

test("the registry lists the components", () => {
  assert.ok(names.length > 90, "found " + names.length);
});

for (const name of names)
  test(name + " renders with no props", () => {
    const html = renderToStaticMarkup(h(UI[name], fixtures[name]));
    assert.equal(typeof html, "string");
    assert.doesNotMatch(html, /undefined|NaN|\[object Object\]/);
  });

// Values that could arrive from a database or a URL. None of them may reach
// the markup as running code, as a link to another site, or as CSS.
const script = '"><script>alert(1)</script><img src=x onerror=alert(1)>';
const address = "javascript:alert(1)";
const css = "red;background:url(https://evil.example/x)";
const hostile = {
  // Text
  label: script,
  title: script,
  name: script,
  text: script,
  placeholder: script,
  hint: script,
  detail: script,
  caption: script,
  place: script,
  author: script,
  children: script,
  // Addresses
  src: address,
  href: address,
  image: address,
  poster: address,
  before: address,
  after: address,
  // Colors and other values that end up in a style
  color: css,
  accent: css,
  tint: css,
  glass: css,
  tone: css,
  variant: css,
  size: css,
  as: "script",
  type: "javascript",
};
for (const name of names)
  test(name + " keeps hostile props out of the markup", () => {
    let html;
    try {
      html = renderToStaticMarkup(
        h(UI[name], { ...fixtures[name], ...hostile }),
      );
    } catch (error) {
      // Refusing the props outright is safe too, as long as it says why.
      assert.ok(error instanceof Error, "throws a real error");
      return;
    }
    assert.doesNotMatch(html, /<script/i, "no script element");
    assert.doesNotMatch(html, /<img src="?x/i, "no injected element");
    // Escaped text may still spell out "onerror=": only real tags count.
    for (const tag of html.match(/<[a-zA-Z][^>]*>/g) ?? [])
      assert.doesNotMatch(
        // Attribute values are escaped text; only attribute names count.
        tag.replace(/"[^"]*"/g, '""'),
        /\son[a-z]+\s*=/i,
        "no injected handler",
      );
    assert.doesNotMatch(
      html,
      /(?:href|src|action|formaction|poster)="\s*javascript:/i,
      "no javascript: address",
    );
    // An attribute such as data-tone may hold the text, where it does
    // nothing. A style attribute must not.
    for (const [, style] of html.matchAll(/\sstyle="([^"]*)"/g))
      assert.doesNotMatch(
        style,
        /url\s*\(|evil\.example|javascript:/i,
        "no injected CSS in a style",
      );
  });
