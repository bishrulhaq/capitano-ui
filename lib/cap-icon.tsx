"use client";
// CapIcon: one component for the whole set, in six styles.
import {
  useEffect,
  useId,
  useState,
  type CSSProperties,
  type SVGProps,
} from "react";
import {
  Glyph,
  glyphArt,
  charms,
  tilt,
  type Art,
  type CapIconVariant,
  type GlyphProps,
} from "./glyphs.js";
import { iconSets, asciiText, type IconName } from "./icons.js";
import { extraArt } from "./glyphs-extra.js";
import { motionProps, cleanStyle, type CommonProps } from "./motion.js";

const smooth: Record<string, Art> = { ...glyphArt, ...extraArt };
type VectorName = keyof typeof glyphArt | keyof typeof extraArt;
export type CapIconName = VectorName | IconName;

const vector = (name: CapIconName): name is VectorName => name in smooth;
const bitmaps = Object.values(iconSets).flatMap((set) => Object.keys(set));

/** Category to names. Interface holds the drawings that have no pixel twin. */
export const capIconSets: Record<string, CapIconName[]> = {
  Interface: (Object.keys(smooth) as VectorName[]).filter(
    (name) => !bitmaps.includes(name),
  ),
  ...Object.fromEntries(
    Object.entries(iconSets).map(([category, set]) => [
      category,
      Object.keys(set) as CapIconName[],
    ]),
  ),
};
export const capIconNames = Object.values(capIconSets).flat();

// Turns a pixel drawing into one outline on the 24 grid, holes included.
function trace(name: IconName): Art {
  const rows = asciiText(name).split("\n");
  const filled = (x: number, y: number) => rows[y]?.[x * 2] === "#";
  const edges = new Map<string, string[]>();
  const edge = (a: number, b: number, c: number, d: number) => {
    const from = a + "," + b;
    edges.set(from, [...(edges.get(from) ?? []), c + "," + d]);
  };
  for (let y = 0; y < 8; y++)
    for (let x = 0; x < 8; x++) {
      if (!filled(x, y)) continue;
      if (!filled(x, y - 1)) edge(x, y, x + 1, y);
      if (!filled(x + 1, y)) edge(x + 1, y, x + 1, y + 1);
      if (!filled(x, y + 1)) edge(x + 1, y + 1, x, y + 1);
      if (!filled(x - 1, y)) edge(x, y + 1, x, y);
    }
  const point = (key: string) =>
    key
      .split(",")
      .map((n) => 2 + Number(n) * 2.5)
      .join(" ");
  let path = "";
  for (const start of edges.keys()) {
    while (edges.get(start)?.length) {
      let at = edges.get(start)!.pop()!;
      path += "M" + point(start);
      while (at !== start) {
        path += "L" + point(at);
        at = edges.get(at)!.pop()!;
      }
      path += "Z";
    }
  }
  return [path];
}

type Cell = { x: number; y: number; char: string };

// Large pixel drawings get two characters per pixel, as in AsciiIcon. Small
// ones get a single, bigger character so it can still be read.
function pixelCells(name: IconName, shaded: boolean, fine: boolean): Cell[] {
  return asciiText(name, shaded ? "shaded" : "plain")
    .split("\n")
    .flatMap((row, y) =>
      [...row].flatMap((char, x) =>
        char === " " || (!fine && x % 2)
          ? []
          : [
              {
                x: 2 + (fine ? (x + 0.5) * 1.25 : (x / 2 + 0.5) * 2.5),
                y: 2 + (y + 0.5) * 2.5,
                char,
              },
            ],
      ),
    );
}

// Smooth drawings are sampled: the more a cell is covered, the denser.
const ramp = ".:-=+*#@";
function shapeCells([area, line, detail]: Art, cols: number, stroke: number) {
  const scale = 4,
    pixels = cols * scale,
    step = 24 / cols;
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = pixels;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  const cells: Cell[] = [];
  if (!ctx) return cells;
  ctx.scale(pixels / 24, pixels / 24);
  ctx.lineCap = ctx.lineJoin = "round";
  ctx.lineWidth = Math.max(2, stroke);
  if (area) {
    const shape = new Path2D(area);
    ctx.globalAlpha = 0.45;
    ctx.fill(shape);
    ctx.globalAlpha = 1;
    ctx.stroke(shape);
  }
  for (const d of [line, detail]) if (d) ctx.stroke(new Path2D(d));
  const data = ctx.getImageData(0, 0, pixels, pixels).data;
  for (let y = 0; y < cols; y++)
    for (let x = 0; x < cols; x++) {
      let sum = 0;
      for (let j = 0; j < scale; j++)
        for (let i = 0; i < scale; i++)
          sum += data[((y * scale + j) * pixels + x * scale + i) * 4 + 3];
      const cover = sum / (255 * scale * scale);
      if (cover < 0.16) continue;
      const index = Math.min(ramp.length - 1, Math.floor(cover * ramp.length));
      cells.push({
        x: (x + 0.5) * step,
        y: (y + 0.5) * step,
        char: ramp[index],
      });
    }
  return cells;
}

