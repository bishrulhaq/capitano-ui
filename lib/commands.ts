// command="show-modal" commandfor="id" on a button opens a dialog with no
// script at all in new browsers. This does the same in the ones before that.
// No framework in here: the Dialog component and html.js share it.

/** Opens a dialog as a modal, also one that the server sent already open. */
export function openDialog(dialog: HTMLDialogElement) {
  if (dialog.matches(":modal") || !dialog.isConnected) return;
  // Open without being modal: shown by its attribute, before any script.
  if (dialog.open) dialog.removeAttribute("open");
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

/** Starts listening, once for the page, for what the browser cannot do yet. */
export function startCommands() {
  const page = document as unknown as Record<symbol, boolean>;
  const once = Symbol.for("capitano.commands");
  if (page[once]) return;
  page[once] = true;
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
