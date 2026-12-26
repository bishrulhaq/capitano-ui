// The dot charts without a framework: every number, label and dot position is
// worked out here and returned as a small tree of plain objects. React, Vue
// and the DOM renderer (used by Svelte) only turn that tree into elements, so
// the charts are the same everywhere.
import { cleanStyle } from "./motion.js";

/** One element of a chart: a tag, its attributes, its style and its children. */
export type DotNode = {
  tag: string;
  /** Attribute names as they are written in HTML. */
  attrs?: Record<string, string | undefined>;
  /** Style with camelCase names. Already checked, safe to write. */
  style?: Record<string, string | undefined>;
  children?: (DotNode | string)[];
  /** True on the element that should report pointer moves. */
  hover?: boolean;
};

export type DotReadoutOptions = {
  /** Digits to show. Supports 0 to 9 and : . - / % */
  value?: string | number;
  /** Size of one dot cell in pixels. */
  dot?: number;
  /** Color of the dots, any CSS color. Leave out to follow the theme. */
  color?: string;
};

export type DotAreaOptions = {
  title?: string;
  /** Big number in the corner. Leave empty to hide it. */
  readout?: string;
  unit?: string;
  /** One value per column. Up to 200 are drawn. */
  data?: number[];
  /** Dots per column, 4 to 40. */
  rows?: number;
  min?: number;
  /** Value of a full column. Leave out to use the largest value. */
  max?: number;
  /** Light every dot under the value, not only the top one. */
  fill?: boolean;
  /** A column at or above `min` takes the color. The highest match wins. */
  levels?: { min: number; color: string }[];
  /** Labels down the left side, top to bottom. */
  yLabels?: string[];
  xLabels?: string[];
};

export type DotBarsOptions = {
  title?: string;
  readout?: string;
  unit?: string;
  /** One value per bar. */
  data?: number[];
  /** Dots per bar, 4 to 40. */
  rows?: number;
  /** Value of an empty bar. */
  min?: number;
  /** Value of a full bar. */
  max?: number;
  /** Dots across one bar, 1 to 6. */
  barWidth?: number;
  /** Empty columns between bars, 0 to 4. */
  gap?: number;
  /** Dashed line. Leave out for the average, or pass null to hide it. */
  target?: number | null;
  targetLabel?: string;
  yLabels?: string[];
  xLabels?: string[];
};

export type DotGaugeOptions = {
  title?: string;
  /** Small text in the top corner. */
  note?: string;
  value?: number;
  min?: number;
  max?: number;
  unit?: string;
  /** Line under the number. */
  caption?: string;
  /** Dots along the arc, 12 to 120. */
  dots?: number;
  /** Arc length in degrees, 90 to 340. */
  sweep?: number;
};

export type DotRadialOptions = {
  title?: string;
  readout?: string;
  unit?: string;
  /** One value per spoke. Up to 120 are drawn. */
  data?: number[];
  /** Dots along each spoke, 3 to 24. */
  rings?: number;
  /** Where the first spoke starts, degrees clockwise from the top. */
  start?: number;
  /** Angle covered by all the spokes, 40 to 360. */
  sweep?: number;
  /** Empty middle, as a fraction of the radius, 0 to 0.8. */
  inner?: number;
  /** Value of a full spoke. Leave out to use the largest value. */
  max?: number;
  /** Labels around the edge. */
  labels?: string[];
};

export type DotChartOptions = {
  readout: DotReadoutOptions;
  area: DotAreaOptions;
  bars: DotBarsOptions;
  gauge: DotGaugeOptions;
  radial: DotRadialOptions;
};
export type DotChartKind = keyof DotChartOptions;

/** A chart ready to draw. */
export type DotChart = {
  /** Tag of the outer element. */
  tag: "span" | "div";
  /** Class names of the outer element. */
  base: string;
  /** Attributes of the outer element. */
  attrs: Record<string, string | undefined>;
  /** Style of the outer element. Already checked. */
  vars: Record<string, string | undefined>;
  /** True when the outer element is a panel. */
  panel: boolean;
  /** What goes inside. `hot` is the value under the pointer, or null. */
  render(hot: number | null): DotNode[];
  /** Which value is under the pointer, or null. */
  hit(
    box: { left: number; top: number; width: number; height: number },
    x: number,
    y: number,
  ): number | null;
};

