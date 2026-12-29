import type { CSSProperties } from "react";

export type EnterPreset =
  | "none"
  | "fade"
  | "fade-up"
  | "fade-down"
  | "fade-left"
  | "fade-right"
  | "blur-up"
  | "pop"
  | "zoom"
  | "wipe"
  | "frost";

export type EnterOptions = {
  preset?: EnterPreset;
  /** Start offset in pixels. Positive x starts on the right. */
  x?: number;
  /** Start offset in pixels. Positive y starts below. */
  y?: number;
  scale?: number;
  /** Start angle in degrees. */
  rotate?: number;
  /** Start blur in pixels. */
  blur?: number;
  /** Seconds. */
  duration?: number;
  /** Seconds. */
  delay?: number;
  easing?: string;
};

export type SoundName =
  "click" | "tick" | "pop" | "blip" | "chime" | "zap" | "coin";

let soundContext: AudioContext | undefined;
let soundPlayedAt = 0;

/**
 * The entry of a table for a name that can come from data. A name that is not
 * in the table gives nothing, also "constructor" and "__proto__".
 */
export const pick = <T extends object>(
  table: T,
  name: unknown,
): T[keyof T] | undefined =>
  ({}).hasOwnProperty.call(table, name as PropertyKey)
    ? table[name as keyof T]
    : undefined;

/** Synthesizes a short effect. Call it from a tap, click or key press. */
export function playSound(name: SoundName = "click", volume = 0.5) {
  if (typeof AudioContext === "undefined") return;
  // Keeps a fast drag from stacking dozens of sounds.
  if (Date.now() - soundPlayedAt < 35) return;
  soundPlayedAt = Date.now();
  soundContext ??= new AudioContext();
  const context = soundContext;
  void context.resume();
  // [wave, start Hz, end Hz, start second, length]
  const sounds: Record<
    SoundName,
    [OscillatorType, number, number, number, number][]
  > = {
    click: [["square", 1800, 900, 0, 0.03]],
    tick: [["triangle", 2600, 2200, 0, 0.018]],
    pop: [["sine", 520, 170, 0, 0.1]],
    blip: [["square", 660, 1320, 0, 0.07]],
    chime: [
      ["sine", 880, 880, 0, 0.18],
      ["sine", 1320, 1320, 0.07, 0.25],
    ],
    zap: [["sawtooth", 1400, 110, 0, 0.16]],
    coin: [
      ["square", 988, 988, 0, 0.07],
      ["square", 1319, 1319, 0.07, 0.2],
    ],
  };
  for (const [wave, from, to, at, length] of pick(sounds, name) ?? []) {
    const start = context.currentTime + at;
    const tone = context.createOscillator();
    const gain = context.createGain();
    tone.type = wave;
    tone.frequency.setValueAtTime(from, start);
    tone.frequency.exponentialRampToValueAtTime(to, start + length);
    const peak = Math.max(0.0001, Math.min(1, volume) * 0.2);
    gain.gain.setValueAtTime(peak, start);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + length);
    tone.connect(gain).connect(context.destination);
    tone.start(start);
    tone.stop(start + length);
  }
}

/** Props shared by every component. */
export type CommonProps = {
  /** How the component appears when it mounts. */
  enter?: EnterPreset | EnterOptions;
  /** Animation rate. 2 is twice as fast, 0.5 is half. */
  speed?: number;
  /** Effect played on tap or click. true picks one that suits the component. */
  sound?: boolean | SoundName;
  /** 0 to 1. */
  soundVolume?: number;
  /**
   * Surface material for components that have a surface. Glass components start
   * as glass. Leave out to follow the page or the Theme around it.
   */
  material?: "plain" | "glass" | "frosted" | "solid" | "soft";
  /** Force dark or light for this component. Leave out to follow the page. */
  colorMode?: "dark" | "light";
  className?: string;
  style?: CSSProperties;
};

