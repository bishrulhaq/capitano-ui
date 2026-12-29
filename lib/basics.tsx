"use client";
// Everyday controls: the plain building blocks an app needs next to the
// showpieces. Each one is a native element underneath (button, input,
// fieldset), so keyboard use and screen readers work without extra code.
import {
  Fragment,
  useEffect,
  useId,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
} from "react";
import { ChevronDown, Plus } from "./glyphs.js";
import { cleanAction, cleanHref, cleanSrc } from "./motion.js";
import {
  basicCount,
  basicList,
  basicNum,
  basicOne,
  basicProps,
  type BasicProps,
} from "./basic.js";
import { floatKeys, floatFocus, floatWith, startPanels } from "./float.js";
import { growField, lettersLeft } from "./form-core.js";

/* ---------------------------------------------------------------- Button */

const buttonVariants = [
  "solid",
  "soft",
  "outline",
  "ghost",
  "surface",
  "link",
] as const;
const buttonSizes = ["s", "m", "l"] as const;
const buttonTones = ["accent", "danger"] as const;
const buttonTypes = ["button", "submit", "reset"] as const;

/**
 * A plain button, or a link that looks like one when it has an href. loading
 * keeps its width, shows a moving row of dots and stops clicks until the work
 * is done.
 */
export function Button({
  children = "Continue",
  variant,
  tone,
  size,
  type,
  href,
  icon,
  loading = false,
  disabled = false,
  full = false,
  onClick,
  ...rest
}: BasicProps & {
  children?: ReactNode;
  /** surface is solid on the color of cards, link reads as a link in a text. */
  variant?: "solid" | "soft" | "outline" | "ghost" | "surface" | "link";
  /** danger is for deleting and other things that cannot be taken back. */
  tone?: "accent" | "danger";
  size?: "s" | "m" | "l";
  type?: "button" | "submit" | "reset";
  /** Where it leads: https, mail, a phone number, or a path on this site. */
  href?: string;
  /** Shown before the text. */
  icon?: ReactNode;
  /** Busy state. The button keeps its size and ignores clicks. */
  loading?: boolean;
  disabled?: boolean;
  /** Fill the width of the parent. */
  full?: boolean;
  onClick?: () => void;
}) {
  const link = cleanHref(href);
  const look = basicProps("cu-btn", rest, undefined, "click");
  const shared = {
    "data-variant": basicOne(variant, buttonVariants, "solid"),
    "data-tone":
      basicOne(tone, buttonTones, "accent") === "danger" ? "danger" : undefined,
    "data-size": basicOne(size, buttonSizes, "m"),
    "data-full": full ? "" : undefined,
    "aria-busy": loading || undefined,
    "aria-disabled": loading || (link && disabled) || undefined,
    onClick: (e: { preventDefault: () => void }) => {
      // Without this a submit button would send its form again.
      if (loading) e.preventDefault();
      else if (!disabled) onClick?.();
    },
  };
  const face = (
    <>
      <span className="cu-btn-face">
        {icon}
        {children}
      </span>
      {loading && (
        <span className="cu-btn-wait" aria-hidden="true">
          <i />
          <i />
          <i />
        </span>
      )}
    </>
  );
  // A link has no disabled of its own. Without an address it leads nowhere.
  return link ? (
    <a
      {...look}
      {...shared}
      role={disabled ? "link" : undefined}
      href={disabled ? undefined : link}
    >
      {face}
    </a>
  ) : (
    <button
      {...look}
      type={basicOne(type, buttonTypes, "button")}
      {...shared}
      disabled={disabled}
    >
      {face}
    </button>
  );
}

/* ------------------------------------------------------------ IconButton */

/**
 * A square button with only an icon on it. label is its name: screen readers
 * say it, and it shows as a tip.
 */
