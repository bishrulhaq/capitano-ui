<!-- Draws a snippet inside an element that belongs to the component. -->
<script>
  let { el, content } = $props();
  let node;

  $effect(() => {
    el.append(node);
    // It no longer sits where Svelte would clean it up, so it goes by hand.
    // eslint-disable-next-line svelte/no-dom-manipulating
    return () => node.remove();
  });
</script>

<cap-spot bind:this={node} style="display: contents">
  {@render content?.()}
</cap-spot>
