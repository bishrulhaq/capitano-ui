"use client";
import {
  useState,
  useRef,
  useEffect,
  type ReactNode,
  type CSSProperties,
} from "react";
import {
  Play,
  MapPin,
  CloudSun,
  Sunset,
  CloudMoon,
  Moon,
  Star,
  Pause,
  SkipBack,
  SkipForward,
  Volume2,
  Check,
} from "./glyphs.js";
import {
  cleanPaint,
  motionProps,
  cleanStyle,
  cleanSrc,
  playSound,
  type CommonProps,
} from "./motion.js";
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
export {
  CapIcon,
  capIconNames,
  capIconSets,
  capIconText,
  type CapIconName,
  type CapIconProps,
} from "./cap-icon.js";
export type { CapIconVariant, CapIconCharm } from "./glyphs.js";
export * from "./chat.js";
export * from "./app.js";
export * from "./landing.js";
export * from "./charts.js";
export * from "./showpiece.js";
export * from "./mate.js";
export type {
  MateOptions,
  MateLook,
  MateShape,
  MateState,
  MateMood,
} from "./mate-core.js";
export * from "./layout.js";
export * from "./basics.js";
export {
  parseColor,
  contrast,
  fitContrast,
  defineTheme,
  createTheme,
  registerTheme,
  applyTheme,
  type ThemeTarget,
} from "./theme.js";
export { Theme } from "./theme-react.js";
export { defineCapitanoElements } from "./element.js";
export {
  darkColors,
  lightColors,
  materials,
  toVars,
  toCss,
  safeName,
  safeValue,
  safeFont,
  type ColorTokens,
  type ShapeTokens,
  type Mode,
  type Material,
} from "./tokens.js";
export type { Tone, PanelProps } from "./panel.js";
export {
  playSound,
  type CommonProps,
  type EnterPreset,
  type EnterOptions,
  type SoundName,
} from "./motion.js";

export function CardStack({
  items,
  tilt = 1,
  spread = 16,
  rise = 3,
  fan = 7,
  angle = -9,
  visible = 4,
  autoPlay = 0,
  ...common
}: CommonProps & {
  items: { image: string; label: string }[];
  tilt?: number;
  spread?: number;
  rise?: number;
  fan?: number;
  angle?: number;
  visible?: number;
  autoPlay?: number;
}) {
  const [index, set] = useState(0);
  useEffect(() => {
    if (!autoPlay || matchMedia("(prefers-reduced-motion: reduce)").matches)
      return;
    const timer = setInterval(() => set((n) => n + 1), autoPlay * 1000);
    return () => clearInterval(timer);
  }, [autoPlay]);
  if (!items.length) return null;
  return (
    <button
      type="button"
      {...motionProps("cu-stack", common)}
      aria-label={items[index % items.length]?.label + ". Next image"}
      onClick={() => set(index + 1)}
      onPointerMove={(e) => {
        const el = e.currentTarget,
          r = el.getBoundingClientRect();
        const x = (e.clientX - r.left) / r.width,
          y = (e.clientY - r.top) / r.height;
        el.style.setProperty("--glow", 100 * x + "%");
        el.style.setProperty("--yaw", 20 * tilt * (x - 0.5) + "deg");
        el.style.setProperty("--pitch", 16 * tilt * (0.5 - y) + "deg");
      }}
      onPointerLeave={(e) => {
        for (const k of ["--glow", "--yaw", "--pitch"])
          e.currentTarget.style.removeProperty(k);
      }}
    >
      <span className="cu-deck">
        {items.map(({ image, label }, i) => {
          const n = (i - (index % items.length) + items.length) % items.length;
          if (n >= visible) return null;
          return (
            <span
              key={i}
              className="cu-sheet"
              style={cleanStyle({
                zIndex: items.length - n,
                transform:
                  "translate(" +
                  n * spread +
                  "%," +
                  n * -rise +
                  "%) rotate(" +
                  (n * fan + angle) +
                  "deg) scale(" +
                  (1 - n * 0.045) +
                  ")",
              })}
            >
              <img draggable={false} src={cleanSrc(image)} alt="" />
              <span className="cu-sheet-cap">
                <b>{label}</b>
                <small>
                  {String(i + 1).padStart(2, "0")} /{" "}
                  {String(items.length).padStart(2, "0")}
                </small>
              </span>
            </span>
          );
        })}
      </span>
    </button>
  );
}
type SliderProps = CommonProps & {
  bars?: number;
  peak?: number;
  color?: string;
  label?: string;
  initial?: number;
  onChange?: (value: number) => void;
};
// State that starts from a prop, and follows that prop when it is changed.
function useInitial<T>(initial: T) {
  const [value, set] = useState(initial);
  const [from, setFrom] = useState(initial);
  if (!Object.is(from, initial)) {
    setFrom(initial);
    set(initial);
  }
  return [value, set] as const;
}

function Bars({
  label = "Volume",
  initial = 58,
  onChange,
  wave,
  bars = 40,
  peak = 51,
  color,
  ...common
}: SliderProps & { wave: boolean }) {
  const [value, set] = useInitial(Math.max(0, Math.min(100, initial)));
  return (
    <label
      {...motionProps(
        "cu-bars",
        { ...common, sound: undefined },
        color ? ({ "--cu-accent": color } as CSSProperties) : undefined,
      )}
    >
      <span>
        <Volume2 size={17} />
        {label}
        <output>{value}</output>
      </span>
      <span>
        {Array.from({ length: bars }, (_, i) => {
          const dist = (i + 0.5) / bars - value / 100;
          return (
            <i
              key={i}
              style={cleanStyle({
                // Rounded, so the server and the browser write the same value.
                height: wave
                  ? +(12 + peak * Math.exp(-170 * dist * dist)).toFixed(2)
                  : 32,
                background:
                  dist <= 0
                    ? "var(--cu-accent, var(--cap-accent, #ff632e))"
                    : undefined,
              })}
            />
          );
        })}
        <input
          type="range"
          aria-label={label}
          value={value}
          onChange={(e) => {
            set(+e.target.value);
            if (common.sound)
              playSound(
                common.sound === true ? "tick" : common.sound,
                common.soundVolume,
              );
            onChange?.(+e.target.value);
          }}
        />
      </span>
    </label>
  );
}

export function WaveSlider(props: SliderProps) {
  return <Bars {...props} wave />;
}
export function TickSlider(props: SliderProps) {
  return <Bars {...props} wave={false} />;
}

