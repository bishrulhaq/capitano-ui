# Theming

Capitano UI colors, corner radius, fonts, motion speed and surface material all come from a small set of CSS variables called **tokens**. You change the look of every component by changing those variables. You never edit component CSS.

There are three independent layers:

| Layer        | What it controls                                 | Examples                                                  |
| ------------ | ------------------------------------------------ | --------------------------------------------------------- |
| **Theme**    | color palette, corner radius, font, motion speed | `midnight`, `paper`, `createTheme({ accent: "#ff6a2b" })` |
| **Mode**     | the dark or light version of a theme             | `dark`, `light`                                           |
| **Material** | how a surface is painted                         | `plain`, `glass`, `frosted`, `solid`, `soft`              |

Any theme works with any mode and any material, so the 5 built-in themes × 2 modes × 5 materials give 50 looks from the same components.

## Quick start

Load the styles once:

```js
import "capitano-ui/styles.css";
```

Switch the whole page with attributes on `<html>`:

```html
<html
  data-cap-theme="midnight"
  data-cap-mode="dark"
  data-cap-material="glass"
></html>
```

Or do it from code:

```ts
import { applyTheme } from "capitano-ui";

applyTheme("midnight", { mode: "dark", material: "glass" });
```

Or wrap one part of a page:

```tsx
import { Theme } from "capitano-ui";

<Theme theme="paper" mode="light" material="solid">
  <Modal />
</Theme>;
```

Attributes can sit on any element. Everything inside follows. Put `data-cap-theme` and `data-cap-mode` on the **same** element, because a theme is defined per mode.

## Build a theme from one color

```ts
import { createTheme, applyTheme } from "capitano-ui";

const brand = createTheme({ name: "brand", accent: "#ff6a2b" });
applyTheme(brand, { mode: "dark" });
```

`createTheme` builds the backgrounds, surface, text, borders, soft fills and shadow for both modes from the accent. The grays pick up a little of the accent's hue.

Options:

| Option     | Meaning                                                                |
| ---------- | ---------------------------------------------------------------------- |
| `accent`   | Brand color as hex (`#rgb`, `#rrggbb`). Required.                      |
| `name`     | Name used in `data-cap-theme`. Default `custom`.                       |
| `tint`     | 0 keeps the grays neutral, 1 tints them strongly. Default `0.5`.       |
| `radius`   | `"sharp"`, `"default"`, `"soft"` or a number that scales every radius. |
| `material` | Material this theme starts with.                                       |
| `font`     | Font stack. Leave out to inherit the page font.                        |
| `speed`    | Multiplies animation speed.                                            |

### Contrast is checked for you

`createTheme` measures contrast (WCAG) and moves colors until they pass:

- main text against the surface: at least 7:1
- muted text against the surface: at least 4.5:1
- accent against the surface: at least 3:1 (so buttons and icons stay visible)
- the text on top of the accent is white or near black, whichever reads better

When it has to change a color, it tells you in `theme.warnings`:

```ts
createTheme({ accent: "#ffe14d" }).warnings;
// ["light: accent changed from #ffe14d to #a98c00 so it shows on the surface"]
```

You can use the same helpers: `contrast(a, b)` and `fitContrast(color, background, minimum)`.

## Define a theme by hand

If you want exact colors, use `defineTheme`. Anything you leave out keeps the default.

```ts
import { defineTheme } from "capitano-ui";

const ocean = defineTheme("ocean", {
  accent: "#1155ff",
  dark: { bg: "#000814", surface: "#001d3d" },
  light: { bg: "#eef4ff" },
  radius: "soft",
});
```

Both `createTheme` and `defineTheme` return a theme object:

```ts
theme.vars("light"); // { "--cap-bg": "...", ... } for one mode
theme.css(); // CSS for both modes, ready to paste into a stylesheet
theme.colors.dark; // the token values
theme.warnings; // contrast adjustments
```

### Using a theme object

- `applyTheme(theme, { mode, material, target })` sets the attributes and variables on the page, or on `target`. Every call says it all: a mode or material that an earlier call set, and this one leaves out, goes back to what it was. `applyTheme(null)` takes the theme off again.
- `<Theme theme={theme} mode="light">` wraps part of a page.
- `registerTheme(theme)` puts the theme's CSS in the page once, so `data-cap-theme="name"` works from plain HTML.
- `theme.css()` returns the CSS as a string, if you would rather ship a stylesheet.

