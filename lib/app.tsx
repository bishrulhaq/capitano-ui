"use client";
import {
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type MouseEvent as ReactMouseEvent,
  type ReactNode,
} from "react";
import { X, Check, Search, ChevronsUpDown, Plus } from "./glyphs.js";
import { panelProps, quiet, type PanelProps } from "./panel.js";
import { cleanHref, cleanStyle } from "./motion.js";

export type ToastMessage = {
  title: string;
  text?: string;
  kind?: "success" | "info" | "error";
};

export function ToastStack({
  messages = [
    { title: "Changes saved", text: "Synced just now", kind: "success" },
    { title: "New comment", text: "Sam replied to your note", kind: "info" },
    { title: "Upload failed", text: "Check your connection", kind: "error" },
  ],
  label = "Show toast",
  life = 5,
  position = "bottom",
  visible = 3,
  onDismiss,
  ...panel
}: PanelProps & {
  messages?: ToastMessage[];
  label?: string;
  /** Seconds a toast stays. 0 keeps it until closed. */
  life?: number;
  position?: "bottom" | "top";
  visible?: number;
  onDismiss?: (message: ToastMessage) => void;
}) {
  const next = useRef(1);
  const [list, setList] = useState(() =>
    messages.slice(0, 1).map((m) => ({ ...m, id: 0 })),
  );
  function dismiss(id: number) {
    const gone = list.find((t) => t.id === id);
    setList((old) => old.filter((t) => t.id !== id));
    if (gone) onDismiss?.(gone);
  }
  return (
    <div
      {...panelProps("cu-toasts cu-bare", panel, undefined, "chime")}
      data-position={position}
    >
      <button
        type="button"
        className="cu-solid"
        onClick={() => {
          if (!messages.length) return;
          const message = messages[next.current % messages.length];
          const id = next.current++;
          setList((old) =>
            [...old, { ...message, id }].slice(
              -Math.max(1, Math.round(visible) || 1),
            ),
          );
        }}
      >
        {label}
      </button>
      <ol aria-live="polite">
        {list.map((toast, i) => (
          <li
            key={toast.id}
            className="cu-card"
            data-kind={toast.kind ?? "info"}
            style={cleanStyle({
              "--cu-n": list.length - 1 - i,
            } as CSSProperties)}
          >
            <i aria-hidden="true">
              {toast.kind === "error" ? <X size={13} /> : <Check size={13} />}
            </i>
            <span>
              <strong>{toast.title}</strong>
              {toast.text && <small>{toast.text}</small>}
            </span>
            <button
              type="button"
              aria-label={"Dismiss " + toast.title}
              onClick={() => dismiss(toast.id)}
            >
              <X size={14} />
            </button>
            {life > 0 && (
              <b
                aria-hidden="true"
                style={cleanStyle({
                  animationDuration: "calc(" + life + "s / var(--cu-speed, 1))",
                })}
                onAnimationEnd={() => dismiss(toast.id)}
              />
            )}
          </li>
        ))}
      </ol>
    </div>
  );
}

export function Modal({
  trigger = "Invite people",
  title = "Invite your team",
  text = "They get access to this project as editors.",
  field = "name@company.com",
  placement = "center",
  confirmLabel = "Send invite",
  cancelLabel = "Cancel",
  children,
  onConfirm,
  ...panel
}: PanelProps & {
  trigger?: string;
  title?: string;
  text?: string;
  /** Placeholder of the built-in input. An empty string hides it. */
  field?: string;
  placement?: "center" | "sheet" | "side";
  confirmLabel?: string;
  cancelLabel?: string;
  children?: ReactNode;
  onConfirm?: (value: string) => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [closing, setClosing] = useState(false);
  const [value, setValue] = useState("");
  const heading = useId();
  // Whether a press began on the dark area around the dialog.
  const pressed = useRef(false);
  const outside = (e: ReactMouseEvent<HTMLDialogElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    return (
      e.target === e.currentTarget &&
      (e.clientX < r.left ||
        e.clientX > r.right ||
        e.clientY < r.top ||
        e.clientY > r.bottom)
    );
  };
  // Close once the exit animation ends, or at once if there is none.
  useEffect(() => {
    if (!closing) return;
    const el = dialog.current!;
    Promise.all(el.getAnimations().map((a) => a.finished)).then(
      () => {
        el.close();
        setClosing(false);
      },
      () => {},
    );
  }, [closing]);
  function close() {
    if (quiet()) dialog.current!.close();
    else setClosing(true);
  }
  return (
    <div {...panelProps("cu-modal cu-bare", panel, undefined, "pop")}>
      <button
        type="button"
        className="cu-solid"
        onClick={(e) => {
          // The dialog grows out of the button that opened it.
          const r = e.currentTarget.getBoundingClientRect();
          const el = dialog.current!;
          el.style.setProperty(
            "--cu-ox",
            r.left + r.width / 2 - innerWidth / 2 + "px",
          );
          el.style.setProperty(
            "--cu-oy",
            r.top + r.height / 2 - innerHeight / 2 + "px",
          );
          setClosing(false);
          el.showModal();
        }}
      >
        {trigger}
      </button>
      <dialog
        ref={dialog}
        className="cu-modal-box cu-card"
        aria-labelledby={heading}
        data-placement={placement}
        data-closing={closing}
        onCancel={(e) => {
          e.preventDefault();
          e.stopPropagation();
          close();
        }}
        onPointerDown={(e) => (pressed.current = outside(e))}
        onClick={(e) => {
          e.stopPropagation();
          // Not the padding, and not a text selection that ends out here.
          if (pressed.current && outside(e)) close();
          pressed.current = false;
        }}
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            onConfirm?.(value);
            setValue("");
            close();
          }}
        >
          <strong id={heading}>{title}</strong>
          {text && <span>{text}</span>}
          {children ??
            (field && (
              <input
                aria-label={field}
                placeholder={field}
                value={value}
                onChange={(e) => setValue(e.target.value)}
              />
            ))}
          <div>
            <button type="button" onClick={close}>
              {cancelLabel}
            </button>
            <button type="submit" className="cu-solid">
              {confirmLabel}
            </button>
          </div>
        </form>
      </dialog>
    </div>
  );
}