export function GlassPlayer({
  tracks,
  tint,
  foreground,
  autoAdvance = true,
  blur,
  ...common
}: CommonProps & {
  tint?: string;
  foreground?: string;
  autoAdvance?: boolean;
  blur?: number;
  tracks: { title: string; artist: string; cover: string; src: string }[];
}) {
  const [i, set] = useState(0),
    [playing, play] = useState(false),
    [progress, seek] = useState(0);
  const audio = useRef<HTMLAudioElement>(null);
  const track = tracks[i % tracks.length];
  useEffect(() => {
    const el = audio.current;
    if (!track) play(false);
    else if (el && el.getAttribute("src") !== track.src) {
      // A new address stops the sound without a pause event, so go on with
      // the new track when one was playing.
      el.setAttribute("src", track.src);
      seek(0);
      if (playing) void el.play().catch(() => play(false));
    }
  }, [track?.src]);
  function toggle() {
    const el = audio.current!;
    if (el.paused) void el.play().catch(() => play(false));
    else el.pause();
  }
  function skip(delta: number, auto = playing) {
    const next = (i + delta + tracks.length) % tracks.length;
    set(next);
    seek(0);
    const el = audio.current!;
    el.setAttribute("src", tracks[next].src);
    if (auto) void el.play().catch(() => play(false));
  }
  if (!track) return null;
  return (
    <div
      {...motionProps("cu-player", common, {
        // Left out, the player follows the material around it.
        ...(tint
          ? {
              background: "color-mix(in srgb, " + tint + " 21%, transparent)",
            }
          : {}),
        ...(foreground ? { color: foreground } : {}),
        ...(blur === undefined
          ? {}
          : {
              backdropFilter: "blur(" + blur + "px) saturate(1.35)",
              WebkitBackdropFilter: "blur(" + blur + "px) saturate(1.35)",
            }),
      })}
    >
      <audio
        preload="none"
        ref={audio}
        onPlay={() => play(true)}
        onPause={() => play(false)}
        onTimeUpdate={(e) =>
          seek(e.currentTarget.currentTime / e.currentTarget.duration || 0)
        }
        onEnded={() => (autoAdvance ? skip(1, true) : play(false))}
      />
      <div>
        <img src={cleanSrc(track.cover)} alt="" />
        <span>
          {track.title}
          <small>{track.artist}</small>
        </span>
        <button
          type="button"
          aria-label="Previous track"
          onClick={() => skip(-1)}
        >
          <SkipBack size={17} />
        </button>
        <button
          type="button"
          aria-label={playing ? "Pause" : "Play"}
          onClick={toggle}
        >
          {playing ? <Pause /> : <Play />}
        </button>
        <button type="button" aria-label="Next track" onClick={() => skip(1)}>
          <SkipForward size={17} />
        </button>
      </div>
      <div>
        <i style={cleanStyle({ width: progress * 100 + "%" })} />
      </div>
    </div>
  );
}

export function GlassFolder({
  title,
  files,
  fan = 15,
  rest = 10,
  lift = 16,
  defaultOpen = false,
  trigger = "click",
  colors = ["#70d5ae", "#ffc273", "#9ed8ff", "#fd9aad", "#c3aaff"],
  ...common
}: CommonProps & {
  title: string;
  files: string[];
  fan?: number;
  rest?: number;
  lift?: number;
  defaultOpen?: boolean;
  trigger?: "click" | "hover";
  colors?: string[];
}) {
  const [open, set] = useState(defaultOpen);
  // With hover, a mouse has opened it already and a click must not close it.
  // Touch and the keyboard have no hover, so they still use the click.
  const hovered = useRef(false);
  const hover = (on: boolean, pointer: string) => {
    if (trigger !== "hover" || pointer !== "mouse") return;
    hovered.current = on;
    set(on);
  };
  return (
    <button
      type="button"
      {...motionProps("cu-folder", common, undefined, "pop")}
      aria-expanded={open}
      onClick={(e) => {
        if (!hovered.current || !e.detail) set(!open);
      }}
      onPointerEnter={(e) => hover(true, e.pointerType)}
      onPointerLeave={(e) => hover(false, e.pointerType)}
    >
      {colors.map((background, i) => (
        <i
          key={i}
          style={cleanStyle({
            background,
            zIndex: Math.round(
              colors.length / 2 - Math.abs((colors.length - 1) / 2 - i),
            ),
            transform:
              "rotate(" +
              (i - (colors.length - 1) / 2) * (open ? fan : rest) +
              "deg) translateY(" +
              (open ? -lift : 0) +
              "px)",
          })}
        />
      ))}
      <span>
        {title}
        <small>{open ? files.join(" · ") : files.length + " files"}</small>
      </span>
    </button>
  );
}
export function RippleButton({
  children,
  onClick,
  color,
  rippleColor = "white",
  rippleSize = 210,
  ...common
}: CommonProps & {
  children: ReactNode;
  onClick?: () => void;
  color?: string;
  rippleColor?: string;
  rippleSize?: number;
}) {
  const [point, set] = useState([0, 0, 0]);
  return (
    <button
      type="button"
      {...motionProps(
        "cu-ripple",
        common,
        color ? ({ "--cu-accent": color } as CSSProperties) : undefined,
        "pop",
      )}
      onClick={(e) => {
        const r = e.currentTarget.getBoundingClientRect();
        set([
          e.detail ? e.clientX - r.left : r.width / 2,
          e.detail ? e.clientY - r.top : r.height / 2,
          point[2] + 1,
        ]);
        onClick?.();
      }}
    >
      {point[2] > 0 && (
        <i
          key={point[2]}
          style={cleanStyle({
            left: point[0],
            top: point[1],
            width: rippleSize + "%",
            background: rippleColor,
          })}
        />
      )}
      {children}
    </button>
  );
}

