// Squares on a grid that gather into a pattern, drift slowly and swell under
// the pointer. Drawn on a canvas behind the content. No framework in here: the
// Mosaic component and html.js share it.

export type MosaicPattern =
  | "rings"
  | "scatter"
  | "stream"
  | "skyline"
  | "burst"
  | "terrain"
  | "stairs"
  | "dusk"
  | "none";
export type MosaicOptions = {
  pattern?: MosaicPattern;
  /** Draws one column for each number in place of a pattern. */
  values?: number[];
  /** Size of a square in pixels, 6 to 24. Default 10. */
  cell?: number;
  /** How strong the squares are, 0.1 to 1. Default 0.6. */
  strength?: number;
  /** Hold still. */
  paused?: boolean;
};
export type MosaicHandle = {
  update: (options: MosaicOptions) => void;
  destroy: () => void;
};

const { abs, atan2, hypot, max, min, sin } = Math;
const swell = (n: number) => 0.5 + 0.5 * sin(n);
const grain = (x: number, y: number) => {
  const n = sin(x * 127.1 + y * 311.7) * 43758.5453;
  return n - Math.floor(n);
};
// A Bayer matrix turns a strength into squares that are on or off.
const bayer = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];

type Draw = (x: number, y: number, i: number, j: number, t: number) => number;
// The strength of a square from 0 to 1. x and y run from -1 to 1, i and j
// count squares, and t is seconds.
const patterns: Record<MosaicPattern, Draw> = {
  rings: (x, y, _i, _j, t) =>
    swell(hypot(x * 1.8, y) * 17 - t * 0.9) * (hypot(x, y) - 0.5),
  scatter: (x, y, i, j, t) =>
    (grain(i, j) > 0.72 ? 0.7 + 0.3 * sin(t + grain(j, i) * 6.3) : 0.2) *
    (0.5 + x * y * 0.7),
  stream: (x, y, _i, _j, t) =>
    swell(x * 5 - t * 0.5 + sin(y * 4 + x * 3) * 2.4) * (0.25 + abs(x) * 0.7),
  skyline: (_x, y, i, _j, t) =>
    y > 1 - grain(i >> 1, 7) * (1.6 + 0.14 * sin(t * 0.8 + i))
      ? 0.35 + y * 0.45
      : 0,
  burst: (x, y, _i, _j, t) =>
    swell(atan2(y + 0.1, x * 1.8) * 18 + t * 0.6) * (hypot(x, y) - 0.2),
  terrain: (x, y, _i, _j, t) =>
    0.25 +
    0.75 *
      swell(sin(x * 3.1 + 1 + t * 0.12) * 2.6 + sin(y * 2.7) * 2.4 + x * 2),
  stairs: (x, _y, i, j, t) =>
    (((i >> 2) + (j >> 2) + Math.floor(t * 0.4)) % 3 ? 0.12 : 0.62) *
    (0.4 + abs(x) * 0.7),
  dusk: (x, y, _i, _j, t) =>
    max(0, y * 0.75 + 0.05 + 0.06 * sin(x * 4 + t * 0.7)),
  // Only the dots of the ground.
  none: () => 0,
};
export const mosaicPatterns = Object.keys(patterns) as MosaicPattern[];

/** The strength of a square when columns stand for numbers. */
function column(values: number[], x: number, y: number, t: number) {
  const place = ((x + 1) / 2) * values.length;
  const value = values[min(values.length - 1, Math.floor(place))];
  const top = 1 - (value * 0.86 + 0.02 * sin(t + place * 2)) * 2;
  // A thin space between columns.
  return value > 0 && y > top && abs((place % 1) - 0.5) < 0.4
    ? 0.5 + 0.45 * ((y - top) / 2)
    : 0;
}

