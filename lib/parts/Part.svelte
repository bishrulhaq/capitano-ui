<!-- Runs one of the React components in Svelte. The generated components next
     to this file use it; it is not meant to be used on its own. -->
<script>
  import Spot from "./Spot.svelte";
  import { mountPart } from "../parts/bridge.js";

  let { component, spec, given, value, set } = $props();
  let host;
  let part;
  let spots = $state.raw([]);
  let content = $state.raw(new Map());

  $effect(() => {
    part = mountPart(host, component, spec, {
      // In a prop that holds content, a function is always a snippet.
      isContent: (entry) => typeof entry === "function",
      onSpots: (next) => (spots = next),
    });
    return () => part.destroy();
  });
  $effect(() => {
    part.update(
      { ...given },
      spec.model && { value, set },
    );
    content = part.content();
  });
</script>

<div bind:this={host} style="display: contents"></div>
{#each spots as spot (spot.key)}
  <Spot el={spot.el} content={content.get(spot.id)} />
{/each}