export function Bookshelf({
  books,
  initial,
  height = 174,
  openWidth = 42,
  ...common
}: CommonProps & {
  initial?: number;
  height?: number;
  openWidth?: number;
  books: {
    title: string;
    author: string;
    color: string;
    art?: "sea" | "castle" | "desert" | "orbit" | "forest";
  }[];
}) {
  const [choice, set] = useState(initial ?? Math.floor(books.length / 2));
  const selected = Math.min(choice, books.length - 1);
  const prints = {
    sea: (
      <>
        <circle cx="86" cy="38" r="24" />
        <path fill="#ffdda2" d="M60 12 30 57H60ZM64 24V57H84Z" />
        <path fill="#091e35" d="M24 60H95L77 74H40Z" />
        {[0, 1, 2, 3].map((n) => (
          <path
            key={n}
            transform={`translate(${-n * 9} ${n * 9})`}
            fill={n % 2 ? "#0a2340" : "#337693"}
            stroke="#ffe4ad"
            d="M0 68 q10 -10 20 0 t20 0 t20 0 t20 0 t20 0 t20 0 t20 0 t20 0 t20 0 V105H0Z"
          />
        ))}
      </>
    ),
    castle: (
      <>
        <circle cx="58" cy="42" r="37" />
        <path
          fill="#321427"
          d="M0 84 32 72V41L39 24 46 41V55H51V28L58 2 65 28V46H76V37L82 21 89 37V70L120 80V100H0Z"
        />
        <path
          stroke="#ffbd67"
          strokeWidth="2"
          d="M58 32v7M39 46v6M82 42v6M72 57v6M51 61v6"
        />
        <path fill="#150f1e" d="M0 69 Q43 96 120 63V100H0Z" />
      </>
    ),
    desert: (
      <>
        <circle cx="61" cy="48" r="36" />
        <circle cx="101" cy="12" r="5" />
        <path fill="#f59a40" d="M0 38Q40 56 120 33V100H0Z" />
        <path fill="#db5221" d="M0 67Q33 61 80 38Q91 51 120 55V100H0Z" />
        <path fill="#8a291b" d="M80 38Q91 51 120 55V94H54Q91 65 80 38" />
        <path fill="#592022" d="M0 46Q29 68 120 82V100H0Z" />
        <path fill="#2d1720" d="M0 90Q58 87 120 55V100H0Z" />
        <path
          stroke="#ffe7a4"
          strokeWidth=".65"
          d="M0 90Q58 87 120 55M0 46Q23 63 64 70"
        />
      </>
    ),
    orbit: (
      <g transform="rotate(-28 60 50)">
        <circle cx="60" cy="50" r="32" />
        <circle fill="#b25e70" cx="60" cy="56" r="28" />
        <circle fill="#211b40" cx="60" cy="62" r="23" />
        {[10, 14, 18].map((r) => (
          <ellipse
            key={r}
            cx="60"
            cy="50"
            rx={r + 44}
            ry={r}
            fill="none"
            stroke="currentColor"
            strokeWidth=".8"
          />
        ))}
        <circle cx="106" cy="28" r="6" />
      </g>
    ),
    forest: (
      <>
        <circle cx="60" cy="42" r="33" />
        <path fill="#699980" d="M0 72 54 27 73 49 87 38 120 65V100H0Z" />
        {Array.from({ length: 17 }, (_, n) => (
          <path
            key={n}
            fill={n % 2 ? "#123e38" : "#082925"}
            transform={`translate(${n * 8} 100) scale(1 ${0.4 + Math.abs(n - 8) * 0.06 + (n % 3) * 0.14})`}
            d="M0 -76 -7 -37 -4 -40 -11 -12 -7 -16 -13 0H13L7 -16 11 -12 4 -40 7 -37Z"
          />
        ))}
      </>
    ),
  };
  return (
    <div
      {...motionProps(
        "cu-books",
        common,
        {
          "--cu-book-height": height + "px",
          "--cu-book-width": openWidth + "%",
        } as CSSProperties,
        "tick",
      )}
    >
      {books.map(({ title, color, author, art }, i) => (
        <button
          type="button"
          key={i}
          aria-pressed={i === selected}
          onClick={() => set(i)}
          onKeyDown={(e) => {
            if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
              const n =
                (i + (e.key === "ArrowRight" ? 1 : -1) + books.length) %
                books.length;
              set(n);
              (
                e.currentTarget.parentElement!.children[n] as HTMLElement
              ).focus();
            }
          }}
          aria-label={`${title} by ${author}`}
          style={cleanStyle({ backgroundColor: color })}
        >
          <span className="cu-spine" aria-hidden="true">
            <b>{String(i + 1).padStart(2, "0")}</b>
            <em>{title}</em>
            <i>✦</i>
          </span>
          <span className="cu-cover" aria-hidden="true">
            <strong
              style={cleanStyle({
                fontSize:
                  title.length > 10
                    ? "15px"
                    : title.length > 5
                      ? "21px"
                      : "32px",
              })}
            >
              {title}
            </strong>
            <svg
              viewBox="0 0 120 100"
              preserveAspectRatio="none"
              fill="currentColor"
            >
              <path d="M17 8l1 5 4 1-4 1-1 5-1-5-4-1 4-1ZM98 24l1 3 3 1-3 1-1 3-1-3-3-1 3-1Z" />
              {art ? prints[art] : Object.values(prints)[i % 5]}
            </svg>
            <small>{author}</small>
          </span>
        </button>
      ))}
    </div>
  );
}

export function MorphSwitch({
  label,
  initial = false,
  onChange,
  color,
  ...common
}: CommonProps & {
  color?: string;
  label: string;
  initial?: boolean;
  onChange?: (on: boolean) => void;
}) {
  const [on, set] = useInitial(initial);
  return (
    <button
      type="button"
      {...motionProps(
        "cu-switch",
        common,
        color ? ({ "--cu-accent": color } as CSSProperties) : undefined,
        "blip",
      )}
      role="switch"
      aria-checked={on}
      onClick={() => {
        set(!on);
        onChange?.(!on);
      }}
    >
      <i>{on && <Check size={15} />}</i>
      {label}
    </button>
  );
}

export function FlipText({
  words,
  direction = "up",
  stagger = 0.04,
  autoPlay = 0,
  ...common
}: CommonProps & {
  words: string[];
  direction?: "up" | "down";
  stagger?: number;
  autoPlay?: number;
}) {
  const [n, set] = useState(0);
  useEffect(() => {
    if (!autoPlay || matchMedia("(prefers-reduced-motion: reduce)").matches)
      return;
    const timer = setInterval(() => set((v) => v + 1), autoPlay * 1000);
    return () => clearInterval(timer);
  }, [autoPlay]);
  if (!words.length) return null;
  return (
    <button
      type="button"
      {...motionProps(
        "cu-flip",
        common,
        direction === "down"
          ? ({
              "--cu-flip-y": "-12px",
              "--cu-flip-x": "-90deg",
            } as CSSProperties)
          : undefined,
      )}
      onClick={() => set(n + 1)}
    >
      {Array.from(words[n % words.length] || "").map((c, i) => (
        <span
          key={n + "-" + i}
          style={cleanStyle({
            animationDelay: "calc(" + i * stagger + "s / var(--cu-speed, 1))",
          })}
        >
          {c}
        </span>
      ))}
    </button>
  );
}

export function SlidingTabs({
  items,
  onChange,
  initial = 0,
  color,
  variant = "pill",
  ...common
}: CommonProps & {
  items: string[];
  onChange?: (index: number) => void;
  initial?: number;
  color?: string;
  /** pill is a rounded track, glass is see-through, line is an underline. */
  variant?: "pill" | "glass" | "line";
}) {
  const [chosen, set] = useInitial(initial);
  const [moves, setMoves] = useState(0);
  if (!items.length) return null;
  // The list can get shorter than the tab that was chosen.
  const n = Math.min(items.length - 1, Math.max(0, Math.round(chosen) || 0));
  const go = (i: number) => {
    const next = (i + items.length) % items.length;
    if (next === n) return;
    set(next);
    setMoves((m) => m + 1);
    onChange?.(next);
  };
  return (
    <div
      {...motionProps(
        "cu-tabs",
        common,
        { "--cu-count": items.length, "--cu-i": n } as CSSProperties,
        "tick",
      )}
      data-variant={variant}
      role="group"
      onKeyDown={(e) => {
        if (e.key === "ArrowRight") go(n + 1);
        else if (e.key === "ArrowLeft") go(n - 1);
        else return;
        e.preventDefault();
        (
          e.currentTarget.children[
            ((n + (e.key === "ArrowRight" ? 1 : -1) + items.length) %
              items.length) +
              1
          ] as HTMLElement
        )?.focus();
      }}
    >
      <i
        style={cleanStyle({
          ...(color ? { color } : {}),
          animationName: moves % 2 ? "cu-tab-squish-b" : "cu-tab-squish",
        })}
      />
      {items.map((x, i) => (
        <button
          type="button"
          key={i}
          aria-pressed={n === i}
          tabIndex={n === i ? 0 : -1}
          onClick={() => go(i)}
        >
          {x}
        </button>
      ))}
    </div>
  );
}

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
    const mounted = mountField(ref.current!, { orb, color });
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

