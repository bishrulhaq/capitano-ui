"use client";
import {
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type PointerEvent,
  type ReactNode,
} from "react";
import { ArrowRight, Zap, Palette, Shield, Sparkles } from "./glyphs.js";
import { panelProps, quiet, type PanelProps } from "./panel.js";
import { cleanStyle, cleanPaint } from "./motion.js";

// Stores the pointer position on an element for its glow and tilt.
function track(el: HTMLElement, e: PointerEvent) {
  const r = el.getBoundingClientRect();
  const x = e.clientX - r.left,
    y = e.clientY - r.top;
  el.style.setProperty("--cu-x", x + "px");
  el.style.setProperty("--cu-y", y + "px");
  el.style.setProperty("--cu-dx", String(x / r.width - 0.5));
  el.style.setProperty("--cu-dy", String(y / r.height - 0.5));
}

export type BentoItem = {
  title: string;
  text?: string;
  icon?: ReactNode;
  /** Columns the card covers. */
  span?: number;
};

export function BentoGrid({
  items = [
    { title: "Fast by default", text: "No runtime styling", span: 2 },
    { title: "Themes", text: "Three tones" },
    { title: "Accessible", text: "Keyboard ready" },
    { title: "Motion", text: "Speed and entrance on every part", span: 2 },
  ],
  columns = 3,
  gap = 10,
  glow = 160,
  ...panel
}: PanelProps & {
  items?: BentoItem[];
  columns?: number;
  gap?: number;
  /** Radius of the light that follows the pointer, in pixels. */
  glow?: number;
}) {
  const icons = [Zap, Palette, Shield, Sparkles];
  return (
    <div
      {...panelProps("cu-bento cu-bare", panel, {
        "--cu-glow": glow + "px",
        gap,
        gridTemplateColumns: "repeat(" + columns + ", minmax(0, 1fr))",
      } as CSSProperties)}
      onPointerMove={(e) => {
        for (const card of e.currentTarget.children)
          track(card as HTMLElement, e);
      }}
    >
      {items.map((item, i) => {
        const Icon = icons[i % icons.length];
        return (
          <div
            key={item.title}
            className="cu-card cu-lit"
            style={cleanStyle({
              gridColumn: "span " + Math.min(columns, item.span ?? 1),
              animationDelay: "calc(" + i * 0.08 + "s / var(--cu-speed, 1))",
            })}
          >
            <i aria-hidden="true">{item.icon ?? <Icon size={17} />}</i>
            <strong>{item.title}</strong>
            {item.text && <small>{item.text}</small>}
          </div>
        );
      })}
    </div>
  );
}

export function SpotlightCard({
  title = "Ship it on Friday",
  text = "Preview every change, then release with one click.",
  action = "See how",
  icon,
  tilt = 1,
  glow = 220,
  onAction,
  ...panel
}: PanelProps & {
  title?: string;
  text?: string;
  action?: string;
  icon?: ReactNode;
  /** 0 keeps the card flat. */
  tilt?: number;
  glow?: number;
  onAction?: () => void;
}) {
  return (
    <div
      {...panelProps("cu-spot cu-bare", panel, {
        "--cu-glow": glow + "px",
        "--cu-tilt": tilt,
      } as CSSProperties)}
      onPointerMove={(e) =>
        track(e.currentTarget.firstElementChild as HTMLElement, e)
      }
      onPointerLeave={(e) => {
        const card = e.currentTarget.firstElementChild as HTMLElement;
        card.style.removeProperty("--cu-dx");
        card.style.removeProperty("--cu-dy");
      }}
    >
      <div className="cu-card cu-lit">
        <i aria-hidden="true">{icon ?? <Sparkles size={20} />}</i>
        <strong>{title}</strong>
        <span>{text}</span>
        <button type="button" onClick={onAction}>
          {action}
          <ArrowRight size={14} />
        </button>
      </div>
    </div>
  );
}

