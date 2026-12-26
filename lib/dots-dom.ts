// Draws a dot chart with plain DOM calls, for pages without React or Vue.
// The Svelte action uses it. Text is always added as text, never as markup.
import {
  dotChart,
  type DotNode,
  type DotChartKind,
  type DotChartOptions,
} from "./dots-core.js";
import { cleanStyle } from "./motion.js";

/** What every chart panel takes on top of its own options. */
export type DotPanelOptions = {
  /** Accent color. */
  color?: string;
  /** Corner radius in pixels. */
  radius?: number;
  /** Surface colors. Leave out to follow the theme and mode around it. */
  tone?: "dark" | "light" | "glass";
  /** How the surface is painted. Leave out to follow the theme. */
  material?: "plain" | "glass" | "frosted" | "solid" | "soft";
};

export type DotChartHandle = {
  /** Draw again with new options. Anything left out goes back to its default. */
  update(options?: object): void;
  /** Remove the chart and everything it added to the element. */
  destroy(): void;
};

const dotSvg = new Set([
  "svg",
  "g",
  "circle",
  "line",
  "path",
  "rect",
  "ellipse",
  "text",
  "defs",
  "stop",
  "clipPath",
  "linearGradient",
  "radialGradient",
]);
const dotKebab = (name: string) =>
  name.startsWith("--")
    ? name
    : name.replace(/[A-Z]/g, (letter) => "-" + letter.toLowerCase());

function dotStyle(
  el: HTMLElement | SVGElement,
  style: Record<string, string | undefined> | undefined,
) {
  const names: string[] = [];
  for (const [name, value] of Object.entries(cleanStyle(style))) {
    if (value === undefined) continue;
    el.style.setProperty(dotKebab(name), value);
    names.push(dotKebab(name));
  }
  return names;
}

/** Builds one node of a drawing tree. Text is added as text, never as markup. */
export function dotBuild(node: DotNode | string, doc: Document): Node {
  if (typeof node === "string") return doc.createTextNode(node);
  const el = dotSvg.has(node.tag)
    ? doc.createElementNS("http://www.w3.org/2000/svg", node.tag)
    : doc.createElement(node.tag);
  for (const [name, value] of Object.entries(node.attrs ?? {}))
    if (value !== undefined) el.setAttribute(name, value);
  dotStyle(el, node.style);
  if (node.hover) el.setAttribute("data-dots-hover", "");
  for (const child of node.children ?? []) el.append(dotBuild(child, doc));
  return el;
}

const dotFind = (
  nodes: (DotNode | string)[],
  cls: string,
): DotNode | undefined => {
  for (const node of nodes) {
    if (typeof node === "string") continue;
    if (node.attrs?.class === cls) return node;
    const inside = dotFind(node.children ?? [], cls);
    if (inside) return inside;
  }
  return undefined;
};

/**
 * Turns an element into a dot chart: "readout", "area", "bars", "gauge" or
 * "radial". Use a span for a readout and a div for the others.
 */
export function mountDots<K extends DotChartKind>(
  el: HTMLElement,
  kind: K,
  options: DotChartOptions[K] & DotPanelOptions = {},
): DotChartHandle {
  let undo = () => {};
  function draw(next: DotChartOptions[K] & DotPanelOptions) {
    undo();
    const o = next ?? {};
    const chart = dotChart(kind, o);
    const classes = (chart.base + (chart.panel ? " cu-panel" : "")).split(" ");
    const attrs: Record<string, string | undefined> = { ...chart.attrs };
    let vars = chart.vars;
    if (chart.panel) {
      const tones = ["dark", "light", "glass"];
      const materials = ["plain", "glass", "frosted", "solid", "soft"];
      if (tones.includes(o.tone as string)) {
        attrs["data-tone"] = o.tone;
        attrs["data-cap-mode"] = o.tone === "light" ? "light" : "dark";
      }
      if (materials.includes(o.material as string))
        attrs["data-cap-material"] = o.material;
      vars = {
        ...vars,
        "--cu-accent": typeof o.color === "string" ? o.color : undefined,
        "--cu-radius":
          typeof o.radius === "number" && Number.isFinite(o.radius)
            ? o.radius + "px"
            : undefined,
      };
    }
    el.classList.add(...classes);
    for (const [name, value] of Object.entries(attrs))
      if (value !== undefined) el.setAttribute(name, value);
    const styled = dotStyle(el, vars);
    el.replaceChildren(
      ...chart.render(null).map((node) => dotBuild(node, el.ownerDocument)),
    );
    const svg = el.querySelector("[data-dots-hover]");
    let hot: number | null = null;
    // A pointer move only marks the column and moves the small value label.
    // The chart is not drawn again, so the pointer never loses its element.
    const show = (value: number | null) => {
      if (value === hot || !svg) return;
      hot = value;
      [...svg.children].forEach((child, i) =>
        child.toggleAttribute("data-hot", child.tagName === "g" && i === hot),
      );
      svg.parentElement?.querySelector(".cu-dots-tip")?.remove();
      const tip = dotFind(chart.render(hot), "cu-dots-tip");
      if (tip) svg.parentElement?.append(dotBuild(tip, el.ownerDocument));
    };
    const move = (e: Event) => {
      const at = e as PointerEvent;
      show(chart.hit(svg!.getBoundingClientRect(), at.clientX, at.clientY));
    };
    const leave = () => show(null);
    svg?.addEventListener("pointermove", move);
    svg?.addEventListener("pointerleave", leave);
    undo = () => {
      svg?.removeEventListener("pointermove", move);
      svg?.removeEventListener("pointerleave", leave);
      el.replaceChildren();
      el.classList.remove(...classes);
      for (const name of Object.keys(attrs)) el.removeAttribute(name);
      for (const name of styled) el.style.removeProperty(name);
      undo = () => {};
    };
  }
  draw(options);
  return {
    update: (next) =>
      draw((next ?? {}) as DotChartOptions[K] & DotPanelOptions),
    destroy: () => undo(),
  };
}