export function GlassWeather({
  place,
  temperatures,
  initialUnit = "C",
  drift = 8,
  blur,
  ...common
}: CommonProps & {
  drift?: number;
  blur?: number;
  place: string;
  temperatures: [number, number, number, number, number];
  initialUnit?: "C" | "F";
}) {
  const [unit, setUnit] = useState(initialUnit);
  const temp = (n: number) => Math.round(unit === "C" ? n : n * 1.8 + 32) + "°";
  return (
    <section
      {...motionProps("cu-weather", common, {
        "--cu-drift": drift + "px",
        ...(blur === undefined
          ? {}
          : {
              backdropFilter: "blur(" + blur + "px) saturate(1.2)",
              WebkitBackdropFilter: "blur(" + blur + "px) saturate(1.2)",
            }),
      } as CSSProperties)}
      aria-label={"Evening forecast for " + place}
    >
      <div>
        <MapPin size={16} />
        {place}
        <button
          type="button"
          aria-label={
            "°" +
            unit +
            ", switch to " +
            (unit === "C" ? "Fahrenheit" : "Celsius")
          }
          onClick={() => setUnit(unit === "C" ? "F" : "C")}
        >
          °{unit}
        </button>
      </div>
      <div>
        <span>
          <strong>{temp(temperatures[0])}</strong>Partly cloudy
        </span>
        <span className="cu-cloud" aria-hidden>
          <i />
          <svg viewBox="0 0 110 72">
            <path
              fill="currentColor"
              d="M23 69a21 21 0 0 1-2-42A29 29 0 0 1 76 24a23 23 0 1 1 7 45Z"
            />
          </svg>
        </span>
      </div>
      <div>
        {[CloudSun, Sunset, CloudMoon, Moon, Star].map((Icon, i) => (
          <span key={i}>
            {5 + i} PM
            <Icon />
            {temp(temperatures[i])}
          </span>
        ))}
      </div>
    </section>
  );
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
    const mounted = mountInk(ref.current!, paint, { color, paused });
    handle.current = mounted;
    return () => mounted.destroy();
  }, [paint]);
  useEffect(() => {
    handle.current?.update({ color, paused, reach, speed, density });
  }, [color, paused, reach, speed, density]);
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

export function PrismPass({
  title = "After Hours",
  serial = "CP–042",
  tilt = 1,
  defaultFlipped = false,
  ...common
}: CommonProps & {
  tilt?: number;
  defaultFlipped?: boolean;
  title?: string;
  serial?: string;
}) {
  const [back, flip] = useState(defaultFlipped);
  return (
    <button
      type="button"
      {...motionProps("cu-pass", common, undefined, "chime")}
      aria-label={title + " · " + serial + " · flip pass"}
      aria-pressed={back}
      onClick={() => flip(!back)}
      onPointerMove={(e) => {
        const el = e.currentTarget,
          r = el.getBoundingClientRect();
        const x = (e.clientX - r.left) / r.width,
          y = (e.clientY - r.top) / r.height;
        el.style.setProperty("--cu-yaw", (x - 0.5) * 38 * tilt + "deg");
        el.style.setProperty("--cu-pitch", (0.5 - y) * 31 * tilt + "deg");
        el.style.setProperty("--cu-glint", x * 100 + "%");
      }}
      onPointerLeave={(e) => {
        for (const k of ["--cu-yaw", "--cu-pitch", "--cu-glint"])
          e.currentTarget.style.removeProperty(k);
      }}
    >
      <span>
        <span>
          <small>✳ &nbsp; ACCESS PASS</small>
          <b>{title}</b>
          <small>{serial}</small>
        </span>
        <span>
          <small>ADMIT ONE</small>
          <i />
          <small>{serial}</small>
        </span>
      </span>
    </button>
  );
}

export function GlassDock({
  items,
  onSelect,
  magnify = 0.27,
  lift = 13,
  falloff = 0.73,
  initial = 0,
  ...common
}: CommonProps & {
  items: { label: string; icon: ReactNode }[];
  onSelect?: (i: number) => void;
  magnify?: number;
  lift?: number;
  falloff?: number;
  initial?: number;
}) {
  const [active, select] = useState(initial),
    [hover, zoom] = useState(-1);
  return (
    <div
      {...motionProps("cu-dock", common, undefined, "tick")}
      onPointerLeave={() => zoom(-1)}
    >
      {items.map(({ label, icon }, i) => {
        const proximity =
          hover < 0 ? 0 : Math.max(0, 1 - Math.abs(i - hover) * falloff);
        return (
          <button
            type="button"
            key={i}
            aria-pressed={i === active}
            aria-label={label}
            onPointerEnter={() => zoom(i)}
            onFocus={() => zoom(i)}
            onBlur={() => zoom(-1)}
            onClick={() => {
              select(i);
              onSelect?.(i);
            }}
            style={cleanStyle({
              transform:
                "translateY(" +
                -proximity * lift +
                "px) scale(" +
                (1 + proximity * magnify) +
                ")",
            })}
          >
            {icon}
            {hover === i && <span>{label}</span>}
          </button>
        );
      })}
    </div>
  );
}

export function CipherText({
  text = "Signal",
  glyphs = "#$+!*=01",
  trigger = "hover",
  speed = 1,
  ...common
}: CommonProps & {
  text?: string;
  glyphs?: string;
  trigger?: "hover" | "click" | "mount";
}) {
  const [frame, set] = useState(0);
  useEffect(() => {
    if (trigger === "mount") decode();
  }, [trigger, text]);
  useEffect(() => {
    if (!frame) return;
    const timer = setTimeout(
      () => set(frame > 18 ? 0 : frame + 1),
      42 / Math.max(0.1, speed),
    );
    return () => clearTimeout(timer);
  }, [frame]);
  function decode() {
    if (!matchMedia("(prefers-reduced-motion: reduce)").matches) set(1);
  }
  const letters = Array.from(text);
  return (
    <button
      type="button"
      {...motionProps("cu-cipher", common, undefined, "zap")}
      aria-label={text}
      onClick={decode}
      onPointerEnter={trigger === "hover" ? decode : undefined}
    >
      {letters.map((letter, i) => {
        const changing = frame > 0 && i >= (letters.length * (frame - 2)) / 16;
        return (
          <span
            key={i}
            style={cleanStyle({
              color: changing
                ? "hsl(" + (i * 40 + frame * 12) + " 93% 68%)"
                : undefined,
            })}
          >
            {changing && glyphs
              ? glyphs[((frame + i) * 7) % glyphs.length]
              : letter}
          </span>
        );
      })}
    </button>
  );
}

export type AgentPhase =
  | "thinking"
  | "pondering"
  | "searching"
  | "researching"
  | "writing"
  | "waiting"
  | "complete"
  | "error";
