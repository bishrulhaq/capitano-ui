// The small React stand-in (Preact) that the Vue and Svelte versions of the
// React components run on. parts.mjs bundles it into package/parts/runtime.js,
// so nobody has to install anything.
import { useState } from "preact/compat";
export {
  createElement,
  Fragment,
  render,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "preact/compat";
export { jsx, jsxs } from "preact/jsx-runtime";

// Preact counts ids from zero in every root, and here each component is a root
// of its own. One counter for the page keeps labels and gradients apart.
let count = 0;
export function useId() {
  return useState(() => "cap-part-" + ++count)[0];
}
