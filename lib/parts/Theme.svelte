<!-- Puts everything inside it in a theme. -->
<script>
  import { capTheme } from "../svelte.js";

  let { theme, mode, material, children, ...rest } = $props();
  let node;
  let handle;

  $effect(() => {
    handle = capTheme(node);
    return () => handle.destroy();
  });
  $effect(() => handle.update({ theme, mode, material }));
</script>

<div bind:this={node} {...rest}>{@render children?.()}</div>