type ActivityProps = CommonProps & {
  phase?: AgentPhase;
  label?: string;
  color?: string;
  size?: number;
};
function Activity({
  phase = "thinking",
  label,
  children,
  color,
  size,
  ...common
}: ActivityProps & { children: ReactNode }) {
  const labels = {
    thinking: "Thinking",
    pondering: "Pondering",
    researching: "Researching",
    searching: "Searching",
    writing: "Writing",
    waiting: "Waiting for input",
    complete: "Complete",
    error: "Unable to continue",
  };
  const settled =
    phase === "complete" || phase === "waiting" || phase === "error";
  return (
    <span
      {...motionProps(
        "cu-activity",
        common,
        {
          fontSize: size,
          ...(color ? { "--ink-accent": color } : {}),
        } as CSSProperties,
        "blip",
      )}
      role="status"
      aria-atomic="true"
      data-phase={phase}
    >
      <span aria-hidden="true" className="cu-sign">
        {settled ? (
          <span className="cu-result">
            {phase === "complete" ? "✓" : phase === "waiting" ? "Ⅱ" : "!"}
          </span>
        ) : (
          children
        )}
      </span>
      <span className="cu-verb" key={label?.trim() || phase}>
        {label?.trim() || labels[phase]}
      </span>
    </span>
  );
}
export function ThoughtHalo(props: ActivityProps) {
  return (
    <Activity {...props}>
      <svg viewBox="-24 -24 48 48" fill="none" className="cu-halo">
        {Array.from({ length: 12 }, (_, i) => (
          <g key={i} transform={"rotate(" + i * 30 + ")"}>
            <ellipse
              cx="4"
              cy="0"
              rx="16"
              ry="8"
              stroke="currentColor"
              strokeWidth="1.55"
              style={cleanStyle({
                animationDelay:
                  "calc(" + -i * 0.135 + "s / var(--cu-speed, 1))",
              })}
            />
          </g>
        ))}
      </svg>
    </Activity>
  );
}
export function PixelMind(props: ActivityProps) {
  return (
    <Activity {...props}>
      <span className="cu-pixels">
        {Array.from({ length: 35 }, (_, i) => {
          const row = Math.floor(i / 7),
            col = i % 7;
          const dist = Math.hypot(col - 3, row - 2);
          const delay =
            props.phase === "writing"
              ? i * 0.042
              : props.phase === "researching"
                ? row * 0.22
                : props.phase === "searching"
                  ? col * 0.18
                  : dist * 0.23;
          return (
            <i
              key={i}
              style={cleanStyle({
                background: "hsl(" + (180 + col * 24 + row * 7) + " 90% 65%)",
                // Rounded, so the server and the browser write the same value.
                animationDelay:
                  "calc(" +
                  +(delay - 1.8).toFixed(3) +
                  "s / var(--cu-speed, 1))",
              })}
            />
          );
        })}
      </span>
    </Activity>
  );
}
export function AgentSteps({
  phase = "thinking",
  label,
  steps = ["Plan", "Search", "Write"],
  color,
  size,
  ...common
}: ActivityProps & { steps?: [string, string, string] }) {
  const progress = {
    thinking: 0,
    pondering: 0,
    researching: 1,
    searching: 1,
    writing: 2,
    complete: 3,
    waiting: -1,
    error: -1,
  }[phase];
  return (
    <div
      {...motionProps(
        "cu-steps",
        common,
        {
          fontSize: size,
          ...(color ? { "--cu-accent": color } : {}),
        } as CSSProperties,
        "chime",
      )}
    >
      <Activity phase={phase} label={label} color={color}>
        <span className="cu-beacon" />
      </Activity>
      <ol>
        {steps.map((step, i) => (
          <li
            key={i}
            data-done={i < progress}
            aria-current={i === progress ? "step" : undefined}
          >
            <span aria-hidden="true">{i < progress ? "✓" : i + 1}</span>
            {step}
          </li>
        ))}
      </ol>
    </div>
  );
}
export {
  AsciiIcon,
  asciiText,
  iconSets,
  type IconMode,
  type IconName,
} from "./icons.js";

// Compact indicators share the same phase and accessibility contract.
export function OrbitTrace(props: ActivityProps) {
  return (
    <Activity {...props}>
      <span className="cu-orbits">
        {[0, 60, 120].map((a) => (
          <i
            key={a}
            style={cleanStyle({ transform: "rotate(" + a + "deg)" })}
          />
        ))}
      </span>
    </Activity>
  );
}
export function SpectrumVoice(props: ActivityProps) {
  return (
    <Activity {...props}>
      <span className="cu-spectrum">
        {Array.from({ length: 9 }, (_, i) => (
          <i
            key={i}
            style={cleanStyle({
              height: 100 - 16 * Math.abs(i - 4) + "%",
              animationDelay: "calc(" + -i * 0.17 + "s / var(--cu-speed, 1))",
              background: "hsl(" + (160 + i * 19) + " 82% 65%)",
            })}
          />
        ))}
      </span>
    </Activity>
  );
}
export function RadarSweep(props: ActivityProps) {
  return (
    <Activity {...props}>
      <span className="cu-radar">
        <i />
      </span>
    </Activity>
  );
}
export function NeuralMesh(props: ActivityProps) {
  return (
    <Activity {...props}>
      <svg className="cu-neural" viewBox="0 0 40 40">
        <path
          d="M5 10L20 5 35 19 20 35 5 29 20 5M5 10L20 35M5 29L35 19 5 10"
          stroke="currentColor"
          fill="none"
          opacity=".55"
        />
        {[
          [5, 10],
          [20, 5],
          [35, 19],
          [20, 35],
          [5, 29],
        ].map(([cx, cy], i) => (
          <circle
            key={i}
            cx={cx}
            cy={cy}
            r="4"
            fill="currentColor"
            style={cleanStyle({
              animationDelay: "calc(" + -0.32 * i + "s / var(--cu-speed, 1))",
            })}
          />
        ))}
      </svg>
    </Activity>
  );
}
export function TokenCascade(props: ActivityProps) {
  return (
    <Activity {...props}>
      <span className="cu-cascade">
        {["01+/", "&<>#", "/10*"].map((v, i) => (
          <i
            key={i}
            style={cleanStyle({
              animationDelay: "calc(" + i * -0.7 + "s / var(--cu-speed, 1))",
            })}
          >
            {v + v}
          </i>
        ))}
      </span>
    </Activity>
  );
}
export function PrismLoop(props: ActivityProps) {
  return (
    <Activity {...props}>
      <svg className="cu-loop" viewBox="0 0 44 32" fill="none">
        <path
          pathLength="100"
          d="M22 16C-3 -15 -3 47 22 16S47 47 22 16"
          stroke="currentColor"
          strokeWidth="4"
        />
        <path
          pathLength="100"
          d="M22 16C-3 -15 -3 47 22 16S47 47 22 16"
          stroke="#a786ff"
          strokeWidth="5"
          strokeLinecap="round"
          strokeDasharray="17 83"
        />
      </svg>
    </Activity>
  );
}
export function InkPulse(props: ActivityProps) {
  return (
    <Activity {...props}>
      <span className="cu-inkpulse">
        <i />
        <i />
        <i />
      </span>
    </Activity>
  );
}

export function PhaseShift(props: ActivityProps) {
  return (
    <Activity {...props}>
      <span className="cu-shift">
        {[0, 1, 2, 3].map((i) => (
          <i
            key={i}
            style={cleanStyle({
              animationDelay: "calc(" + i * -0.26 + "s / var(--cu-speed, 1))",
            })}
          />
        ))}
      </span>
    </Activity>
  );
}

