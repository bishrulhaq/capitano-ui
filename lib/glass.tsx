"use client";
// Glass panels: a player, a folder, the weather, a dock and meters.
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
} from "./glyphs.js";
import {
  motionProps,
  cleanStyle,
  cleanSrc,
  type CommonProps,
} from "./motion.js";
import { useInitial } from "./use-initial.js";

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
  const src = track?.src;
  useEffect(() => {
    const el = audio.current;
    if (src === undefined) play(false);
    else if (el && el.getAttribute("src") !== src) {
      // A new address stops the sound without a pause event, so go on with
      // the new track when one was playing.
      el.setAttribute("src", src);
      seek(0);
      if (playing) void el.play().catch(() => play(false));
    }
  }, [src, playing]);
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
