"use client";
// Form controls next to the everyday ones. Each is a real field, fieldset or
// button underneath, so forms, keyboards and screen readers need no extra code.
import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { cleanAction, cleanHref } from "./motion.js";
import {
  basicColor,
  basicCount,
  basicList,
  basicNum,
  basicOne,
  basicProps,
  type BasicProps,
} from "./basic.js";
import {
  fileProblem,
  fileSize,
  goToField,
  hasFiles,
  takeFiles,
} from "./form-core.js";

/** A list of texts from a prop that can come from data. */
const texts = (value: unknown) =>
  Array.isArray(value)
    ? value.filter((entry): entry is string => typeof entry === "string")
    : undefined;

/** Tells when the form of a field is reset, as the field sends no change. */
function useFormReset(
  field: { current: HTMLInputElement | null },
  onReset: () => void,
) {
  const tell = useRef(onReset);
  useEffect(() => {
    tell.current = onReset;
  });
  useEffect(() => {
    const reset = (event: Event) => {
      if (event.target !== field.current?.form) return;
      // After the browser has emptied the field.
      setTimeout(() => {
        if (!event.defaultPrevented) tell.current();
      });
    };
    document.addEventListener("reset", reset);
    return () => document.removeEventListener("reset", reset);
  }, [field]);
}

/* ------------------------------------------------------------ RangeField */

/** A slider on the browser's own range field, with its value next to it. */
export function RangeField({
  label = "Volume",
  value,
  defaultValue = 50,
  min = 0,
  max = 100,
  step = 1,
  unit = "",
  hideValue = false,
  onChange,
  name,
  disabled = false,
  full = false,
  ...rest
}: BasicProps & {
  label?: string;
  /** Set it to control the slider yourself. */
  value?: number;
  defaultValue?: number;
  min?: number;
  max?: number;
  step?: number;
  /** Written after the value, such as "%" or " min". */
  unit?: string;
  hideValue?: boolean;
  onChange?: (value: number) => void;
  name?: string;
  disabled?: boolean;
  /** Fill the width of the parent. */
  full?: boolean;
}) {
  const id = useId();
  const [own, setOwn] = useState(defaultValue);
  const low = basicNum(min, -1e9, 1e9, 0);
  const high = Math.max(low, basicNum(max, -1e9, 1e9, 100));
  const now = basicNum(value ?? own, low, high, low);
  return (
    <div
      {...basicProps("cu-range", rest, undefined, "tick")}
      data-disabled={disabled ? "" : undefined}
      data-full={full ? "" : undefined}
      data-cu-live=""
    >
      <label htmlFor={id}>{label}</label>
      {!hideValue && (
        <output htmlFor={id}>
          {now}
          {unit}
        </output>
      )}
      <input
        id={id}
        type="range"
        name={name}
        min={low}
        max={high}
        step={basicNum(step, 1e-6, 1e9, 1)}
        value={now}
        disabled={disabled}
        aria-valuetext={unit ? now + unit : undefined}
        onChange={(e) => {
          setOwn(+e.target.value);
          onChange?.(+e.target.value);
        }}
      />
    </div>
  );
}

/* ---------------------------------------------------------------- Toggle */

