import type { DefineComponent, Plugin } from "vue";
import type { Theme } from "./theme.js";
import type { Material, Mode } from "./tokens.js";

export declare const CapTheme: DefineComponent<{
  theme?: string | Theme;
  mode?: Mode;
  material?: Material;
}>;
export declare const CapitanoTheme: Plugin;

type InkComponent = DefineComponent<{
  /** Any CSS color. */
  color?: string;
  /** How far the pointer bends the drawing. */
  reach?: number;
  /** Animation rate. 2 is twice as fast. */
  speed?: number;
  /** Detail level, 0.4 to 2. */
  density?: number;
  /** Hold the current frame. Works with v-model:paused. */
  paused?: boolean;
}>;
type FieldComponent = DefineComponent<{
  color?: string;
  reach?: number;
  dotSize?: number;
  amplitude?: number;
  speed?: number;
}>;
export declare const AsciiKnot: InkComponent;
export declare const AsciiTerrain: InkComponent;
export declare const ThinkingBloom: InkComponent;
export declare const AsciiDonut: InkComponent;
export declare const AsciiRain: InkComponent;
export declare const AsciiGlobe: InkComponent;
export declare const AsciiRipple: InkComponent;
export declare const StarWarp: InkComponent;
export declare const AuroraVeil: InkComponent;
export declare const OrbitSwarm: InkComponent;
export declare const GridPulse: InkComponent;
export declare const DotOrb: FieldComponent;
export declare const ParticleWave: FieldComponent;
/** A voice input box with a rainbow dot meter. Works with v-model:listening. */
export declare const VoiceDots: DefineComponent<{
  placeholder?: string;
  text?: string;
  listening?: boolean;
  level?: number;
  color?: string;
}>;
/** A small animated companion for an assistant or an agent, in three looks. */
export declare const Shipmate: DefineComponent<
  import("./mate-core.js").MateOptions & {
    /** Eyes follow the mouse or pen. */
    follow?: boolean;
  }
>;
/** What every chart panel takes on top of its own options. */
type DotPanel = import("./dots-dom.js").DotPanelOptions;
/** Digits drawn as dots. */
export declare const DotReadout: DefineComponent<
  import("./dots-core.js").DotReadoutOptions
>;
/** A column of dots per value, with a readout in the corner. */
export declare const DotArea: DefineComponent<
  import("./dots-core.js").DotAreaOptions & DotPanel
>;
/** Bars made of dots, with a dashed target line. */
export declare const DotBars: DefineComponent<
  import("./dots-core.js").DotBarsOptions & DotPanel
>;
/** One value on an arc of dots. */
export declare const DotGauge: DefineComponent<
  import("./dots-core.js").DotGaugeOptions & DotPanel
>;
/** Values as spokes of dots around a circle. */
export declare const DotRadial: DefineComponent<
  import("./dots-core.js").DotRadialOptions & DotPanel
>;
/** Registers every dot chart: app.use(CapitanoCharts). */
export declare const CapitanoCharts: Plugin;
/** Registers every canvas component: app.use(CapitanoCanvas). */
export declare const CapitanoCanvas: Plugin;
type Space = "none" | "xs" | "s" | "m" | "l" | "xl" | "2xl";
type LayoutMotion = {
  /** Entrance preset, or full entrance options. */
  enter?:
    | import("./parts/types.js").EnterPreset
    | import("./parts/types.js").EnterOptions;
  /** Animation rate. 2 is twice as fast. */
  speed?: number;
  material?: Material;
  colorMode?: Mode;
};
type LayoutCommon = LayoutMotion & { as?: string; label?: string };
type Align = "start" | "center" | "end" | "stretch";
export declare const Stack: DefineComponent<
  LayoutCommon & {
    gap?: Space;
    pad?: Space;
    direction?: "down" | "across";
    align?: Align | "baseline";
    justify?: "start" | "center" | "end" | "between";
    wrap?: boolean;
    collapse?: number;
  }
>;
export declare const Grid: DefineComponent<
  LayoutCommon & {
    gap?: Space;
    pad?: Space;
    min?: number;
    columns?: number;
    align?: Align;
  }
>;
export declare const Split: DefineComponent<
  LayoutCommon & {
    gap?: Space;
    pad?: Space;
    side?: "start" | "end";
    sideWidth?: number;
    minMain?: number;
    align?: Align;
  }
>;
export declare const Box: DefineComponent<
  LayoutCommon & {
    pad?: Space;
    radius?: "none" | "s" | "m" | "l" | "full";
    surface?: boolean;
    width?: number;
    maxWidth?: number;
    center?: boolean;
  }
>;
export declare const Text: DefineComponent<
  LayoutCommon & {
    size?: "xs" | "s" | "m" | "l" | "xl" | "2xl" | "3xl";
    weight?: "regular" | "medium" | "bold";
    tone?: "fg" | "muted" | "accent";
    align?: "start" | "center" | "end";
    clamp?: number;
    wrap?: "balance" | "pretty" | "nowrap";
  }
>;
export declare const Divider: DefineComponent<LayoutMotion>;
export declare const Spacer: DefineComponent<LayoutMotion & { size?: Space }>;
/** Registers CapStack, CapGrid, CapSplit, CapBox, CapText, CapDivider and CapSpacer. */
export declare const CapitanoLayout: Plugin;
export default CapitanoTheme;

export * from "./parts/vue.js";