export function IconButton({
  label = "More",
  children,
  icon = children ?? <Plus />,
  variant = "ghost",
  tone,
  size,
  type,
  href,
  disabled = false,
  onClick,
  ...rest
}: BasicProps & {
  /** What the button does, in words. */
  label: string;
  icon?: ReactNode;
  /** The same as icon. */
  children?: ReactNode;
  /** surface is for a button that lies on a picture. */
  variant?: "solid" | "soft" | "outline" | "ghost" | "surface";
  tone?: "accent" | "danger";
  size?: "s" | "m" | "l";
  type?: "button" | "submit" | "reset";
  /** Makes it a link: https, mail, a phone number, or a path on this site. */
  href?: string;
  disabled?: boolean;
  onClick?: () => void;
}) {
  const link = cleanHref(href);
  const shared = {
    ...basicProps("cu-btn", rest, undefined, "click"),
    "data-icon": "",
    "data-variant": basicOne(variant, buttonVariants, "ghost"),
    "data-tone":
      basicOne(tone, buttonTones, "accent") === "danger" ? "danger" : undefined,
    "data-size": basicOne(size, buttonSizes, "m"),
    "aria-label": label,
    title: label,
    onClick: () => {
      if (!disabled) onClick?.();
    },
  };
  const face = <span className="cu-btn-face">{icon}</span>;
  return link ? (
    <a
      {...shared}
      role={disabled ? "link" : undefined}
      aria-disabled={disabled || undefined}
      href={disabled ? undefined : link}
    >
      {face}
    </a>
  ) : (
    <button
      {...shared}
      type={basicOne(type, buttonTypes, "button")}
      disabled={disabled}
    >
      {face}
    </button>
  );
}

/* ------------------------------------------------------------- TextField */

const fieldTypes = [
  "text",
  "email",
  "password",
  "search",
  "tel",
  "url",
  "number",
] as const;

/**
 * A labelled text input with a hint, an error message and an optional
 * character count. A password field gets a show and hide button.
 */
export function TextField({
  label = "Email",
  value,
  defaultValue = "",
  onChange,
  placeholder,
  type,
  hint,
  error,
  maxLength,
  rows,
  grow = false,
  full = false,
  look,
  prefix,
  name,
  autoComplete,
  required = false,
  disabled = false,
  ...rest
}: BasicProps & {
  label?: string;
  /** Set it to control the field yourself. */
  value?: string;
  defaultValue?: string;
  onChange?: (value: string) => void;
  placeholder?: string;
  type?: "text" | "email" | "password" | "search" | "tel" | "url" | "number";
  /** Help text under the field. */
  hint?: string;
  /** Problem to fix. Replaces the hint and marks the field invalid. */
  error?: string;
  /** Longest text allowed. Also shows a count. 0 is no limit. */
  maxLength?: number;
  /** Give a number to get a multi-line field with that many rows. */
  rows?: number;
  /** A multi-line field gets taller with its text. */
  grow?: boolean;
  /** Fill the width of the parent. */
  full?: boolean;
  /** line has only a line under the field, and no box around it. */
  look?: "box" | "line";
  /** Shown inside the field, before the text. */
  prefix?: ReactNode;
  name?: string;
  autoComplete?: string;
  required?: boolean;
  disabled?: boolean;
}) {
  const id = useId();
  const [own, setOwn] = useState(defaultValue);
  const [shown, show] = useState(false);
  const text = value ?? own;
  const kind = basicOne(type, fieldTypes, "text");
  // Zero and below switch a number off, so a control can turn it off again.
  const limit =
    typeof maxLength === "number" && maxLength > 0
      ? Math.round(basicNum(maxLength, 1, 100000, 100))
      : undefined;
  const lines =
    typeof rows === "number" && rows > 0
      ? Math.round(basicNum(rows, 2, 20, 3))
      : 0;
  const note = error || hint;
  const area = useRef<HTMLTextAreaElement>(null);
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (grow && area.current) growField(area.current);
  }, [grow, text]);
  // Near the limit the letters that are left are read out, after a pause.
  const [left, tellLeft] = useState("");
  const first = useRef(text);
  useEffect(() => {
    if (!limit || text === first.current) return;
    first.current = "";
    const pause = setTimeout(
      () => tellLeft(lettersLeft(text.length, limit)),
      700,
    );
    return () => clearTimeout(pause);
  }, [text, limit]);
  // A browser would keep a shown password in its list of old answers.
  useEffect(() => {
    if (!shown) return;
    const sent = (event: Event) => {
      if ((event.target as Element).contains(box.current)) show(false);
    };
    document.addEventListener("submit", sent);
    return () => document.removeEventListener("submit", sent);
  }, [shown]);
  const shared = {
    id,
    name,
    value: text,
    placeholder,
    required,
    disabled,
    maxLength: limit,
    autoComplete,
    "aria-invalid": error ? true : undefined,
    "aria-describedby": note ? id + "n" : undefined,
    onChange: (e: { target: { value: string } }) => {
      setOwn(e.target.value);
      onChange?.(e.target.value);
    },
  };
  return (
    <div
      {...basicProps("cu-input", rest)}
      data-invalid={error ? "" : undefined}
      data-disabled={disabled ? "" : undefined}
      data-full={full ? "" : undefined}
      data-look={look === "line" ? "line" : undefined}
      data-cu-live=""
    >
      <label htmlFor={id}>
        {label}
        {required && <i aria-hidden="true"> *</i>}
      </label>
      <div className="cu-input-box" ref={box}>
        {prefix && <span className="cu-input-pre">{prefix}</span>}
        {lines ? (
          <textarea
            {...shared}
            ref={area}
            rows={lines}
            data-cu-grow={grow ? "" : undefined}
          />
        ) : (
          <input
            {...shared}
            type={kind === "password" && shown ? "text" : kind}
          />
        )}
        {kind === "password" && !lines && (
          <button
            type="button"
            aria-label={shown ? "Hide password" : "Show password"}
            disabled={disabled}
            onClick={() => show(!shown)}
          >
            {shown ? "Hide" : "Show"}
          </button>
        )}
      </div>
      <div
        className="cu-input-foot"
        data-empty={note || limit ? undefined : ""}
      >
        <span
          id={id + "n"}
          aria-live="polite"
          data-cu-error={error ? "" : undefined}
        >
          {note}
        </span>
        {limit && (
          <small aria-hidden="true">
            {text.length}/{limit}
          </small>
        )}
      </div>
      {limit && (
        <span className="cu-said" role="status">
          {left}
        </span>
      )}
    </div>
  );
}

