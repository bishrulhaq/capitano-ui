// Vue 3 bindings: the theme layer and the canvas components. Vue is an
// optional peer dependency.
//
//   import { CapTheme } from "capitano-ui/vue";
//   <CapTheme theme="midnight" mode="dark" material="glass"> ... </CapTheme>
//
// Or install it for every component at once: app.use(CapitanoTheme).
//
//   import { AsciiKnot, DotOrb } from "capitano-ui/vue";
//   import "capitano-ui/styles.css";
//   <AsciiKnot color="#6dfce4" v-model:paused="paused" />
//
//   import { Stack, Grid, Box, Text } from "capitano-ui/vue";
//   import "capitano-ui/theme.css";
//   <Stack gap="m" :collapse="480"><Box surface pad="l">...</Box></Stack>
import {
  defineComponent,
  h,
  ref,
  watch,
  onMounted,
  onBeforeUnmount,
} from "vue";
import { mountScene, mountField, mountVoice, inkScenes } from "./canvas.js";
import { layoutParts } from "./layout-core.js";
import { dotChart } from "./dots-core.js";
import { mateParts, mateFollow } from "./mate-core.js";
import { cleanStyle, motionProps } from "./motion.js";
import { materials } from "./tokens.js";
import { themeName } from "./parts/attributes.js";

const modes = ["dark", "light"];
// Props are checked here before any of them reaches the markup.
const pick = (value, allowed) => (allowed.includes(value) ? value : undefined);

export const CapTheme = defineComponent({
  name: "CapTheme",
  props: {
    /** A registered theme name, or a theme made with createTheme. */
    theme: { type: [String, Object], default: undefined },
    mode: { type: String, default: undefined },
    material: { type: String, default: undefined },
  },
  setup(props, { slots }) {
    // All of it is in the markup, so a page from the server has its colors
    // before any script runs.
    return () => {
      const own =
        typeof props.theme?.vars === "function" ? props.theme : undefined;
      const mode = pick(props.mode, modes);
      return h(
        "div",
        {
          "data-cap-theme": themeName(props.theme),
          "data-cap-mode": mode,
          "data-cap-material":
            pick(props.material, materials) ?? pick(own?.material, materials),
          style: { display: "contents", ...own?.vars(mode ?? "dark") },
        },
        slots.default?.(),
      );
    };
  },
});

export const CapitanoTheme = {
  install(app) {
    app.component("CapTheme", CapTheme);
  },
};

// Canvas components. The drawing code is the same one React uses; these only
// mount it on a canvas and pass the props along.
const inkProps = {
  /** Any CSS color. */
  color: { type: String, default: undefined },
  /** How far the pointer bends the drawing. */
  reach: { type: Number, default: undefined },
  /** Animation rate. 2 is twice as fast. */
  speed: { type: Number, default: undefined },
  /** Detail level, 0.4 to 2. */
  density: { type: Number, default: undefined },
  /** Hold the current frame. Works with v-model:paused. */
  paused: { type: Boolean, default: false },
};

function inkComponent(name, scene) {
  return defineComponent({
    name,
    props: inkProps,
    emits: ["update:paused"],
    setup(props, { emit }) {
      const canvas = ref(null);
      const held = ref(props.paused);
      let handle;
      const options = () => ({
        color: props.color,
        reach: props.reach,
        speed: props.speed,
        density: props.density,
        paused: held.value,
      });
      watch(
        () => props.paused,
        (value) => (held.value = value),
      );
      onMounted(() => {
        handle = mountScene(canvas.value, scene, options());
      });
      watch(options, (next) => handle?.update(next));
      onBeforeUnmount(() => handle?.destroy());
      return () =>
        h(
          "button",
          {
            class: "cu-ink",
            type: "button",
            "aria-label": inkScenes[scene].label + " paused",
            "aria-pressed": held.value,
            onClick: () => {
              held.value = !held.value;
              emit("update:paused", held.value);
            },
          },
          [
            h("canvas", {
              ref: canvas,
              "aria-hidden": "true",
              width: 540,
              height: 360,
            }),
          ],
        );
    },
  });
}

