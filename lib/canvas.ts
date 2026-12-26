// The canvas drawings without any framework. React, Vue and Svelte each wrap
// these few functions, so a scene is written once and looks the same in all
// of them. Use them directly from plain JavaScript too:
//
//   import { mountScene } from "capitano-ui/core";
//   const scene = mountScene(canvas, "knot", { color: "#6dfce4" });
//   scene.update({ paused: true });
//   scene.destroy();

/** What a mounted drawing gives back. */
export type CanvasHandle = {
  /** Replace the options. Anything left out goes back to its default. */
  update(options?: object): void;
  /** Stop drawing and remove every listener. */
  destroy(): void;
};

export type InkOptions = {
  /** Any CSS color. */
  color?: string;
  /** How far the pointer bends the drawing. 1 is the default. */
  reach?: number;
  /** Animation rate. 2 is twice as fast. */
  speed?: number;
  /** Detail level, 0.4 to 2. */
  density?: number;
  /** Hold the current frame. */
  paused?: boolean;
};

export type FieldOptions = {
  /** A sphere of dots (true) or a wide wave of dots (false). */
  orb?: boolean;
  /** Any CSS color. */
  color?: string;
  reach?: number;
  dotSize?: number;
  amplitude?: number;
  speed?: number;
};

// Options can come from anywhere, so numbers are checked and kept in range.
// A color only ever reaches canvas fillStyle, which ignores what it cannot
// read, so it is never written into the page.
const inkNum = (value: unknown, min: number, max: number, fallback: number) =>
  typeof value === "number" && Number.isFinite(value)
    ? Math.min(max, Math.max(min, value))
    : fallback;
const inkColor = (value: unknown, fallback: string) =>
  typeof value === "string" && value.length > 0 && value.length < 80
    ? value
    : fallback;
const noHandle: CanvasHandle = { update() {}, destroy() {} };

/**
 * Runs one drawing on a canvas: sizes it, follows the pointer, pauses when
 * it is off screen or the tab is hidden, and holds still when the visitor
 * asks for less motion.
 */
export function mountInk(
  canvas: HTMLCanvasElement,
  paint: (frame: InkFrame) => void,
  options: InkOptions = {},
): CanvasHandle {
  const found = canvas.getContext("2d");
  if (!found || typeof matchMedia === "undefined") return noHandle;
  const ctx: CanvasRenderingContext2D = found;
  const motion = matchMedia("(prefers-reduced-motion: reduce)");
  let o = options ?? {},
    elapsed = 0,
    visible = false,
    request = 0,
    last = 0,
    x = 0,
    y = 0,
    tx = 0,
    ty = 0;
  function start() {
    cancelAnimationFrame(request);
    if (!visible || document.hidden) return;
    const miniature = canvas.closest("[inert]") !== null;
    const scale = miniature
      ? 0.5
      : Math.min(2, Math.max(1, window.devicePixelRatio));
    canvas.width = 540 * scale;
    canvas.height = 360 * scale;
    const animate = !miniature && !motion.matches && !o.paused;
    const speed = inkNum(o.speed, 0, 10, 1),
      reach = inkNum(o.reach, -5, 5, 1),
      density = inkNum(o.density, 0.4, 2, 1),
      color = inkColor(o.color, "#ffffff");
    last = 0;
    const draw = (now: number) => {
      if (animate) request = requestAnimationFrame(draw);
      if (last && now - last < 32) return;
      if (last) elapsed += (Math.min(64, now - last) / 1000) * speed;
      last = now;
      x += (tx - x) * 0.085;
      y += (ty - y) * 0.085;
      ctx.save();
      ctx.setTransform(scale, 0, 0, scale, 270 * scale, 180 * scale);
      ctx.clearRect(-270, -180, 540, 360);
      paint({ ctx, t: elapsed, x: x * reach, y: y * reach, color, density });
      ctx.restore();
    };
    draw(performance.now());
  }
  const observer = new IntersectionObserver((entries) => {
    const entry = entries[entries.length - 1];
    visible = entry.isIntersecting;
    start();
  });
  observer.observe(canvas);
  document.addEventListener("visibilitychange", start);
  motion.addEventListener("change", start);
  canvas.onpointermove = (e) => {
    const r = canvas.getBoundingClientRect();
    tx = ((e.clientX - r.left) * 2) / r.width - 1;
    ty = ((e.clientY - r.top) * 2) / r.height - 1;
  };
  canvas.onpointerleave = () => {
    tx = ty = 0;
  };
  return {
    update(next?: InkOptions) {
      o = next ?? {};
      start();
    },
    destroy() {
      cancelAnimationFrame(request);
      observer.disconnect();
      document.removeEventListener("visibilitychange", start);
      motion.removeEventListener("change", start);
      canvas.onpointermove = canvas.onpointerleave = null;
    },
  };
}

