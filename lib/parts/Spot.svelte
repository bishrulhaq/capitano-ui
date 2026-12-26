<!-- Draws a snippet inside an element that belongs to the component. -->
<script>
  let { el, content } = $props();
  let node;

  $effect(() => {
    el.append(node);
    return () => node.remove();
  });
</script>

<cap-spot bind:this={node} style="display: contents"
  >{@render content?.()}</cap-spot
>
