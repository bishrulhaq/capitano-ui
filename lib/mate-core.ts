// Shipmate without a framework: the outline, the face and every dot are
// worked out here and returned as a small tree of plain objects. React, Vue
// and the DOM renderer (used by Svelte) only turn that tree into elements.
// All color lives in the style sheet, so nothing a caller passes is drawn
// unchecked.
import { cleanStyle } from "./motion.js";

/** One element of the drawing: a tag, its attributes, its style, its children. */
export type MateNode = {
  tag: string;
  /** Attribute names as they are written in SVG. */
  attrs?: Record<string, string | undefined>;
  /** Style with camelCase names. Already checked, safe to write. */
  style?: Record<string, string | undefined>;
  children?: (MateNode | string)[];
};

/** How the body is painted. */
export type MateLook = "jelly" | "matrix" | "holo";
/** The outline. helm has eight soft knobs, like a ship's wheel. */
export type MateShape = "buoy" | "shell" | "helm" | "star" | "sail";
/** What the mate is doing right now. */
export type MateState =
  "idle" | "listening" | "thinking" | "talking" | "done" | "error" | "asleep";
/** The face it rests on while idle, listening, thinking or talking. */
export type MateMood = "calm" | "happy" | "curious" | "sleepy";

export type MateOptions = {
  /** How the body is painted: glossy jelly, a dot display or a foil sticker. */
  look?: MateLook;
  shape?: MateShape;
  state?: MateState;
  mood?: MateMood;
  /** Width and height in pixels, 12 to 512. Small sizes get larger eyes. */
  size?: number;
  /** Body color, any CSS color. Leave out to follow the theme accent. */
  color?: string;
  /** A dot for something new. A number shows a count, up to 99. */
  badge?: boolean | number;
  /** Hold still in the resting pose. */
  paused?: boolean;
  /** Name read by screen readers. The state and the badge are added to it. */
  label?: string;
};

/** A mate ready to draw. */
export type MateParts = {
  /** Class name of the outer element, a span. */
  base: string;
  /** Attributes of the outer element. */
  attrs: Record<string, string | undefined>;
  /** Style of the outer element. Already checked. */
  vars: Record<string, string | undefined>;
  /** What goes inside. */
  render(): MateNode[];
};

export const mateLooks: MateLook[] = ["jelly", "matrix", "holo"];
export const mateShapes: MateShape[] = [
  "buoy",
  "shell",
  "helm",
  "star",
  "sail",
];
export const mateStates: MateState[] = [
  "idle",
  "listening",
  "thinking",
  "talking",
  "done",
  "error",
  "asleep",
];
export const mateMoods: MateMood[] = ["calm", "happy", "curious", "sleepy"];

// A name from the list, or the first one. Nothing else reaches the page.
const mateOne = <T extends string>(list: T[], value: unknown): T =>
  list.includes(value as T) ? (value as T) : list[0];
const mateN = (v: number) => String(Math.round(v * 10) / 10);
const mateEl = (
  tag: string,
  attrs?: Record<string, string | undefined>,
  children?: (MateNode | string)[],
  style?: Record<string, string | undefined>,
): MateNode => ({ tag, attrs, children, style: style && cleanStyle(style) });

// The drawing is 100 by 100 with the body around this point.
const mateX = 50;
const mateY = 48;

// Every outline is a distance from the middle for each angle (0 is straight
// up, turning clockwise), so one function draws it and tells what is inside.
const mateRadius = (shape: MateShape, a: number) =>
  shape === "shell"
    ? 33.5 / (Math.abs(Math.cos(a)) ** 4 + Math.abs(Math.sin(a)) ** 4) ** 0.25
    : shape === "helm"
      ? 34.5 + 3 * Math.cos(8 * a)
      : shape === "star"
        ? 31 + 7 * Math.cos(4 * a)
        : shape === "sail"
          ? 32 + 6 * Math.cos(3 * a)
          : 37;

// A smooth closed curve through 64 points of the outline.
function matePath(shape: MateShape, scale: number) {
  const count = 64;
  const points = Array.from({ length: count }, (_, i) => {
    const a = (i / count) * Math.PI * 2;
    const r = mateRadius(shape, a) * scale;
    return [mateX + r * Math.sin(a), mateY - r * Math.cos(a)];
  });
  const mid = (p: number[], q: number[]) =>
    mateN((p[0] + q[0]) / 2) + " " + mateN((p[1] + q[1]) / 2);
  let d = "M" + mid(points[count - 1], points[0]);
  for (let i = 0; i < count; i++)
    d +=
      "Q" +
      mateN(points[i][0]) +
      " " +
      mateN(points[i][1]) +
      " " +
      mid(points[i], points[(i + 1) % count]);
  return d + "Z";
}