/** A button that stays pressed, such as a view, a filter or a reaction. */
export function Toggle({
  label = "Bold",
  icon,
  count,
  iconOnly = false,
  quiet = false,
  checked,
  defaultChecked = false,
  onChange,
  type,
  name,
  value,
  disabled = false,
  ...rest
}: BasicProps & {
  label?: string;
  /** Shown before the label. An emoji works as well. */
  icon?: ReactNode;
  /** A number after the label. 0 is shown too. */
  count?: number;
  /** Shows only the icon. The label stays its name. */
  iconOnly?: boolean;
  /** No fill until it is pressed. */
  quiet?: boolean;
  /** Whether it is pressed. Set it to control the button yourself. */
  checked?: boolean;
  defaultChecked?: boolean;
  onChange?: (pressed: boolean) => void;
  /** submit sends the form around it, with its name and value. */
  type?: "button" | "submit";
  name?: string;
  value?: string;
  disabled?: boolean;
}) {
  const [own, setOwn] = useState(defaultChecked);
  const on = checked ?? own;
  const tally =
    typeof count === "number" && count >= 0
      ? Math.round(basicNum(count, 0, 1e9, 0))
      : undefined;
  return (
    <button
      {...basicProps("cu-toggle", rest, undefined, "tick")}
      type={type === "submit" ? "submit" : "button"}
      name={name}
      value={value}
      data-quiet={quiet ? "" : undefined}
      aria-pressed={on}
      aria-label={
        iconOnly ? label + (tally === undefined ? "" : ", " + tally) : undefined
      }
      title={iconOnly ? label : undefined}
      disabled={disabled}
      onClick={() => {
        setOwn(!on);
        onChange?.(!on);
      }}
    >
      {icon !== undefined && <span aria-hidden="true">{icon}</span>}
      {!iconOnly && label}
      {tally !== undefined && <small>{tally}</small>}
    </button>
  );
}

/** One of a few choices: a toggle, a chip or a segment. */
export type ChoiceOption = {
  value: string;
  label: string;
  icon?: ReactNode;
  /** A number after the label. */
  count?: number;
  disabled?: boolean;
};

export type ToggleOption = ChoiceOption;

/** Toggles that belong together. One is pressed, or several with multiple. */
export function ToggleGroup({
  label = "Style",
  options = [
    { value: "bold", label: "Bold" },
    { value: "italic", label: "Italic" },
    { value: "underline", label: "Underline" },
  ],
  value,
  defaultValue = [],
  multiple = false,
  iconOnly = false,
  loose = false,
  onChange,
  ...rest
}: BasicProps & {
  /** Names the group for screen readers. */
  label?: string;
  /** Up to 40 toggles. */
  options?: ToggleOption[];
  /** The pressed ones. Set it to control the group yourself. */
  value?: string[];
  defaultValue?: string[];
  /** Several can be pressed at once. */
  multiple?: boolean;
  /** Shows only the icons. */
  iconOnly?: boolean;
  /** Separate buttons and no track around them. */
  loose?: boolean;
  onChange?: (value: string[]) => void;
}) {
  const [own, setOwn] = useState(defaultValue);
  const on = texts(value) ?? texts(own) ?? [];
  return (
    <div
      {...basicProps("cu-toggles", rest, undefined, "tick")}
      role="group"
      aria-label={label}
      data-loose={loose ? "" : undefined}
    >
      {basicList<ToggleOption>(options, 40).map((option, i) => (
        <Toggle
          key={i}
          label={option.label}
          icon={option.icon}
          count={option.count}
          iconOnly={iconOnly && option.icon !== undefined}
          quiet={!loose}
          disabled={option.disabled}
          checked={on.includes(option.value)}
          onChange={(pressed) => {
            const rest = on.filter((one) => one !== option.value);
            const next = !pressed
              ? rest
              : multiple
                ? [...rest, option.value]
                : [option.value];
            setOwn(next);
            onChange?.(next);
          }}
        />
      ))}
    </div>
  );
}

/* ----------------------------------------------------------------- Chips */

export type ChipOption = ChoiceOption & {
  /** Makes the chip a link, such as a filter with its own address. */
  href?: string;
  /** Marks the link that is in force now. */
  current?: boolean;
  /** An address that takes the chip away. */
  removeHref?: string;
};

