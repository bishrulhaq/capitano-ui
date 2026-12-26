"use client";
// Layout pieces. They say what the layout is for (a stack, a grid, a split)
// and work out the rest from the space they are given, so there are no
// breakpoints to write. Every piece is a class plus data attributes, which
// means the same rules serve plain HTML, Vue and Svelte through theme.css.
import { createElement, type CSSProperties, type ReactNode } from "react";
import { motionProps, type CommonProps } from "./motion.js";
import { layoutParts, type LayoutKind, type Space } from "./layout-core.js";

export type { Space };

type LayTag =
  | "div"
  | "section"
  | "article"
  | "nav"
  | "header"
  | "footer"
  | "main"
  | "aside"
  | "ul"
  | "ol"
  | "li"
  | "form";

type TextTag =
  | "span"
  | "p"
  | "h1"
  | "h2"
  | "h3"
  | "h4"
  | "h5"
  | "h6"
  | "label"
  | "strong"
  | "em"
  | "small";

type LayoutProps = CommonProps & {
  /** Element to render. Only layout elements are accepted. */
  as?: LayTag;
  /** Name read by screen readers. */
  label?: string;
  children?: ReactNode;
};

// The framework-free core checks every value and works out the markup.
function layRoot(
  kind: LayoutKind,
  { as, label, children, ...common }: LayoutProps,
  options: Record<string, unknown> = {},
) {
  const parts = layoutParts(kind, {
    ...options,
    as,
    material: common.material,
  });
  return createElement(
    parts.tag,
    {
      ...motionProps(parts.base, common, parts.vars as CSSProperties),
      "aria-label": label || undefined,
      ...parts.attrs,
    },
    children,
  );
}

/**
 * Children in a line, down or across, with one gap between them.
 * Give collapse a width: the row shares its space equally and turns into a
 * column when the stack itself is narrower than that.
 */
export function Stack({
  gap,
  pad,
  direction,
  align,
  justify,
  wrap,
  collapse,
  ...rest
}: LayoutProps & {
  gap?: Space;
  pad?: Space;
  direction?: "down" | "across";
  align?: "start" | "center" | "end" | "stretch" | "baseline";
  justify?: "start" | "center" | "end" | "between";
  /** Let a row run onto more lines. */
  wrap?: boolean;
  /** Stack width in pixels below which a row becomes a column. 0 is off. */
  collapse?: number;
}) {
  return layRoot("stack", rest, {
    gap,
    pad,
    direction,
    align,
    justify,
    wrap,
    collapse,
  });
}

/**
 * Equal columns that fit themselves. min is the narrowest a column may get,
 * columns is the most columns allowed. Between the two the grid decides.
 */
export function Grid({
  gap,
  pad,
  min,
  columns,
  align,
  ...rest
}: LayoutProps & {
  gap?: Space;
  pad?: Space;
  /** Narrowest column in pixels. Default 160. */
  min?: number;
  /** Most columns in a row, 1 to 12. 0 or left out is as many as fit. */
  columns?: number;
  align?: "start" | "center" | "end" | "stretch";
}) {
  return layRoot("grid", rest, { gap, pad, min, columns, align });
}

/**
 * A side pane next to the main content. The side keeps its width while the
 * main part has room, and the two stack when it does not.
 */
export function Split({
  gap,
  pad,
  side,
  sideWidth,
  minMain,
  align,
  ...rest
}: LayoutProps & {
  gap?: Space;
  pad?: Space;
  /** Which child is the side pane: the first (start) or the last (end). */
  side?: "start" | "end";
  /** Side pane width in pixels. Default 200. */
  sideWidth?: number;
  /** Share of the row the main part must keep, 30 to 90 percent. Default 55. */
  minMain?: number;
  align?: "start" | "center" | "end" | "stretch";
}) {
  return layRoot("split", rest, { gap, pad, side, sideWidth, minMain, align });
}

/**
 * A plain container. Turn on surface to paint it with the current material,
 * and center to keep it in the middle of the page at maxWidth.
 */
export function Box({
  pad,
  radius,
  surface,
  width,
  maxWidth,
  center,
  ...rest
}: LayoutProps & {
  pad?: Space;
  /** Corner size. A surface starts at m. */
  radius?: "none" | "s" | "m" | "l" | "full";
  /** Paint it as a surface that follows theme, mode and material. */
  surface?: boolean;
  /** Fixed width in pixels. */
  width?: number;
  /** Widest it may get, in pixels. */
  maxWidth?: number;
  /** Center it in its parent. */
  center?: boolean;
}) {
  return layRoot("box", rest, {
    pad,
    radius,
    surface,
    width,
    maxWidth,
    center,
  });
}

/**
 * Text on the type scale. Large sizes grow with the space around them.
 * clamp cuts the text after that many lines.
 */
export function Text({
  as,
  size,
  weight,
  tone,
  align,
  clamp,
  wrap,
  children,
  ...common
}: CommonProps & {
  /** Element to render. Only text elements are accepted. */
  as?: TextTag;
  /** inherit keeps the size of the text around it. */
  size?: "inherit" | "xs" | "s" | "m" | "l" | "xl" | "2xl" | "3xl";
  weight?: "inherit" | "regular" | "medium" | "bold";
  tone?: "inherit" | "fg" | "muted" | "accent";
  align?: "start" | "center" | "end";
  /** Most lines shown, 1 to 6. 0 is no limit. */
  clamp?: number;
  /** balance evens out headline lines, pretty avoids a lone last word. */
  wrap?: "normal" | "balance" | "pretty" | "nowrap";
  children?: ReactNode;
}) {
  const parts = layoutParts("text", {
    as,
    size,
    weight,
    tone,
    align,
    clamp,
    wrap,
  });
  return createElement(
    parts.tag,
    {
      ...motionProps("cap-type", common, parts.vars as CSSProperties),
      ...parts.attrs,
    },
    children,
  );
}

/**
 * A hairline. It needs no direction: inside a row it stands up, inside a
 * column it lies down.
 */
export function Divider(common: CommonProps) {
  return createElement("div", {
    ...motionProps("cap-divider", common),
    ...layoutParts("divider").attrs,
  });
}

/** Empty space. With no size it takes all the room that is left over. */
export function Spacer({
  size,
  ...common
}: CommonProps & {
  /** Fixed size on the spacing scale. fill, or left out, takes what is left. */
  size?: Space | "fill";
}) {
  return createElement("div", {
    ...motionProps("cap-spacer", common),
    ...layoutParts("spacer", { size }).attrs,
  });
}
