import type { Theme } from "./theme.js";
import type { Material, Mode } from "./tokens.js";
import type {
  InkScene,
  InkOptions,
  FieldOptions,
  VoiceOptions,
} from "./canvas.js";
import type { LayoutKind } from "./layout-core.js";

export declare function capTheme(
  node: HTMLElement,
  options?: { theme?: string | Theme; mode?: Mode; material?: Material },
): { update(options?: object): void; destroy(): void };

/** Runs a ready-made drawing on a canvas. Change scene to swap drawings. */
export declare function capScene(
  node: HTMLCanvasElement,
  options: InkOptions & { scene: InkScene },
): { update(options?: object): void; destroy(): void };

/** Runs the dot sphere (orb: true) or the dot wave on a canvas. */
export declare function capField(
  node: HTMLCanvasElement,
  options?: FieldOptions,
): { update(options?: object): void; destroy(): void };

/**
 * Turns an element into a dot chart. `chart` picks which one; the rest are
 * that chart's options.
 */
export declare function capDots<
  K extends import("./dots-core.js").DotChartKind = "area",
>(
  node: HTMLElement,
  options?: { chart?: K } & import("./dots-core.js").DotChartOptions[K] &
    import("./dots-dom.js").DotPanelOptions,
): { update(options?: object): void; destroy(): void };

/** Turns an element, best a span, into a Shipmate. */
export declare function capMate(
  node: HTMLElement,
  options?: import("./mate-core.js").MateOptions & { follow?: boolean },
): { update(options?: object): void; destroy(): void };

/** Runs the rainbow dot meter of Voice Dots on a canvas. */
export declare function capVoice(
  node: HTMLCanvasElement,
  options?: VoiceOptions,
): { update(options?: object): void; destroy(): void };

/** Turns an element into a layout piece. Options match the React props. */
export declare function capLayout(
  node: HTMLElement,
  options: { piece: LayoutKind; [option: string]: unknown },
): { update(options?: object): void; destroy(): void };