/* ----------------------------------------------------------- SelectField */

export type SelectChoice = {
  value: string;
  label: string;
  /** Options with the same group next to each other get it as a heading. */
  group?: string;
  disabled?: boolean;
};

/**
 * The browser's own select, dressed as a TextField. It opens the list of the
 * phone or computer it is on. For a list with colors, notes or a search box
 * use SelectMenu.
 */
export function SelectField({
  label = "Country",
  options = [
    { value: "pt", label: "Portugal" },
    { value: "lk", label: "Sri Lanka" },
    { value: "jp", label: "Japan" },
  ],
  value,
  defaultValue,
  onChange,
  placeholder,
  hint,
  error,
  name,
  autoComplete,
  required = false,
  disabled = false,
  full = false,
  look,
  ...rest
}: BasicProps & {
  label?: string;
  /** Up to 500 options. */
  options?: SelectChoice[];
  /** Set it to control the field yourself. */
  value?: string;
  defaultValue?: string;
  onChange?: (value: string) => void;
  /** A first option that stands for no choice. */
  placeholder?: string;
  /** Help text under the field. */
  hint?: string;
  /** Problem to fix. Replaces the hint and marks the field invalid. */
  error?: string;
  name?: string;
  autoComplete?: string;
  required?: boolean;
  disabled?: boolean;
  /** Fill the width of the parent. */
  full?: boolean;
  /** line has only a line under the field, and no box around it. */
  look?: "box" | "line";
}) {
  const id = useId();
  const list = basicList<SelectChoice>(options, 500);
  const [own, setOwn] = useState(
    defaultValue ?? (placeholder ? "" : (list[0]?.value ?? "")),
  );
  const note = error || hint;
  // Neighbours with the same group sit together.
  const groups: { name?: string; items: SelectChoice[] }[] = [];
  for (const option of list) {
    const last = groups[groups.length - 1];
    if (last && last.name === option.group) last.items.push(option);
    else groups.push({ name: option.group, items: [option] });
  }
  const draw = (items: SelectChoice[]) =>
    items.map((option, i) => (
      <option key={i} value={option.value} disabled={option.disabled}>
        {option.label}
      </option>
    ));
  return (
    <div
      {...basicProps("cu-input", rest)}
      data-invalid={error ? "" : undefined}
      data-disabled={disabled ? "" : undefined}
      data-full={full ? "" : undefined}
      data-look={look === "line" ? "line" : undefined}
      data-cu-live=""
    >
      <label htmlFor={id}>
        {label}
        {required && <i aria-hidden="true"> *</i>}
      </label>
      <div className="cu-input-box">
        <select
          id={id}
          name={name}
          value={value ?? own}
          required={required}
          disabled={disabled}
          autoComplete={autoComplete}
          aria-invalid={error ? true : undefined}
          aria-describedby={note ? id + "n" : undefined}
          onChange={(e) => {
            setOwn(e.target.value);
            onChange?.(e.target.value);
          }}
        >
          {placeholder && <option value="">{placeholder}</option>}
          {groups.map((group, i) =>
            group.name ? (
              <optgroup key={i} label={group.name}>
                {draw(group.items)}
              </optgroup>
            ) : (
              draw(group.items)
            ),
          )}
        </select>
      </div>
      <div className="cu-input-foot" data-empty={note ? undefined : ""}>
        <span
          id={id + "n"}
          aria-live="polite"
          data-cu-error={error ? "" : undefined}
        >
          {note}
        </span>
      </div>
    </div>
  );
}

