// For pages written in plain HTML. The parts in HTML.md look right and mostly
// work with styles alone. This one file adds what styles cannot do, for all of
// them. Everything is heard at the document, so markup that arrives later, from
// htmx for example, works without a second call.
//
//   <script type="module" src="html.js"></script>
//
// React, Vue, Svelte and the cap- tags do all of this themselves. Their parts
// carry data-cu-live, and are left alone here.
//
// Every attribute that this file reads starts with data-cu-, so that it does
// not meet one of the page. The one exception is data-invalid on a part.
import { openDialog, startCommands } from "./commands.js";
import {
  floatKeys,
  floatFocus,
  floatWith,
  panelButton,
  startPanels,
} from "./float.js";
import {
  fileProblem,
  fileSize,
  goToField,
  growField,
  hasFiles,
  leavePart,
  lettersLeft,
  takeFiles,
} from "./form-core.js";
import {
  mountMosaic,
  type MosaicHandle,
  type MosaicPattern,
} from "./mosaic.js";
import { startToasts } from "./toast.js";

export { toast, type ToastOptions } from "./toast.js";
export { openDialog } from "./commands.js";
export { dotSvg } from "./dots-svg.js";

const closest = <T extends HTMLElement>(target: unknown, selector: string) =>
  target instanceof Element ? target.closest<T>(selector) : null;
const plain = (part: Element | null | undefined): part is HTMLElement =>
  part instanceof HTMLElement && !part.matches("[data-cu-live]");
const say = (field: Element, ...types: string[]) => {
  for (const type of types)
    field.dispatchEvent(new Event(type, { bubbles: true }));
};

/* ----------------------------------------------- What a new part needs */

const mosaics = new Map<HTMLElement, MosaicHandle>();
const squares = ":scope > canvas[data-cu-squares]";
const mosaicWords = [
  "data-cu-pattern",
  "data-cu-values",
  "data-cu-cell",
  "data-cu-strength",
];
function mosaicOptions(box: HTMLElement) {
  const [pattern, values, cell, strength] = mosaicWords.map((name) =>
    box.getAttribute(name),
  );
  return {
    pattern: (pattern ?? undefined) as MosaicPattern | undefined,
    values: values ? values.split(",").map(Number) : undefined,
    cell: cell ? Number(cell) : undefined,
    strength: strength ? Number(strength) : undefined,
  };
}
function drawMosaic(box: HTMLElement) {
  if (mosaics.has(box)) return;
  let canvas = box.querySelector<HTMLCanvasElement>(squares);
  if (!canvas) {
    canvas = document.createElement("canvas");
    canvas.setAttribute("aria-hidden", "true");
    // Its own mark, as the page can have a canvas there too.
    canvas.setAttribute("data-cu-squares", "");
    box.prepend(canvas);
  }
  mosaics.set(box, mountMosaic(canvas, mosaicOptions(box)));
}

const news =
  ".cu-mosaic, .cu-tabs, .cu-errors, .cu-command, dialog.cu-dialog[open], textarea[data-cu-grow]";
function arrive(root: ParentNode) {
  const found = Array.from(root.querySelectorAll<HTMLElement>(news));
  if (root instanceof HTMLElement && root.matches(news)) found.unshift(root);
  for (const part of found) {
    if (!plain(part)) continue;
    if (part.matches(".cu-mosaic")) drawMosaic(part);
    else if (part instanceof HTMLDialogElement) openDialog(part);
    else if (part instanceof HTMLTextAreaElement) growField(part);
    else if (part.matches(".cu-tabs")) {
      const tab = part.querySelector<HTMLElement>("[aria-current]");
      if (tab && part.scrollWidth > part.clientWidth)
        part.scrollLeft =
          tab.offsetLeft - (part.clientWidth - tab.offsetWidth) / 2;
    } else if (part.matches(".cu-errors")) {
      // A field that the server marked autofocus is the better place to start.
      if (!document.querySelector("[autofocus]")) part.focus();
    } else settle(part);
  }
}

/* -------------------------------------------------- Menus and popovers */

const stops = new WeakMap<HTMLElement, () => void>();
/** Whether the styles put this panel at its button by themselves. */
const placed = (panel: HTMLElement) => {
  const area = getComputedStyle(panel).getPropertyValue("position-area");
  return !!area && area !== "none";
};

