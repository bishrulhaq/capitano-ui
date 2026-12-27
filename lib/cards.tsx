"use client";
// Cards and other objects to look at, turn over or leaf through.
import { useState, useRef, useEffect, type CSSProperties } from "react";
import {
  motionProps,
  cleanStyle,
  cleanSrc,
  type CommonProps,
} from "./motion.js";
import { useInitial } from "./use-initial.js";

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