/* -------------------------------------------------------------- Checkbox */

/** A checkbox with a drawn tick. mixed shows the in-between state. */
export function Checkbox({
  label = "Email me product updates",
  hint,
  error,
  checked,
  defaultChecked = false,
  mixed = false,
  onChange,
  name,
  value,
  required = false,
  disabled = false,
  ...rest
}: BasicProps & {
  label?: string;
  /** Smaller text under the label. */
  hint?: string;
  /** Problem to fix, under the label. */
  error?: string;
  /** Set it to control the checkbox yourself. */
  checked?: boolean;
  defaultChecked?: boolean;
  /** Neither on nor off, for a parent of partly ticked children. */
  mixed?: boolean;
  onChange?: (checked: boolean) => void;
  name?: string;
  value?: string;
  required?: boolean;
  disabled?: boolean;
}) {
  const [own, setOwn] = useState(defaultChecked);
  const input = useRef<HTMLInputElement>(null);
  const id = useId();
  const on = checked ?? own;
  useEffect(() => {
    // After every render, as the browser clears it on each click.
    if (input.current) input.current.indeterminate = mixed;
  });
  return (
    <label
      {...basicProps("cu-check", rest, undefined, "tick")}
      data-invalid={error ? "" : undefined}
      data-disabled={disabled ? "" : undefined}
      data-cu-live=""
    >
      <input
        ref={input}
        type="checkbox"
        name={name}
        value={value}
        checked={on}
        required={required}
        disabled={disabled}
        aria-invalid={error ? true : undefined}
        // The words alone name it. The rest is read after them, once.
        aria-labelledby={id}
        aria-describedby={
          [hint && id + "h", error && id + "e"].filter(Boolean).join(" ") ||
          undefined
        }
        onChange={(e) => {
          const next = e.target.checked;
          e.target.indeterminate = mixed;
          setOwn(next);
          onChange?.(next);
        }}
      />
      <i aria-hidden="true">
        <svg viewBox="0 0 24 24">
          <path d={mixed ? "M6 12h12" : "M5 12.5l4.5 4.5L19 7.5"} />
        </svg>
      </i>
      <span>
        <span id={id}>{label}</span>
        {hint && <small id={id + "h"}>{hint}</small>}
        {error && (
          <small id={id + "e"} data-cu-error="">
            {error}
          </small>
        )}
      </span>
    </label>
  );
}

/* ------------------------------------------------------------ RadioGroup */