/** Runs the dot sphere or the dot wave on a canvas. */
export function mountField(
  canvas: HTMLCanvasElement,
  options: FieldOptions = {},
): CanvasHandle {
  const found = canvas.getContext("2d");
  if (!found || typeof matchMedia === "undefined") return noHandle;
  const ctx: CanvasRenderingContext2D = found;
  const motion = matchMedia("(prefers-reduced-motion: reduce)");
  let o = options ?? {},
    id = 0,
    visible = false,
    last = -100,
    x = 0,
    y = 0,
    tx = 0,
    ty = 0;
  function size() {
    const width = o.orb ? 480 : 1480;
    if (canvas.width !== width || canvas.height !== 480) {
      canvas.width = width;
      canvas.height = 480;
    }
    ctx.setTransform(2, 0, 0, 2, 0, 0);
  }
  function draw(now: number) {
    if (!visible) return;
    if (!motion.matches && !canvas.closest("[inert]"))
      id = requestAnimationFrame(draw);
    if (now - last < 32 && !motion.matches) return;
    last = now;
    const orb = !!o.orb,
      speed = inkNum(o.speed, 0, 10, 1),
      reach = inkNum(o.reach, -5, 5, 1),
      dotSize = inkNum(o.dotSize, 0, 6, 1),
      amplitude = inkNum(o.amplitude, -6, 6, 1);
    const w = orb ? 240 : 740,
      h = 240,
      t = motion.matches ? 0 : now * 0.00045 * speed;
    x += (tx - x) * 0.09;
    y += (ty - y) * 0.09;
    ctx.clearRect(0, 0, w, h);
    ctx.globalAlpha = 1;
    ctx.fillStyle = inkColor(o.color, orb ? "#fafafa" : "#ff6028");
    if (orb) {
      for (let j = -17; j <= 17; j++)
        for (let i = -17; i <= 17; i++) {
          const a = i * 6,
            b = j * 6,
            r = Math.hypot(a, b);
          if (r > 101) continue;
          const z = Math.sqrt(101 ** 2 - r * r);
          const d = Math.hypot(a - x * 95 * reach, b - y * 95 * reach);
          const dot =
            1.4 +
            0.9 * Math.sin(a * 0.042 + z * 0.06 + t * 3) +
            0.45 * Math.sin(b * 0.1 + t);
          ctx.beginPath();
          ctx.arc(
            120 + a,
            120 + b + Math.sin(a * 0.05 + t * 3) * z * 0.07,
            Math.max(0, dot * dotSize * Math.min(1, d / 35)),
            0,
            7,
          );
          ctx.fill();
        }
    } else {
      for (let j = 0; j < 36; j++) {
        const v = j / 35;
        ctx.globalAlpha = 0.32 + 0.68 * Math.sin(v * 3.14);
        ctx.beginPath();
        for (let i = 0; i < 148; i++) {
          const u = i / 148;
          const a = u * 8.5 - 3.3 + v * 2.6 + 0.27 * Math.sin(t);
          const b =
            117 +
            Math.sin(a) * (29 + v * 44) * amplitude +
            Math.sin(a * 1.9 + v * 2 + t * 0.6) * 14 +
            (v - 0.5) * 56 +
            Math.sin(u * 5 + t) * 10 +
            y * 18 * reach;
          const radius =
            (0.5 + 1.35 * (0.5 + 0.5 * Math.cos(a + v * 4 + t * 0.7))) *
            dotSize;
          ctx.moveTo(i * 5 + radius, b);
          ctx.arc(i * 5, b, radius, 0, 7);
        }
        ctx.fill();
      }
    }
  }
  function restart() {
    cancelAnimationFrame(id);
    last = -100;
    draw(performance.now());
  }
  size();
  const observer = new IntersectionObserver((entries) => {
    const entry = entries[entries.length - 1];
    visible = entry.isIntersecting;
    restart();
  });
  observer.observe(canvas);
  motion.addEventListener("change", restart);
  canvas.onpointermove = (e) => {
    const r = canvas.getBoundingClientRect();
    tx = (2 * (e.clientX - r.left)) / r.width - 1;
    ty = (2 * (e.clientY - r.top)) / r.height - 1;
  };
  canvas.onpointerleave = () => {
    tx = ty = 0;
  };
  return {
    update(next?: FieldOptions) {
      o = next ?? {};
      size();
      restart();
    },
    destroy() {
      observer.disconnect();
      cancelAnimationFrame(id);
      motion.removeEventListener("change", restart);
      canvas.onpointermove = canvas.onpointerleave = null;
    },
  };
}

