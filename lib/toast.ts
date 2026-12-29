// Short messages in a corner of the page. No framework in here: toast() works
// from any script, and a server can ask for one with a "cap-toast" event.

export type ToastOptions = {
  /** What happened, in a few words. */
  title?: string;
  /** A second line. */
  text?: string;
  kind?: "success" | "info" | "warning" | "error";
  /** Seconds it stays. 0 keeps it until someone closes it. Default 6. */
  life?: number;
  /**
   * An address on this site that takes it back. Undo posts to it, as a real
   * form.
   */
  undo?: string;
  /** Sent along with undo, such as a token of the form. */
  fields?: Record<string, string>;
  /** The word on the button. Default "Undo". */
  actionLabel?: string;
  /** Called when the button is pressed, in place of undo. */
  onAction?: () => void;
};

const make = <Tag extends keyof HTMLElementTagNameMap>(
  tag: Tag,
  className = "",
  text = "",
) => {
  const element = document.createElement(tag);
  if (className) element.className = className;
  if (text) element.textContent = text;
  return element;
};
const words = (value: unknown) =>
  typeof value === "string" || typeof value === "number"
    ? String(value).slice(0, 400)
    : "";

/** Where toasts go. A page without a place for them gets one. */
function toastPlace() {
  const found = document.querySelector<HTMLElement>(".cu-toaster");
  if (found) return found;
  const place = make("div", "cu-toaster");
  place.setAttribute("role", "region");
  place.setAttribute("aria-label", "Notifications");
  place.setAttribute("aria-live", "polite");
  document.body.append(place);
  return place;
}

/** Takes a toast away, and the focus with it to a sensible place. */
export function closeToast(item: Element) {
  const next = item.contains(document.activeElement)
    ? (item.nextElementSibling ?? item.previousElementSibling)
    : null;
  item.remove();
  next?.querySelector<HTMLElement>(".cu-close")?.focus();
}

/**
 * Shows a toast and returns its element.
 *   toast("Saved")
 *   toast({ title: "Note deleted", undo: "/notes/4/restore" })
 */
export function toast(message: string | ToastOptions) {
  if (typeof document === "undefined") return undefined;
  startToasts();
  const given =
    typeof message === "string"
      ? { title: message }
      : message && typeof message === "object"
        ? message
        : {};
  const title = words(given.title) || words(given.text);
  if (!title) return undefined;
  const text = words(given.title) ? words(given.text) : "";
  const kind = ["success", "warning", "error"].includes(given.kind ?? "")
    ? given.kind!
    : "info";
  const item = make("div", "cu-toastie");
  item.dataset.kind = kind;
  if (kind === "error") item.setAttribute("role", "alert");
  const life = given.life;
  if (life === 0) item.dataset.cuLife = "stay";
  else if (typeof life === "number" && life > 0 && life <= 600)
    item.style.setProperty("--cu-life", life + "s");
  const body = make("div");
  body.append(make("strong", "", title));
  if (text) body.append(make("small", "", text));
  item.append(body);

  const { undo, onAction } = given;
  // Only this site, as the form carries the visitor's cookies.
  const address =
    typeof undo === "string" &&
    /^(\/(?![/\\])|\.\.?\/|\?)[^\t\n\r]*$/.test(undo)
      ? undo
      : undefined;
  if (typeof onAction === "function" || address) {
    const button = make("button", "cu-toastie-do");
    button.textContent = words(given.actionLabel) || "Undo";
    if (typeof onAction === "function") {
      button.type = "button";
      button.addEventListener("click", () => {
        closeToast(item);
        onAction();
      });
      item.append(button);
    } else {
      const form = make("form");
      form.method = "post";
      form.action = address!;
      const { fields } = given;
      const pairs =
        fields && typeof fields === "object" && !Array.isArray(fields)
          ? Object.entries(fields).slice(0, 50)
          : [];
      for (const [name, value] of pairs) {
        const field = make("input");
        field.type = "hidden";
        field.name = name;
        field.value = words(value);
        form.append(field);
      }
      form.append(button);
      item.append(form);
    }
  }
  const close = make("button", "cu-close");
  close.type = "button";
  close.setAttribute("aria-label", "Dismiss " + title);
  item.append(close);
  const place = toastPlace();
  place.append(item);
  // The oldest that would leave by itself makes room.
  const old = place.querySelectorAll(':scope > :not([data-cu-life="stay"])');
  if (old.length > 5) old[0].remove();
  return item;
}

/** What an Undo carries, in the detail of a "cap-undo" event. */
export type ToastUndo = { undo: string; fields: Record<string, string> };

/** Asks the page first whether it wants to take something back in place. */
function undoing(event: SubmitEvent) {
  const form = event.target as HTMLFormElement;
  const item = form.closest?.(".cu-toastie");
  // A form with data-cu-own is the page's own, and goes its own way.
  if (!item || event.defaultPrevented || form.matches("[data-cu-own]")) return;
  const fields: Record<string, string> = {};
  for (const [name, value] of new FormData(form))
    if (typeof value === "string") fields[name] = value;
  const goes = form.dispatchEvent(
    new CustomEvent<ToastUndo>("cap-undo", {
      bubbles: true,
      cancelable: true,
      detail: { undo: form.getAttribute("action") ?? "", fields },
    }),
  );
  if (goes) return;
  event.preventDefault();
  closeToast(item);
}

/** Listens for toasts from events, and removes the ones that are done. */
export function startToasts() {
  const page = document as unknown as Record<symbol, boolean>;
  const once = Symbol.for("capitano.toasts");
  if (page[once]) return;
  page[once] = true;
  document.addEventListener("cap-toast", (event) => {
    const { detail } = event as CustomEvent<unknown>;
    // htmx puts plain text in detail.value.
    const { value } = (detail ?? {}) as { value?: unknown };
    toast(
      typeof detail === "string"
        ? detail
        : typeof value === "string"
          ? value
          : // A function cannot come from a server, so an event has none.
            { ...(detail as ToastOptions), onAction: undefined },
    );
  });
  document.addEventListener("submit", undoing);
  document.addEventListener("animationend", (event) => {
    const item = event.target as Element;
    if (
      event.animationName === "cu-toastie-out" &&
      item.matches?.(".cu-toastie")
    )
      closeToast(item);
  });
  document.addEventListener("click", (event) => {
    const button = (event.target as Element).closest?.(
      ".cu-toastie > .cu-close",
    );
    if (button) closeToast(button.parentElement!);
  });
}