export type RadioOption = {
  value: string;
  label: string;
  hint?: string;
  /** Shown in cards, before the words. */
  icon?: ReactNode;
  /** Picture address, shown when look is pictures. */
  image?: string;
  /** Options with the same group next to each other get it as a heading. */
  group?: string;
  disabled?: boolean;
  /**
   * Something to do with this one option, such as a small button that deletes
   * an uploaded picture. It lies in the corner.
   */
  action?: ReactNode;
};

/**
 * One choice out of a few. Arrow keys move between options, as they do in
 * any native radio group.
 */
export function RadioGroup({
  label = "Plan",
  options = [
    { value: "free", label: "Free", hint: "One project" },
    { value: "pro", label: "Pro", hint: "Unlimited projects" },
    { value: "team", label: "Team", hint: "Shared workspaces" },
  ],
  value,
  defaultValue,
  onChange,
  name,
  direction,
  look,
  hideNames = false,
  hint,
  error,
  required = false,
  disabled = false,
  children,
  ...rest
}: BasicProps & {
  /** Names the group for screen readers and shows above it. */
  label?: string;
  /** Up to 40 options. */
  options?: RadioOption[];
  /** Set it to control the group yourself. */
  value?: string;
  defaultValue?: string;
  onChange?: (value: string) => void;
  name?: string;
  direction?: "down" | "across";
  /** cards puts each option in a box. pictures shows its image to pick. */
  look?: "list" | "cards" | "pictures";
  /** The names under pictures are only read out. */
  hideNames?: boolean;
  /** Help text under the options. */
  hint?: string;
  /** Problem to fix. Replaces the hint. */
  error?: string;
  required?: boolean;
  disabled?: boolean;
  /** One more item after the last option, such as a button to upload a picture. */
  children?: ReactNode;
}) {
  const id = useId();
  const list = basicList<RadioOption>(options, 40);
  const style = basicOne(look, ["list", "cards", "pictures"], "list");
  const note = error || hint;
  const [own, setOwn] = useState(defaultValue ?? list[0]?.value);
  const picked = value ?? own;
  // Neighbours with the same group sit together, under its name.
  const groups: { name?: string; items: RadioOption[] }[] = [];
  for (const option of list) {
    const heading =
      typeof option.group === "string" && option.group
        ? option.group
        : undefined;
    const last = groups[groups.length - 1];
    if (last && last.name === heading) last.items.push(option);
    else groups.push({ name: heading, items: [option] });
  }
  const draw = (items: RadioOption[]) =>
    items.map((option, i) => {
      const picture = style === "pictures" && cleanSrc(option.image);
      // Counted over all groups, as a value can hold anything.
      const key = id + "o" + list.indexOf(option);
      const choice = (
        <label
          key={option.value}
          data-disabled={option.disabled ? "" : undefined}
        >
          <input
            type="radio"
            name={name ?? id}
            value={option.value}
            checked={picked === option.value}
            required={required}
            disabled={option.disabled}
            // The words alone name it. The hint is read after them.
            aria-labelledby={option.hint ? key : undefined}
            aria-describedby={option.hint ? key + "h" : undefined}
            onChange={() => {
              setOwn(option.value);
              onChange?.(option.value);
            }}
          />
          <i aria-hidden="true" />
          {picture && <img src={picture} alt="" loading="lazy" />}
          {style === "cards" && option.icon}
          <span>
            {option.hint ? <span id={key}>{option.label}</span> : option.label}
            {option.hint && <small id={key + "h"}>{option.hint}</small>}
          </span>
        </label>
      );
      return option.action ? (
        <div key={i} className="cu-radio-item">
          {choice}
          <span className="cu-radio-act">{option.action}</span>
        </div>
      ) : (
        choice
      );
    });
  const more = children ? (
    <div className="cu-radio-more">{children}</div>
  ) : null;
  return (
    <fieldset
      {...basicProps("cu-radio", rest, undefined, "tick")}
      data-flow={direction === "across" ? "across" : undefined}
      data-look={style === "list" ? undefined : style}
      data-names={hideNames && style === "pictures" ? "hidden" : undefined}
      data-invalid={error ? "" : undefined}
      data-cu-live=""
      aria-describedby={note ? id + "n" : undefined}
      disabled={disabled}
    >
      <legend>{label}</legend>
      {groups.map((group, i) => {
        const last = i === groups.length - 1;
        return group.name ? (
          <fieldset key={i}>
            <legend>{group.name}</legend>
            <div>
              {draw(group.items)}
              {last && more}
            </div>
          </fieldset>
        ) : (
          <Fragment key={i}>
            {draw(group.items)}
            {last && more}
          </Fragment>
        );
      })}
      {!groups.length && more}
      {note && (
        <p id={id + "n"} data-cu-error={error ? "" : undefined}>
          {note}
        </p>
      )}
    </fieldset>
  );
}