export type Command = {
  label: string;
  /** A second line under the label. */
  note?: string;
  group?: string;
  keys?: string;
  icon?: ReactNode;
  /** Makes the row a link: https, mail, a phone number or a path here. */
  href?: string;
};

// Letters must appear in order. Earlier and closer matches rank higher.
function fuzzy(label: string, query: string) {
  let at = -1,
    score = 0;
  for (const letter of query.toLowerCase()) {
    const found = label.toLowerCase().indexOf(letter, at + 1);
    if (found < 0) return -1;
    score += found - at - 1;
    at = found;
  }
  return score;
}

export function CommandMenu({
  commands = [
    { label: "New project", group: "Create", keys: "N" },
    { label: "Invite teammate", group: "Create", keys: "I" },
    { label: "Switch theme", group: "Settings", keys: "T" },
    { label: "Open billing", group: "Settings", keys: "B" },
    { label: "Sign out", group: "Account" },
  ],
  placeholder = "Type a command",
  empty = "Nothing matches",
  hotkey = "",
  remote = false,
  loading = false,
  clip = false,
  onQuery,
  onRun,
  ...panel
}: PanelProps & {
  commands?: Command[];
  placeholder?: string;
  empty?: string;
  /** A letter that focuses the menu with Command or Control. */
  hotkey?: string;
  /**
   * The commands are the answer of a server to what was typed. They are shown
   * as they come, in their order, and not searched again.
   */
  remote?: boolean;
  /** Says that an answer is on its way. */
  loading?: boolean;
  /** Ends a long row in dots, in place of a second line. */
  clip?: boolean;
  /** What was typed, a moment after the last key. Answer with new commands. */
  onQuery?: (query: string) => void;
  onRun?: (command: Command) => void;
}) {
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  // The row that someone went to, which stays theirs when new ones arrive.
  const [reached, setReached] = useState("");
  // An Enter that came before the rows did.
  const early = useRef({ query: "", until: 0 });
  const [ran, setRan] = useState("");
  const input = useRef<HTMLInputElement>(null);
  const list = useRef<HTMLDivElement>(null);
  const [marker, setMarker] = useState({ top: 0, height: 0 });
  const id = useId();
  const found = commands
    .map((command) => ({
      command,
      score: remote ? 0 : fuzzy(command.label, query),
    }))
    .filter((item) => item.score >= 0);
  if (query && !remote) found.sort((a, b) => a.score - b.score);
  // The newest listener, so a new one does not start the wait again.
  const ask = useRef(onQuery);
  useEffect(() => {
    ask.current = onQuery;
  });
  const typed = useRef("");
  useEffect(() => {
    if (query === typed.current) return;
    const wait = setTimeout(() => {
      typed.current = query;
      ask.current?.(query);
    }, 160);
    return () => clearTimeout(wait);
  }, [query]);
  const keyOf = (command: Command) => command.href ?? command.label;
  const kept =
    reached && found[active] && keyOf(found[active].command) === reached
      ? active
      : found.findIndex(({ command }) => keyOf(command) === reached);
  const current =
    kept >= 0 ? kept : Math.min(reached ? 0 : active, found.length - 1);
  function reach(index: number) {
    setActive(index);
    setReached(keyOf(found[index].command));
  }
  // An answer of a server can change the rows while the marker stays.
  const rows = found.map(({ command }) => command.label).join("\n");
  useEffect(() => {
    const el = list.current?.querySelector<HTMLElement>("[aria-selected=true]");
    if (!el) return;
    setMarker((old) =>
      old.top === el.offsetTop && old.height === el.offsetHeight
        ? old
        : { top: el.offsetTop, height: el.offsetHeight },
    );
    const box = list.current!;
    if (el.offsetTop < box.scrollTop) box.scrollTop = el.offsetTop - 24;
    if (el.offsetTop + el.offsetHeight > box.scrollTop + box.clientHeight)
      box.scrollTop = el.offsetTop + el.offsetHeight - box.clientHeight;
  }, [current, query, rows]);
  useEffect(() => {
    const { query: then, until } = early.current;
    if (loading || !until || !rows) return;
    early.current = { query: "", until: 0 };
    if (then === query && Date.now() < until)
      list.current?.querySelector<HTMLElement>("[aria-selected=true]")?.click();
  }, [loading, rows, query]);
  useEffect(() => {
    if (!hotkey) return;
    const letter = hotkey.toLowerCase();
    function focus(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === letter) {
        e.preventDefault();
        input.current!.focus();
      }
    }
    window.addEventListener("keydown", focus);
    return () => window.removeEventListener("keydown", focus);
  }, [hotkey]);
  function run(command: Command) {
    setRan(command.label);
    onRun?.(command);
  }
  return (
    <div
      {...panelProps("cu-command", panel, undefined, "tick")}
      data-cu-live=""
      data-clip={clip ? "" : undefined}
    >
      <label>
        <Search size={15} />
        <input
          ref={input}
          role="combobox"
          aria-expanded="true"
          aria-controls={id}
          aria-activedescendant={current < 0 ? undefined : id + current}
          aria-label={placeholder}
          placeholder={placeholder}
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setActive(0);
            setReached("");
            early.current = { query: "", until: 0 };
          }}
          onKeyDown={(e) => {
            const step = { ArrowDown: 1, ArrowUp: -1 }[e.key];
            if (step && found.length) {
              e.preventDefault();
              reach((current + step + found.length) % found.length);
            }
            const end = { Home: 0, End: found.length - 1 }[e.key];
            if (end !== undefined && found.length && !e.shiftKey) {
              e.preventDefault();
              reach(end);
            }
            // A click, so a row with an address leads there.
            if (e.key === "Enter" && found[current] && !loading)
              list.current
                ?.querySelector<HTMLElement>("[aria-selected=true]")
                ?.click();
            else if (e.key === "Enter" && remote)
              early.current = { query, until: Date.now() + 5000 };
            if (e.key === "Escape") setQuery("");
          }}
        />
      </label>
      <div
        ref={list}
        id={id}
        role="listbox"
        aria-label="Commands"
        aria-busy={loading || undefined}
      >
        <i
          aria-hidden="true"
          style={cleanStyle(marker)}
          data-none={!found.length}
        />
        {found.map(({ command }, i) => {
          const link = cleanHref(command.href);
          const row = {
            role: "option",
            tabIndex: -1,
            id: id + i,
            "aria-selected": i === current,
            // Not when it enters: rows that appear under a resting pointer
            // must not take the place of the one the keys went to.
            onPointerMove: () => {
              if (i !== current) reach(i);
            },
            onClick: () => run(command),
          };
          const words = (
            <>
              {command.icon}
              <span>
                {command.label}
                {command.note && <small>{command.note}</small>}
              </span>
              {command.keys && <kbd>{command.keys}</kbd>}
            </>
          );
          return (
            <div key={remote ? i : command.label}>
              {(!query || remote) &&
                command.group &&
                command.group !== found[i - 1]?.command.group && (
                  <small>{command.group}</small>
                )}
              {link ? (
                <a href={link} {...row}>
                  {words}
                </a>
              ) : (
                <button type="button" {...row}>
                  {words}
                </button>
              )}
            </div>
          );
        })}
        {!found.length && <span>{loading ? "Searching" : empty}</span>}
      </div>
      <div role="status">
        {loading
          ? "Searching"
          : ran
            ? "Ran " + ran
            : "Arrows to move, Enter to run"}
      </div>
    </div>
  );
}