### Light and dark with no theme

With neither `data-cap-mode` nor `data-cap-theme` on the page, parts follow its `color-scheme`. That is light until you set something else, `color-scheme: dark` makes them dark, and `color-scheme: light dark` follows the visitor's system.

## Built-in themes

`styles.css` includes four themes made with `createTheme`, plus the original look:

| Name       | Accent           | Character                                     |
| ---------- | ---------------- | --------------------------------------------- |
| `default`  | orange `#d14309` | The original look. Used when no theme is set. |
| `midnight` | violet `#7c5cff` | Strongly tinted, deep purple-black.           |
| `paper`    | blue `#2b36ff`   | Nearly neutral grays, sharp corners.          |
| `mint`     | green `#1fb386`  | Fresh and slightly tinted.                    |
| `rose`     | pink `#f0527a`   | Soft, rounder corners.                        |

## Materials

A material is a small set of values built from the tokens, so it adapts to any theme and mode.

| Material  | Look                                                                                                   |
| --------- | ------------------------------------------------------------------------------------------------------ |
| `plain`   | Almost opaque surface with a hairline border. The default.                                             |
| `glass`   | Translucent, strong blur and saturation, bright edge. Needs a colorful or photo backdrop to look good. |
| `frosted` | Half translucent with a light blur. Calmer than glass.                                                 |
| `solid`   | Fully opaque, no border.                                                                               |
| `soft`    | Opaque, no border, a deeper shadow and an inner highlight.                                             |

Set one on a component (`<Modal material="glass" />`), on a wrapper (`<Theme material="glass">`) or on the page (`data-cap-material`).

## Token reference

| Variable             | Meaning                                                    |
| -------------------- | ---------------------------------------------------------- |
| `--cap-bg`           | Page background                                            |
| `--cap-surface`      | Cards, panels, menus                                       |
| `--cap-fg`           | Main text                                                  |
| `--cap-muted`        | Secondary text                                             |
| `--cap-line`         | Hairlines and borders                                      |
| `--cap-soft`         | Quiet fills for hover states and chips                     |
| `--cap-accent`       | Brand color                                                |
| `--cap-on-accent`    | Text on top of the accent                                  |
| `--cap-shadow`       | Drop shadow under surfaces                                 |
| `--cap-radius-scale` | Multiplies every corner radius (1 is default, 0 is square) |
| `--cap-font`         | Font stack                                                 |
| `--cu-speed`         | Multiplies every animation speed                           |

The everyday controls (`Button`, `TextField`, `Checkbox`, `RadioGroup`, `Badge`, `DropMenu`) take their lines and fills from the text around them. Four more variables change that. They are not set by a theme:

| Variable      | Meaning                                                                      |
| ------------- | ---------------------------------------------------------------------------- |
| `--cap-edge`  | The line around a control. `transparent` gives controls no outline           |
| `--cap-sheen` | The light along the top edge                                                 |
| `--cap-fill`  | The fill of a field, an empty box or a quiet button                          |
| `--cap-frost` | The blur behind a control. `none` is lighter for the browser on a plain page |

For a page with no lines at all, set the first two to `transparent`, `--cap-fill` a little stronger, and use the `solid` or `soft` material.

Components read these through short internal names (`--p-bg`, `--p-fg`, `--p-muted`, `--p-line`, `--p-soft`, `--p-accent`, `--p-blur`, `--p-shadow`). You can use them in your own CSS too, and your element will follow the theme.

### Tokens of single parts

Each of these has a value of its own in the part, so it only matters once you set it, on the page or on one part.

