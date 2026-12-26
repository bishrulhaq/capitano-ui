<script>
  import {
    capTheme,
    capScene,
    capField,
    capLayout,
    capVoice,
    capDots,
    capMate,
  } from "capitano-ui/svelte";
  import GridPulse from "../components/capitano/grid-pulse.svelte";
  import ParticleWave from "../components/capitano/particle-wave.svelte";
  import { defineCapitanoElements } from "capitano-ui/element";
  import { onMount } from "svelte";
  let mode = $state("dark");
  let material = $state("glass");
  let show = $state(true);
  let name = $state("midnight");
  onMount(() => defineCapitanoElements());
  window.__set = (m, t, n) => {
    mode = m;
    material = t;
    if (n) name = n;
  };
  window.__hide = () => (show = false);
  let mateState = $state("idle");
  window.__mate = (v) => (mateState = v);
  let bars = $state([20, 30, 40]);
  window.__bars = (v) => (bars = v);
  const evilTitle = "<img src=x onerror=alert(1)>";
  const evilLevels = [
    { min: 0, color: "red;background:url(https://evil.example/x)" },
  ];
  let gap = $state("m");
  let piece = $state("stack");
  window.__lay = (p, g) => {
    piece = p;
    gap = g;
  };
  let scene = $state("donut");
  let canvases = $state(true);
  window.__scene = (s, on) => {
    scene = s;
    canvases = on;
  };
  window.__bad = () => {
    try {
      capScene(document.createElement("canvas"), { scene: "__proto__" });
      return "accepted";
    } catch (e) {
      return String(e.message);
    }
  };
</script>

{#if show}
  <div id="host" use:capTheme={{ theme: name, mode, material }}>
    <div class="cap-surface" id="s1">svelte</div>
  </div>
{/if}
<cap-theme id="el" theme="rose" mode="light" material="solid">
  <div class="cap-surface" id="s2">el</div>
</cap-theme>
<div style="width: 600px">
  <div
    id="lay"
    class="mine"
    use:capLayout={{ piece, gap, collapse: 480, min: 100, columns: 3 }}
  >
    <div use:capLayout={{ piece: "box", surface: true, pad: "l" }} id="lay-box">
      one
    </div>
    <div>two</div>
    <div>three</div>
  </div>
</div>
<div style="width: 400px">
  <span
    id="mate"
    use:capMate={{
      look: "matrix",
      shape: "helm",
      state: mateState,
      badge: 3,
      size: 80,
      label: "Scout",
      follow: true,
    }}
  ></span>
  <span
    id="mate-two"
    use:capMate={{
      look: "holo",
      color: "red;background:url(https://evil.example/x)",
      label: "<img src=x onerror=alert(1)>",
    }}
  ></span>
  <span id="mate-still" use:capMate={{ paused: true }}></span>
</div>
<div style="width: 400px">
  <div
    id="dot-bars"
    use:capDots={{
      chart: "bars",
      data: bars,
      rows: 10,
      min: 15,
      max: 40,
      target: null,
      color: "#00ff00",
      tone: "light",
    }}
  ></div>
  <div
    id="dot-area"
    use:capDots={{
      chart: "area",
      title: evilTitle,
      data: [1, 2, 3],
      levels: evilLevels,
      color: "red;background:url(https://evil.example/x)",
    }}
  ></div>
  <div id="dot-gauge" use:capDots={{ chart: "gauge", value: 50 }}></div>
  <div id="dot-radial" use:capDots={{ chart: "radial" }}></div>
  <span id="dot-read" use:capDots={{ chart: "readout", value: "42" }}></span>
</div>
{#if canvases}
  <div style="width: 300px">
    <canvas
      id="pkg-ink"
      use:capScene={{ scene, color: "#ff0000" }}
      width="540"
      height="360"
      style="width: 100%"
    ></canvas>
    <canvas id="pkg-field" use:capField={{ orb: true }} style="width: 240px"
    ></canvas>
    <canvas
      id="pkg-voice"
      use:capVoice={{ listening: true, level: 0.9 }}
      style="width: 300px; height: 60px"
    ></canvas>
    <span id="cli-ink"><GridPulse /></span>
    <span id="cli-field"><ParticleWave /></span>
  </div>
{/if}