function toggled(event: Event) {
  const panel = event.target as HTMLElement;
  if (!plain(panel) || !panel.matches(".cu-menu-list, .cu-pop-card")) return;
  stops.get(panel)?.();
  stops.delete(panel);
  if ((event as ToggleEvent).newState !== "open") return;
  const button = panelButton(panel);
  // New browsers keep it at its button by themselves, and with data-cu-placed
  // the page has a place of its own for it.
  if (button && !panel.matches("[data-cu-placed]") && !placed(panel))
    stops.set(panel, floatWith(panel, button, panel.dataset.cuAlign === "end"));
  if (panel.matches(".cu-menu-list")) floatFocus(panel);
}

/* --------------------------------------------------------- Command list */

const optionsOf = (input: Element) =>
  Array.from(
    document
      .getElementById(input.getAttribute("aria-controls") ?? "")
      ?.querySelectorAll<HTMLElement>('[role="option"]') ?? [],
  );
let named = 0;
/** Marks a row of a command list, counted from 0 and around the ends. */
function choose(part: Element, index: number) {
  const input = part.querySelector<HTMLElement>('[role="combobox"]');
  if (!input) return;
  const all = optionsOf(input);
  const at = all.length ? (index + all.length) % all.length : -1;
  all.forEach((row, i) => row.setAttribute("aria-selected", String(i === at)));
  if (at < 0) return input.removeAttribute("aria-activedescendant");
  all[at].id ||= "cu-row-" + ++named;
  input.setAttribute("aria-activedescendant", all[at].id);
  // Scrolls the list only. scrollIntoView would move the page as well.
  const list = all[at].closest<HTMLElement>('[role="listbox"]');
  if (!list) return;
  const box = list.getBoundingClientRect();
  const row = all[at].getBoundingClientRect();
  list.scrollTop +=
    Math.min(0, row.top - box.top) + Math.max(0, row.bottom - box.bottom);
}

// The row that someone went to with the keys, and an Enter that came before
// the rows did.
const reached = new WeakMap<Element, string>();
const waiting = new WeakMap<Element, { text: string; until: number }>();
const rowKey = (row: Element) =>
  row.getAttribute("href") || (row.textContent ?? "").trim();
/** Marks a row after new ones arrived. */
function settle(part: Element) {
  const input = part.querySelector<HTMLInputElement>('[role="combobox"]');
  if (!input) return;
  const all = optionsOf(input);
  const key = reached.get(part);
  const known = key ? all.findIndex((row) => rowKey(row) === key) : -1;
  const told = all.findIndex(
    (row) => row.getAttribute("aria-selected") === "true",
  );
  choose(part, Math.max(0, known >= 0 ? known : told));
  const enter = waiting.get(part);
  if (!enter || !all.length || busy(input)) return;
  waiting.delete(part);
  if (enter.text === input.value && Date.now() < enter.until)
    all.find((row) => row.getAttribute("aria-selected") === "true")?.click();
}
/** Whether an answer is on its way. */
const busy = (input: Element) =>
  !!input.closest(".htmx-request") ||
  document
    .getElementById(input.getAttribute("aria-controls") ?? "")
    ?.getAttribute("aria-busy") === "true";

function commandKeys(event: KeyboardEvent) {
  const input = closest<HTMLInputElement>(
    event.target,
    '.cu-command [role="combobox"]',
  );
  const part = input?.closest(".cu-command");
  if (!input || !plain(part) || event.isComposing) return;
  const all = optionsOf(input);
  const at = all.findIndex(
    (row) => row.getAttribute("aria-selected") === "true",
  );
  const to = (index: number) => {
    event.preventDefault();
    choose(part, index);
    const row = all.find((one) => one.getAttribute("aria-selected") === "true");
    if (row) reached.set(part, rowKey(row));
  };
  const step = { ArrowDown: 1, ArrowUp: -1 }[event.key];
  if (step) to(at < 0 && step < 0 ? -1 : at + step);
  else if (event.key === "Home" && !event.shiftKey && all.length) to(0);
  else if (event.key === "End" && !event.shiftKey && all.length) to(-1);
  else if (event.key === "Enter") {
    event.preventDefault();
    if (all[at] && !busy(input)) all[at].click();
    // For the rows that are still on their way.
    else waiting.set(part, { text: input.value, until: Date.now() + 5000 });
  } else if (event.key === "Escape") waiting.delete(part);
}

/* --------------------------------------------------------------- Fields */

