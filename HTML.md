# Plain HTML

Every part on this page is a piece of HTML with a class. A server can write it in any language. It looks right with the style sheet alone, and it is made of real links, fields, `<dialog>` and `<details>`, so most of it also works before a script runs.

```html
<link rel="stylesheet" href="/capitano/styles.css" />
<script type="module" src="/capitano/html.js"></script>
```

- `styles.css` holds every part, and `styles.min.css` is the same without comments and spaces. To send less, use `css/base.css` once and the file named under each part. A part with other parts in it, such as a dialog with a field, needs their files too. Keep the folders as they are in the package: `css/base.css` loads `theme.css` from the folder above it.
- `html.js` is optional. It adds what styles cannot do, for all parts at once: see [what the script adds](#what-the-script-adds). It is one file that needs no other. A bundler can import `capitano-ui/html`.
- Attributes that the script reads start with `data-cu-`, and [all of them are listed below](#attributes-the-script-reads). The other `data-*` attributes are only for the styles.
- Class names, `data-*` attributes and the markup below are public. The [changelog](https://github.com/bishrulhaq/capitano-ui/blob/main/CHANGELOG.md) lists every change to them.
- The page has its own colors. To match the theme, set `body { color: var(--cap-fg); background: var(--cap-bg) }`: many parts take the text color of what is around them.
- Colors come from the [theme](https://github.com/bishrulhaq/capitano-ui/blob/main/THEMING.md). With no theme, parts follow the `color-scheme` of the page, which is light until you set something else. `data-cap-mode="dark"` on `<html>` switches everything.
- Lines, inner highlights, field fills and blur can be switched off with `--cap-edge: transparent`, `--cap-sheen: transparent`, `--cap-fill` and `--cap-frost: none`.
- Buttons, fields and choices can be made taller for a finger, on the page or on one part: `--cu-control-height: 40px`. Parts that are already taller stay as they are. Close buttons, buttons of the kind `link` and the button that shows a password grow too. The rows of menus and lists, the title of a disclosure, the button in a toast, breadcrumbs and links in a text keep their own height.
- A `cu-` class sets `box-sizing: border-box` on a part and everything in it. Most parts also take the look of the browser off the plain buttons in them, and hold everything in them still for people who asked for less motion. Parts that hold content of yours leave that content alone: a card, a section, a mosaic, a notice, a dialog, a disclosure, a popover, a tooltip, a toolbar, a page header, a toast, an empty state, a list, a table and facts. Its buttons and its motion are up to you.
- In forced colors, such as the contrast themes of Windows, fills and shadows are not drawn. The parts have lines there that say the same.
- Icons are your own inline `<svg>` or `<img>`. Give a picture that only decorates `alt=""`, and an icon `aria-hidden="true"`.
- `class="cu-said"` is read out by screen readers and not shown.

These are the same parts as the components, and as the `<cap-…>` tags. Use whichever fits: tags are drawn by a script, and this markup is not.

**Actions:** [Button](#button) · [Toggle](#toggle) · [Menu](#menu) · [Popover](#popover) · [Dialog](#dialog) · [Toast](#toast) · [Command list](#command-list) · [Tooltip](#tooltip) · [Toolbar](#toolbar)

**Forms:** [Text field](#text-field) · [Select](#select) · [Checkbox](#checkbox) · [Switch](#switch) · [Radios](#radios) · [Segmented control](#segmented-control) · [Chips](#chips) · [Color swatches](#color-swatches) · [Range](#range) · [Number](#number) · [Code](#code) · [Search box](#search-box) · [File drop](#file-drop) · [Form errors](#form-errors) · [One error](#one-error)

**Content:** [Tabs](#tabs) · [Disclosure](#disclosure) · [Notice](#notice) · [List](#list) · [Table](#table) · [Page header](#page-header) · [Card and section](#card-and-section) · [Mosaic](#mosaic) · [Empty state](#empty-state) · [Pagination](#pagination) · [Breadcrumbs](#breadcrumbs) · [Steps](#steps) · [Facts](#facts) · [Stat](#stat) · [Badge and avatars](#badge-and-avatars) · [Progress](#progress) · [Skeleton](#skeleton) · [Keyboard key](#keyboard-key) · [Dot figures](#dot-figures)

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
<button class="cu-btn" data-variant="surface" aria-pressed="true">Pin</button>
<button class="cu-btn" data-variant="link">Read more</button>
<form method="post" action="/notes">
  <button class="cu-btn" data-variant="solid">
    <span class="cu-btn-face">Send</span>
    <span class="cu-btn-wait" aria-hidden="true"><i></i><i></i><i></i></span>
  </button>
</form>
```

`data-variant`: `solid`, `soft`, `outline`, `ghost`, `surface` or `link`. `surface` is solid in the color of cards, for a button on a picture. `link` reads as a link in a line of text. It is a box as the others are, so a long one does not flow on with the words around it: use a plain `<a>` in a sentence. `data-size`: `s`, `m` or `l`, and `m` is the same as none. `data-tone="danger"` works with every variant. `data-full` fills the width. A button with `data-icon` shows only an icon, so it needs an `aria-label`. Put an icon and words in a `<span class="cu-btn-face">`. `aria-pressed="true"` marks a button that is switched on.

**Waiting.** The `cu-btn-wait` dots are hidden until the button has `aria-busy="true"`, or until htmx has its class `htmx-request` on the button or its form. The words fade and the button keeps its width. When a form is sent, the script sets `aria-busy` on the button that sent it. Until the next page is there, nothing sends that form again: not this button, not another one of the form, and not the Enter key. If no answer comes, the form is free again after 15 seconds. `data-cu-wait="60"` on the form makes that 60, for a long upload. It leaves a form alone that your own script sends, or that opens another tab. Leave the dots out where the answer is a file to download, as the page never learns that it arrived, and the button would wait for the whole time.

Colors of their own: `--cu-btn-soft-ink` for the text of a soft button, `--cu-btn-link-ink` for a link, `--cu-pressed-ring` for the ring of a button that is switched on (`transparent` for none), and `--cap-danger-fill` for the fill of a solid danger button, which has white words on it.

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

The server, or your own script, writes `aria-pressed`. `data-loose` on the group removes its track. `data-quiet` on a toggle leaves its fill out until it is pressed. `--cu-toggle-on-bg` and `--cu-toggle-on-ink` are the fill and the text of a pressed one, such as a soft tint for a reaction.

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
    <a role="menuitem" href="/profile">
      <span>Profile<small>Name and picture</small></span>
    </a>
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
<span class="cu-menu">
  <button
    class="cu-menu-trigger"
    type="button"
    data-icon
    popovertarget="note-4"
    aria-haspopup="menu"
    aria-label="More for Cell structure"
  >
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      stroke-width="2"
      aria-hidden="true"
    >
      <path d="M12 5v14M5 12h14" />
    </svg>
  </button>
  <div
    class="cu-menu-list"
    id="note-4"
    popover
    role="menu"
    aria-label="More for Cell structure"
  >
    <div role="group" aria-labelledby="note-4-move">
      <strong id="note-4-move">Move to</strong>
      <button role="menuitem" type="button"><span>Biology</span></button>
      <button role="menuitem" type="button"><span>Physics</span></button>
    </div>
  </div>
</span>
```

Opens and closes without a script. `data-divide` draws a line above a row, `data-danger` is for deleting, a `<small>` at the end of a row is a hint, and a `<small>` inside the `<span>` is a second line. `data-cu-align="end"` on the list lines it up with the end of the button. The script adds arrow keys, and in older browsers it also puts the list at its button. The down arrow on the button opens the list too.

- **Rows that belong together** go in a `<div role="group">` with a `<strong>` as the heading.
- **Only an icon:** `data-icon` on the button, with an `aria-label`.
- **A menu in each row of a list:** `popovertarget` needs an `id`, and each menu needs its own. Make it from the id of the row, such as `note-4` above. A server has that number at hand anyway.
- **A place of your own:** with `data-cu-placed` on the list, neither the styles nor the script put it at its button. Your styles say where it is. The attribute holds at every width.
- **A place of your own on a phone only:** leave the attribute out, and say it in your styles. `--cu-placed: page` tells the script:

  ```css
  @media (max-width: 640px) {
    #account {
      --cu-placed: page;
      position-area: none;
      position-try-fallbacks: none;
      inset: auto 8px 8px;
      margin: 0;
    }
  }
  ```

- The list opens with a short motion of `translate`. So center a list of your own with `margin-inline: auto` and not with `translate: -50%`, or it slides in from the side.
- `data-cu-close` on anything in the list closes it. Rows with `role="menuitem"` do that without it.
- On a short screen the list gets as tall as the room beside its button, and scrolls. With less than about 100 pixels on both sides it stands at the bottom edge of the screen, over its button.
- `--cu-menu-bg` is the fill of the list. With `--cap-frost: none` it is solid and has no blur.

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

`data-cu-align="end"` on the card lines it up with the end of the button, as for a menu. `data-icon` on the button, `data-cu-placed` and `--cu-placed` on the card, and `data-cu-close` in it work as they do there. It closes when the focus leaves it, and Escape closes only the card, not what is under it.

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

<a class="cu-btn" data-variant="soft" href="/leave" data-cu-opens="leave">
  Leave the project
</a>
<dialog
  class="cu-dialog"
  id="leave"
  role="alertdialog"
  data-size="s"
  data-placement="sheet"
  aria-labelledby="leave-title"
>
  <div class="cu-grip" aria-hidden="true"></div>
  <form method="post" action="/leave">
    <div>
      <h2 id="leave-title">Leave this project?</h2>
      <p>You can only come back when someone invites you.</p>
    </div>
    <footer class="cu-acts">
      <button class="cu-btn" data-variant="ghost" type="button" data-cu-close>
        Cancel
      </button>
      <button class="cu-btn" data-variant="solid" data-tone="danger">
        Leave
      </button>
    </footer>
  </form>
</dialog>
```

Any button on the page opens it with `commandfor` and `command="show-modal"`. New browsers do that by themselves, and the script does it in the others. For content without a form, put a `<div>` and an optional `<footer class="cu-acts">` after the header.

- `data-size`: `s`, `m`, `l` or `full`. `data-placement`: `center`, `sheet` (at the bottom), `side`, `side-start` (the other edge) or `top`, for a search. The two sides become sheets on a phone, and with `data-phone="sheet"` any other dialog does too. A phone is a screen of up to 560 pixels. That width cannot be changed, as it stands in a media query.
- **A side that floats:** `--cu-side-inset: 12px` keeps it away from the edges of the screen, and `--cu-side-radius` rounds its corners.
- **A link** with `data-cu-opens="<id>"` opens a dialog, and leads to its own page without the script.
- **A button** with `data-cu-close` closes the dialog, the menu or the popover it is in, without an id.
- **A handle:** `<div class="cu-grip" aria-hidden="true">` first in a sheet lets someone pull it shut. It is hidden where the dialog is no sheet. Only the handle pulls, unless the header has `data-cu-pull`. Then the header does too while the handle is there, but not its buttons and links.
- A question before something is deleted is a dialog too, as the second one above: `role="alertdialog"`, `data-size="s"`, no header, a button that closes it, and a form with a `data-tone="danger"` button. A row of a [menu](#menu) can open it with the same `commandfor`.
- When a form comes back with errors, write `<dialog class="cu-dialog" open …>`. It shows at once, and the script turns it into a modal one.
- `closedby="any"` also closes it with a click outside.
- The page behind it does not scroll while it is open. When it closes, the script gives the focus back to what opened it.
- **From your own script:** `openDialog(dialog)` from `capitano-ui/html`. The focus goes back to the button that was pressed just before. When you load something first and open the dialog later, say which one it was: `openDialog(dialog, button)`.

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
  <div class="cu-toastie" data-kind="error" data-cu-life="stay" role="alert">
    <div><strong>The upload failed</strong></div>
    <button class="cu-close" type="button" aria-label="Dismiss"></button>
  </div>
</div>
```

A toast leaves after 6 seconds, or 9 with a button, by its styles alone. It waits while someone points at it or has the focus in it. `data-cu-life="stay"` keeps it. `--cu-life: 12s` on one toast sets its time. For all of them your selector has to be as strong as the one for toasts with a button: `.cu-toaster .cu-toastie:has(form, .cu-toastie-do)`. `data-kind`: `success`, `info`, `warning` or `error`. `data-position` on the place: `bottom`, `bottom-end`, `top` or `top-end`.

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

**Undo in place.** Before an Undo leaves the page, its form sends a `cap-undo` event with `{ undo, fields }` in its detail. Stop it, and the toast closes and nothing is loaded:

```js
document.addEventListener("cap-undo", (event) => {
  event.preventDefault();
  const { undo, fields } = event.detail;
  htmx.ajax("POST", undo, { values: fields, target: "#notes" });
});
```

This goes for every form in a toast, also one that your server wrote. With `data-cu-own` on the form it is sent as any other form, and there is no event.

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
    <div role="group" aria-label="Pages">
      <small aria-hidden="true">Pages</small>
      <a role="option" aria-selected="false" tabindex="-1" href="/settings">
        <span>Settings</span><kbd>S</kbd>
      </a>
    </div>
  </div>
  <div role="status">3 results</div>
</div>
```

The script moves through the rows with the arrow keys, Home and End, and opens one with Enter. Swap the inside of the listbox while someone types, for example with `hx-get="/search" hx-trigger="input changed delay:200ms" hx-target="#results"` on the field.

- **New rows:** the row someone had reached stays chosen, found again by its `href`. If it is gone, it is the one with `aria-selected="true"`, or else the first. Typing starts at the top again.
- **Enter before the rows are there** is kept for up to 5 seconds. Put `aria-busy="true"` on the listbox while it loads, or let htmx have its class on the field.
- **Groups:** a `<div role="group">` with a `<small>` as its heading. **Nothing found:** a `<span>` in the listbox in place of the rows. **A line below:** `<div role="status">`.
- **In a dialog** add `cu-bare` to its classes, which takes its own surface away: `<div class="cu-command cu-panel cu-bare">`.
- **Size:** `--cu-command-width` (340px), `--cu-command-height` (160px) and `--cu-command-max`. For a list as tall as its rows, up to a limit: `--cu-command-height: auto; --cu-command-max: 60vh`. `--cu-command-bar` is the color of the bar on the chosen row.
- `data-clip` ends a long row in dots.

## Tooltip

`css/tooltip.css`

```html
<p>
  <span class="cu-tip" data-side="right">
    <button class="cu-btn" data-variant="soft" aria-describedby="copy-tip">
      Copy
    </button>
    <span role="tooltip" id="copy-tip">Copies the link to this page</span>
  </span>
</p>
```

Shown while someone points at the button, or comes to it with the keyboard. It needs no script; with it, Escape hides the words. `data-side`: `top`, `bottom`, `left` or `right`. In browsers with anchor positioning the words stay on the screen: they move aside at an edge, and to the other side where there is no room. Older browsers leave them where they are, so do not put a long one at the edge. For something that has to be known, write it on the page.

## Toolbar

`css/toolbar.css`

```html
<div class="cu-toolbar" role="group" aria-label="Filters">
  <button class="cu-btn" data-variant="soft" data-size="s">Newest</button>
  <button class="cu-btn" data-variant="soft" data-size="s">Shared</button>
  <div class="cu-acts" data-end>
    <button class="cu-btn" data-variant="solid" data-size="s">New note</button>
  </div>
</div>
<header class="cu-toolbar" data-look="glass" data-sticky>
  <strong><a href="/">Notebook</a></strong>
  <nav class="cu-tabs" data-variant="glass" aria-label="Main">
    <a href="/notes" aria-current="page">Notes</a>
    <a href="/tasks">Tasks</a>
  </nav>
  <div class="cu-acts" data-end>
    <a class="cu-btn" data-variant="solid" data-size="s" href="/join">Join</a>
  </div>
</header>
```

A row of controls that wraps when there is no room. `data-end` moves something to the far side. `data-look`: `filled`, or `glass`, which shows what scrolls under it. `data-sticky` keeps it at the top. The second one is a navigation bar of glass with [tabs](#tabs) in it, which needs `css/sliding-tabs.css`.

Tokens: `--cu-bar-top` (10px) for the distance to the top, `--cu-bar-radius`, `--cu-bar-layer` for its `z-index`, `--cu-glass-bg` and `--cu-glass-blur`. A glass bar is solid for people who asked their system for less transparency.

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
    <small data-cu-count aria-hidden="true">0/80</small>
  </div>
</div>
<div class="cu-input" data-invalid>
  <label for="body">Text</label>
  <div class="cu-input-box">
    <textarea
      id="body"
      name="body"
      rows="3"
      data-cu-grow
      aria-invalid="true"
      aria-describedby="body-hint body-error"
    ></textarea>
  </div>
  <div class="cu-input-foot">
    <span id="body-hint">Shown to everyone in the project</span>
    <span id="body-error" data-cu-error>Write something</span>
  </div>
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
    <button type="button" data-cu-show="pass">
      <span>Show<span class="cu-said"> password</span></span>
      <span>Hide<span class="cu-said"> password</span></span>
    </button>
  </div>
</div>
<div class="cu-input" data-full>
  <label for="address">Address <small>(optional)</small></label>
  <div class="cu-input-box">
    <input id="address" name="address" />
    <button class="cu-btn" data-variant="soft" data-size="s">Check</button>
  </div>
</div>
```

Words after the field, such as a unit, go in a `<span>` in the box, and so does a small `cu-btn` for a form of one line. `data-full` fills the width: a field is at most 320 pixels wide without it. `data-look="line"` on a text field or a [select](#select) leaves only a line under it, in the color `--cu-field-line`.

- **Hint and error:** both can stand in the foot. `data-cu-error` marks the error, and only that is red. `data-invalid` on the part gives the box its red edge. Name both in `aria-describedby`.
- **When someone changes the field,** the script takes `data-invalid` and `aria-invalid` off and hides the error, as it was about the old value. This goes for every form part below.
- **Count:** the script keeps `<small data-cu-count>` up to date. Near the limit it also reads out how many letters are left. `data-cu-left="noch {n} Zeichen"` on the `<small>` puts that in your own words. For languages where one letter is written differently, add `data-cu-left-one="noch {n} Buchstabe"`. Without it the first text is used for one, too.
- **Show a password:** `data-cu-show` names the field by its `id`, so the button can be anywhere. Outside of the box it has the same look, as long as it has no `class` of its own. Its first part is for when the password is hidden and its second part for when it is shown. Each can be an icon with a `cu-said` text. The password is hidden again when the form is sent. Without scripts the button is not there.
- **A text area that grows:** `data-cu-grow`, from `--cu-grow-min` (62px) to `--cu-grow-max` (60vh). `rows` does nothing then in browsers that size the field by its text, so set its first height with `--cu-grow-min`.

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
  <input
    type="checkbox"
    name="news"
    value="1"
    aria-labelledby="news-words"
    aria-describedby="news-note"
    checked
  />
  <i aria-hidden="true">
    <svg viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5" /></svg>
  </i>
  <span>
    <span id="news-words">Email me news</span>
    <small id="news-note">Once a month</small>
  </span>
</label>
<label class="cu-check" data-invalid>
  <input
    type="checkbox"
    name="accept"
    value="1"
    aria-invalid="true"
    aria-labelledby="accept-words"
    aria-describedby="accept-error"
  />
  <i aria-hidden="true">
    <svg viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5" /></svg>
  </i>
  <span>
    <span id="accept-words">I accept the <a href="/terms">terms</a></span>
    <small id="accept-error" data-cu-error>You must accept them</small>
  </span>
</label>
```

Everything in a `<label>` is part of the name. So that a note or an error is not read twice, name the words alone in `aria-labelledby`, and the rest in `aria-describedby`. A box with only words needs neither.

`data-cu-error` marks the error. It goes when the box is ticked. `--cu-box-fill` is the fill of an empty checkbox or radio, for a theme without lines.

## Switch

`css/morph-switch.css`

```html
<label class="cu-switch" data-side="end">
  <input
    type="checkbox"
    role="switch"
    name="sound"
    value="1"
    aria-labelledby="sound-words"
    aria-describedby="sound-note"
    checked
  />
  <i aria-hidden="true"></i>
  <span>
    <span id="sound-words">Sound</span>
    <small id="sound-note">Plays when a timer ends</small>
  </span>
</label>
<label class="cu-switch" data-invalid>
  <input
    type="checkbox"
    role="switch"
    name="terms"
    aria-invalid="true"
    aria-labelledby="terms-words"
    aria-describedby="terms-error"
  />
  <i aria-hidden="true"></i>
  <span>
    <span id="terms-words">Accept the terms</span>
    <small id="terms-error" data-cu-error>Needed to go on</small>
  </span>
</label>
<label class="cu-switch" data-disabled>
  <input type="checkbox" role="switch" name="beta" disabled />
  <i aria-hidden="true"></i>
  <span>Beta features</span>
</label>
```

`data-side="end"` puts the words first and the switch at the far side. The names of the parts work as for a [checkbox](#checkbox).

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
  <div class="cu-radio-item">
    <label>
      <input type="radio" name="cover" value="mine-7" />
      <i aria-hidden="true"></i>
      <img src="/covers/mine.webp" alt="" />
      <span>My picture</span>
    </label>
    <span class="cu-radio-act">
      <button
        class="cu-close"
        type="submit"
        name="delete"
        value="mine-7"
        aria-label="Delete My picture"
      ></button>
    </span>
  </div>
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

`data-flow="across"` puts a plain list in a row. A `<p>` at the end is a hint. One with `data-cu-error` is the error, and `data-invalid` goes on the fieldset. A legend that is only read out has `class="cu-said"`. `data-names="hidden"` on the fieldset does the same with the names under pictures. A note in a radio is part of its name, unless you name the words alone as for a [checkbox](#checkbox).

For options under headings, give each set a `<fieldset>` of its own, with a `<legend>` and its options in a `<div>`. A picture can also be an `<svg>`, such as one filled with a color. `cu-radio-more` holds one more item after the last option: here a button to upload a picture, which needs `css/file-button.css`. `cu-radio-item` holds one option with a small button in its corner, as a `<label>` may not hold a button.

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

`data-full` fills the width. A hint and an error go in a `<p>` after the `<div>`, as for [radios](#radios). `--cu-segment` is the fill of the chosen one. For links between views use [Tabs](#tabs).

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
  <p>Pick up to three</p>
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
<span class="cu-chip" data-size="s">
  <span><i aria-hidden="true">🌿</i> Botany</span>
</span>
<span class="cu-chip" data-clip>
  <a href="/notes?tag=cells" aria-current="true">
    <b>Everything about the cell and its parts</b> <small>8</small>
  </a>
</span>
```

Radios work the same way for one choice. A chip with only a `<span>` in it is a tag. An icon goes first, in an `<i aria-hidden="true">`.

- A chip can stand anywhere, also without a `cu-chips` around it. In a chip that you give a `width`, the words are in the middle. `aria-current` fills it, on a link or on the `<span>` of a tag.
- `data-size="s"` and `data-clip` go on one chip, or on `cu-chips` for all of them. `data-clip` ends a long label in dots, at `--cu-chip-width` (180px). With the words in a `<b>`, a count after them stays whole.
- A hint and an error go in a `<p>` at the end, as for [radios](#radios).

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

The color is a `fill` and not a `style`, so it also works under a strict Content Security Policy. A hint and an error go in a `<p>` at the end, as for [radios](#radios).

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
    data-cu-unit="%"
  />
</div>
```

The script keeps the `<output>` up to date. Without it, leave the output out. `data-full` fills the width.

## Number

`css/number-field.css`

```html
<div class="cu-input cu-number">
  <label for="guests">Guests</label>
  <div class="cu-input-box">
    <button
      class="cu-number-step"
      type="button"
      data-cu-step="down"
      aria-label="Decrease guests"
    ></button>
    <input id="guests" name="guests" type="number" min="1" max="9" value="4" />
    <button
      class="cu-number-step"
      type="button"
      data-cu-step="up"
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

Give the field a `placeholder`: the clear button is hidden while it shows. `data-full` fills the width. After clearing, the script sends `input`, `change` and `search` events.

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
      data-cu-max-bytes="5242880"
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

The browser's own file field, so a form sends it without a script. With the script you can drop files on it, pictures are shown, and a file over `data-cu-max-bytes` is refused before it is sent. Check the size on the server too.

An error from the server goes in a `<small data-cu-error>` after the area, with `data-invalid` on the part. It goes when someone picks another file.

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

## One error

`css/error-text.css`

```html
<p class="cu-error" role="alert">This could not be saved. Try again.</p>
```

One line that says what is wrong, where there is no field to say it. Empty, it takes no room. `--cu-error-size` (13px) is its size.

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
<nav class="cu-tabs" data-orient="vertical" aria-label="Settings">
  <a href="/settings" aria-current="page">Account</a>
  <a href="/settings/plan">Plan</a>
  <a href="/settings/team">Team <small>4</small></a>
</nav>
```

The server marks the open one with `aria-current="page"`. The row scrolls sideways when it does not fit, and the script brings the open tab into sight. `data-variant`: `glass` or `line`. `data-orient="vertical"` makes a column at every width, for the settings beside a page. `data-orient="vertical-wide"` makes one from 64rem (1024 pixels) on, and a row below that. For a bar at the top of a site see [Toolbar](#toolbar).

`--cu-tabs-min` is the least width of a row: set it to `0` for a few short tabs beside something else. `--cu-tab-shadow: none` takes the shadow of the marker away, and `--cap-sheen` its shine.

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

An icon goes first, as an `<svg>` or as `<span aria-hidden="true">🌿</span>`. `data-look`: `filled` or `card`. Without it, it is a row on whatever is behind it. Those with the same `name` close each other. `--cu-details-radius` (14px) sets its corners, and `--cu-details-shadow` the shadow of `card`.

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

`data-kind`: `info`, `success`, `warning`, `error` or `neutral`. For a sign of your own put `<span class="cu-notice-sign" aria-hidden="true">` with an icon first, and for none write `data-sign="none"`. Use `role="alert"` for an error. The close button needs the script, and is hidden where scripts are switched off. The focus then goes to what follows.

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
      <div>
        <span class="cu-badge" data-tone="success">Shared</span>
      </div>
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

A link covers its whole row. What is in `cu-acts` stays separate.

- Write `cu-acts` as a `<span>` and not as a `<div>`: the `<div>` of a row is its text.
- Any `<a>` directly in that `<div>` covers the row, so put just one there. More content, such as tags or other links, goes in a `<div>` of its own under the `<small>`. It lies above the link.
- `--cu-list-radius` sets the corners of a row.
- `data-look="cards"` makes each row a card.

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

In a place narrower than 480 pixels each row becomes a card, and `data-label` is shown before each value. Headings that sort stay in sight there, as a row of links above the cards. The roles look like too much, but some browsers forget the table without them. `data-plain` keeps it a table that scrolls; then add `tabindex="0" role="region"` and an `aria-label`. In such a table no text wraps, unless it also has `data-wrap`. That breaks lines between words, and inside a word only when it is longer than the whole line.

A table has no width of its own: it fills its place. In a box that is as wide as its content, such as an item of a flex row, that is nothing, and the table collapses. Give such a box a width, or `flex: 1; min-width: 0`.

- **Sorting:** `aria-sort` goes only on the column that is sorted, and draws its arrow. Leave it off the others.
- **A value with more than one element in it** needs one `<span>` or `<div>` around it, or a card pulls its parts to both ends of the row.
- **A heading with a checkbox,** a button or a link stays in sight in cards. The others are only read out.
- `data-stripes` fills every second row, for a theme without lines: `--cu-table-stripe` and `--cu-table-radius`.
- `--cu-table-hover` is the fill of the row that is pointed at, with stripes and without.
- `data-sticky` keeps the headings in sight while the page scrolls. `--cu-table-top` is the height of a bar above them, and `--cu-table-head` the fill behind them, which has to be solid. Without it, it is the color of the page, `--cap-bg`, so set it to `var(--cap-surface)` for a table on a card. Not together with `data-plain`, unless it also has `data-scroll`.
- `data-scroll` lets the rows scroll in a box of `--cu-table-height` (420px). `--cu-table-box-radius` rounds the corners of the box, and `--cu-table-overscroll: contain` keeps the page still when the rows have come to their end. Add `tabindex="0" role="region"` and an `aria-label` here too.

## Page header

`css/page-header.css`

```html
<header class="cu-pagehead">
  <div class="cu-head">
    <div>
      <h1>Biology</h1>
      <p>12 notes, 3 of them shared</p>
    </div>
    <div class="cu-acts">
      <a class="cu-btn" data-variant="solid" href="/notes/new">New note</a>
    </div>
  </div>
</header>
```

[Breadcrumbs](#breadcrumbs) go before `cu-head`, and a [toolbar](#toolbar) after it. `data-look` and `data-sticky` work as for a toolbar.

Tokens: `--cu-pagehead-title-size`, `--cu-pagehead-title-weight` and `--cu-pagehead-note-size`.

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

`cu-plate` is a solid surface. `data-size="l"` is for the top of a page: a larger title and more room. `data-look="bare"` is only the fill, the corners and the shadow, for content with a layout of its own: no padding, no gap and no font, and its words keep the color of what is around it. Its edge is part of its shadow and takes no room. `--cap-edge: transparent` takes the edge away.

- `--cu-plate-radius` and `--cu-plate-shadow` are for cards alone. Without the second they have `--cap-shadow`, as menus do. To have none, write `--cu-plate-shadow: 0 0 #0000`. The word `none` cannot stand in a list of shadows, and would take the edge of a bare one away too.
- `--cu-plate-bg` is the fill, in place of `--cap-surface`. It is not inherited, so that a card in a card keeps its own: set it on the card itself, `.cu-plate { --cu-plate-bg: … }`.

`cu-section` has the same markup, without the surface.

## Mosaic

`css/mosaic.css`

```html
<div class="cu-mosaic" data-cu-pattern="rings" data-clear="middle">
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

The dotted ground is there from the start. The script adds the squares, on a `<canvas data-cu-squares aria-hidden="true">` that it puts first in the part. A canvas of your own is left alone. When one of the attributes changes, by a script or by a morph of htmx, the drawing changes in place. With reduced motion the squares stand still.

- `data-cu-pattern`: `rings`, `scatter`, `stream`, `skyline`, `burst`, `terrain`, `stairs`, `dusk`, or `none` for the dots alone. Without it, it is `dusk`.
- `data-cu-values="20,45,0,90"` draws a column for each number instead.
- `data-cu-cell` is the size of a square (6 to 24) and `data-cu-strength` how strong they are (0.1 to 1). `--cu-mosaic-strength` (0 to 1) wins over it, so a state of the page can change it from the styles: `.is-busy { --cu-mosaic-strength: 0.3 }`. The state has to be a class or another attribute, on the mosaic or on something around it. With reduced motion nothing else draws the squares again, so a `:hover` alone does not.
- `data-clear` keeps the squares away from the `left`, `right`, `top`, `bottom` or `middle`. On a phone, `left`, `right` and `middle` leave them at the bottom edge, in the last `--cu-mosaic-edge` (4rem).
- The squares run from `--cu-mosaic-from` to `--cu-mosaic-to`. Without them they run from `--cu-accent` to `--cu-blend`.

Without a `data-look`, a card in it is at most 420 pixels wide.

**As a ground for your own layout:** `data-look="ground"` lays nothing out, and a card in it is as wide as you make it. It has no `display`, padding or least height, and does not cut off what hangs over its edge, so the part can be a grid or flex box of your page. `--cu-mosaic-bg`, `--cu-mosaic-radius` and `--cu-mosaic-shadow` change its surface. `data-look="flat"` has no fill, corners or shadow.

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

`data-look="bare"` takes the tint behind the picture away, which a real picture never has. `data-size="l"` is for a page with nothing else on it.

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

`data-look="soft"` fills Previous and Next and puts them at the two edges. An icon can stand beside their words.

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

The links are easier to hit with a finger than they look: on a touch screen they reach a little beyond their words.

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

`data-look="tiles"` gives each pair a block with a large value. `data-look="fit"` makes the first column as wide as the longest label, up to 70% of the width. `--cu-facts-label-max` changes that limit.

## Stat

`css/stat.css`

```html
<div class="cu-stat">
  <span>Notes this week</span>
  <div><strong>24</strong><small>notes</small></div>
  <p data-trend="up" data-tone="good">
    <b><span class="cu-said">Up </span>12%</b> more than last week
  </p>
</div>
```

One large figure, how it changed, and a note. `data-trend`: `up`, `down` or `flat` draws an arrow, which is not read out, so say it in a `cu-said` too. `data-tone`: `good` or `bad`. For a figure in dots, put a [dot figure](#dot-figures) of the kind `number` in place of the `<strong>`; `--cu-stat-height` (40px) is its height. For the look of a figure in letters: `--cu-stat-size` (34px), `--cu-stat-weight` (600), `--cu-stat-tracking` (-0.03em) and `--cu-stat-leading` (1.1).

## Badge and avatars

`css/badge.css`, `css/avatar.css`, `css/avatar-group.css`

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
<span
  class="cu-avatar"
  data-size="l"
  data-shape="rounded"
  role="img"
  aria-label="Mei Tanaka, online"
>
  <img src="/covers/mei.webp" alt="" />
  <i data-status="online" aria-hidden="true"></i>
</span>
<span class="cu-avatar" data-size="s" aria-hidden="true"><b>OH</b></span>
```

- **Size:** `data-size` is `s` (28px), `m` (40px), `l` (56px) or `xl` (80px), on one avatar or on `cu-avatars`. For any other size set `--av: 64px`. A `width` alone would leave the cut-out of a group wrong.
- **Color:** `--av-hue`, from 0 to 359, for example worked out from the name. The white initials can be read on every hue. `--av-from` and `--av-to` set the two colors of the fill yourself. `--av-image` lies over them, with a size if it repeats: `radial-gradient(#fff3 1px, #0000 1.6px) 0 0 / 9px 9px`. `--av-weight` (620) is the weight of the initials. A photo has no fill behind it.
- `data-shape="rounded"` in place of the circle. `<i data-status>` is a light in the corner: `online`, `away`, `busy` or `offline`. Say it in the `aria-label` too.
- **Beside a name that is written out** the avatar only decorates: give it `aria-hidden="true"`, and no `role` and `aria-label`.

## Progress

`css/progress-bar.css`, `css/progress-ring.css`

```html
<div class="cu-progress">
  <label for="upload">Uploading <small>12 of 40 pages</small></label>
  <progress id="upload" max="100" value="30">30%</progress>
</div>
<label class="cu-progress" data-tone="success">
  <span>Reading <small>80%</small></span>
  <progress max="100" value="80">80%</progress>
</label>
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

Leave the second circle out at zero. A `<progress>` without a `value` runs along until it knows more. `data-tone`: `success`, `warning`, `danger` or `info`. With a `<label>` around it, as the second one, the bar needs no `id`. `--cu-size` sets the size of the ring, and `--cu-ring-text` the size of its words.

## Skeleton

`css/skeleton.css`

```html
<div class="cu-bones" data-shape="rows" role="status">
  <span class="cu-said">Loading</span>
  <i aria-hidden="true"></i>
  <i aria-hidden="true"></i>
  <i aria-hidden="true"></i>
</div>
<div class="cu-bones" data-shape="lines" role="status">
  <span class="cu-said">Loading</span>
  <i aria-hidden="true"></i>
  <i aria-hidden="true"></i>
</div>
<div class="cu-bones" data-shape="block" role="status">
  <span class="cu-said">Loading</span>
  <i aria-hidden="true"></i>
</div>
```

`data-shape`: `lines`, `rows`, `cards` or `block`. One `<i>` for each. A single card fills the width. `--cu-bone-height` (160px) is the height of a block.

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

On a JavaScript server, `dotSvg("bars", { values: [1, 4], rows: 4, label: "…" })` from `capitano-ui/core` writes this. In another language, the steps are these.

**All kinds**

- `x` counts from the left and `y` from the top, both in dots. The dot in column `c` and line `l`, counted from 0, is `M(c + 0.5) (l + 0.5)h0`. Round to 2 decimals and leave out zeros at the end: `0.5` and not `0.50`.
- Write the paths in the order `off`, `on`, `top`, and leave one out that has no dots. A dot is in one path only.
- The `viewBox` is `0 0 width height`. The `<svg>` has `role="img"` and an `aria-label`, or `aria-hidden="true"` when it only decorates.

**number**

- The signs are the digits and `:` `.` `,` `-` `/` `%`. Anything else is an empty sign, as wide as a space. At most 40 signs.
- Every sign is 7 dots high. Digits, `/` and `%` are 5 wide, `-` and a space 3, `,` is 2, and `:` and `.` are 1. After each sign comes one empty column.
- The dots of each sign are in `dot-signs.json` in the package, line by line from the top: `"7": ["11111", "00001", …]`. A `1` goes in `on` and a `0` in `off`. There is no `top`.
- The width is the sum of all signs and the columns between them, at least 1. The height is 7.

**bars** and **line**

- At most 200 values. One below 0 counts as 0. `rows` is the height, 8 unless you choose another, from 4 to 40.
- A value lights `max(1, round(value / highest × rows))` dots, and 0 lights none.
- Rows count from the bottom: row 0 is at `y = rows - 0.5`. The highest lit dot of a column is its `top`.
- **bars** are 2 dots wide and 1 apart, so the width is `3 × values - 1`. All dots under the top one are `on`, and each of the two columns has a top of its own.
- **line** is 1 dot wide with no gap, so the width is the number of values. Under the top dot, those are `on` where row + column is even. The rest is `off`.

**gauge**

- 48 dots on a circle of radius 21 around 23, 23, in a box of 46 by 46. Dot `i` is at `-225 + 270 × i / 47` degrees: `x = 23 + 21 × cos`, `y = 23 + 21 × sin`. It starts at the lower left and runs clockwise over the top.
- `round(share × 48)` dots are lit, from the first one on. The last lit one is the `top`.

**Size.** A figure has a fixed height, so a width alone does not keep its shape. Set the height, or `data-full`, which makes it as wide as its place and as tall as that needs.

## What the script adds

`html.js` listens at the document once, so parts that htmx or another script adds later work too.

| Part           | With the script                                                                                                                                                                                    |
| -------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Button         | `aria-busy` while its form is on the way, and no second send of it                                                                                                                                 |
| Dialog         | `command` buttons and `closedby` in browsers that lack them, `data-cu-opens` and `data-cu-close`, the handle of a sheet, and the focus back on what opened it. One that arrives `open` turns modal |
| Menu           | Arrow keys, Home, End and letters. The focus goes to the first row, and Escape does not reach the page                                                                                             |
| Popover        | Its place at the button, in browsers without anchor positioning. It closes when the focus leaves it, and with `data-cu-close`                                                                      |
| Toast          | Close buttons, `toast()`, and the `cap-toast` and `cap-undo` events                                                                                                                                |
| Command list   | Arrow keys, Home, End and Enter                                                                                                                                                                    |
| Tooltip        | Escape hides it                                                                                                                                                                                    |
| Search box     | The clear button                                                                                                                                                                                   |
| File drop      | Dropping files, pictures and the size limit                                                                                                                                                        |
| Range          | The value next to it                                                                                                                                                                               |
| Number         | The two buttons                                                                                                                                                                                    |
| Text field     | The count, showing a password, and a text area that grows                                                                                                                                          |
| All form parts | An error goes when the value changes                                                                                                                                                               |
| Notice         | The close button                                                                                                                                                                                   |
| Form errors    | The focus on arrival, and links to a field by its name                                                                                                                                             |
| Tabs           | The open one is brought into sight                                                                                                                                                                 |
| Mosaic         | The squares                                                                                                                                                                                        |

When a form is reset, the value of a range, the count of a text field and the chosen files follow, and a file that was refused no longer holds the form back.

It leaves the components of React, Vue and Svelte and the `<cap-…>` tags alone, so they can be on the same page. It needs no inline script or style, so a strict Content Security Policy is fine. The pictures in a file drop need `img-src blob:`.

### Attributes the script reads

Every one starts with `data-cu-`, so that it does not meet one of your own. The only other one is `data-invalid`, which the script takes off a form part.

| Attribute                 | On                                    | What it does                                                               |
| ------------------------- | ------------------------------------- | -------------------------------------------------------------------------- |
| `data-cu-live`            | any part                              | The script leaves this part alone. The components write it, and so can you |
| `data-cu-align="end"`     | menu, popover                         | Lines the panel up with the end of its button                              |
| `data-cu-placed`          | menu, popover                         | The panel is not put at its button, at any width                           |
| `data-cu-opens="id"`      | a link or button                      | Opens the dialog with this id                                              |
| `data-cu-close`           | a button in a dialog, menu or popover | Closes it                                                                  |
| `data-cu-pull`            | `cu-head` of a dialog                 | The header pulls a sheet shut, as its handle does                          |
| `data-cu-wait="60"`       | `<form>`                              | Seconds until a form that gets no answer can be sent again                 |
| `data-cu-own`             | a form in a toast                     | It is sent as any other form, with no `cap-undo` event                     |
| `data-cu-life="stay"`     | a toast                               | It stays until it is closed                                                |
| `data-cu-count`           | `<small>` in a text field             | Shows the count                                                            |
| `data-cu-left="{n} left"` | the same `<small>`                    | What is read out near the limit                                            |
| `data-cu-left-one`        | the same `<small>`                    | The same, for one letter                                                   |
| `data-cu-show="id"`       | a button                              | Shows and hides the password in this field                                 |
| `data-cu-grow`            | `<textarea>`                          | It grows with its text                                                     |
| `data-cu-error`           | the error of a form part              | Red, and hidden when the value changes                                     |
| `data-cu-unit="%"`        | `<input type="range">`                | Written after the value                                                    |
| `data-cu-step="up"`       | a button of a number                  | `up` or `down`                                                             |
| `data-cu-max-bytes`       | `<input type="file">`                 | Largest size of one file                                                   |
| `data-cu-pattern`         | mosaic                                | The pattern                                                                |
| `data-cu-values`          | mosaic                                | Numbers in place of a pattern                                              |
| `data-cu-cell`            | mosaic                                | Size of a square                                                           |
| `data-cu-strength`        | mosaic                                | How strong the squares are                                                 |

From the styles it reads two properties: `--cu-placed: page` on a menu or popover, and `--cu-mosaic-strength` on a mosaic.

The script writes these itself, for your styles to use: `data-cu-shown` on a password button, `data-cu-over` on a file drop while a file is held over it, `data-cu-leaving` on a notice that goes, `data-cu-pulled` on a sheet that is being pulled, `data-cu-sent` on a button it set to busy, `data-cu-hushed` on a tooltip that Escape hid, `data-cu-voice` on the line it reads out, and `data-cu-squares` on the canvas of a mosaic.