export function Marquee({
  items = ["Design", "Motion", "Sound", "Glass", "Type", "Color", "Agents"],
  direction = "left",
  rows = 2,
  gap = 10,
  tilt = -3,
  period = 18,
  pauseOnHover = true,
  ...panel
}: PanelProps & {
  items?: ReactNode[];
  direction?: "left" | "right";
  rows?: number;
  gap?: number;
  /** Degrees. */
  tilt?: number;
  /** Seconds for one full loop. */
  period?: number;
  pauseOnHover?: boolean;
}) {
  return (
    <div
      {...panelProps("cu-marquee cu-bare", panel, {
        "--cu-gap": gap + "px",
        "--cu-lean": tilt + "deg",
      } as CSSProperties)}
      data-pause={pauseOnHover}
    >
      {Array.from({ length: Math.min(20, rows) }, (_, row) => {
        // Each row starts somewhere else so the columns do not line up.
        const order = items.map((_, i) => items[(i + row * 2) % items.length]);
        const reverse = (direction === "right") !== (row % 2 === 1);
        return (
          <div className="cu-marquee-row" key={row}>
            <div
              style={cleanStyle({
                animationDirection: reverse ? "reverse" : "normal",
                animationDuration:
                  "calc(" + (period + row * 3) + "s / var(--cu-speed, 1))",
              })}
            >
              {[0, 1].map((copy) => (
                <ul key={copy} aria-hidden={copy === 1 || row > 0}>
                  {[...order, ...order].map((item, i) => (
                    <li
                      className="cu-card"
                      key={i}
                      // The second round only fills the row.
                      aria-hidden={i >= order.length || undefined}
                    >
                      <i
                        aria-hidden="true"
                        style={cleanStyle({
                          background:
                            "hsl(" + (i * 47 + row * 90) + " 85% 62%)",
                        })}
                      />
                      {item}
                    </li>
                  ))}
                </ul>
              ))}
            </div>
          </div>
        );
      })}
    </div>
  );
}

export function NumberTicker({
  value = 12847,
  label = "Downloads this week",
  prefix = "",
  suffix = "",
  decimals = 0,
  roll = 1.4,
  change = 12.4,
  history = [4, 6, 5, 8, 7, 10, 9, 13, 12, 16],
  ...panel
}: PanelProps & {
  value?: number;
  label?: string;
  prefix?: string;
  suffix?: string;
  decimals?: number;
  /** Seconds the digits take to settle. */
  roll?: number;
  /** Percent shown beside the label. */
  change?: number;
  /** Values for the small chart. An empty list hides it. */
  history?: number[];
}) {
  const [shown, setShown] = useState(false);
  const [run, setRun] = useState(0);
  const root = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (quiet() || root.current!.closest("[inert]")) {
      setShown(true);
      return;
    }
    setShown(false);
    let timer = 0;
    const observer = new IntersectionObserver((entries) => {
      const entry = entries[entries.length - 1];
      if (!entry.isIntersecting) return;
      timer = window.setTimeout(() => setShown(true), 60);
      observer.disconnect();
    });
    observer.observe(root.current!);
    return () => {
      observer.disconnect();
      clearTimeout(timer);
    };
  }, [run, value]);
  // More than this, or less than none, is an error in the browser.
  const places = Math.min(20, Math.max(0, decimals));
  const text = value.toLocaleString("en-US", {
    minimumFractionDigits: places,
    maximumFractionDigits: places,
  });
  const high = Math.max(...history, 1),
    low = Math.min(...history, 0);
  const points = history
    .map(
      (n, i) =>
        (i * 200) / Math.max(1, history.length - 1) +
        "," +
        (44 - ((n - low) / (high - low || 1)) * 40),
    )
    .join(" ");
  return (
    <button
      type="button"
      {...panelProps("cu-ticker", panel, undefined, "coin")}
      ref={root}
      aria-label={label + " " + prefix + text + suffix + ". Replay"}
      onClick={() => setRun(run + 1)}
    >
      <span>
        {label}
        <em data-down={change < 0}>
          {change < 0 ? "▼" : "▲"} {Math.abs(change)}%
        </em>
      </span>
      <strong key={run} aria-hidden="true">
        {prefix}
        {Array.from(text).map((c, i) =>
          /\d/.test(c) ? (
            <span className="cu-digit" key={text.length - i}>
              <span
                style={cleanStyle({
                  transform: "translateY(" + (shown ? -Number(c) : 0) + "em)",
                  transitionDuration:
                    "calc(" + (roll + i * 0.08) + "s / var(--cu-speed, 1))",
                })}
              >
                {Array.from({ length: 10 }, (_, n) => (
                  <span key={n}>{n}</span>
                ))}
              </span>
            </span>
          ) : (
            <span key={text.length - i}>{c}</span>
          ),
        )}
        {suffix}
      </strong>
      {history.length > 1 && (
        <svg key={"c" + run} viewBox="0 0 200 48" preserveAspectRatio="none">
          <polyline points={points} pathLength="100" />
        </svg>
      )}
    </button>
  );
}