/** Small choices in a row: radios, checkboxes, links or tags. */
export function Chips({
  label = "Topics",
  options = [
    { value: "biology", label: "Biology", count: 4 },
    { value: "physics", label: "Physics", count: 2 },
    { value: "history", label: "History" },
  ],
  pick,
  value,
  defaultValue = [],
  onChange,
  onRemove,
  removable = false,
  hideLabel = false,
  size,
  clip = false,
  name,
  hint,
  error,
  required = false,
  disabled = false,
  ...rest
}: BasicProps & {
  /** Names the group, and shows above it. */
  label?: string;
  /** Up to 100 chips. */
  options?: ChipOption[];
  /** one is a radio group, many are checkboxes, none only shows them. */
  pick?: "one" | "many" | "none";
  /** The chosen ones. Set it to control the group yourself. */
  value?: string[];
  defaultValue?: string[];
  onChange?: (value: string[]) => void;
  /** Called when a chip is taken away. Take it out of options yourself. */
  onRemove?: (option: ChipOption, index: number) => void;
  /** Adds a remove button to every chip. */
  removable?: boolean;
  hideLabel?: boolean;
  size?: "s" | "m";
  /** Ends a long label in dots. */
  clip?: boolean;
  name?: string;
  /** Help text under the chips. */
  hint?: string;
  /** Problem to fix. Replaces the hint. */
  error?: string;
  required?: boolean;
  disabled?: boolean;
}) {
  const id = useId();
  const note = error || hint;
  const [own, setOwn] = useState(defaultValue);
  const on = texts(value) ?? texts(own) ?? [];
  const kind = basicOne(pick, ["one", "many", "none"], "one");
  return (
    <fieldset
      {...basicProps("cu-chips", rest, undefined, "tick")}
      data-size={size === "s" ? "s" : undefined}
      data-clip={clip ? "" : undefined}
      data-invalid={error ? "" : undefined}
      aria-describedby={note ? id + "n" : undefined}
      data-cu-live=""
      disabled={disabled}
    >
      <legend className={hideLabel ? "cu-said" : undefined}>{label}</legend>
      {basicList<ChipOption>(options, 100).map((option, i) => {
        const link = cleanHref(option.href);
        const gone = cleanHref(option.removeHref);
        const tally = basicCount(option.count);
        const words = (
          <>
            {option.icon !== undefined && (
              <i aria-hidden="true">{option.icon}</i>
            )}
            {clip ? <b>{option.label}</b> : option.label}
            {tally > 0 && <small>{tally}</small>}
          </>
        );
        const name1 = "Remove " + option.label;
        return (
          <span key={i} className="cu-chip">
            {link ? (
              <a href={link} aria-current={option.current ? true : undefined}>
                {words}
              </a>
            ) : kind === "none" ? (
              <span>{words}</span>
            ) : (
              <label>
                <input
                  type={kind === "many" ? "checkbox" : "radio"}
                  name={name ?? id}
                  value={option.value}
                  checked={on.includes(option.value)}
                  required={required && kind === "one"}
                  disabled={option.disabled}
                  onChange={(e) => {
                    const rest = on.filter((one) => one !== option.value);
                    const next =
                      kind === "one"
                        ? [option.value]
                        : e.target.checked
                          ? [...rest, option.value]
                          : rest;
                    setOwn(next);
                    onChange?.(next);
                  }}
                />
                <span>{words}</span>
              </label>
            )}
            {gone ? (
              <a className="cu-close" href={gone} aria-label={name1} />
            ) : (
              removable && (
                <button
                  type="button"
                  className="cu-close"
                  aria-label={name1}
                  onClick={() => onRemove?.(option, i)}
                />
              )
            )}
          </span>
        );
      })}
      {note && (
        <p id={id + "n"} data-cu-error={error ? "" : undefined}>
          {note}
        </p>
      )}
    </fieldset>
  );
}

/* ------------------------------------------------------ SegmentedControl */

export type SegmentOption = ChoiceOption;

/**
 * A few choices side by side, as radios in a form. For links between views
 * use SlidingTabs.
 */
