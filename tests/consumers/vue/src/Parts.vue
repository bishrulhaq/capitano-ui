<script setup>
// Every component of the package, and closer looks at slots, events, v-model.
import { h, reactive, ref } from "vue";
import * as UI from "capitano-ui/vue";
import More from "./More.vue";
import {
  Accordion,
  Badge,
  Button,
  Checkbox,
  DropMenu,
  GlassDock,
  Marquee,
  Modal,
  MorphSwitch,
  RadioGroup,
  ScrollReveal,
  SelectMenu,
  SignalCard,
  TextField,
  Tooltip,
  WaveSlider,
} from "capitano-ui/vue";

const shown = ref([]);
const fixtures = ref({});
window.capNames = Object.keys(UI);
window.capShow = (names, props) => {
  fixtures.value = props;
  shown.value = names;
};

const log = (window.capLog = []);
const count = ref(0);
const loading = ref(false);
const text = ref("one");
const ticked = ref(false);
const wave = ref(20);
const on = ref(false);
const pick = ref("b");
const here = ref(true);
const rows = reactive([
  { title: "First", body: "Plain" },
  { title: "Second", body: () => h("b", { class: "from-h" }, "Drawn") },
]);
// What a server could send in place of an icon.
const forged = JSON.parse(
  '{"__v_isVNode":true,"type":"img","props":{"src":"x","onerror":"window.capHacked=1"},"shapeFlag":1}',
);
const template = JSON.parse(
  '{"template":"<img src=x onerror=window.capHacked=1>"}',
);
const menu = [
  { label: "Copy", icon: "C" },
  { label: "Forged", icon: forged },
  { label: "Template", icon: template },
];
const dock = [
  { label: "Layers", icon: () => h("i", { class: "dock-icon" }, "L") },
  { label: "Forged", icon: forged },
];
Object.assign(window, {
  capSet: (v) => {
    if ("text" in v) text.value = v.text;
    if ("ticked" in v) ticked.value = v.ticked;
    if ("wave" in v) wave.value = v.wave;
    if ("loading" in v) loading.value = v.loading;
    if ("here" in v) here.value = v.here;
    if ("row" in v) rows.push({ title: v.row, body: "New" });
  },
  capMenuItem: (item) => item === menu[0],
});
</script>

<template>
  <div v-for="name in shown" :key="name" :data-part="name" style="width: 420px">
    <component :is="UI[name]" v-bind="fixtures[name] ?? {}" />
  </div>
  <div v-if="here" id="close" style="width: 420px">
    <Button
      id="plain"
      class="mine wide"
      :style="{ marginTop: '3px' }"
      aria-describedby="note"
      data-kind="x"
      :loading="loading"
      @click="count++"
      >Count {{ count }}</Button
    >
    <Button id="rich"
      ><template #icon><svg class="slot-icon" width="8" height="8" /></template
      ><b class="slot-body" @click="log.push('inner')"
        >Rich {{ count }}</b
      ></Button
    >
    <Button id="bare" loading>Bare</Button>
    <Badge id="hostile" color="red;background:url(https://evil.example/x)"
      >Hostile</Badge
    >
    <TextField id="field" v-model="text" label="Name"
      ><template #prefix><i class="slot-prefix">@</i></template></TextField
    >
    <output id="text">{{ text }}</output>
    <Checkbox id="check" v-model="ticked" label="Agree" /><output id="ticked">{{
      ticked
    }}</output>
    <WaveSlider id="wave" v-model="wave" /><output id="wave-value">{{
      wave
    }}</output>
    <MorphSwitch id="switch" v-model="on" label="Sound" /><output id="on">{{
      on
    }}</output>
    <Checkbox id="wrong" label="Terms" error="Needed" />
    <RadioGroup
      id="sets"
      label="Sets"
      look="pictures"
      :options="[
        { value: 'a', label: 'A', group: 'One' },
        { value: 'b', label: 'B', group: 'Two' },
      ]"
      ><b class="slot-more">More {{ count }}</b></RadioGroup
    >
    <SelectMenu
      id="select"
      v-model="pick"
      :options="[
        { value: 'a', label: 'Apple' },
        { value: 'b', label: 'Pear' },
      ]"
    />
    <Accordion id="rows" :items="rows" />
    <DropMenu
      id="menu"
      label="Actions"
      :items="menu"
      @select="(item, i) => log.push(['menu', i, item === menu[0]])"
    />
    <GlassDock id="dock" :items="dock" />
    <Marquee
      id="marquee"
      :items="['Text', () => h('b', { class: 'lap' }, 'Lap')]"
    />
    <ScrollReveal id="reveal"
      ><p v-for="n in 3" :key="n" class="block">Block {{ n }}</p></ScrollReveal
    >
    <Tooltip id="tip" content="Hint"
      ><button type="button" id="tip-target">Target</button></Tooltip
    >
    <Modal
      id="modal"
      trigger="Open it"
      title="Sure?"
      @confirm="log.push('confirm')"
      ><p class="in-modal">Body {{ count }}</p></Modal
    >
    <More />
    <SignalCard id="signal" @click="log.push('native')" />
  </div>
</template>

<style scoped>
.wide {
  padding-right: 77px !important;
}
</style>