| Token                                                                                              | What it sets                                                                                                                                                            |
| -------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `--cu-control-height`                                                                              | Least height of buttons, fields and choices, such as `40px` for a finger, on the page or on one part. Not for the rows of menus and lists                               |
| `--cap-danger-fill`                                                                                | Fill of a solid danger button, which has white words on it. For a theme whose `--cap-danger` is light                                                                   |
| `--cu-btn-soft-ink`                                                                                | Text of a soft button                                                                                                                                                   |
| `--cu-btn-link-ink`                                                                                | Text of a button that reads as a link                                                                                                                                   |
| `--cu-pressed-ring`                                                                                | Ring around a button that is switched on. `transparent` for none                                                                                                        |
| `--cu-toggle-on-bg`, `--cu-toggle-on-ink`                                                          | Fill and text of a pressed toggle                                                                                                                                       |
| `--cu-field-line`                                                                                  | The line under a field with `look="line"`                                                                                                                               |
| `--cu-error-size`                                                                                  | Size of an error that stands alone                                                                                                                                      |
| `--cu-box-fill`                                                                                    | Fill of an empty checkbox or radio, for a theme without lines                                                                                                           |
| `--cu-segment`                                                                                     | Fill of the chosen part of a segmented control                                                                                                                          |
| `--cu-chip-width`                                                                                  | Where a chip that is cut off ends                                                                                                                                       |
| `--cu-grow-min`, `--cu-grow-max`                                                                   | Heights of a text area that grows                                                                                                                                       |
| `--cu-tabs-min`, `--cu-tab-shadow`                                                                 | Least width of a row of tabs, and the shadow of its marker                                                                                                              |
| `--cu-plate-radius`, `--cu-plate-shadow`                                                           | Corners and shadow of cards alone. Without them they follow the theme. No shadow is `0 0 #0000`, and not `none`, which would take the edge of a bare card away too      |
| `--cu-plate-bg`                                                                                    | Fill of a card. Not inherited, so set it on the card itself: `.cu-plate { --cu-plate-bg: … }`                                                                           |
| `--cu-details-shadow`                                                                              | Shadow of a disclosure that looks like a card                                                                                                                           |
| `--cu-details-radius`, `--cu-list-radius`                                                          | Corners of a disclosure and of the rows of a list                                                                                                                       |
| `--cu-menu-bg`                                                                                     | Fill of a menu and a popover                                                                                                                                            |
| `--cu-command-width`, `--cu-command-height`, `--cu-command-max`, `--cu-command-bar`                | Size of a command list, and the bar on its chosen row                                                                                                                   |
| `--cu-table-stripe`, `--cu-table-radius`, `--cu-table-head`, `--cu-table-top`, `--cu-table-height` | Stripes, headings that stay, and a table that scrolls. `--cu-table-head` is `--cap-bg` until you set it, so on a card set it to `var(--cap-surface)`                    |
| `--cu-table-hover`, `--cu-table-box-radius`, `--cu-table-overscroll`                               | The row that is pointed at, and the corners and the end of a table that scrolls                                                                                         |
| `--cu-facts-label-max`                                                                             | Widest that the labels of facts with `look="fit"` can get (70%)                                                                                                         |
| `--cu-side-inset`, `--cu-side-radius`                                                              | Space around a dialog at the side, and its corners                                                                                                                      |
| `--cu-life`                                                                                        | How long a toast stays (6s, and 9s with a button). For all toasts set it on `.cu-toaster .cu-toastie:has(form, .cu-toastie-do)` too, as the library sets it there again |
| `--cu-mosaic-edge`                                                                                 | Height of the squares at the bottom of a phone, with `clear`                                                                                                            |
| `--cu-mosaic-from`, `--cu-mosaic-to`, `--cu-mosaic-strength`                                       | Squares of a mosaic                                                                                                                                                     |
| `--cu-mosaic-bg`, `--cu-mosaic-radius`, `--cu-mosaic-shadow`                                       | Its surface                                                                                                                                                             |
| `--cu-bar-top`, `--cu-bar-radius`, `--cu-bar-layer`, `--cu-glass-bg`, `--cu-glass-blur`            | A toolbar or page header that is filled, glass or sticky                                                                                                                |
| `--cu-pagehead-title-size`, `--cu-pagehead-title-weight`, `--cu-pagehead-note-size`                | Title and note of a page header                                                                                                                                         |
| `--cu-stat-size`, `--cu-stat-weight`, `--cu-stat-tracking`, `--cu-stat-leading`                    | The figure of a stat                                                                                                                                                    |
| `--av`, `--av-hue`, `--av-from`, `--av-to`, `--av-image`, `--av-weight`                            | Size, hue, fill and initials of an avatar. `--av-image` lies over the fill                                                                                              |
| `--cu-size`, `--cu-ring-text`, `--cu-bone-height`, `--cu-stat-height`                              | Sizes of a progress ring, a skeleton block and the figure of a stat                                                                                                     |