function showFiles(input: HTMLInputElement) {
  const part = input.closest<HTMLElement>(".cu-drop");
  if (!plain(part)) return;
  const files = Array.from(input.files ?? []);
  const problem = fileProblem(files, Number(input.dataset.cuMaxBytes) || 0);
  input.setCustomValidity(problem);
  const alert = part.querySelector('[role="alert"]');
  if (alert) alert.textContent = problem;
  part.querySelector("ul")?.replaceChildren(
    ...files.map((file) => {
      const row = document.createElement("li");
      if (/^image\/(png|jpe?g|webp|gif|avif)$/.test(file.type)) {
        const picture = document.createElement("img");
        picture.alt = "";
        picture.onload = picture.onerror = () =>
          URL.revokeObjectURL(picture.src);
        picture.src = URL.createObjectURL(file);
        row.append(picture);
      }
      const name = document.createElement("span");
      const size = document.createElement("small");
      name.textContent = file.name;
      size.textContent = fileSize(file.size);
      row.append(name, size);
      return row;
    }),
  );
}

const isField = (
  target: unknown,
): target is HTMLInputElement | HTMLTextAreaElement =>
  target instanceof HTMLInputElement || target instanceof HTMLTextAreaElement;

/** Writes what stands next to a field: the value of a range, or a count. */
function follow(field: HTMLInputElement | HTMLTextAreaElement) {
  const range = field.closest(".cu-range");
  if (plain(range)) {
    const output = range.querySelector("output");
    if (output) output.textContent = field.value + (field.dataset.cuUnit ?? "");
  }
  // The count of a field. The other frameworks write theirs themselves.
  const count = field
    .closest(".cu-input")
    ?.querySelector<HTMLElement>("small[data-cu-count]");
  if (count && field.maxLength > 0) {
    count.textContent = field.value.length + "/" + field.maxLength;
    tellLeft(count, field);
  }
  if (field.matches("textarea[data-cu-grow]"))
    growField(field as HTMLTextAreaElement);
}

const pauses = new WeakMap<Element, ReturnType<typeof setTimeout>>();
/** Reads out how many letters are left near the limit, after a pause. */
function tellLeft(
  count: HTMLElement,
  field: HTMLInputElement | HTMLTextAreaElement,
) {
  const box = count.closest(".cu-input")!;
  let voice = box.querySelector(":scope > [data-cu-voice]");
  if (!voice) {
    voice = document.createElement("span");
    voice.className = "cu-said";
    voice.setAttribute("role", "status");
    voice.setAttribute("data-cu-voice", "");
    box.append(voice);
  }
  clearTimeout(pauses.get(box));
  pauses.set(
    box,
    setTimeout(() => {
      voice.textContent = lettersLeft(
        field.value.length,
        field.maxLength,
        count.dataset.cuLeft,
        count.dataset.cuLeftOne,
      );
    }, 700),
  );
}

const marked =
  ".cu-input, .cu-check, .cu-switch, .cu-radio, .cu-chips, .cu-segments, .cu-swatches, .cu-drop";
/** An error of the server is about the old value. A new one takes it off. */
function forgive(field: Element) {
  const part = field.closest(marked);
  if (!plain(part)) return;
  if (!part.matches("[data-invalid]")) return;
  part.removeAttribute("data-invalid");
  const errors = Array.from(
    part.querySelectorAll<HTMLElement>("[data-cu-error]"),
  );
  for (const error of errors) error.hidden = true;
  const ids = errors.map((error) => error.id);
  for (const one of [
    part,
    ...part.querySelectorAll("[aria-invalid], [aria-describedby]"),
  ]) {
    one.removeAttribute("aria-invalid");
    const about = (one.getAttribute("aria-describedby") ?? "")
      .split(/\s+/)
      .filter((id) => id && !ids.includes(id));
    if (about.length) one.setAttribute("aria-describedby", about.join(" "));
    else one.removeAttribute("aria-describedby");
  }
}

/** Shows a password, or hides it. The button names the field by its id. */
function showPassword(button: Element, show: boolean) {
  const id = button.getAttribute("data-cu-show");
  const input = id
    ? document.getElementById(id)
    : button.closest(".cu-input-box")?.querySelector("input");
  if (!(input instanceof HTMLInputElement)) return;
  input.type = show ? "text" : "password";
  button.toggleAttribute("data-cu-shown", show);
  if (button.hasAttribute("aria-pressed"))
    button.setAttribute("aria-pressed", String(show));
}