/* ----------------------------------------------------------------- Badge */

const badgeTones = [
  "neutral",
  "accent",
  "success",
  "warning",
  "danger",
  "info",
] as const;
const badgeVariants = ["soft", "solid", "outline"] as const;

/**
 * A small label or a count. dot adds a status light, and a count above max
 * is shown as "99+".
 */
export function Badge({
  children = "New",
  tone,
  variant,
  dot = false,
  count,
  max = 99,
  ...rest
}: BasicProps & {
  children?: ReactNode;
  tone?: "neutral" | "accent" | "success" | "warning" | "danger" | "info";
  variant?: "soft" | "solid" | "outline";
  /** A status light before the text. It pulses unless motion is reduced. */
  dot?: boolean;
  /** A number to show in place of the text. Below 0 is off. */
  count?: number;
  /** Largest count shown before it becomes "max+". */
  max?: number;
}) {
  const top = basicNum(max, 1, 99999, 99);
  const total =
    typeof count === "number" && count >= 0
      ? Math.round(basicNum(count, 0, 1e9, 0))
      : undefined;
  return (
    <span
      {...basicProps("cu-badge", rest)}
      data-tone={basicOne(tone, badgeTones, "neutral")}
      data-variant={basicOne(variant, badgeVariants, "soft")}
    >
      {dot && <i aria-hidden="true" />}
      {total === undefined ? children : total > top ? top + "+" : total}
    </span>
  );
}

/* ---------------------------------------------------------------- Avatar */

const avatarStates = ["online", "away", "busy", "offline"] as const;

// Initials from the first two words. Array.from keeps accented letters and
// emoji whole.
const avatarInitials = (name: string) =>
  name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((word) => Array.from(word)[0] ?? "")
    .join("")
    .toUpperCase();
// The same name always gets the same color.
const avatarHue = (name: string) => {
  let sum = 0;
  for (const letter of name) sum = (sum * 31 + letter.codePointAt(0)!) % 360;
  return sum;
};

/**
 * A person's picture. With no picture, or one that fails to load, it shows
 * their initials on a color worked out from the name.
 */
export function Avatar({
  name = "Ana Ruiz",
  src,
  size,
  shape,
  status,
  ...rest
}: BasicProps & {
  /** Used for the initials, the color and the screen reader name. */
  name?: string;
  /** Picture address: https, a path, or a png, jpeg, webp, gif or avif data URL. */
  src?: string;
  /** Width and height in pixels, 16 to 160. Default 40. */
  size?: number;
  shape?: "circle" | "rounded";
  /** A small light in the corner. */
  status?: "online" | "away" | "busy" | "offline";
}) {
  const [failed, fail] = useState(false);
  const who = typeof name === "string" ? name.slice(0, 80) : "";
  const picture = failed ? undefined : cleanSrc(src);
  const state = avatarStates.includes(status as never) ? status : undefined;
  useEffect(() => fail(false), [src]);
  return (
    <span
      {...basicProps("cu-avatar", rest, {
        "--av": basicNum(size, 16, 160, 40) + "px",
        "--av-hue": avatarHue(who),
      } as CSSProperties)}
      role="img"
      aria-label={state ? who + ", " + state : who}
      data-shape={shape === "rounded" ? "rounded" : undefined}
    >
      {picture ? (
        <img
          src={picture}
          alt=""
          loading="lazy"
          decoding="async"
          referrerPolicy="no-referrer"
          onError={() => fail(true)}
        />
      ) : (
        <b aria-hidden="true">{avatarInitials(who)}</b>
      )}
      {state && <i data-status={state} aria-hidden="true" />}
    </span>
  );
}