### A dark part on a light page

Everything in a part follows the tokens around it. So a dark stage on a light page is a box that sets them:

```css
.night {
  --cap-bg: #0f1218;
  --cap-surface: #191d26;
  --cap-fg: #f3f5f8;
  --cap-muted: #a3abb8;
  --cap-line: #ffffff24;
  color-scheme: dark;
  color: var(--cap-fg);
  background: var(--cap-bg);
}
```

`data-cap-mode="dark"` on the box does the same with the dark colors of your theme. The box still needs the last two lines.

## Per-component overrides still work

Props win over the theme for one component:

- `color="#7c5cff"` sets the accent of that component.
- `radius={12}` sets its corner radius in pixels.
- `tone` still works. `tone="light"` and `tone="dark"` force that mode. `tone="glass"` means dark mode with the glass material, kept for older code. Leave `tone` out to follow the theme and mode around the component.
- `material` sets the surface material.

## Theme Switcher component

`<ThemeSwitcher />` is a small control with theme, mode and material choices. By default it changes the whole page, so it is the quickest way to preview every component. Use `target="self"` to change only the switcher. In the gallery, open **Theme Switcher** in the App group.

## Glass-by-design components

Glass Player, Glass Weather, Glass Dock, Glass Folder, Frost Folder, Mood Glass, Tide Meter, Card Stack, Image Reveal, Liquid Lens, Palette Fan, Liquid Toast, Voice Dots and the Activity steps start as **glass**. They now read the same material values as every other surface:

- With nothing set, they look as they always did: glass, white text, over your backdrop.
- Set `data-cap-material` on the page or a wrapper, or pass `material="solid"` to the component, and they change. `plain` gives a dark opaque card, `solid` a white one in light mode.
- Pass `colorMode="light"` or `colorMode="dark"` to force a mode, or let the page decide.
- The old `tint`, `foreground` and `blur` props on Glass Player and `blur` on Glass Weather still work. They are overrides now, and apply only when you pass them.

Every component accepts `material` and `colorMode` through the shared props, though only components that have a surface use them.

Nested materials work the way you expect: the **nearest** `data-cap-material` wins, and a theme or mode set closer to the component than the material still applies. For example, a `light` wrapper inside a page that is `dark` and `glass` gives light glass.

## Charts and showpieces

The dot charts (Dot Area, Dot Bars, Dot Gauge, Dot Radial, Dot Readout) are panels, so they follow theme, mode and material like Panel does. Dots use the text color, the accent marks the head, tips and target line. Column colors set with `levels` are your own.

Prism Button's rainbow glow is fixed too, while its face and text follow the tokens. Voice Dots draws its rainbow meter in fixed colors.

## Layout and spacing

The layout pieces (Stack, Grid, Split, Box, Text, Divider, Spacer) are a class plus data attributes. The React components only write those attributes, so plain HTML, Vue and Svelte get the same layouts from `capitano-ui/theme.css`:

```html
<div
  class="cap-stack"
  data-cap-flow="across"
  data-cap-gap="l"
  data-cap-collapse
  style="--cap-collapse: 420px"
>
  <div class="cap-box cap-surface" data-cap-pad="m">One</div>
  <div class="cap-box cap-surface" data-cap-pad="m">Two</div>
</div>
<div class="cap-grid" style="--cap-min: 180px; --cap-columns: 3">...</div>
<div class="cap-split" data-cap-side="end">...</div>
<p class="cap-type" data-cap-size="2xl" data-cap-wrap="balance">Headline</p>
<div class="cap-divider"></div>
```