export function SegmentedControl({
  label = "Period",
  options = [
    { value: "day", label: "Day" },
    { value: "week", label: "Week" },
    { value: "month", label: "Month" },
  ],
  value,
  defaultValue,
  onChange,
  name,
  hideLabel = false,
  full = false,
  hint,
  error,
  required = false,
  disabled = false,
  ...rest
}: BasicProps & {
  /** Names the group, and shows above it. */
  label?: string;
  /** Up to 12 choices. */
  options?: SegmentOption[];
  /** Set it to control the choice yourself. */
  value?: string;
  defaultValue?: string;
  onChange?: (value: string) => void;
  name?: string;
  hideLabel?: boolean;
  /** Fill the width, in equal parts. */
  full?: boolean;
  /** Help text under the choices. */
  hint?: string;
  /** Problem to fix. Replaces the hint. */
  error?: string;
  required?: boolean;
  disabled?: boolean;
}) {
  const id = useId();
  const note = error || hint;
  const list = basicList<SegmentOption>(options, 12);
  const [own, setOwn] = useState(defaultValue ?? list[0]?.value);
  const picked = value ?? own;
  return (
    <fieldset
      {...basicProps("cu-segments", rest, undefined, "tick")}
      data-full={full ? "" : undefined}
      data-invalid={error ? "" : undefined}
      aria-describedby={note ? id + "n" : undefined}
      data-cu-live=""
      disabled={disabled}
    >
      <legend className={hideLabel ? "cu-said" : undefined}>{label}</legend>
      <div>
        {list.map((option, i) => (
          <label key={i}>
            <input
              type="radio"
              name={name ?? id}
              value={option.value}
              checked={picked === option.value}
              required={required}
              disabled={option.disabled}
              onChange={() => {
                setOwn(option.value);
                onChange?.(option.value);
              }}
            />
            <span>
              {option.icon}
              {option.label}
              {basicCount(option.count) > 0 && (
                <small>{basicCount(option.count)}</small>
              )}
            </span>
          </label>
        ))}
      </div>
      {note && (
        <p id={id + "n"} data-cu-error={error ? "" : undefined}>
          {note}
        </p>
      )}
    </fieldset>
  );
}

/* ------------------------------------------------------------- SearchBox */

/** A search field with a button that empties it. */
export function SearchBox({
  label = "Search",
  placeholder,
  value,
  defaultValue = "",
  onChange,
  onSearch,
  action,
  fields,
  name = "q",
  maxLength,
  disabled = false,
  full = false,
  ...rest
}: BasicProps & {
  /** Its name for screen readers, and its placeholder. */
  label?: string;
  placeholder?: string;
  /** Set it to control the field yourself. */
  value?: string;
  defaultValue?: string;
  onChange?: (value: string) => void;
  /** Called with the text on Enter. */
  onSearch?: (value: string) => void;
  /** Makes it a form of its own, which asks this address for the results. */
  action?: string;
  /** Sent along with that form, such as a filter that stays. */
  fields?: Record<string, string>;
  name?: string;
  maxLength?: number;
  disabled?: boolean;
  /** Fill the width of the parent. */
  full?: boolean;
}) {
  const id = useId();
  const input = useRef<HTMLInputElement>(null);
  const [own, setOwn] = useState(defaultValue);
  const text = value ?? own;
  const set = (next: string) => {
    setOwn(next);
    onChange?.(next);
  };
  const address = cleanAction(action);
  const Box = address ? "form" : "div";
  return (
    <Box
      {...basicProps("cu-search", rest)}
      {...(address ? { action: address, method: "get" } : {})}
      role="search"
      data-full={full ? "" : undefined}
      data-cu-live=""
    >
      {address &&
        Object.entries(fields ?? {}).map(([key, entry]) => (
          <input key={key} type="hidden" name={key} value={String(entry)} />
        ))}
      <label className="cu-said" htmlFor={id}>
        {label}
      </label>
      <input
        ref={input}
        id={id}
        type="search"
        name={name}
        value={text}
        placeholder={placeholder || label}
        maxLength={
          typeof maxLength === "number" && maxLength > 0
            ? Math.round(basicNum(maxLength, 1, 100000, 100))
            : undefined
        }
        autoComplete="off"
        enterKeyHint="search"
        disabled={disabled}
        onChange={(e) => set(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter" && !e.nativeEvent.isComposing) onSearch?.(text);
        }}
      />
      <button
        type="button"
        className="cu-close"
        aria-label="Clear search"
        disabled={disabled}
        onClick={() => {
          set("");
          input.current?.focus();
        }}
      />
    </Box>
  );
}