export type AvatarPerson = { name: string; src?: string };

/** Overlapping avatars. People beyond max are folded into a "+3" chip. */
export function AvatarGroup({
  people = [
    { name: "Ana Ruiz" },
    { name: "Kofi Mensah" },
    { name: "Mei Tanaka" },
    { name: "Omar Haddad" },
    { name: "Lena Fischer" },
    { name: "Raj Patel" },
  ],
  max = 4,
  total,
  size,
  ...rest
}: BasicProps & {
  /** Up to 50 people. */
  people?: AvatarPerson[];
  /** Most avatars shown before the rest are counted. */
  max?: number;
  /** How many there really are, when people holds only the first of them. */
  total?: number;
  /** Width and height of each avatar in pixels. */
  size?: number;
}) {
  const all = Array.isArray(people) ? people.slice(0, 50) : [];
  const limit = Math.round(basicNum(max, 1, 12, 4));
  const everyone = Math.max(all.length, basicCount(total));
  const more = everyone - Math.min(limit, all.length);
  const side = basicNum(size, 16, 160, 40);
  return (
    <span
      {...basicProps("cu-avatars", rest, {
        "--av": side + "px",
      } as CSSProperties)}
      role="group"
      aria-label={everyone + " people"}
    >
      {all.slice(0, limit).map((person, i) => (
        <Avatar key={i} name={person.name} src={person.src} size={side} />
      ))}
      {more > 0 && (
        <span
          className="cu-avatar cu-avatar-more"
          role="img"
          aria-label={more + " more"}
        >
          <b aria-hidden="true">+{more}</b>
        </span>
      )}
    </span>
  );
}

/* -------------------------------------------------------------- DropMenu */

export type MenuItem = {
  label: string;
  /** Smaller text at the end of the row, such as a shortcut. */
  hint?: string;
  /** A second line under the label. */
  note?: string;
  /** Items with the same group next to each other get it as a heading. */
  group?: string;
  icon?: ReactNode;
  /** Makes the row a link, to the same places as the href of Button. */
  href?: string;
  /** Marks a destructive action. */
  danger?: boolean;
  disabled?: boolean;
  /** Draws a line above this item. */
  divide?: boolean;
  /** Marks the choice that is in force now. */
  current?: boolean;
  /**
   * Makes the row send a form to this address when it is picked, for signing
   * out or deleting. It is a real form, so the server needs no script for it.
   */
  action?: string;
  /** How that form is sent. Default post. */
  method?: "get" | "post";
  /** Sent with that form, such as an id or a token. */
  fields?: Record<string, string>;
  onSelect?: () => void;
};

/**
 * A button that opens a list of actions. Arrow keys, Home and End move
 * through it, a letter jumps to the next item starting with it, and Escape
 * or a click outside closes it.
 */
