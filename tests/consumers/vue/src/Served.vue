<script setup>
// Drawn on the server first, then taken over in the browser.
import { ref } from "vue";
import { Button, Checkbox, Stack } from "capitano-ui/vue";
const count = ref(0);
const ticked = ref(true);
</script>
<template>
  <Stack id="served" gap="m">
    <p id="before">Text</p>
    <Button id="count" @click="count++"
      ><b>Count {{ count }}</b></Button
    >
    <Checkbox v-model="ticked" label="Agree" />
  </Stack>
</template>
