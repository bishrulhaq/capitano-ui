"use client";
// Sliders, switches, buttons and other animated controls.
import {
  useState,
  useRef,
  useEffect,
  type ReactNode,
  type CSSProperties,
} from "react";
import { Volume2, Check } from "./glyphs.js";
import {
  cleanPaint,
  motionProps,
  cleanStyle,
  playSound,
  type CommonProps,
} from "./motion.js";
import { useInitial } from "./use-initial.js";

type SliderProps = CommonProps & {
  bars?: number;
  peak?: number;
  color?: string;
  label?: string;
  initial?: number;
  onChange?: (value: number) => void;
};

function Bars({
  label = "Volume",
  initial = 58,
  onChange,
  wave,
  bars: wanted = 40,
  peak = 51,
  color,
  ...common
}: SliderProps & { wave: boolean }) {
  const [value, set] = useInitial(Math.max(0, Math.min(100, initial)));
  // The number can come from data, and a huge one would stop the page.
  const bars = Math.min(200, wanted);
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
  }, [frame, speed]);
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