// Values that reach a style or an address from a prop may come from a user,
// a URL or a database. On the server React writes a style value into the
// markup as it is, so "red;background:url(...)" would add a declaration.
/** What a single CSS value must not contain. */
export const unsafeCss =
  /[;{}<>\\\n\r@]|\/\*|\*\/|url\s*\(|image-set\s*\(|\b(?:src|image)\s*\(|expression\s*\(|javascript:|var\s*\(\s*--(?!cap-|cu-)/i;

/** Whether every bracket and quote is closed. An open one swallows what follows. */
function isClosed(value: string) {
  let depth = 0;
  let quote = "";
  for (const c of value) {
    if (quote) {
      if (c === quote) quote = "";
    } else if (c === '"' || c === "'") quote = c;
    else if (c === "(" || c === "[") depth++;
    else if ((c === ")" || c === "]") && --depth < 0) return false;
  }
  return !depth && !quote;
}

/** Whether text can stand as one CSS value without adding or loading anything. */
export const isSafeCss = (value: string) =>
  value.length <= 300 && !unsafeCss.test(value) && isClosed(value);

/**
 * The value, or undefined when it is not safe to put in a style. Only text and
 * numbers get through: data from a server can hold a list or an object, and
 * React would write that into the markup as text without another look.
 */
export function cleanValue<T>(value: T): T | undefined {
  if (typeof value === "string") return isSafeCss(value) ? value : undefined;
  return typeof value === "number" && Number.isFinite(value)
    ? value
    : undefined;
}

/** A color for an SVG attribute. A gradient has to be one of the same page. */
export function cleanPaint(value: string | undefined): string | undefined {
  return typeof value === "string" && /^url\(#[\w:-]+\)$/.test(value)
    ? value
    : cleanValue(value);
}

/** A style object without its unsafe entries. */
export function cleanStyle<T extends object>(style: T | undefined): T {
  const out: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(style ?? {})) {
    const clean = cleanValue(value);
    if (clean !== undefined) out[key] = clean;
  }
  return out as T;
}

/**
 * An address for a link: the web, mail, a phone number, or a place on this
 * site that starts with / ./ ../ ? or #. Anything else could be a script.
 */
export function cleanHref(value: unknown): string | undefined {
  return typeof value === "string" &&
    /^(https?:\/\/|mailto:|tel:|\/(?![/\\])|\.\.?\/|[?#])[^\t\n\r]*$/i.test(
      value,
    )
    ? value
    : undefined;
}

/** An address for a form to post to: the web, or a place on this site. */
export const cleanAction = (value: unknown) =>
  /^(mailto|tel|#)/i.test(String(value)) ? undefined : cleanHref(value);

/**
 * A picture address, or undefined. Allowed: http and https, a path on the
 * same site, a blob made in the page, and png, jpeg, webp, gif or avif data.
 */
export function cleanSrc(value: unknown): string | undefined {
  return typeof value === "string" &&
    /^(https?:\/\/|\/(?!\/)|\.\.?\/|blob:|data:image\/(png|jpe?g|webp|gif|avif);base64,)/i.test(
      value,
    )
    ? value
    : undefined;
}

export function motionProps(
  base: string,
  {
    enter,
    speed,
    sound,
    soundVolume,
    material,
    colorMode,
    className,
    style,
  }: CommonProps,
  extra?: CSSProperties,
  fallback: SoundName = "click",
) {
  const options = typeof enter === "string" ? { preset: enter } : enter;
  const preset = options && (options.preset ?? "fade");
  const vars: Record<string, string | number> = {};
  if (speed !== undefined) vars["--cu-speed"] = Math.max(0.1, speed);
  const from = pick(
    {
      fade: [0, 0, 1, 0, 0],
      "fade-up": [0, 28, 1, 0, 0],
      "fade-down": [0, -28, 1, 0, 0],
      "fade-left": [-56, 0, 1, 0, 0],
      "fade-right": [56, 0, 1, 0, 0],
      "blur-up": [0, 22, 1, 0, 14],
      pop: [0, 0, 0.72, 0, 0],
      zoom: [0, 0, 1.14, 0, 18],
      wipe: [0, 0, 1, 0, 0],
      frost: [0, 48, 0.94, 0, 24],
    },
    preset,
  );
  // An unknown name is no entrance, as "none" is.
  if (options && from) {
    const {
      x = from[0],
      y = from[1],
      scale = from[2],
      rotate = from[3],
      blur = from[4],
      duration = 0.6,
      delay = 0,
      easing = preset === "pop"
        ? "cubic-bezier(.3,1.6,.5,1)"
        : preset === "wipe"
          ? "steps(14, end)"
          : "cubic-bezier(.2,.75,.25,1)",
    } = options;
    Object.assign(vars, {
      "--cu-from-x": x + "px",
      "--cu-from-y": y + "px",
      "--cu-from-scale": scale,
      "--cu-from-rotate": rotate + "deg",
      "--cu-from-blur": blur + "px",
      "--cu-enter-time": duration + "s",
      "--cu-enter-delay": delay + "s",
      "--cu-enter-ease": easing,
    });
  }
  return {
    className: className ? base + " " + className : base,
    // Values built from props are checked. The style prop is the caller's
    // own code and passes through as written.
    style: {
      ...cleanStyle(extra),
      ...cleanStyle(vars),
      ...style,
    },
    "data-enter": from && preset,
    "data-cap-material": material,
    "data-cap-mode": colorMode,
    onClickCapture: sound
      ? (event: { target: EventTarget; currentTarget: EventTarget }) => {
          // Panels with their own controls stay silent on empty space.
          const root = event.currentTarget as Element;
          if (
            root.querySelector("button, input") &&
            !(event.target as Element).closest("button, input")
          )
            return;
          playSound(sound === true ? fallback : sound, soundVolume);
        }
      : undefined,
  };
}
