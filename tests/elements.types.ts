// Read by the compiler only, in tests/unit/elements.test.mjs: what people who
// use the custom elements with TypeScript write, right and wrong.
import type {} from "../package/elements.js";

const menu = document.createElement("cap-drop-menu");
menu.items = [{ label: "Copy", icon: document.createElement("i") }];
menu.addEventListener("cap-select", (event) => {
  const [item, index] = event.detail;
  const label: string = item.label;
  const at: number = index;
  console.log(label, at);
});
menu.addEventListener("click", (event) => console.log(event.clientX));
document.querySelector("cap-modal")!.title = "Delete it?";
document.querySelector("cap-morph-switch")!.checked = true;
const field: HTMLElement = document.createElement("cap-text-field");
document.body.append(field);

// @ts-expect-error not one of the variants
document.createElement("cap-button").variant = "loud";
// @ts-expect-error an item needs a label
menu.items = [{ hint: "C" }];