/** Draws a mosaic in canvas, which takes its size and colors from CSS. */
export function mountMosaic(
  canvas: HTMLCanvasElement,
  first: MosaicOptions = {},
): MosaicHandle {
  const pen = canvas.getContext("2d");
  const area = canvas.parentElement ?? canvas;
  const calm = matchMedia("(prefers-reduced-motion: reduce)");
  let options: Required<Omit<MosaicOptions, "values">> & { values: number[] };
  let seen = true;
  let frame = 0;
  let last = 0;
  let born = 0;
  let clock = 0;
  let power = 0;
  const pointer = { x: 0, y: 0, pull: 0, goal: 0 };

  const read = (next: MosaicOptions) => {
    const number = (value: unknown, low: number, high: number, or: number) =>
      typeof value === "number" && Number.isFinite(value)
        ? min(high, max(low, value))
        : or;
    const values = (Array.isArray(next.values) ? next.values : [])
      .slice(0, 100)
      .map((value) => number(value, 0, 1e12, 0));
    const most = max(1e-9, ...values);
    options = {
      pattern: mosaicPatterns.includes(next.pattern!) ? next.pattern! : "dusk",
      values: values.map((value) => value / most),
      cell: number(next.cell, 6, 24, 10),
      strength: number(next.strength, 0.1, 1, 0.6),
      paused: !!next.paused,
    };
  };
  const still = () => calm.matches || options.paused;

  function paint(now: number) {
    const width = canvas.clientWidth;
    const height = canvas.clientHeight;
    if (!pen || !width || !height) return;
    const scale = min(2, max(1, devicePixelRatio));
    if (
      canvas.width !== Math.round(width * scale) ||
      canvas.height !== Math.round(height * scale)
    ) {
      canvas.width = Math.round(width * scale);
      canvas.height = Math.round(height * scale);
    }
    const t = clock / 1000;
    born ||= now;
    const age = calm.matches ? Infinity : now - born;
    pointer.pull += (pointer.goal - pointer.pull) * 0.14;
    const { cell, values } = options;
    const css = getComputedStyle(canvas);
    // The styles have the last word, so a state of the page can change it.
    const wish = parseFloat(css.getPropertyValue("--cu-mosaic-strength"));
    const goal = Number.isFinite(wish)
      ? min(1, max(0, wish))
      : options.strength;
    power = still() || !power ? goal : power + (goal - power) * 0.2;
    const bare = options.pattern === "none" && !values.length;
    const draw = patterns[options.pattern];
    pen.setTransform(scale, 0, 0, scale, 0, 0);
    pen.globalCompositeOperation = "source-over";
    pen.clearRect(0, 0, width, height);
    if (bare) return;
    pen.fillStyle = "#000";
    for (let j = 0; j * cell < height; j++)
      for (let i = 0; i * cell < width; i++) {
        const x = ((i + 0.5) * cell * 2) / width - 1;
        const y = ((j + 0.5) * cell * 2) / height - 1;
        let value = values.length
          ? column(values, x, y, t)
          : draw(x, y, i, j, t);
        if (pointer.pull > 0.01) {
          const far = hypot(
            (i + 0.5) * cell - pointer.x,
            (j + 0.5) * cell - pointer.y,
          );
          if (far < 110) value += (1 - far / 110) * 0.55 * pointer.pull;
        }
        // How far it is over the threshold, so squares grow and do not blink.
        const over = min(
          1,
          (value - (bayer[(j % 4) * 4 + (i % 4)] + 0.5) / 16) * 9,
        );
        const arrive = min(1, (age - (x + 1) * 260 - grain(i, j) * 420) / 320);
        if (over <= 0 || arrive <= 0) continue;
        const size = cell * (0.5 + 0.36 * min(1, value)) * over * arrive;
        const gap = (cell - size) / 2;
        pen.globalAlpha = power * (0.55 + 0.45 * grain(j, i)) * arrive;
        pen.fillRect(i * cell + gap, j * cell + gap, size, size);
      }
    // The two colors come from CSS, so a theme or a mode changes them.
    const blend = pen.createLinearGradient(0, 0, width, height);
    blend.addColorStop(0, css.color);
    blend.addColorStop(1, css.borderTopColor);
    pen.globalAlpha = 1;
    pen.globalCompositeOperation = "source-in";
    pen.fillStyle = blend;
    pen.fillRect(0, 0, width, height);
  }
  function loop(now: number) {
    frame = 0;
    if (!seen || document.hidden) return;
    const passed = now - last;
    // Twenty pictures a second are enough for a slow drift.
    if (passed >= 50) {
      if (!still() && last) clock += min(passed, 200);
      last = now;
      paint(now);
      // A still one goes on only until its squares have arrived.
      if (still() && !pointer.goal && pointer.pull < 0.01)
        if (calm.matches || now - born > 1400) return;
    }
    frame = requestAnimationFrame(loop);
  }
  const wake = () => {
    frame ||= requestAnimationFrame(loop);
  };
  const move = (event: PointerEvent) => {
    if (event.pointerType === "touch" || calm.matches) return;
    const box = canvas.getBoundingClientRect();
    pointer.x = event.clientX - box.left;
    pointer.y = event.clientY - box.top;
    pointer.goal = 1;
    wake();
  };
  const leave = () => {
    pointer.goal = 0;
    wake();
  };
  const watch = new IntersectionObserver((entries) => {
    // A slow page gets several reports at once. The last one is true now.
    const entry = entries[entries.length - 1];
    seen = entry.isIntersecting;
    wake();
  });
  const sizes = new ResizeObserver(wake);
  // A change of theme repaints one that stands still.
  const looks = new MutationObserver(wake);

  read(first);
  watch.observe(canvas);
  sizes.observe(canvas);
  looks.observe(document.documentElement, {
    attributes: true,
    attributeFilter: ["class", "style", "data-cap-mode", "data-cap-theme"],
  });
  // Its own state as well, such as busy or a file that is held over it, and
  // that of everything around it, as the styles can read a state from there.
  for (
    let part: Element | null = area;
    part && part !== document.documentElement;
    part = part.parentElement
  )
    looks.observe(part, { attributes: true });
  area.addEventListener("pointermove", move, { passive: true });
  area.addEventListener("pointerleave", leave);
  document.addEventListener("visibilitychange", wake);
  calm.addEventListener("change", wake);
  wake();
  return {
    update(next) {
      read(next);
      wake();
    },
    destroy() {
      cancelAnimationFrame(frame);
      watch.disconnect();
      sizes.disconnect();
      looks.disconnect();
      area.removeEventListener("pointermove", move);
      area.removeEventListener("pointerleave", leave);
      document.removeEventListener("visibilitychange", wake);
      calm.removeEventListener("change", wake);
    },
  };
}
