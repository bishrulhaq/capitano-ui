// command="show-modal" commandfor="id" on a button opens a dialog with no
// script at all in new browsers. This does the same in the ones before that.
// No framework in here: the Dialog component and html.js share it.
import { panelButton } from "./float.js";

/**
 * Opens a dialog as a modal, also one that the server sent already open. The
 * focus goes back to opener when it closes. Without one it goes back to the
 * button that was pressed just now.
 */
export function openDialog(
  dialog: HTMLDialogElement,
  opener?: HTMLElement | null,
) {
  if (dialog.matches(":modal") || !dialog.isConnected) return;
  // Open without being modal: shown by its attribute, before any script.
  if (dialog.open) dialog.removeAttribute("open");
  const from = opener ?? opening;
  if (from) openers.set(dialog, from);
  dialog.showModal();
}

type CommandButton = Element & { command?: string; disabled?: boolean };

function run(button: CommandButton) {
  const target = document.getElementById(
    button.getAttribute("commandfor") ?? "",
  );
  if (!target || button.disabled) return;
  const command = button.getAttribute("command");
  if (target instanceof HTMLDialogElement) {
    if (command === "show-modal") openDialog(target);
    else if (command === "close" || command === "request-close")
      target.close((button as HTMLButtonElement).value);
  } else if (target.popover) {
    if (command === "toggle-popover") target.togglePopover();
    else if (command === "show-popover") target.showPopover();
    else if (command === "hide-popover") target.hidePopover();
  }
}

// Where the last press began. A text selection that ends outside of a dialog
// is no click on its backdrop.
let pressed: EventTarget | null = null;
const beside = (dialog: HTMLElement, event: MouseEvent) => {
  const box = dialog.getBoundingClientRect();
  return (
    event.clientX < box.left ||
    event.clientX > box.right ||
    event.clientY < box.top ||
    event.clientY > box.bottom
  );
};

// What opened each dialog. The browser gives the focus back by itself, but not
// to a row of a menu that has closed, and in Safari not to a pressed button.
const openers = new WeakMap<Element, HTMLElement>();
// The button that is being pressed right now, for a dialog that a script opens.
let opening: HTMLElement | null = null;
function remember(event: Event) {
  opening =
    (event.target as Element).closest?.<HTMLElement>("button, a[href]") ?? null;
  setTimeout(() => (opening = null));
  const button = (event.target as Element).closest?.<HTMLElement>(
    "button[commandfor], [data-cu-opens]",
  );
  const id =
    button?.getAttribute("commandfor") ?? button?.getAttribute("data-cu-opens");
  const dialog = id && document.getElementById(id);
  if (button && dialog instanceof HTMLDialogElement && !dialog.open)
    openers.set(dialog, button);
}
const canFocus = (element: Element | null | undefined) =>
  !!element?.isConnected && element.getClientRects().length > 0;
const onBody = () => document.activeElement === document.body;
function goBack(event: Event) {
  const dialog = event.target as Element;
  if (!dialog.matches?.(".cu-dialog")) return;
  const opener = openers.get(dialog);
  openers.delete(dialog);
  if (!opener) return;
  // After the browser has tried.
  setTimeout(() => {
    const now = document.activeElement;
    if (now && now !== document.body && canFocus(now)) return;
    const panel = opener.closest<HTMLElement>("[popover]");
    const target = canFocus(opener) ? opener : panel && panelButton(panel);
    target?.focus();
  });
}

const controls =
  "a, button, input, select, textarea, label, summary, [tabindex], [contenteditable]";
/**
 * A handle on a sheet: pulled far enough, or fast, it closes the sheet. A
 * header with data-cu-pull does the same, but only where the handle is shown,
 * as everywhere else the dialog is no sheet.
 */