// The forms that are on their way, with how to let each one go again.
const onWay = new Map<HTMLFormElement, () => void>();
/** A form is on its way: its button waits, and nothing sends it twice. */
function sent(event: SubmitEvent) {
  const form = event.target as HTMLFormElement;
  const button = event.submitter as HTMLButtonElement | null;
  if (!event.defaultPrevented)
    // A browser would keep a shown password in its list of old answers.
    for (const eye of document.querySelectorAll(
      "[data-cu-show][data-cu-shown]",
    )) {
      const id = eye.getAttribute("data-cu-show");
      const input = id
        ? document.getElementById(id)
        : eye.closest(".cu-input-box")?.querySelector("input");
      if (input && (input as HTMLInputElement).form === form)
        showPassword(eye, false);
    }
  // Its other buttons, and the Enter key, would send it again.
  if (onWay.has(form)) return event.preventDefault();
  if (!button?.matches(".cu-btn:has(> .cu-btn-wait)")) return;
  if (button.getAttribute("aria-busy") === "true")
    return event.preventDefault();
  const how = button.getAttribute("formmethod") ?? form.getAttribute("method");
  const where =
    button.getAttribute("formtarget") ?? form.getAttribute("target");
  // A page that sends it itself says when it is busy. A dialog that closes,
  // and an answer in another tab, leave this page as it is.
  if (
    event.defaultPrevented ||
    how === "dialog" ||
    (where && where !== "_self")
  )
    return;
  button.setAttribute("aria-busy", "true");
  button.setAttribute("data-cu-sent", "");
  const free = () => {
    clearTimeout(late);
    onWay.delete(form);
    button.removeAttribute("data-cu-sent");
    button.removeAttribute("aria-busy");
  };
  // An answer that never comes must not lock the form for good.
  const late = setTimeout(free, (Number(form.dataset.cuWait) || 15) * 1000);
  onWay.set(form, free);
  // A listener after this one can still stop it.
  setTimeout(() => {
    if (event.defaultPrevented) free();
  });
}
/** Back on the page, after the back button. */
function returned() {
  for (const free of [...onWay.values()]) free();
  // A page that was kept as it was, with a button that still waits.
  for (const button of document.querySelectorAll("[data-cu-sent]")) {
    button.removeAttribute("data-cu-sent");
    button.removeAttribute("aria-busy");
  }
}

/** A form that is reset sends no event for its fields. */
function emptied(event: Event) {
  const form = event.target;
  if (!(form instanceof HTMLFormElement)) return;
  const fields = Array.from(form.elements).filter(isField);
  // Only a field that holds files now has shown any.
  const full = fields.filter(
    (field): field is HTMLInputElement =>
      field instanceof HTMLInputElement && !!field.files?.length,
  );
  // After the browser has put the fields back.
  setTimeout(() => {
    if (event.defaultPrevented) return;
    fields.forEach(follow);
    full.forEach(showFiles);
  });
}

function pressed(event: MouseEvent) {
  const button = closest<HTMLButtonElement>(event.target, "button, a");
  if (!button) return;
  if (button.matches("button.cu-close")) {
    const search = button.closest(".cu-search");
    const notice = button.closest(".cu-notice");
    if (plain(search)) {
      const input = search.querySelector<HTMLInputElement>(
        'input[type="search"]',
      );
      if (input) {
        input.value = "";
        input.focus();
        // htmx and filters listen for these.
        say(input, "input", "change", "search");
      }
    } else if (plain(notice)) leavePart(notice, () => notice.remove());
  } else if (button.matches(".cu-number-step")) {
    const part = button.closest(".cu-number");
    const input = part?.querySelector("input");
    if (plain(part) && input) {
      // A field with step="any" has no step to take, and says so by throwing.
      try {
        if (button.dataset.cuStep === "up") input.stepUp();
        else input.stepDown();
      } catch {
        return;
      }
      say(input, "input", "change");
    }
  } else if (button.matches('[role="menuitem"]')) {
    const menu = button.closest<HTMLElement>(".cu-menu-list");
    if (plain(menu) && menu.matches(":popover-open")) {
      menu.hidePopover();
      panelButton(menu)?.focus();
    }
  } else if (button.matches("[data-cu-show]")) {
    showPassword(button, !button.hasAttribute("data-cu-shown"));
  } else if (button.matches('.cu-errors a[href^="#"]')) {
    if (!plain(button.closest(".cu-errors"))) return;
    let key = button.getAttribute("href")!.slice(1);
    try {
      key = decodeURIComponent(key);
    } catch {
      // A stray % in the address: the field may still be named just so.
    }
    if (key && goToField(key)) event.preventDefault();
  }
}

