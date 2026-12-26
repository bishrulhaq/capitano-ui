// Wraps one React component as a Vue component. Content comes in through
// slots, callbacks through events, and v-model works where there is a value.
import {
  Comment,
  defineComponent,
  Fragment,
  getCurrentInstance,
  h,
  onBeforeUnmount,
  onMounted,
  onUpdated,
  ref,
  shallowRef,
  Teleport,
  Text,
  toRaw,
  watchEffect,
} from "vue";
import { mountPart } from "./bridge.js";

const contents = { display: "contents" };
// Content in a prop has to be text or a component, and a component has a
// function in it. Vue's own elements are plain objects that data from a server
// could imitate, so those are only taken from slots.
const isComponent = (value) =>
  typeof value === "function" ||
  (!!value &&
    typeof value === "object" &&
    [value.setup, value.render].some((part) => typeof part === "function"));

// The pieces of a slot, without the wrappers that v-for and v-if leave.
const flat = (nodes) =>
  nodes.flatMap((node) =>
    node.type === Comment
      ? []
      : node.type === Fragment && Array.isArray(node.children)
        ? flat(node.children)
        : [node],
  );

// Marks what a slot holds, so the bridge can tell it from a plain value.
class Filled {
  constructor(draw, key) {
    this.draw = draw;
    // The key of the element in the slot, so it is known when it moves.
    this.key = key;
  }
}

export function vuePart(name, component, spec) {
  const any = { type: null, default: undefined };
  // Typed, so a bare attribute such as <Button loading> means true. With no
  // attribute at all the component keeps its own default.
  const flag = {
    type: [Boolean, String, Number, Object, Array, Function],
    default: undefined,
  };
  return defineComponent({
    name,
    inheritAttrs: false,
    props: {
      ...Object.fromEntries(
        spec.props.map((key) => [key, spec.flags.includes(key) ? flag : any]),
      ),
      ...(spec.model && { modelValue: any }),
    },
    setup(props, { attrs, slots }) {
      // Marks the root for the scoped styles of whoever uses this.
      const { scopeId } = getCurrentInstance().vnode;
      const host = ref(null);
      const spots = shallowRef([]);
      const tick = ref(0);
      let part;
      let filled = {};

      // Runs while Vue renders, so what a slot reads is tracked.
      const readSlots = () => {
        const next = {};
        for (const name of spec.nodes) {
          const slot = slots[name === "children" ? "default" : name];
          if (!slot) continue;
          const nodes = flat(slot());
          if (!nodes.length) continue;
          if (nodes.every((node) => node.type === Text))
            next[name] = nodes
              .map((node) => node.children)
              .join("")
              .trim();
          else if (spec.many.includes(name))
            next[name] = nodes.map(
              ({ key }, i) => new Filled(() => flat(slot())[i], key),
            );
          else next[name] = new Filled(() => slot());
        }
        filled = next;
      };
      const draw = (id) => {
        const value = part?.content().get(id);
        if (value instanceof Filled) return value.draw();
        const raw = toRaw(value);
        return raw ? h(raw) : undefined;
      };
      const sync = () => {
        void tick.value;
        const given = { ...attrs, ...(scopeId && { [scopeId]: "" }) };
        for (const key of spec.props) given[key] = props[key];
        // Two listeners for one event arrive as a list.
        for (const [key, value] of Object.entries(given))
          if (/^on[A-Z]/.test(key) && Array.isArray(value))
            given[key] = (...all) => value.forEach((each) => each(...all));
        const change = attrs["onUpdate:modelValue"];
        const before = part.content();
        part.update(
          { ...given, ...filled },
          spec.model && {
            value: props.modelValue,
            set: (value) => [change].flat().forEach((each) => each?.(value)),
          },
        );
        // Content handed over in a prop, such as an icon in a list.
        for (const [id, value] of part.content())
          if (!(value instanceof Filled) && before.get(id) !== value) {
            spots.value = [...spots.value];
            break;
          }
      };
      let stop;
      onMounted(() => {
        part = mountPart(host.value, component, spec, {
          isContent: (value) =>
            value instanceof Filled || isComponent(toRaw(value)),
          onSpots: (next) => (spots.value = next),
        });
        stop = watchEffect(sync, { flush: "post" });
      });
      // Attributes and slots are not tracked by themselves, so every new
      // render of this component passes them on. That settles by itself: it
      // renders again only when the spots or their content changed.
      onUpdated(() => tick.value++);
      onBeforeUnmount(() => {
        stop?.();
        part?.destroy();
      });
      return () => {
        readSlots();
        return h("div", { style: contents }, [
          h("div", { ref: host, style: contents }),
          ...spots.value.map((spot) =>
            h(Teleport, { to: spot.el, key: spot.key }, [draw(spot.id)]),
          ),
        ]);
      };
    },
  });
}