export function FocusDial({
  label = "Deep work",
  minutes = 25,
  accent = "#bafa77",
  onFinish,
  ...common
}: CommonProps & {
  label?: string;
  minutes?: number;
  accent?: string;
  onFinish?: () => void;
}) {
  const duration = Math.max(1, Math.round(minutes * 60)) * 1000;
  const [left, setLeft] = useState(duration);
  const [end, setEnd] = useState(0);
  const finish = useRef(onFinish);
  useEffect(() => {
    finish.current = onFinish;
  }, [onFinish]);
  useEffect(() => {
    setLeft(duration);
    setEnd(0);
  }, [duration]);
  useEffect(() => {
    if (!end) return;
    const id = setInterval(() => {
      const remaining = Math.max(0, end - Date.now());
      setLeft(remaining);
      if (!remaining) {
        clearInterval(id);
        setEnd(0);
        finish.current?.();
      }
    }, 200);
    return () => clearInterval(id);
  }, [end]);
  const seconds = Math.ceil(left / 1000);
  const elapsed = duration - left;
  const state = end
    ? "running"
    : !left
      ? "complete"
      : elapsed
        ? "paused"
        : "ready";
  const time =
    String(Math.floor(seconds / 60)).padStart(2, "0") +
    ":" +
    String(seconds % 60).padStart(2, "0");
  return (
    <div
      data-state={state}
      {...motionProps("cu-focusdial", common, {
        "--dial": accent,
      } as CSSProperties)}
    >
      <svg viewBox="0 0 200 200" aria-hidden="true">
        {Array.from({ length: 60 }, (_, i) => (
          <path
            key={i}
            style={cleanStyle({ "--tick": i } as CSSProperties)}
            d={i % 5 ? "M100 9v7" : "M100 6v14"}
            transform={`rotate(${6 * i} 100 100)`}
            stroke={i < (60 * left) / duration ? cleanPaint(accent) : "#424740"}
            strokeLinecap="round"
            strokeWidth={i % 5 ? 2 : 3}
          />
        ))}
        <circle
          cx="100"
          cy="100"
          r="74"
          fill="none"
          stroke="#ffffff16"
          strokeWidth="1"
        />
        {elapsed > 0 && left > 0 && (
          <g
            className="cu-second"
            style={cleanStyle({ transform: `rotate(${elapsed * 0.006}deg)` })}
          >
            {Array.from({ length: 24 }, (_, i) => (
              <circle
                key={i}
                cx="100"
                cy="26"
                r={1.45 - i * 0.04}
                transform={`rotate(${-i * 1.5} 100 100)`}
                opacity={1 - i / 24}
                fill={cleanPaint(accent)}
              />
            ))}
            <circle cx="100" cy="26" r="3" fill="white" />
          </g>
        )}
      </svg>
      <span>
        {!left
          ? "Complete"
          : state === "paused"
            ? elapsed < 1000
              ? "Paused · <1s in"
              : "Paused"
            : label}
      </span>
      <strong role="timer" aria-label={time}>
        {Array.from(time, (digit, i) => (
          <i aria-hidden="true" key={i + digit}>
            {digit}
          </i>
        ))}
      </strong>
      <div>
        <button
          type="button"
          onClick={() => {
            if (end) {
              const remaining = Math.max(0, end - Date.now());
              setLeft(remaining);
              setEnd(0);
              if (!remaining) finish.current?.();
            } else {
              setLeft(left || duration);
              setEnd(Date.now() + (left || duration));
            }
          }}
        >
          {end
            ? "Pause"
            : left === duration
              ? "Start"
              : left
                ? "Resume"
                : "Again"}
        </button>
        <button
          type="button"
          aria-label="Reset timer"
          onClick={() => {
            setEnd(0);
            setLeft(duration);
          }}
        >
          <b key={state === "ready" ? "reset" : "active"}>↺</b>
        </button>
      </div>
    </div>
  );
}

export function PaletteFan({
  label = "Coral dusk",
  colors = ["#462960", "#8555B5", "#E06485", "#FF8353", "#FFCC88"],
  onSelect,
  ...common
}: CommonProps & {
  label?: string;
  colors?: string[];
  onSelect?: (color: string) => void;
}) {
  const [index, select] = useState(Math.floor(colors.length / 2));
  const [status, setStatus] = useState("");
  const active = Math.min(colors.length - 1, index);
  if (!colors.length) return null;
  return (
    <div {...motionProps("cu-palettefan", common)}>
      <div>
        {colors.map((color, i) => {
          const offset = i - (colors.length - 1) / 2;
          return (
            <button
              key={i}
              type="button"
              aria-label={String(i + 1).padStart(2, "0") + ", " + color}
              aria-pressed={i === active}
              style={cleanStyle({
                backgroundColor: color,
                transform: `translateX(${(offset * 112) / Math.max(1, colors.length - 1)}px) rotate(${(offset * 40) / Math.max(1, colors.length - 1)}deg) translateY(${i === active ? -20 : 0}px)`,
              })}
              onClick={() => {
                select(i);
                setStatus("");
                onSelect?.(color);
              }}
            >
              <span>{String(i + 1).padStart(2, "0")}</span>
            </button>
          );
        })}
      </div>
      <footer>
        <span>{label}</span>
        <button
          type="button"
          aria-label={"Copy " + colors[active]}
          onClick={async () => {
            try {
              await navigator.clipboard.writeText(colors[active]);
              setStatus("Copied");
            } catch {
              setStatus("Select to copy");
            }
          }}
        >
          {status === "Copied" ? status : colors[active] + " ⧉"}
        </button>
      </footer>
      <span className="cu-said" role="status">
        {status === "Copied" && status + " " + colors[active]}
      </span>
      {status === "Select to copy" && (
        <small>
          {status} <code>{colors[active]}</code>
        </small>
      )}
    </div>
  );
}

export function ImageReveal({
  before,
  after,
  beforeLabel = "Original",
  afterLabel = "Edited",
  initial = 50,
  onChange,
  ...common
}: CommonProps & {
  before: string;
  after?: string;
  beforeLabel?: string;
  afterLabel?: string;
  initial?: number;
  onChange?: (value: number) => void;
}) {
  const [position, set] = useInitial(Math.min(100, Math.max(0, initial)));
  return (
    <div
      {...motionProps("cu-revealphoto", common, {
        "--cut": position + "%",
      } as CSSProperties)}
    >
      <img src={cleanSrc(after || before)} alt={afterLabel} />
      <img
        src={cleanSrc(before)}
        alt={beforeLabel}
        style={cleanStyle({ filter: after ? undefined : "grayscale(1)" })}
      />
      <span style={cleanStyle({ opacity: position > 24 ? 1 : 0 })}>
        {beforeLabel}
      </span>
      <span style={cleanStyle({ opacity: position < 76 ? 1 : 0 })}>
        {afterLabel}
      </span>
      <i aria-hidden="true">
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="m8 8-4 4 4 4m8-8 4 4-4 4" />
        </svg>
      </i>
      <input
        type="range"
        dir="ltr"
        aria-label={beforeLabel + " visible percentage"}
        min="0"
        max="100"
        value={position}
        onChange={(e) => {
          const v = e.currentTarget.valueAsNumber;
          set(v);
          onChange?.(v);
        }}
      />
    </div>
  );
}

