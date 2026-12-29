"use client";
// Capitano Icons: each shape is drawn once on a 24 grid and painted four ways.
import { useId, type SVGProps } from "react";
import { cleanStyle, cleanPaint, pick } from "./motion.js";

export type CapIconVariant =
  "plain" | "shaded" | "3d" | "duet" | "ascii" | "ascii-3d";

export const charms = {
  sunset: ["#ffb13b", "#f43f8e"],
  ocean: ["#22d3ee", "#6366f1"],
  berry: ["#f472b6", "#8b5cf6"],
  mint: ["#a3e635", "#0d9488"],
  gold: ["#ffe08a", "#f59e0b"],
  violet: ["#a78bfa", "#4f46e5"],
};
export type CapIconCharm = keyof typeof charms;

export type GlyphProps = Omit<SVGProps<SVGSVGElement>, "color" | "name"> & {
  variant?: CapIconVariant;
  size?: number;
  /** Line color. In shaded and 3d, where the gradient starts. */
  color?: string;
  /** Fill color in duet. In shaded and 3d, where the gradient ends. */
  accent?: string;
  /** A ready-made color pair. color and accent override it. */
  charm?: CapIconCharm;
  strokeWidth?: number;
  /** Redraw the lines when pointed at, or once on arrival. */
  draw?: "hover" | "mount";
  /** Layers behind the 3d styles. */
  depth?: number;
  /** Resting lean of the 3d styles, in degrees. */
  tiltX?: number;
  tiltY?: number;
  /** Names the icon for screen readers. Without it the icon is decorative. */
  label?: string;
};

// area is filled, line sits outside it, detail is drawn on top of it.
export type Art = [area: string, line?: string, detail?: string];

export const tilt = (
  style: SVGProps<SVGSVGElement>["style"],
  x?: number,
  y?: number,
) =>
  ({
    // The style is the caller's own and stays as written.
    ...style,
    ...cleanStyle({
      ...(x === undefined ? {} : { "--cu-tilt-x": x + "deg" }),
      ...(y === undefined ? {} : { "--cu-tilt-y": y + "deg" }),
    }),
  }) as SVGProps<SVGSVGElement>["style"];

