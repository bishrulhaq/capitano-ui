import {
  darkColors,
  lightColors,
  toCss,
  toVars,
  safeName,
  safeNumber,
  type ColorTokens,
  type Material,
  type Mode,
  type ShapeTokens,
} from "./tokens.js";

// ---------- color math ----------

const clamp = (n: number, a = 0, b = 1) => Math.min(b, Math.max(a, n));

/** Reads #rgb, #rrggbb or #rrggbbaa. */
export function parseColor(input: string): [number, number, number, number] {
  let h = input.trim().replace(/^#/, "");
  if (h.length === 3 || h.length === 4) h = [...h].map((c) => c + c).join("");
  if (!/^[0-9a-f]{6}([0-9a-f]{2})?$/i.test(h))
    throw new Error("Use a hex color such as #ff6a2b, got " + input);
  const n = (i: number) => parseInt(h.slice(i, i + 2), 16);
  return [n(0), n(2), n(4), h.length === 8 ? n(6) / 255 : 1];
}

const hex = (r: number, g: number, b: number, a = 1) =>
  "#" +
  [r, g, b]
    .map((v) =>
      Math.round(clamp(v, 0, 255))
        .toString(16)
        .padStart(2, "0"),
    )
    .join("") +
  (a < 1
    ? Math.round(clamp(a) * 255)
        .toString(16)
        .padStart(2, "0")
    : "");

function toHsl(r: number, g: number, b: number): [number, number, number] {
  r /= 255;
  g /= 255;
  b /= 255;
  const max = Math.max(r, g, b),
    min = Math.min(r, g, b);
  const l = (max + min) / 2;
  if (max === min) return [0, 0, l];
  const d = max - min;
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
  const h =
    max === r
      ? (g - b) / d + (g < b ? 6 : 0)
      : max === g
        ? (b - r) / d + 2
        : (r - g) / d + 4;
  return [h * 60, s, l];
}

function fromHsl(h: number, s: number, l: number): string {
  s = clamp(s);
  l = clamp(l);
  const k = (n: number) => (n + h / 30) % 12;
  const a = s * Math.min(l, 1 - l);
  const f = (n: number) =>
    l - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)));
  return hex(f(0) * 255, f(8) * 255, f(4) * 255);
}

function luminance(color: string) {
  const [r, g, b] = parseColor(color);
  const f = (v: number) => {
    v /= 255;
    return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
  };
  return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
}

/** WCAG contrast ratio, from 1 to 21. */
export function contrast(a: string, b: string) {
  const [x, y] = [luminance(a), luminance(b)].sort((p, q) => q - p);
  return (x + 0.05) / (y + 0.05);
}

/** Moves a color lighter or darker until it reads against a background. */
export function fitContrast(color: string, against: string, min: number) {
  if (contrast(color, against) >= min) return color;
  const [r, g, b] = parseColor(color);
  const [h, s, l] = toHsl(r, g, b);
  // Toward whichever end is further from the background.
  const lighter = contrast("#ffffff", against) >= contrast("#000000", against);
  for (let i = 1; i <= 50; i++) {
    const next = fromHsl(h * 1, s, l + (lighter ? i : -i) * 0.02);
    if (contrast(next, against) >= min) return next;
  }
  return lighter ? "#ffffff" : "#000000";
}

const withAlpha = (color: string, a: number) => {
  const [r, g, b] = parseColor(color);
  return hex(r, g, b, a);
};

// ---------- themes ----------

export type Theme = {
  name: string;
  accent: string;
  /** Scale for corner radius. */
  radius: number;
  /** Surface material this theme starts with. */
  material?: Material;
  font?: string;
  speed?: number;
  colors: Record<Mode, ColorTokens>;
  /** Things the contrast check had to change. */
  warnings: string[];
  /** CSS variables for one mode. */
  vars: (mode?: Mode) => Record<string, string>;
  /** CSS for both modes, under one selector. */
  css: (selector?: string) => string;
};

type Shape = {
  radius?: "sharp" | "default" | "soft" | number;
  material?: Material;
  font?: string;
  speed?: number;
};

const radiusScale = (r: Shape["radius"]) =>
  r === "sharp"
    ? 0.35
    : r === "soft"
      ? 1.5
      : typeof r === "number"
        ? safeNumber(r, 0, 4, "radius")
        : 1;

function build(
  name: string,
  colors: Record<Mode, ColorTokens>,
  shape: Shape,
  warnings: string[] = [],
): Theme {
  safeName(name);
  // A list of selectors has to stay together when more is added to it.
  const whole = (selector: string) =>
    selector.includes(",") ? ":is(" + selector + ")" : selector;
  const tokens: ShapeTokens = {
    radius: radiusScale(shape.radius),
    font: shape.font,
    speed: shape.speed,
  };
  const vars = (mode: Mode = "dark") => toVars(colors[mode], tokens);
  // Refuse unsafe values now, not when the theme is first used.
  vars("dark");
  vars("light");
  return {
    name,
    accent: colors.dark.accent,
    radius: tokens.radius,
    material: shape.material,
    font: shape.font,
    speed: shape.speed,
    colors,
    warnings,
    vars,
    css: (selector = '[data-cap-theme="' + name + '"]') => {
      const root = whole(selector);
      return (
        toCss(root + ", " + root + ' [data-cap-mode="dark"]', vars("dark")) +
        toCss(
          root +
            '[data-cap-mode="light"], ' +
            root +
            ' [data-cap-mode="light"]',
          vars("light"),
        )
      );
    },
  };
}

/**
 * Builds a theme from tokens you choose. Anything you leave out keeps the
 * default dark or light value.
 */