export type VoiceOptions = {
  /** Draw a moving voice. Off lets the dots sink away. */
  listening?: boolean;
  /** Real input level from 0 to 1. Leave out for a simulated voice. */
  level?: number;
};

// Cheap repeatable noise for the shimmering dots.
const voiceHash = (a: number, b: number, c: number) => {
  const s = Math.sin(a * 127.1 + b * 311.7 + c * 74.7) * 43758.5453;
  return s - Math.floor(s);
};

/**
 * Runs the rainbow dot meter of Voice Dots on a canvas. It fills the size
 * the canvas is given by CSS and holds still when the visitor asks for less
 * motion.
 */
export function mountVoice(
  canvas: HTMLCanvasElement,
  options: VoiceOptions = {},
): CanvasHandle {
  const found = canvas.getContext("2d");
  if (!found || typeof matchMedia === "undefined") return noHandle;
  const ctx: CanvasRenderingContext2D = found;
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const cell = 6;
  let o = options ?? {},
    raf = 0,
    amp = 0,
    visible = false,
    w = 0,
    h = 0;
  const on = () => o.listening !== false;
  const size = () => {
    const r = canvas.getBoundingClientRect();
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    w = Math.max(1, Math.round(r.width));
    h = Math.max(1, Math.round(r.height));
    canvas.width = w * dpr;
    canvas.height = h * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  };
  const draw = (t: number) => {
    ctx.clearRect(0, 0, w, h);
    const cols = Math.floor(w / cell);
    const rows = Math.floor(h / cell);
    for (let c = 0; c < cols; c++) {
      const u = c / Math.max(1, cols - 1);
      const body = Math.exp(
        -(((u - 0.5 - Math.sin(t * 0.9) * 0.1) / 0.3) ** 2),
      );
      const wobble =
        0.55 + 0.45 * Math.sin(u * 17 + t * 5) * Math.sin(u * 7 - t * 3.1);
      const high = amp * rows * body * Math.abs(wobble);
      ctx.fillStyle = "hsl(" + (165 + u * 190) + " 90% 68%)";
      for (let r = 0; r < rows; r++) {
        const jitter = voiceHash(c, r, Math.floor(t * 9)) * 2.2 - 1.1;
        if (r > high + jitter) break;
        ctx.globalAlpha = Math.max(0.15, 1 - (r / Math.max(1, high)) * 0.85);
        ctx.fillRect(c * cell + 1, h - (r + 1) * cell + 1, cell - 2, cell - 2);
      }
    }
    ctx.globalAlpha = 1;
  };
  const frame = (now: number) => {
    raf = 0;
    const t = now / 1000;
    const goal = on()
      ? o.level === undefined
        ? 0.5 + 0.35 * Math.sin(t * 1.7) * Math.sin(t * 0.6)
        : inkNum(o.level, 0, 1, 0)
      : 0;
    amp += (goal - amp) * 0.08;
    draw(t);
    if (visible && (on() || amp > 0.01)) raf = requestAnimationFrame(frame);
  };
  const start = () => {
    if (still) {
      amp = on() ? 0.45 : 0;
      draw(1);
    } else if (!raf && visible) raf = requestAnimationFrame(frame);
  };
  size();
  const watch =
    typeof ResizeObserver === "undefined"
      ? undefined
      : new ResizeObserver(() => {
          size();
          if (!raf) draw(still ? 1 : 0);
        });
  watch?.observe(canvas);
  // Off the screen it stands still.
  const seen = new IntersectionObserver((entries) => {
    const entry = entries[entries.length - 1];
    visible = entry.isIntersecting;
    start();
  });
  seen.observe(canvas);
  start();
  return {
    update(next) {
      o = (next ?? {}) as VoiceOptions;
      start();
    },
    destroy() {
      cancelAnimationFrame(raf);
      watch?.disconnect();
      seen.disconnect();
    },
  };
}