function pull(event: PointerEvent) {
  const from = event.target as Element;
  const grip = from.closest?.<HTMLElement>(".cu-grip, .cu-head[data-cu-pull]");
  const dialog = grip?.closest<HTMLDialogElement>("dialog.cu-dialog");
  if (!grip || !dialog || event.button) return;
  if (!grip.matches(".cu-grip")) {
    const handle = dialog.querySelector(":scope > .cu-grip");
    const control = from.closest(controls);
    if (!handle?.getClientRects().length || grip.contains(control)) return;
  }
  event.preventDefault();
  const start = event.clientY;
  const began = event.timeStamp;
  let far = 0;
  const move = (next: PointerEvent) => {
    if (next.pointerId !== event.pointerId) return;
    far = Math.max(0, next.clientY - start);
    dialog.setAttribute("data-cu-pulled", "");
    dialog.style.translate = "0 " + far + "px";
  };
  const end = (last: PointerEvent) => {
    if (last.pointerId !== event.pointerId) return;
    grip.removeEventListener("pointermove", move);
    grip.removeEventListener("pointerup", end);
    grip.removeEventListener("pointercancel", end);
    dialog.removeAttribute("data-cu-pulled");
    const speed = far / Math.max(1, last.timeStamp - began);
    const shut =
      last.type === "pointerup" &&
      (far > dialog.offsetHeight * 0.3 || (far > 30 && speed > 0.6));
    if (!shut) return void (dialog.style.translate = "");
    // It goes on down from where it is, and is ready for the next time.
    dialog.style.translate = "0 100%";
    dialog.close();
    // At once when it is opened again before that.
    const clear = (event?: Event) => {
      if (event && (event as ToggleEvent).newState !== "open") return;
      dialog.style.translate = "";
      dialog.removeEventListener("beforetoggle", clear);
    };
    dialog.addEventListener("beforetoggle", clear);
    setTimeout(clear, 350);
  };
  grip.setPointerCapture(event.pointerId);
  grip.addEventListener("pointermove", move);
  grip.addEventListener("pointerup", end);
  grip.addEventListener("pointercancel", end);
}

/** Starts listening, once for the page, for what the browser cannot do yet. */
export function startCommands() {
  const page = document as unknown as Record<symbol, boolean>;
  const once = Symbol.for("capitano.commands");
  if (page[once]) return;
  page[once] = true;
  document.addEventListener("click", remember, true);
  document.addEventListener("close", goBack, true);
  document.addEventListener("pointerdown", pull);
  document.addEventListener("click", (event) => {
    if (event.defaultPrevented || event.button) return;
    const from = event.target as Element;
    // A link that is a page of its own without this script.
    const link = from.closest?.<HTMLElement>("[data-cu-opens]");
    const dialog =
      link && document.getElementById(link.getAttribute("data-cu-opens")!);
    if (dialog instanceof HTMLDialogElement) {
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey)
        return;
      event.preventDefault();
      openDialog(dialog);
      return;
    }
    // A button that closes the dialog, the menu or the popover it is in.
    if (!from.closest?.("[data-cu-close]")) return;
    const around = from.closest<HTMLElement>("dialog, [popover]");
    if (around?.matches(":popover-open")) {
      around.hidePopover();
      // Safari does not give a pressed button the focus, so it would not come
      // back to it either.
      if (!canFocus(document.activeElement) || onBody())
        panelButton(around)?.focus();
    } else if (around instanceof HTMLDialogElement) around.close();
  });
  if (!("commandForElement" in HTMLButtonElement.prototype))
    document.addEventListener("click", (event) => {
      const button = (event.target as Element).closest?.("button[commandfor]");
      if (button && !event.defaultPrevented) run(button);
    });
  if (!("closedBy" in HTMLDialogElement.prototype)) {
    document.addEventListener("pointerdown", (event) => {
      pressed =
        event.target instanceof HTMLDialogElement && beside(event.target, event)
          ? event.target
          : null;
    });
    document.addEventListener("click", (event) => {
      const dialog = event.target;
      if (
        dialog instanceof HTMLDialogElement &&
        dialog === pressed &&
        dialog.getAttribute("closedby") === "any" &&
        beside(dialog, event)
      )
        dialog.close();
      pressed = null;
    });
  }
}