type MateFace =
  "open" | "wide" | "curious" | "half" | "shut" | "happy" | "cross" | "dots";

// One eye drawn with lines and pills. x is its middle, k its size.
function mateEye(kind: MateFace, x: number, k: number, right: boolean) {
  const y = mateY - 2;
  const line = (d: string) => mateEl("path", { class: "cu-mate-lid", d });
  if (kind === "happy")
    return [
      line(
        `M${mateN(x - 4.2 * k)} ${mateN(y + 2 * k)}q${mateN(4.2 * k)} ${mateN(-6.5 * k)} ${mateN(8.4 * k)} 0`,
      ),
    ];
  if (kind === "shut")
    return [
      line(
        `M${mateN(x - 4.2 * k)} ${mateN(y)}q${mateN(4.2 * k)} ${mateN(3.4 * k)} ${mateN(8.4 * k)} 0`,
      ),
    ];
  if (kind === "cross")
    return [
      line(
        `M${mateN(x - 3.4 * k)} ${mateN(y - 3.4 * k)}l${mateN(6.8 * k)} ${mateN(6.8 * k)}m0 ${mateN(-6.8 * k)}l${mateN(-6.8 * k)} ${mateN(6.8 * k)}`,
      ),
    ];
  const big = kind === "wide" || (kind === "curious" && right);
  // A sleepy eye is a low, wide pill: the lid is half way down.
  const w = (kind === "half" ? 8.4 : big ? 8.6 : 6.4) * k;
  const h = (kind === "half" ? 5 : big ? 14 : 13) * k;
  const top = kind === "half" ? y + 0.6 * k : y - h / 2;
  return [
    mateEl("rect", {
      class: "cu-mate-eye",
      x: mateN(x - w / 2),
      y: mateN(top),
      width: mateN(w),
      height: mateN(h),
      rx: mateN(w / 2),
    }),
    mateEl("circle", {
      class: "cu-mate-glint",
      cx: mateN(x + w * 0.16),
      cy: mateN(top + h * 0.26),
      r: mateN(w * 0.17),
    }),
  ];
}

// The same faces for the dot display, as lit cells around the middle cell.
// The right eye mirrors the left one unless it is listed.
const mateCells: Record<MateFace, [number, number][]> = {
  open: [
    [-3, -2],
    [-2, -2],
    [-3, -1],
    [-2, -1],
    [-3, 0],
    [-2, 0],
  ],
  wide: [
    [-4, -2],
    [-3, -2],
    [-2, -2],
    [-4, -1],
    [-2, -1],
    [-4, 0],
    [-3, 0],
    [-2, 0],
  ],
  curious: [
    [-3, -2],
    [-2, -2],
    [-3, -1],
    [-2, -1],
    [-3, 0],
    [-2, 0],
    [2, -3],
    [3, -3],
  ],
  half: [
    [-3, -1],
    [-2, -1],
    [-3, 0],
    [-2, 0],
  ],
  shut: [
    [-4, -1],
    [-3, -1],
    [-2, -1],
  ],
  happy: [
    [-4, -1],
    [-3, -2],
    [-2, -1],
  ],
  cross: [
    [-4, -2],
    [-2, -2],
    [-3, -1],
    [-4, 0],
    [-2, 0],
  ],
  // Three short bars that light one after the other.
  dots: [
    [-3, -1],
    [-3, 0],
    [0, -1],
    [0, 0],
    [3, -1],
    [3, 0],
  ],
};
const mateCell = 5.2;

/**
 * Works out one Shipmate. `id` must be different for every mate on the page:
 * it names the gradients and the clip inside the drawing.
 */
