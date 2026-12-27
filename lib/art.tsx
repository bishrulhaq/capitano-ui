"use client";
// The canvas drawings as components. The drawing itself is in canvas.ts.
import { useState, useRef, useEffect } from "react";
import { motionProps, type CommonProps } from "./motion.js";
import {
  mountInk,
  mountField,
  drawKnot,
  drawTerrain,
  drawBloom,
  drawDonut,
  drawRain,
  drawGlobe,
  drawWaves,
  drawWarp,
  drawVeil,
  drawSwarm,
  drawGrid,
  type InkFrame,
  type CanvasHandle,
} from "./canvas.js";

type FieldProps = CommonProps & {
  color?: string;
  reach?: number;
  dotSize?: number;
  amplitude?: number;
};

function Field({
  color,
  orb,
  reach = 1,
  dotSize = 1,
  amplitude = 1,
  speed = 1,
  ...common
}: FieldProps & { color: string; orb: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const handle = useRef<CanvasHandle | null>(null);
  useEffect(() => {
    const mounted = mountField(ref.current!);
    handle.current = mounted;
    return () => mounted.destroy();
  }, []);
  useEffect(() => {
    handle.current?.update({ orb, color, reach, dotSize, amplitude, speed });
  }, [orb, color, reach, dotSize, amplitude, speed]);
  return (
    <canvas
      aria-hidden="true"
      ref={ref}
      width={orb ? 480 : 1480}
      height={480}
      {...motionProps("cu-field", common, {
        width: orb ? "min(90%, 240px)" : "100%",
        maxHeight: "100%",
      })}
    />
  );
}

export function DotOrb({ color = "#fafafa", ...props }: FieldProps) {
  return <Field {...props} orb color={color} />;
}

export function ParticleWave({ color = "#ff6028", ...props }: FieldProps) {
  return <Field {...props} orb={false} color={color} />;
}

type InkProps = CommonProps & {
  color?: string;
  reach?: number;
  defaultPaused?: boolean;
};

type DenseProps = InkProps & {
  /** Detail level. 2 packs about twice as many marks along each side. */
  density?: number;
};

function InkCanvas({
  paint,
  color,
  label,
  reach = 1,
  defaultPaused = false,
  speed = 1,
  density = 1,
  ...common
}: DenseProps & {
  paint: (frame: InkFrame) => void;
  color: string;
  label: string;
}) {
  const ref = useRef<HTMLCanvasElement>(null);
  const [paused, pause] = useState(defaultPaused);
  const handle = useRef<CanvasHandle | null>(null);
  useEffect(() => {
    const mounted = mountInk(ref.current!, paint);
    handle.current = mounted;
    return () => mounted.destroy();
  }, [paint]);
  useEffect(() => {
    handle.current?.update({ color, paused, reach, speed, density });
  }, [paint, color, paused, reach, speed, density]);
  return (
    <button
      {...motionProps("cu-ink", common, undefined, "blip")}
      type="button"
      aria-label={label + " paused"}
      aria-pressed={paused}
      onClick={() => pause(!paused)}
    >
      <canvas ref={ref} aria-hidden width={540} height={360} />
    </button>
  );
}

export function AsciiKnot({ color = "#6dfce4", ...props }: InkProps) {
  return (
    <InkCanvas {...props} label="ASCII knot" paint={drawKnot} color={color} />
  );
}

export function AsciiTerrain({ color = "#ffa65a", ...props }: InkProps) {
  return (
    <InkCanvas
      {...props}
      label="ASCII terrain"
      paint={drawTerrain}
      color={color}
    />
  );
}

export function ThinkingBloom({ color = "#625dff", ...props }: InkProps) {
  return (
    <InkCanvas
      {...props}
      label="Thinking bloom"
      paint={drawBloom}
      color={color}
    />
  );
}

export function AsciiDonut({ color = "#ff8ac4", ...props }: DenseProps) {
  return (
    <InkCanvas {...props} label="ASCII donut" paint={drawDonut} color={color} />
  );
}

export function AsciiRain({ color = "#5dff9b", ...props }: DenseProps) {
  return (
    <InkCanvas {...props} label="ASCII rain" paint={drawRain} color={color} />
  );
}

export function AsciiGlobe({ color = "#7dffb2", ...props }: DenseProps) {
  return (
    <InkCanvas {...props} label="ASCII globe" paint={drawGlobe} color={color} />
  );
}

export function AsciiRipple({ color = "#6fc3ff", ...props }: DenseProps) {
  return (
    <InkCanvas
      {...props}
      label="ASCII ripple"
      paint={drawWaves}
      color={color}
    />
  );
}

export function StarWarp({ color = "#8fb4ff", ...props }: DenseProps) {
  return (
    <InkCanvas {...props} label="Star warp" paint={drawWarp} color={color} />
  );
}

export function AuroraVeil({ color = "#3dffb0", ...props }: DenseProps) {
  return (
    <InkCanvas {...props} label="Aurora veil" paint={drawVeil} color={color} />
  );
}

export function OrbitSwarm({ color = "#ff9b54", ...props }: DenseProps) {
  return (
    <InkCanvas {...props} label="Orbit swarm" paint={drawSwarm} color={color} />
  );
}

export function GridPulse({ color = "#8a7bff", ...props }: DenseProps) {
  return (
    <InkCanvas {...props} label="Grid pulse" paint={drawGrid} color={color} />
  );
}
