import type { CSSProperties } from "react";
import { motionProps, type CommonProps, type SoundName } from "./motion.js";

type Material = "plain" | "glass" | "frosted" | "solid" | "soft";

export type Tone = "dark" | "light" | "glass";

/** Props shared by the chat, app and landing components. */
export type PanelProps = CommonProps & {
  /**
   * Surface colors. Leave out to follow the theme and mode around it.
   * glass is dark with a glass material, kept for older code.
   */
  tone?: Tone;
  /** How the surface is painted. Leave out to follow the theme. */
  material?: Material;
  /** Accent color. */
  color?: string;
  /** Corner radius in pixels. */
  radius?: number;
};

export function panelProps(
  base: string,
  { tone, material, color, radius, ...common }: PanelProps,
  extra?: CSSProperties,
  fallback?: SoundName,
) {
  const vars = {
    ...(color ? { "--cu-accent": color } : {}),
    ...(radius === undefined ? {} : { "--cu-radius": radius + "px" }),
    ...extra,
  } as CSSProperties;
  return {
    ...motionProps(base + " cu-panel", common, vars, fallback),
    "data-tone": tone,
    "data-cap-mode":
      common.colorMode ??
      (tone === "light" ? "light" : tone ? "dark" : undefined),
    "data-cap-material": material,
  };
}

/** True when the visitor asks for less motion. */
export const quiet = () =>
  typeof matchMedia !== "undefined" &&
  matchMedia("(prefers-reduced-motion: reduce)").matches;
