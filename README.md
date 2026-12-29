<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/images/hero-dark.webp">
    <img src="docs/images/hero-light.webp" width="98.5%" alt="Capitano UI: animated, themeable components for React, Vue and Svelte">
  </picture>
</p>

<p align="center">
  <a href="https://www.npmjs.com/package/capitano-ui"><img alt="npm beta version" src="https://img.shields.io/npm/v/capitano-ui/beta?style=flat-square&label=npm&labelColor=0b0b0d&color=3a3a40"></a>
  <a href="https://github.com/bishrulhaq/capitano-ui/actions/workflows/ci.yml"><img alt="CI status" src="https://img.shields.io/github/actions/workflow/status/bishrulhaq/capitano-ui/ci.yml?branch=main&style=flat-square&label=tests&labelColor=0b0b0d"></a>
  <a href="LICENSE"><img alt="MIT license" src="https://img.shields.io/npm/l/capitano-ui?style=flat-square&labelColor=0b0b0d&color=3a3a40"></a>
  <a href="https://www.npmjs.com/package/capitano-ui"><img alt="Types included" src="https://img.shields.io/npm/types/capitano-ui?style=flat-square&labelColor=0b0b0d&color=3a3a40"></a>
</p>

<p align="center">
  <a href="#quick-start">Quick start</a> &nbsp;·&nbsp;
  <a href="#whats-inside">What's inside</a> &nbsp;·&nbsp;
  <a href="#vue-svelte-and-plain-javascript">Vue and Svelte</a> &nbsp;·&nbsp;
  <a href="#plain-html-and-any-server-language">Plain HTML</a> &nbsp;·&nbsp;
  <a href="THEMING.md">Theming</a> &nbsp;·&nbsp;
  <a href="#development">Development</a>
</p>

Over 130 animated components for chat, agents, dashboards and landing pages, with 320 icons, dot-matrix charts and a theme system. Written in TypeScript, with no runtime dependencies beyond your framework.

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/images/agents-dark.webp">
    <img src="docs/images/agents-light.webp" width="61.6%" alt="Agents: three Shipmate avatars, agent steps and thinking signals">
  </picture>
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/images/icons-dark.webp">
    <img src="docs/images/icons-light.webp" width="36.5%" alt="Icons: one set drawn plain, duet, shaded and 3D">
  </picture>
  <br>
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/images/chat-dark.webp">
    <img src="docs/images/chat-light.webp" width="36.5%" alt="Chat: a streamed reply and a prompt box">
  </picture>
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/images/charts-dark.webp">
    <img src="docs/images/charts-light.webp" width="61.6%" alt="Charts: dot-matrix area, bars and gauge">
  </picture>
  <br>
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/images/controls-dark.webp">
    <img src="docs/images/controls-light.webp" width="61.6%" alt="Controls: a focus timer, a dial and a water meter">
  </picture>
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/images/glass-dark.webp">
    <img src="docs/images/glass-light.webp" width="36.5%" alt="Glass: a folder and a toast over a mosaic">
  </picture>
  <br>
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/images/themes-dark.webp">
    <img src="docs/images/themes-light.webp" width="36.5%" alt="Themes: the same parts in dark and light">
  </picture>
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/images/app-dark.webp">
    <img src="docs/images/app-light.webp" width="61.6%" alt="App: a command menu, a ring chart and an accordion">
  </picture>
  <br>
  <img src="docs/images/motion.webp" width="98.5%" alt="ThinkingBloom, AsciiKnot, DotOrb and AsciiDonut moving side by side">
</p>

<p align="center"><sub>Every picture is made from the real components. They come in color: these use a black and white theme and a gray filter.</sub></p>

## Quick start

```sh
npm install capitano-ui@beta
```

```tsx
"use client";
import { Shipmate, PromptBox } from "capitano-ui";
import "capitano-ui/styles.css";

export default function Chat() {
  return (
    <>
      <Shipmate
        look="matrix"
        shape="helm"
        state="listening"
        label="Assistant"
      />
      <PromptBox onSend={(text) => console.log(text)} />
    </>
  );
}
```