// Limits keep a bad option (a huge array, NaN, a giant number) from freezing the page.
const dotClamp = (v: number, lo: number, hi: number) =>
  Math.min(hi, Math.max(lo, Number.isFinite(v) ? v : lo));
const dotInt = (v: number, lo: number, hi: number) =>
  Math.round(dotClamp(v, lo, hi));
const dotSeries = (list: number[], cap: number) =>
  (Array.isArray(list) ? list : [])
    .slice(0, cap)
    .map((v) => (Number.isFinite(v) ? v : 0));
// A number that can be used, or the fallback when it is missing, NaN or endless.
const dotNum = (v: unknown, fallback: number) =>
  typeof v === "number" && Number.isFinite(v) ? v : fallback;
const dotShow = (v: number) => String(Math.round(v * 100) / 100);
const dotWords = (list: unknown, cap: number) =>
  (Array.isArray(list) ? list : []).slice(0, cap).map((t) => String(t));
const dotOn = (on: boolean) => (on ? "true" : undefined);

// A 5 by 7 dot font. Each word is one row, 1 is a lit dot.
const dotFont: Record<string, string> = {
  "0": "01110 10001 10011 10101 11001 10001 01110",
  "1": "00100 01100 00100 00100 00100 00100 01110",
  "2": "01110 10001 00001 00010 00100 01000 11111",
  "3": "11110 00001 00001 01110 00001 00001 11110",
  "4": "00010 00110 01010 10010 11111 00010 00010",
  "5": "11111 10000 11110 00001 00001 10001 01110",
  "6": "00110 01000 10000 11110 10001 10001 01110",
  "7": "11111 00001 00010 00100 01000 01000 01000",
  "8": "01110 10001 10001 01110 10001 10001 01110",
  "9": "01110 10001 10001 01111 00001 00010 01100",
  ":": "0 0 1 0 1 0 0",
  ".": "0 0 0 0 0 0 1",
  "-": "000 000 000 111 000 000 000",
  "/": "00001 00010 00010 00100 01000 01000 10000",
  "%": "11001 11010 00010 00100 01000 01011 10011",
  " ": "000 000 000 000 000 000 000",
};

const dotEl = (
  tag: string,
  attrs?: Record<string, string | undefined>,
  children?: (DotNode | string)[],
  style?: Record<string, string | undefined>,
): DotNode => ({
  tag,
  attrs,
  children,
  // Every style value is checked here, so no renderer can forget to.
  style: style && cleanStyle(style),
});

// The digits as dots: the text for screen readers and the drawing.
function dotDigits(value: string | number, dot: number) {
  const text = String(value).slice(0, 12);
  const circles: DotNode[] = [];
  let at = 0;
  for (const ch of text) {
    const rows = (dotFont[ch] ?? dotFont[" "]).split(" ");
    rows.forEach((row, y) =>
      [...row].forEach((c, i) =>
        circles.push(
          dotEl("circle", {
            cx: String(at + i + 0.5),
            cy: String(y + 0.5),
            r: "0.38",
            "data-on": dotOn(c === "1"),
          }),
        ),
      ),
    );
    at += rows[0].length + 1;
  }
  const wide = Math.max(1, at - 1);
  const size = dotClamp(dot, 1, 16);
  return {
    text,
    svg: dotEl(
      "svg",
      { viewBox: "0 0 " + wide + " 7", "aria-hidden": "true" },
      circles,
      { width: wide * size + "px", height: 7 * size + "px" },
    ),
  };
}

function dotReadoutNode(value: string | number, dot: number): DotNode {
  const { text, svg } = dotDigits(value, dot);
  return dotEl(
    "span",
    { class: "cu-dotread", role: "img", "aria-label": text },
    [svg],
  );
}