export function mateParts(options: MateOptions = {}, id = "0"): MateParts {
  const o = options ?? {};
  const look = mateOne(mateLooks, o.look);
  const shape = mateOne(mateShapes, o.shape);
  const state = mateOne(mateStates, o.state);
  const mood = mateOne(mateMoods, o.mood);
  const size =
    typeof o.size === "number" && Number.isFinite(o.size)
      ? Math.min(512, Math.max(12, o.size))
      : 96;
  const count =
    typeof o.badge === "number" && Number.isFinite(o.badge) && o.badge > 0
      ? Math.min(100, Math.floor(o.badge))
      : 0;
  const badge = count > 0 || o.badge === true;
  const name =
    typeof o.label === "string" && o.label ? o.label.slice(0, 80) : "Shipmate";
  const doing = {
    idle: "",
    listening: ", listening",
    thinking: ", thinking",
    talking: ", talking",
    done: ", done",
    error: ", something went wrong",
    asleep: ", asleep",
  }[state];
  // Only letters, digits, _ and - can be part of the ids in the drawing.
  const uid = "cu-mate-" + String(id).replace(/[^\w-]/g, "");
  const ref = (part: string) => "url(#" + uid + part + ")";
  const face: MateFace =
    state === "done"
      ? "happy"
      : state === "error"
        ? "cross"
        : state === "asleep"
          ? "shut"
          : state === "listening"
            ? "wide"
            : state === "thinking" && look === "matrix"
              ? "dots"
              : ({
                  calm: "open",
                  happy: "happy",
                  curious: "curious",
                  sleepy: "half",
                }[mood] as MateFace);
  // Eyes grow as the mate shrinks, so a 24 pixel avatar still has a face.
  const eye = size <= 24 ? 1.4 : size <= 40 ? 1.22 : size <= 72 ? 1.1 : 1;
  // The sticker keeps room for its white edge.
  const scale = look === "holo" ? 0.9 : 1;
  const body = matePath(shape, scale);
  const foot = mateY + mateRadius(shape, Math.PI) * scale;

  const render = (): MateNode[] => {
    const shapeOf = (cls: string, fill?: string) =>
      mateEl("path", { class: cls, d: body, fill });
    const layers: MateNode[] = [];
    const defs: MateNode[] = [
      mateEl("clipPath", { id: uid + "c" }, [mateEl("path", { d: body })]),
    ];
    const stops = (prefix: string, at: string[]) =>
      at.map((offset, i) =>
        mateEl("stop", { class: "cu-mate-" + prefix + (i + 1), offset }),
      );
    let faceNodes: MateNode[];
    if (look === "matrix") {
      const lit = new Map<string, number>();
      const cells = mateCells[face];
      const mirrored =
        face === "dots" || face === "curious"
          ? cells
          : [...cells, ...cells.map(([i, j]) => [-i, j] as [number, number])];
      const all =
        face === "curious"
          ? [
              ...mirrored,
              ...mateCells.open.map(([i, j]) => [-i, j] as [number, number]),
            ]
          : mirrored;
      // For the three bars, --i says which bar a cell belongs to.
      all.forEach(([i, j]) =>
        lit.set(i + "," + j, face === "dots" ? i / 3 + 1 : 0),
      );
      const mouth: [number, number][] =
        state === "talking"
          ? [
              [-1, 2],
              [0, 2],
              [1, 2],
            ]
          : [];
      const dim: MateNode[] = [];
      for (let j = -8; j <= 8; j++)
        for (let i = -8; i <= 8; i++) {
          const x = i * mateCell;
          const y = j * mateCell;
          if (lit.has(i + "," + j)) continue;
          if (Math.hypot(x, y) + 2.2 > mateRadius(shape, Math.atan2(x, -y)))
            continue;
          dim.push(
            mateEl("circle", {
              cx: mateN(mateX + x),
              cy: mateN(mateY + y),
              r: "1.5",
            }),
          );
        }
      const glow = (list: [number, number][]) =>
        list.flatMap(([i, j]) => {
          const at = {
            cx: mateN(mateX + i * mateCell),
            cy: mateN(mateY + j * mateCell),
          };
          const order = { "--i": String(lit.get(i + "," + j) ?? 0) };
          return [
            mateEl(
              "circle",
              { class: "cu-mate-halo", ...at, r: "3.6" },
              undefined,
              order,
            ),
            mateEl(
              "circle",
              { class: "cu-mate-on", ...at, r: "1.9" },
              undefined,
              order,
            ),
          ];
        });
      layers.push(
        shapeOf("cu-mate-case"),
        mateEl("g", { class: "cu-mate-dim" }, dim),
      );
      faceNodes = [
        mateEl("g", { class: "cu-mate-look" }, [
          mateEl(
            "g",
            { class: "cu-mate-eyes" },
            glow(
              [...lit.keys()].map(
                (key) => key.split(",").map(Number) as [number, number],
              ),
            ),
          ),
        ]),
        ...(mouth.length
          ? [mateEl("g", { class: "cu-mate-mouth" }, glow(mouth))]
          : []),
      ];
    } else {
      if (look === "jelly") {
        defs.push(
          mateEl(
            "radialGradient",
            { id: uid + "b", cx: "0.36", cy: "0.28", r: "0.85" },
            stops("j", ["0", "0.5", "1"]),
          ),
          mateEl(
            "radialGradient",
            { id: uid + "g", cx: "0.5", cy: "1", r: "0.6" },
            stops("w", ["0", "1"]),
          ),
        );
        layers.push(
          shapeOf("cu-mate-fill", ref("b")),
          mateEl("g", { "clip-path": ref("c") }, [
            shapeOf("cu-mate-glow", ref("g")),
            shapeOf("cu-mate-rim"),
            mateEl("ellipse", {
              class: "cu-mate-shine",
              cx: mateN(mateX - 12),
              cy: mateN(mateY - 18),
              rx: "8",
              ry: "4.2",
              transform: `rotate(-32 ${mateX - 12} ${mateY - 18})`,
            }),
            mateEl("circle", {
              class: "cu-mate-shine",
              cx: mateN(mateX - 21),
              cy: mateN(mateY - 8),
              r: "1.7",
            }),
            ...[
              [14, 14, 2.3],
              [8, 21, 1.4],
            ].map(([x, y, r], i) =>
              mateEl(
                "circle",
                {
                  class: "cu-mate-bubble",
                  cx: mateN(mateX + x),
                  cy: mateN(mateY + y),
                  r: mateN(r),
                },
                undefined,
                { "--i": String(i) },
              ),
            ),
          ]),
        );
      } else {
        defs.push(
          mateEl(
            "linearGradient",
            { id: uid + "f", x1: "0", y1: "0", x2: "1", y2: "1" },
            stops("h", ["0", "0.25", "0.5", "0.75", "1"]),
          ),
        );
        const spark = (x: number, y: number, r: number, i: number) =>
          mateEl(
            "path",
            {
              class: "cu-mate-spark",
              d: `M${mateN(x)} ${mateN(y - r)}Q${mateN(x)} ${mateN(y)} ${mateN(x + r)} ${mateN(y)}Q${mateN(x)} ${mateN(y)} ${mateN(x)} ${mateN(y + r)}Q${mateN(x)} ${mateN(y)} ${mateN(x - r)} ${mateN(y)}Q${mateN(x)} ${mateN(y)} ${mateN(x)} ${mateN(y - r)}Z`,
            },
            undefined,
            { "--i": String(i) },
          );
        layers.push(
          shapeOf("cu-mate-edge"),
          shapeOf("cu-mate-fill", ref("f")),
          mateEl("g", { "clip-path": ref("c") }, [
            mateEl("g", { transform: `rotate(24 ${mateX} ${mateY})` }, [
              // Two bands of light that stay, and one that sweeps across.
              mateEl("rect", {
                class: "cu-mate-foil",
                x: "36",
                y: "-20",
                width: "9",
                height: "140",
              }),
              mateEl("rect", {
                class: "cu-mate-foil",
                x: "49",
                y: "-20",
                width: "3",
                height: "140",
              }),
              mateEl("rect", {
                class: "cu-mate-sheen",
                x: "-34",
                y: "-20",
                width: "22",
                height: "140",
              }),
            ]),
            spark(mateX - 13, mateY - 18, 5.2, 0),
            spark(mateX + 14, mateY + 17, 3.6, 1),
            spark(mateX - 4, mateY - 25, 2.2, 2),
          ]),
          shapeOf("cu-mate-ink"),
        );
      }
      const kind: MateFace = face === "dots" ? "open" : face;
      faceNodes = [
        mateEl("g", { class: "cu-mate-look" }, [
          mateEl("g", { class: "cu-mate-eyes" }, [
            ...mateEye(kind, mateX - 9.5, eye, false),
            ...mateEye(kind, mateX + 9.5, eye, true),
          ]),
        ]),
        ...(state === "talking"
          ? [
              mateEl("ellipse", {
                class: "cu-mate-mouth",
                cx: mateN(mateX),
                cy: mateN(mateY + 12),
                rx: "3.2",
                ry: "2.2",
              }),
            ]
          : []),
      ];
    }
    const extras: MateNode[] = [];
    if (state === "listening")
      extras.push(
        ...[0, 1].map((i) =>
          mateEl(
            "circle",
            {
              class: "cu-mate-ring",
              cx: mateN(mateX),
              cy: mateN(mateY),
              r: "36",
            },
            undefined,
            { "--i": String(i) },
          ),
        ),
      );
    const marks: MateNode[] = [];
    if (state === "asleep")
      marks.push(
        ...[0, 1].map((i) =>
          mateEl(
            "path",
            {
              class: "cu-mate-z",
              d: `M${mateN(mateX + 27 + i * 8)} ${mateN(mateY - 27 - i * 9)}h${5 - i}l${i - 5} ${6 - i}h${5 - i}`,
            },
            undefined,
            { "--i": String(i) },
          ),
        ),
      );
    if (badge)
      marks.push(
        mateEl("g", { class: "cu-mate-badge" }, [
          mateEl("circle", { cx: "80", cy: "19", r: count ? "10.5" : "7.5" }),
          ...(count
            ? [
                mateEl(
                  "text",
                  {
                    x: "80",
                    y: count > 99 ? "22" : "23",
                    "data-long": count > 99 ? "" : undefined,
                  },
                  [count > 99 ? "99+" : String(count)],
                ),
              ]
            : []),
        ]),
      );
    return [
      mateEl("svg", { viewBox: "0 0 100 100", "aria-hidden": "true" }, [
        mateEl("defs", undefined, defs),
        ...(look === "holo"
          ? []
          : [
              mateEl("ellipse", {
                class: "cu-mate-shadow",
                cx: mateN(mateX),
                cy: mateN(Math.min(96, foot + 6)),
                rx: "19",
                ry: "2.8",
              }),
            ]),
        ...extras,
        mateEl("g", { class: "cu-mate-body" }, [
          // A sticker sits slightly askew. The tilt is on an inner group, so
          // it stays while the body moves.
          mateEl(
            "g",
            {
              transform:
                look === "holo" ? `rotate(-6 ${mateX} ${mateY})` : undefined,
            },
            [...layers, ...faceNodes],
          ),
        ]),
        ...marks,
      ]),
    ];
  };

  return {
    base: "cu-mate",
    attrs: {
      role: "img",
      "aria-label":
        name +
        doing +
        (count
          ? ", " + (count > 99 ? "99+" : count) + " new"
          : badge
            ? ", new"
            : ""),
      "data-look": look,
      "data-shape": shape,
      "data-state": state,
      // The style sheet only moves a mate that is live.
      "data-live": o.paused ? undefined : "",
    },
    vars: cleanStyle({
      "--cu-mate-size": size + "px",
      "--cu-accent":
        typeof o.color === "string" && o.color ? o.color : undefined,
    }),
    render,
  };
}