export function DropMenu({
  label = "Actions",
  items = [
    { label: "Rename", hint: "R" },
    { label: "Duplicate", hint: "D" },
    { label: "Move to folder" },
    { label: "Archive", disabled: true },
    { label: "Delete", danger: true, divide: true },
  ],
  trigger,
  icon,
  align,
  placed = false,
  onSelect,
  disabled = false,
  ...rest
}: BasicProps & {
  /** Text on the button. */
  label?: string;
  /** Shown on the button in place of the text, which stays its name. */
  trigger?: ReactNode;
  /** Makes the button only an icon. The text stays its name. */
  icon?: ReactNode;
  /** Up to 40 actions. */
  items?: MenuItem[];
  /** Which edge of the button the list lines up with. */
  align?: "start" | "end";
  /** The page puts the list in its place itself, with styles of its own. */
  placed?: boolean;
  /** Called with the picked item and its position. */
  onSelect?: (item: MenuItem, index: number) => void;
  disabled?: boolean;
}) {
  const id = useId();
  const own = trigger ?? icon;
  const [open, setOpen] = useState(false);
  const button = useRef<HTMLButtonElement>(null);
  const box = useRef<HTMLDivElement>(null);
  // Pressing the button closes an open menu before the click arrives, so the
  // click must not open it again.
  const wasOpen = useRef(false);
  const list = basicList<MenuItem>(items, 40);
  // Neighbours with the same group sit together, under its name.
  const groups: {
    name?: string;
    items: { item: MenuItem; index: number }[];
  }[] = [];
  list.forEach((item, index) => {
    const last = groups[groups.length - 1];
    if (last && last.name === item.group) last.items.push({ item, index });
    else groups.push({ name: item.group, items: [{ item, index }] });
  });
  // Not onToggle, which React 18 only knows on <details>.
  useEffect(() => {
    const el = box.current!;
    startPanels();
    const toggled = (e: Event) =>
      setOpen((e as ToggleEvent).newState === "open");
    el.addEventListener("toggle", toggled);
    return () => el.removeEventListener("toggle", toggled);
  }, []);
  useEffect(() => {
    if (!open || placed || !box.current || !button.current) return;
    return floatWith(box.current, button.current, align === "end");
  }, [open, align, placed]);
  useEffect(() => {
    if (open) floatFocus(box.current);
  }, [open]);
  return (
    <span {...basicProps("cu-menu", rest, undefined, "tick")}>
      <button
        ref={button}
        type="button"
        className="cu-menu-trigger"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={id}
        aria-label={own ? label : undefined}
        title={own ? label : undefined}
        data-custom={trigger ? "" : undefined}
        data-icon={trigger || !icon ? undefined : ""}
        disabled={disabled}
        onPointerDown={() => (wasOpen.current = open)}
        onClick={(e) => {
          if (e.detail && wasOpen.current) box.current?.hidePopover();
          else box.current?.togglePopover();
          floatFocus(box.current);
        }}
        onKeyDown={(e) => {
          if (e.key === "ArrowDown" && !open) {
            e.preventDefault();
            box.current?.showPopover();
            floatFocus(box.current);
          }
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
        ref={box}
        id={id}
        popover="auto"
        role="menu"
        aria-label={label}
        className="cu-menu-list"
        data-cu-live=""
        data-cu-placed={placed ? "" : undefined}
        onKeyDown={(e) => floatKeys(e.currentTarget, e)}
      >
        {groups.map((group, n) => {
          const rows = group.items.map(({ item, index }) => {
            const link = item.disabled ? undefined : cleanHref(item.href);
            const row = {
              role: "menuitem",
              tabIndex: -1,
              "data-danger": item.danger ? "" : undefined,
              "data-divide": item.divide ? "" : undefined,
              "aria-current": item.current ? true : undefined,
              onClick: () => {
                box.current?.hidePopover();
                button.current?.focus();
                item.onSelect?.();
                onSelect?.(item, index);
              },
            };
            const words = (
              <>
                {item.icon}
                <span>
                  {item.label}
                  {item.note && <small>{item.note}</small>}
                </span>
                {item.hint && <small>{item.hint}</small>}
              </>
            );
            const action = cleanAction(item.action);
            return link ? (
              <a key={index} href={link} {...row}>
                {words}
              </a>
            ) : action && !item.disabled ? (
              <form
                key={index}
                role="none"
                action={action}
                method={item.method === "get" ? "get" : "post"}
              >
                {Object.entries(item.fields ?? {}).map(([name, value]) => (
                  <input
                    key={name}
                    type="hidden"
                    name={name}
                    value={String(value)}
                  />
                ))}
                <button type="submit" {...row}>
                  {words}
                </button>
              </form>
            ) : (
              <button
                key={index}
                type="button"
                disabled={item.disabled}
                {...row}
              >
                {words}
              </button>
            );
          });
          return group.name ? (
            <div key={n} role="group" aria-labelledby={id + "g" + n}>
              <strong id={id + "g" + n}>{group.name}</strong>
              {rows}
            </div>
          ) : (
            <Fragment key={n}>{rows}</Fragment>
          );
        })}
      </div>
    </span>
  );
}