function dotHead(
  title: string,
  readout?: string,
  unit?: string,
  note?: string,
): DotNode {
  const side =
    note !== undefined
      ? [dotEl("small", undefined, [note])]
      : readout
        ? [
            dotEl("span", { class: "cu-dots-val" }, [
              dotReadoutNode(readout, 2.6),
              ...(unit ? [dotEl("small", undefined, [unit])] : []),
            ]),
          ]
        : [];
  return dotEl("div", { class: "cu-dots-head" }, [
    dotEl("span", undefined, [dotEl("i", { "aria-hidden": "true" }), title]),
    ...side,
  ]);
}

// One grid of dots, a column of dots per value. Bars are columns that are
// several dots wide with a gap between them.
function dotPlot(p: {
  values: number[];
  rows: number;
  min: number;
  max: number;
  width?: number;
  gap?: number;
  fill?: boolean;
  colors?: (string | undefined)[];
  target?: number;
  targetLabel?: string;
  yLabels: string[];
  xLabels: string[];
  label: string;
}) {
  const { values, rows, min, max, colors, target, targetLabel } = p;
  const width = p.width ?? 1;
  const gap = p.gap ?? 0;
  const fill = p.fill ?? true;
  const step = width + gap;
  const n = values.length;
  const cols = Math.max(1, n * step - gap);
  const span = max - min || 1;
  const lit = values.map((v) =>
    Math.round(dotClamp((v - min) / span, 0, 1) * rows),
  );
  const shownY = p.yLabels.slice(0, 8);
  const ty =
    target === undefined
      ? undefined
      : rows - dotClamp((target - min) / span, 0, 1) * rows;
  const longest = Math.max(0, ...shownY.map((t) => t.length));
  const render = (hot: number | null): DotNode => {
    const columns = values.map((_, d) => {
      const circles: DotNode[] = [];
      for (let c = 0; c < width; c++)
        for (let r = 0; r < rows; r++)
          circles.push(
            dotEl("circle", {
              cx: String(d * step + c + 0.5),
              cy: String(rows - r - 0.5),
              r: "0.3",
              "data-on": dotOn(r < lit[d]),
              "data-top": dotOn(r === lit[d] - 1),
            }),
          );
      return dotEl("g", { "data-hot": dotOn(hot === d) }, circles, {
        color: colors?.[d],
        "--i": String(d * width),
      });
    });
    const svg = dotEl(
      "svg",
      {
        viewBox: "0 0 " + cols + " " + rows,
        role: "img",
        "aria-label": p.label,
      },
      [
        ...columns,
        ...(ty === undefined
          ? []
          : [
              dotEl("line", {
                class: "cu-dots-target",
                x1: "0",
                x2: String(cols),
                y1: String(ty),
                y2: String(ty),
              }),
            ]),
      ],
    );
    svg.hover = true;
    return dotEl(
      "div",
      {
        class: "cu-dots-plot",
        "data-target": ty === undefined ? undefined : "",
      },
      [
        ...(shownY.length
          ? [
              dotEl(
                "div",
                { class: "cu-dots-y", "aria-hidden": "true" },
                shownY.map((t, k) =>
                  dotEl("span", undefined, [t], {
                    top:
                      ((Math.round(
                        (k * (rows - 1)) / Math.max(1, shownY.length - 1),
                      ) +
                        0.5) /
                        rows) *
                        100 +
                      "%",
                  }),
                ),
              ),
            ]
          : []),
        dotEl(
          "div",
          { class: "cu-dots-area", "data-fill": dotOn(fill) },
          [
            svg,
            ...(ty !== undefined && targetLabel
              ? [
                  dotEl("span", { class: "cu-dots-tag" }, [targetLabel], {
                    top: (ty / rows) * 100 + "%",
                  }),
                ]
              : []),
            ...(hot !== null && hot < n
              ? [
                  dotEl(
                    "output",
                    { class: "cu-dots-tip" },
                    [dotShow(values[hot])],
                    {
                      left: ((hot * step + width / 2) / cols) * 100 + "%",
                    },
                  ),
                ]
              : []),
          ],
          shownY.length ? undefined : { gridColumn: "1" },
        ),
        ...(p.xLabels.length
          ? [
              dotEl(
                "div",
                { class: "cu-dots-x", "aria-hidden": "true" },
                p.xLabels.slice(0, 8).map((t) => dotEl("span", undefined, [t])),
              ),
            ]
          : []),
      ],
      shownY.length
        ? { "--ylab": longest * 0.6 + 0.3 + "em" }
        : { gridTemplateColumns: "minmax(0, 1fr)" },
    );
  };
  const hit: DotChart["hit"] = (box, x) =>
    n
      ? dotInt(
          Math.floor((((x - box.left) / (box.width || 1)) * cols) / step),
          0,
          n - 1,
        )
      : null;
  return { render, hit };
}

