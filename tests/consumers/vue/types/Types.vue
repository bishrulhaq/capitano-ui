<script setup lang="ts">
// Only type-checked, never run. The lines after vue-expect-error have to be
// mistakes: the check fails when the types stop noticing them.
import { ref } from "vue";
import {
  AsciiKnot,
  Box,
  Button,
  CapIcon,
  CapTheme,
  Checkbox,
  DropMenu,
  Modal,
  SelectMenu,
  Stack,
  TextField,
  WaveSlider,
} from "capitano-ui/vue";

const text = ref("a");
const ticked = ref(false);
const level = ref(1);
const wrong = ref({ a: 1 });
const Icon = () => "i";
</script>

<template>
  <CapTheme theme="midnight" mode="dark">
    <Button
      id="a"
      class="x"
      :style="{ color: 'red' }"
      variant="solid"
      data-kind="x"
      aria-label="b"
      @click="() => {}"
    >
      <template #icon>i</template>
      Go
    </Button>
    <TextField v-model="text" label="Name" />
    <Checkbox v-model="ticked" label="Agree" />
    <WaveSlider v-model="level" />
    <SelectMenu v-model="text" :options="[{ value: 'a', label: 'A' }]" />
    <DropMenu
      :items="[{ label: 'a', icon: Icon }]"
      @select="(item, i) => item.label + i.toFixed()"
    />
    <Modal title="Sure?" @confirm="(value) => value.trim()">Body</Modal>
    <CapIcon name="network" />
    <Stack gap="m" enter="fade" color-mode="light"><AsciiKnot /></Stack>
    <Button title="b" role="link" :tabindex="0" hidden lang="en">Go</Button>
    <Box material="glass" />
  </CapTheme>

  <!-- @vue-expect-error a text field holds text -->
  <TextField v-model="wrong" label="Name" />
  <!-- @vue-expect-error there is no such icon -->
  <CapIcon name="no-such-icon" />
  <!-- @vue-expect-error there is no such material -->
  <Box material="nope" />
  <!-- @vue-expect-error there is no such variant -->
  <Button variant="nope">Go</Button>
  <!-- @vue-expect-error the item is not a number -->
  <DropMenu :items="[]" @select="(item) => item.toFixed()" />
</template>
