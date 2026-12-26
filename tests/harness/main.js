// A bare page that shows one component from the built package, for the
// browser checks. /?c=Button shows Button, &mode=light switches the mode,
// and with no name it lists every component.
import { createElement as h, StrictMode, useEffect } from "react";
import { createRoot, hydrateRoot } from "react-dom/client";
import * as UI from "../../package/index.js";
import registry from "../../package/registry.json";
import { fixtures } from "../fixtures.mjs";

const names = [
  ...new Set(
    Object.values(registry)
      .map((entry) => entry?.name)
      .filter((name) => typeof name === "string" && Object.hasOwn(UI, name)),
  ),
].filter((name) => typeof UI[name] === "function");
window.capNames = names;

const query = new URLSearchParams(location.search);
const name = query.get("c") ?? "";

// &css=split loads css/base.css and the component's own small file in place
// of the whole styles.css, to check that the split files are complete.
const sheets = import.meta.glob("../../package/css/*.css");
const id = Object.keys(registry).find((key) => registry[key]?.name === name);
if (query.get("css") === "split") {
  await sheets["../../package/css/base.css"]();
  await sheets["../../package/css/" + id + ".css"]?.();
} else await import("../../package/styles.css");
const mode = query.get("mode") === "light" ? "light" : "dark";
document.documentElement.dataset.capMode = mode;
Object.assign(document.body.style, {
  margin: "0",
  minHeight: "100vh",
  display: "grid",
  placeItems: "center",
  padding: "48px",
  boxSizing: "border-box",
  background: "var(--cap-bg)",
  color: "var(--cap-fg)",
  fontFamily: "system-ui, sans-serif",
});

function Page() {
  useEffect(() => {
    document.body.dataset.ready = "true";
  }, []);
  // Only names from the list are looked up, never the raw query text.
  if (names.includes(name)) return h(UI[name], fixtures[name]);
  return h(
    "ul",
    null,
    names.map((n) => h("li", { key: n }, h("a", { href: "?c=" + n }, n))),
  );
}
createRoot(document.getElementById("root")).render(h(Page));

// For the behavior checks. capMount puts a component in a box of its own and
// can draw it again with other props. capHydrate takes over server markup and
// returns what React complained about.
const holder = () => document.body.appendChild(document.createElement("div"));
window.capMount = (name) => {
  const box = holder();
  const react = createRoot(box);
  return {
    box,
    render: (props) => react.render(h(UI[name], props)),
    remove: () => {
      react.unmount();
      box.remove();
    },
  };
};
// Effects run once React has taken over the markup, however slow the machine.
function Ready({ done, children }) {
  useEffect(done, [done]);
  return children;
}
window.capHydrate = async (name, html) => {
  const box = holder();
  box.innerHTML = html;
  const problems = [];
  const log = console.error;
  console.error = (...parts) => problems.push(parts.join(" ").slice(-900));
  let react;
  const ready = new Promise((resolve) => {
    const done = () => resolve(true);
    react = hydrateRoot(
      box,
      h(StrictMode, null, h(Ready, { done }, h(UI[name], fixtures[name]))),
      { onRecoverableError: (e) => problems.push(String(e.message)) },
    );
  });
  const late = new Promise((resolve) => setTimeout(resolve, 10000, false));
  if (!(await Promise.race([ready, late])))
    problems.push("React did not take over the markup in 10 seconds");
  // React reports what it had to repair just after that.
  await new Promise((resolve) => setTimeout(resolve, 40));
  react.unmount();
  console.error = log;
  box.remove();
  return problems;
};
// The parts without a framework, for the same checks.
window.capThemes = () =>
  Promise.all([
    import("../../package/theme.js"),
    import("../../package/element.js"),
    import("../../package/svelte.js"),
  ]);