/* -------------------------------------------------------------- FileDrop */

/** The chosen files, with a picture for the ones that are pictures. */
function FileList({ files }: { files: File[] }) {
  const [links, setLinks] = useState<(string | undefined)[]>([]);
  useEffect(() => {
    const next = files.map((file) =>
      /^image\/(png|jpe?g|webp|gif|avif)$/.test(file.type)
        ? URL.createObjectURL(file)
        : undefined,
    );
    setLinks(next);
    return () => next.forEach((link) => link && URL.revokeObjectURL(link));
  }, [files]);
  return (
    <ul>
      {files.map((file, i) => (
        <li key={i}>
          {links[i] && <img src={links[i]} alt="" />}
          <span>{file.name}</span>
          <small>{fileSize(file.size)}</small>
        </li>
      ))}
    </ul>
  );
}

/**
 * The browser's own file field on an area to drop files on. Pictures are
 * shown, and a file that is too large is refused before it is sent.
 */
export function FileDrop({
  label = "Picture",
  hint,
  error,
  accept,
  maxBytes,
  multiple = false,
  onFiles,
  name,
  required = false,
  disabled = false,
  ...rest
}: BasicProps & {
  label?: string;
  hint?: string;
  /** Problem to fix. Replaces the hint. */
  error?: string;
  /** Kinds of files, such as "image/png,image/jpeg" or ".pdf". */
  accept?: string;
  /** Largest size of one file in bytes. Check it on the server as well. */
  maxBytes?: number;
  multiple?: boolean;
  /** Called with the chosen files that are not too large. */
  onFiles?: (files: File[]) => void;
  name?: string;
  required?: boolean;
  disabled?: boolean;
}) {
  const id = useId();
  const input = useRef<HTMLInputElement>(null);
  const [files, setFiles] = useState<File[]>([]);
  const [problem, setProblem] = useState("");
  const [over, setOver] = useState(false);
  useFormReset(input, () => {
    input.current?.setCustomValidity("");
    setFiles([]);
    setProblem("");
  });
  const note = error || hint;
  const most =
    typeof maxBytes === "number" && maxBytes > 0 ? maxBytes : undefined;
  return (
    <div
      {...basicProps("cu-drop", rest)}
      data-invalid={error || problem ? "" : undefined}
      data-disabled={disabled ? "" : undefined}
      data-cu-live=""
    >
      <label htmlFor={id}>
        {label}
        {required && <i aria-hidden="true"> *</i>}
      </label>
      <div
        className="cu-drop-area"
        data-cu-over={over ? "" : undefined}
        onDragOver={(e) => {
          if (disabled || !hasFiles(e.dataTransfer)) return;
          e.preventDefault();
          setOver(true);
        }}
        onDragLeave={(e) => {
          if (!e.currentTarget.contains(e.relatedTarget as Node | null))
            setOver(false);
        }}
        onDrop={(e) => {
          setOver(false);
          if (!input.current || !hasFiles(e.dataTransfer)) return;
          e.preventDefault();
          takeFiles(input.current, e.dataTransfer.files);
        }}
      >
        <input
          ref={input}
          id={id}
          type="file"
          name={name}
          accept={accept}
          multiple={multiple}
          required={required}
          disabled={disabled}
          aria-invalid={error || problem ? true : undefined}
          aria-describedby={note ? id + "n" : undefined}
          onChange={(e) => {
            const chosen = Array.from(e.target.files ?? []);
            const wrong = fileProblem(chosen, most);
            // The form does not go out with it.
            e.target.setCustomValidity(wrong);
            setFiles(chosen);
            setProblem(wrong);
            if (!wrong) onFiles?.(chosen);
          }}
        />
        <FileList files={files} />
        <p role="alert">{problem}</p>
      </div>
      {note && (
        <small id={id + "n"} data-cu-error={error ? "" : undefined}>
          {note}
        </small>
      )}
    </div>
  );
}

