# Changelog

What changed in each version of `capitano-ui`. While it is in beta, names and props can still change between versions.

## 0.1.0-beta.4 (2026-12-30)

### Check when you update

- **Light or dark:** on a page with no theme, parts now follow the page's `color-scheme`, which is light unless you set it. Before, some started dark and some light. Put `data-cap-mode="dark"` on `<html>` to keep everything dark.
- **`MorphSwitch`** is a real checkbox now: `<label class="cu-switch"><input type="checkbox" role="switch"><i></i>…`. It was a `<button>`. CSS and tests that look for the button have to follow. In Svelte, bind it with `bind:checked`, as `Checkbox`. `bind:value` is now the value that a form sends.
- **`SlidingTabs`** has no `<i>` marker any more. The open tab draws it with `::before`. Items with an address are links in a `<nav>`.
- **`TextField`** has no placeholder unless you set one.
- **`Avatar`** is darker, so that its white initials can be read on every hue. Before, they had a contrast of 1.6:1 on the lightest one. A photo has no fill behind it, which shows where the photo is see-through. `--av-from` and `--av-to` set the two colors yourself.
- **`CommandMenu`** shows a ring around its field while it has the focus.
- **Names of fields:** the note under a `MorphSwitch`, `Checkbox` or radio is no longer part of its name. Screen readers say it after the name, once. Tests that look a field up by its name and its note together have to follow.
- **`TextField`** for a password: the button is called "Show password" or "Hide password", and has no `aria-pressed`.
- **`Tooltip`:** in new browsers the words of a tooltip are `position: fixed` and tied to their button, so that they stay on the screen. CSS that moved them with `left`, `top` or `translate` has to use `position-area` and `margin`.
- **Plain buttons and motion in a card, a dialog and other parts that hold your content** are up to your page now. The library takes the look of the browser off your own `<button>`s there no longer, gives them no hand cursor, and does not stop your transitions and animations for people who asked for less motion. If you relied on that, add it to your styles, with `cursor: pointer` and `@media (prefers-reduced-motion: reduce)`. [HTML.md](HTML.md) names these parts.
- **Copied CSS files:** `css/progress-ring.css`, `css/avatar-group.css` and others now `@import` the file of the part they build on, in place of a copy. Keep the files of the `css` folder together.

### Added