Or copy a component's source into your project and make it yours:

```sh
npx capitano-ui@beta add dot-gauge
```

> [!NOTE]
> This is a beta. Names and props can still change between versions.

## What's inside

| Area     | Components                                                                                  |
| -------- | ------------------------------------------------------------------------------------------- |
| Agents   | `Shipmate`, `AgentSteps`, `ThoughtHalo`, `PixelMind`, `NeuralMesh`, `OrbitTrace` and more   |
| Chat     | `PromptBox`, `StreamMessage`, `ReasoningTrace`, `ToolCall`, `CodeBlock`, `VoiceDots`        |
| App      | `CommandMenu`, `Modal`, `ToastStack`, `SelectMenu`, `Accordion`, `Tooltip` and more         |
| Controls | `Button`, `TextField`, `Checkbox`, `FocusDial`, `DialKnob`, `WaveSlider` and more           |
| Forms    | `SelectField`, `Chips`, `SegmentedControl`, `FileDrop`, `NumberField`, `CodeField` and more |
| Content  | `Dialog`, `Popover`, `Notice`, `List`, `Table`, `Pagination`, `Steps`, `Skeleton` and more  |
| Charts   | `DotArea`, `DotBars`, `DotGauge`, `DotRadial`, `DotReadout`, `SegmentRing`                  |
| Glass    | `GlassFolder`, `GlassPlayer`, `GlassWeather`, `GlassDock`, `LiquidToast`                    |
| Landing  | `BentoGrid`, `Marquee`, `NumberTicker`, `ScrollReveal`, `SpotlightCard` and more            |
| Canvas   | `AsciiKnot`, `AsciiGlobe`, `DotOrb`, `ThinkingBloom`, `StarWarp`, `AuroraVeil` and more     |
| Layout   | `Stack`, `Grid`, `Split`, `Box`, `Text`, `Divider`, `Spacer`                                |

All of them work in React, Vue and Svelte. The canvas drawings, the charts, `Shipmate`, the layout pieces and the theme layer also work in plain JavaScript.

## Motion and style props

Every component and `AsciiIcon` accepts `enter`, `speed`, `sound`, `soundVolume`, `className` and `style`.

`sound` is off by default. Set `sound` or `sound="pop"` (click, tick, pop, blip, chime, zap, coin) to play a synthesized effect on tap or click. No audio files are needed. `playSound("coin")` is also exported.

```tsx
<CardStack items={items} enter="blur-up" speed={1.5} spread={24} tilt={0.5} />
<GlassFolder title="Brand" files={files} enter={{ preset: "fade-left", duration: 1 }} trigger="hover" />
<AsciiIcon name="heart" mode="3d" animate="pulse" />
```

Each component also has its own movement props. They are listed under Props on its page, with live controls above the code.

## Chat, app and landing components

- Chat: `PromptBox`, `StreamMessage`, `ReasoningTrace`, `ToolCall`, `CodeBlock`
- App: `ToastStack`, `Modal`, `CommandMenu`, `SelectMenu`, `Accordion`, `Tooltip`, `DialKnob`, `StatusCapsule`, `HoldButton`, `MorphPill`, `ShatterButton`, `TideLoader`
- Landing: `BentoGrid`, `SpotlightCard`, `Marquee`, `NumberTicker`, `ScrollReveal`, `SignalCard`, `DotCounter`, `DecodeButton`, `CrtScreen`, `FrostFolder`, `DitherShape`, `NeedleField`, `SegmentRing`

These also accept `tone` (`dark`, `light` or `glass`), `color` for the accent and `radius` in pixels.

## Charts and showpieces

- Charts: `DotArea`, `DotBars`, `DotGauge`, `DotRadial`, `DotReadout` (dot-matrix charts and numbers)
- Glass: `LiquidToast`; Chat: `VoiceDots`; Buttons: `PrismButton`

## Shipmate

`Shipmate` is a small animated companion for an assistant or an agent. One prop says what the agent is doing, and the face and the motion follow.