/** The icon as plain text, for terminals and comments. */
export function capIconText(name: CapIconName) {
  if (!vector(name)) return asciiText(name);
  const cols = 14;
  const cells = shapeCells(smooth[name], cols, 2);
  return Array.from({ length: cols }, (_, y) =>
    Array.from({ length: cols }, (_, x) => {
      const cell = cells.find(
        (c) =>
          Math.floor((c.x * cols) / 24) === x &&
          Math.floor((c.y * cols) / 24) === y,
      );
      return cell ? cell.char + cell.char : "  ";
    })
      .join("")
      .trimEnd(),
  ).join("\n");
}

function AsciiGlyph({
  name,
  variant,
  size = 24,
  color,
  accent,
  charm,
  strokeWidth = 2,
  draw,
  label,
  fill: _fill,
  className,
  depth: layers = 3,
  tiltX,
  tiltY,
  style,
  ...rest
}: GlyphProps & { name: CapIconName }) {
  const id = useId();
  const solid = variant === "ascii-3d";
  const rich = solid || Boolean(charm || accent);
  const pair = charms[charm ?? "sunset"];
  const from = color ?? (rich ? pair[0] : "currentColor");
  const to = accent ?? pair[1];
  // Bigger icons get a finer grid.
  const cols = Math.min(22, Math.max(10, Math.round(size / 7)));
  const drawn = vector(name);
  const [sampled, setSampled] = useState<Cell[]>([]);
  useEffect(() => {
    if (vector(name)) setSampled(shapeCells(smooth[name], cols, strokeWidth));
  }, [name, cols, strokeWidth]);
  const fine = size >= 120;
  const cells = drawn ? sampled : pixelCells(name as IconName, solid, fine);
  const shade = "color-mix(in srgb, " + to + " 52%, #16041f)";
  const layer = (paint: string, animated: boolean) =>
    cells.map(({ x, y, char }) => (
      <text
        key={x + "-" + y}
        x={x}
        y={y}
        style={cleanStyle({
          fill: paint,
          animationDelay: animated ? (x + y) * 0.012 + "s" : undefined,
        })}
      >
        {char}
      </text>
    ));
  return (
    <svg
      viewBox="0 0 24 24"
      width={size}
      height={size}
      role={label ? "img" : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      fontFamily="ui-monospace, monospace"
      fontWeight="800"
      fontSize={drawn ? (24 / cols) * 1.3 : fine ? 2.05 : 3.1}
      textAnchor="middle"
      dominantBaseline="central"
      {...rest}
      style={cleanStyle(tilt(style, tiltX, tiltY))}
      className={className ? "cu-capicon " + className : "cu-capicon"}
      data-variant={variant}
      data-draw={draw}
    >
      {rich && (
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
      )}
      <g transform={solid ? "translate(0.3 0.1) scale(0.91)" : undefined}>
        {solid &&
          Array.from({ length: layers }, (_, i) => layers - i).map((step) => (
            <g
              key={step}
              transform={`translate(${step * 0.42} ${step * 0.55})`}
              opacity="0.4"
            >
              {layer(shade, false)}
            </g>
          ))}
        {layer(rich ? "url(#" + id + ")" : from, true)}
      </g>
    </svg>
  );
}

export type CapIconProps = CommonProps &
  GlyphProps & {
    name: CapIconName;
    animate?:
      | "none"
      | "spin"
      | "float"
      | "pulse"
      | "bounce"
      | "shake"
      | "swing"
      | "flip";
    trigger?: "always" | "hover";
  };

export function CapIcon({
  name,
  animate = "none",
  trigger = "always",
  enter,
  speed,
  sound,
  soundVolume,
  className,
  style,
  ...props
}: CapIconProps) {
  const variant: CapIconVariant = props.variant ?? "plain";
  // Pixel drawings need a finer edge than the smooth ones.
  const line =
    vector(name) || variant.startsWith("ascii")
      ? (props.strokeWidth ?? 2)
      : variant === "duet"
        ? 1.2
        : 0.6;
  const shared = {
    ...props,
    ...(motionProps("cu-icon-motion", {
      enter,
      speed,
      sound,
      soundVolume,
      className,
      // Read by the stylesheet, so a page's own svg rules do not resize it.
      style: {
        "--cu-w": (props.size ?? 24) + "px",
        "--cu-sw": line,
        ...style,
      } as CSSProperties,
    }) as SVGProps<SVGSVGElement> as object),
    "data-animate": animate === "none" ? undefined : animate,
    "data-trigger": trigger,
  };
  if (variant === "ascii" || variant === "ascii-3d")
    return <AsciiGlyph name={name} {...shared} />;
  if (vector(name)) return <Glyph art={smooth[name]} {...shared} />;
  // Pixel drawings read best as solid shapes with a fine edge.
  return (
    <Glyph
      art={trace(name)}
      {...shared}
      strokeWidth={line}
      fill={variant === "plain" ? (props.color ?? "currentColor") : undefined}
    />
  );
}