| Piece   | Class         | Attributes                                                                                                                           | Variables                    |
| ------- | ------------- | ------------------------------------------------------------------------------------------------------------------------------------ | ---------------------------- |
| Stack   | `cap-stack`   | `data-cap-flow="across"`, `data-cap-gap`, `data-cap-pad`, `data-cap-align`, `data-cap-justify`, `data-cap-wrap`, `data-cap-collapse` | `--cap-collapse`             |
| Grid    | `cap-grid`    | `data-cap-gap`, `data-cap-pad`, `data-cap-align`                                                                                     | `--cap-min`, `--cap-columns` |
| Split   | `cap-split`   | `data-cap-side="end"`, `data-cap-gap`, `data-cap-pad`, `data-cap-align`                                                              | `--cap-side`, `--cap-main`   |
| Box     | `cap-box`     | `data-cap-pad`, `data-cap-radius`, `data-cap-center`                                                                                 | `--cap-width`, `--cap-max`   |
| Text    | `cap-type`    | `data-cap-size`, `data-cap-weight`, `data-cap-tone`, `data-cap-align`, `data-cap-wrap`, `data-cap-clamp`                             | `--cap-lines`                |
| Divider | `cap-divider` |                                                                                                                                      |                              |
| Spacer  | `cap-spacer`  | `data-cap-size`                                                                                                                      |                              |

**Spacing.** Gaps and padding take a step, not a number: `none`, `xs`, `s`, `m`, `l`, `xl`, `2xl` (4, 8, 16, 24, 40 and 64 pixels). The steps are also variables, `--cap-space-xs` to `--cap-space-2xl`, for your own CSS.

**Density.** `data-cap-density="compact"` (0.75), `"cozy"` (1) or `"roomy"` (1.3) scales every step inside that element, the same way a mode or material does. For another scale, set `--cap-density` on an element that has the `data-cap-density` attribute.

**No breakpoints.** Stack, Grid and Split measure their own width, not the window. A layout that works in a full page keeps working inside a sidebar or a card.

**Nesting.** Each piece starts from its own defaults, so a Grid inside a Grid does not pick up the outer `min` or `gap`.

## Older components

Components that sit on a photo or a fixed scene now take their glass chips, labels, buttons and surfaces from the tokens: Sliding Tabs (follows the text color and mode), Focus Dial, Dial Knob, Ripple Button, Image Reveal, Liquid Lens, Palette Fan and Tide Meter. A few stay fixed **on purpose**, because the color is the artwork and not a surface:

- Dock icon colors, the weather sun, book covers and their paper, Meadow Card's seasons, the Prism Pass rainbow, the CRT phosphor, the Mood Glass faces, Tide Meter water, Focus Dial progress color.
- Status colors: success, error and warning greens and reds, code token colors.

The accent still flows into all of them.

## Utility classes

`styles.css` includes small `cap-*` classes that read the tokens, so plain HTML, Vue or Svelte markup can use them without any React:

| Class                                                              | What it does                                                                                          |
| ------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------- |
| `cap-surface`                                                      | A painted surface: material background, border, blur, shadow and radius. Follows `data-cap-material`. |
| `cap-glass` `cap-frosted` `cap-solid` `cap-soft` `cap-plain`       | A surface locked to one material.                                                                     |
| `cap-bg` `cap-bg-surface` `cap-bg-soft` `cap-bg-accent`            | Backgrounds. `cap-bg-accent` also sets the text color.                                                |
| `cap-text` `cap-text-muted` `cap-text-accent`                      | Text colors.                                                                                          |
| `cap-border` `cap-border-accent`                                   | 1px borders.                                                                                          |
| `cap-rounded-sm` `cap-rounded` `cap-rounded-lg` `cap-rounded-full` | Corner radius that follows the theme's radius scale.                                                  |
| `cap-shadow` `cap-glow` `cap-ring` `cap-font`                      | Shadow, accent glow, focus ring, theme font.                                                          |
| `cap-button` `cap-button-ghost`                                    | A button in the accent color, and a quiet one.                                                        |

```html
<body data-cap-theme="midnight" data-cap-mode="dark">
  <div class="cap-glass" style="padding: 24px">
    <h2 class="cap-text">Hello</h2>
    <p class="cap-text-muted">Same tokens as the components.</p>
    <button class="cap-button">Continue</button>
  </div>
</body>
```

Without React, load only the shared file: `import "capitano-ui/theme.css"`. It holds the tokens, built-in themes, materials and utilities, and nothing else.

## Tailwind

Tailwind v3:

```js
// tailwind.config.js
import capitano from "capitano-ui/tailwind";
export default { presets: [capitano], content: ["./src/**/*.{html,tsx,vue}"] };
```

Tailwind v4:

```css
@import "tailwindcss";
@import "capitano-ui/theme.css";
@import "capitano-ui/tailwind.css";
```

