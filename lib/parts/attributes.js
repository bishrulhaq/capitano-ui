import { safeName } from "../tokens.js";

/** The name of a theme, or undefined for the default one and for a bad name. */
export function themeName(theme) {
  const name = theme?.name ?? theme;
  if (!name || name === "default") return undefined;
  try {
    return safeName(name);
  } catch {
    // It can come from a URL, so it must not take the page down.
    console.warn("Capitano: ignored an invalid theme name");
    return undefined;
  }
}

// Attributes that go straight onto the element of a component, in the Vue and
// Svelte versions. Everything else is a prop, an event, or left out.
export const passed =
  /^(id|title|role|tabindex|hidden|dir|lang|inert|draggable|translate|spellcheck|accesskey|data-[\w-]+|aria-[\w-]+)$/i;

/** Cuts style text at each semicolon that is not in quotes or brackets. */
export function declarations(text) {
  const parts = [];
  let part = "";
  let quote = "";
  let depth = 0;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (c === "\\") {
      part += c + (text[++i] ?? "");
      continue;
    }
    if (quote) {
      if (c === quote) quote = "";
    } else if (c === '"' || c === "'") quote = c;
    else if (c === "(") depth++;
    else if (c === ")") depth--;
    else if (c === ";" && depth <= 0) {
      parts.push(part);
      part = "";
      continue;
    }
    part += c;
  }
  return [...parts, part];
}

const unitless =
  /^(--.*|(fill-|stroke-|flood-|stop-)?opacity|flex|flex-(grow|shrink)|order|z-index|(-webkit-)?line-clamp|line-height|font-weight|zoom|scale|columns|column-count|aspect-ratio|orphans|widows|tab-size|(-webkit-)?box-flex|grid-area|grid-(row|column)(-start|-end)?|animation-iteration-count)$/;

/** A style as text. In an object, a plain number means pixels, as in React. */
export const styleText = (style) =>
  typeof style === "string"
    ? style
    : Object.entries(style ?? {})
        .filter(
          ([, value]) =>
            value !== undefined &&
            value !== null &&
            // One value, and not a second declaration after it.
            declarations(String(value)).length === 1,
        )
        .map(([name, value]) => {
          const key = name.startsWith("--")
            ? name
            : name.replace(/[A-Z]/g, (letter) => "-" + letter.toLowerCase());
          const px = typeof value === "number" && value && !unitless.test(key);
          return key + ": " + value + (px ? "px" : "");
        })
        .join("; ");