export type InkFrame = {
  ctx: CanvasRenderingContext2D;
  t: number;
  x: number;
  y: number;
  color: string;
  density: number;
};

// Sample a trefoil's centerline and rasterize the nearest tube surface per glyph.
export function drawKnot({ ctx, t, x, y, color }: InkFrame) {
  const w = 108,
    h = 45,
    depth = new Float32Array(w * h).fill(-Infinity),
    light = new Float32Array(w * h);
  const { cos, sin, sqrt } = Math;
  const yaw = 0.4 * sin(t * 0.65) + x * 1.9,
    pitch = 0.33 * cos(t * 0.58) + y * 1.7,
    spin = t * 0.2 - 0.3;
  for (let i = 0; i < 360; i++) {
    const u = (i * Math.PI) / 180;
    const a = 40 * (sin(u) + 2 * sin(2 * u)),
      b = 40 * (cos(u) - 2 * cos(2 * u)),
      c = -48 * sin(3 * u);
    const ax = a * cos(spin) - b * sin(spin),
      ay = a * sin(spin) + b * cos(spin);
    const bx = ax * cos(yaw) - c * sin(yaw),
      bz = c * cos(yaw) + ax * sin(yaw);
    const by = ay * cos(pitch) - bz * sin(pitch),
      z = bz * cos(pitch) + ay * sin(pitch);
    const zoom = 600 / (600 - z),
      radius = 23 * zoom;
    const cx = bx * zoom + x * 16,
      cy = by * zoom + y * 12;
    for (
      let j = Math.max(0, Math.floor((cy - radius + 180) / 8));
      j <= Math.min(h - 1, (cy + radius + 180) / 8);
      j++
    ) {
      for (
        let k = Math.max(0, Math.floor((cx - radius + 270) / 5));
        k <= Math.min(w - 1, (cx + radius + 270) / 5);
        k++
      ) {
        const dx = (k * 5 - 270 - cx) / radius,
          dy = (j * 8 - 180 - cy) / radius;
        const nz = sqrt(1 - dx * dx - dy * dy),
          d = z + radius * nz,
          p = j * w + k;
        if (d > depth[p]) {
          depth[p] = d;
          light[p] = Math.min(
            1,
            Math.max(0, 0.23 + 0.5 * nz - 0.27 * dx - 0.38 * dy + z * 0.002),
          );
        }
      }
    }
  }
  ctx.font = "bold 9px monospace";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  const glyphs = ".:;+xX%#@";
  for (let p = 0; p < w * h; p++) {
    if (!isFinite(depth[p])) continue;
    const f = light[p];
    ctx.globalAlpha = 0.44 + f * 0.56;
    ctx.fillStyle = f > 0.94 ? "#fff" : color;
    ctx.fillText(
      glyphs[Math.floor(f * 8)],
      (p % w) * 5 - 270,
      Math.floor(p / w) * 8 - 180,
    );
  }
}