function fieldComponent(name, orb) {
  return defineComponent({
    name,
    props: {
      color: { type: String, default: undefined },
      reach: { type: Number, default: undefined },
      dotSize: { type: Number, default: undefined },
      amplitude: { type: Number, default: undefined },
      speed: { type: Number, default: undefined },
    },
    setup(props) {
      const canvas = ref(null);
      let handle;
      const options = () => ({
        orb,
        color: props.color,
        reach: props.reach,
        dotSize: props.dotSize,
        amplitude: props.amplitude,
        speed: props.speed,
      });
      onMounted(() => {
        handle = mountField(canvas.value, options());
      });
      watch(options, (next) => handle?.update(next));
      onBeforeUnmount(() => handle?.destroy());
      return () =>
        h("canvas", {
          ref: canvas,
          class: "cu-field",
          "aria-hidden": "true",
          style: {
            width: orb ? "min(90%, 240px)" : "100%",
            maxHeight: "100%",
          },
        });
    },
  });
}

export const AsciiKnot = inkComponent("AsciiKnot", "knot");
export const AsciiTerrain = inkComponent("AsciiTerrain", "terrain");
export const ThinkingBloom = inkComponent("ThinkingBloom", "bloom");
export const AsciiDonut = inkComponent("AsciiDonut", "donut");
export const AsciiRain = inkComponent("AsciiRain", "rain");
export const AsciiGlobe = inkComponent("AsciiGlobe", "globe");
export const AsciiRipple = inkComponent("AsciiRipple", "ripple");
export const StarWarp = inkComponent("StarWarp", "warp");
export const AuroraVeil = inkComponent("AuroraVeil", "veil");
export const OrbitSwarm = inkComponent("OrbitSwarm", "swarm");
export const GridPulse = inkComponent("GridPulse", "grid");
export const DotOrb = fieldComponent("DotOrb", true);
export const ParticleWave = fieldComponent("ParticleWave", false);

// Small line icons for the Voice Dots buttons.
const voiceIcon = (children, stroke = "2") =>
  h(
    "svg",
    {
      viewBox: "0 0 24 24",
      "aria-hidden": "true",
      fill: "none",
      stroke: "currentColor",
      "stroke-width": stroke,
      "stroke-linecap": "round",
    },
    children,
  );

/**
 * A voice input box with a rainbow dot meter. Works with v-model:listening.
 * Pass level (0 to 1) to drive the meter from a real microphone.
 */
export const VoiceDots = defineComponent({
  name: "VoiceDots",
  props: {
    placeholder: { type: String, default: "Listening..." },
    /** What was heard. Shown instead of the placeholder. */
    text: { type: String, default: undefined },
    listening: { type: Boolean, default: true },
    level: { type: Number, default: undefined },
    /** Accent color. */
    color: { type: String, default: undefined },
  },
  emits: ["update:listening", "toggle", "close", "add"],
  setup(props, { emit }) {
    const canvas = ref(null);
    const on = ref(props.listening);
    let handle;
    const options = () => ({ listening: on.value, level: props.level });
    watch(
      () => props.listening,
      (value) => (on.value = value),
    );
    onMounted(() => {
      handle = mountVoice(canvas.value, options());
    });
    watch(options, (next) => handle?.update(next));
    onBeforeUnmount(() => handle?.destroy());
    return () =>
      h(
        "div",
        {
          class: "cu-voice cu-panel",
          // Checked like every other value that reaches a style.
          style: cleanStyle({ "--cu-accent": props.color }),
        },
        [
          h(
            "p",
            { "data-idle": props.text ? undefined : "true" },
            props.text ?? (on.value ? props.placeholder : "Paused"),
          ),
          h("canvas", { ref: canvas, "aria-hidden": "true" }),
          h("div", null, [
            h(
              "button",
              {
                type: "button",
                "aria-label": "Add",
                onClick: () => emit("add"),
              },
              voiceIcon(h("path", { d: "M12 5v14M5 12h14" })),
            ),
            h("span"),
            h(
              "button",
              {
                type: "button",
                "aria-label": on.value ? "Stop listening" : "Start listening",
                "aria-pressed": on.value,
                onClick: () => {
                  on.value = !on.value;
                  emit("update:listening", on.value);
                  emit("toggle", on.value);
                },
              },
              voiceIcon(
                [
                  h("rect", { x: 9, y: 3, width: 6, height: 11, rx: 3 }),
                  h("path", { d: "M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21" }),
                ],
                "1.8",
              ),
            ),
            h(
              "button",
              {
                type: "button",
                "aria-label": "Close",
                onClick: () => emit("close"),
              },
              voiceIcon(h("path", { d: "M6 6l12 12M18 6 6 18" })),
            ),
          ]),
        ],
      );
  },
});