export function LiquidLens({
  src,
  alt,
  zoom = 2,
  ...common
}: CommonProps & { src: string; alt: string; zoom?: number }) {
  const [point, move] = useState([50, 50]);
  const [x, y] = point;
  const clamp = (v: number) => Math.min(100, Math.max(0, v));
  return (
    <div
      {...motionProps("cu-loupe", common, {
        "--lx": x + "%",
        "--ly": y + "%",
        "--mag": Math.max(1, zoom),
      } as CSSProperties)}
    >
      <img src={cleanSrc(src)} alt={alt} draggable={false} />
      <img src={cleanSrc(src)} alt="" draggable={false} />
      <div
        tabIndex={0}
        role="group"
        aria-label="Magnifier. Use arrow keys to move and Home to center."
        onKeyDown={(e) => {
          const dx =
            Number(e.key === "ArrowRight") - Number(e.key === "ArrowLeft");
          const dy =
            Number(e.key === "ArrowDown") - Number(e.key === "ArrowUp");
          if (!dx && !dy && e.key !== "Home") return;
          e.preventDefault();
          move(
            e.key === "Home"
              ? [50, 50]
              : [clamp(x + dx * 5), clamp(y + dy * 5)],
          );
        }}
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId);
          const r = e.currentTarget.getBoundingClientRect();
          move([
            clamp(((e.clientX - r.left) * 100) / r.width),
            clamp(((e.clientY - r.top) * 100) / r.height),
          ]);
        }}
        onPointerMove={(e) => {
          const r = e.currentTarget.getBoundingClientRect();
          move([
            clamp(((e.clientX - r.left) * 100) / r.width),
            clamp(((e.clientY - r.top) * 100) / r.height),
          ]);
        }}
      >
        <i />
        <span>{Math.max(1, zoom)}×</span>
      </div>
    </div>
  );
}

export function TideMeter({
  label = "Water",
  goal = 8,
  initial = 5,
  tint = "#30caff",
  onChange,
  ...common
}: CommonProps & {
  label?: string;
  goal?: number;
  initial?: number;
  tint?: string;
  onChange?: (count: number) => void;
}) {
  const max = Math.max(1, Math.round(goal));
  const [value, set] = useInitial(Math.max(0, Math.round(initial) || 0));
  const count = Math.min(max, value);
  function step(by: number) {
    const next = count + by;
    if (next < 0 || next > max) return;
    set(next);
    onChange?.(next);
  }
  return (
    <div
      {...motionProps(
        "cu-tidemeter",
        common,
        { "--water": tint } as CSSProperties,
        "pop",
      )}
    >
      <div className="cu-vessel">
        <div
          className="cu-liquid"
          data-empty={count === 0}
          style={cleanStyle({ height: (count / max) * 100 + "%" })}
          aria-hidden="true"
        >
          {[0, 1].map((i) => (
            <svg key={i} viewBox="0 0 400 28" preserveAspectRatio="none">
              <path d="M0 14 Q50 -8 100 14 T200 14 T300 14 T400 14 V28 H0Z" />
            </svg>
          ))}
          {count > 0 &&
            [18, 34, 65, 79].map((n, i) => (
              <i
                key={n}
                style={cleanStyle({
                  left: n + "%",
                  animationDelay: -i * 0.78 + "s",
                })}
              />
            ))}
        </div>
        {/* The box stays while its text is swapped, or nothing is read out. */}
        <div aria-live="polite" aria-atomic="true">
          <strong key={count}>
            {count}
            <small> / {max}</small>
          </strong>
        </div>
        <span>{label}</span>
      </div>
      <div>
        <button
          type="button"
          aria-label="Decrease"
          aria-disabled={!count || undefined}
          onClick={() => step(-1)}
        >
          −
        </button>
        <button
          type="button"
          aria-label="Increase"
          aria-disabled={count === max || undefined}
          onClick={() => step(1)}
        >
          +
        </button>
      </div>
    </div>
  );
}

export function MoodGlass({
  label = "How was your experience?",
  initial = 4,
  onChange,
  ...common
}: CommonProps & {
  label?: string;
  initial?: number;
  onChange?: (score: number) => void;
}) {
  const [score, set] = useInitial(
    Math.max(1, Math.min(5, Math.round(initial) || 1)),
  );
  const moods = ["Awful", "Poor", "Okay", "Good", "Great"];
  const colors = ["#ff846c", "#ffad6c", "#ffdb74", "#8df2cc", "#b4b0ff"];
  return (
    <div
      {...motionProps(
        "cu-moodglass",
        common,
        { "--mood": colors[score - 1] } as CSSProperties,
        "blip",
      )}
      role="group"
      aria-label={label}
    >
      <span>{label}</span>
      <div>
        <i
          aria-hidden="true"
          style={cleanStyle({ left: (score - 1) * 20 + "%" })}
        />
        {moods.map((name, i) => (
          <button
            type="button"
            key={name}
            aria-label={name}
            aria-pressed={score === i + 1}
            onClick={() => {
              set(i + 1);
              onChange?.(i + 1);
            }}
          >
            <svg
              viewBox="0 0 32 32"
              fill="none"
              stroke="currentColor"
              strokeLinecap="round"
              strokeWidth="2"
              aria-hidden="true"
            >
              {i === 4 ? (
                <path d="M8 13q3 -6 6 0M18 13q3 -6 6 0" />
              ) : (
                <path d="M11 11v2M21 11v2" />
              )}
              {i === 0 && <path d="m7 6 6 2m6 0 6 -2" />}
              <path
                d={`M9 ${19 - (i - 2)} Q16 ${19 + (i - 2) * 5} 23 ${19 - (i - 2)}`}
              />
            </svg>
          </button>
        ))}
      </div>
      <strong key={score}>{moods[score - 1]}</strong>
    </div>
  );
}

