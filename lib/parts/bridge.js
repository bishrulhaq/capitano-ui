// Runs one React component inside another framework. The Vue and Svelte
// adapters both use this, and neither framework appears in here.
//
// A component is described by a spec, which parts.mjs writes from its types:
//   nodes   props that hold content, such as children or icon
//   lists   props that are lists with content in them: { items: ["icon"] },
//           { items: true } when every entry is content itself, or
//           { rows: "*" } when every value of an entry is
//   events  callback props
//   model   [prop, event] for two-way binding
import {
  createElement as h,
  render,
  useLayoutEffect,
  useRef,
} from "./runtime.js";
import { declarations, passed } from "./attributes.js";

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

const important = /\s*!important\s*$/i;

// A style attribute as text, or an object with either spelling of the names.
// Text is taken apart by hand, as the browser drops a shorthand such as
// "background" when there is a var() in it.
function styleObject(style) {
  if (typeof style === "string")
    return Object.fromEntries(
      declarations(style.replace(/\/\*[^]*?\*\//g, ""))
        .map((part) => [part.indexOf(":"), part])
        .filter(([at]) => at > 0)
        .map(([at, part]) => {
          const name = part.slice(0, at).trim();
          return [
            camel(name.startsWith("--") ? name : name.toLowerCase()),
            part.slice(at + 1).trim(),
          ];
        }),
    );
  if (!style || typeof style !== "object") return undefined;
  return Object.fromEntries(
    Object.entries(style).map(([name, value]) => [camel(name), value]),
  );
}
const dashed = (name) =>
  name.startsWith("--")
    ? name
    : name.replace(/[A-Z]/g, (letter) => "-" + letter.toLowerCase());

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

// true and false are words in these. In the others false means not there.
const spelled = /^(aria-|data-|draggable$|spellcheck$)/i;
const attribute = (name, value) =>
  value === null || (value === false && !spelled.test(name))
    ? null
    : value === true && !spelled.test(name)
      ? ""
      : String(value);

// These do not travel up to the element around the component, so they are
// heard on the way down.
const still =
  /^(focus|blur|scroll|scrollend|toggle|beforetoggle|close|cancel|invalid|load|error|play|pause|ended)$/;
// "onFocus" or "onfocus", with what Vue and Svelte add for .once or .capture.
function readEvent(name) {
  const options = {};
  let type = name.slice(2);
  for (
    let end;
    (end = /(Once|Passive|(?<!Pointer)Capture)$/.exec(type)?.[0]);
    type = type.slice(0, -end.length)
  )
    options[end.toLowerCase()] = true;
  type = type.toLowerCase();
  if (/(?<!pointer)capture$/.test(type)) {
    options.capture = true;
    type = type.slice(0, -7);
  }
  if (still.test(type)) options.capture = true;
  return [type, options];
}

// Entries of a list are the same one when they are the same object, or carry
// the same key.
const alike = (a, b) =>
  a === b || (a?.key !== undefined && a?.key !== null && a.key === b?.key);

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
  let handed;
  let content = new Map();
  let applied = [];
  let forced = [];
  let lists = new Map();
  const heard = new Map();
  // Events of the component that were asked for once, and have been.
  const spent = new Set();
  // Items are copied to put content in them. Callbacks get the caller's own.
  const originals = new WeakMap();
  const original = (value) =>
    (value && typeof value === "object" && originals.get(value)) || value;

  // The key says which content it is and not where, so that content keeps its
  // state when the component moves it to another element.
  const tell = (next) => {
    const seen = new Map();
    spots = next.map(({ id, el }) => {
      const nth = (seen.get(id) ?? 0) + 1;
      seen.set(id, nth);
      return { key: id + "#" + nth, id, el };
    });
    onSpots(spots);
  };
  const place = (id, el) => {
    tell([...spots, { id, el }]);
    return () => tell(spots.filter((other) => other.el !== el));
  };
  // A name for every entry of a list, which it keeps when others come and go.
  // New objects with the same place are taken for the old ones: a list that is
  // written in a template is made again on every render.
  const names = (list, entries, next) => {
    const old = lists.get(list) ?? [];
    const free = new Set(old);
    const take = (found) =>
      found && free.delete(found) ? found.id : undefined;
    const ids = entries.map((entry) =>
      entry && typeof entry !== "string" && typeof entry !== "number"
        ? take([...free].find((one) => alike(one.entry, entry)))
        : undefined,
    );
    const named = entries.map((entry, i) => ({
      entry,
      id: ids[i] ?? take(old[i]) ?? list + "." + ++count,
    }));
    next.set(list, named);
    return named.map(({ id }) => id);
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
      const seen = new Map();
      for (const [name, value] of Object.entries(given)) {
        if (value === undefined || name.startsWith("$$")) continue;
        if (name === "class" || name === "className")
          props.className = className(value);
        else if (name === "style") props.style = styleObject(value);
        else if (passed.test(name) && !spec.props.includes(name))
          extra[name] = value;
        else {
          // Svelte writes onclick where React writes onClick.
          // Vue adds Once to the name for .once.
          const once = /^on[A-Z].*Once$/.test(name);
          const plainName = (once ? name.slice(0, -4) : name).toLowerCase();
          const event = spec.events.find(
            (own) => own.toLowerCase() === plainName,
          );
          const own = event ?? camel(name);
          if (event) {
            const other = props[own];
            props[own] = (...all) => {
              other?.(...all);
              if (once && spent.has(own)) return;
              if (once) spent.add(own);
              return value?.(...all.map(original));
            };
          } else if (spec.props.includes(own) || spec.nodes.includes(own))
            props[own] = value;
          // Any other event is a plain browser one, heard as it bubbles up.
          else if (/^on[a-z]+$/i.test(name) && typeof value === "function")
            native[name] = value;
        }
      }
      for (const name of spec.nodes) {
        const value = props[name];
        if (value === undefined) continue;
        if (Array.isArray(value)) {
          const ids = names(name, value, seen);
          props[name] = value.map((entry, i) => node(ids[i], entry));
        } else props[name] = node(name, value);
      }
      for (const [name, keys] of Object.entries(spec.lists)) {
        if (!Array.isArray(props[name])) continue;
        const ids = names(name, props[name], seen);
        props[name] = props[name].map((entry, i) => {
          if (keys === true) return node(ids[i], entry);
          // A word in a list that takes words and objects. Anything else
          // that is not an object counts as an entry with nothing in it.
          if (typeof entry === "string" || typeof entry === "number")
            return entry;
          const copy = { ...entry };
          for (const key of keys === "*" ? Object.keys(copy) : keys)
            if (copy[key] !== undefined)
              copy[key] = node(ids[i] + "." + key, copy[key]);
          originals.set(copy, entry);
          return copy;
        });
      }
      lists = seen;
      let again;
      if (spec.model && model) {
        const [prop, event] = spec.model;
        const listener = props[event];
        const { value: now } = model;
        if (now !== undefined) {
          props[prop] = now;
          // The component moved, and whoever uses it kept the old value. That
          // is no change of the prop, so it is told in two steps.
          if (
            prop === "initial" &&
            known !== undefined &&
            !Object.is(known, now) &&
            Object.is(handed, now)
          )
            again = { [prop]: known };
        }
        // Set back to nothing, so the component begins again.
        else if (handed !== undefined) turn++;
        known = handed = now;
        props[event] = (value, ...rest) => {
          known = value;
          model.set(value);
          listener?.(value, ...rest);
        };
      }
      // React has no !important in a style, so those go on afterwards.
      const urgent = {};
      for (const [name, value] of Object.entries(props.style ?? {}))
        if (important.test(value)) {
          urgent[dashed(name)] = value.replace(important, "");
          delete props.style[name];
        }
      // Before the component draws, as it may set the same one without it.
      const old = host.firstElementChild;
      for (const name of forced)
        if (!(name in urgent)) old?.style.removeProperty(name);
      forced = Object.keys(urgent);
      if (again) render(h(component, { ...props, ...again, key: turn }), host);
      render(h(component, { ...props, key: turn }), host);
      const root = host.firstElementChild;
      for (const name of forced)
        root?.style.setProperty(name, urgent[name], "important");
      for (const name of applied)
        if (!(name in extra)) root?.removeAttribute(name);
      applied = Object.keys(extra);
      for (const name of applied) {
        const value = attribute(name, extra[name]);
        if (value === null) root?.removeAttribute(name);
        else root?.setAttribute(name, value);
      }
      // One listener for as long as the event is asked for, so that .once
      // stays once. It calls the newest handler.
      for (const [name, { off }] of heard)
        if (!(name in native)) {
          off();
          heard.delete(name);
        }
      for (const [name, call] of Object.entries(native)) {
        const known = heard.get(name);
        if (known) {
          known.call = call;
          continue;
        }
        const [type, options] = readEvent(name);
        const entry = { call };
        const listener = (event) => entry.call.call(host, event);
        host.addEventListener(type, listener, options);
        entry.off = () => host.removeEventListener(type, listener, options);
        heard.set(name, entry);
      }
    },
    destroy() {
      for (const { off } of heard.values()) off();
      render(null, host);
    },
  };
}