/** A button that opens the file chooser, for files a script sends at once. */
export function FileButton({
  label = "Upload a file",
  icon,
  accept,
  maxBytes,
  multiple = false,
  variant,
  size,
  onFiles,
  onProblem,
  name = "file",
  disabled = false,
  ...rest
}: BasicProps & {
  label?: string;
  icon?: ReactNode;
  /** Kinds of files, such as "image/png,image/jpeg" or ".pdf". */
  accept?: string;
  /** Largest size of one file in bytes. Check it on the server as well. */
  maxBytes?: number;
  multiple?: boolean;
  variant?: "solid" | "soft" | "outline" | "ghost";
  size?: "s" | "m" | "l";
  onFiles?: (files: File[]) => void;
  /** Called with a sentence when a file is too large. */
  onProblem?: (problem: string) => void;
  name?: string;
  disabled?: boolean;
}) {
  const input = useRef<HTMLInputElement>(null);
  useFormReset(input, () => input.current?.setCustomValidity(""));
  return (
    <label
      {...basicProps("cu-btn cu-file", rest, undefined, "click")}
      data-variant={basicOne(
        variant,
        ["solid", "soft", "outline", "ghost"],
        "soft",
      )}
      data-size={basicOne(size, ["s", "m", "l"], "m")}
    >
      <span className="cu-btn-face">
        {icon}
        {label}
      </span>
      <input
        ref={input}
        type="file"
        name={name}
        accept={accept}
        multiple={multiple}
        disabled={disabled}
        onChange={(e) => {
          const chosen = Array.from(e.target.files ?? []);
          const wrong = fileProblem(
            chosen,
            typeof maxBytes === "number" ? maxBytes : undefined,
          );
          e.target.setCustomValidity(wrong);
          if (wrong) onProblem?.(wrong);
          else if (chosen.length) onFiles?.(chosen);
        }}
      />
    </label>
  );
}

/* -------------------------------------------------------------- Swatches */

export type SwatchOption = {
  value: string;
  /** The color in words, for its name and its tip. */
  label: string;
  color: string;
  disabled?: boolean;
};

/** One color out of a few, as radios. */
export function Swatches({
  label = "Color",
  options = [
    { value: "sea", label: "Sea", color: "#2f7de1" },
    { value: "moss", label: "Moss", color: "#2f9e6e" },
    { value: "sun", label: "Sun", color: "#f0a92b" },
    { value: "rose", label: "Rose", color: "#e2557b" },
  ],
  value,
  defaultValue,
  onChange,
  name,
  hideLabel = false,
  hint,
  error,
  required = false,
  disabled = false,
  ...rest
}: BasicProps & {
  /** Names the group, and shows above it. */
  label?: string;
  /** Up to 60 colors. */
  options?: SwatchOption[];
  /** Set it to control the choice yourself. */
  value?: string;
  defaultValue?: string;
  onChange?: (value: string) => void;
  name?: string;
  hideLabel?: boolean;
  /** Help text under the colors. */
  hint?: string;
  /** Problem to fix. Replaces the hint. */
  error?: string;
  required?: boolean;
  disabled?: boolean;
}) {
  const id = useId();
  const note = error || hint;
  const [own, setOwn] = useState(defaultValue);
  const picked = value ?? own;
  return (
    <fieldset
      {...basicProps("cu-swatches", rest, undefined, "tick")}
      data-invalid={error ? "" : undefined}
      aria-describedby={note ? id + "n" : undefined}
      data-cu-live=""
      disabled={disabled}
    >
      <legend className={hideLabel ? "cu-said" : undefined}>{label}</legend>
      {basicList<SwatchOption>(options, 60).map((option, i) => (
        <label key={i} title={option.label}>
          <input
            type="radio"
            name={name ?? id}
            value={option.value}
            aria-label={option.label}
            checked={picked === option.value}
            required={required}
            disabled={option.disabled}
            onChange={() => {
              setOwn(option.value);
              onChange?.(option.value);
            }}
          />
          {/* A fill and not a style, which a strict page policy would drop. */}
          <svg viewBox="0 0 2 2" aria-hidden="true">
            <circle
              cx="1"
              cy="1"
              r="1"
              fill={basicColor(option.color) ?? "currentColor"}
            />
          </svg>
        </label>
      ))}
      {note && (
        <p id={id + "n"} data-cu-error={error ? "" : undefined}>
          {note}
        </p>
      )}
    </fieldset>
  );
}