export type SelectOption = {
  value: string;
  label: string;
  hint?: string;
  color?: string;
};

export function SelectMenu({
  options = [
    { value: "ana", label: "Ana Ruiz", hint: "Design", color: "#ff8a5c" },
    { value: "kofi", label: "Kofi Mensah", hint: "Product", color: "#5cc8ff" },
    {
      value: "mei",
      label: "Mei Tanaka",
      hint: "Engineering",
      color: "#9d7bff",
    },
    { value: "omar", label: "Omar Haddad", hint: "Support", color: "#35c98e" },
  ],
  label = "Assignee",
  placeholder = "Choose a person",
  searchable = true,
  value,
  defaultValue,
  onChange,
  ...panel
}: PanelProps & {
  options?: SelectOption[];
  label?: string;
  placeholder?: string;
  searchable?: boolean;
  value?: string;
  defaultValue?: string;
  onChange?: (value: string) => void;
}) {
  const [own, setOwn] = useState(defaultValue);
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const button = useRef<HTMLButtonElement>(null);
  const box = useRef<HTMLDivElement>(null);
  // Pressing the button closes an open list before the click arrives, so the
  // click must not open it again.
  const wasOpen = useRef(false);
  const chosen = options.find((o) => o.value === (value ?? own));
  const shown = options.filter((o) =>
    (o.label + " " + (o.hint ?? ""))
      .toLowerCase()
      .includes(query.toLowerCase()),
  );
  function place() {
    const r = button.current!.getBoundingClientRect(),
      el = box.current!;
    el.style.width = r.width + "px";
    el.style.left = r.left + "px";
    const below = r.bottom + 6;
    el.style.top =
      (below + el.offsetHeight > innerHeight
        ? Math.max(8, r.top - el.offsetHeight - 6)
        : below) + "px";
  }
  // Not onToggle, which React 18 only knows on <details>.
  useEffect(() => {
    const el = box.current!;
    const toggled = (e: Event) => {
      setOpen((e as ToggleEvent).newState === "open");
      setQuery("");
    };
    el.addEventListener("toggle", toggled);
    return () => el.removeEventListener("toggle", toggled);
  }, []);
  useEffect(() => {
    if (!open) return;
    place();
    box.current!.querySelector<HTMLElement>("input, button")?.focus();
    window.addEventListener("scroll", place, true);
    window.addEventListener("resize", place);
    return () => {
      window.removeEventListener("scroll", place, true);
      window.removeEventListener("resize", place);
    };
  }, [open]);
  return (
    <div {...panelProps("cu-select cu-bare", panel, undefined, "tick")}>
      <small>{label}</small>
      <button
        type="button"
        ref={button}
        className="cu-card cu-select-trigger"
        aria-haspopup="listbox"
        aria-expanded={open}
        onPointerDown={() => (wasOpen.current = open)}
        onClick={(e) => {
          if (e.detail && wasOpen.current) box.current!.hidePopover();
          else box.current!.togglePopover();
        }}
      >
        {chosen && <i style={cleanStyle({ background: chosen.color })} />}
        <span>{chosen?.label ?? placeholder}</span>
        <ChevronsUpDown size={15} />
      </button>
      <div
        ref={box}
        popover="auto"
        className="cu-card cu-select-list"
        onKeyDown={(e) => {
          if (e.key !== "ArrowDown" && e.key !== "ArrowUp") return;
          e.preventDefault();
          e.stopPropagation();
          const items = [...box.current!.querySelectorAll("button")];
          const at = items.indexOf(document.activeElement as HTMLButtonElement);
          // From the search box, which is not in the list, up is the last one.
          const next =
            e.key === "ArrowDown"
              ? (at + 1) % items.length
              : (at < 1 ? items.length : at) - 1;
          items[next]?.focus();
        }}
      >
        {searchable && (
          <input
            aria-label={"Search " + label}
            placeholder="Search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        )}
        <div role="listbox" aria-label={label}>
          {shown.map((option) => (
            <button
              type="button"
              role="option"
              key={option.value}
              aria-selected={option.value === chosen?.value}
              onClick={() => {
                setOwn(option.value);
                onChange?.(option.value);
                box.current!.hidePopover();
                button.current!.focus();
              }}
            >
              <i style={cleanStyle({ background: option.color })} />
              <span>
                {option.label}
                {option.hint && <small>{option.hint}</small>}
              </span>
              <Check size={14} />
            </button>
          ))}
          {!shown.length && <span>No results</span>}
        </div>
      </div>
    </div>
  );
}

export type AccordionItem = {
  title: string;
  body: ReactNode;
  /** Shown in place of the number. */
  icon?: ReactNode;
  /** A second line under the title. */
  note?: string;
  /** A small number at the end. */
  count?: number;
};

export function Accordion({
  items = [
    {
      title: "Is it accessible?",
      body: "Every control works with a keyboard and names itself.",
    },
    {
      title: "Can I restyle it?",
      body: "Set the tone, accent color and radius, or add your own class.",
    },
    {
      title: "Does it work with Next.js?",
      body: "Yes. The package is marked as client code.",
    },
  ],
  multiple = false,
  defaultOpen = 0,
  variant = "cards",
  ...panel
}: PanelProps & {
  items?: AccordionItem[];
  multiple?: boolean;
  /** Item open on mount. -1 starts closed. */
  defaultOpen?: number;
  variant?: "cards" | "lines";
}) {
  const [open, setOpen] = useState([defaultOpen]);
  const id = useId();
  return (
    <div
      {...panelProps("cu-accordion cu-bare", panel, undefined, "tick")}
      data-variant={variant}
    >
      {items.map((item, i) => {
        const expanded = open.includes(i);
        return (
          <div key={item.title} className="cu-card" data-open={expanded}>
            <button
              type="button"
              aria-expanded={expanded}
              aria-controls={id + i}
              onClick={() =>
                setOpen(
                  expanded
                    ? open.filter((n) => n !== i)
                    : multiple
                      ? [...open, i]
                      : [i],
                )
              }
            >
              {item.icon ?? (
                <b aria-hidden="true">{String(i + 1).padStart(2, "0")}</b>
              )}
              <span>
                {item.title}
                {item.note && <small>{item.note}</small>}
              </span>
              {!!item.count && item.count > 0 && <em>{item.count}</em>}
              <Plus size={16} />
            </button>
            <div className="cu-fold" data-open={expanded} id={id + i}>
              <div>
                <div>{item.body}</div>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}

export function Tooltip({
  content = "Copies the link to this page",
  trigger = "Hover me",
  side = "top",
  follow = false,
  wait = 0.1,
  children,
  ...panel
}: PanelProps & {
  content?: ReactNode;
  /** Text of the built-in button. Ignored when children are given. */
  trigger?: string;
  side?: "top" | "bottom" | "left" | "right";
  /** Trail the pointer instead of staying on one side. */
  follow?: boolean;
  /** Seconds before it appears. */
  wait?: number;
  children?: ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const id = useId();
  const root = useRef<HTMLSpanElement>(null);
  // The description belongs on the control that takes the focus, and that can
  // be the caller's own. Found in the page, as it may be inside a component.
  function describe() {
    const target = root.current?.querySelector(
      "button, a[href], input, select, textarea, summary, [tabindex]",
    );
    if (!target || target.closest('[role="tooltip"]')) return;
    const ids = (target.getAttribute("aria-describedby") ?? "")
      .split(" ")
      .filter(Boolean);
    if (!ids.includes(id))
      target.setAttribute("aria-describedby", [...ids, id].join(" "));
  }
  useEffect(describe);
  function show() {
    describe();
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setOpen(true), wait * 1000);
  }
  function hide() {
    clearTimeout(timer.current);
    setOpen(false);
  }
  useEffect(() => () => clearTimeout(timer.current), []);
  return (
    <span
      ref={root}
      {...panelProps("cu-tip cu-bare", panel)}
      data-side={follow ? "follow" : side}
      data-open={open}
      onPointerEnter={show}
      onPointerLeave={hide}
      onFocus={show}
      onBlur={hide}
      onKeyDown={(e) => e.key === "Escape" && hide()}
      onPointerMove={(e) => {
        if (!follow) return;
        const r = e.currentTarget.getBoundingClientRect();
        e.currentTarget.style.setProperty("--cu-x", e.clientX - r.left + "px");
        e.currentTarget.style.setProperty("--cu-y", e.clientY - r.top + "px");
      }}
    >
      {children ?? (
        <button type="button" className="cu-solid">
          {trigger}
        </button>
      )}
      <span role="tooltip" id={id} className="cu-card">
        {content}
      </span>
    </span>
  );
}

export function DialKnob({
  value: given,
  min = 0,
  max = 100,
  step = 1,
  label = "Brightness",
  ticks = 36,
  onChange,
  ...panel
}: PanelProps & {
  value?: number;
  min?: number;
  max?: number;
  step?: number;
  label?: string;
  /** Marks around the dial. */
  ticks?: number;
  onChange?: (value: number) => void;
}) {
  const [inner, setInner] = useState(given ?? 62);
  useEffect(() => {
    if (given !== undefined) setInner(given);
  }, [given]);
  const body = useRef<HTMLDivElement>(null);
  const v = Math.min(max, Math.max(min, inner));
  const frac = max === min ? 0 : (v - min) / (max - min);
  const grain = step > 0 ? step : 1;
  // As many decimals as the step has, so 0.1 + 0.2 stays 0.3.
  // A tiny step is written as 1e-7.
  const [, part = "", power = "0"] =
    /(?:\.(\d+))?(?:e-(\d+))?$/.exec(String(grain)) ?? [];
  const places = Math.min(20, part.length + Number(power));
  const set = (n: number) => {
    const near = +(Math.round(n / grain) * grain).toFixed(places);
    const c = Math.min(max, Math.max(min, near));
    setInner(c);
    onChange?.(c);
  };
  const aim = (x: number, y: number) => {
    const r = body.current!.getBoundingClientRect();
    let a =
      (Math.atan2(x - (r.left + r.width / 2), -(y - (r.top + r.height / 2))) *
        180) /
      Math.PI;
    if (a > 135) a = a < 157.5 ? 135 : -135;
    else if (a < -135) a = a > -157.5 ? -135 : 135;
    set(min + ((a + 135) / 270) * (max - min));
  };
  const count = Math.min(200, Math.max(8, Math.round(ticks)));
  return (
    <div {...panelProps("cu-dial cu-bare", panel)}>
      <div
        ref={body}
        className="cu-dial-body"
        role="slider"
        tabIndex={0}
        aria-label={label}
        aria-valuemin={min}
        aria-valuemax={max}
        aria-valuenow={v}
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId);
          aim(e.clientX, e.clientY);
        }}
        onPointerMove={(e) => e.buttons && aim(e.clientX, e.clientY)}
        onKeyDown={(e) => {
          const big = Math.max(grain, (max - min) / 10);
          const moves: Record<string, number> = {
            ArrowRight: grain,
            ArrowUp: grain,
            ArrowLeft: -grain,
            ArrowDown: -grain,
            PageUp: big,
            PageDown: -big,
          };
          if (e.key in moves) set(v + moves[e.key]);
          else if (e.key === "Home") set(min);
          else if (e.key === "End") set(max);
          else return;
          e.preventDefault();
        }}
      >
        <svg viewBox="0 0 100 100" aria-hidden="true">
          {Array.from({ length: count }, (_, i) => {
            const f = i / (count - 1);
            return (
              <line
                key={i}
                x1="50"
                y1="2.5"
                x2="50"
                y2={i % 5 === 0 ? 9 : 7}
                transform={"rotate(" + (-135 + 270 * f) + " 50 50)"}
                data-on={f <= frac + 0.001 || undefined}
              />
            );
          })}
        </svg>
        <div
          className="cu-dial-cap"
          style={cleanStyle({ rotate: -135 + frac * 270 + "deg" })}
        >
          <i />
        </div>
      </div>
      <strong>{label}</strong>
      <small>{+v.toFixed(places)}</small>
    </div>
  );
}

export type CapsuleState = "idle" | "thinking" | "done" | "error";

const capGlyph: Record<Exclude<CapsuleState, "thinking">, string[]> = {
  idle: ["00000", "00000", "00100", "00000", "00000"],
  done: ["00000", "00001", "00010", "10100", "01000"],
  error: ["10001", "01010", "00100", "01010", "10001"],
};
const capOrder: CapsuleState[] = ["idle", "thinking", "done", "error"];

export function StatusCapsule({
  state,
  labels = {},
  auto = true,
  ...panel
}: PanelProps & {
  /** Fixes the state. Leave out to cycle through all four. */
  state?: CapsuleState;
  labels?: Partial<Record<CapsuleState, string>>;
  /** Cycle by itself when no state is given. */
  auto?: boolean;
}) {
  // The state can come from data. An unknown one is no state to cycle from.
  const given = state && (capOrder.includes(state) ? state : "idle");
  const [s, setS] = useState<CapsuleState>(given ?? "thinking");
  useEffect(() => {
    if (given) setS(given);
  }, [given]);
  useEffect(() => {
    if (given || !auto || quiet()) return;
    const id = setInterval(
      () => setS((x) => capOrder[(capOrder.indexOf(x) + 1) % 4]),
      2600,
    );
    return () => clearInterval(id);
  }, [given, auto]);
  const words = {
    idle: "Ready",
    thinking: "Thinking",
    done: "Done",
    error: "Something broke",
    ...labels,
  };
  const text = useRef<HTMLSpanElement>(null);
  const [w, setW] = useState(0);
  useLayoutEffect(() => {
    if (text.current) setW(text.current.scrollWidth);
  }, [s, words.idle, words.thinking, words.done, words.error]);
  const rows = s === "thinking" ? null : capGlyph[s];
  return (
    <div
      {...panelProps("cu-cap cu-bare", panel, {
        "--cu-tw": w + "px",
      } as CSSProperties)}
      data-state={s}
      role="status"
    >
      <b aria-hidden="true">
        {Array.from({ length: 25 }, (_, i) => (
          <i
            key={i}
            data-on={
              rows ? rows[(i / 5) | 0][i % 5] === "1" || undefined : true
            }
            style={cleanStyle({
              "--d": (i % 5) + ((i / 5) | 0),
            } as CSSProperties)}
          />
        ))}
      </b>
      <span className="cu-cap-clip">
        <span key={s} ref={text}>
          {words[s]}
        </span>
      </span>
    </div>
  );
}

export function HoldButton({
  label = "Hold to confirm",
  doneLabel = "Confirmed",
  duration = 1.2,
  onConfirm,
  ...panel
}: PanelProps & {
  label?: string;
  doneLabel?: string;
  /** Seconds the press must last. */
  duration?: number;
  onConfirm?: () => void;
}) {
  const el = useRef<HTMLButtonElement>(null);
  const p = useRef(0);
  const holding = useRef(false);
  const finished = useRef(false);
  const raf = useRef(0);
  const last = useRef(0);
  const timer = useRef(0);
  const [done, setDone] = useState(false);
  // The newest one, also when it changes while the button is held.
  const confirm = useRef(onConfirm);
  useEffect(() => {
    confirm.current = onConfirm;
  }, [onConfirm]);
  const paint = () =>
    el.current?.style.setProperty("--cu-p", String(p.current));
  const tick = (now: number) => {
    const dt = (now - last.current) / 1000;
    last.current = now;
    p.current = holding.current
      ? Math.min(1, p.current + dt / duration)
      : Math.max(0, p.current - dt / (duration * 0.5));
    paint();
    if (p.current >= 1 && holding.current) {
      holding.current = false;
      finished.current = true;
      setDone(true);
      confirm.current?.();
      timer.current = window.setTimeout(() => {
        finished.current = false;
        p.current = 0;
        setDone(false);
        paint();
      }, 1700);
      return;
    }
    if (p.current > 0 || holding.current)
      raf.current = requestAnimationFrame(tick);
  };
  const run = (hold: boolean) => {
    if (finished.current) return;
    holding.current = hold;
    last.current = performance.now();
    cancelAnimationFrame(raf.current);
    raf.current = requestAnimationFrame(tick);
  };
  useEffect(
    () => () => {
      cancelAnimationFrame(raf.current);
      clearTimeout(timer.current);
    },
    [],
  );
  return (
    <button
      ref={el}
      type="button"
      {...panelProps("cu-hold cu-bare", panel)}
      data-done={done || undefined}
      onPointerDown={() => run(true)}
      onPointerUp={() => run(false)}
      onPointerLeave={() => run(false)}
      onPointerCancel={() => run(false)}
      onBlur={() => run(false)}
      onKeyDown={(e) => {
        if ((e.key === " " || e.key === "Enter") && !e.repeat) run(true);
      }}
      onKeyUp={() => run(false)}
    >
      <i aria-hidden="true" />
      <span>
        {done ? <Check size={15} /> : null}
        {done ? doneLabel : label}
      </span>
    </button>
  );
}

export function MorphPill({
  label = "Schedule a call",
  options = ["Tue 10:00", "Tue 14:30", "Wed 09:15", "Thu 16:00"],
  width = 250,
  onPick,
  children,
  ...panel
}: PanelProps & {
  label?: string;
  /** Choices inside the open card. */
  options?: string[];
  /** Width of the open card in pixels. */
  width?: number;
  onPick?: (option: string) => void;
  /** Your own content for the open card. */
  children?: ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const [picked, setPicked] = useState<string | null>(null);
  const root = useRef<HTMLDivElement>(null);
  const head = useRef<HTMLButtonElement>(null);
  const body = useRef<HTMLDivElement>(null);
  // Not the inert attribute, which React 18 does not know.
  useLayoutEffect(() => {
    if (body.current) body.current.inert = !open;
  }, [open]);
  const [w0, setW0] = useState(0);
  const text = picked ? "Booked " + picked : label;
  // What has the focus in the card cannot keep it once the card is closed.
  function close() {
    if (root.current?.contains(document.activeElement)) head.current?.focus();
    setOpen(false);
  }
  useLayoutEffect(() => {
    if (head.current) setW0(head.current.offsetWidth);
  }, [text]);
  useEffect(() => {
    if (!open) return;
    const away = (e: Event) =>
      root.current?.contains(e.target as Node) || setOpen(false);
    const esc = (e: KeyboardEvent) => e.key === "Escape" && close();
    document.addEventListener("pointerdown", away);
    document.addEventListener("keydown", esc);
    return () => {
      document.removeEventListener("pointerdown", away);
      document.removeEventListener("keydown", esc);
    };
  }, [open]);
  return (
    <div
      ref={root}
      {...panelProps("cu-morph", panel, {
        "--cu-w0": w0 + "px",
        "--cu-w1": width + "px",
      } as CSSProperties)}
      data-open={open || undefined}
    >
      <button
        ref={head}
        type="button"
        className="cu-morph-head"
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
      >
        {picked ? <Check size={15} /> : <Plus size={15} />}
        <span>{text}</span>
      </button>
      <div className="cu-morph-body" ref={body}>
        <div>
          {children ??
            options.map((o) => (
              <button
                type="button"
                key={o}
                data-on={o === picked || undefined}
                onClick={() => {
                  setPicked(o);
                  close();
                  onPick?.(o);
                }}
              >
                {o}
              </button>
            ))}
        </div>
      </div>
    </div>
  );
}

const shards = (() => {
  const out: string[] = [];
  const cols = 6,
    rows = 3;
  for (let r = 0; r < rows; r++)
    for (let c = 0; c < cols; c++) {
      const x0 = (c / cols) * 100,
        x1 = ((c + 1) / cols) * 100,
        y0 = (r / rows) * 100,
        y1 = ((r + 1) / rows) * 100;
      out.push(
        x0 + "% " + y0 + "%," + x1 + "% " + y0 + "%," + x0 + "% " + y1 + "%",
      );
      out.push(
        x1 + "% " + y0 + "%," + x1 + "% " + y1 + "%," + x0 + "% " + y1 + "%",
      );
    }
  return out;
})();

export function ShatterButton({
  label = "Break it",
  hold = 1.1,
  power = 1,
  onClick,
  ...panel
}: PanelProps & {
  label?: string;
  /** Seconds the pieces stay apart. */
  hold?: number;
  /** How far the pieces fly. */
  power?: number;
  onClick?: () => void;
}) {
  const [phase, setPhase] = useState<"idle" | "out" | "in">("idle");
  const timers = useRef<number[]>([]);
  useEffect(() => () => timers.current.forEach(clearTimeout), []);
  const go = () => {
    if (phase !== "idle") return;
    onClick?.();
    if (quiet()) return;
    setPhase("out");
    timers.current.push(
      window.setTimeout(() => {
        setPhase("in");
        timers.current.push(window.setTimeout(() => setPhase("idle"), 650));
      }, hold * 1000),
    );
  };
  return (
    <button
      type="button"
      {...panelProps("cu-shatter cu-bare", panel, {
        "--cu-pw": power,
      } as CSSProperties)}
      data-phase={phase}
      onClick={go}
    >
      <span className="cu-shatter-face">{label}</span>
      {phase !== "idle" &&
        shards.map((poly, i) => {
          const a = i * 2.399;
          const reach = 50 + (i % 5) * 22;
          return (
            <i
              key={i}
              aria-hidden="true"
              style={cleanStyle({
                clipPath: "polygon(" + poly + ")",
                "--sx": Math.cos(a) * reach,
                "--sy": Math.sin(a) * reach * 0.7 + 44,
                "--sr": ((i % 7) - 3) * 22 + "deg",
              } as CSSProperties)}
            >
              {label}
            </i>
          );
        })}
    </button>
  );
}

export function TideLoader({
  value,
  label = "Loading",
  size = 84,
  ...panel
}: PanelProps & {
  /** 0 to 100. Leave out to fill and drain by itself. */
  value?: number;
  label?: string;
  size?: number;
}) {
  const [auto, setAuto] = useState(18);
  useEffect(() => {
    if (value !== undefined || quiet()) return;
    const id = setInterval(
      () => setAuto((a) => (a >= 100 ? 0 : Math.min(100, a + 2.5))),
      90,
    );
    return () => clearInterval(id);
  }, [value]);
  const v = Math.max(0, Math.min(100, value ?? auto));
  const id = useId().replace(/:/g, "");
  const wave = "M0 0q12.5-7 25 0t25 0 25 0 25 0 25 0 25 0 25 0 25 0V120H0Z";
  return (
    <div
      {...panelProps("cu-tide cu-bare", panel, {
        "--cu-size": size,
      } as CSSProperties)}
      role="progressbar"
      aria-label={label}
      aria-valuenow={Math.round(v)}
    >
      <svg viewBox="0 0 100 100" aria-hidden="true">
        <defs>
          <clipPath id={id}>
            <circle cx="50" cy="50" r="44" />
          </clipPath>
        </defs>
        <circle cx="50" cy="50" r="47" className="cu-tide-rim" />
        <g clipPath={"url(#" + id + ")"}>
          <g
            style={cleanStyle({
              transform: "translateY(" + ((100 - v) * 0.98 + 3) + "px)",
            })}
            className="cu-tide-level"
          >
            <path d={wave} className="cu-tide-back" />
            <path d={wave} className="cu-tide-front" />
          </g>
        </g>
      </svg>
      <span>
        {label}
        <em>...</em>
        <small>{Math.round(v)}%</small>
      </span>
    </div>
  );
}

export type ThemeChoice = { name: string; color: string };

const themeChoices: ThemeChoice[] = [
  { name: "default", color: "#d14309" },
  { name: "midnight", color: "#7c5cff" },
  { name: "paper", color: "#2b36ff" },
  { name: "mint", color: "#1fb386" },
  { name: "rose", color: "#f0527a" },
];

export function ThemeSwitcher({
  themes = themeChoices,
  materials = ["plain", "glass", "frosted", "solid", "soft"],
  target = "page",
  onChange,
  ...panel
}: PanelProps & {
  /** Themes to offer. Each name needs its CSS on the page. */
  themes?: ThemeChoice[];
  materials?: string[];
  /** page changes the whole page. self changes only this switcher. */
  target?: "page" | "self";
  onChange?: (change: {
    theme: string;
    mode: string;
    material: string;
  }) => void;
}) {
  const [now, setNow] = useState({
    theme: "default",
    mode: "dark",
    material: materials[0] ?? "plain",
  });
  const { theme, mode, material } = now;
  const self = useRef<HTMLDivElement>(null);
  // What was there before the first choice, to put back.
  const before = useRef<Record<string, string | undefined> | null>(null);
  // Starts from the settings in use around it, and changes nothing until
  // something is picked. The settings come back when the switcher goes away.
  useEffect(() => {
    const el = target === "page" ? document.documentElement : self.current;
    if (!el) return;
    const around = (key: string) =>
      el.closest("[data-cap-" + key + "]")?.getAttribute("data-cap-" + key);
    setNow((old) => ({
      theme: around("theme") ?? "default",
      mode: around("mode") ?? "dark",
      material: around("material") ?? old.material,
    }));
    return () => {
      for (const [key, value] of Object.entries(before.current ?? {}))
        if (value === undefined) delete el.dataset[key];
        else el.dataset[key] = value;
      before.current = null;
    };
  }, [target]);
  function pick(change: Partial<typeof now>) {
    const el = target === "page" ? document.documentElement : self.current;
    if (!el) return;
    const next = { ...now, ...change };
    const { capTheme, capMode, capMaterial } = el.dataset;
    before.current ??= { capTheme, capMode, capMaterial };
    if (next.theme === "default") delete el.dataset.capTheme;
    else el.dataset.capTheme = next.theme;
    el.dataset.capMode = next.mode;
    el.dataset.capMaterial = next.material;
    setNow(next);
    onChange?.(next);
  }
  return (
    <div ref={self} {...panelProps("cu-themer", panel)}>
      <div role="group" aria-label="Theme">
        <small>Theme</small>
        {themes.map((t) => (
          <button
            type="button"
            key={t.name}
            aria-pressed={theme === t.name}
            onClick={() => pick({ theme: t.name })}
          >
            <i style={cleanStyle({ background: t.color })} />
            {t.name}
          </button>
        ))}
      </div>
      <div role="group" aria-label="Mode">
        <small>Mode</small>
        {["dark", "light"].map((m) => (
          <button
            type="button"
            key={m}
            aria-pressed={mode === m}
            onClick={() => pick({ mode: m })}
          >
            {m}
          </button>
        ))}
      </div>
      <div role="group" aria-label="Material">
        <small>Material</small>
        {materials.map((m) => (
          <button
            type="button"
            key={m}
            aria-pressed={material === m}
            onClick={() => pick({ material: m })}
          >
            {m}
          </button>
        ))}
      </div>
    </div>
  );
}