```tsx
import { Shipmate } from "capitano-ui";

<Shipmate look="jelly" state={busy ? "thinking" : "idle"} label="Assistant" />
<Shipmate look="matrix" shape="helm" state="listening" follow />
<Shipmate look="holo" shape="star" state="done" badge={3} size={40} />
```

- `look`: `jelly` (a glossy drop), `matrix` (a dark display with a face of lit dots) or `holo` (a foil sticker with a white cut edge).
- `shape`: `buoy`, `shell`, `helm`, `star` or `sail`.
- `state`: `idle`, `listening`, `thinking`, `talking`, `done`, `error` or `asleep`. Each has its own face and motion.
- `mood`: the face it rests on, `calm`, `happy`, `curious` or `sleepy`.
- `badge`: `true` for a dot, or a number for a count (up to 99).
- `follow`: the eyes follow the mouse or pen. On the dot display they move by whole dots.
- `size` in pixels (12 to 512), `color` (defaults to the theme accent), `paused`, `label`.

It is one inline SVG with no images, so it is sharp at any size and renders on the server. Eyes grow as it shrinks, so a 24 pixel avatar still has a face. It holds still when the visitor asks for less motion; the face and the badge still show the state. Screen readers hear the label, the state and the badge, for example "Assistant, thinking, 3 new".

Vue and Svelte get the same component, drawn from the same framework-free code as React:

```vue
<Shipmate look="holo" :state="state" :badge="unread" follow />
```

```svelte
<Shipmate look="matrix" {state} badge={unread} follow />
```

In plain JavaScript, `mountMate(element, options)` from `capitano-ui/core` does the same.

## Everyday controls

The plain building blocks next to the showpieces: `Button`, `TextField`, `Checkbox`, `RadioGroup`, `DropMenu`, `Badge`, `Avatar` and `AvatarGroup`. Each is a native element underneath (a real `button`, `input` or `fieldset`), so keyboard use, forms and screen readers work without extra code. `MorphSwitch`, `SlidingTabs`, `SelectMenu`, `Modal`, `Tooltip`, `ToastStack` and `Accordion` cover the rest.

| For           | Components                                                                                                                                                                                                                 |
| ------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Forms         | `SelectField`, `RangeField`, `NumberField`, `CodeField`, `SearchBox`, `Toggle`, `ToggleGroup`, `SegmentedControl`, `Chips`, `Swatches`, `FileDrop`, `FileButton`, `FormErrors`, `ErrorText`                                |
| Over the page | `Dialog`, `Popover`, `Toaster` with `toast()`                                                                                                                                                                              |
| Content       | `Notice`, `List`, `Table`, `Card`, `Section`, `Disclosure`, `EmptyState`, `Pagination`, `LoadMore`, `Breadcrumbs`, `Steps`, `Facts`, `KeyHint`, `ProgressBar`, `ProgressRing`, `Skeleton`, `Stat`, `PageHeader`, `Toolbar` |
| Drawing       | `Mosaic`, `DotFigure`                                                                                                                                                                                                      |

`Dialog` holds any content, and `Modal` is the animated question with two answers. `RangeField` is a plain slider, and `WaveSlider` the playful one.

```tsx
import { Button, TextField, Checkbox, DropMenu, Badge, Avatar } from "capitano-ui";

<TextField label="Email" type="email" error={error} maxLength={80} onChange={setEmail} />
<Checkbox label="Email me product updates" onChange={setUpdates} />
<Button loading={saving} onClick={save}>Save</Button>
<DropMenu label="Actions" items={[{ label: "Rename" }, { label: "Delete", danger: true, divide: true }]} />
<Badge tone="success" dot>Live</Badge>
<Avatar name="Ana Ruiz" src={photo} status="online" />
```

They sit straight on your page, so their text follows the page's own text color and their fills are a see-through tint of it: they read well on a light page, a dark one or a photo with no setup. Accent colors come from the theme tokens. `Badge` and `Avatar` also read four optional status colors that you can set next to the theme: `--cap-success`, `--cap-warning`, `--cap-danger` and `--cap-info`.