const dropArea = (event: DragEvent) => {
  const area = closest(event.target, ".cu-drop-area");
  return area && plain(area.closest(".cu-drop")) && hasFiles(event.dataTransfer)
    ? area
    : null;
};
function dragged(event: DragEvent) {
  const area = dropArea(event);
  if (!area) return;
  if (event.type === "dragleave") {
    if (!area.contains(event.relatedTarget as Node | null))
      delete area.dataset.cuOver;
    return;
  }
  event.preventDefault();
  if (event.type === "dragover") area.dataset.cuOver = "";
  else {
    delete area.dataset.cuOver;
    const input = area.querySelector<HTMLInputElement>('input[type="file"]');
    if (input) takeFiles(input, event.dataTransfer!.files);
  }
}

/* ---------------------------------------------------------------- Start */

/** Starts once for the page. Importing the file does this by itself. */
export function startHtml() {
  const page = document as unknown as Record<symbol, boolean>;
  const once = Symbol.for("capitano.html");
  if (page[once]) return;
  page[once] = true;
  startCommands();
  startToasts();
  startPanels();
  document.addEventListener("toggle", toggled, true);
  document.addEventListener("keydown", (event) => {
    const menu = closest(event.target, ".cu-menu-list");
    if (plain(menu)) floatKeys(menu, event);
    else if (event.key === "ArrowDown") {
      const button = closest(event.target, "button[popovertarget]");
      const list =
        button &&
        document.getElementById(button.getAttribute("popovertarget")!);
      if (
        button &&
        plain(list) &&
        list.matches(".cu-menu-list:not(:popover-open)")
      ) {
        event.preventDefault();
        // As a press, so that the browser knows its button.
        button.click();
        floatFocus(list);
      }
    }
    if (event.key === "Escape")
      for (const tip of document.querySelectorAll(
        ".cu-tip:is(:hover, :focus-within)",
      ))
        tip.setAttribute("data-cu-hushed", "");
    commandKeys(event);
  });
  // Not when it enters: rows that appear under a resting pointer must not take
  // the place of the one the keys went to.
  document.addEventListener("pointermove", ({ target }) => {
    const row = closest(
      target,
      '.cu-command [role="option"]:not([aria-selected="true"])',
    );
    const part = row?.closest(".cu-command");
    const input = part?.querySelector('[role="combobox"]');
    if (row && plain(part) && input)
      choose(part, optionsOf(input).indexOf(row));
  });
  for (const type of ["pointerout", "focusout"])
    document.addEventListener(type, (event) => {
      const tip = closest(event.target, ".cu-tip[data-cu-hushed]");
      if (tip && !tip.contains((event as PointerEvent).relatedTarget as Node))
        tip.removeAttribute("data-cu-hushed");
    });
  document.addEventListener("input", ({ target }) => {
    if (isField(target)) follow(target);
    // Someone types on: the row and the Enter of before no longer count.
    const part = closest(target, ".cu-command");
    if (part) {
      reached.delete(part);
      waiting.delete(part);
    }
  });
  document.addEventListener("submit", sent);
  window.addEventListener("pageshow", returned);
  document.addEventListener("reset", emptied);
  document.addEventListener("change", ({ target }) => {
    if (target instanceof Element) forgive(target);
    if (target instanceof HTMLInputElement && target.type === "file")
      showFiles(target);
  });
  document.addEventListener("click", pressed);
  for (const type of ["dragover", "dragleave", "drop"] as const)
    document.addEventListener(type, dragged);
  const start = () => {
    arrive(document);
    new MutationObserver((records) => {
      for (const { addedNodes, target } of records) {
        for (const node of addedNodes)
          if (node instanceof HTMLElement && node.isConnected) arrive(node);
        // New rows from a server: the first one is marked.
        const part = closest(target, ".cu-command");
        if (addedNodes.length && plain(part)) settle(part);
      }
      for (const [box, mosaic] of mosaics)
        if (!box.isConnected || !box.querySelector(squares)) {
          mosaic.destroy();
          mosaics.delete(box);
          // A page patcher can throw away a canvas it did not write.
          if (box.isConnected) drawMosaic(box);
        }
    }).observe(document.documentElement, { childList: true, subtree: true });
    // A morph or a script gives it another pattern: the drawing changes in
    // place, and does not arrive again.
    new MutationObserver((records) => {
      for (const { target } of records)
        if (target instanceof HTMLElement)
          mosaics.get(target)?.update(mosaicOptions(target));
    }).observe(document.documentElement, {
      subtree: true,
      attributes: true,
      attributeFilter: mosaicWords,
    });
  };
  if (document.readyState === "loading")
    document.addEventListener("DOMContentLoaded", start, { once: true });
  else start();
}

if (typeof document !== "undefined") startHtml();
