// Panels that open next to a button, such as menus and popovers. No framework
// in here: the React components and html.js share it.

/**
 * Puts an open panel at its button, and keeps it inside the window. Where the
 * styles say --cu-placed: page, such as on a phone, the page has a place of its
 * own for it.
 */
export function floatAt(panel: HTMLElement, button: Element, end = false) {
  const whose = getComputedStyle(panel).getPropertyValue("--cu-placed");
  if (whose.trim() === "page") {
    panel.style.left = panel.style.top = "";
    return;
  }
  const at = button.getBoundingClientRect();
  const { offsetWidth: width, offsetHeight: height } = panel;
  const right = end !== (getComputedStyle(button).direction === "rtl");
  const left = right ? at.right - width : at.left;
  const below = at.bottom + 6;
  panel.style.left = Math.max(8, Math.min(left, innerWidth - width - 8)) + "px";
  panel.style.top =
    (below + height > innerHeight ? Math.max(8, at.top - height - 6) : below) +
    "px";
}

/** Keeps a panel at its button while the page moves. Returns how to stop. */
export function floatWith(panel: HTMLElement, button: Element, end = false) {
  const place = () => floatAt(panel, button, end);
  place();
  window.addEventListener("scroll", place, true);
  window.addEventListener("resize", place);
  return () => {
    window.removeEventListener("scroll", place, true);
    window.removeEventListener("resize", place);
    // Next time the styles alone may put it in its place.
    panel.style.left = panel.style.top = "";
  };
}

/** The rows of a menu that can be used. */
export const floatRows = (menu: Element | null) =>
  Array.from(
    menu?.querySelectorAll<HTMLElement>('[role="menuitem"]:not(:disabled)') ??
      [],
  );

/**
 * Gives an open menu the focus, on its first row. Called as soon as it opens,
 * so that a key pressed right after is not lost, and again once it stands in
 * its place. A row that already has the focus keeps it.
 */
export function floatFocus(menu: HTMLElement | null) {
  if (menu?.matches(":popover-open") && !menu.contains(document.activeElement))
    floatRows(menu)[0]?.focus({ preventScroll: true });
}

type FloatKey = {
  key: string;
  preventDefault: () => void;
  stopPropagation: () => void;
};

/**
 * Arrow keys, Home and End move through a menu, and a letter goes to the next
 * row that starts with it.
 */
export function floatKeys(menu: HTMLElement, event: FloatKey) {
  const all = floatRows(menu);
  const at = all.indexOf(document.activeElement as HTMLElement);
  const { key } = event;
  let next = -1;
  if (key === "ArrowDown") next = (at + 1) % all.length;
  else if (key === "ArrowUp") next = at < 1 ? all.length - 1 : at - 1;
  else if (key === "Home") next = 0;
  else if (key === "End") next = all.length - 1;
  else if (key === "Tab") menu.hidePopover();
  else if (key.length === 1 && /\S/.test(key)) {
    const letter = key.toLowerCase();
    const order = [...all.slice(at + 1), ...all.slice(0, at + 1)];
    next = all.indexOf(
      order.find((row) =>
        (row.textContent ?? "").trim().toLowerCase().startsWith(letter),
      ) as HTMLElement,
    );
  }
  if (next < 0 || !all[next]) return;
  // The menu used this key, so page shortcuts must not act on it too.
  event.preventDefault();
  event.stopPropagation();
  all[next].focus();
}

const panels = ".cu-menu-list, .cu-pop-card";

/** The button that opens a panel. */
export const panelButton = (panel: HTMLElement) =>
  panel.id
    ? document.querySelector<HTMLElement>(
        `[popovertarget="${CSS.escape(panel.id)}"], [aria-controls="${CSS.escape(panel.id)}"]`,
      )
    : null;

/** Starts once for the page: what every open menu and popover needs. */
export function startPanels() {
  const page = document as unknown as Record<symbol, boolean>;
  const once = Symbol.for("capitano.panels");
  if (page[once]) return;
  page[once] = true;
  // Escape closes the panel, and nothing under it. The browser still does the
  // closing, so only the listeners of the page are left out.
  window.addEventListener(
    "keydown",
    (event) => {
      if (event.key !== "Escape") return;
      const open = Array.from(
        document.querySelectorAll<HTMLElement>(panels),
      ).filter((panel) => panel.matches(":popover-open"));
      const panel = open[open.length - 1];
      if (!panel) return;
      event.stopPropagation();
      // Safari does not give a pressed button the focus, so it would not come
      // back to it either.
      if (panel.contains(document.activeElement)) panelButton(panel)?.focus();
    },
    true,
  );
  // The focus leaves a popover: it closes.
  document.addEventListener("focusout", (event) => {
    const card = (event.target as Element).closest?.<HTMLElement>(
      ".cu-pop-card:popover-open",
    );
    const next = event.relatedTarget as Element | null;
    if (
      card &&
      next &&
      !card.contains(next) &&
      next !== panelButton(card) &&
      !next.closest("[popover]:popover-open")
    )
      card.hidePopover();
  });
}