const canvasComponents = {
  VoiceDots,
  AsciiKnot,
  AsciiTerrain,
  ThinkingBloom,
  AsciiDonut,
  AsciiRain,
  AsciiGlobe,
  AsciiRipple,
  StarWarp,
  AuroraVeil,
  OrbitSwarm,
  GridPulse,
  DotOrb,
  ParticleWave,
};

/** Registers every canvas component: app.use(CapitanoCanvas). */
export const CapitanoCanvas = {
  install(app) {
    for (const [name, component] of Object.entries(canvasComponents))
      app.component(name, component);
  },
};

// Dot charts. The framework-free core works out every dot and label and
// checks every style value; this only turns its tree into elements.
function dotTree(node, hover) {
  if (typeof node === "string") return node;
  return h(
    node.tag,
    { ...node.attrs, style: node.style, ...(node.hover ? hover : undefined) },
    (node.children ?? []).map((child) => dotTree(child, hover)),
  );
}
// Any type, and no default, so a value that is left out reaches the core as
// undefined and takes the same default as in React.
const dotProp = { type: null, default: undefined };
const dotTones = ["dark", "light", "glass"];
const dotMaterials = ["plain", "glass", "frosted", "solid", "soft"];
function dotComponent(name, kind, names) {
  const panel = kind !== "readout";
  const all = panel ? [...names, "color", "radius", "tone", "material"] : names;
  return defineComponent({
    name,
    props: Object.fromEntries(
      all.map((key) => [
        key,
        // Typed, so a bare <DotArea fill /> means true, as it does in React.
        key === "fill" ? { type: Boolean, default: true } : dotProp,
      ]),
    ),
    setup(props) {
      const hot = ref(null);
      return () => {
        const chart = dotChart(
          kind,
          Object.fromEntries(names.map((key) => [key, props[key]])),
        );
        const hover = {
          onPointermove: (e) => {
            hot.value = chart.hit(
              e.currentTarget.getBoundingClientRect(),
              e.clientX,
              e.clientY,
            );
          },
          onPointerleave: () => {
            hot.value = null;
          },
        };
        const tone = dotTones.includes(props.tone) ? props.tone : undefined;
        return h(
          chart.tag,
          {
            class: chart.base + (panel ? " cu-panel" : ""),
            ...chart.attrs,
            ...(panel && {
              "data-tone": tone,
              "data-cap-mode": tone && (tone === "light" ? "light" : "dark"),
              "data-cap-material": dotMaterials.includes(props.material)
                ? props.material
                : undefined,
            }),
            style: cleanStyle({
              ...chart.vars,
              ...(panel && {
                "--cu-accent":
                  typeof props.color === "string" ? props.color : undefined,
                "--cu-radius": Number.isFinite(props.radius)
                  ? props.radius + "px"
                  : undefined,
              }),
            }),
          },
          chart.render(hot.value).map((node) => dotTree(node, hover)),
        );
      };
    },
  });
}

/** Digits drawn as dots. */
export const DotReadout = dotComponent("DotReadout", "readout", [
  "value",
  "dot",
  "color",
]);
/** A column of dots per value, with a readout in the corner. */
export const DotArea = dotComponent("DotArea", "area", [
  "title",
  "readout",
  "unit",
  "data",
  "rows",
  "min",
  "max",
  "fill",
  "levels",
  "yLabels",
  "xLabels",
]);
/** Bars made of dots, with a dashed target line. */
export const DotBars = dotComponent("DotBars", "bars", [
  "title",
  "readout",
  "unit",
  "data",
  "rows",
  "min",
  "max",
  "barWidth",
  "gap",
  "target",
  "targetLabel",
  "yLabels",
  "xLabels",
]);
/** One value on an arc of dots. */
export const DotGauge = dotComponent("DotGauge", "gauge", [
  "title",
  "note",
  "value",
  "min",
  "max",
  "unit",
  "caption",
  "dots",
  "sweep",
]);
/** Values as spokes of dots around a circle. */
export const DotRadial = dotComponent("DotRadial", "radial", [
  "title",
  "readout",
  "unit",
  "data",
  "rings",
  "start",
  "sweep",
  "inner",
  "max",
  "labels",
]);

// Shipmate. Each one needs its own id for the gradients inside the drawing.
let mateCount = 0;
/**
 * A small animated companion for an assistant or an agent, in three looks.
 * `state` says what the agent is doing.
 */