export function ScrollReveal({
  items = [
    "Sketch the idea",
    "Build the first screen",
    "Add motion",
    "Test on a phone",
    "Share the link",
    "Listen and fix",
  ],
  heading = "Scroll this list",
  effect = "blur",
  stagger = 0.08,
  once = false,
  children,
  ...panel
}: PanelProps & {
  items?: string[];
  heading?: string;
  effect?: "blur" | "rise" | "slide" | "zoom" | "flip";
  /** Seconds between neighbours that appear together. */
  stagger?: number;
  /** Keep items visible after their first appearance. */
  once?: boolean;
  /** Your own blocks, used instead of items. */
  children?: ReactNode[];
}) {
  const box = useRef<HTMLDivElement>(null);
  const blocks = children ?? items;
  useEffect(() => {
    // Kept here, as the observer can report once more after the list is gone.
    const list = box.current!;
    const rows = [...list.querySelectorAll<HTMLElement>("li")];
    if (quiet() || list.closest("[inert]")) {
      for (const row of rows) row.dataset.in = "true";
      return;
    }
    // Half of a block has to be in view, or half of the list when the block is
    // taller than that. A little less, as the browser rounds the share.
    const enough = (el: HTMLElement) =>
      0.49 * Math.min(1, list.clientHeight / (el.offsetHeight || 1));
    const observer = new IntersectionObserver(
      (entries) => {
        let order = 0;
        for (const entry of entries) {
          const el = entry.target as HTMLElement;
          const shown =
            entry.isIntersecting && entry.intersectionRatio >= enough(el);
          if (el.dataset.in === String(shown)) continue;
          if (shown) {
            el.style.transitionDelay =
              (order++ * stagger) / (panel.speed || 1) + "s";
            el.dataset.in = "true";
            if (once) observer.unobserve(el);
          } else {
            el.style.transitionDelay = "0s";
            el.dataset.in = "false";
          }
        }
      },
      {
        root: list,
        // 0.5, 0.25, 0.125 and so on, for blocks of any height.
        threshold: [0, ...Array.from({ length: 10 }, (_, i) => 0.5 ** (i + 1))],
      },
    );
    for (const row of rows) observer.observe(row);
    return () => observer.disconnect();
  }, [blocks.length, effect, stagger, once, panel.speed]);
  return (
    <div {...panelProps("cu-reveal", panel)} data-effect={effect}>
      <strong>{heading}</strong>
      <div
        ref={box}
        tabIndex={0}
        role="region"
        aria-label={heading}
        onScroll={(e) => {
          const el = e.currentTarget;
          el.parentElement!.style.setProperty(
            "--cu-progress",
            String(el.scrollTop / (el.scrollHeight - el.clientHeight || 1)),
          );
        }}
      >
        <ul>
          {blocks.map((block, i) => (
            <li key={i}>
              <b aria-hidden="true">{i + 1}</b>
              {block}
            </li>
          ))}
        </ul>
      </div>
      <i aria-hidden="true" />
    </div>
  );
}

export function SignalCard({
  label = "Beacon 07",
  status = "Idle",
  liveStatus = "Live",
  icon,
  stats = ["Ping: 8 ms", "Nodes: 12"],
  title = "Always in tune",
  text = "Every change reaches every screen the moment it happens.",
  slices = 9,
  drift = 18,
  blur = 3,
  size = 84,
  live,
  ...panel
}: PanelProps & {
  label?: string;
  status?: string;
  /** Shown while the card is in focus. */
  liveStatus?: string;
  /** Drawn in every slice. Defaults to a shaded shield. */
  icon?: ReactNode;
  stats?: [string, string];
  title?: string;
  text?: string;
  /** Horizontal bands the picture is cut into. */
  slices?: number;
  /** Sideways travel of the bands at rest, in pixels. */
  drift?: number;
  /** Softness of the bands at rest, in pixels. */
  blur?: number;
  /** Width of the picture in pixels. */
  size?: number;
  /** Force the sharp state on or off. Leave out to follow hover and focus. */
  live?: boolean;
}) {
  const [hot, setHot] = useState(false);
  const sharp = live ?? hot;
  const n = Math.min(60, Math.max(2, Math.round(slices)));
  const art = icon ?? <Shield variant="shaded" charm="ocean" size={size} />;
  return (
    <div
      {...panelProps("cu-signal", panel, {
        "--cu-drift": drift,
        "--cu-soft": blur,
        "--cu-art": size,
      } as CSSProperties)}
      data-live={sharp || undefined}
      tabIndex={0}
      onPointerEnter={() => setHot(true)}
      onPointerLeave={() => setHot(false)}
      onFocus={() => setHot(true)}
      onBlur={() => setHot(false)}
    >
      <div className="cu-sig-top">
        <span>{label}</span>
        <em>{sharp ? liveStatus : status}</em>
      </div>
      <div className="cu-sig-stage" aria-hidden="true">
        {Array.from({ length: n }, (_, i) => (
          <span
            key={i}
            style={cleanStyle({
              "--i": i,
              "--o": Math.sin(i * 7.31 + 1.7).toFixed(3),
              clipPath:
                "inset(" +
                (i / n) * 100 +
                "% 0 " +
                (1 - (i + 1) / n) * 100 +
                "% 0)",
            } as CSSProperties)}
          >
            {art}
          </span>
        ))}
      </div>
      <div className="cu-sig-top">
        <span>{stats[0]}</span>
        <span>{stats[1]}</span>
      </div>
      <strong>{title}</strong>
      <p>{text}</p>
    </div>
  );
}