export function drawTerrain({ ctx, t, x, y, color }: InkFrame) {
  ctx.font = "bold 9px monospace";
  ctx.textAlign = "center";
  const { sin, cos, exp } = Math;
  for (let j = 0; j < 31; j++) {
    const z = j / 30,
      spread = 3.8 + z * 2.4;
    for (let i = -55; i <= 55; i++) {
      const u = i / 14 + x * z * 0.9,
        v = z * 5 + t * 0.36;
      const ridge =
        (sin(u * 1.7 + v) * 0.33 +
          cos(v * 2 - u * 0.7) * 0.27 +
          sin(u * 3.4 - v) * 0.12 +
          0.55) *
        exp(-((z - 0.42) ** 2) * 8);
      const a = i * spread + x * 45 * (z - 0.4),
        b = 5 + z * 125 - ridge * 139 + y * 62 * (z - 0.5);
      ctx.fillStyle = ridge > 0.92 ? "white" : color;
      ctx.globalAlpha =
        Math.min(1, 0.28 + z * 0.55 + ridge * 0.34) *
        Math.max(0, Math.min(1, (266 - Math.abs(a)) / 42));
      ctx.fillText(
        " .:+x/#@"[
          Math.max(1, Math.min(7, Math.floor(ridge * 5 + 2 + sin(u + v))))
        ],
        a,
        b,
      );
    }
  }
}

