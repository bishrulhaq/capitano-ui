// Numbers and small charts made of dots, as SVG text. A server can write the
// same markup in any language: every dot is a line with no length, which round
// ends turn into a circle, and each layer is one path. No framework in here.

export type DotSvgKind = "number" | "bars" | "line" | "gauge";
export type DotSvgOptions = {
  /** number: digits and : . , - / % */
  text?: string;
  /** bars and line: one column for each value. */
  values?: number[];
  /** bars and line: how many dots high. Default 8. */
  rows?: number;
  /** gauge: the share that is lit, from 0 to 1. */
  share?: number;
  /** What it shows, in words. Left out, it is only decoration. */
  label?: string;
};
export type DotSvgShape = {
  width: number;
  height: number;
  /** One path per layer: unlit dots, lit dots, and the dots on top. */
  off: string;
  on: string;
  top: string;
};

// 5 by 7 dots. Each word is a row, and 1 is a lit dot.
export const dotSigns: Record<string, string> = {
  "0": "01110 10001 10011 10101 11001 10001 01110",
  "1": "00100 01100 00100 00100 00100 00100 01110",
  "2": "01110 10001 00001 00010 00100 01000 11111",
  "3": "11110 00001 00001 01110 00001 00001 11110",
  "4": "00010 00110 01010 10010 11111 00010 00010",
  "5": "11111 10000 11110 00001 00001 10001 01110",
  "6": "00110 01000 10000 11110 10001 10001 01110",
  "7": "11111 00001 00010 00100 01000 01000 01000",
  "8": "01110 10001 10001 01110 10001 10001 01110",
  "9": "01110 10001 10001 01111 00001 00010 01100",
  ":": "0 0 1 0 1 0 0",
  ".": "0 0 0 0 0 0 1",
  ",": "00 00 00 00 00 01 10",
  "-": "000 000 000 111 000 000 000",
  "/": "00001 00010 00010 00100 01000 01000 10000",
  "%": "11001 11010 00010 00100 01000 01011 10011",
  " ": "000 000 000 000 000 000 000",
};
const dot = (x: number, y: number) =>
  "M" + +x.toFixed(2) + " " + +y.toFixed(2) + "h0";
const real = (value: unknown) =>
  typeof value === "number" && Number.isFinite(value) ? value : 0;

/** Works out the dots of a figure. */
export function dotShape(
  kind: DotSvgKind,
  { text = "0", values, rows, share }: DotSvgOptions,
): DotSvgShape {
  const out = { off: "", on: "", top: "" };
  if (kind === "gauge") {
    const dots = 48;
    const lit = Math.round(Math.min(1, Math.max(0, real(share))) * dots);
    for (let i = 0; i < dots; i++) {
      const angle = ((-225 + (270 * i) / (dots - 1)) * Math.PI) / 180;
      out[i === lit - 1 ? "top" : i < lit ? "on" : "off"] += dot(
        23 + 21 * Math.cos(angle),
        23 + 21 * Math.sin(angle),
      );
    }
    return { width: 46, height: 46, ...out };
  }
  if (kind === "bars" || kind === "line") {
    const list = Array.isArray(values)
      ? values.slice(0, 200).map((value) => Math.max(0, real(value)))
      : [];
    const high = Math.round(Math.min(40, Math.max(4, real(rows) || 8)));
    const most = Math.max(0, ...list);
    const wide = kind === "bars" ? 2 : 1;
    const step = kind === "bars" ? 3 : 1;
    list.forEach((value, n) => {
      const lit =
        most && value ? Math.max(1, Math.round((value / most) * high)) : 0;
      for (let c = 0; c < wide; c++)
        for (let r = 0; r < high; r++)
          out[
            r === lit - 1
              ? "top"
              : r < lit && (kind === "bars" || (r + n) % 2 === 0)
                ? "on"
                : "off"
          ] += dot(n * step + c + 0.5, high - r - 0.5);
    });
    return {
      width: Math.max(1, list.length * step - (step - wide)),
      height: high,
      ...out,
    };
  }
  let x = 0;
  for (const letter of (typeof text === "string" || typeof text === "number"
    ? String(text)
    : ""
  ).slice(0, 40)) {
    const lines = (
      /^[0-9:.,\-/%]$/.test(letter) ? dotSigns[letter] : dotSigns[" "]
    ).split(" ");
    lines.forEach((line, y) =>
      [...line].forEach((one, i) => {
        out[one === "1" ? "on" : "off"] += dot(x + i + 0.5, y + 0.5);
      }),
    );
    x += lines[0].length + 1;
  }
  return { width: Math.max(1, x - 1), height: 7, ...out };
}

const escape = (text: string) =>
  text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");

/** A dot figure as SVG text, for a server or a page without a framework. */
export function dotSvg(kind: DotSvgKind, options: DotSvgOptions = {}) {
  const shape = dotShape(kind, options);
  const label =
    options.label ?? (kind === "number" ? String(options.text ?? "0") : "");
  return (
    `<svg class="cu-dotfig" data-kind="${escape(String(kind))}" viewBox="0 0 ${shape.width} ${shape.height}" ` +
    (label
      ? `role="img" aria-label="${escape(String(label))}">`
      : 'aria-hidden="true">') +
    (["off", "on", "top"] as const)
      .filter((layer) => shape[layer])
      .map((layer) => `<path data-dots="${layer}" d="${shape[layer]}"/>`)
      .join("") +
    "</svg>"
  );
}
