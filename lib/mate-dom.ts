// Draws a Shipmate with plain DOM calls, for pages without React or Vue. The
// Svelte action uses it.
import { dotBuild } from "./dots-dom.js";
import { mateParts, mateFollow, type MateOptions } from "./mate-core.js";

export type MateHandle = {
  /** Draw again with new options. Anything left out goes back to its default. */
  update(options?: object): void;
  /** Remove the mate and everything it added to the element. */
  destroy(): void;
};

let mateCount = 0;

/** Turns an element, best a span, into a Shipmate. */
export function mountMate(
  el: HTMLElement,
  options: MateOptions & { follow?: boolean } = {},
): MateHandle {
  const id = "d" + ++mateCount;
  let undo = () => {};
  function draw(next: MateOptions & { follow?: boolean }) {
    undo();
    const o = next ?? {};
    const mate = mateParts(o, id);
    el.classList.add(mate.base);
    for (const [name, value] of Object.entries(mate.attrs))
      if (value !== undefined) el.setAttribute(name, value);
    const styled = Object.entries(mate.vars).filter(
      ([, value]) => value !== undefined,
    );
    for (const [name, value] of styled) el.style.setProperty(name, value!);
    el.replaceChildren(
      ...mate.render().map((node) => dotBuild(node, el.ownerDocument)),
    );
    const stop = o.follow && !o.paused ? mateFollow(el) : () => {};
    undo = () => {
      stop();
      el.replaceChildren();
      el.classList.remove(mate.base);
      for (const name of Object.keys(mate.attrs)) el.removeAttribute(name);
      for (const [name] of styled) el.style.removeProperty(name);
      undo = () => {};
    };
  }
  draw(options);
  return {
    update: (next) => draw((next ?? {}) as MateOptions),
    destroy: () => undo(),
  };
}