/* ------------------------------------------------------------ FormErrors */

export type FormProblem = {
  message: string;
  /** The id or the name of the field it is about. */
  field?: string;
};

/**
 * What is wrong with a form, at its top. Each line leads to its field. Shows
 * nothing while there is nothing wrong.
 */
export function FormErrors({
  title = "Please check the form",
  message,
  problems = [],
  focus = true,
  ...rest
}: BasicProps & {
  title?: string;
  /** A problem with the form as a whole. */
  message?: string;
  problems?: FormProblem[];
  /** Move the focus here when problems appear, so they are read out. */
  focus?: boolean;
}) {
  const box = useRef<HTMLDivElement>(null);
  const list = basicList<FormProblem>(problems, 100);
  const any = !!message || list.length > 0;
  useEffect(() => {
    if (any && focus) box.current?.focus();
  }, [any, focus]);
  if (!any) return null;
  return (
    <div
      {...basicProps("cu-errors", rest)}
      ref={box}
      role="alert"
      tabIndex={-1}
      data-cu-live=""
    >
      <strong>{title}</strong>
      {message && <p>{message}</p>}
      {list.length > 0 && (
        <ul>
          {list.map((problem, i) => {
            const { field } = problem;
            return (
              <li key={i}>
                {typeof field === "string" && field ? (
                  <a
                    href={"#" + encodeURIComponent(field)}
                    onClick={(e) => {
                      if (goToField(field)) e.preventDefault();
                    }}
                  >
                    {problem.message}
                  </a>
                ) : (
                  problem.message
                )}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

/** One line that says what is wrong, where there is no field to say it. */
export function ErrorText({
  children = "This could not be saved. Try again.",
  errorId,
  ...rest
}: BasicProps & {
  children?: ReactNode;
  /** The id of the line, for the aria-describedby of what it is about. */
  errorId?: string;
}) {
  return (
    <p {...basicProps("cu-error", rest)} id={errorId} role="alert">
      {children}
    </p>
  );
}

/* ----------------------------------------------------------- NumberField */

/** A number with a button on each side to take one away or add one. */
export function NumberField({
  label = "Guests",
  value,
  defaultValue = 1,
  min = 0,
  max = 99,
  step = 1,
  hint,
  error,
  onChange,
  name,
  required = false,
  disabled = false,
  full = false,
  ...rest
}: BasicProps & {
  label?: string;
  /** Set it to control the field yourself. */
  value?: number;
  defaultValue?: number;
  min?: number;
  max?: number;
  step?: number;
  /** Help text under the field. */
  hint?: string;
  /** Problem to fix. Replaces the hint and marks the field invalid. */
  error?: string;
  onChange?: (value: number) => void;
  name?: string;
  required?: boolean;
  disabled?: boolean;
  /** Fill the width of the parent. */
  full?: boolean;
}) {
  const id = useId();
  const [own, setOwn] = useState(defaultValue);
  // What is being typed, which can be empty or half a number for a moment.
  const [draft, setDraft] = useState<string | null>(null);
  const low = basicNum(min, -1e9, 1e9, 0);
  const high = Math.max(low, basicNum(max, -1e9, 1e9, 99));
  const by = basicNum(step, 1e-6, 1e9, 1);
  const now = basicNum(value ?? own, low, high, low);
  const note = error || hint;
  const set = (next: number) => {
    // Steps of 0.1 add up to 0.30000000000000004.
    const clean = Math.min(high, Math.max(low, +next.toFixed(6)));
    setOwn(clean);
    if (clean !== now) onChange?.(clean);
  };
  const button = (way: "down" | "up") => (
    <button
      type="button"
      className="cu-number-step"
      data-cu-step={way}
      aria-label={(way === "up" ? "Increase " : "Decrease ") + label}
      disabled={disabled || (way === "up" ? now >= high : now <= low)}
      onClick={() => {
        setDraft(null);
        set(now + (way === "up" ? by : -by));
      }}
    />
  );
  return (
    <div
      {...basicProps("cu-input cu-number", rest, undefined, "tick")}
      data-invalid={error ? "" : undefined}
      data-disabled={disabled ? "" : undefined}
      data-full={full ? "" : undefined}
      data-cu-live=""
    >
      <label htmlFor={id}>
        {label}
        {required && <i aria-hidden="true"> *</i>}
      </label>
      <div className="cu-input-box">
        {button("down")}
        <input
          id={id}
          type="number"
          name={name}
          value={draft ?? now}
          min={low}
          max={high}
          step={by}
          required={required}
          disabled={disabled}
          aria-invalid={error ? true : undefined}
          aria-describedby={note ? id + "n" : undefined}
          onChange={(e) => {
            const text = e.target.value;
            const next = Number(text);
            setDraft(text);
            if (text !== "" && next >= low && next <= high) set(next);
          }}
          onBlur={() => {
            if (draft) set(Number(draft));
            setDraft(null);
          }}
        />
        {button("up")}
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

/* ------------------------------------------------------------- CodeField */

/**
 * A field for a code that was sent to someone. It is one field that looks like
 * several, so pasting and the suggestion of a phone fill it in at once.
 */
export function CodeField({
  label = "Code",
  length = 6,
  value,
  defaultValue = "",
  letters = false,
  hint,
  error,
  onChange,
  onComplete,
  name,
  required = false,
  disabled = false,
  ...rest
}: BasicProps & {
  label?: string;
  /** How many signs it has. */
  length?: 4 | 5 | 6 | 8;
  /** Set it to control the field yourself. */
  value?: string;
  defaultValue?: string;
  /** Takes letters as well as digits. */
  letters?: boolean;
  /** Help text under the field. */
  hint?: string;
  /** Problem to fix. Replaces the hint and marks the field invalid. */
  error?: string;
  onChange?: (value: string) => void;
  /** Called with the code when the last sign is in. */
  onComplete?: (value: string) => void;
  name?: string;
  required?: boolean;
  disabled?: boolean;
}) {
  const id = useId();
  const [own, setOwn] = useState(defaultValue);
  const most = [4, 5, 6, 8].includes(length) ? length : 6;
  // Codes are often sent with a space or a dash in the middle.
  const clean = (text: string) =>
    text
      .replace(letters ? /[^a-z0-9]/gi : /\D/g, "")
      .toUpperCase()
      .slice(0, most);
  const text = clean(String(value ?? own));
  const note = error || hint;
  return (
    <div
      {...basicProps("cu-input cu-code-field", rest)}
      data-invalid={error ? "" : undefined}
      data-disabled={disabled ? "" : undefined}
      data-cu-live=""
    >
      <label htmlFor={id}>
        {label}
        {required && <i aria-hidden="true"> *</i>}
      </label>
      <div className="cu-input-box">
        <input
          id={id}
          type="text"
          name={name}
          value={text}
          maxLength={most}
          inputMode={letters ? "text" : "numeric"}
          pattern={(letters ? "[A-Za-z0-9]" : "[0-9]") + "{" + most + "}"}
          autoComplete="one-time-code"
          spellCheck={false}
          required={required}
          disabled={disabled}
          aria-invalid={error ? true : undefined}
          aria-describedby={note ? id + "n" : undefined}
          onPaste={(e) => {
            // The field would cut "123 456" off before the space is out.
            e.preventDefault();
            const next = clean(e.clipboardData.getData("text"));
            setOwn(next);
            onChange?.(next);
            if (next.length === most) onComplete?.(next);
          }}
          onChange={(e) => {
            const next = clean(e.target.value);
            setOwn(next);
            onChange?.(next);
            if (next.length === most && next !== text) onComplete?.(next);
          }}
        />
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