export function defineTheme(
  name: string,
  options: {
    accent?: string;
    dark?: Partial<ColorTokens>;
    light?: Partial<ColorTokens>;
  } & Shape = {},
): Theme {
  const pick = (
    base: ColorTokens,
    own?: Partial<ColorTokens>,
  ): ColorTokens => ({
    ...base,
    ...(options.accent ? { accent: options.accent } : {}),
    ...own,
  });
  return build(
    name,
    {
      dark: pick(darkColors, options.dark),
      light: pick(lightColors, options.light),
    },
    options,
  );
}

/**
 * Builds a whole theme from one accent color. Text and accent colors are
 * checked against their background, and nudged until they read well.
 */
export function createTheme(
  options: {
    accent: string;
    name?: string;
    /** 0 keeps the grays neutral, 1 tints them strongly with the accent. */
    tint?: number;
  } & Shape,
): Theme {
  const { name = "custom", tint = 0.5 } = options;
  const [r, g, b, a] = parseColor(options.accent);
  // Written out in full, as a color without its # is not valid CSS.
  const accent = hex(r, g, b, a);
  const [h, s] = toHsl(r, g, b);
  const sat = (0.05 + 0.16 * clamp(tint)) * clamp(s * 1.3 + 0.2);
  const warnings: string[] = [];
  const make = (mode: Mode): ColorTokens => {
    const dark = mode === "dark";
    const surface = dark ? fromHsl(h, sat, 0.085) : "#ffffff";
    const bg = dark ? fromHsl(h, sat, 0.055) : fromHsl(h, sat, 0.955);
    const fg = dark ? fromHsl(h, sat * 0.5, 0.96) : fromHsl(h, sat * 1.2, 0.1);
    const mutedWant = dark
      ? fromHsl(h, sat * 0.6, 0.66)
      : fromHsl(h, sat * 0.6, 0.4);
    const muted = fitContrast(mutedWant, surface, 4.5);
    if (muted !== mutedWant)
      warnings.push(mode + ": muted text was adjusted for contrast");
    const fitted = fitContrast(accent, surface, 3);
    if (fitted !== accent)
      warnings.push(
        mode +
          ": accent changed from " +
          accent +
          " to " +
          fitted +
          " so it shows on the surface",
      );
    const onAccent =
      contrast("#ffffff", fitted) >= contrast("#0b0b10", fitted)
        ? "#ffffff"
        : "#0b0b10";
    return {
      bg,
      surface,
      fg,
      muted,
      line: withAlpha(fg, dark ? 0.11 : 0.09),
      soft: withAlpha(fg, dark ? 0.06 : 0.045),
      accent: fitted,
      onAccent,
      shadow: dark
        ? "0 18px 40px #0000003d"
        : "0 16px 36px " + withAlpha(fromHsl(h, 0.4, 0.2), 0.14),
    };
  };
  return build(
    name,
    { dark: make("dark"), light: make("light") },
    options,
    warnings,
  );
}

// ---------- using a theme ----------

/** Puts a theme's CSS in the page once, so [data-cap-theme="name"] works. */
export function registerTheme(theme: Theme, options: { nonce?: string } = {}) {
  if (typeof document === "undefined") return;
  const id = "cap-theme-" + safeName(theme.name);
  let style = document.getElementById(id) as HTMLStyleElement | null;
  if (!style) {
    style = document.createElement("style");
    style.id = id;
    // A page with a strict Content-Security-Policy needs the nonce its policy allows.
    if (options.nonce) style.nonce = options.nonce;
    document.head.append(style);
  }
  style.textContent = theme.css();
}

export type ThemeTarget = {
  mode?: Mode;
  material?: Material;
  /** Defaults to the whole page. */
  target?: HTMLElement;
};

// What an element had before a theme was applied to it, and what it was given.
type Setting = "capMode" | "capMaterial";
const given = new WeakMap<
  HTMLElement,
  [key: Setting, before: string | undefined, now: string][]
>();

/**
 * Switches a theme on for the page or for one element. Every call says it all:
 * a mode or material that an earlier call set, and this one leaves out, goes
 * back to what the element had before. null takes the theme off again.
 */
export function applyTheme(
  theme: string | Theme | null,
  options: ThemeTarget = {},
) {
  const name = typeof theme === "string" ? theme : theme?.name;
  if (name && name !== "default") safeName(name);
  if (typeof document === "undefined") return;
  const el = options.target ?? document.documentElement;
  for (const key of (el.dataset.capVars ?? "").split(" ").filter(Boolean))
    el.style.removeProperty(key);
  delete el.dataset.capVars;
  if (name && name !== "default") el.dataset.capTheme = name;
  else delete el.dataset.capTheme;
  for (const [key, before, now] of given.get(el) ?? [])
    // Left alone when something else has changed it since.
    if (el.dataset[key] === now)
      if (before === undefined) delete el.dataset[key];
      else el.dataset[key] = before;
  const changes: [Setting, string | undefined, string][] = [];
  const set = (key: Setting, value: string | undefined) => {
    if (!value) return;
    changes.push([key, el.dataset[key], value]);
    el.dataset[key] = value;
  };
  set("capMode", options.mode);
  const material =
    options.material ??
    (typeof theme === "object" ? theme?.material : undefined);
  set("capMaterial", material);
  given.set(el, changes);
  if (theme && typeof theme === "object") {
    const vars = theme.vars(el.dataset.capMode === "light" ? "light" : "dark");
    for (const [k, v] of Object.entries(vars)) el.style.setProperty(k, v);
    el.dataset.capVars = Object.keys(vars).join(" ");
  }
}