Both give `bg-cap-surface`, `text-cap-muted`, `bg-cap-accent/20`, `border-cap-line`, `rounded-cap`, `shadow-cap`, `font-cap`, and variants `cap-dark:`, `cap-light:`, `cap-plain:`, `cap-glass:`, `cap-frosted:`, `cap-solid:`, `cap-soft:`. The classes read the CSS variables, so they change with the theme without a rebuild.

## Vue, Svelte, Angular and plain HTML

Every component is in `capitano-ui/vue` and `capitano-ui/svelte` too; the [README](https://github.com/bishrulhaq/capitano-ui/blob/main/README.md#vue-svelte-and-plain-javascript) shows how to use them. The theme layer has no framework in it, so the same themes, modes, materials, tokens, utility classes and Tailwind preset work everywhere.

Shared by every framework:

- `capitano-ui/theme.css` holds the tokens, themes, materials and utility classes.
- `applyTheme`, `createTheme` and `defineTheme` are plain functions, exported from `capitano-ui/core`.

Vue 3 (`vue` is an optional peer dependency):

```js
import { createApp } from "vue";
import "capitano-ui/theme.css";
import CapitanoTheme, { CapTheme } from "capitano-ui/vue";

createApp(App).use(CapitanoTheme).mount("#app"); // registers <CapTheme>
```

```vue
<CapTheme theme="midnight" mode="dark" material="glass">
  <div class="cap-surface">Reacts to the props</div>
</CapTheme>
```

Svelte, or anything that can run a function on an element:

```svelte
<script>
  import { capTheme } from "capitano-ui/svelte";
</script>

<div use:capTheme={{ theme: "rose", mode: "light", material: "solid" }}>
  <div class="cap-surface">Updates when the options change</div>
</div>
```

Any framework, as a custom element:

```html
<cap-theme theme="midnight" mode="dark" material="glass">
  <div class="cap-surface">Works in any framework</div>
</cap-theme>
```

```js
import { defineCapitanoElements, createTheme } from "capitano-ui/core";
defineCapitanoElements();
document.querySelector("cap-theme").theme = createTheme({ accent: "#ff6a2b" });
```

In Vue, add `isCustomElement: (tag) => tag === "cap-theme"` to the compiler options if you use the element instead of `<CapTheme>`.

Import the functions from **`capitano-ui/core`**, not from `capitano-ui`. The main entry also loads the React components, and a Vue, Svelte or Angular build will fail to find `react`. `capitano-ui/core`, `capitano-ui/vue`, `capitano-ui/svelte`, `capitano-ui/element` and `capitano-ui/theme.css` never load React.

## Security

Theme values end up inside CSS and inside selectors, so they are checked before use. A theme name, a color or a font that came from a URL, a form or a database cannot add rules or load files.

- Theme names must match letters, digits and dashes, start with a letter and stay under 40 characters. This applies to `defineTheme`, `createTheme`, `applyTheme`, `registerTheme` and `<Theme>` in React, which throw on a bad name. `<cap-theme>` and the Vue and Svelte theme components ignore it with a warning.
- Token values are refused if they contain `;`, `{`, `}`, `<`, `>`, `@`, a backslash, a newline, a comment, `url(`, `image-set(`, `src(`, `expression(` or `javascript:`, leave a bracket or a quote open, or are longer than 300 characters.
- Fonts accept letters, digits, spaces, commas, closed quotes and dashes only.
- `createTheme` accepts hex colors only. `radius` is clamped to 0 to 4 and `speed` to 0.1 to 10.
- Values are applied with `style.setProperty` and `dataset`, and the theme `<style>` is filled with `textContent`, so nothing is parsed as HTML. `<cap-theme>` never uses `innerHTML`.
- Pages with a strict Content-Security-Policy that blocks inline styles: pass the nonce with `registerTheme(theme, { nonce })`, or ship `theme.css()` in a stylesheet. `applyTheme`, `<Theme>` and `<cap-theme>` set variables through the style object (CSSOM) and are not affected by that policy. Markup from a server is: there a theme object in `<Theme>` or `CapTheme` becomes a `style` attribute, so use a registered theme name instead.
- The CLI only accepts names that match `[a-z0-9-]+` and exist in the registry, never overwrites a changed file, and writes only inside `components/capitano`. Components it adds are plain source files you can read before you commit them.
- Layout props are checked against fixed lists before they reach the page: `as` only accepts layout or text elements (never `script`, `iframe` or `object`), steps and alignments must be known names, and numbers are clamped. Anything else is dropped. Most options are attributes, not inline styles, so they also work under a strict Content Security Policy.
- Chart props are capped: chart data is limited to 200 values (240 columns for bars, 120 spokes for radial), rows to 40 and dots to 120, NaN becomes 0. Text goes in as text. Colors go through the style object. There are no embedded images.
- Component props that end up in a style (`color`, sizes, an `enter` easing, colors inside lists such as book or palette colors) pass the same value test as theme tokens. An unsafe value is dropped and the component keeps its default look. So is a list or an object in place of a text or a number. This matters most on the server, where a style value is written into the markup as text. Your own `style` prop is passed through as you wrote it.
- Picture props accept `http:` and `https:` addresses, paths on the same site, `blob:` addresses and png, jpeg, webp, gif or avif data. Anything else, `javascript:` included, is dropped.
- The package has no runtime dependencies.

Throw-on-invalid is deliberate: a bad value fails loudly where you call it and never reaches the page. Wrap calls in `try`/`catch` when the input is not yours, and do not rely on this check as your only input validation.

## How it fits together

```
lib/tokens.ts     token names, default dark and light values, toVars, toCss, input checks
lib/theme.tsx     createTheme, defineTheme, applyTheme, registerTheme, <Theme>, contrast helpers
lib/element.ts    <cap-theme> custom element
lib/styles.css    "Tokens" (defaults per mode), "Themes" (built-ins), "Materials", "Panel", "Utilities"
lib/tailwind.js   Tailwind v3 preset      lib/tailwind.css   Tailwind v4 theme
lib/motion.ts     shared props, including material and colorMode
lib/panel.ts      tone, color and radius props for Chat, App and Landing
lib/app.tsx       ThemeSwitcher
```

Resolution order, strongest first: a component prop (`color`, `radius`), the nearest `data-cap-*` attribute or inline variables, the page-level attributes, the defaults in `styles.css`.

## Checks

`node theme-check.mjs` in the website repository (with the dev server running) checks that the following hold. Set `BROWSER=webkit` or `BROWSER=firefox` to run the browser part in Safari's or Firefox's engine:

- `createTheme` keeps all three contrast limits in both modes,
- `defineTheme` merges partial tokens,
- unsafe names, values, fonts and selectors are refused,
- the CLI refuses path tricks and writes the shared theme file,
- glass-by-design components follow material and mode,
- `<cap-theme>` and `cap-surface` read the tokens and ignore bad attributes,
- the nearest material and mode win when they are nested,
- the Tailwind preset handles both opacity forms,
- switching mode changes the surface,
- switching theme changes the accent,
- `glass` blurs and `plain` does not,
- the Theme Switcher sets the three attributes.

## Tested

The gallery checks run from the website repository, which includes this library as a submodule. The consumer checks run from either one:

```
npm test                  # website: every gallery check in Chrome, WebKit (Safari) and Firefox
BROWSERS=webkit npm test  # website: one engine only
npm run test:consumers    # installs the packed library into real projects
ANGULAR=1 npm run test:consumers   # also creates an Angular project (slow, downloads a lot)
```

`npm test` starts the dev server itself if it is not running. `test:consumers` runs `npm pack`, installs exactly what would be published into a fresh temp folder per project, builds it and checks it in Chrome, WebKit and Firefox:

| Project                | What is checked                                                                                                                                          |
| ---------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Vue 3 + Vite           | `<CapTheme>` follows its props, unsafe names are refused, the Svelte action works and cleans up; every component draws, with slots, events and `v-model` |
| Svelte 5 + Vite        | `use:capTheme` updates and cleans up, `<cap-theme>` works; every component draws, with snippets, events and `bind:`                                      |
| Angular 19             | `<cap-theme>` with bindings, a theme object set as a property, unsafe attributes ignored                                                                 |
| React server rendering | importing and rendering on the server touches no `window`, unsafe names throw, all exports load                                                          |
| Tailwind v3 and v4     | the preset and variants compile, no `NaN`                                                                                                                |

Tests are in `tests/consumers`. Not tested: real Safari on a Mac or iPhone (WebKit through Playwright is the same engine but not the same build), phones, and sounds.