const dotRows = [
  "01110,10001,10011,10101,11001,10001,01110",
  "00100,01100,00100,00100,00100,00100,01110",
  "01110,10001,00001,00010,00100,01000,11111",
  "11110,00001,00001,01110,00001,00001,11110",
  "00010,00110,01010,10010,11111,00010,00010",
  "11111,10000,11110,00001,00001,10001,01110",
  "00110,01000,10000,11110,10001,10001,01110",
  "11111,00001,00010,00100,01000,01000,01000",
  "01110,10001,10001,01110,10001,10001,01110",
  "01110,10001,10001,01111,00001,00010,01100",
].map((d) => d.split(","));

export function DotCounter({
  value = 2480,
  digits = 4,
  dot = 5,
  gap = 3,
  label = "Visitors today",
  auto = true,
  step = 37,
  ...panel
}: PanelProps & {
  value?: number;
  /** Width of the display. Short numbers are padded with zeros. */
  digits?: number;
  /** Diameter of one dot in pixels. */
  dot?: number;
  gap?: number;
  label?: string;
  /** Count up by itself. */
  auto?: boolean;
  step?: number;
}) {
  const [n, setN] = useState(value);
  useEffect(() => setN(value), [value]);
  useEffect(() => {
    if (!auto || quiet()) return;
    const id = setInterval(() => setN((v) => v + step), 2200);
    return () => clearInterval(id);
  }, [auto, step]);
  // Only digits have dots, so no NaN and nothing that is written as 1e+21.
  const shown = Math.min(1e15, Math.max(0, Math.round(n) || 0));
  const width = Math.min(16, Math.max(1, Math.round(digits) || 1));
  const text = String(shown).padStart(width, "0").slice(-width);
  return (
    <div
      {...panelProps("cu-dotcount", panel, {
        "--cu-dot": dot + "px",
        "--cu-dgap": gap + "px",
      } as CSSProperties)}
    >
      <small>{label}</small>
      <div className="cu-dotcount-row" role="img" aria-label={String(shown)}>
        {[...text].map((ch, k) => (
          <b key={k}>
            {dotRows[+ch].flatMap((row, y) =>
              [...row].map((c, x) => (
                <i
                  key={y * 5 + x}
                  data-on={c === "1" || undefined}
                  style={cleanStyle({ "--c": x, "--r": y } as CSSProperties)}
                />
              )),
            )}
          </b>
        ))}
      </div>
    </div>
  );
}

export function DecodeButton({
  label = "Decode the signal",
  chars = "01<>/\\_#%",
  duration = 0.7,
  onClick,
  ...panel
}: PanelProps & {
  label?: string;
  /** Characters shown while a letter is still hidden. */
  chars?: string;
  /** Seconds to reveal the whole label. */
  duration?: number;
  onClick?: () => void;
}) {
  const [text, setText] = useState(label);
  const raf = useRef(0);
  const run = () => {
    cancelAnimationFrame(raf.current);
    if (quiet()) return setText(label);
    const pool = [...chars];
    const start = performance.now();
    const tick = (now: number) => {
      const p = Math.min(1, (now - start) / (duration * 1000));
      const keep = Math.floor(p * label.length);
      setText(
        [...label]
          .map((c, i) =>
            i < keep || c === " " || !pool.length
              ? c
              : pool[Math.floor(Math.random() * pool.length)],
          )
          .join(""),
      );
      if (p < 1) raf.current = requestAnimationFrame(tick);
    };
    raf.current = requestAnimationFrame(tick);
  };
  useEffect(() => {
    setText(label);
    return () => cancelAnimationFrame(raf.current);
  }, [label]);
  return (
    <button
      type="button"
      aria-label={label}
      {...panelProps("cu-decode cu-bare", panel)}
      onPointerEnter={run}
      onFocus={run}
      onClick={() => {
        run();
        onClick?.();
      }}
    >
      <span aria-hidden="true">{text}</span>
      <i aria-hidden="true" />
    </button>
  );
}

