<script setup>
import { ref, onMounted } from "vue";
import { capTheme } from "capitano-ui/svelte";
import {
  AsciiRain,
  ParticleWave,
  VoiceDots,
  Stack,
  Grid,
  Box,
  DotReadout,
  DotArea,
  DotBars,
  DotGauge,
  DotRadial,
  Shipmate,
} from "capitano-ui/vue";
import LocalKnot from "../components/capitano/ascii-knot.vue";
import LocalOrb from "../components/capitano/dot-orb.vue";
const paused = ref(false);
const listening = ref(true);
const mateState = ref("idle");
window.__mate = (v) => {
  mateState.value = v;
};
const bars = ref([20, 30, 40]);
window.__bars = (v) => {
  bars.value = v;
};
const evilTitle = "<img src=x onerror=alert(1)>";
const evilLevels = [
  { min: 0, color: "red;background:url(https://evil.example/x)" },
];
const collapse = ref(480);
const gap = ref("m");
window.__lay = (c, g) => {
  collapse.value = c;
  gap.value = g;
};
const speed = ref(1);
const show = ref(true);
window.__canvas = (s, on) => {
  speed.value = s;
  show.value = on;
};
const mode = ref("dark");
const material = ref("glass");
window.__set = (m, t) => {
  mode.value = m;
  material.value = t;
};
const bad = ref('x"] { } body{');
window.__bad = (v) => {
  bad.value = v;
};
const act = ref(null);
onMounted(() => {
  const r = capTheme(act.value, {
    theme: "rose",
    mode: "light",
    material: "solid",
  });
  window.__action = r;
});
</script>
<template>
  <CapTheme theme="midnight" :mode="mode" :material="material" id="vue-theme">
    <div class="cap-surface" id="v1">vue</div>
  </CapTheme>
  <CapTheme :theme="bad" id="vue-bad"
    ><div class="cap-surface">bad</div></CapTheme
  >
  <div ref="act" id="svelte-like">
    <div class="cap-surface" id="s1">action</div>
  </div>
  <div style="width: 300px">
    <AsciiRain
      v-if="show"
      id="pkg-ink"
      v-model:paused="paused"
      :speed="speed"
      color="#ff0000"
    />
    <ParticleWave v-if="show" id="pkg-field" color="#00ff00" />
    <LocalKnot id="cli-ink" />
    <LocalOrb id="cli-field" />
    <output id="paused">{{ paused }}</output>
  </div>
  <div style="width: 320px">
    <VoiceDots
      id="voice"
      v-model:listening="listening"
      color="red;background:url(https://evil.example/x)"
    />
    <output id="listening">{{ listening }}</output>
  </div>
  <div style="width: 400px">
    <Shipmate
      id="mate"
      look="matrix"
      shape="helm"
      :state="mateState"
      :badge="3"
      :size="80"
      label="Scout"
      follow
    />
    <Shipmate
      id="mate-two"
      look="holo"
      color="red;background:url(https://evil.example/x)"
      label="<img src=x onerror=alert(1)>"
    />
    <Shipmate id="mate-still" paused />
  </div>
  <div style="width: 400px">
    <DotBars
      id="dot-bars"
      :data="bars"
      :rows="10"
      :min="15"
      :max="40"
      :target="null"
      color="#00ff00"
      tone="light"
    />
    <DotArea
      id="dot-area"
      :title="evilTitle"
      :data="[1, 2, 3]"
      :levels="evilLevels"
      color="red;background:url(https://evil.example/x)"
    />
    <DotGauge id="dot-gauge" :value="50" />
    <DotRadial id="dot-radial" />
    <DotReadout id="dot-read" value="42" />
  </div>
  <div style="width: 600px">
    <Stack
      id="lay-stack"
      as="script"
      label="Tools"
      :gap="gap"
      :collapse="collapse"
    >
      <Box id="lay-box" surface pad="l" :max-width="1e9">one</Box>
      <Box surface>two</Box>
    </Stack>
    <Grid id="lay-grid" gap="s" :min="100" :columns="3"
      ><i>a</i><i>b</i><i>c</i><i>d</i></Grid
    >
    <CapText id="lay-text" as="h2" size="xl" tone="muted" :clamp="2"
      >Title</CapText
    >
    <CapDivider id="lay-rule" />
  </div>
</template>
