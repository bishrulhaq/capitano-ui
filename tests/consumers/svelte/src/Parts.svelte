<script>
  // Every component of the package, and closer looks at snippets, events, bind.
  import * as UI from "capitano-ui/svelte";
  import More from "./More.svelte";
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
    Stack,
    TextField,
    Theme,
    Tooltip,
    WaveSlider,
  } from "capitano-ui/svelte";

  let shown = $state.raw([]);
  let fixtures = $state.raw({});
  window.capNames = Object.keys(UI);
  window.capShow = (names, props) => {
    fixtures = props;
    shown = names;
  };

  const log = (window.capLog = []);
  let count = $state(0);
  let loading = $state(false);
  let text = $state("one");
  let ticked = $state(false);
  let wave = $state(20);
  let on = $state(false);
  let pick = $state("b");
  let here = $state(true);
  let added = $state([]);
  const rows = $derived([
    { title: "First", body: "Plain" },
    { title: "Second", body: drawn },
    ...added,
  ]);
  const forged = JSON.parse(
    '{"type":"img","props":{"src":"x","onerror":"window.capHacked=1"}}',
  );
  const menu = [
    { label: "Copy", icon: "C" },
    { label: "Forged", icon: forged },
  ];
  const dock = [
    { label: "Layers", icon: dockIcon },
    { label: "Forged", icon: forged },
  ];
  window.capSet = (v) => {
    if ("text" in v) text = v.text;
    if ("ticked" in v) ticked = v.ticked;
    if ("wave" in v) wave = v.wave;
    if ("loading" in v) loading = v.loading;
    if ("here" in v) here = v.here;
    if ("row" in v) added.push({ title: v.row, body: "New" });
  };
</script>

{#snippet drawn()}<b class="from-h">Drawn</b>{/snippet}
{#snippet dockIcon()}<i class="dock-icon">L</i>{/snippet}
{#snippet lap()}<b class="lap">Lap</b>{/snippet}
{#snippet block1()}<p class="block">Block 1</p>{/snippet}
{#snippet block2()}<p class="block">Block 2</p>{/snippet}
{#snippet block3()}<p class="block">Block 3</p>{/snippet}

{#each shown as name (name)}
  {@const Part = UI[name]}
  <div data-part={name} style="width: 420px">
    <Part {...fixtures[name] ?? {}} />
  </div>
{/each}
{#if here}
  <div id="close" style="width: 420px">
    <Button
      id="plain"
      class={["mine", { wide: true, not: false }]}
      style="margin-top: 3px"
      aria-describedby="note"
      data-kind="x"
      {loading}
      onclick={() => count++}
    >
      Count {count}
    </Button>
    <Button id="rich">
      {#snippet icon()}<svg class="slot-icon" width="8" height="8"
        ></svg>{/snippet}<!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions --><b
        class="slot-body"
        onclick={() => log.push("inner")}
      >
        Rich {count}
      </b>
    </Button>
    <Button id="bare" loading>Bare</Button>
    <Badge id="hostile" color="red;background:url(https://evil.example/x)">
      Hostile
    </Badge>
    <TextField id="field" bind:value={text} label="Name">
      {#snippet prefix()}<i class="slot-prefix">@</i>{/snippet}
    </TextField>
    <output id="text">{text}</output>
    <Checkbox id="check" bind:checked={ticked} label="Agree" /><output
      id="ticked"
    >
      {ticked}
    </output>
    <WaveSlider id="wave" bind:value={wave} /><output id="wave-value">
      {wave}
    </output>
    <MorphSwitch id="switch" bind:checked={on} label="Sound" /><output id="on">
      {on}
    </output>
    <Checkbox id="wrong" label="Terms" error="Needed" />
    <RadioGroup
      id="sets"
      label="Sets"
      look="pictures"
      options={[
        { value: "a", label: "A", group: "One" },
        { value: "b", label: "B", group: "Two" },
      ]}
    >
      <b class="slot-more">More {count}</b>
    </RadioGroup>
    <SelectMenu
      id="select"
      bind:value={pick}
      options={[
        { value: "a", label: "Apple" },
        { value: "b", label: "Pear" },
      ]}
    />
    <Accordion id="rows" items={rows} />
    <DropMenu
      id="menu"
      label="Actions"
      items={menu}
      onSelect={(item, i) => log.push(["menu", i, item === menu[0]])}
    />
    <GlassDock id="dock" items={dock} />
    <Marquee id="marquee" items={["Text", lap]} />
    <ScrollReveal id="reveal" children={[block1, block2, block3]} />
    <Tooltip id="tip" content="Hint">
      <button type="button" id="tip-target">Target</button>
    </Tooltip>
    <Modal
      id="modal"
      trigger="Open it"
      title="Sure?"
      onConfirm={() => log.push("confirm")}
    >
      <p class="in-modal">Body {count}</p>
    </Modal>
    <More />
    <SignalCard id="signal" onclick={() => log.push("native")} />
    <Theme theme="midnight" mode="light" material="glass" id="themed">
      <Stack
        as="script"
        gap="m"
        collapse={480}
        label="Tools"
        class="mine"
        id="stack"
      >
        <i>a</i><i>b</i>
      </Stack>
    </Theme>
  </div>
{/if}
