import type { CSSProperties } from "react";
import { motionProps, type CommonProps, type SoundName } from "./motion.js";

/** Props shared by the everyday controls, lists and surfaces. */
export type BasicProps = CommonProps & {
  /** Accent color. Leave out to follow the theme. */
  color?: string;
};

// Values can arrive from data. A color may not carry a URL or end the
// declaration, and a picture address must be a plain web or data address.
export const basicColor = (value: unknown) =>
  typeof value === "string" &&
  value.length < 80 &&
  !/url\s*\(|[;{}<>\\]|\/\*/i.test(value)
    ? value
    : undefined;
export const basicOne = <T extends string>(
  value: unknown,
  list: readonly T[],
  fallback: T,
) => (list.includes(value as T) ? (value as T) : fallback);
export const basicNum = (
  value: unknown,
  min: number,
  max: number,
  fallback: number,
) =>
  typeof value === "number" && Number.isFinite(value)
    ? Math.min(max, Math.max(min, value))
    : fallback;
/** The entries of a list that are objects, up to a number of them. */
export const basicList = <T extends object>(value: unknown, most: number) =>
  Array.isArray(value)
    ? (value as T[])
        .filter((entry) => !!entry && typeof entry === "object")
        .slice(0, most)
    : [];
/** A small number next to a label. Zero, or anything else, is not shown. */
export const basicCount = (value: unknown) =>
  typeof value === "number" && value > 0
    ? Math.round(basicNum(value, 0, 1e9, 0))
    : 0;

export function basicProps(
  base: string,
  { color, ...common }: BasicProps,
  extra?: CSSProperties,
  sound?: SoundName,
) {
  const accent = basicColor(color);
  return motionProps(
    base,
    common,
    { ...(accent ? { "--cu-accent": accent } : {}), ...extra },
    sound,
  );
}
