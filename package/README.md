<h1 align="center">
  <a href="https://github.com/bishrulhaq/capitano-ui"><img src="https://raw.githubusercontent.com/bishrulhaq/capitano-ui/main/docs/images/hero-color.webp" width="98.5%" alt="Capitano UI: animated, themeable components for React, Vue and Svelte"></a>
</h1>

<p align="center">
  <img alt="React 18 or later" src="https://img.shields.io/badge/React-18%2B-087ea4?style=flat-square&logo=react&logoColor=white">
  <img alt="Vue 3.3 or later" src="https://img.shields.io/badge/Vue-3.3%2B-2f9e6e?style=flat-square&logo=vuedotjs&logoColor=white">
  <img alt="Svelte 5.16 or later" src="https://img.shields.io/badge/Svelte-5.16%2B-ff3e00?style=flat-square&logo=svelte&logoColor=white">
  <img alt="Types included" src="https://img.shields.io/badge/Types-included-3178c6?style=flat-square&logo=typescript&logoColor=white">
  <a href="https://github.com/bishrulhaq/capitano-ui/actions/workflows/ci.yml"><img alt="Test status" src="https://img.shields.io/github/actions/workflow/status/bishrulhaq/capitano-ui/ci.yml?branch=main&style=flat-square&label=tests"></a>
  <img alt="MIT license" src="https://img.shields.io/badge/license-MIT-b43fb0?style=flat-square">
</p>

<p align="center">
  <a href="https://github.com/bishrulhaq/capitano-ui">GitHub</a> &nbsp;·&nbsp;
  <a href="https://github.com/bishrulhaq/capitano-ui/blob/main/README.md#whats-inside">Components</a> &nbsp;·&nbsp;
  <a href="https://github.com/bishrulhaq/capitano-ui/blob/main/THEMING.md">Theming</a> &nbsp;·&nbsp;
  <a href="https://github.com/bishrulhaq/capitano-ui/issues">Issues</a>
</p>

Over 130 animated components for chat, agents, dashboards and landing pages, with 320 icons, dot-matrix charts and a theme system. Written in TypeScript, with no runtime dependencies beyond your framework.

<p align="center">
  <a href="https://github.com/bishrulhaq/capitano-ui"><img src="https://raw.githubusercontent.com/bishrulhaq/capitano-ui/main/docs/images/agents-color.webp" width="61.6%" alt="Agents: three Shipmate avatars, agent steps and thinking signals"></a>
  <a href="https://github.com/bishrulhaq/capitano-ui"><img src="https://raw.githubusercontent.com/bishrulhaq/capitano-ui/main/docs/images/icons-color.webp" width="36.5%" alt="Icons: one set drawn plain, duet, shaded and 3D"></a>
  <br>
  <a href="https://github.com/bishrulhaq/capitano-ui"><img src="https://raw.githubusercontent.com/bishrulhaq/capitano-ui/main/docs/images/chat-color.webp" width="36.5%" alt="Chat: a streamed reply and a prompt box"></a>
  <a href="https://github.com/bishrulhaq/capitano-ui"><img src="https://raw.githubusercontent.com/bishrulhaq/capitano-ui/main/docs/images/charts-color.webp" width="61.6%" alt="Charts: dot-matrix area, bars and gauge"></a>
  <br>
  <a href="https://github.com/bishrulhaq/capitano-ui"><img src="https://raw.githubusercontent.com/bishrulhaq/capitano-ui/main/docs/images/controls-color.webp" width="61.6%" alt="Controls: a focus timer, a dial and a water meter"></a>
  <a href="https://github.com/bishrulhaq/capitano-ui"><img src="https://raw.githubusercontent.com/bishrulhaq/capitano-ui/main/docs/images/glass-color.webp" width="36.5%" alt="Glass: a folder and a toast over a mosaic"></a>
  <br>
  <a href="https://github.com/bishrulhaq/capitano-ui"><img src="https://raw.githubusercontent.com/bishrulhaq/capitano-ui/main/docs/images/themes-color.webp" width="36.5%" alt="Themes: the same parts in dark and light"></a>
  <a href="https://github.com/bishrulhaq/capitano-ui"><img src="https://raw.githubusercontent.com/bishrulhaq/capitano-ui/main/docs/images/app-color.webp" width="61.6%" alt="App: a command menu, a ring chart and an accordion"></a>
  <br>
  <a href="https://github.com/bishrulhaq/capitano-ui"><img src="https://raw.githubusercontent.com/bishrulhaq/capitano-ui/main/docs/images/motion-color.webp" width="98.5%" alt="ThinkingBloom, AsciiKnot, DotOrb and AsciiDonut moving side by side"></a>
</p>

<p align="center"><sub>Every picture is made from the real components, in dark and light mode.</sub></p>

## Install

```sh
npm install capitano-ui@beta
```

React needs version 18 or later. This is a beta: names and props can still change between versions.

## Quick start

