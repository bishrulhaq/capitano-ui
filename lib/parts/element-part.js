// Wraps one React component as a custom element, so it works in plain HTML and
// with any server language or framework. Attributes become props, what is
// between the tags becomes content, and callbacks become events.
//
// The component is drawn in the page itself and not in a shadow root: the same
// style sheet, form fields, password managers and labels work as anywhere.
import { mountPart } from "./bridge.js";

const view = "cap-view";
const spot = "cap-spot";

const kebab = (name) =>
  name.replace(/[A-Z]/g, (letter) => "-" + letter.toLowerCase());

// Attributes of the tag that belong on the element of the component. The rest,
// such as id and data-*, stay on the tag only, so nothing is there twice.
const shared = /^(class|style|tabindex|aria-[\w-]+)$/;

/**
 * The value of an attribute as the prop wants it. kinds is made of letters:
 * b true or false, n number, s text, l list of texts, a any other list, j
 * anything else in JSON.
 */
export function readAttribute(text, kinds, name = "") {
  if (text === null) return undefined;
  if (kinds.includes("b")) {
    if (text === "" || text === "true") return true;
    if (text === "false") return false;
  }
  if (kinds.includes("n") && text.trim() !== "" && isFinite(text))
    return Number(text);
  if (/[laj]/.test(kinds) && /^\s*[[{]/.test(text)) {
    try {
      const value = JSON.parse(text);
      // Some servers write a list with gaps in it as an object.
      if (kinds.includes("j") || Array.isArray(value)) return value;
    } catch {
      // Said below.
    }
    // It can come from a server, so it must not take the page down.
    console.warn("Capitano: ignored bad JSON in " + name);
    return undefined;
  }
  if (kinds.includes("l"))
    return text
      .split(",")
      .map((part) => part.trim())
      .filter(Boolean);
  // A name such as checked="checked" is how HTML used to write true.
  if (kinds === "b") return true;
  return kinds.includes("s") ? text : undefined;
}

// Content between the tags. The nodes themselves are moved into the component,
// so their listeners and whatever else holds on to them keep working.
class Filled {
  constructor(nodes, key) {
    this.nodes = nodes;
    this.key = key;
  }
}

// Nodes of an earlier drawing that came back as markup, from a clone or a page
// history that stores HTML. Copies that the component made are left behind.
const salvage = (old) =>
  [...old.querySelectorAll(spot)]
    .filter(
      (el) =>
        !el.hasAttribute("data-copy") &&
        el.parentElement.closest(spot) === null,
    )
    .flatMap((el) => [...el.childNodes]);

// Tags that show something with nothing between them.
const picture = /^(img|canvas|video)$|-/;

const solid = (node) =>
  node.nodeType === 1 || (node.nodeType === 3 && node.data.trim() !== "");

// Looked up without reading it, as a getter such as title needs a real element.
function isMethod(name) {
  for (
    let from = HTMLElement.prototype;
    from;
    from = Object.getPrototypeOf(from)
  ) {
    const found = Object.getOwnPropertyDescriptor(from, name);
    if (found) return typeof found.value === "function";
  }
  return false;
}

let sheet;
// The tag itself has no box, so the component sits in the layout of the page.
// A sheet and not a style attribute, which a page patcher would take away.
function unbox(tag) {
  sheet ??= new CSSStyleSheet();
  if (!document.adoptedStyleSheets.includes(sheet))
    document.adoptedStyleSheets = [...document.adoptedStyleSheets, sheet];
  sheet.insertRule(`:where(${tag}:not([hidden])) { display: contents }`);
}

/** Registers tag for a component. spec comes from parts.mjs. */
export function capElement(tag, component, spec) {
  if (typeof customElements === "undefined" || customElements.get(tag)) return;
  const names = [...new Set([...spec.props, ...spec.nodes])].filter(
    (name) => name !== "children",
  );
  const [model, change] = spec.model ?? [];
  // A starting value is written as in HTML: value="40", or checked.
  const plain =
    model === "initial"
      ? spec.kinds.initial?.includes("b")
        ? "checked"
        : "value"
      : undefined;
  // max-length, and maxlength as HTML writes it.
  const spellings = (name) => [
    kebab(name),
    name.toLowerCase(),
    ...(plain && name === model ? [plain] : []),
  ];
  // A field in the component has the name and sends the value by itself. The
  // others hand their value to the form through the tag.
  const sends = !!model && !spec.props.includes("name");
  const holds = spec.nodes.length > 0 || Object.keys(spec.lists).length > 0;
  const isList = (name) =>
    name in spec.lists || /^[al]$/.test(spec.kinds[name]);

  class CapElement extends HTMLElement {
    static formAssociated = sends;
    static {
      for (const name of plain ? [...names, plain] : names)
        // Methods of the browser, such as animate(), stay what they are.
        if (!isMethod(name))
          Object.defineProperty(this.prototype, name, {
            configurable: true,
            enumerable: true,
            get() {
              return this.#get(name === plain ? model : name);
            },
            set(value) {
              this.#set(name === plain ? model : name, value);
            },
          });
    }
    #part;
    #view;
    #given = {};
    #nodes = [];
    #places = new Map();
    #value;
    #due = false;
    #form = sends ? this.attachInternals() : undefined;
    #watch = new MutationObserver((records) => this.#changed(records));

    constructor() {
      super();
      this.addEventListener("click", this.#press, true);
    }
    // To the page the tag is the button. So a busy or disabled one is quiet
    // here too, and tag.click() presses the button inside.
    #press = (event) => {
      const button = this.#view?.firstElementChild;
      if (!button?.matches("button, a")) return;
      if (event.target === this) {
        event.stopImmediatePropagation();
        button.click();
      } else if (
        button.matches(':disabled, [aria-disabled="true"]') &&
        button.contains(event.target)
      ) {
        event.stopImmediatePropagation();
        event.preventDefault();
      }
    };

    #get(name) {
      // An attribute that was set a moment ago counts already.
      this.#changed(this.#watch.takeRecords());
      if (name === model) return this.#part ? this.#value : this.#start();
      return name in this.#given ? this.#given[name] : this.#read(name);
    }
    #set(name, value) {
      this.#changed(this.#watch.takeRecords());
      if (name === model) this.#value = value;
      else if (value === undefined) delete this.#given[name];
      else this.#given[name] = value;
      this.#later();
    }

    connectedCallback() {
      // Props that were set before this class took over the tag are plain
      // properties of it, and hide the ones of the class.
      for (const name of plain ? [...names, plain] : names)
        if (Object.prototype.hasOwnProperty.call(this, name)) {
          const early = this[name];
          delete this[name];
          this[name] = early;
        }
      if (this.#part) return;
      if (model) this.#value = this.#start();
      this.#gather();
      this.#watch.observe(this, { childList: true, attributes: true });
      document.addEventListener("reset", this.#reset);
      this.#draw();
    }
    disconnectedCallback() {
      // Only when it is really gone, and not on its way to another place.
      queueMicrotask(() => {
        if (this.isConnected || !this.#part) return;
        document.removeEventListener("reset", this.#reset);
        this.#watch.disconnect();
        this.#part.destroy();
        this.#part = undefined;
        this.#view.remove();
        this.#view = undefined;
        this.append(...this.#nodes);
        this.#nodes = [];
      });
    }
    #start() {
      return this.#value === undefined ? this.#read(model) : this.#value;
    }
    #changed(records) {
      if (!records.length || !this.#part) return;
      if (records.some(({ type }) => type === "childList")) this.#gather();
      // A new starting value in the markup is a new value.
      if (
        model &&
        records.some(({ attributeName }) =>
          spellings(model).includes(attributeName),
        )
      )
        this.#value = this.#read(model);
      this.#later();
    }

    // Waits for the rest of the changes of this moment.
    #later() {
      if (this.#due || !this.#part) return;
      this.#due = true;
      queueMicrotask(() => {
        this.#due = false;
        if (this.#part) this.#draw();
      });
    }
    #read(name) {
      const attribute = spellings(name).find((one) => this.hasAttribute(one));
      return attribute === undefined
        ? undefined
        : readAttribute(
            this.getAttribute(attribute),
            spec.kinds[name] ?? "s",
            tag + " " + attribute,
          );
    }
    #reset = (event) => {
      if (!model || event.target !== (this.#form?.form ?? this.closest("form")))
        return;
      // After the browser has put its own fields back.
      setTimeout(() => {
        if (event.defaultPrevented) return;
        this.#value = this.#read(model);
        this.#later();
      });
    };

    // Takes in what was put between the tags. When the drawing itself is gone,
    // someone wrote new markup, and that replaces the old content.
    #gather() {
      const fresh = [];
      for (const node of [...this.childNodes]) {
        if (node === this.#view) continue;
        if (node.localName === view) {
          fresh.push(...salvage(node));
          node.remove();
        } else if (node.nodeType !== 8) {
          fresh.push(node);
          node.remove();
        }
      }
      if (this.#view && this.#view.parentNode !== this) {
        this.#nodes = [];
        this.append(this.#view);
      }
      this.#nodes.push(...fresh);
      // What is added here is no news.
      this.#watch.takeRecords();
    }

    // slot="icon" is the content of that prop, and slot="items" adds an entry
    // to that list, with its data-* attributes as the texts of the entry.
    #content() {
      const props = {};
      const rest = [];
      for (const node of this.#nodes) {
        const slot = node.nodeType === 1 && node.getAttribute("slot");
        const keys = slot && spec.lists[slot];
        if (keys) {
          const own = new Filled([node], node);
          const texts = Object.fromEntries(
            Object.entries(node.dataset).map(([key, text]) => [
              key,
              text === "" || text === "true" ? true : text,
            ]),
          );
          (props[slot] ??= []).push(
            keys === true
              ? own
              : {
                  ...texts,
                  key: node,
                  ...(keys !== "*" &&
                    (node.hasChildNodes() || picture.test(node.localName)) && {
                      [keys[0]]: own,
                    }),
                },
          );
        } else if (slot && slot !== "children" && spec.nodes.includes(slot))
          (props[slot] ??= new Filled([], slot)).nodes.push(node);
        else rest.push(node);
      }
      if (spec.nodes.includes("children") && rest.some(solid))
        props.children = spec.many.includes("children")
          ? rest.filter(solid).map((node) => new Filled([node], node))
          : new Filled(rest, "children");
      return props;
    }

    #draw() {
      if (!this.#view) {
        this.#view = document.createElement(view);
        this.#view.style.display = "contents";
        // Or the browser shows the title as a tip over the whole component.
        if (spec.props.includes("title")) this.#view.title = "";
        this.append(this.#view);
        this.#watch.takeRecords();
      }
      this.#part ??= mountPart(this.#view, component, spec, {
        isContent: (value) => value instanceof Filled || value instanceof Node,
        onSpots: (spots) => this.#fill(spots),
      });
      const given = {};
      for (const { name, value } of this.attributes)
        if (shared.test(name)) given[name] = value;
      for (const name of names) {
        const value =
          name in this.#given ? this.#given[name] : this.#read(name);
        // Data that is not there yet is often null.
        if (value !== undefined && (!isList(name) || Array.isArray(value)))
          given[name] = value;
      }
      if (holds) Object.assign(given, this.#content());
      // Nothing to show before the list is there. It can be set later.
      if (spec.needs.some((name) => !given[name])) return;
      for (const name of spec.events)
        given[name] = (...all) => this.#tell(name, all);
      this.#part.update(
        given,
        model && {
          value: this.#value,
          set: (value) => {
            this.#value = value;
            this.#later();
          },
        },
      );
      this.#fill([...this.#places.values()]);
      this.#send();
    }
    // The spots of the component, each with the nodes that belong in it.
    #fill(spots) {
      this.#places = new Map(spots.map((one) => [one.key, one]));
      if (!this.#part) return;
      const content = this.#part.content();
      const used = new Set();
      for (const { id, el } of spots) {
        const value = content.get(id);
        const nodes = value instanceof Filled ? value.nodes : [value];
        // A component can draw one thing twice, as Marquee does. A node is in
        // one place only, so the others get a copy.
        const copy = used.has(value);
        used.add(value);
        el.toggleAttribute("data-copy", copy);
        const wanted = nodes.filter(Boolean);
        if (copy) {
          el.replaceChildren(
            ...wanted.map((node) => {
              const twin = node.cloneNode(true);
              for (const one of [
                twin,
                ...(twin.querySelectorAll?.("[id]") ?? []),
              ])
                one.removeAttribute?.("id");
              return twin;
            }),
          );
        } else if (
          wanted.length !== el.childNodes.length ||
          wanted.some((node, i) => node !== el.childNodes[i])
        )
          el.replaceChildren(...wanted);
      }
    }
    #tell(name, all) {
      // The form and el.value are up to date before anyone hears of it.
      if (name === change) {
        this.#value = all[0];
        this.#send();
      }
      this.dispatchEvent(
        new CustomEvent("cap-" + kebab(name.slice(2)).slice(1), {
          bubbles: true,
          detail: all.length > 1 ? all : all[0],
        }),
      );
    }
    #send() {
      if (!this.#form) return;
      const value = this.#value;
      this.#form.setFormValue(
        typeof value === "boolean"
          ? value
            ? (this.getAttribute("value") ?? "on")
            : null
          : value === undefined || value === null
            ? null
            : String(value),
      );
    }
  }
  unbox(tag);
  customElements.define(tag, CapElement);
}