export const Shipmate = defineComponent({
  name: "Shipmate",
  props: {
    ...Object.fromEntries(
      ["look", "shape", "state", "mood", "size", "color", "label"].map(
        (key) => [key, dotProp],
      ),
    ),
    // Typed, so a bare attribute such as <Shipmate follow /> means true.
    badge: { type: [Boolean, Number], default: false },
    paused: { type: Boolean, default: false },
    follow: { type: Boolean, default: false },
  },
  setup(props) {
    const id = "v" + ++mateCount;
    const root = ref(null);
    let stop;
    const follow = () => {
      stop?.();
      stop =
        props.follow && !props.paused && root.value
          ? mateFollow(root.value)
          : undefined;
    };
    onMounted(follow);
    watch(() => [props.follow, props.paused], follow);
    onBeforeUnmount(() => stop?.());
    return () => {
      const mate = mateParts(props, id);
      return h(
        "span",
        { ref: root, class: mate.base, ...mate.attrs, style: mate.vars },
        mate.render().map((node) => dotTree(node)),
      );
    };
  },
});

/** Registers every dot chart: app.use(CapitanoCharts). */
export const CapitanoCharts = {
  install(app) {
    for (const component of [DotReadout, DotArea, DotBars, DotGauge, DotRadial])
      app.component(component.name, component);
  },
};

// Layout pieces. The framework-free core checks every value and works out
// the element, class, attributes and CSS variables; these only render it.
const layText = { type: String, default: undefined };
const layNumber = { type: Number, default: undefined };
const laySwitch = { type: Boolean, default: false };
function layoutComponent(name, kind, props) {
  return defineComponent({
    name,
    props: {
      as: layText,
      label: layText,
      enter: { type: [String, Object], default: undefined },
      speed: layNumber,
      material: layText,
      colorMode: layText,
      ...props,
    },
    setup(given, { slots }) {
      return () => {
        const parts = layoutParts(kind, given);
        const { className, ...common } = motionProps(
          parts.base,
          {
            enter: given.enter,
            speed: given.speed,
            material: pick(given.material, materials),
            colorMode: pick(given.colorMode, modes),
          },
          parts.vars,
        );
        return h(
          parts.tag,
          {
            ...common,
            class: className,
            "aria-label": given.label || undefined,
            ...parts.attrs,
          },
          slots.default?.(),
        );
      };
    },
  });
}

/** Children in a line, down or across, with one gap between them. */
export const Stack = layoutComponent("CapStack", "stack", {
  gap: layText,
  pad: layText,
  direction: layText,
  align: layText,
  justify: layText,
  wrap: laySwitch,
  collapse: layNumber,
});
/** Equal columns that fit themselves. */
export const Grid = layoutComponent("CapGrid", "grid", {
  gap: layText,
  pad: layText,
  min: layNumber,
  columns: layNumber,
  align: layText,
});
/** A side pane next to the main content. */
export const Split = layoutComponent("CapSplit", "split", {
  gap: layText,
  pad: layText,
  side: layText,
  sideWidth: layNumber,
  minMain: layNumber,
  align: layText,
});
/** A plain container, or a surface that follows the theme. */
export const Box = layoutComponent("CapBox", "box", {
  pad: layText,
  radius: layText,
  surface: laySwitch,
  width: layNumber,
  maxWidth: layNumber,
  center: laySwitch,
});
/** Text on the type scale. */
export const Text = layoutComponent("CapText", "text", {
  size: layText,
  weight: layText,
  tone: layText,
  align: layText,
  clamp: layNumber,
  wrap: layText,
});
/** A hairline that stands up in a row and lies down in a column. */
export const Divider = layoutComponent("CapDivider", "divider", {});
/** Empty space. With no size it takes the room that is left over. */
export const Spacer = layoutComponent("CapSpacer", "spacer", {
  size: layText,
});

const layoutComponents = { Stack, Grid, Split, Box, Text, Divider, Spacer };

/**
 * Registers the layout pieces with a Cap prefix (CapStack, CapGrid, ...), so
 * they cannot clash with an element name: app.use(CapitanoLayout).
 */
export const CapitanoLayout = {
  install(app) {
    for (const [name, component] of Object.entries(layoutComponents))
      app.component("Cap" + name, component);
  },
};

export default CapitanoTheme;

// Every other component. These are the React ones, on the small runtime in
// parts/, with slots, events and v-model.
export * from "./parts/vue.js";