export function CrtScreen({
  children,
  bulge = 20,
  scan = 0.35,
  fringe = 1.2,
  flicker = true,
  ...panel
}: PanelProps & {
  children?: ReactNode;
  /** Roundness of the glass, in pixels. */
  bulge?: number;
  /** Darkness of the scan lines, 0 to 1. */
  scan?: number;
  /** Red and blue split at the edges of letters, in pixels. */
  fringe?: number;
  flicker?: boolean;
}) {
  return (
    <div
      {...panelProps("cu-crt cu-bare", panel, {
        "--cu-bulge": bulge + "px",
        "--cu-scan": scan,
        "--cu-fringe": fringe + "px",
      } as CSSProperties)}
      data-flicker={flicker || undefined}
    >
      <div className="cu-crt-screen">
        {children ?? (
          <>
            <b>CAPITANO-1</b>
            <p>memory ok</p>
            <p>signal locked</p>
            <p>
              ready<em>_</em>
            </p>
          </>
        )}
      </div>
      <i aria-hidden="true" />
    </div>
  );
}

const fileTints = ["#ffb37a", "#b7a8ff", "#86e1ff", "#ff786f", "#9be3a4"];

export function FrostFolder({
  name = "Moodboard",
  files = ["tone_study.png", "pour_02.jpg", "brief.md", "palette.fig"],
  glass = "frost",
  initial = 1,
  auto = true,
  onAdd,
  ...panel
}: PanelProps & {
  name?: string;
  /** Names that drop in one by one. */
  files?: string[];
  glass?: "frost" | "smoke" | "violet" | "fluted";
  /** Files already inside at the start. */
  initial?: number;
  /** Add a file every few seconds. Clicking adds one too. */
  auto?: boolean;
  onAdd?: (count: number) => void;
}) {
  const max = files.length;
  const [added, setCount] = useState(Math.min(initial, max));
  // The list can get shorter later.
  const count = Math.min(added, max);
  const [beat, setBeat] = useState(0);
  const next = (limit: number) => {
    setCount((c) => (c >= limit ? 0 : c + 1));
    setBeat((b) => b + 1);
  };
  useEffect(() => {
    if (!auto || quiet()) return;
    const id = setInterval(() => next(max), 2600);
    return () => clearInterval(id);
  }, [auto, max]);
  return (
    <div
      {...panelProps("cu-frost cu-bare", panel)}
      data-glass={glass}
      role="button"
      tabIndex={0}
      aria-label={name + ", " + count + " files. Add a file."}
      onClick={() => {
        next(max);
        onAdd?.(count >= max ? 0 : count + 1);
      }}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          e.currentTarget.click();
        }
      }}
    >
      <div className="cu-frost-back" />
      <div className="cu-frost-files">
        {files.slice(0, count).map((f, i) => (
          <figure
            key={f}
            style={cleanStyle({
              "--n": i,
              "--t": fileTints[i % fileTints.length],
            } as CSSProperties)}
          >
            <i />
            <span />
            <span />
            <figcaption>{f}</figcaption>
          </figure>
        ))}
      </div>
      <div className="cu-frost-flap">
        <s key={beat} />
        <strong>{name}</strong>
        <em>
          <span key={count}>{count}</span> / {max} files
        </em>
        <u aria-hidden="true">
          {files.map((f, i) => (
            <b key={f} data-on={i < count || undefined} />
          ))}
        </u>
      </div>
    </div>
  );
}

const bayer = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];

