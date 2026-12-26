// Design tokens: the values every component reads through CSS variables.
import { isSafeCss } from "./motion.js";

export type Mode = "dark" | "light";

/** How a surface is painted. Any theme works with any material. */
export type Material = "plain" | "glass" | "frosted" | "solid" | "soft";

export const materials: Material[] = [
  "plain",
  "glass",
  "frosted",
  "solid",
  "soft",
];

export type ColorTokens = {
  /** The page behind everything. */
  bg: string;
  /** Cards, panels and menus. */
  surface: string;
  /** Main text. */
  fg: string;
  /** Secondary text. */
  muted: string;
  /** Hairlines and borders. */
  line: string;
  /** Quiet fills for hover states and chips. */
  soft: string;
  /** Brand color. */
  accent: string;
  /** Text on top of the accent. */
  onAccent: string;
  /** Drop shadow under surfaces. */
  shadow: string;
};

export type ShapeTokens = {
  /** Multiplies every corner radius. 1 is the default, 0 is square. */
  radius: number;
  /** Font stack. Leave out to inherit the page font. */
  font?: string;
  /** Multiplies every animation speed. */
  speed?: number;
};

export const darkColors: ColorTokens = {
  bg: "#0b0b10",
  surface: "#141418",
  fg: "#f5f5f7",
  muted: "#a2a2ad",
  line: "#ffffff1c",
  soft: "#ffffff10",
  accent: "#d14309",
  onAccent: "#ffffff",
  shadow: "0 18px 40px #0000003d",
};

export const lightColors: ColorTokens = {
  bg: "#f3f2f6",
  surface: "#ffffff",
  fg: "#1b1b20",
  muted: "#696974",
  line: "#00000016",
  soft: "#0000000b",
  accent: "#d14309",
  onAccent: "#ffffff",
  shadow: "0 16px 36px #1b15381f",
};

const names: Record<keyof ColorTokens, string> = {
  bg: "--cap-bg",
  surface: "--cap-surface",
  fg: "--cap-fg",
  muted: "--cap-muted",
  line: "--cap-line",
  soft: "--cap-soft",
  accent: "--cap-accent",
  onAccent: "--cap-on-accent",
  shadow: "--cap-shadow",
};

// Theme values end up inside CSS and inside selectors. Anything that could end a
// declaration or a rule, or load something from a URL, is refused here, so a
// value that came from a user, a URL or a database cannot inject styles.

/** Theme names go into selectors, element ids and attributes. */
export function safeName(name: unknown): string {
  if (typeof name !== "string" || !/^[a-z][a-z0-9-]{0,39}$/i.test(name))
    throw new Error(
      "Theme names use letters, digits and dashes, start with a letter and stay under 40 characters.",
    );
  return name;
}

/** A single CSS value such as a color or a shadow. */
export function safeValue(value: unknown, what = "value"): string {
  if (typeof value !== "string" || !isSafeCss(value))
    throw new Error(
      "Not a safe CSS " + what + ": " + String(value).slice(0, 60),
    );
  return value;
}

/** A font stack: names, quotes and commas only. */
export function safeFont(value: unknown): string {
  if (
    typeof value !== "string" ||
    !/^[\w ,'"-]{1,200}$/.test(value) ||
    !isSafeCss(value)
  )
    throw new Error(
      "Use a plain font stack such as Inter, system-ui, sans-serif.",
    );
  return value;
}

/** A finite number inside a range. */
export function safeNumber(
  value: unknown,
  min: number,
  max: number,
  what: string,
) {
  if (typeof value !== "number" || !Number.isFinite(value))
    throw new Error(what + " must be a number.");
  return Math.min(max, Math.max(min, value));
}

/** CSS variables for a set of tokens. */
export function toVars(
  colors: Partial<ColorTokens>,
  shape: Partial<ShapeTokens> = {},
): Record<string, string> {
  const vars: Record<string, string> = {};
  for (const key of Object.keys(names) as (keyof ColorTokens)[])
    if (colors[key] !== undefined)
      vars[names[key]] = safeValue(colors[key], key);
  if (shape.radius !== undefined)
    vars["--cap-radius-scale"] = String(
      safeNumber(shape.radius, 0, 4, "radius"),
    );
  if (shape.font) vars["--cap-font"] = safeFont(shape.font);
  if (shape.speed !== undefined)
    vars["--cu-speed"] = String(safeNumber(shape.speed, 0.1, 10, "speed"));
  return vars;
}

/** One CSS rule from a set of variables. */
export function toCss(selector: string, vars: Record<string, string>) {
  if (/[{};<>\\\n\r@]|\/\*/.test(selector))
    throw new Error("Not a safe CSS selector.");
  for (const [k, v] of Object.entries(vars)) {
    if (!/^--[a-z][a-z0-9-]*$/i.test(k))
      throw new Error("Not a safe variable name.");
    safeValue(v, k);
  }
  return (
    selector +
    " {\n" +
    Object.entries(vars)
      .map(([k, v]) => "  " + k + ": " + v + ";")
      .join("\n") +
    "\n}\n"
  );
}
