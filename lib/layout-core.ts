// The layout pieces without a framework: given a piece and its options, this
// returns the element, class, attributes and CSS variables to put on it.
// React, Vue and Svelte all build on it, so they produce the same markup.

/** A step on the spacing scale. Steps grow and shrink with the density. */
export type Space = "none" | "xs" | "s" | "m" | "l" | "xl" | "2xl";

export type LayoutKind =
  "stack" | "grid" | "split" | "box" | "text" | "divider" | "spacer";

export type LayoutParts = {
  /** Element name, always one from a fixed list. */
  tag: string;
  /** Class names. */
  base: string;
  /** Attributes. undefined means the attribute is left off. */
  attrs: Record<string, string | undefined>;
  /** CSS variables, only the ones that are set. */
  vars: Record<string, string>;
};

// Values can arrive from data, so each one is checked against its list
// before it reaches an attribute. Anything else is dropped.
const laySpaces = ["none", "xs", "s", "m", "l", "xl", "2xl"];
const layTags = [
  "div",
  "section",
  "article",
  "nav",
  "header",
  "footer",
  "main",
  "aside",
  "ul",
  "ol",
  "li",
  "form",
];
const layTextTags = [
  "span",
  "p",
  "h1",
  "h2",
  "h3",
  "h4",
  "h5",
  "h6",
  "label",
  "strong",
  "em",
  "small",
];
const layMaterials = ["plain", "glass", "frosted", "solid", "soft"];
const layAligns = ["start", "center", "end", "stretch", "baseline"];
const layJustifies = ["start", "center", "end", "between"];
const layOne = (value: unknown, list: string[]) =>
  typeof value === "string" && list.includes(value) ? value : undefined;
// Zero and below mean "not set", so a control can switch a number off.
const layPx = (value: unknown, min: number, max: number) =>
  typeof value === "number" && Number.isFinite(value) && value > 0
    ? Math.min(max, Math.max(min, value)) + "px"
    : undefined;
const layCount = (value: unknown, min: number, max: number) =>
  typeof value === "number" && Number.isFinite(value) && value > 0
    ? String(Math.min(max, Math.max(min, Math.round(value))))
    : undefined;
const layFlag = (value: unknown) => (value ? "" : undefined);

/** Works out the markup for one layout piece. Unknown options are ignored. */
export function layoutParts(
  kind: LayoutKind,
  options: Record<string, unknown> = {},
): LayoutParts {
  const o = options;
  const tag = layOne(o.as, layTags) ?? "div";
  const gap = layOne(o.gap, laySpaces);
  const pad = layOne(o.pad, laySpaces);
  let parts: Omit<LayoutParts, "vars"> & {
    vars?: Record<string, string | undefined>;
  };
  if (kind === "stack") {
    const width = layPx(o.collapse, 120, 2400);
    parts = {
      tag,
      base: "cap-stack",
      attrs: {
        "data-cap-gap": gap,
        "data-cap-pad": pad,
        "data-cap-flow":
          o.direction === "across" || width ? "across" : undefined,
        "data-cap-align": layOne(o.align, layAligns),
        "data-cap-justify": layOne(o.justify, layJustifies),
        "data-cap-wrap": layFlag(o.wrap),
        "data-cap-collapse": layFlag(width),
      },
      vars: { "--cap-collapse": width },
    };
  } else if (kind === "grid") {
    parts = {
      tag,
      base: "cap-grid",
      attrs: {
        "data-cap-gap": gap,
        "data-cap-pad": pad,
        "data-cap-align": layOne(o.align, layAligns),
      },
      vars: {
        "--cap-min": layPx(o.min, 40, 1200),
        "--cap-columns": layCount(o.columns, 1, 12),
      },
    };
  } else if (kind === "split") {
    const share = layCount(o.minMain, 30, 90);
    parts = {
      tag,
      base: "cap-split",
      attrs: {
        "data-cap-gap": gap,
        "data-cap-pad": pad,
        "data-cap-side": o.side === "end" ? "end" : undefined,
        "data-cap-align": layOne(o.align, layAligns),
      },
      vars: {
        "--cap-side": layPx(o.sideWidth, 80, 800),
        "--cap-main": share && share + "%",
      },
    };
  } else if (kind === "box") {
    parts = {
      tag,
      base: o.surface || o.material ? "cap-box cap-surface" : "cap-box",
      attrs: {
        "data-cap-pad": pad,
        "data-cap-radius": layOne(o.radius, ["none", "s", "m", "l", "full"]),
        "data-cap-center": layFlag(o.center),
        "data-cap-material": layOne(o.material, layMaterials),
      },
      vars: {
        "--cap-width": layPx(o.width, 0, 4000),
        "--cap-max": layPx(o.maxWidth, 0, 4000),
      },
    };
  } else if (kind === "text") {
    const lines = layCount(o.clamp, 1, 6);
    parts = {
      tag: layOne(o.as, layTextTags) ?? "span",
      base: "cap-type",
      attrs: {
        "data-cap-size": layOne(o.size, [
          "xs",
          "s",
          "m",
          "l",
          "xl",
          "2xl",
          "3xl",
        ]),
        "data-cap-weight": layOne(o.weight, ["regular", "medium", "bold"]),
        "data-cap-tone": layOne(o.tone, ["fg", "muted", "accent"]),
        "data-cap-align": layOne(o.align, ["start", "center", "end"]),
        "data-cap-wrap": layOne(o.wrap, ["balance", "pretty", "nowrap"]),
        "data-cap-clamp": layFlag(lines),
      },
      vars: { "--cap-lines": lines },
    };
  } else if (kind === "spacer") {
    parts = {
      tag: "div",
      base: "cap-spacer",
      attrs: {
        "data-cap-size": layOne(o.size, laySpaces),
        "aria-hidden": "true",
      },
    };
  } else {
    parts = {
      tag: "div",
      base: "cap-divider",
      attrs: { "aria-hidden": "true" },
    };
  }
  const vars: Record<string, string> = {};
  for (const [key, value] of Object.entries(parts.vars ?? {}))
    if (value !== undefined) vars[key] = value;
  return { ...parts, vars };
}