## Smaller installs

Importing a component by name only brings that component's code: a bundler drops the rest. An app that uses `Button` alone ships about 2 KB of Capitano UI JavaScript (gzip).

`capitano-ui/styles.css` holds the styles of every component (about 43 KB gzip, or 35 KB as `styles.min.css`). To ship less, import the shared base once and one small file per component you use:

```ts
import "capitano-ui/css/base.css"; // tokens, themes, materials and shared rules
import "capitano-ui/css/button.css";
import "capitano-ui/css/text-field.css";
```

File names are the component names in lower case with dashes (`AvatarGroup` is `avatar-group.css`). Layout pieces need only `base.css`. `npm run test:size` measures the package and fails when a size goes over its budget in `size-budget.json`.

## Layout

Seven pieces arrange everything else: `Stack`, `Grid`, `Split`, `Box`, `Text`, `Divider` and `Spacer`. They are not utility classes. Each one says what the layout is for and works the rest out from the room it is given, so there are no breakpoints to write.

```tsx
import { Stack, Grid, Split, Box, Text, Divider, Spacer } from "capitano-ui";

<Split sideWidth={220} gap="l">
  <Stack gap="s">
    <Text weight="medium">Filters</Text>
    <Divider />
    <Text tone="muted" size="s">
      12 results
    </Text>
  </Stack>
  <Grid min={180} columns={3}>
    <Box surface pad="m">
      One
    </Box>
    <Box surface pad="m">
      Two
    </Box>
    <Box surface pad="m">
      Three
    </Box>
  </Grid>
</Split>;
```

- `Stack` runs children down or across. `collapse={420}` makes a row share its width equally and turn into a column when the stack is narrower than 420 pixels.
- `Grid` makes equal columns: never narrower than `min`, never more than `columns` in a row.
- `Split` keeps a side pane at `sideWidth` while the main part can hold `minMain` percent of the row, and stacks the two when it cannot.
- `Divider` has no direction prop. It lies down in a column and stands up in a row.
- `Text` sizes `xl`, `2xl` and `3xl` grow with the container around them.

