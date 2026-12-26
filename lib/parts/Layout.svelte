<!-- The layout pieces. The framework-free core checks every value and works
     out the element, class, attributes and CSS variables. -->
<script>
  import { layoutParts } from "../layout-core.js";
  import { motionProps } from "../motion.js";
  import { passed, styleText } from "../parts/attributes.js";

  let { piece, given } = $props();
  const parts = $derived(layoutParts(piece, given));
  // The same entrance, speed, sound and theme props as every other component.
  const common = $derived(
    motionProps(
      parts.base,
      {
        enter: given.enter,
        speed: given.speed,
        sound: given.sound,
        soundVolume: given.soundVolume,
        material: given.material,
        colorMode: given.colorMode,
      },
      parts.vars,
    ),
  );
  // An id, a title, data-*, aria-* and events belong to the element itself.
  const own = $derived(
    Object.fromEntries(
      Object.entries(given).filter(
        ([name, value]) =>
          passed.test(name) ||
          (/^on[a-z]+$/.test(name) && typeof value === "function"),
      ),
    ),
  );
  // The sound, and the caller's own.
  const click = $derived(
    common.onClickCapture || given.onclickcapture
      ? (event) => {
          common.onClickCapture?.(event);
          given.onclickcapture?.(event);
        }
      : undefined,
  );
  const style = $derived(
    [common.style, given.style].map(styleText).filter(Boolean).join("; "),
  );
</script>

<svelte:element
  this={parts.tag}
  {...own}
  class={[parts.base, given.class]}
  style={style || undefined}
  aria-label={given.label || given["aria-label"] || undefined}
  data-enter={common["data-enter"]}
  data-cap-material={common["data-cap-material"]}
  data-cap-mode={common["data-cap-mode"]}
  onclickcapture={click}
  {...parts.attrs}
>
  {@render given.children?.()}
</svelte:element>
