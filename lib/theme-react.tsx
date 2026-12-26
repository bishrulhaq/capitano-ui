"use client";
import type { CSSProperties, ReactNode } from "react";
import { safeName, type Material, type Mode } from "./tokens.js";
import type { Theme as ThemeData } from "./theme.js";
import { cleanStyle } from "./motion.js";

export type Theme = ThemeData;

/** Wraps part of a page in a theme. */
export function Theme({
  theme,
  mode,
  material,
  style,
  className,
  children,
}: {
  /** A registered theme name, or a theme made with createTheme or defineTheme. */
  theme?: string | ThemeData;
  mode?: Mode;
  material?: Material;
  style?: CSSProperties;
  className?: string;
  children?: ReactNode;
}) {
  const object = typeof theme === "object" ? theme : undefined;
  const name = object?.name ?? (theme as string | undefined);
  if (name && name !== "default") safeName(name);
  return (
    <div
      className={className}
      data-cap-theme={name && name !== "default" ? name : undefined}
      data-cap-mode={mode}
      data-cap-material={material ?? object?.material}
      style={cleanStyle({
        ...(object ? object.vars(mode ?? "dark") : {}),
        ...style,
      } as CSSProperties)}
    >
      {children}
    </div>
  );
}
