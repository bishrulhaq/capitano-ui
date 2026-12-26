<script setup>
// Attributes, events, styles and lists: what a page does with a component
// besides its props.
import { computed, defineComponent, h, reactive, ref, shallowRef } from "vue";
import {
  Accordion,
  Box,
  Button,
  Checkbox,
  TextField,
  WaveSlider,
} from "capitano-ui/vue";

const say = (what) => window.capLog.push(what);
const word = ref();
const hidden = ref(false);
const wide = ref("width: 90px !important");
const picture =
  "background-image: url(\"data:image/svg+xml;utf8,<svg fill='rgb(0,0,0)' style='a:b;c:d'/>\"); color: rgb(7, 8, 9)";
const ten = ref(20);
const tens = computed({
  get: () => ten.value,
  set: (value) => (ten.value = Math.ceil(value / 10) * 10),
});
const Counter = defineComponent(() => {
  const count = ref(0);
  return () =>
    h(
      "button",
      { type: "button", class: "counter", onClick: () => count.value++ },
      String(count.value),
    );
});
const rows = reactive([
  { title: "One", body: shallowRef(Counter).value },
  { title: "Two", body: shallowRef(Counter).value },
]);
window.capMore = (v) => {
  if ("word" in v) word.value = v.word;
  if ("wide" in v) wide.value = v.wide;
  if ("hidden" in v) hidden.value = v.hidden;
  if ("drop" in v) rows.shift();
};
</script>

<template>
  <Button
    id="extra"
    title="Tip"
    lang="de"
    draggable="true"
    :hidden="hidden"
    :aria-expanded="false"
    :data-on="false"
    style="
      background: var(--none, rgb(1, 2, 3));
      color: rgb(4, 5, 6) !important;
    "
    @focus="say('focus')"
    @mousedown.capture="say('down')"
    @click.once="say('once')"
    >Extra</Button
  >
  <Button id="wide" :style="wide">Wide</Button>
  <Button id="picture" :style="picture">Picture</Button>
  <Checkbox
    id="first"
    label="First"
    @change.once="(on) => say('first ' + on)"
    @change="(on) => say('each ' + on)"
  />
  <TextField id="word" v-model="word" label="Word" />
  <output id="word-value">{{ word }}</output>
  <WaveSlider id="tens" v-model="tens" />
  <output id="tens-value">{{ ten }}</output>
  <Accordion id="kept" :items="rows" />
  <Box
    id="lay"
    :style="{ marginTop: '5px', borderRadius: '8px' }"
    data-kind="x"
    role="list"
    title="T"
    enter="fade"
    material="glass"
    :speed="2"
    :max-width="300"
    @click.capture="say('caught')"
    @click="say('lay')"
    ><i>a</i></Box
  >
</template>