export function MeadowCard({
  brand = "Dayseed",
  garden = "seasonal",
  blooms = 32,
  breeze = 1,
  flowerColor,
  steps = [
    {
      title: "Start with a seed.",
      body: "Write down one thing you want to grow this week.",
      action: "Begin",
    },
    {
      title: "Make a little time.",
      body: "Choose a quiet moment to come back to your idea each day.",
      action: "Next",
    },
    {
      title: "See what blooms.",
      body: "Look back at the end of the week and notice what changed.",
      action: "Replay",
    },
  ],
  onFinish,
  ...common
}: CommonProps & {
  brand?: string;
  garden?: "seasonal" | "daisies" | "poppies" | "lavender";
  blooms?: number;
  breeze?: number;
  flowerColor?: string;
  steps?: { title: string; body: string; action: string }[];
  onFinish?: () => void;
}) {
  const [index, select] = useState(0);
  const page = Math.min(index, steps.length - 1);
  const kind =
    garden === "seasonal"
      ? page % 3
      : ["daisies", "poppies", "lavender"].indexOf(garden);
  const canvas = useRef<HTMLCanvasElement>(null);
  const cursor = useRef(-200);
  const speed = common.speed ?? 1;
  // The canvas is only there once there are steps to show.
  const planted = steps.length > 0;
  useEffect(() => {
    const node = canvas.current;
    const ctx = node?.getContext("2d");
    if (!node || !ctx) return;
    const reduced = matchMedia("(prefers-reduced-motion: reduce)");
    let seed = 240 + kind;
    function rand() {
      seed = (seed * 16807) % 2147483647;
      return seed / 2147483647;
    }
    const petals = [
      ["#fffef1", "#fff8cd", "#ffc452"],
      ["#ff6547", "#ffaf73", "#ff4353"],
      ["#ccacff", "#9d8bfe", "#ffdbff"],
    ][kind];
    const plants = Array.from(
      { length: Math.min(90, Math.max(0, blooms)) },
      (_, i) => {
        const y = 67 + rand() * 158;
        return {
          x: rand() * 330 - 5,
          y,
          h: 28 + rand() * 42,
          r: (0.35 + y / 265) * (0.5 + rand() * 0.65) * [9, 13, 7][kind],
          angle: rand() * 6,
          fill: flowerColor || petals[i % 3],
        };
      },
    ).sort((a, b) => a.y - b.y);
    // Paint the distant blades once. Only the foreground stems and light motes need continuous drawing.
    const field = document.createElement("canvas");
    field.width = 680;
    field.height = 440;
    const grass = field.getContext("2d")!;
    grass.scale(2, 2);
    for (let i = 0; i < 21500; i++) {
      const y = 48 + (i / 21500) * 240,
        x = rand() * 360 - 10;
      const h = 9 + rand() * 33 + y * 0.055;
      const lean = (rand() - 0.31) * 25 + Math.sin(x * 0.05 + y * 0.03) * 7;
      const light = Math.max(
        0,
        Math.sin(x * 0.034 + y * 0.028) +
          0.65 * Math.sin(x * 0.052 - y * 0.046),
      );
      const hue = [133, 87, 176][kind] - light * 24 + rand() * 17;
      grass.fillStyle = `hsl(${hue} ${36 + rand() * 29}% ${7 + rand() * 16 + light * (8 + rand() * 16)}%)`;
      grass.beginPath();
      grass.moveTo(x, y);
      grass.quadraticCurveTo(x + lean * 0.25, y - h * 0.58, x + lean, y - h);
      grass.lineTo(x + 1 + rand() * 2, y);
      grass.fill();
    }
    let frame = 0,
      last = 0,
      visible = false;
    const start = performance.now();
    function draw(now: number) {
      const c = ctx!;
      const time = reduced.matches
        ? 0
        : (now - start) * 0.001 * Math.max(0.1, speed);
      const wind = Math.sin(time * 1.45) * breeze;
      c.setTransform(2, 0, 0, 2, 0, 0);
      c.clearRect(0, 0, 320, 220);
      c.drawImage(field, -10 + wind, 0, 340, 220);
      for (const f of plants) {
        const delta = f.x - cursor.current;
        const push = reduced.matches
          ? 0
          : delta * Math.exp((-delta * delta) / 1200);
        const sway =
          breeze * (Math.sin(time * 1.9 + f.x * 0.025 + f.angle) * 3 + wind) +
          push;
        const x = f.x + sway,
          y = f.y - f.h + Math.abs(sway) * 0.18;
        const stem = c.createLinearGradient(x, y, f.x, f.y);
        stem.addColorStop(0, "#c8df83");
        stem.addColorStop(1, "#567d3400");
        c.strokeStyle = stem;
        c.lineWidth = 1;
        c.beginPath();
        c.moveTo(f.x, f.y);
        c.quadraticCurveTo(f.x - 4, y + 12, x, y);
        c.stroke();
        c.save();
        c.translate(x, y);
        c.rotate(Math.sin(f.angle) * 0.34 + sway * 0.028);
        c.scale(f.r, f.r);
        c.fillStyle = f.fill;
        if (kind === 2) {
          for (let i = 0; i < 9; i++) {
            c.beginPath();
            c.ellipse(
              (i % 2 ? 1 : -1) * 0.29,
              -i * 0.34,
              0.31,
              0.51,
              i % 2 ? 0.6 : -0.6,
              0,
              Math.PI * 2,
            );
            c.fill();
            c.globalAlpha = 0.58 + (0.42 * i) / 9;
          }
        } else {
          c.scale(1, 0.84 + Math.sin(f.angle) * 0.16);
          const n = kind ? 5 : 10;
          c.rotate(f.angle);
          for (let i = 0; i < n; i++) {
            c.rotate((Math.PI * 2) / n);
            c.globalAlpha = 0.82 + 0.18 * Math.cos(i);
            c.beginPath();
            c.ellipse(0, -0.59, kind ? 0.57 : 0.18, 0.55, 0, 0, Math.PI * 2);
            c.fill();
          }
          c.globalAlpha = 1;
          c.fillStyle = kind ? "#401b32" : "#eda728";
          c.beginPath();
          c.arc(0, 0, 0.32, 0, Math.PI * 2);
          c.fill();
        }
        c.restore();
      }
      for (let i = 0; i < 14; i++) {
        c.fillStyle = `rgba(255,243,164,${0.42 + 0.38 * Math.sin(time * 2 + i * 5)})`;
        c.beginPath();
        c.arc(
          (i * 97 + 12 + Math.sin(time + i) * 9) % 320,
          20 + i * 11 + Math.cos(time + i) * 6,
          1.1,
          0,
          Math.PI * 2,
        );
        c.fill();
      }
    }
    function loop(now: number) {
      if (now - last >= 33) {
        draw(now);
        last = now;
      }
      frame = requestAnimationFrame(loop);
    }
    function sync() {
      cancelAnimationFrame(frame);
      if (!visible) return;
      draw(performance.now());
      if (!reduced.matches) frame = requestAnimationFrame(loop);
    }
    const observer = new IntersectionObserver((entries) => {
      const entry = entries[entries.length - 1];
      visible = entry.isIntersecting;
      sync();
    });
    observer.observe(node);
    reduced.addEventListener("change", sync);
    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame);
      reduced.removeEventListener("change", sync);
    };
  }, [kind, blooms, breeze, flowerColor, speed, planted]);
  if (!steps.length) return null;
  return (
    <section
      {...motionProps("cu-meadow", common, undefined, "chime")}
      data-season={kind}
    >
      <canvas
        aria-hidden="true"
        ref={canvas}
        width={640}
        height={440}
        onPointerMove={(event) => {
          const rect = event.currentTarget.getBoundingClientRect();
          cursor.current = ((event.clientX - rect.left) * 320) / rect.width;
        }}
        onPointerLeave={() => (cursor.current = -200)}
      />
      <header>
        <span aria-hidden="true">✿</span>
        <b>{brand}</b>
        <div>
          {steps.map((step, i) => (
            <button
              type="button"
              key={i}
              aria-label={`Step ${i + 1}: ${step.title}`}
              aria-pressed={page === i}
              onClick={() => select(i)}
            />
          ))}
        </div>
      </header>
      <div aria-live="polite">
        <div key={page}>
          <strong>{steps[page].title}</strong>
          <p>{steps[page].body}</p>
        </div>
      </div>
      <button
        type="button"
        onClick={() => {
          if (page === steps.length - 1) onFinish?.();
          select((page + 1) % steps.length);
        }}
      >
        {steps[page].action} <span aria-hidden="true">→</span>
      </button>
    </section>
  );
}
