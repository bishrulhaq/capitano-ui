# Changelog

What changed in each version of `capitano-ui`. While it is in beta, names and props can still change between versions.

## 0.1.0-beta.3 (2026-12-29)

### Added

- Every component as an HTML tag, from `capitano-ui/elements`: `<cap-button>`, `<cap-select-menu>`, `<cap-modal>` and so on. They work with any framework or server language, take part in forms, and need no build step. `elements.js` is one file for a `<script>` tag, and `capitano-ui/elements/button` is a single component for a bundler.
- `Button` takes an `href`, and so do the items of `DropMenu` and the commands of `CommandMenu`. Only web, mail and phone addresses and paths on the same site are let through.
- `--cap-edge`, `--cap-sheen`, `--cap-fill` and `--cap-frost` set the line, the highlight, the fill and the blur of the everyday controls, for a design without outlines.

### Fixed

- `Button` no longer has a thin dark line along the top and a light one along the bottom.
- An unknown name in `enter`, `phase`, `state`, `charm` or `sound`, such as one from data, no longer stops the component.
- A huge number in `ticks`, `bars`, `rows`, `cols`, `slices` or `decimals` no longer freezes or breaks the page.
- `ScrollReveal` no longer reports an error when it is taken away while it is starting.
- `PromptBox`, `ToolCall`, `CipherText`, `ScrollReveal` and `DropMenu` follow a speed, a time or an `align` that changes while they are running or open.

### Changed

- The React components live in one module per group. What the package exports is the same.

## 0.1.0-beta.2 (2026-12-27)

### Added

- Every component in Vue and Svelte, from `capitano-ui/vue` and `capitano-ui/svelte`, with slots or snippets, events, `v-model` or `bind:value`, and types. React is not needed.
- Links to the repository, and a new npm page.

### Security

- **Server rendering:** a list or an object from JSON in place of a color or a size got past the check for style values, and could add CSS to the page, such as a background picture from another site. Only text and finite numbers are let through now. Version 0.1.0-beta.1 has this gap, so update if you render on a server and pass data from users into props.
- A style or theme value with an open bracket or quote is refused, as it would swallow the rules after it.

### Changed

- `applyTheme` puts back a mode or material that an earlier call set when the new call leaves it out.
- `ThemeSwitcher` starts from the theme of the page, and changes the page and calls `onChange` only when something is picked.
- `WaveSlider`, `TickSlider`, `MorphSwitch`, `SlidingTabs`, `ImageReveal`, `TideMeter` and `MoodGlass` follow `initial` when it is changed later.
- `CapTheme` in Vue ignores an invalid theme name with a warning, as `<cap-theme>` does.
- `capIconText` gives the pixel drawing where there is one, so it also works on a server.

### Fixed

- `WaveSlider` and `TickSlider` take their color from the theme.
- `DotCounter`, `VoiceDots` and `SlidingTabs` no longer let their content stick out of a narrow space.
- The restart button of `ReasoningTrace` is wide enough to tap.
- Themes: `createTheme` takes an accent without its `#`, `theme.css()` works with a list of selectors, contrast is right on middle grays, `Box` uses its `material`, and `<cap-theme>` keeps a theme that was set before it was defined.
- Forms: a busy submit `Button` does not send its form, a mixed `Checkbox` stays mixed after a click, `DialKnob` works with decimal steps, and `SelectMenu` and `DropMenu` close on a second click.
- `HoldButton` no longer confirms after the focus has left, and `Modal` closes only on a press that starts and ends outside it.
- Screen readers: sliders have a name, `Tooltip` describes its button, and changes in `TextField`, `TideMeter`, `PaletteFan` and `LiquidToast` are read out. `Marquee` items are read once, and `DotArea` tells its real range.
- The keyboard focus stays in `ToolCall`, `MorphPill` and `TideMeter` when a button goes away.
- `VoiceDots`, `SlidingTabs`, `GlassPlayer` and `MeadowCard` follow props that change later.
- `DitherShape` with a dot of 0 and `DotCounter` with odd numbers no longer break the page. `ToastStack`, `SegmentRing` and `CommandMenu` handle empty lists and other edge cases.
- `DitherShape`, `NeedleField` and `VoiceDots` stand still off the screen, which saves power.
- Canvas drawings and `NumberTicker` no longer stay blank on a slow machine that reports late what is in view.
- `ScrollReveal` shows blocks that are taller than its frame, and a hovered `GlassFolder` stays open on a click.
- React 18: the lists of `SelectMenu` and `DropMenu` open in the right place and tell their state, and the closed card of `MorphPill` cannot be reached with the keyboard.
- `CapIcon` and `AsciiIcon` with an unknown name draw nothing, and no longer break the page.
- `FocusDial` checks its accent color as the other components do.
- Vue: `.once` works on the events of a component.
- Icons keep a `style` with your own CSS variables, and the character styles of `CapIcon` have their gradient again.

## 0.1.0-beta.1 (2026-12-27)

The first public version: over 100 React components with icons, charts, layout pieces and a theme system. The theme layer, the canvas drawings, the charts and the layout pieces also work in Vue, Svelte and plain JavaScript.
