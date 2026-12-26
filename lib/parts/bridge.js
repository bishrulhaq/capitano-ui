// Runs one React component inside another framework. The Vue and Svelte
// adapters both use this, and neither framework appears in here.
//
// A component is described by a spec, which parts.mjs writes from its types:
//   nodes   props that hold content, such as children or icon
//   lists   props that are lists with content in them: { items: ["icon"] },
//           or { items: true } when every entry is content itself
//   events  callback props
//   model   [prop, event] for two-way binding
import {
  createElement as h,
  render,
  useLayoutEffect,
  useRef,
} from "./runtime.js";

const contents = { display: "contents" };

// An empty spot in the component that the host framework fills in.
function Spot({ id, place }) {
  const el = useRef(null);
  useLayoutEffect(() => place(id, el.current), [id, place]);
  // Not a span, so no style rule for spans can reach it.
  return h("cap-spot", { ref: el, style: contents });
}

const camel = (name) =>
  name.startsWith("--")
    ? name
    : name.replace(/-([a-z])/g, (_, letter) => letter.toUpperCase());

// A style attribute as text, or an object with either spelling of the names.
// The component checks every value after this, as it does in React.
function styleObject(style) {
  if (typeof style === "string") {
    const { style: parsed } = document.createElement("i");
    parsed.cssText = style;
    return Object.fromEntries(
      [...parsed].map((name) => [camel(name), parsed.getPropertyValue(name)]),
    );
  }
  if (!style || typeof style !== "object") return undefined;
  return Object.fromEntries(
    Object.entries(style).map(([name, value]) => [camel(name), value]),
  );
}

// Svelte takes a class as text, a list, or an object of names to switch on.
const className = (value) =>
  Array.isArray(value)
    ? value.map(className).filter(Boolean).join(" ")
    : value && typeof value === "object"
      ? Object.keys(value)
          .filter((name) => value[name])
          .join(" ")
      : value
        ? String(value)
        : undefined;

const plain = (value) =>
  typeof value === "string" || typeof value === "number" ? value : undefined;
const passed = /^(id|title|role|tabindex|data-[\w-]+|aria-[\w-]+)$/;

/**
 * Mounts a component in host.
 *   isContent(value)  is this something the host framework can draw?
 *   onSpots(spots)    the places to fill, [{ key, id, el }], when they change
 * content() then tells what belongs in each, by id.
 */
export function mountPart(host, component, spec, { isContent, onSpots }) {
  let spots = [];
  let count = 0;
  let turn = 0;
  let known;
  let content = new Map();
  let applied = [];
  let heard = [];
  // Items are copied to put content in them. Callbacks get the caller's own.
  const originals = new WeakMap();
  const original = (value) =>
    (value && typeof value === "object" && originals.get(value)) || value;

  const place = (id, el) => {
    const spot = { key: ++count, id, el };
    spots = [...spots, spot];
    onSpots(spots);
    return () => {
      spots = spots.filter((other) => other !== spot);
      onSpots(spots);
    };
  };
  // Text goes straight in. Anything else gets a spot. An object that is
  // neither, say from JSON, is dropped.
  const node = (id, value) => {
    if (!isContent(value)) return plain(value);
    content.set(id, value);
    return h(Spot, { key: id, id, place });
  };

  return {
    content: () => content,
    /** model is { value, set } or undefined. */
    update(given, model) {
      content = new Map();
      const props = {};
      const extra = {};
      const native = {};
      for (const [name, value] of Object.entries(given)) {
        if (value === undefined || name.startsWith("$$")) continue;
        if (name === "class" || name === "className")
          props.className = className(value);
        else if (name === "style") props.style = styleObject(value);
        else if (passed.test(name) && !spec.props.includes(name))
          extra[name] = value;
        else {
          // Svelte writes onclick where React writes onClick.
          const event = spec.events.find(
            (own) => own.toLowerCase() === name.toLowerCase(),
          );
          const own = event ?? camel(name);
          if (event) props[own] = (...all) => value?.(...all.map(original));
          else if (spec.props.includes(own) || spec.nodes.includes(own))
            props[own] = value;
          // Any other event is a plain browser one, heard as it bubbles up.
          else if (/^on[a-z]+$/i.test(name) && typeof value === "function")
            native[name.toLowerCase()] = value;
        }
      }
      for (const name of spec.nodes) {
        const value = props[name];
        if (value === undefined) continue;
        props[name] = Array.isArray(value)
          ? value.map((entry, i) => node(name + "." + i, entry))
          : node(name, value);
      }
      for (const [name, keys] of Object.entries(spec.lists)) {
        if (!Array.isArray(props[name])) continue;
        props[name] = props[name].map((entry, i) => {
          if (keys === true) return node(name + "." + i, entry);
          const copy = { ...entry };
          for (const key of keys)
            if (copy[key] !== undefined)
              copy[key] = node([name, i, key].join("."), copy[key]);
          originals.set(copy, entry);
          return copy;
        });
      }
      if (spec.model && model) {
        const [prop, event] = spec.model;
        const listener = props[event];
        if (model.value !== undefined) {
          // A component that only takes a starting value begins again when
          // the value is changed from outside.
          if (
            prop === "initial" &&
            known !== undefined &&
            model.value !== known
          )
            turn++;
          known = model.value;
          props[prop] = model.value;
        }
        props[event] = (value, ...rest) => {
          known = value;
          model.set(value);
          listener?.(value, ...rest);
        };
      }
      render(h(component, { ...props, key: turn }), host);
      const root = host.firstElementChild;
      for (const name of applied)
        if (!(name in extra)) root?.removeAttribute(name);
      for (const name of heard) if (!(name in native)) host[name] = null;
      heard = Object.keys(native);
      Object.assign(host, native);
      applied = Object.keys(extra);
      for (const name of applied)
        if (extra[name] === null || extra[name] === false)
          root?.removeAttribute(name);
        else root?.setAttribute(name, String(extra[name]));
    },
    destroy: () => render(null, host),
  };
}
