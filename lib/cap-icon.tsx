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
import {
  motionProps,
  cleanStyle,
  cleanPaint,
  type CommonProps,
  pick,
} from "./motion.js";

const smooth: Record<string, Art> = { ...glyphArt, ...extraArt };
type VectorName = keyof typeof glyphArt | keyof typeof extraArt;
export type CapIconName = VectorName | IconName;

// A name from data can be anything, also "constructor".
const known = (name: string) =>
  Object.prototype.hasOwnProperty.call(smooth, name);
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

type Cell = { x: number; y: number; char: string };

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

/**
 * The icon as plain text, for terminals and comments. The interface icons are
 * sampled from their drawing, which takes a browser: on a server they give "".
 */
export function capIconText(name: CapIconName) {
  if (bitmaps.includes(name)) return asciiText(name as IconName);
  if (typeof document === "undefined" || !known(name)) return "";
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
  const pair = pick(charms, charm) ?? charms.sunset;
  const from = cleanPaint(color) ?? (rich ? pair[0] : "currentColor");
  const to = cleanPaint(accent) ?? pair[1];
  // Bigger icons get a finer grid.
  const cols = Math.min(22, Math.max(10, Math.round(size / 7)));
  const [cells, setCells] = useState<Cell[]>([]);
  useEffect(() => {
    setCells(shapeCells(smooth[name], cols, strokeWidth));
  }, [name, cols, strokeWidth]);
  const shade = "color-mix(in srgb, " + to + " 52%, #16041f)";
  const layer = (paint: string, animated: boolean) =>
    cells.map(({ x, y, char }) => (
      <text
        key={x + "-" + y}
        x={x}
        y={y}
        // Not a style, where a url() is refused.
        fill={paint}
        style={cleanStyle({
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
      fontSize={(24 / cols) * 1.3}
      textAnchor="middle"
      dominantBaseline="central"
      {...rest}
      style={tilt(style, tiltX, tiltY)}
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
  material,
  colorMode,
  className,
  style,
  ...props
}: CapIconProps) {
  if (!known(name)) return null;
  const variant: CapIconVariant = props.variant ?? "plain";
  const shared = {
    ...props,
    ...(motionProps(
      "cu-icon-motion",
      {
        enter,
        speed,
        sound,
        soundVolume,
        material,
        colorMode,
        className,
        style,
      },
      // Read by the stylesheet, so a page's own svg rules do not resize it.
      {
        "--cu-w": (props.size ?? 24) + "px",
        "--cu-sw": props.strokeWidth ?? 2,
      } as CSSProperties,
    ) as SVGProps<SVGSVGElement> as object),
    "data-animate": animate === "none" ? undefined : animate,
    "data-trigger": trigger,
  };
  if (variant === "ascii" || variant === "ascii-3d")
    return <AsciiGlyph name={name} {...shared} />;
  return <Glyph art={smooth[name]} {...shared} />;
}
