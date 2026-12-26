<script>
  // Attributes, events, styles and lists: what a page does with a component
  // besides its props.
  import {
    Accordion,
    Box,
    Button,
    Checkbox,
    TextField,
    WaveSlider,
  } from "capitano-ui/svelte";
  import Counter from "./Counter.svelte";

  const say = (what) => window.capLog.push(what);
  let word = $state();
  let hidden = $state(false);
  let wide = $state("width: 90px !important");
  let first = false;
  const picture =
    "background-image: url(\"data:image/svg+xml;utf8,<svg fill='rgb(0,0,0)' style='a:b;c:d'/>\"); color: rgb(7, 8, 9)";
  let ten = $state(20);
  let rows = $state([
    { title: "One", body: counter },
    { title: "Two", body: counter },
  ]);
  let clicked = false;
  window.capMore = (v) => {
    if ("word" in v) word = v.word;
    if ("wide" in v) wide = v.wide;
    if ("hidden" in v) hidden = v.hidden;
    if ("drop" in v) rows.shift();
  };
</script>

{#snippet counter()}<Counter />{/snippet}

<Button
  id="extra"
  title="Tip"
  lang="de"
  draggable="true"
  {hidden}
  aria-expanded={false}
  data-on={false}
  style="background: var(--none, rgb(1, 2, 3)); color: rgb(4, 5, 6) !important"
  onfocus={() => say("focus")}
  onmousedowncapture={() => say("down")}
  onclick={() => {
    if (!clicked) say("once");
    clicked = true;
  }}
>
  Extra
</Button>
<Button id="wide" style={wide}>Wide</Button>
<Button id="picture" style={picture}>Picture</Button>
<Checkbox
  id="first"
  label="First"
  onChange={(on) => {
    if (!first) say("first " + on);
    first = true;
    say("each " + on);
  }}
/>
<TextField id="word" bind:value={word} label="Word" />
<output id="word-value">{word}</output>
<WaveSlider
  id="tens"
  bind:value={() => ten, (value) => (ten = Math.ceil(value / 10) * 10)}
/>
<output id="tens-value">{ten}</output>
<Accordion id="kept" items={rows} />
<Box
  id="lay"
  style={{ marginTop: 5, borderRadius: 8, color: "red; background: blue" }}
  data-kind="x"
  role="list"
  title="T"
  enter="fade"
  material="glass"
  speed={2}
  maxWidth={300}
  onclickcapture={() => say("caught")}
  onclick={() => say("lay")}
>
  <i>a</i>
</Box>
