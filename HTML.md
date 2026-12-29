# Plain HTML

Every part on this page is a piece of HTML with a class. A server can write it in any language. It looks right with the style sheet alone, and it is made of real links, fields, `<dialog>` and `<details>`, so most of it also works before a script runs.

```html
<link rel="stylesheet" href="/capitano/styles.css" />
<script type="module" src="/capitano/html.js"></script>
```

- `styles.css` holds every part, and `styles.min.css` is the same without comments and spaces. To send less, use `css/base.css` once and the file named under each part. A part with other parts in it, such as a dialog with a field, needs their files too. Keep the folders as they are in the package: `css/base.css` loads `theme.css` from the folder above it.
- `html.js` is optional. It adds what styles cannot do, for all parts at once: see [what the script adds](#what-the-script-adds). It is one file that needs no other. A bundler can import `capitano-ui/html`.
- Class names, `data-*` attributes and the markup below are public. The [changelog](https://github.com/bishrulhaq/capitano-ui/blob/main/CHANGELOG.md) lists every change to them.
- The page has its own colors. To match the theme, set `body { color: var(--cap-fg); background: var(--cap-bg) }`: many parts take the text color of what is around them.
- Colors come from the [theme](https://github.com/bishrulhaq/capitano-ui/blob/main/THEMING.md). With no theme, parts follow the `color-scheme` of the page, which is light until you set something else. `data-cap-mode="dark"` on `<html>` switches everything.
- Lines, inner highlights, field fills and blur can be switched off with `--cap-edge: transparent`, `--cap-sheen: transparent`, `--cap-fill` and `--cap-frost: none`.
- Icons are your own inline `<svg>` or `<img>`. Give a picture that only decorates `alt=""`, and an icon `aria-hidden="true"`.
- `class="cu-said"` is read out by screen readers and not shown.

These are the same parts as the components, and as the `<cap-…>` tags. Use whichever fits: tags are drawn by a script, and this markup is not.

**Actions:** [Button](#button) · [Toggle](#toggle) · [Menu](#menu) · [Popover](#popover) · [Dialog](#dialog) · [Toast](#toast) · [Command list](#command-list)

**Forms:** [Text field](#text-field) · [Select](#select) · [Checkbox](#checkbox) · [Switch](#switch) · [Radios](#radios) · [Segmented control](#segmented-control) · [Chips](#chips) · [Color swatches](#color-swatches) · [Range](#range) · [Number](#number) · [Code](#code) · [Search box](#search-box) · [File drop](#file-drop) · [Form errors](#form-errors)

**Content:** [Tabs](#tabs) · [Disclosure](#disclosure) · [Notice](#notice) · [List](#list) · [Table](#table) · [Card and section](#card-and-section) · [Mosaic](#mosaic) · [Empty state](#empty-state) · [Pagination](#pagination) · [Breadcrumbs](#breadcrumbs) · [Steps](#steps) · [Facts](#facts) · [Badge and avatars](#badge-and-avatars) · [Progress](#progress) · [Skeleton](#skeleton) · [Keyboard key](#keyboard-key) · [Dot figures](#dot-figures)

## Button

`css/button.css`

```html
<button class="cu-btn" data-variant="solid">Save</button>
<a class="cu-btn" data-variant="soft" href="/notes">All notes</a>
<button class="cu-btn" data-variant="outline" data-size="s">Rename</button>
<button class="cu-btn" data-variant="solid" data-tone="danger">Delete</button>
<button
  class="cu-btn"
  data-variant="ghost"
  data-icon
  aria-label="Add a note"
  title="Add a note"
>
  <span class="cu-btn-face">
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      stroke-width="2"
      aria-hidden="true"
    >
      <path d="M12 5v14M5 12h14" />
    </svg>
  </span>
</button>
```

`data-variant`: `solid`, `soft`, `outline` or `ghost`. `data-size`: `s`, `m` or `l`. `data-tone="danger"` works with every variant. `data-full` fills the width. A button with `data-icon` shows only an icon, so it needs an `aria-label`. Put an icon and words in a `<span class="cu-btn-face">`.

## Toggle

`css/toggle.css`, `css/toggle-group.css`

```html
<form method="post" action="/like">
  <button class="cu-toggle" name="like" value="1" aria-pressed="true">
    <span aria-hidden="true">👍</span> Like <small>12</small>
  </button>
</form>
<div class="cu-toggles" role="group" aria-label="Style">
  <button class="cu-toggle" type="button" data-quiet aria-pressed="true">
    Bold
  </button>
  <button class="cu-toggle" type="button" data-quiet aria-pressed="false">
    Italic
  </button>
</div>
```

The server, or your own script, writes `aria-pressed`. `data-loose` on the group removes its track.

## Menu

`css/drop-menu.css`

```html
<span class="cu-menu">
  <button
    class="cu-menu-trigger"
    type="button"
    popovertarget="account"
    aria-haspopup="menu"
  >
    Account
  </button>
  <div
    class="cu-menu-list"
    id="account"
    popover
    role="menu"
    aria-label="Account"
  >
    <a role="menuitem" href="/profile"><span>Profile</span></a>
    <a role="menuitem" href="/settings" aria-current="true">
      <span>Settings</span>
    </a>
    <form method="post" action="/sign-out" role="none">
      <input type="hidden" name="token" value="abc" />
      <button role="menuitem" data-divide><span>Sign out</span></button>
    </form>
    <form method="post" action="/account/delete" role="none">
      <button role="menuitem" data-danger><span>Delete account</span></button>
    </form>
  </div>
</span>
```

Opens and closes without a script. `data-divide` draws a line above a row, `data-danger` is for deleting, and a `<small>` at the end of a row is a hint. `data-align="end"` on the list lines it up with the end of the button. The script adds arrow keys, and in older browsers it also puts the list at its button.

## Popover

`css/popover.css`

```html
<span class="cu-pop">
  <button class="cu-menu-trigger" type="button" popovertarget="filters">
    Filters
  </button>
  <div
    class="cu-pop-card"
    id="filters"
    popover
    role="group"
    aria-label="Filters"
  >
    <strong>Filters</strong>
    <p>Anything can go in here.</p>
  </div>
</span>
```

`data-align="end"` on the card lines it up with the end of the button, as for a menu.

## Dialog

`css/dialog.css`

```html
<button
  class="cu-btn"
  data-variant="solid"
  type="button"
  commandfor="invite"
  command="show-modal"
>
  Invite people
</button>

<dialog
  class="cu-dialog"
  id="invite"
  closedby="any"
  aria-labelledby="invite-title"
  aria-describedby="invite-note"
>
  <header class="cu-head">
    <div>
      <h2 id="invite-title">Invite people</h2>
      <p id="invite-note">They can read and edit this project.</p>
    </div>
    <form method="dialog">
      <button class="cu-close" aria-label="Close"></button>
    </form>
  </header>
  <form method="post" action="/invite">
    <div>
      <div class="cu-input">
        <label for="invite-email">Email</label>
        <div class="cu-input-box">
          <input id="invite-email" name="email" type="email" />
        </div>
      </div>
    </div>
    <footer class="cu-acts">
      <button
        class="cu-btn"
        data-variant="ghost"
        type="button"
        commandfor="invite"
        command="close"
      >
        Cancel
      </button>
      <button class="cu-btn" data-variant="solid">Send</button>
    </footer>
  </form>
</dialog>
```

Any button on the page opens it with `commandfor` and `command="show-modal"`. New browsers do that by themselves, and the script does it in the others. For content without a form, put a `<div>` and an optional `<footer class="cu-acts">` after the header.

- `data-size`: `s`, `m`, `l` or `full`. `data-placement`: `center`, `sheet` (at the bottom) or `side`, which becomes a sheet on a phone.
- A question before something is deleted is a dialog too: `data-size="s"`, a button that closes it, and a form with a `data-tone="danger"` button. A row of a [menu](#menu) can open it with the same `commandfor`.
- When a form comes back with errors, write `<dialog class="cu-dialog" open …>`. It shows at once, and the script turns it into a modal one.
- `closedby="any"` also closes it with a click outside.

## Toast

`css/toaster.css`

```html
<div
  class="cu-toaster"
  role="region"
  aria-label="Notifications"
  aria-live="polite"
>
  <div class="cu-toastie" data-kind="success">
    <div><strong>Note deleted</strong><small>Cell structure</small></div>
    <form method="post" action="/notes/4/restore">
      <button class="cu-toastie-do">Undo</button>
    </form>
    <button class="cu-close" type="button" aria-label="Dismiss"></button>
  </div>
  <div class="cu-toastie" data-kind="error" data-life="stay" role="alert">
    <div><strong>The upload failed</strong></div>
    <button class="cu-close" type="button" aria-label="Dismiss"></button>
  </div>
</div>
```

A toast leaves after 6 seconds, or 9 with a button, by its styles alone. It waits while someone points at it or has the focus in it. `data-life="stay"` keeps it. `data-kind`: `success`, `info`, `warning` or `error`. `data-position` on the place: `bottom`, `bottom-end`, `top` or `top-end`.

With the script there are two more ways:

```js
import { toast } from "capitano-ui/html";

toast("Saved");
toast({ title: "Note deleted", kind: "success", undo: "/notes/4/restore" });
toast({ title: "You are offline", kind: "warning", life: 0 });
```

```http
HX-Trigger: {"cap-toast": {"title": "Note deleted", "undo": "/notes/4/restore"}}
```

The second is a header for htmx. Any `cap-toast` event that reaches the document works. `undo` posts to an address on your own site, with `fields` as hidden fields, for example a token.

## Command list

`css/command-menu.css`

```html
<div class="cu-command cu-panel">
  <label>
    <input
      role="combobox"
      type="text"
      name="q"
      aria-label="Search"
      aria-expanded="true"
      aria-controls="results"
      aria-autocomplete="list"
      autocomplete="off"
      placeholder="Search notes and pages"
    />
  </label>
  <div role="listbox" id="results" aria-label="Results">
    <a role="option" aria-selected="true" tabindex="-1" href="/notes/1">
      <span>Cell structure<small>Biology</small></span>
    </a>
    <a role="option" aria-selected="false" tabindex="-1" href="/notes/2">
      <span>Photosynthesis<small>Biology</small></span>
    </a>
  </div>
</div>
```

The script moves through the rows with the arrow keys and opens one with Enter. Swap the inside of the listbox while someone types, for example with `hx-get="/search" hx-trigger="input changed delay:200ms" hx-target="#results"` on the field. The first new row is marked by itself.

## Text field

`css/text-field.css`

```html
<div class="cu-input">
  <label for="title">Title<i aria-hidden="true"> *</i></label>
  <div class="cu-input-box">
    <input id="title" name="title" maxlength="80" required />
  </div>
  <div class="cu-input-foot">
    <span>Shown in your list of notes</span>
    <small data-count aria-hidden="true">0/80</small>
  </div>
</div>
<div class="cu-input" data-invalid>
  <label for="body">Text</label>
  <div class="cu-input-box">
    <textarea
      id="body"
      name="body"
      rows="3"
      aria-invalid="true"
      aria-describedby="body-error"
    ></textarea>
  </div>
  <div class="cu-input-foot"><span id="body-error">Write something</span></div>
</div>
<div class="cu-input">
  <label for="pass">Password</label>
  <div class="cu-input-box">
    <input
      id="pass"
      name="password"
      type="password"
      autocomplete="current-password"
    />
    <button
      type="button"
      data-show
      aria-label="Show password"
      aria-pressed="false"
    >
      Show
    </button>
  </div>
</div>
```

The script keeps the count, and shows the password. Words after the field, such as a unit, go in a `<span>` in the box, and so does a small `cu-btn` for a form of one line. `<small>(optional)</small>` goes in the label.

## Select

`css/select-field.css`

```html
<div class="cu-input">
  <label for="subject">Subject</label>
  <div class="cu-input-box">
    <select id="subject" name="subject">
      <option value="">Choose one</option>
      <option value="bio" selected>Biology</option>
      <option value="phy">Physics</option>
    </select>
  </div>
</div>
```

## Checkbox

`css/checkbox.css`

```html
<label class="cu-check">
  <input type="checkbox" name="news" value="1" checked />
  <i aria-hidden="true">
    <svg viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5" /></svg>
  </i>
  <span>Email me news<small>Once a month</small></span>
</label>
<label class="cu-check" data-invalid>
  <input
    type="checkbox"
    name="accept"
    value="1"
    aria-invalid="true"
    aria-describedby="accept-error"
  />
  <i aria-hidden="true">
    <svg viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5" /></svg>
  </i>
  <span>
    I accept the terms<small id="accept-error">You must accept them</small>
  </span>
</label>
```

With `data-invalid` the last `<small>` is the error. Name its `id` in `aria-describedby`, so that it is read out with the checkbox.

## Switch

`css/morph-switch.css`

```html
<label class="cu-switch" data-side="end">
  <input type="checkbox" role="switch" name="sound" value="1" checked />
  <i aria-hidden="true"></i>
  <span>Sound<small>Plays when a timer ends</small></span>
</label>
<label class="cu-switch" data-invalid>
  <input
    type="checkbox"
    role="switch"
    name="terms"
    aria-invalid="true"
    aria-describedby="terms-error"
  />
  <i aria-hidden="true"></i>
  <span>Accept the terms<small id="terms-error">Needed to go on</small></span>
</label>
<label class="cu-switch" data-disabled>
  <input type="checkbox" role="switch" name="beta" disabled />
  <i aria-hidden="true"></i>
  <span>Beta features</span>
</label>
```

`data-side="end"` puts the words first and the switch at the far side.

## Radios

`css/radio-group.css`

```html
<fieldset class="cu-radio">
  <legend>Plan</legend>
  <label>
    <input type="radio" name="plan" value="free" checked />
    <i aria-hidden="true"></i>
    <span>Free<small>One project</small></span>
  </label>
  <label>
    <input type="radio" name="plan" value="pro" />
    <i aria-hidden="true"></i>
    <span>Pro<small>Unlimited projects</small></span>
  </label>
</fieldset>
<fieldset class="cu-radio" data-look="cards">
  <legend>Room</legend>
  <label>
    <input type="radio" name="room" value="quiet" checked />
    <i aria-hidden="true"></i>
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      stroke-width="2"
      aria-hidden="true"
    >
      <path d="M20 14A8 8 0 1 1 10 4a7 7 0 0 0 10 10Z" />
    </svg>
    <span>Quiet<small>No sound at all</small></span>
  </label>
  <label>
    <input type="radio" name="room" value="social" />
    <i aria-hidden="true"></i>
    <span>Social<small>With voice</small></span>
  </label>
</fieldset>
<fieldset class="cu-radio" data-look="pictures">
  <legend>Cover</legend>
  <label>
    <input type="radio" name="cover" value="sea" checked />
    <i aria-hidden="true"></i>
    <img src="/covers/sea.webp" alt="" />
    <span>Sea</span>
  </label>
  <label>
    <input type="radio" name="cover" value="dunes" />
    <i aria-hidden="true"></i>
    <img src="/covers/dunes.webp" alt="" />
    <span>Dunes</span>
  </label>
</fieldset>
<fieldset class="cu-radio" data-look="pictures">
  <legend>Background</legend>
  <fieldset>
    <legend>Scenes</legend>
    <div>
      <label>
        <input type="radio" name="background" value="dusk" checked />
        <i aria-hidden="true"></i>
        <img src="/covers/dusk.webp" alt="" />
        <span>Dusk</span>
      </label>
      <label>
        <input type="radio" name="background" value="forest" />
        <i aria-hidden="true"></i>
        <img src="/covers/forest.webp" alt="" />
        <span>Forest</span>
      </label>
    </div>
  </fieldset>
  <fieldset>
    <legend>Colors</legend>
    <div>
      <label>
        <input type="radio" name="background" value="sky" />
        <i aria-hidden="true"></i>
        <svg viewBox="0 0 4 3" aria-hidden="true">
          <rect width="4" height="3" fill="#2f7de1" />
        </svg>
        <span>Sky</span>
      </label>
      <div class="cu-radio-more">
        <label class="cu-btn cu-file" data-variant="outline">
          <span class="cu-btn-face">Upload</span>
          <input type="file" name="picture" accept="image/*" />
        </label>
      </div>
    </div>
  </fieldset>
</fieldset>
```

`data-flow="across"` puts a plain list in a row. A `<p>` at the end is a hint, and with `data-invalid` on the fieldset it is the error.

For options under headings, give each set a `<fieldset>` of its own, with a `<legend>` and its options in a `<div>`. A picture can also be an `<svg>`, such as one filled with a color. `cu-radio-more` holds one more item after the last option: here a button to upload a picture, which needs `css/file-button.css`.

## Segmented control

`css/segmented-control.css`

```html
<fieldset class="cu-segments">
  <legend>Period</legend>
  <div>
    <label>
      <input type="radio" name="period" value="day" checked />
      <span>Day</span>
    </label>
    <label>
      <input type="radio" name="period" value="week" />
      <span>Week <small>7</small></span>
    </label>
  </div>
</fieldset>
```

`data-full` fills the width. For links between views use [Tabs](#tabs).

## Chips

`css/chips.css`

```html
<fieldset class="cu-chips">
  <legend>Topics</legend>
  <span class="cu-chip">
    <label>
      <input type="checkbox" name="topic" value="biology" checked />
      <span>Biology <small>4</small></span>
    </label>
  </span>
  <span class="cu-chip">
    <label>
      <input type="checkbox" name="topic" value="physics" />
      <span>Physics</span>
    </label>
  </span>
</fieldset>
<nav class="cu-chips" aria-label="Filters">
  <span class="cu-chip"><a href="/notes" aria-current="page">All</a></span>
  <span class="cu-chip">
    <a href="/notes?tag=exam">Exam <small>3</small></a>
    <a
      class="cu-close"
      href="/tags/exam/remove"
      aria-label="Remove the tag Exam"
    ></a>
  </span>
</nav>
```

Radios work the same way for one choice. A chip with only a `<span>` in it is a tag.

## Color swatches

`css/swatches.css`

```html
<fieldset class="cu-swatches">
  <legend>Color</legend>
  <label title="Sea">
    <input type="radio" name="color" value="sea" aria-label="Sea" checked />
    <svg viewBox="0 0 2 2" aria-hidden="true">
      <circle cx="1" cy="1" r="1" fill="#2f7de1" />
    </svg>
  </label>
  <label title="Moss">
    <input type="radio" name="color" value="moss" aria-label="Moss" />
    <svg viewBox="0 0 2 2" aria-hidden="true">
      <circle cx="1" cy="1" r="1" fill="#2f9e6e" />
    </svg>
  </label>
</fieldset>
```

The color is a `fill` and not a `style`, so it also works under a strict Content Security Policy.

## Range

`css/range-field.css`

```html
<div class="cu-range">
  <label for="volume">Volume</label>
  <output for="volume">40%</output>
  <input
    id="volume"
    name="volume"
    type="range"
    min="0"
    max="100"
    value="40"
    data-unit="%"
  />
</div>
```

The script keeps the `<output>` up to date. Without it, leave the output out.

## Number

`css/number-field.css`

```html
<div class="cu-input cu-number">
  <label for="guests">Guests</label>
  <div class="cu-input-box">
    <button
      class="cu-number-step"
      type="button"
      data-step="down"
      aria-label="Decrease guests"
    ></button>
    <input id="guests" name="guests" type="number" min="1" max="9" value="4" />
    <button
      class="cu-number-step"
      type="button"
      data-step="up"
      aria-label="Increase guests"
    ></button>
  </div>
</div>
```

## Code

`css/code-field.css`

```html
<div class="cu-input cu-code-field">
  <label for="code">Code from the email</label>
  <div class="cu-input-box">
    <input
      id="code"
      name="code"
      inputmode="numeric"
      maxlength="6"
      pattern="[0-9]{6}"
      autocomplete="one-time-code"
    />
  </div>
</div>
```

One real field that looks like several, so pasting works. `maxlength` can be 4, 5, 6 or 8.

## Search box

`css/search-box.css`

```html
<form class="cu-search" role="search" action="/search">
  <label class="cu-said" for="q">Search notes</label>
  <input
    id="q"
    type="search"
    name="q"
    value="cells"
    placeholder="Search notes"
    autocomplete="off"
  />
  <button class="cu-close" type="button" aria-label="Clear search"></button>
</form>
```

Give the field a `placeholder`: the clear button is hidden while it shows. After clearing, the script sends `input`, `change` and `search` events.

## File drop

`css/file-drop.css`, `css/file-button.css`

```html
<div class="cu-drop">
  <label for="cover">Cover</label>
  <div class="cu-drop-area">
    <input
      id="cover"
      name="cover"
      type="file"
      accept="image/png,image/jpeg,image/webp"
      data-max-bytes="5242880"
      aria-describedby="cover-hint"
    />
    <ul></ul>
    <p role="alert"></p>
  </div>
  <small id="cover-hint">PNG, JPEG or WebP, up to 5 MB</small>
</div>
<label class="cu-btn cu-file" data-variant="soft">
  <span class="cu-btn-face">Upload a file</span>
  <input type="file" name="file" />
</label>
```

The browser's own file field, so a form sends it without a script. With the script you can drop files on it, pictures are shown, and a file over `data-max-bytes` is refused before it is sent. Check the size on the server too.

## Form errors

`css/form-errors.css`

```html
<div class="cu-errors" role="alert" tabindex="-1">
  <strong>Please check the form</strong>
  <ul>
    <li><a href="#title">Give the note a title</a></li>
    <li><a href="#body">Write something</a></li>
  </ul>
</div>
```

The links lead to the `id` of each field. With the script a `name` works too, and the summary takes the focus when it arrives, unless a field has `autofocus`.

## Tabs

`css/sliding-tabs.css`

```html
<nav class="cu-tabs" aria-label="Views">
  <a href="/notes" aria-current="page">Notes <small>12</small></a>
  <a href="/tasks">
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      stroke-width="2"
      aria-hidden="true"
    >
      <path d="m4.500 12.500 5 5L19.500 6.500" />
    </svg>
    Tasks <small>3</small>
  </a>
  <a href="/files"><span aria-hidden="true">📎</span> Files</a>
</nav>
```

The server marks the open one with `aria-current="page"`. The row scrolls sideways when it does not fit, and the script brings the open tab into sight. `data-variant`: `glass` or `line`.

## Disclosure

`css/disclosure.css`

```html
<details class="cu-details" data-look="filled" name="faq" open>
  <summary>
    <span>Edit or delete<small>Only you can see this</small></span>
    <b>2</b>
  </summary>
  <div>Anything can go in here.</div>
</details>
<details class="cu-details" data-look="filled" name="faq">
  <summary>
    <span aria-hidden="true">👀</span>
    <span>Who can see it?</span>
  </summary>
  <div>People you share it with.</div>
</details>
```

An icon goes first, as an `<svg>` or as `<span aria-hidden="true">🌿</span>`. `data-look`: `filled` or `card`. Without it, it is a row on whatever is behind it. Those with the same `name` close each other.

## Notice

`css/notice.css`

```html
<div class="cu-notice" data-kind="warning" role="status">
  <div>
    <strong>Your plan ends on Friday</strong>
    <div>Notes stay readable after that.</div>
    <div class="cu-acts">
      <a class="cu-btn" data-variant="soft" data-size="s" href="/plan">Renew</a>
    </div>
  </div>
  <button class="cu-close" type="button" aria-label="Dismiss"></button>
</div>
```

`data-kind`: `info`, `success`, `warning` or `error`. Use `role="alert"` for an error. The close button needs the script, and is hidden where scripts are switched off.

## List

`css/list.css`

```html
<ul class="cu-list" role="list">
  <li>
    <span class="cu-list-lead">
      <img src="/covers/sea.webp" alt="" />
    </span>
    <div>
      <a href="/notes/1">Cell structure</a>
      <small>Edited an hour ago</small>
    </div>
    <span class="cu-acts">
      <button class="cu-btn" data-variant="ghost" data-size="s">Share</button>
    </span>
  </li>
  <li>
    <div><strong>Photosynthesis</strong><small>Edited yesterday</small></div>
  </li>
</ul>
```

A link covers its whole row. What is in `cu-acts` stays separate. `data-look="cards"` makes each row a card.

## Table

`css/table.css`

```html
<div class="cu-table">
  <table role="table">
    <caption class="cu-said">
      Study time by subject
    </caption>
    <thead role="rowgroup">
      <tr role="row">
        <th role="columnheader" scope="col">Subject</th>
        <th role="columnheader" scope="col" data-numeric aria-sort="descending">
          <a href="?sort=hours">Hours</a>
        </th>
      </tr>
    </thead>
    <tbody role="rowgroup">
      <tr role="row">
        <th role="rowheader" scope="row">Biology</th>
        <td role="cell" data-numeric data-label="Hours">9.5</td>
      </tr>
      <tr role="row">
        <th role="rowheader" scope="row">Physics</th>
        <td role="cell" data-numeric data-label="Hours">6</td>
      </tr>
    </tbody>
  </table>
</div>
```

In a place narrower than 480 pixels each row becomes a card, and `data-label` is shown before each value. Headings that sort stay in sight there, as a row of links above the cards. The roles look like too much, but some browsers forget the table without them. `data-plain` keeps it a table that scrolls; then add `tabindex="0" role="region"` and an `aria-label`.

## Card and section

`css/card.css`, `css/section.css`

```html
<section class="cu-plate" aria-labelledby="week">
  <div class="cu-head">
    <div>
      <h2 id="week">This week</h2>
      <p>Monday to Sunday</p>
    </div>
    <div class="cu-acts">
      <a class="cu-btn" data-variant="soft" data-size="s" href="/week">Open</a>
    </div>
  </div>
  <p>Four sessions, nine hours.</p>
</section>
```

`cu-plate` is a solid surface. `cu-section` has the same markup, without the surface.

## Mosaic

`css/mosaic.css`

```html
<div class="cu-mosaic" data-pattern="rings" data-clear="middle">
  <section class="cu-plate">
    <div class="cu-head">
      <div>
        <h2>Welcome back</h2>
        <p>Three notes are waiting.</p>
      </div>
    </div>
  </section>
</div>
```

The dotted ground is there from the start, and the script adds the squares. `data-pattern`: `rings`, `scatter`, `stream`, `skyline`, `burst`, `terrain`, `stairs` or `dusk`. `data-values="20,45,0,90"` draws a column for each number instead. `data-cell` is the size of a square (6 to 24) and `data-strength` how strong they are (0.1 to 1). `data-clear` keeps them away from the `left`, `right`, `top`, `bottom` or `middle`. The squares run from `--cu-accent` to `--cu-blend`.

## Empty state

`css/empty-state.css`

```html
<div class="cu-empty">
  <span aria-hidden="true">🌱</span>
  <h2>No notes yet</h2>
  <div>Your first one takes a minute.</div>
  <div class="cu-acts">
    <a class="cu-btn" data-variant="solid" href="/notes/new">Write a note</a>
  </div>
</div>
```

## Pagination

`css/pagination.css`, `css/load-more.css`

```html
<nav class="cu-pages" aria-label="Pages">
  <a href="?page=1" rel="prev">Previous</a>
  <ol>
    <li><a href="?page=1">1</a></li>
    <li><a href="?page=2" aria-current="page">2</a></li>
    <li><a href="?page=3">3</a></li>
    <li><span aria-hidden="true">…</span></li>
    <li><a href="?page=9">9</a></li>
  </ol>
  <a href="?page=3" rel="next">Next</a>
</nav>
<div class="cu-more">
  <a href="?page=3">Show more</a>
</div>
```

Leave the `<ol>` out for lists that are not numbered, or put `<span>Page 2 of 5</span>` in its place. "Show more" shows that it is busy with `aria-busy="true"`, or while htmx has its class `htmx-request` on it.

## Breadcrumbs

`css/breadcrumbs.css`

```html
<nav class="cu-crumbs" aria-label="Breadcrumb">
  <ol>
    <li><a href="/notes">Notes</a></li>
    <li><a href="/notes/biology">Biology</a></li>
    <li><span aria-current="page">Cell structure</span></li>
  </ol>
</nav>
```

## Steps

`css/steps.css`

```html
<ol class="cu-stepper" aria-label="Progress">
  <li data-done>
    <span
      ><a href="/join/1">Account</a><span class="cu-said"> (done)</span></span
    >
  </li>
  <li aria-current="step"><span>Profile</span></li>
  <li><span>Review</span></li>
</ol>
```

`data-flow="down"` puts them below each other.

## Facts

`css/facts.css`

```html
<dl class="cu-facts">
  <div>
    <dt>Subject</dt>
    <dd>Biology</dd>
  </div>
  <div>
    <dt>Time</dt>
    <dd>45 <small>min</small></dd>
  </div>
</dl>
```

`data-look="tiles"` gives each pair a block with a large value.

## Badge and avatars

`css/badge.css`, `css/avatar-group.css`

```html
<span class="cu-badge" data-tone="success">Live</span>
<span class="cu-avatars" role="group" aria-label="24 people">
  <span class="cu-avatar" role="img" aria-label="Ana Ruiz">
    <b aria-hidden="true">AR</b>
  </span>
  <span class="cu-avatar" role="img" aria-label="Kofi Mensah">
    <b aria-hidden="true">KM</b>
  </span>
  <span class="cu-avatar cu-avatar-more" role="img" aria-label="22 more">
    <b aria-hidden="true">+22</b>
  </span>
</span>
```

## Progress

`css/progress-bar.css`, `css/progress-ring.css`

```html
<div class="cu-progress">
  <label for="upload">Uploading <small>12 of 40 pages</small></label>
  <progress id="upload" max="100" value="30">30%</progress>
</div>
<div
  class="cu-progressring"
  role="progressbar"
  aria-label="Daily goal"
  aria-valuemin="0"
  aria-valuemax="100"
  aria-valuenow="72"
>
  <svg viewBox="0 0 36 36" aria-hidden="true">
    <circle cx="18" cy="18" r="15.5" />
    <circle
      cx="18"
      cy="18"
      r="15.5"
      pathLength="100"
      stroke-dasharray="72 100"
    />
  </svg>
  <span>72%</span>
</div>
```

Leave the second circle out at zero. A `<progress>` without a `value` runs along until it knows more. `data-tone`: `success`, `warning`, `danger` or `info`. `--cu-size` sets the size of the ring.

## Skeleton

`css/skeleton.css`

```html
<div class="cu-bones" data-shape="rows" role="status">
  <span class="cu-said">Loading</span>
  <i aria-hidden="true"></i>
  <i aria-hidden="true"></i>
  <i aria-hidden="true"></i>
</div>
```

`data-shape`: `lines`, `rows` or `cards`. One `<i>` for each.

## Keyboard key

`css/key-hint.css`

```html
<kbd class="cu-keys"><kbd>Ctrl</kbd><kbd>K</kbd></kbd>
```

## Dot figures

`css/dot-figure.css`

```html
<svg
  class="cu-dotfig"
  data-kind="bars"
  viewBox="0 0 5 4"
  role="img"
  aria-label="1 on Monday, 4 on Tuesday"
>
  <path
    data-dots="off"
    d="M0.5 2.5h0M0.5 1.5h0M0.5 0.5h0M1.5 2.5h0M1.5 1.5h0M1.5 0.5h0"
  />
  <path
    data-dots="on"
    d="M3.5 3.5h0M3.5 2.5h0M3.5 1.5h0M4.5 3.5h0M4.5 2.5h0M4.5 1.5h0"
  />
  <path data-dots="top" d="M0.5 3.5h0M1.5 3.5h0M3.5 0.5h0M4.5 0.5h0" />
</svg>
```

Numbers and small charts from dots, with no script. A dot is a line with no length, `M x y h0`, at the middle of its square, and round ends make it a circle. One path holds the unlit dots, one the lit ones, and one the dot on top, which has the accent color. `data-kind`: `number`, `bars`, `line` or `gauge`.

On a JavaScript server, `dotSvg("bars", { values: [1, 4], rows: 4, label: "…" })` from `capitano-ui/core` writes this. In another language:

- **number**: each sign is 5 dots wide and 7 high, with one empty column after it.
- **bars**: 2 dots wide and 1 apart. A value lights `max(1, round(value / highest × rows))` dots, and 0 lights none.
- **line**: 1 dot wide with no gap. Below the top dot, every other dot is lit: those where row + column is even.
- **gauge**: 48 dots on a circle of radius 21 around 23, 23, in a box of 46 by 46. Dot `i` is at `-225 + 270 × i / 47` degrees.

## What the script adds

`html.js` listens at the document once, so parts that htmx or another script adds later work too.

| Part         | With the script                                                                                      |
| ------------ | ---------------------------------------------------------------------------------------------------- |
| Dialog       | `command` buttons and `closedby` in browsers that lack them, and one that arrives `open` turns modal |
| Menu         | Arrow keys, Home, End and letters. The focus goes to the first row                                   |
| Popover      | Its place at the button, in browsers without anchor positioning                                      |
| Toast        | Close buttons, `toast()` and the `cap-toast` event                                                   |
| Command list | Arrow keys and Enter                                                                                 |
| Search box   | The clear button                                                                                     |
| File drop    | Dropping files, pictures and the size limit                                                          |
| Range        | The value next to it                                                                                 |
| Number       | The two buttons                                                                                      |
| Text field   | The count, and showing a password                                                                    |
| Notice       | The close button                                                                                     |
| Form errors  | The focus on arrival, and links to a field by its name                                               |
| Tabs         | The open one is brought into sight                                                                   |
| Mosaic       | The squares                                                                                          |

When a form is reset, the value of a range, the count of a text field and the chosen files follow, and a file that was refused no longer holds the form back.

It leaves the components of React, Vue and Svelte and the `<cap-…>` tags alone, so they can be on the same page. It needs no inline script or style, so a strict Content Security Policy is fine. The pictures in a file drop need `img-src blob:`.
