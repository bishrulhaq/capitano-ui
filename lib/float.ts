// Panels that open next to a button, such as menus and popovers. No framework
// in here: the React components and html.js share it.

/** Puts an open panel at its button, and keeps it inside the window. */
export function floatAt(panel: HTMLElement, button: Element, end = false) {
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
  };
}

/** The rows of a menu that can be used. */
export const floatRows = (menu: Element | null) =>
  Array.from(
    menu?.querySelectorAll<HTMLElement>('[role="menuitem"]:not(:disabled)') ??
      [],
  );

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
