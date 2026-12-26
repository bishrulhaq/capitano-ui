<!-- The layout pieces. The framework-free core checks every value and works
     out the element, class, attributes and CSS variables. -->
<script>
  import { layoutParts } from "../layout-core.js";

  let { piece, given } = $props();
  const parts = $derived(layoutParts(piece, given));
  const style = $derived(
    Object.entries(parts.vars)
      .filter(([, value]) => value !== undefined)
      .map(([name, value]) => name + ": " + value)
      .join("; "),
  );
</script>

<svelte:element
  this={parts.tag}
  id={given.id}
  class={[parts.base, given.class]}
  style={style || undefined}
  aria-label={given.label || undefined}
  {...parts.attrs}>{@render given.children?.()}</svelte:element
>