export function DitherShape({
  shape = "torus",
  size = 190,
  dot = 3,
  tint,
  spin = 1,
  drag = true,
  ...panel
}: PanelProps & {
  shape?: "sphere" | "torus" | "rings" | "cube";
  /** Width and height in pixels. */
  size?: number;
  /** Dot diameter in pixels. */
  dot?: number;
  /** Dot color. Defaults to the accent. */
  tint?: string;
  /** Turning speed. 0 holds still. */
  spin?: number;
  /** Turn it by dragging. */
  drag?: boolean;
}) {
  const ref = useRef<HTMLCanvasElement>(null);
  const view = useRef({ yaw: 0.6, pitch: -0.9, down: false, x: 0, y: 0 });
  const redraw = useRef<() => void>(() => {});
  useEffect(() => {
    const cv = ref.current;
    const ctx = cv?.getContext("2d");
    if (!cv || !ctx) return;
    const dpr = Math.min(2, devicePixelRatio || 1);
    cv.width = cv.height = Math.round(size * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    // No finer than 160 dots across. A dot of 0 would never finish.
    const cell = Math.max(1, size / 160, (dot || 0) * 1.5);
    const grain = cell / 1.5;
    const n = Math.floor(size / cell) || 0;
    const off = (size - n * cell) / 2;
    const hyp = Math.hypot;
    const torus = (a: number, b: number, c: number, R: number, r: number) =>
      hyp(hyp(a, c) - R, b) - r;
    let t = 0;
    const sdf = (x: number, y: number, z: number) => {
      if (shape === "sphere")
        return (
          hyp(x, y, z) -
          1 +
          0.05 * Math.sin(7 * y + t * 3) * Math.cos(5 * x - t * 2)
        );
      if (shape === "cube") {
        const q = [Math.abs(x) - 0.62, Math.abs(y) - 0.62, Math.abs(z) - 0.62];
        return (
          hyp(Math.max(q[0], 0), Math.max(q[1], 0), Math.max(q[2], 0)) +
          Math.min(Math.max(q[0], q[1], q[2]), 0) -
          0.14
        );
      }
      if (shape === "rings")
        return Math.min(
          torus(x, y, z, 1.05, 0.09),
          torus(x, z, y, 0.82, 0.09),
          torus(y, x, z, 0.6, 0.09),
        );
      return torus(x, y, z, 0.88, 0.4);
    };
    const draw = () => {
      const v = view.current;
      const cy = Math.cos(v.yaw),
        sy = Math.sin(v.yaw);
      const cp = Math.cos(v.pitch),
        sp = Math.sin(v.pitch);
      const toObj = (x: number, y: number, z: number) => {
        const x1 = cy * x - sy * z,
          z1 = sy * x + cy * z;
        return [x1, cp * y + sp * z1, -sp * y + cp * z1];
      };
      const ro = toObj(0, 0, -3.4);
      const l0 = toObj(-0.5, 0.8, -0.6);
      const ll = hyp(l0[0], l0[1], l0[2]);
      const light = l0.map((c) => c / ll);
      ctx.clearRect(0, 0, size, size);
      // Read each time, as the theme around it can change.
      ctx.fillStyle = tint || getComputedStyle(cv).color;
      ctx.beginPath();
      for (let j = 0; j < n; j++)
        for (let i = 0; i < n; i++) {
          const u = ((i + 0.5) / n) * 2 - 1,
            w = ((j + 0.5) / n) * 2 - 1;
          const dx = u * 0.42,
            dy = -w * 0.42,
            dz = 1;
          const dl = hyp(dx, dy, dz);
          const rd = toObj(dx / dl, dy / dl, dz / dl);
          let d = 0,
            hit = false,
            px = 0,
            py = 0,
            pz = 0;
          for (let s = 0; s < 34 && d < 7; s++) {
            px = ro[0] + rd[0] * d;
            py = ro[1] + rd[1] * d;
            pz = ro[2] + rd[2] * d;
            const m = sdf(px, py, pz);
            if (m < 0.004) {
              hit = true;
              break;
            }
            d += m;
          }
          if (!hit) continue;
          const e = 0.01;
          const nx = sdf(px + e, py, pz) - sdf(px - e, py, pz);
          const ny = sdf(px, py + e, pz) - sdf(px, py - e, pz);
          const nz = sdf(px, py, pz + e) - sdf(px, py, pz - e);
          const nl = hyp(nx, ny, nz) || 1;
          const diff = Math.max(
            0,
            (nx * light[0] + ny * light[1] + nz * light[2]) / nl,
          );
          const facing = Math.max(
            0,
            -(nx * rd[0] + ny * rd[1] + nz * rd[2]) / nl,
          );
          const wrap = diff * 0.7 + 0.3;
          const b = 0.08 + 0.92 * wrap * wrap + 0.3 * Math.pow(1 - facing, 3);
          if (b <= bayer[(j & 3) * 4 + (i & 3)] / 16 + 0.03) continue;
          const r = grain * 0.5 * (0.4 + 0.6 * Math.min(1, b));
          const cx = off + (i + 0.5) * cell,
            cyy = off + (j + 0.5) * cell;
          ctx.moveTo(cx + r, cyy);
          ctx.arc(cx, cyy, r, 0, 6.2832);
        }
      ctx.fill();
    };
    redraw.current = draw;
    let raf = 0;
    const start = performance.now();
    const loop = (now: number) => {
      t = (now - start) / 1000;
      if (!view.current.down) {
        view.current.yaw += 0.011 * spin;
        view.current.pitch += 0.0063 * spin;
      }
      draw();
      raf = requestAnimationFrame(loop);
    };
    // Off the screen it stands still.
    const seen = new IntersectionObserver((entries) => {
      const entry = entries[entries.length - 1];
      cancelAnimationFrame(raf);
      if (!entry.isIntersecting) return;
      if (quiet()) draw();
      else raf = requestAnimationFrame(loop);
    });
    seen.observe(cv);
    return () => {
      seen.disconnect();
      cancelAnimationFrame(raf);
    };
  }, [
    shape,
    size,
    dot,
    tint,
    spin,
    panel.color,
    panel.tone,
    panel.colorMode,
    panel.material,
  ]);
  return (
    <div {...panelProps("cu-dither cu-bare", panel)}>
      <canvas
        ref={ref}
        style={cleanStyle({
          width: size,
          height: size,
          cursor: drag ? "grab" : undefined,
        })}
        role="img"
        aria-label={"A " + shape + " drawn with dots"}
        onPointerDown={(e) => {
          if (!drag) return;
          e.currentTarget.setPointerCapture(e.pointerId);
          Object.assign(view.current, {
            down: true,
            x: e.clientX,
            y: e.clientY,
          });
        }}
        onPointerMove={(e) => {
          const v = view.current;
          if (!v.down) return;
          v.yaw -= (e.clientX - v.x) * 0.012;
          v.pitch = Math.max(
            -1.4,
            Math.min(1.4, v.pitch + (e.clientY - v.y) * 0.012),
          );
          v.x = e.clientX;
          v.y = e.clientY;
          if (quiet()) redraw.current();
        }}
        onPointerUp={() => (view.current.down = false)}
        onPointerCancel={() => (view.current.down = false)}
      />
    </div>
  );
}

export function NeedleField({
  cols: across = 9,
  rows: down = 6,
  label = "Field 09",
  title = "Always pointing at you",
  text = "Every part turns to follow where you go.",
  auto = true,
  ...panel
}: PanelProps & {
  cols?: number;
  rows?: number;
  label?: string;
  title?: string;
  text?: string;
  /** Wander on its own when nobody is pointing. */
  auto?: boolean;
}) {
  // Numbers from data can be huge, and every needle is an element.
  const cols = Math.min(50, Math.max(0, across));
  const rows = Math.min(50, Math.max(0, down));
  const grid = useRef<HTMLDivElement>(null);
  const read = useRef<HTMLSpanElement>(null);
  const aim = useRef<{ x: number; y: number } | null>(null);
  const wake = useRef<() => void>(() => {});
  useEffect(() => {
    const g = grid.current;
    if (!g) return;
    const needles = [...g.children] as HTMLElement[];
    let centers: { x: number; y: number }[] = [];
    const measure = () => {
      centers = needles.map((n) => ({
        x: n.offsetLeft + n.offsetWidth / 2,
        y: n.offsetTop + n.offsetHeight / 2,
      }));
    };
    measure();
    const watch = new ResizeObserver(measure);
    watch.observe(g);
    const start = performance.now();
    let raf = 0;
    let lastRead = 0;
    let visible = false;
    const paint = (now: number) => {
      raf = 0;
      const w = g.clientWidth,
        h = g.clientHeight;
      let px = w / 2,
        py = h / 2;
      if (aim.current) {
        const r = g.getBoundingClientRect();
        px = aim.current.x - r.left;
        py = aim.current.y - r.top;
      } else if (auto && !quiet()) {
        const t = (now - start) / 1000;
        px = w * (0.5 + 0.4 * Math.sin(t * 0.7));
        py = h * (0.5 + 0.4 * Math.sin(t * 1.1 + 1));
      }
      needles.forEach((n, i) => {
        n.style.rotate =
          Math.atan2(py - centers[i].y, px - centers[i].x) + "rad";
      });
      if (read.current && now - lastRead > 120) {
        lastRead = now;
        const deg = (Math.atan2(px - w / 2, -(py - h / 2)) * 180) / Math.PI;
        read.current.textContent = String(
          Math.round((deg + 360) % 360),
        ).padStart(3, "0");
      }
      if (!quiet() || aim.current) wake.current();
    };
    // Off the screen it stands still.
    wake.current = () => {
      if (visible) raf ||= requestAnimationFrame(paint);
    };
    const seen = new IntersectionObserver((entries) => {
      const entry = entries[entries.length - 1];
      visible = entry.isIntersecting;
      wake.current();
    });
    seen.observe(g);
    return () => {
      visible = false;
      cancelAnimationFrame(raf);
      watch.disconnect();
      seen.disconnect();
    };
  }, [cols, rows, auto]);
  return (
    <div
      {...panelProps("cu-needles", panel, {
        "--cu-cols": cols,
        "--cu-rows": rows,
      } as CSSProperties)}
      onPointerMove={(e) => {
        aim.current = { x: e.clientX, y: e.clientY };
        wake.current();
      }}
      onPointerLeave={() => {
        aim.current = null;
        wake.current();
      }}
    >
      <div className="cu-needles-top">
        <span>{label}</span>
        <span>
          Heading <span ref={read}>000</span>°
        </span>
      </div>
      <div ref={grid} className="cu-needles-grid" aria-hidden="true">
        {Array.from({ length: cols * rows }, (_, i) => (
          <i key={i} />
        ))}
      </div>
      <strong>{title}</strong>
      <p>{text}</p>
    </div>
  );
}

const ringColors = [
  "#ffb37a",
  "#b7a8ff",
  "#86e1ff",
  "#ff786f",
  "#9be3a4",
  "#ffd86b",
];

export function SegmentRing({
  items = [
    { label: "System", value: 38 },
    { label: "Apps", value: 61 },
    { label: "Photos", value: 73 },
    { label: "Documents", value: 27 },
    { label: "Other", value: 14 },
  ],
  unit = "GB",
  thickness = 13,
  gap = 3,
  size = 104,
  ...panel
}: PanelProps & {
  items?: { label: string; value: number; color?: string }[];
  unit?: string;
  /** Width of the ring, in units of a 120 wide drawing. */
  thickness?: number;
  /** Space between pieces. */
  gap?: number;
  size?: number;
}) {
  const [on, setOn] = useState(false);
  const [hot, setHot] = useState<number | null>(null);
  useEffect(() => {
    const id = requestAnimationFrame(() => setOn(true));
    return () => cancelAnimationFrame(id);
  }, []);
  const amount = (value: number) =>
    Number.isFinite(value) ? Math.max(0, value) : 0;
  const total = items.reduce((sum, it) => sum + amount(it.value), 0);
  const share = (value: number) => amount(value) / (total || 1);
  const r = 52 - thickness / 2;
  const C = 2 * Math.PI * r;
  let at = 0;
  const shown = hot === null ? null : items[hot];
  return (
    <div
      {...panelProps("cu-ring", panel, { "--cu-size": size } as CSSProperties)}
    >
      <div className="cu-ring-chart">
        <svg viewBox="0 0 120 120" role="img" aria-label="Breakdown">
          {items.map((it, i) => {
            const part = share(it.value) * C;
            const len = Math.max(0, part - gap);
            const off = at;
            at += part;
            // A piece of nothing would still show its round ends.
            if (!part) return null;
            return (
              <circle
                key={it.label}
                cx="60"
                cy="60"
                r={r}
                fill="none"
                stroke={
                  cleanPaint(it.color) ?? ringColors[i % ringColors.length]
                }
                strokeWidth={hot === i ? thickness + 3 : thickness}
                strokeLinecap="round"
                strokeDasharray={on ? len + " " + (C - len) : "0 " + C}
                strokeDashoffset={-off}
                transform="rotate(-90 60 60)"
                opacity={hot === null || hot === i ? 1 : 0.28}
                style={cleanStyle({ transitionDelay: i * 0.08 + "s" })}
                onPointerEnter={() => setHot(i)}
                onPointerLeave={() => setHot(null)}
              />
            );
          })}
        </svg>
        <div className="cu-ring-mid">
          <strong>
            {shown
              ? Math.round(share(shown.value) * 100) + "%"
              : +total.toFixed(2)}
          </strong>
          <small>{shown ? shown.label : unit + " used"}</small>
        </div>
      </div>
      <ul>
        {items.map((it, i) => (
          <li
            key={it.label}
            data-dim={(hot !== null && hot !== i) || undefined}
            onPointerEnter={() => setHot(i)}
            onPointerLeave={() => setHot(null)}
          >
            <i
              style={cleanStyle({
                background: it.color ?? ringColors[i % ringColors.length],
              })}
            />
            {it.label}
            <span>
              {it.value} {unit}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}