export function Glyph({
  art: [area, line, detail],
  variant = "plain",
  size = 24,
  color,
  accent,
  charm,
  strokeWidth = 2,
  draw,
  label,
  fill,
  className,
  depth: layers = 3,
  tiltX,
  tiltY,
  style,
  ...rest
}: GlyphProps & { art: Art }) {
  const id = useId();
  const rich = variant === "shaded" || variant === "3d";
  const pair = pick(charms, charm) ?? charms.sunset;
  const from = cleanPaint(color) ?? (rich || charm ? pair[0] : "currentColor");
  const to = cleanPaint(accent) ?? (rich || charm ? pair[1] : "#d14309");
  const paint = rich ? "url(#" + id + ")" : from;
  const path = (d: string | undefined, props: SVGProps<SVGPathElement>) =>
    d ? <path d={d} pathLength={draw ? 1 : undefined} {...props} /> : null;
  const shade = "color-mix(in srgb, " + to + " 52%, #16041f)";
  return (
    <svg
      viewBox="0 0 24 24"
      width={size}
      height={size}
      fill="none"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      role={label ? "img" : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      {...rest}
      style={tilt(style, tiltX, tiltY)}
      className={className ? "cu-capicon " + className : "cu-capicon"}
      data-variant={variant}
      data-draw={draw}
    >
      {rich && (
        <>
          <linearGradient
            id={id}
            gradientUnits="userSpaceOnUse"
            x1="3"
            y1="3"
            x2="21"
            y2="21"
          >
            <stop style={cleanStyle({ stopColor: from })} />
            <stop offset="1" style={cleanStyle({ stopColor: to })} />
          </linearGradient>
          <linearGradient id={id + "g"} x1="0" y1="0" x2="0" y2="1">
            <stop stopColor="#fff" stopOpacity="0.7" />
            <stop offset="0.6" stopColor="#fff" stopOpacity="0" />
          </linearGradient>
        </>
      )}
      <g
        transform={
          variant === "3d" ? "translate(0.3 0.1) scale(0.91)" : undefined
        }
      >
        {variant === "3d" &&
          Array.from({ length: layers }, (_, i) => layers - i).map((step) => (
            <g
              key={step}
              transform={`translate(${step * 0.55} ${step * 0.7})`}
              style={cleanStyle({ stroke: shade, fill: shade })}
            >
              {path(area, {})}
              {path(line, { fill: "none" })}
            </g>
          ))}
        {path(area, {
          stroke: paint,
          fill:
            fill ??
            (variant === "duet" ? to : rich ? "url(#" + id + ")" : "none"),
          fillOpacity: variant === "duet" && !fill ? 0.34 : undefined,
        })}
        {rich && path(area, { stroke: "none", fill: "url(#" + id + "g)" })}
        {path(line, { stroke: paint })}
        {path(detail, { stroke: rich ? "#fff" : from })}
      </g>
    </svg>
  );
}

const make = (art: Art) =>
  Object.assign((props: GlyphProps) => <Glyph art={art} {...props} />, { art });

export const ArrowRight = make(["", "M4 12h15M13 5.5l6.5 6.5-6.5 6.5"]);
export const ArrowUp = make(["", "M12 20V5M5.5 11 12 4.5l6.5 6.5"]);
export const Check = make(["", "m4.5 12.5 5 5L19.5 6.500"]);
export const ChevronDown = make(["", "m6 9 6 6 6-6"]);
export const ChevronsUpDown = make(["", "m7 9 5-5 5 5M7 15l5 5 5-5"]);
export const Plus = make(["", "M12 5v14M5 12h14"]);
export const X = make(["", "M6 6l12 12M18 6 6 18"]);
export const Search = make([
  "M11 4a7 7 0 1 1 0 14 7 7 0 0 1 0-14Z",
  "m16.2 16.2 4.3 4.3",
  "M8 10.500A3.300 3.300 0 0 1 10.500 8",
]);
export const Copy = make([
  "M11 8h7a3 3 0 0 1 3 3v7a3 3 0 0 1-3 3h-7a3 3 0 0 1-3-3v-7a3 3 0 0 1 3-3Z",
  "M5 16a2 2 0 0 1-2-2V6a3 3 0 0 1 3-3h8a2 2 0 0 1 2 2",
]);
export const Square = make([
  "M7 4h10a3 3 0 0 1 3 3v10a3 3 0 0 1-3 3H7a3 3 0 0 1-3-3V7a3 3 0 0 1 3-3Z",
]);
export const Play = make([
  "M7 5.600c0-1.300 1.400-2 2.500-1.400l9.600 6.400c1 .7 1 2.100 0 2.800l-9.600 6.400c-1.100.7-2.500-.1-2.500-1.400Z",
]);
export const Pause = make([
  "M7 4h1a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2ZM16 4h1a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-1a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2Z",
]);
export const SkipBack = make([
  "M19 5.500v13a1.400 1.400 0 0 1-2.300 1.200l-8.600-6.500a1.500 1.500 0 0 1 0-2.400l8.600-6.500A1.400 1.400 0 0 1 19 5.500Z",
  "M5 5v14",
]);
export const SkipForward = make([
  "M5 5.500v13a1.400 1.400 0 0 0 2.300 1.200l8.600-6.500a1.500 1.500 0 0 0 0-2.400L7.300 4.300A1.400 1.400 0 0 0 5 5.500Z",
  "M19 5v14",
]);
export const Volume2 = make([
  "M11 5 6.500 9H4a1 1 0 0 0-1 1v4a1 1 0 0 0 1 1h2.500L11 19a.6.6 0 0 0 1-.5v-13a.6.6 0 0 0-1-.5Z",
  "M15.500 9a4.300 4.300 0 0 1 0 6M18.500 6a8.600 8.600 0 0 1 0 12",
]);
export const MapPin = make([
  "M12 21.500c-4.500-4.200-7-7.700-7-11.500a7 7 0 0 1 14 0c0 3.800-2.500 7.300-7 11.500Z",
  "",
  "M12 7.500a2.500 2.500 0 1 1 0 5 2.500 2.500 0 0 1 0-5Z",
]);
export const Star = make([
  "m12 3 2.700 5.600 6.100.8-4.500 4.300 1.100 6.100-5.400-2.900-5.400 2.900 1.100-6.100-4.500-4.300 6.100-.8Z",
]);
export const Moon = make([
  "M20 14.500A8.500 8.500 0 0 1 9.500 4a8.500 8.500 0 1 0 10.500 10.500Z",
]);
export const CloudSun = make([
  "M9.500 20h8a4 4 0 0 0 .5-7.970A5.500 5.500 0 0 0 7.600 13.800 3.200 3.200 0 0 0 9.500 20Z",
  "M7.500 2.500V4M3 4.500l1.100 1.100M2 9.500h1.500M12 4.500l-1.100 1.100M4.600 12a3.400 3.400 0 0 1 6.200-4",
]);
export const CloudMoon = make([
  "M9.500 20h8a4 4 0 0 0 .5-7.970A5.500 5.500 0 0 0 7.600 13.800 3.200 3.200 0 0 0 9.500 20Z",
  "M4.600 12.200A4.600 4.600 0 0 1 7.700 3.500a4 4 0 0 0 4.800 4.8c0 .5-.1 1-.3 1.500",
]);
export const Sunset = make([
  "M7 17a5 5 0 0 1 10 0Z",
  "M3 17h2M19 17h2M5.600 10.600 7 12M18.400 10.600 17 12M12 3v6M9 6.500l3 3 3-3M4 21h16",
]);
export const Terminal = make([
  "M6 4h12a3 3 0 0 1 3 3v10a3 3 0 0 1-3 3H6a3 3 0 0 1-3-3V7a3 3 0 0 1 3-3Z",
  "",
  "m7 9 3 3-3 3M13 15h4",
]);
export const RotateCcw = make([
  "",
  "M3.500 12a8.500 8.500 0 1 0 2.500-6L3.500 8.500M3.500 3.500v5h5",
]);
export const Paperclip = make([
  "",
  "m20 11.500-7.800 7.800a5 5 0 0 1-7.100-7.100l8.500-8.500a3.300 3.300 0 0 1 4.7 4.7l-8.500 8.5a1.7 1.7 0 0 1-2.400-2.4l7.800-7.8",
]);
export const Sparkles = make([
  "M11 4c.8 4.3 2.7 6.2 7 7-4.3.8-6.2 2.7-7 7-.8-4.3-2.7-6.2-7-7 4.3-.8 6.2-2.7 7-7Z",
  "M19 3v4M17 5h4M5 17v3M3.500 18.500h3",
]);
export const Zap = make(["M13 2.500 4.500 13.500H11L10 21.500l9.500-12H13Z"]);
export const Shield = make([
  "m12 3 7.500 2.800v5.700c0 4.7-3 8-7.500 9.500-4.500-1.500-7.500-4.800-7.500-9.500V5.800Z",
  "",
  "m8.500 11.800 2.500 2.500 4.500-5",
]);
export const Palette = make([
  "M12 3a9 9 0 0 0 0 18c1.500 0 2-.9 2-1.8 0-1.4-1.200-1.7-1.200-2.9 0-1 .8-1.6 1.800-1.6H17a4 4 0 0 0 4-4C21 6.500 17 3 12 3Z",
  "",
  "M7.500 12h.01M9.500 7.800h.01M14.500 7.800h.01",
]);

export const glyphArt = {
  "arrow-right": ArrowRight.art,
  "arrow-up": ArrowUp.art,
  check: Check.art,
  "chevron-down": ChevronDown.art,
  "chevrons-up-down": ChevronsUpDown.art,
  plus: Plus.art,
  close: X.art,
  search: Search.art,
  copy: Copy.art,
  square: Square.art,
  play: Play.art,
  pause: Pause.art,
  "skip-back": SkipBack.art,
  "skip-forward": SkipForward.art,
  volume: Volume2.art,
  "map-pin": MapPin.art,
  star: Star.art,
  moon: Moon.art,
  "cloud-sun": CloudSun.art,
  "cloud-moon": CloudMoon.art,
  sunset: Sunset.art,
  terminal: Terminal.art,
  rotate: RotateCcw.art,
  paperclip: Paperclip.art,
  sparkles: Sparkles.art,
  zap: Zap.art,
  shield: Shield.art,
  palette: Palette.art,
};
