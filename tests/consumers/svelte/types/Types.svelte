<script lang="ts">
  // Only type-checked, never run. The lines after ts-expect-error have to be
  // mistakes: the check fails when the types stop noticing them.
  import type { ComponentProps } from "svelte";
  import {
    AsciiKnot,
    Button,
    CapIcon,
    Checkbox,
    DropMenu,
    Modal,
    SelectMenu,
    Stack,
    TextField,
    Theme,
    WaveSlider,
    capTheme,
  } from "capitano-ui/svelte";

  let text = $state("a");
  let ticked = $state(false);
  let level = $state(1);

  // @ts-expect-error a text field holds text
  export const field: ComponentProps<typeof TextField> = { value: { a: 1 } };
  // @ts-expect-error there is no such icon
  export const icon: ComponentProps<typeof CapIcon> = { name: "no-such-icon" };
  // @ts-expect-error there is no such variant
  export const button: ComponentProps<typeof Button> = { variant: "nope" };
  export const menu: ComponentProps<typeof DropMenu> = {
    // @ts-expect-error the item is not a number
    onSelect: (item) => item.toFixed(),
  };
</script>

{#snippet drawn()}i{/snippet}

<Theme theme="midnight" mode="dark">
  <Button
    id="a"
    class={["x", { y: true }]}
    style="color: red"
    variant="solid"
    data-kind="x"
    aria-label="b"
    onclick={() => {}}
  >
    {#snippet icon()}i{/snippet}
    Go
  </Button>
  <TextField bind:value={text} label="Name" />
  <Checkbox bind:checked={ticked} label="Agree" />
  <WaveSlider bind:value={level} />
  <SelectMenu bind:value={text} options={[{ value: "a", label: "A" }]} />
  <DropMenu
    items={[{ label: "a", icon: drawn }]}
    onSelect={(item, i) => item.label + i.toFixed()}
  />
  <Modal title="Sure?" onConfirm={(value) => value.trim()}>Body</Modal>
  <CapIcon name="network" />
  <Stack gap="m" enter="fade" title="t" onclick={() => {}}><AsciiKnot /></Stack>
  <Button title="b" role="link" tabindex={0} hidden lang="en">Go</Button>
  <div use:capTheme={{ theme: "rose" }}></div>
</Theme>
