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