Spacing is six steps (`xs`, `s`, `m`, `l`, `xl`, `2xl`). Put `data-cap-density="compact"`, `"cozy"` or `"roomy"` on any element to tighten or loosen everything inside it. The same pieces work without React as classes and attributes from `capitano-ui/theme.css`. See [THEMING.md](THEMING.md#layout-and-spacing).

## Plain HTML, and any server language

Every component is also an HTML tag, so it works in a page from Go, PHP, Python, Ruby or a text editor, and next to any framework. There is nothing to build:

```html
<link
  rel="stylesheet"
  href="https://cdn.jsdelivr.net/npm/capitano-ui@0.1.0-beta.4/styles.min.css"
/>
<script
  type="module"
  src="https://cdn.jsdelivr.net/npm/capitano-ui@0.1.0-beta.4/elements.js"
></script>

<form method="post" action="/notes">
  <cap-text-field label="Title" name="title" required></cap-text-field>
  <cap-select-menu
    label="Subject"
    name="subject"
    options='[{ "value": "bio", "label": "Biology" }]'
  ></cap-select-menu>
  <cap-button type="submit">Save</cap-button>
</form>
```

You can also copy `styles.min.css` and `elements.js` from the package to your own server. They need no other file.

Tags are drawn by a script. When the server should send the finished page, write the parts as HTML with classes. They need the style sheet only:

```html
<label class="cu-switch">
  <input type="checkbox" role="switch" name="sound" value="1" checked />
  <i aria-hidden="true"></i>
  <span>Sound<small>Plays when a timer ends</small></span>
</label>
```

[HTML.md](HTML.md) has the markup of every such part, and `html.js` adds arrow keys, dropped files and toasts to them.

| What        | How                                                                                                                                                                                     |
| ----------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Tag         | `SelectMenu` is `<cap-select-menu>`, and `CapIcon` is `<cap-icon>`                                                                                                                      |
| Props       | Attributes: `confirm-label="Yes"`, `max-length="80"`. A bare one is true, and `searchable="false"` is false. Lists and objects are JSON, and a list of words can be `items="Day, Week"` |
| From script | Properties with the names of the props: `menu.items = [...]`                                                                                                                            |
| Content     | What is between the tags. `slot="icon"` puts it in the prop of that name                                                                                                                |
| Lists       | `<p slot="items" data-title="Is it free?">Yes.</p>` adds an entry, for example to `<cap-accordion>`                                                                                     |
| Events      | `onSelect` is `cap-select`, `onConfirm` is `cap-confirm`. The value is in `event.detail`, as a list when there are several                                                              |
| Forms       | A `name` is all it takes. The value is sent with the form, and a reset puts it back. `value` and `checked` are where it starts, and as properties what it is now                        |
| Themes      | `<cap-theme theme="midnight" mode="dark" material="glass">` around it, or the `data-cap-*` attributes                                                                                   |

Good to know:

- `elements.js` has every component in it, about 89 KB (gzip). With a bundler, take only what you use: `import "capitano-ui/elements/select-menu"`. The first one is about 14 KB and the others share most of it.
- A tag is empty until the script has run. Give the ones that matter some text, such as `<cap-dot-gauge value="81">81%</cap-dot-gauge>`: components that take no content of their own replace it.
- Tags follow changes to their attributes and their content, so page updates from htmx or your own script work.
- They work under a strict Content Security Policy, with no inline script or style.
- The layout pieces need no script and have no tag. Use their [classes](THEMING.md#layout-and-spacing).
- The parts are drawn in the page and not in a shadow root, so your own CSS reaches them.

## Vue, Svelte and plain JavaScript

It is one package with an entry per framework, and every component is in all three with the same names and props.

```vue
<script setup>
import { ref } from "vue";
import { Button, Modal, TextField } from "capitano-ui/vue";
import "capitano-ui/styles.css";

const name = ref("");
</script>

<template>
  <TextField v-model="name" label="Name" />
  <Button variant="soft" @click="save">
    <template #icon><SaveIcon /></template>
    Save
  </Button>
  <Modal trigger="Delete" title="Delete it?" @confirm="remove">
    <p>This cannot be undone.</p>
  </Modal>
</template>
```

```svelte
<script>
  import { Button, Modal, TextField } from "capitano-ui/svelte";
  import "capitano-ui/styles.css";

  let name = $state("");
</script>

<TextField bind:value={name} label="Name" />
<Button variant="soft" onclick={save}>
  {#snippet icon()}<SaveIcon />{/snippet}
  Save
</Button>
<Modal trigger="Delete" title="Delete it?" onConfirm={remove}>
  <p>This cannot be undone.</p>
</Modal>
```

|                     | Vue                                | Svelte                                                                     |
| ------------------- | ---------------------------------- | -------------------------------------------------------------------------- |
| Content             | slots: default, `#icon`, `#prefix` | children and snippets: `icon`, `prefix`                                    |
| Events              | `@click`, `@select`, `@confirm`    | `onclick`, `onSelect`, `onConfirm`                                         |
| Two-way value       | `v-model`                          | `bind:value`, and `bind:checked` on `Checkbox`, `Toggle` and `MorphSwitch` |
| Content inside data | a component, `icon: SaveIcon`      | a snippet, `icon: saveIcon`                                                |
| Theme wrapper       | `CapTheme`                         | `Theme`                                                                    |

Good to know:

- Vue 3.3 and Svelte 5.16 are the oldest versions that work. You do not need React. To draw a component with a `bind:` on a server, use Svelte 5.32 or later.
- Most components are the React ones, running on a copy of [Preact](https://preactjs.com) that is part of the package. The first one adds about 9 KB (gzip) to your app and the others share it.
- With server rendering, those components are drawn in the browser. The server sends an empty place for them. Layout pieces are in the server's HTML in both frameworks.
- To change a list, assign a new one when a chart or canvas should redraw.
- In Svelte, `capitano-ui/svelte/Button.svelte` imports a single file, which starts faster in development.

### Without a component

The canvas drawings are written once in `capitano-ui/core` and each framework only mounts them, so they look the same everywhere. In Vue they also take `v-model:paused`. In Svelte they come as actions as well, for a canvas of your own:

```vue
<script setup>
import { AsciiKnot, DotOrb } from "capitano-ui/vue";
import "capitano-ui/styles.css";
</script>

<template>
  <AsciiKnot color="#6dfce4" v-model:paused="paused" />
  <DotOrb />
</template>
```

```svelte
<script>
  import { capScene, capField } from "capitano-ui/svelte";
  import "capitano-ui/styles.css";
</script>

<canvas use:capScene={{ scene: "knot", color: "#6dfce4" }}></canvas>
<canvas use:capField={{ orb: true }}></canvas>
```

The layout pieces come the same way, with every value checked first. In Svelte, use the components or the `capLayout` action:

```vue
<script setup>
import { Stack, Grid, Box, Text } from "capitano-ui/vue";
import "capitano-ui/theme.css";
</script>

<template>
  <Stack gap="m" :collapse="480">
    <Box surface pad="l"><Text as="h2" size="xl">Inbox</Text></Box>
    <Grid :min="140" :columns="3" gap="s">...</Grid>
  </Stack>
</template>
```

`app.use(CapitanoLayout)` registers them everywhere as `CapStack`, `CapGrid`, `CapSplit`, `CapBox`, `CapText`, `CapDivider` and `CapSpacer`.

```svelte
<script>
  import { capLayout } from "capitano-ui/svelte";
  import "capitano-ui/theme.css";
</script>

<div use:capLayout={{ piece: "stack", gap: "m", collapse: 480 }}>
  <section use:capLayout={{ piece: "box", surface: true, pad: "l" }}>
    ...
  </section>
</div>
```

In plain JavaScript, `layoutParts("stack", { gap: "m" })` from `capitano-ui/core` returns the element name, class, attributes and CSS variables to set.

```js
import { mountScene } from "capitano-ui/core";
const scene = mountScene(canvas, "knot", { color: "#6dfce4" });
scene.update({ paused: true });
scene.destroy();
```

The dot charts and Voice Dots work the same way. Every dot, label and pointer position is worked out in one framework-free module, so the three frameworks draw the same chart and share the same limits and checks:

```vue
<script setup>
import { DotBars, DotGauge, DotReadout, VoiceDots } from "capitano-ui/vue";
import "capitano-ui/styles.css";
</script>

<template>
  <DotBars :data="[20, 30, 40]" :min="15" :max="40" unit="dB" />
  <DotGauge :value="81" caption="Ready to train" />
  <DotReadout value="7:21" />
  <VoiceDots v-model:listening="listening" :level="micLevel" />
</template>
```

Also `DotArea` and `DotRadial`. `app.use(CapitanoCharts)` registers all five charts.

```svelte
<script>
  import { capDots, capVoice } from "capitano-ui/svelte";
  import "capitano-ui/styles.css";
</script>

<div
  use:capDots={{ chart: "bars", data: [20, 30, 40], min: 15, max: 40 }}
></div>
<span use:capDots={{ chart: "readout", value: "7:21" }}></span>
<canvas use:capVoice={{ listening: true, level: micLevel }}></canvas>
```

`chart` is `"readout"`, `"area"`, `"bars"`, `"gauge"` or `"radial"`; the other options are the React props of that chart, plus `color`, `radius`, `tone` and `material` for the panel. `capVoice` runs only the meter of Voice Dots, on a canvas you size with CSS, so you can build your own buttons around it.

In plain JavaScript, `mountDots(element, "bars", options)` and `mountVoice(canvas, options)` from `capitano-ui/core` do the same and return `update` and `destroy`. `dotChart("bars", options)` returns the chart as a tree of plain objects if you want to draw it yourself.

The CLI copies a component into your project to edit. React has the source of every component. For Vue and Svelte it covers the canvas drawings; import the others from the package.

```sh
npx capitano-ui add ascii-knot           # React
npx capitano-ui add ascii-knot --vue
npx capitano-ui add ascii-knot --svelte
npx capitano-ui list --vue               # what can be copied for Vue
```

## Capitano Icons

`<CapIcon name="search" />` draws any icon in the set: every icon is a smooth vector drawing. `variant` is `plain`, `shaded`, `3d`, `duet`, `ascii` or `ascii-3d`. Set `size`, `color`, `accent`, `charm`, `strokeWidth`, `draw` and `animate`. The package needs only React.

## Theming

Colors, radius, font, speed and surface material come from CSS variables. Switch a whole page with `data-cap-theme`, `data-cap-mode` and `data-cap-material`, build a theme from one color with `createTheme`, or use `<Theme>` and `applyTheme`. Plain HTML, Vue and Svelte can use `capitano-ui/theme.css`, the `cap-*` utility classes or the `<cap-theme>` element, and Tailwind gets a preset. See [THEMING.md](THEMING.md) for the token list, materials, contrast rules, security notes and examples.

## Development

This repository is the library source. The gallery website lives in a separate repository.

Pull requests are not open during the beta. Bug reports and ideas are welcome, see [CONTRIBUTING.md](CONTRIBUTING.md).

- `lib/` is the component source and stylesheet.
- `package/` is what gets published. `package.json`, `cli.mjs`, `README.md` and the license files there are written by hand; everything else is built.
- `registry.mjs` builds the copy-in sources used by `npx capitano-ui add <component>`.
- `parts.mjs` and `lib/parts/` make the Vue and Svelte components from the React ones. Props, slots, events and types are read from the TypeScript source, so nothing is listed by hand.
- `tests/consumers/` are real Vue, Svelte, React, Tailwind and Angular projects that install the packed library.
- `docs/images.mjs` draws the pictures above from the built components.

```sh
npm ci
npm run library          # build ./package
npm test                 # every check
npm pack ./package       # the installable tarball
```

Publish only from the `package` directory. Betas go out under the `beta` tag: `npm publish ./package --tag beta`.

### Testing

- `npm run test:unit` renders every component on the server from the built package, once with its defaults and once with hostile props (script text, `javascript:` addresses, CSS that tries to add a declaration), and checks that none of it reaches the markup.
- `npm run test:browser` opens every component in Chrome, WebKit (Safari's engine) and Firefox on a bare test page (`tests/harness`) and fails on any page or console error. In Chrome it also runs an axe-core accessibility audit (WCAG 2.2 A and AA) in dark and light mode. Findings left as they are sit in the `known` list at the top of `browser-check.mjs`, each with its reason. `A11Y_REPORT=1` prints every finding.
- `node html-check.mjs` opens every piece of HTML in [HTML.md](HTML.md) under a strict Content Security Policy: the same audit, a phone width, the small CSS files, the parts used with `html.js`, and a form with no script at all.
- `npm run test:consumers` runs `npm pack`, installs exactly what would be published into fresh Vue, Svelte, React (server rendering) and Tailwind projects and checks it there. The Vue and Svelte projects draw every component, test content, events and two-way values, and check that wrong props are type errors. Set `ANGULAR=1` to add an Angular project.
- `npm run test:size` checks the package against its size budget.
- `npm test` runs all of them. `npm run lint` runs Prettier and ESLint.

The keyboard and Studio checks for the gallery run from the website repository. See [THEMING.md](THEMING.md#tested).

## Changes and security

The [changelog](CHANGELOG.md) lists what changed in each version. Please report security problems in private, as [SECURITY.md](SECURITY.md) describes.

## License

[MIT](LICENSE), © 2026 Bishrul Haq. A few icon drawings come from Lucide and Feather; their licenses are in [THIRD-PARTY-NOTICES.txt](package/THIRD-PARTY-NOTICES.txt).