- **Plain HTML.** [HTML.md](HTML.md) has the markup of over 30 parts for pages that a server writes. They look right with `styles.css` alone, and are real links, fields, `<dialog>` and `<details>`. The optional `html.js` adds what styles cannot do: arrow keys, dropped files, toasts from a server, and dialogs and popovers in older browsers. The class names and the markup in that guide are public from now on, and changes to them are listed here.
- **Forms:** `SelectField`, `RangeField`, `NumberField`, `CodeField`, `SearchBox`, `Toggle`, `ToggleGroup`, `SegmentedControl`, `Chips`, `Swatches`, `FileDrop`, `FileButton` and `FormErrors`.
- **Over the page:** `Dialog`, `Popover` and `Toaster`. `toast()` shows a message from any script, and a `cap-toast` event does it from a server. A toast can have an Undo button that posts a form, and can stay until it is closed.
- **Content:** `Notice`, `List`, `Table`, `Card`, `Section`, `Disclosure`, `EmptyState`, `Pagination`, `LoadMore`, `Breadcrumbs`, `Steps`, `Facts`, `KeyHint`, `ProgressBar`, `ProgressRing` `Skeleton`, `Stat`, `PageHeader`, `Toolbar` and `ErrorText`.
- `Card` with `look="bare"`: only the fill, the corners and the shadow, for content with a layout of its own.
- **A navigation bar of glass:** `Toolbar` with `look="glass"` and `sticky`, with `SlidingTabs` in it. `PageHeader` has the same looks.
- `Mosaic`, a background of squares in eight patterns, or drawn from your own numbers. `look="ground"` lays nothing out, for a layout of your own.
- `DotFigure` and `dotSvg()`, numbers and small charts from dots as one SVG that needs no script. The signs are also in `dot-signs.json`, for servers in other languages.
- `Button` with two more variants: `surface`, for a button on a picture, and `link`.
- `IconButton`, with a name for screen readers that TypeScript asks for, and `tone="danger"` on `Button`.
- `RadioGroup` as cards or pictures with `look`, and with `hint`, `error` and `required`. Options with a `group` sit under a heading, and what you put inside the group is one more item after the last option, such as a button to upload a picture.
- `TextField` with `full` and with `grow`, for a text area as tall as its text. Near the limit of `maxLength` it says how many letters are left.
- `TextField` and `SelectField` with `look="line"`, for a line under the field in place of a box.
- `Dialog` with a `grip` to pull a sheet shut, `pull` to let its header do the same, and `phone="sheet"` to make any dialog a sheet on a phone.
- `Checkbox` with `error`.
- `SlidingTabs` with links, icons and counts. A long row scrolls sideways, and `orient="vertical"` makes a column. `vertical-wide` makes one only on a wide screen.
- `MorphSwitch` with `checked`, `name`, `value`, `hint`, `error` and `side`.
- `Accordion` items with an icon, a note and a count.
- `DropMenu` with your own `trigger`, a mark on the current item, items that post a form, items with a `note`, and items under a heading with `group`.
- `CommandMenu` with results from a server: `remote`, `loading` and `onQuery`. The row someone reached stays chosen when new rows arrive, Home and End work, and `clip` ends long rows in dots.
- `Tooltip` in plain HTML, with styles alone.
- New tokens: `--cu-control-height` makes buttons, fields and choices at least as tall as you say. `--cu-plate-radius`, `--cu-plate-shadow`, `--cu-list-radius`, `--cu-tabs-min`, `--cu-menu-bg`, `--cu-command-height`, `--cap-danger-fill` and many more are in [THEMING.md](THEMING.md#tokens-of-single-parts).
- `AvatarGroup` with a `total`.
- `styles.min.css`, for a `<link>` to a CDN.

### Changed

- `elements.js` is minified. It has more parts in it and is about 89 KB (gzip).
- The basic styles of a part now apply wherever its `cu-` class stands among the classes of an element: `class="mine cu-btn"` works as `class="cu-btn mine"` does. Before, the `cu-` class had to come first.
- `Avatar` and the count of an `AvatarGroup` take their sheen and edge from `--cap-sheen` and `--cap-edge`, as the other parts do.
- The rows of a `RadioGroup` are kept apart by a margin on each row, and no longer by `gap`. A `gap` of your own on `.cu-radio` now only sets the space between columns.

### Fixed

- `CommandMenu` follows the mouse only when it moves. Rows that appeared under a resting mouse took the place of the one the arrow keys had reached.
- `DropMenu` gives the focus to its list at once when a key opens it. On a slow computer, a key pressed right after the down arrow was lost.
- With less motion, a waiting button, `LoadMore` and a `ProgressBar` without a value stood still and looked finished. They now move in slow steps.
- **Forced colors,** such as the contrast themes of Windows: the pressed `Button`, the focus of a field, the chosen row of a `CommandMenu` and the focused row of a `DropMenu` could not be seen, as fills and shadows are not drawn there. They have a line or a color of the system now.
- The words of a `Tooltip` no longer leave the screen in browsers with anchor positioning.
- A disabled plain button in a part no longer shows the hand of a button that can be pressed.
- A disabled solid `Button` has no glow.
- `SelectMenu` and the other parts start in the same mode on a page with no theme.
- The text of an error is easier to read in light mode.
- In Safari, the label of a `RadioGroup` was too close to its options. It is now as far above them as in other browsers.
- On a right-to-left page, the titles of an `Accordion`, the rows of a `CommandMenu` and the count of a `TextField` are at the start of the line, and the status dot of an `Avatar` is at its end.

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
