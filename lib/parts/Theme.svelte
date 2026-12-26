<!-- Puts everything inside it in a theme. All of it is in the markup, so a page
     from the server has its colors before any script runs. -->
<script>
  import { materials } from "../tokens.js";
  import { styleText, themeName } from "../parts/attributes.js";

  let { theme, mode, material, style, children, ...rest } = $props();
  const pick = (value, allowed) =>
    allowed.includes(value) ? value : undefined;
  const own = $derived(typeof theme?.vars === "function" ? theme : undefined);
  const light = $derived(pick(mode, ["dark", "light"]));
</script>

<div
  {...rest}
  data-cap-theme={themeName(theme)}
  data-cap-mode={light}
  data-cap-material={pick(material, materials) ??
    pick(own?.material, materials)}
  style={[own?.vars(light ?? "dark"), style]
    .map(styleText)
    .filter(Boolean)
    .join("; ") || undefined}
>
  {@render children?.()}
</div>
