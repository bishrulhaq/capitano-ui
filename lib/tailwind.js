// Tailwind v3 preset. Adds the Capitano tokens as colors, radius, shadow and font,
// plus variants for the mode and the material.
//
//   // tailwind.config.js
//   import capitano from "capitano-ui/tailwind";
//   export default { presets: [capitano], content: [...] };
//
// bg-cap-surface, text-cap-muted, bg-cap-accent/20, rounded-cap, shadow-cap,
// cap-light:bg-white, cap-glass:backdrop-blur-xl ...
// Tailwind passes a number for bg-cap-accent/20 and a variable for plain utilities.
const color =
  (name) =>
  ({ opacityValue }) =>
    opacityValue === undefined
      ? `var(${name})`
      : `color-mix(in srgb, var(${name}) calc(${opacityValue} * 100%), transparent)`;

export default {
  theme: {
    extend: {
      colors: {
        cap: {
          bg: color("--cap-bg"),
          surface: color("--cap-surface"),
          fg: color("--cap-fg"),
          muted: color("--cap-muted"),
          line: color("--cap-line"),
          soft: color("--cap-soft"),
          accent: color("--cap-accent"),
          "on-accent": color("--cap-on-accent"),
        },
      },
      borderRadius: {
        "cap-sm": "calc(8px * var(--cap-radius-scale, 1))",
        cap: "calc(14px * var(--cap-radius-scale, 1))",
        "cap-lg": "calc(24px * var(--cap-radius-scale, 1))",
      },
      boxShadow: {
        cap: "var(--cap-shadow)",
        "cap-glow":
          "0 0 28px color-mix(in srgb, var(--cap-accent) 45%, transparent)",
      },
      fontFamily: { cap: ["var(--cap-font, inherit)"] },
    },
  },
  plugins: [
    ({ addVariant }) => {
      addVariant("cap-dark", '[data-cap-mode="dark"] &');
      addVariant("cap-light", '[data-cap-mode="light"] &');
      for (const m of ["plain", "glass", "frosted", "solid", "soft"])
        addVariant(`cap-${m}`, `[data-cap-material="${m}"] &`);
    },
  ],
};
