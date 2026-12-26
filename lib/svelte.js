// Svelte actions for the theme layer and the canvas drawings. They work with
// any framework that can run a function on an element.
//
//   <div use:capTheme={{ theme: "midnight", mode: "dark", material: "glass" }}>
//   <canvas use:capScene={{ scene: "knot", color: "#6dfce4" }}></canvas>
//   <canvas use:capField={{ orb: true }}></canvas>
//   <div use:capLayout={{ piece: "stack", gap: "m", collapse: 480 }}>
import { applyTheme } from "./theme.js";
import { materials } from "./tokens.js";
import { mountScene, mountField, mountVoice } from "./canvas.js";
import { mountDots } from "./dots-dom.js";
import { mountMate } from "./mate-dom.js";
import { layoutParts } from "./layout-core.js";

const modes = ["dark", "light"];
const pick = (value, allowed) => (allowed.includes(value) ? value : undefined);

export function capTheme(node, options = {}) {
  const apply = (next) => {
    const { theme, mode, material } = next ?? {};
    applyTheme(theme ?? null, {
      target: node,
      mode: pick(mode, modes),
      material: pick(material, materials),
    });
  };
  apply(options);
  return {
    update: apply,
    destroy: () => applyTheme(null, { target: node }),
  };
}

/** Runs a ready-made drawing on a canvas. Change scene to swap drawings. */
export function capScene(node, options) {
  let scene = options?.scene;
  let handle = mountScene(node, scene, options ?? {});
  return {
    update(given) {
      const next = given ?? {};
      if (next.scene === scene) return handle.update(next);
      handle.destroy();
      scene = next.scene;
      handle = mountScene(node, scene, next);
    },
    destroy: () => handle.destroy(),
  };
}

/** Runs the dot sphere (orb: true) or the dot wave on a canvas. */
export function capField(node, options = {}) {
  const handle = mountField(node, options ?? {});
  return {
    update: (next) => handle.update(next ?? {}),
    destroy: () => handle.destroy(),
  };
}

/**
 * Turns an element into a dot chart. `chart` is "readout", "area", "bars",
 * "gauge" or "radial"; the rest are that chart's options.
 */
export function capDots(node, options = {}) {
  let kind = options?.chart ?? "area";
  let handle = mountDots(node, kind, options ?? {});
  return {
    update(next = {}) {
      const wanted = next?.chart ?? "area";
      if (wanted === kind) return handle.update(next ?? {});
      handle.destroy();
      kind = wanted;
      handle = mountDots(node, kind, next ?? {});
    },
    destroy: () => handle.destroy(),
  };
}

/** Turns an element, best a span, into a Shipmate. */
export function capMate(node, options = {}) {
  const handle = mountMate(node, options ?? {});
  return {
    update: (next = {}) => handle.update(next ?? {}),
    destroy: () => handle.destroy(),
  };
}

/** Runs the rainbow dot meter of Voice Dots on a canvas. */
export function capVoice(node, options = {}) {
  const handle = mountVoice(node, options ?? {});
  return {
    update: (next) => handle.update(next ?? {}),
    destroy: () => handle.destroy(),
  };
}

/**
 * Turns an element into a layout piece: stack, grid, split, box, text,
 * divider or spacer. Options are the same as the React props. The element
 * itself is yours, so `as` is not used here.
 */
export function capLayout(node, options = {}) {
  let classes = [];
  let attrs = [];
  let vars = [];
  const clear = () => {
    for (const name of classes) node.classList.remove(name);
    for (const name of attrs) node.removeAttribute(name);
    for (const name of vars) node.style.removeProperty(name);
  };
  const apply = (given) => {
    const next = given ?? {};
    const parts = layoutParts(next.piece, next);
    clear();
    classes = parts.base.split(" ");
    attrs = [];
    vars = Object.keys(parts.vars);
    node.classList.add(...classes);
    const named = { ...parts.attrs, "aria-label": next.label || undefined };
    for (const [name, value] of Object.entries(named))
      if (value !== undefined) {
        node.setAttribute(name, value);
        attrs.push(name);
      }
    for (const name of vars) node.style.setProperty(name, parts.vars[name]);
  };
  apply(options);
  return {
    update: apply,
    destroy: clear,
  };
}