export function drawBloom({ ctx, t, x, y, color }: InkFrame) {
  const { sin, cos, PI } = Math;
  ctx.fillStyle = color;
  const hex = ctx.fillStyle;
  const [r, g, b] = [1, 3, 5].map(
    (i) => parseInt(hex.slice(i, i + 2), 16) / 255,
  );
  const hue = Number.isFinite(b)
    ? (Math.atan2(1.732 * (g - b), 2 * r - g - b) * 180) / PI
    : 255;
  ctx.globalCompositeOperation = "lighter";
  ctx.translate(x * 28, y * 24);
  for (let n = 0; n < 78; n++) {
    const f = n / 78,
      phase = 2 * PI * f;
    const gradient = ctx.createLinearGradient(-115, -55, 120, 60);
    for (let k = 0; k < 4; k++)
      gradient.addColorStop(
        k / 3,
        "hsla(" +
          (hue + f * 110 + k * 69 + 35 * sin(t * 0.42)) +
          ",100%,62%,.4)",
      );
    ctx.strokeStyle = gradient;
    ctx.lineWidth = 0.78;
    ctx.beginPath();
    for (let j = 0; j <= 160; j++) {
      const a = (j * PI) / 80,
        angle = a + t * 0.24 + phase * 0.12;
      const radius =
        89 +
        20 * cos(phase + t * 0.75) +
        18 * sin(a * 3 + phase + t * 0.9) +
        16 * cos(a * 2 - phase - t * 0.7) +
        13 * sin(a * 5 + t * 0.8 + x * 2);
      const px =
        cos(angle) * radius + 18 * sin(phase + a * 2 + t) + x * 20 * sin(phase);
      const py =
        sin(angle) * radius +
        15 * cos(phase + a * 3 + t * 0.65) +
        y * 22 * cos(phase);
      ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.stroke();
  }
}

// Repeatable pseudo random number from 0 to 1, so a drawing holds still between frames.
export function noise(n: number) {
  const v = Math.sin(n * 127.1) * 43758.5453;
  return v - Math.floor(v);
}

// Hue of any CSS color, for drawings that shift through neighbouring shades.
export function hueOf(ctx: CanvasRenderingContext2D, color: string) {
  ctx.fillStyle = color;
  const hex = String(ctx.fillStyle);
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
  const hue = (Math.atan2(1.732 * (g - b), 2 * r - g - b) * 180) / Math.PI;
  return Number.isFinite(hue) ? hue : 0;
}

// A torus lit from above, kept in a character grid with a depth buffer.
export function drawDonut({ ctx, t, x, y, color, density }: InkFrame) {
  const cw = 6 / density,
    ch = 9 / density,
    cols = Math.floor(540 / cw),
    rows = Math.floor(360 / ch);
  const depth = new Float32Array(cols * rows),
    light = new Float32Array(cols * rows);
  const { sin, cos } = Math;
  const a = 0.9 + t * 0.7 + y * 1.5,
    b = t * 0.35 + x * 1.8;
  const ca = cos(a),
    sa = sin(a),
    cb = cos(b),
    sb = sin(b);
  for (let u = 0; u < 6.29; u += 0.07) {
    const ct = cos(u),
      st = sin(u),
      ring = 2 + ct;
    for (let v = 0; v < 6.29; v += 0.025) {
      const cp = cos(v),
        sp = sin(v);
      const px = ring * (cb * cp + sa * sb * sp) - st * ca * sb;
      const py = ring * (sb * cp - sa * cb * sp) + st * ca * cb;
      const near = 1 / (5 + ca * ring * sp + st * sa);
      const col = Math.floor((270 + 232 * near * px) / cw),
        row = Math.floor((180 - 232 * near * py) / ch);
      const k = row * cols + col;
      if (col < 0 || col >= cols || row < 0 || row >= rows || near <= depth[k])
        continue;
      depth[k] = near;
      light[k] =
        cp * ct * sb - ca * ct * sp - sa * st + cb * (ca * st - ct * sa * sp);
    }
  }
  ctx.font = "bold " + 10 / density + "px monospace";
  ctx.textAlign = "center";
  for (let k = 0; k < cols * rows; k++) {
    if (!depth[k]) continue;
    const f = Math.max(0, Math.min(1, light[k] / 1.41));
    ctx.globalAlpha = 0.35 + 0.65 * f;
    ctx.fillStyle = f > 0.9 ? "#fff" : color;
    ctx.fillText(
      ".,-~:;=!*#$@"[Math.floor(f * 11)],
      (k % cols) * cw - 270,
      Math.floor(k / cols) * ch - 180 + ch,
    );
  }
}

export function drawRain({ ctx, t, x, color, density }: InkFrame) {
  const cw = 13 / density,
    ch = 13 / density,
    rows = Math.ceil(360 / ch);
  ctx.font = "bold " + 12 / density + "px monospace";
  ctx.textAlign = "center";
  const glyphs = "01<>[]{}+*=#$%&/\\|;:";
  for (let i = 0; i * cw <= 540; i++) {
    const length = 5 + Math.floor(noise(i + 3) * 16);
    const head = Math.floor(
      (t * (5 + noise(i) * 12) + noise(i + 9) * 90) % (rows + length),
    );
    for (let j = 0; j < length; j++) {
      const row = head - j;
      if (row < 0 || row > rows) continue;
      const flicker = Math.floor(t * 3 + noise(i * 7 + row) * 9);
      ctx.fillStyle = j ? color : "#fff";
      ctx.globalAlpha = 1 - j / length;
      ctx.fillText(
        glyphs[Math.floor(noise(i * 31 + row + flicker) * glyphs.length)],
        i * cw - 270 + x * (row * ch - 180) * 0.3,
        row * ch - 180,
      );
    }
  }
}

export function drawGlobe({ ctx, t, x, y, color, density }: InkFrame) {
  const cw = 6 / density,
    ch = 9 / density,
    radius = 156;
  const { sin, cos, sqrt } = Math;
  const tilt = 0.45 + y * 0.9,
    spin = t * 0.45 + x * 2;
  ctx.font = "bold " + 9 / density + "px monospace";
  ctx.textAlign = "center";
  for (let py = -radius; py <= radius; py += ch)
    for (let px = -radius; px <= radius; px += cw) {
      const nx = px / radius,
        ny = py / radius,
        flat = 1 - nx * nx - ny * ny;
      if (flat < 0) continue;
      const nz = sqrt(flat);
      // Undo the tilt, then the spin, to find the spot on the globe.
      const gy = ny * cos(tilt) - nz * sin(tilt),
        depth = ny * sin(tilt) + nz * cos(tilt);
      const gx = nx * cos(spin) - depth * sin(spin),
        gz = nx * sin(spin) + depth * cos(spin);
      const land =
        sin(gx * 3.1 + gy * 1.7) +
          sin(gy * 4.3 - gz * 2.2 + 1) +
          sin(gz * 3.7 + gx * 2.9) +
          0.6 * sin(gx * 7 - gy * 6 + gz * 5) >
        0.55;
      const lit = Math.max(0, -0.5 * nx - 0.45 * ny + 0.74 * nz);
      ctx.fillStyle = land ? (lit > 0.9 ? "#fff" : color) : "#5b7cae";
      ctx.globalAlpha = 0.25 + 0.75 * lit;
      ctx.fillText(
        land
          ? "+x%#@"[Math.floor(Math.min(0.99, lit) * 5)]
          : "·.:-"[Math.floor(Math.min(0.99, lit) * 4)],
        px,
        py,
      );
    }
}

export function drawWaves({ ctx, t, x, y, color, density }: InkFrame) {
  const cw = 9 / density,
    ch = 11 / density;
  const ax = -90 + x * 190,
    ay = y * 130;
  ctx.font = "bold " + 10 / density + "px monospace";
  ctx.textAlign = "center";
  for (let py = -175; py <= 180; py += ch)
    for (let px = -266; px <= 270; px += cw) {
      const v =
        (Math.sin(Math.hypot(px - ax, py - ay) * 0.085 - t * 3.6) +
          Math.sin(Math.hypot(px - 100, py) * 0.085 - t * 2.7)) /
          4 +
        0.5;
      ctx.fillStyle = v > 0.93 ? "#fff" : color;
      ctx.globalAlpha = 0.12 + 0.88 * v * v;
      ctx.fillText(" .·:-=+*#%@"[Math.floor(v * 10)], px, py);
    }
}

export function drawWarp({ ctx, t, x, y, color, density }: InkFrame) {
  ctx.lineCap = "round";
  for (let i = 0; i < 320 * density; i++) {
    const z = 1 - ((t * 0.3 + noise(i)) % 1),
      tail = Math.min(1, z + 0.035);
    const sx = (noise(i + 1) - 0.5) * 300,
      sy = (noise(i + 2) - 0.5) * 220;
    const cx = x * 90,
      cy = y * 70;
    ctx.strokeStyle = noise(i + 3) > 0.7 ? "#fff" : color;
    ctx.globalAlpha = Math.min(1, (1 - z) * 1.6);
    ctx.lineWidth = 0.5 + (1 - z) * 2.4;
    ctx.beginPath();
    ctx.moveTo(cx + sx / (tail + 0.04), cy + sy / (tail + 0.04));
    ctx.lineTo(cx + sx / (z + 0.04), cy + sy / (z + 0.04));
    ctx.stroke();
  }
}

export function drawVeil({ ctx, t, x, y, color, density }: InkFrame) {
  const hue = hueOf(ctx, color);
  ctx.globalCompositeOperation = "lighter";
  ctx.lineCap = "round";
  const gap = 7 / density;
  for (let k = 0; k < 4; k++)
    for (let px = -270; px <= 270; px += gap) {
      const wave =
        Math.sin(px * 0.011 + t * 0.7 + k * 1.7) * 38 +
        Math.sin(px * 0.027 - t * 0.45 + k * 2.9) * 17;
      const top = -120 + k * 48 + wave + y * 30 * (k - 1.5) + x * px * 0.08;
      const height = 55 + 45 * Math.sin(px * 0.045 + t + k);
      const shade = hue + k * 38 + px * 0.07;
      const fade = ctx.createLinearGradient(0, top, 0, top + height + 30);
      fade.addColorStop(0, "hsla(" + shade + ",95%,65%,0)");
      fade.addColorStop(0.75, "hsla(" + shade + ",95%,65%,.34)");
      fade.addColorStop(1, "hsla(" + shade + ",95%,75%,0)");
      ctx.strokeStyle = fade;
      ctx.lineWidth = gap * 0.85;
      ctx.beginPath();
      ctx.moveTo(px, top);
      ctx.lineTo(px, top + height + 30);
      ctx.stroke();
    }
}

export function drawSwarm({ ctx, t, x, y, color, density }: InkFrame) {
  const hue = hueOf(ctx, color);
  ctx.globalCompositeOperation = "lighter";
  ctx.lineCap = "round";
  ctx.translate(x * 90, y * 60);
  for (let i = 0; i < 260 * density; i++) {
    const radius = 24 + Math.pow(noise(i), 0.8) * 190;
    const angle = noise(i + 4) * 6.283 + t * (14 / radius + 0.12);
    ctx.strokeStyle =
      "hsla(" +
      (hue + noise(i + 8) * 90) +
      ",95%,68%," +
      (0.3 + noise(i + 5) * 0.6) +
      ")";
    ctx.lineWidth = 0.8 + noise(i + 6) * 2.6;
    ctx.beginPath();
    ctx.ellipse(0, 0, radius, radius * 0.56, -0.32, angle - 14 / radius, angle);
    ctx.stroke();
  }
}

export function drawGrid({ ctx, t, x, y, color, density }: InkFrame) {
  const hue = hueOf(ctx, color);
  const gap = 20 / density;
  for (let py = -160; py <= 160; py += gap)
    for (let px = -240; px <= 240; px += gap) {
      const wave = Math.sin(Math.hypot(px, py) * 0.045 - t * 3);
      const near = Math.exp(-Math.hypot(px - x * 250, py - y * 170) / 55);
      ctx.fillStyle =
        "hsl(" +
        (hue + px * 0.16 + near * 80) +
        ",92%," +
        (58 + near * 25) +
        "%)";
      ctx.globalAlpha = 0.3 + 0.35 * (wave + 1) + near * 0.3;
      ctx.beginPath();
      ctx.arc(
        px,
        py,
        (gap / 20) * (1.6 + 2.6 * (wave + 1) * 0.5 + near * 6),
        0,
        7,
      );
      ctx.fill();
    }
}
/** Every ready-made drawing, with the color and name it starts with. */
export const inkScenes = {
  knot: { paint: drawKnot, color: "#6dfce4", label: "ASCII knot" },
  terrain: { paint: drawTerrain, color: "#ffa65a", label: "ASCII terrain" },
  bloom: { paint: drawBloom, color: "#625dff", label: "Thinking bloom" },
  donut: { paint: drawDonut, color: "#ff8ac4", label: "ASCII donut" },
  rain: { paint: drawRain, color: "#5dff9b", label: "ASCII rain" },
  globe: { paint: drawGlobe, color: "#7dffb2", label: "ASCII globe" },
  ripple: { paint: drawWaves, color: "#6fc3ff", label: "ASCII ripple" },
  warp: { paint: drawWarp, color: "#8fb4ff", label: "Star warp" },
  veil: { paint: drawVeil, color: "#3dffb0", label: "Aurora veil" },
  swarm: { paint: drawSwarm, color: "#ff9b54", label: "Orbit swarm" },
  grid: { paint: drawGrid, color: "#8a7bff", label: "Grid pulse" },
};
export type InkScene = keyof typeof inkScenes;

/** Runs a ready-made drawing by name. Unknown names are refused. */
export function mountScene(
  canvas: HTMLCanvasElement,
  scene: InkScene,
  options: InkOptions = {},
): CanvasHandle {
  if (
    typeof scene !== "string" ||
    !Object.prototype.hasOwnProperty.call(inkScenes, scene)
  )
    throw new Error(
      "Unknown scene. Use one of: " + Object.keys(inkScenes).join(", "),
    );
  const { paint, color } = inkScenes[scene];
  const fill = (given?: InkOptions) => ({
    ...given,
    color: inkColor(given?.color, color),
  });
  const handle = mountInk(canvas, paint, fill(options));
  return {
    update: (next?: InkOptions) => handle.update(fill(next)),
    destroy: handle.destroy,
  };
}