// Angle in degrees, 0 is straight up, turning clockwise.
const dotAt = (deg: number, radius: number): [number, number] => [
  +(50 + radius * Math.sin((deg * Math.PI) / 180)).toFixed(3),
  +(50 - radius * Math.cos((deg * Math.PI) / 180)).toFixed(3),
];

const dotSleep = [
  10, 9, 6, 4, 3, 2, 2, 3, 2, 1, 1, 1, 1, 2, 1, 1, 2, 3, 5, 6, 5, 4, 3, 2, 2, 3,
  2, 1, 1, 1, 1, 2, 2, 3, 5, 5, 4, 3, 2, 2, 3, 4, 5, 6, 7, 8, 9, 10,
];
const dotNoise = [
  31, 28, 24, 29, 25, 22, 20, 31, 26, 30, 24, 29, 33, 24, 31, 27, 34, 29, 38,
  21, 30, 34, 26, 32,
];
const dotNights = [
  0.1, 0.1, 0.2, 0.4, 0.7, 0.9, 1, 0.8, 0.5, 0.3, 0.2, 0.2, 0.2, 0.3, 0.4, 0.5,
  0.6, 0.7, 0.9, 0.8, 0.6, 0.4, 0.3, 0.2,
];

const dotNone: Pick<DotChart, "hit"> = { hit: () => null };

function dotReadoutChart({
  value = "7:21",
  dot = 3,
  color,
}: DotReadoutOptions): DotChart {
  const { text, svg } = dotDigits(value, dot);
  return {
    tag: "span",
    base: "cu-dotread",
    panel: false,
    attrs: { role: "img", "aria-label": text },
    vars: cleanStyle(color ? { color } : {}),
    render: () => [svg],
    ...dotNone,
  };
}

function dotAreaChart({
  title = "Sleep stages · 7d avg",
  readout = "7:21",
  unit = "hours",
  data = dotSleep,
  rows = 14,
  min = 0,
  max,
  fill = true,
  levels = [
    { min: 8, color: "#ff9a52" },
    { min: 5, color: "#93a8ff" },
  ],
  yLabels = ["Awake", "REM", "Light", "Deep"],
  xLabels = ["22:40", "00:50", "03:00", "05:10", "07:10"],
}: DotAreaOptions): DotChart {
  const values = dotSeries(data, 200);
  const low = dotNum(min, 0);
  const top = dotNum(max, Math.max(1, ...values));
  const colors = values.map(
    (v) =>
      [...(Array.isArray(levels) ? levels : [])]
        .filter((l) => v >= l.min)
        .sort((a, b) => b.min - a.min)[0]?.color,
  );
  const plot = dotPlot({
    values,
    rows: dotInt(rows, 4, 40),
    min: low,
    max: top,
    fill,
    colors,
    yLabels: dotWords(yLabels, 8),
    xLabels: dotWords(xLabels, 8),
    label:
      title +
      ". " +
      values.length +
      " values" +
      (values.length
        ? ", from " +
          dotShow(Math.min(...values)) +
          " to " +
          dotShow(Math.max(...values))
        : ""),
  });
  return {
    tag: "div",
    base: "cu-dots cu-dotarea",
    panel: true,
    attrs: {},
    vars: {},
    render: (hot) => [dotHead(title, readout, unit), plot.render(hot)],
    hit: plot.hit,
  };
}