Import the stylesheet once in your app, then use any component by name.

```tsx
"use client";
import { WaveSlider, RippleButton } from "capitano-ui";
import "capitano-ui/styles.css";

export function Controls() {
  return (
    <>
      <WaveSlider label="Gain" initial={42} onChange={console.log} />
      <RippleButton onClick={() => console.log("Saved")}>Save</RippleButton>
    </>
  );
}
```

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

Supply your own media URLs for `CardStack` and `GlassPlayer`.

## Vue and Svelte

Every component is in all three frameworks, with the same names and props. You do not need React. Vue 3.3 and Svelte 5.16 are the oldest versions that work. To draw a component with a `bind:` on a server, use Svelte 5.32 or later.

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

Content goes in slots or snippets, and `v-model` or `bind:value` works wherever there is a value. In Vue the theme wrapper is called `CapTheme`. Most components run on a small copy of Preact that is part of the package: the first one adds about 9 KB (gzip) and the others share it. With server rendering they are drawn in the browser. The [full guide](https://github.com/bishrulhaq/capitano-ui#vue-svelte-and-plain-javascript) has the details.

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

[HTML.md](https://github.com/bishrulhaq/capitano-ui/blob/main/HTML.md) has the markup of every such part, and `html.js` adds arrow keys, dropped files and toasts to them.

Attributes are the props (`confirm-label="Yes"`), with lists as JSON. Callbacks are events: `onSelect` is `cap-select`, with the value in `event.detail`. `elements.js` has every component in it, about 89 KB (gzip). With a bundler, take only what you use: `import "capitano-ui/elements/select-menu"`. The [full guide](https://github.com/bishrulhaq/capitano-ui#plain-html-and-any-server-language) has the details.

## Theming

Five built-in themes, dark and light modes and five surface materials. Set them on any element, or build a theme from one color:

```tsx
import { createTheme, applyTheme } from "capitano-ui";

const brand = createTheme({ name: "brand", accent: "#ff6a2b" });
applyTheme(brand, { mode: "dark", material: "glass" });
```

Set `--cu-accent` on an ancestor to change the highlight color. Set `--cu-inverse` for the text on the selected tab. Use the color prop to customize each canvas. Reduced motion is respected automatically. The [theming guide](https://github.com/bishrulhaq/capitano-ui/blob/main/THEMING.md) has the full list of tokens.

## Editable source

Once installed, run `npx capitano-ui list` to see component names. Run `npx capitano-ui add glass-weather wave-slider --dry-run` to check the paths, then omit `--dry-run` to write the files. Run from your app root. Local changes are preserved.

```tsx
import { GlassWeather } from "./components/capitano/glass-weather";

export default function Example() {
  return (
    <GlassWeather
      place="Dolomites, Italy"
      temperatures={[18, 16, 15, 13, 12]}
    />
  );
}
```

## Agent status

Use ThoughtHalo, PixelMind or AgentSteps to display progress from your own agent events. The status is announced politely. All three support thinking, pondering, searching, researching, writing, waiting, complete and error. The optional label overrides the phase text.

```tsx
import { ThoughtHalo, type AgentPhase } from "capitano-ui";
import "capitano-ui/styles.css";

export function ReplyStatus({ phase }: { phase: AgentPhase }) {
  return <ThoughtHalo phase={phase} />;
}
```

Use AgentSteps for a plan, search and write sequence. Its waiting and error states leave all steps unmarked when progress is unknown.

## ASCII icons

Use `AsciiIcon` for React or `asciiText("heart", "plain")` for monospaced text. The 320 masks in `iconSets` are grouped by category. For editable source use `npx capitano-ui add ascii-icon` once the package is installed.

```tsx
import { AsciiIcon } from "capitano-ui";
import "capitano-ui/styles.css";

export const Badge = () => (
  <AsciiIcon
    name="heart"
    mode="3d"
    size={72}
    color="#ff733e"
    label="Favorite"
  />
);
```

Modes are plain, shaded and 3d. Use label for meaningful icons and omit it for decoration. The depth and gradients require CSS. Plain text copies contain characters only.

### Agent component directory

| Area    | Exports                                                                     |
| ------- | --------------------------------------------------------------------------- |
| Signals | PhaseShift, OrbitTrace, SpectrumVoice, RadarSweep, NeuralMesh, TokenCascade |
| Motion  | PrismLoop, InkPulse                                                         |

Signals and motion components accept the same phase and label props as ThoughtHalo. Once the package is installed, use `npx capitano-ui add orbit-trace prism-loop ink-pulse` for editable source.

Use `<PhaseShift phase="pondering" />` when comparing options. Use `searching` for finding sources and `researching` for reading them. Only show these states while the corresponding operation is active. The library never advances phases on a timer.

## License

MIT, © 2026 Bishrul Haq. A few icon drawings come from Lucide and Feather; their licenses are in `THIRD-PARTY-NOTICES.txt`.
