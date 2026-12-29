"use client";
// Parts that open over the page: a dialog, a popover and the place for toasts.
import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { ChevronDown } from "./glyphs.js";
import { basicOne, basicProps, type BasicProps } from "./basic.js";
import { openDialog, startCommands } from "./commands.js";
import { floatWith, startPanels } from "./float.js";
import { startToasts } from "./toast.js";

/* ---------------------------------------------------------------- Dialog */

/**
 * The browser's own dialog with any content in it. Open it with trigger, with
 * open, or from any button on the page:
 * <button commandfor="the dialogId" command="show-modal">
 */
export function Dialog({
  title = "Invite people",
  note,
  trigger,
  children,
  actions,
  size,
  placement,
  grip = false,
  pull = false,
  phone,
  open,
  defaultOpen = false,
  dialogId,
  onOpen,
  onClose,
  ...rest
}: BasicProps & {
  title?: string;
  /** A second line under the title. */
  note?: string;
  /** Text of a button that opens it. Leave it out to open it another way. */
  trigger?: string;
  children?: ReactNode;
  /** Buttons along the bottom. */
  actions?: ReactNode;
  size?: "s" | "m" | "l" | "full";
  /**
   * sheet sits at the bottom, side at the end edge of the screen and side-start
   * at the other one. top is near the top, for a search.
   */
  placement?: "center" | "sheet" | "side" | "side-start" | "top";
  /** A handle to pull a sheet shut with. A side gets it on a phone. */
  grip?: boolean;
  /** The header pulls it shut too, and not only the handle. */
  pull?: boolean;
  /** sheet makes it a sheet at the bottom of a phone, whatever placement is. */
  phone?: "sheet";
  /** Set it to open and close the dialog yourself. */
  open?: boolean;
  /** Open when the page arrives, for a form that came back with errors. */
  defaultOpen?: boolean;
  /** The id of the dialog, for buttons elsewhere on the page. */
  dialogId?: string;
  onOpen?: () => void;
  /** Called when it closed, however that came about. */
  onClose?: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const id = useId();
  const key = dialogId || id;
  // In the markup of a server it is open from the start.
  const [first] = useState(defaultOpen || open === true);
  const tell = useRef({ onOpen, onClose });
  useEffect(() => {
    tell.current = { onOpen, onClose };
  });
  useEffect(() => {
    const el = dialog.current!;
    startCommands();
    const closed = () => tell.current.onClose?.();
    const toggled = (event: Event) => {
      if ((event as ToggleEvent).newState === "open") tell.current.onOpen?.();
    };
    el.addEventListener("close", closed);
    el.addEventListener("toggle", toggled);
    if (first) openDialog(el);
    return () => {
      el.removeEventListener("close", closed);
      el.removeEventListener("toggle", toggled);
    };
  }, [first]);
  useEffect(() => {
    if (open === true) openDialog(dialog.current!);
    else if (open === false) dialog.current!.close();
  }, [open]);
  return (
    <div {...basicProps("cu-dialogs", rest, undefined, "pop")}>
      {trigger && (
        <button
          type="button"
          className="cu-btn"
          data-variant="solid"
          aria-haspopup="dialog"
          onClick={() => openDialog(dialog.current!)}
        >
          {trigger}
        </button>
      )}
      <dialog
        ref={dialog}
        id={key}
        className="cu-dialog"
        open={first}
        data-cu-live=""
        data-size={basicOne(size, ["s", "m", "l", "full"], "m")}
        data-placement={basicOne(
          placement,
          ["center", "sheet", "side", "side-start", "top"],
          "center",
        )}
        data-phone={phone === "sheet" ? "sheet" : undefined}
        aria-labelledby={key + "-title"}
        aria-describedby={note ? key + "-note" : undefined}
        // Older versions of React pass this on as it is written.
        {...{ closedby: "any" }}
      >
        {grip && <div className="cu-grip" aria-hidden="true" />}
        <header className="cu-head" data-cu-pull={pull ? "" : undefined}>
          <div>
            <h2 id={key + "-title"}>{title}</h2>
            {note && <p id={key + "-note"}>{note}</p>}
          </div>
          {/* A form that closes its dialog, which works without a script. */}
          <form method="dialog">
            <button className="cu-close" aria-label="Close" />
          </form>
        </header>
        <div>{children}</div>
        {actions && <footer className="cu-acts">{actions}</footer>}
      </dialog>
    </div>
  );
}

/* --------------------------------------------------------------- Popover */

/** A button that shows a small card with anything in it. */
export function Popover({
  label = "Filters",
  trigger,
  icon,
  title,
  children = "Anything can go in here.",
  align,
  placed = false,
  disabled = false,
  onToggle,
  ...rest
}: BasicProps & {
  /** Text on the button. */
  label?: string;
  /** Shown on the button in place of the text, which stays its name. */
  trigger?: ReactNode;
  /** Makes the button only an icon. The text stays its name. */
  icon?: ReactNode;
  /** A heading in the card. */
  title?: string;
  children?: ReactNode;
  /** Which edge of the button the card lines up with. */
  align?: "start" | "end";
  /** The page puts the card in its place itself, with styles of its own. */
  placed?: boolean;
  disabled?: boolean;
  /** Called with true when it opens. */
  onToggle?: (open: boolean) => void;
}) {
  const id = useId();
  const own = trigger ?? icon;
  const [open, setOpen] = useState(false);
  const button = useRef<HTMLButtonElement>(null);
  const card = useRef<HTMLDivElement>(null);
  const tell = useRef(onToggle);
  useEffect(() => {
    tell.current = onToggle;
  });
  // Pressing the button closes an open card before the click arrives, so the
  // click must not open it again.
  const wasOpen = useRef(false);
  // Not onToggle, which React 18 only knows on <details>.
  useEffect(() => {
    const el = card.current!;
    startPanels();
    const toggled = (event: Event) => {
      const now = (event as ToggleEvent).newState === "open";
      setOpen(now);
      tell.current?.(now);
    };
    el.addEventListener("toggle", toggled);
    return () => el.removeEventListener("toggle", toggled);
  }, []);
  useEffect(() => {
    if (!open || placed || !card.current || !button.current) return;
    return floatWith(card.current, button.current, align === "end");
  }, [open, align, placed]);
  return (
    <span {...basicProps("cu-pop", rest, undefined, "tick")}>
      <button
        ref={button}
        type="button"
        className="cu-menu-trigger"
        aria-expanded={open}
        aria-controls={id}
        aria-label={own ? label : undefined}
        title={own ? label : undefined}
        data-custom={trigger ? "" : undefined}
        data-icon={trigger || !icon ? undefined : ""}
        disabled={disabled}
        onPointerDown={() => (wasOpen.current = open)}
        onClick={(e) => {
          if (e.detail && wasOpen.current) card.current?.hidePopover();
          else card.current?.togglePopover();
        }}
      >
        {own ?? (
          <>
            {label}
            <ChevronDown size={15} />
          </>
        )}
      </button>
      <div
        ref={card}
        id={id}
        popover="auto"
        className="cu-pop-card"
        role="group"
        aria-label={title ?? label}
        data-cu-live=""
        data-cu-placed={placed ? "" : undefined}
      >
        {title && <strong>{title}</strong>}
        {children}
      </div>
    </span>
  );
}

/* --------------------------------------------------------------- Toaster */

/**
 * The place where toasts appear. Put one on the page, and call toast() from
 * any script. A server can send a "cap-toast" event instead.
 */
export function Toaster({
  label = "Notifications",
  position,
  ...rest
}: BasicProps & {
  /** Names the place for screen readers. */
  label?: string;
  position?: "bottom" | "bottom-end" | "top" | "top-end";
}) {
  useEffect(startToasts, []);
  return (
    <div
      {...basicProps("cu-toaster", rest)}
      role="region"
      aria-label={label}
      aria-live="polite"
      data-position={basicOne(
        position,
        ["bottom", "bottom-end", "top", "top-end"],
        "bottom",
      )}
    />
  );
}