function dotBarsChart({
  title = "Noise · per hour",
  readout = "30",
  unit = "dB",
  data = dotNoise,
  rows = 12,
  min = 15,
  max = 40,
  barWidth = 2,
  gap = 1,
  target,
  targetLabel = "avg",
  yLabels = ["40", "30", "20"],
  xLabels = [],
}: DotBarsOptions): DotChart {
  const bw = dotInt(barWidth, 1, 6);
  const gp = dotInt(gap, 0, 4);
  const values = dotSeries(data, Math.floor(240 / (bw + gp)));
  const line =
    target === null
      ? undefined
      : typeof target === "number" && Number.isFinite(target)
        ? target
        : values.length
          ? values.reduce((a, b) => a + b, 0) / values.length
          : undefined;
  const plot = dotPlot({
    values,
    rows: dotInt(rows, 4, 40),
    min: dotNum(min, 15),
    max: dotNum(max, 40),
    width: bw,
    gap: gp,
    target: line,
    targetLabel,
    yLabels: dotWords(yLabels, 8),
    xLabels: dotWords(xLabels, 8),
    label: title + ". " + values.length + " bars",
  });
  return {
    tag: "div",
    base: "cu-dots cu-dotbars",
    panel: true,
    attrs: {},
    vars: {},
    render: (hot) => [dotHead(title, readout, unit), plot.render(hot)],
    hit: plot.hit,
  };
}

function dotGaugeChart({
  title = "Recovery",
  note = "ready to train",
  value = 81,
  min = 0,
  max = 100,
  unit = "%",
  caption = "HRV balanced · HR 52",
  dots = 56,
  sweep = 270,
}: DotGaugeOptions): DotChart {
  const n = dotInt(dots, 12, 120);
  const arc = dotClamp(sweep, 90, 340);
  const low = dotNum(min, 0);
  const high = dotNum(max, 100);
  const now = dotNum(value, low);
  const frac = dotClamp((now - low) / (high - low || 1), 0, 1);
  const headAt = Math.round(frac * (n - 1));
  const from = -arc / 2;
  const R = 41;
  const ends = [
    { t: dotShow(low), at: dotAt(from, R), dy: 10 },
    { t: dotShow((low + high) / 2), at: dotAt(0, R), dy: -7 },
    { t: dotShow(high), at: dotAt(-from, R), dy: 10 },
  ];
  const circles: DotNode[] = [];
  for (let i = 0; i < n; i++) {
    const t = i / (n - 1);
    const [x, y] = dotAt(from + t * arc, R);
    const on = i <= headAt && frac > 0;
    circles.push(
      dotEl(
        "circle",
        {
          cx: String(x),
          cy: String(y),
          r: String((0.5 + t * 1.2) * (i === headAt && on ? 1.9 : 1)),
          "data-on": dotOn(on),
          "data-head": dotOn(i === headAt && on),
        },
        undefined,
        { "--i": String(i) },
      ),
    );
  }
  const body = [
    dotHead(title, undefined, undefined, note),
    dotEl("div", { class: "cu-gauge-dial" }, [
      dotEl(
        "svg",
        {
          viewBox: "0 0 100 100",
          role: "img",
          "aria-label": title + ": " + dotShow(now) + unit,
        },
        circles,
      ),
      ...ends.map((e) =>
        dotEl("span", { class: "cu-dial-tick", "aria-hidden": "true" }, [e.t], {
          left: e.at[0] + "%",
          top: e.at[1] + e.dy + "%",
        }),
      ),
      dotEl("div", { class: "cu-gauge-mid" }, [
        dotEl("span", undefined, [
          dotReadoutNode(dotShow(now), 5),
          dotEl("small", undefined, [unit]),
        ]),
        ...(caption ? [dotEl("p", undefined, [caption])] : []),
      ]),
    ]),
  ];
  return {
    tag: "div",
    base: "cu-dots cu-gauge",
    panel: true,
    attrs: {},
    vars: {},
    render: () => body,
    ...dotNone,
  };
}

