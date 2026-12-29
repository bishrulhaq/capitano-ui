// Small helpers for forms. No framework in here: the React components and
// html.js share them.

/** A file size in words, such as "1.4 MB". */
export const fileSize = (bytes: number) =>
  bytes < 1024 * 1024
    ? Math.max(1, Math.round(bytes / 1024)) + " KB"
    : (bytes / 1024 / 1024).toFixed(1).replace(/\.0$/, "") + " MB";

/** What is wrong with the size of one of these files, or nothing. */
export function fileProblem(files: readonly File[], most?: number) {
  const big = most ? files.find((file) => file.size > most) : undefined;
  if (!big) return "";
  const [size, limit] = [fileSize(big.size), fileSize(most!)];
  // Both can round to the same words.
  return size === limit
    ? `${big.name} is just over the limit of ${limit}.`
    : `${big.name} is ${size}. The limit is ${limit}.`;
}

/** Whether a drag brings files along. */
export const hasFiles = (data: DataTransfer | null) =>
  !!data && Array.from(data.types).includes("Files");

/** Puts dropped files into a file field, as if they were chosen there. */
export function takeFiles(input: HTMLInputElement, dropped: FileList) {
  if (input.disabled || !dropped.length) return;
  const files = new DataTransfer();
  for (const file of Array.from(dropped).slice(
    0,
    input.multiple ? undefined : 1,
  ))
    files.items.add(file);
  input.files = files.files;
  input.dispatchEvent(new Event("change", { bubbles: true }));
}

/** Goes to a field by its id, or by its name. Says whether there was one. */
export function goToField(key: string) {
  const named = `[name="${CSS.escape(key)}"]`;
  const field = "input:not([type=hidden]), select, textarea, button";
  const found = document.getElementById(key) ?? document.querySelector(named);
  const target = found?.matches(field)
    ? found
    : (found?.querySelector(field) ?? found);
  if (!(target instanceof HTMLElement)) return false;
  target.focus({ preventScroll: true });
  target.scrollIntoView({ block: "center" });
  return true;
}

/** Makes a text area as tall as its text, where the styles alone cannot. */
export function growField(field: HTMLTextAreaElement) {
  if (CSS.supports("field-sizing", "content")) return;
  field.style.height = "auto";
  const edges = field.offsetHeight - field.clientHeight;
  field.style.height = field.scrollHeight + edges + "px";
}

/**
 * What to read out near the limit of a field, or nothing. one is the text for a
 * single letter, in place of words.
 */
export function lettersLeft(
  length: number,
  most: number,
  words?: string,
  one?: string,
) {
  const left = most - length;
  if (left > Math.min(20, most / 2)) return "";
  const own = left === 1 ? one || words : words;
  return (own || (left === 1 ? "{n} letter left" : "{n} letters left"))
    .split("{n}")
    .join(String(Math.max(0, left)));
}

const stops =
  "a[href], button:not(:disabled), input:not(:disabled, [type=hidden]), select:not(:disabled), textarea:not(:disabled), summary, [tabindex]:not([tabindex='-1'])";
const shown = (element: Element) => element.getClientRects().length > 0;

/**
 * Lets a part leave with its motion, and then calls gone. A focus in it moves
 * on to what follows, and not to the top of the page.
 */
export function leavePart(part: HTMLElement, gone: () => void) {
  if (part.contains(document.activeElement)) {
    const all = Array.from(
      document.querySelectorAll<HTMLElement>(stops),
    ).filter((one) => !part.contains(one) && shown(one));
    const next = all.find(
      (one) =>
        part.compareDocumentPosition(one) & Node.DOCUMENT_POSITION_FOLLOWING,
    );
    (next ?? all[all.length - 1])?.focus({ preventScroll: true });
  }
  part.setAttribute("data-cu-leaving", "");
  const motions = part
    .getAnimations()
    .filter((motion) => (motion as CSSAnimation).animationName === "cu-leave");
  void Promise.allSettled(motions.map((motion) => motion.finished)).then(gone);
}
