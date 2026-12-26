<script>
  // Drawn on the server first, then taken over in the browser.
  import { Button, Checkbox, Stack } from "capitano-ui/svelte";
  let count = $state(0);
  let ticked = $state(true);
</script>

<Stack id="served" gap="m">
  <p id="before">Text</p>
  <Button id="count" onclick={() => count++}><b>Count {count}</b></Button>
  <Checkbox bind:checked={ticked} label="Agree" />
</Stack>
