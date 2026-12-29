// For pages written in plain HTML. The parts in HTML.md look right and mostly
// work with styles alone. This one file adds what styles cannot do, for all of
// them. Everything is heard at the document, so markup that arrives later, from
// htmx for example, works without a second call.
//
//   <script type="module" src="html.js"></script>
//
// React, Vue, Svelte and the cap- tags do all of this themselves. Their parts
// carry data-live, and are left alone here.
import { openDialog, startCommands } from "./commands.js";
import { floatKeys, floatRows, floatWith } from "./float.js";
import {
  fileProblem,
  fileSize,
  goToField,
  hasFiles,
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
  part instanceof HTMLElement && !part.matches("[data-live]");
const say = (field: Element, ...types: string[]) => {
  for (const type of types)
    field.dispatchEvent(new Event(type, { bubbles: true }));
};

/* ----------------------------------------------- What a new part needs */

const mosaics = new Map<HTMLElement, MosaicHandle>();
function drawMosaic(box: HTMLElement) {
  if (mosaics.has(box)) return;
  let canvas = box.querySelector<HTMLCanvasElement>(":scope > canvas");
  if (!canvas) {
    canvas = document.createElement("canvas");
    canvas.setAttribute("aria-hidden", "true");
    box.prepend(canvas);
  }
  const { pattern, values, cell, strength } = box.dataset;
  mosaics.set(
    box,
    mountMosaic(canvas, {
      pattern: pattern as MosaicPattern | undefined,
      values: values ? values.split(",").map(Number) : undefined,
      cell: cell ? Number(cell) : undefined,
      strength: strength ? Number(strength) : undefined,
    }),
  );
}

const news =
  ".cu-mosaic, .cu-tabs, .cu-errors, .cu-command, dialog.cu-dialog[open]";
function arrive(root: ParentNode) {
  const found = Array.from(root.querySelectorAll<HTMLElement>(news));
  if (root instanceof HTMLElement && root.matches(news)) found.unshift(root);
  for (const part of found) {
    if (!plain(part)) continue;
    if (part.matches(".cu-mosaic")) drawMosaic(part);
    else if (part instanceof HTMLDialogElement) {
      // One of React comes with its own script.
      if (!part.hasAttribute("data-modal")) openDialog(part);
    } else if (part.matches(".cu-tabs")) {
      const tab = part.querySelector<HTMLElement>("[aria-current]");
      if (tab && part.scrollWidth > part.clientWidth)
        part.scrollLeft =
          tab.offsetLeft - (part.clientWidth - tab.offsetWidth) / 2;
    } else if (part.matches(".cu-errors")) {
      // A field that the server marked autofocus is the better place to start.
      if (!document.querySelector("[autofocus]")) part.focus();
    } else choose(part, 0);
  }
}

/* -------------------------------------------------- Menus and popovers */

const stops = new WeakMap<HTMLElement, () => void>();
const buttonOf = (panel: HTMLElement) =>
  panel.id
    ? document.querySelector<HTMLElement>(
        `[popovertarget="${CSS.escape(panel.id)}"]`,
      )
    : null;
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
  const button = buttonOf(panel);
  // New browsers keep it at its button by themselves.
  if (button && !placed(panel))
    stops.set(panel, floatWith(panel, button, panel.dataset.align === "end"));
  if (panel.matches(".cu-menu-list")) floatRows(panel)[0]?.focus();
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

function commandKeys(event: KeyboardEvent) {
  const input = closest(event.target, '.cu-command [role="combobox"]');
  const part = input?.closest(".cu-command");
  if (!input || !plain(part) || event.isComposing) return;
  const all = optionsOf(input);
  const at = all.findIndex(
    (row) => row.getAttribute("aria-selected") === "true",
  );
  const step = { ArrowDown: 1, ArrowUp: -1 }[event.key];
  if (step) {
    event.preventDefault();
    choose(part, at < 0 && step < 0 ? -1 : at + step);
  } else if (event.key === "Enter" && all[at]) {
    event.preventDefault();
    all[at].click();
  }
}

/* --------------------------------------------------------------- Fields */

function showFiles(input: HTMLInputElement) {
  const part = input.closest<HTMLElement>(".cu-drop");
  if (!plain(part)) return;
  const files = Array.from(input.files ?? []);
  const problem = fileProblem(files, Number(input.dataset.maxBytes) || 0);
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
    if (output) output.textContent = field.value + (field.dataset.unit ?? "");
  }
  // The count of a field. The other frameworks write theirs themselves.
  const count = field
    .closest(".cu-input")
    ?.querySelector<HTMLElement>("small[data-count]");
  if (count && field.maxLength > 0)
    count.textContent = field.value.length + "/" + field.maxLength;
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
    } else if (plain(notice)) notice.remove();
  } else if (button.matches(".cu-number-step")) {
    const part = button.closest(".cu-number");
    const input = part?.querySelector("input");
    if (plain(part) && input) {
      // A field with step="any" has no step to take, and says so by throwing.
      try {
        if (button.dataset.step === "up") input.stepUp();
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
      buttonOf(menu)?.focus();
    }
  } else if (button.matches(".cu-input-box > button[data-show]")) {
    const input = button.parentElement!.querySelector("input");
    if (!input) return;
    const show = input.type === "password";
    input.type = show ? "text" : "password";
    button.setAttribute("aria-pressed", String(show));
    button.textContent = show ? "Hide" : "Show";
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
      delete area.dataset.over;
    return;
  }
  event.preventDefault();
  if (event.type === "dragover") area.dataset.over = "";
  else {
    delete area.dataset.over;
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
  document.addEventListener("toggle", toggled, true);
  document.addEventListener("keydown", (event) => {
    const menu = closest(event.target, ".cu-menu-list");
    if (plain(menu)) {
      // Safari does not give a pressed button the focus, so it would not
      // come back to it either.
      if (event.key === "Escape") buttonOf(menu)?.focus();
      floatKeys(menu, event);
    }
    commandKeys(event);
  });
  document.addEventListener("pointerover", ({ target }) => {
    const row = closest(target, '.cu-command [role="option"]');
    const part = row?.closest(".cu-command");
    const input = part?.querySelector('[role="combobox"]');
    if (row && plain(part) && input)
      choose(part, optionsOf(input).indexOf(row));
  });
  document.addEventListener("input", ({ target }) => {
    if (isField(target)) follow(target);
  });
  document.addEventListener("reset", emptied);
  document.addEventListener("change", ({ target }) => {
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
        if (addedNodes.length && plain(part)) choose(part, 0);
      }
      for (const [box, mosaic] of mosaics)
        if (!box.isConnected || !box.querySelector(":scope > canvas")) {
          mosaic.destroy();
          mosaics.delete(box);
          // A page patcher can throw away a canvas it did not write.
          if (box.isConnected) drawMosaic(box);
        }
    }).observe(document.documentElement, { childList: true, subtree: true });
  };
  if (document.readyState === "loading")
    document.addEventListener("DOMContentLoaded", start, { once: true });
  else start();
}

if (typeof document !== "undefined") startHtml();