function dotRadialChart({
  title = "Bedtime · 14 nights",
  readout = "23:05",
  unit = "",
  data = dotNights,
  rings = 10,
  start = 0,
  sweep = 360,
  inner = 0.3,
  max,
  labels = ["00", "06", "12", "18"],
}: DotRadialOptions): DotChart {
  const values = dotSeries(data, 120);
  const n = values.length;
  const ring = dotInt(rings, 3, 24);
  const span = dotClamp(sweep, 40, 360);
  const hole = dotClamp(inner, 0, 0.8);
  const from = Number.isFinite(start) ? start : 0;
  const top = dotNum(max, Math.max(1, ...values)) || 1;
  const R = 40;
  const spoke = (j: number) => from + ((j + 0.5) / n) * span;
  const tips = dotWords(labels, 12);
  const gapDeg =
    span >= 360 ? span / tips.length : span / Math.max(1, tips.length - 1);
  const render = (hot: number | null) => [
    dotHead(title, readout, unit),
    dotEl("div", { class: "cu-radial-dial" }, [
      Object.assign(
        dotEl(
          "svg",
          {
            viewBox: "0 0 100 100",
            role: "img",
            "aria-label": title + ". " + n + " values",
          },
          values.map((v, j) => {
            const filled = Math.round(dotClamp(v / top, 0, 1) * ring);
            const circles: DotNode[] = [];
            for (let k = 0; k < ring; k++) {
              const rad = R * (hole + ((1 - hole) * k) / (ring - 1));
              const [x, y] = dotAt(spoke(j), rad);
              const arc = ((2 * Math.PI * rad * span) / 360 / n) * 0.34;
              const rr = dotClamp(
                Math.min(arc, (R * (1 - hole)) / (ring - 1) / 2.6),
                0.3,
                1.4,
              );
              circles.push(
                dotEl("circle", {
                  cx: String(x),
                  cy: String(y),
                  r: String(rr),
                  "data-on": dotOn(k < filled),
                  "data-top": dotOn(k === filled - 1),
                }),
              );
            }
            return dotEl("g", { "data-hot": dotOn(hot === j) }, circles, {
              "--i": String(j),
            });
          }),
        ),
        { hover: true },
      ),
      ...tips.map((t, k) => {
        const [x, y] = dotAt(from + k * gapDeg, 47);
        return dotEl(
          "span",
          { class: "cu-dial-tick", "aria-hidden": "true" },
          [t],
          { left: x + "%", top: y + "%" },
        );
      }),
      ...(hot !== null && hot < n
        ? [
            dotEl("output", { class: "cu-dots-tip" }, [dotShow(values[hot])], {
              left: dotAt(spoke(hot), R + 3)[0] + "%",
              top: dotAt(spoke(hot), R + 3)[1] + "%",
            }),
          ]
        : []),
    ]),
  ];
  const hit: DotChart["hit"] = (box, x, y) => {
    const dx = x - (box.left + box.width / 2);
    const dy = y - (box.top + box.height / 2);
    const deg = ((Math.atan2(dx, -dy) * 180) / Math.PI + 360) % 360;
    const rel = (((deg - from) % 360) + 360) % 360;
    return rel <= span && n
      ? Math.min(n - 1, Math.floor((rel / span) * n))
      : null;
  };
  return {
    tag: "div",
    base: "cu-dots cu-radial",
    panel: true,
    attrs: {},
    vars: {},
    render,
    hit,
  };
}

/**
 * Works out one dot chart. The result says what the outer element is and
 * draws the inside as a tree of plain objects.
 */
export function dotChart<K extends DotChartKind>(
  kind: K,
  options: DotChartOptions[K] = {},
): DotChart {
  const o = (options ?? {}) as never;
  return kind === "area"
    ? dotAreaChart(o)
    : kind === "bars"
      ? dotBarsChart(o)
      : kind === "gauge"
        ? dotGaugeChart(o)
        : kind === "radial"
          ? dotRadialChart(o)
          : dotReadoutChart(o);
}