/**
 * Makes the eyes follow the pointer. Returns a function that stops it. Touch
 * is left out, so the eyes do not stay stuck where a finger last was.
 */
export function mateFollow(el: HTMLElement | SVGElement): () => void {
  if (typeof window === "undefined") return () => {};
  let frame = 0,
    x = 0,
    y = 0;
  const names = ["--cu-mate-x", "--cu-mate-y", "--cu-mate-cx", "--cu-mate-cy"];
  const apply = () => {
    frame = 0;
    const box = el.getBoundingClientRect();
    const dx = x - (box.left + box.width / 2);
    const dy = y - (box.top + box.height / 2);
    const far = Math.hypot(dx, dy) || 1;
    // Full turn of the eyes from two body widths away.
    const pull = Math.min(1, far / Math.max(40, box.width * 2));
    const ux = (dx / far) * pull;
    const uy = (dy / far) * pull;
    [ux, uy, Math.round(ux), Math.round(uy)].forEach((value, i) =>
      el.style.setProperty(names[i], String(Math.round(value * 100) / 100)),
    );
  };
  const move = (e: PointerEvent) => {
    if (e.pointerType === "touch") return;
    x = e.clientX;
    y = e.clientY;
    if (!frame) frame = requestAnimationFrame(apply);
  };
  window.addEventListener("pointermove", move, { passive: true });
  return () => {
    window.removeEventListener("pointermove", move);
    cancelAnimationFrame(frame);
    for (const name of names) el.style.removeProperty(name);
  };
}
