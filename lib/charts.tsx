"use client";
import {
  createElement,
  useState,
  type PointerEvent,
  type ReactNode,
} from "react";
import { motionProps, cleanStyle, type CommonProps } from "./motion.js";
import { panelProps, type PanelProps } from "./panel.js";
import {
  dotChart,
  type DotNode,
  type DotChartKind,
  type DotChartOptions,
  type DotReadoutOptions,
  type DotAreaOptions,
  type DotBarsOptions,
  type DotGaugeOptions,
  type DotRadialOptions,
} from "./dots-core.js";

// The charts are worked out in dots-core, which has no framework in it. This
// file only turns its tree of plain objects into React elements.
function dotTree(
  node: DotNode | string,
  key: number,
  hover: object,
): ReactNode {
  if (typeof node === "string") return node;
  const { class: className, ...attrs } = node.attrs ?? {};
  return createElement(
    node.tag,
    {
      key,
      className,
      ...attrs,
      style: node.style && cleanStyle(node.style),
      ...(node.hover ? hover : undefined),
    },
    ...(node.children ?? []).map((child, i) => dotTree(child, i, hover)),
  );
}

function DotPanel<K extends DotChartKind>({
  kind,
  options,
  panel,
}: {
  kind: K;
  options: DotChartOptions[K];
  panel: PanelProps;
}) {
  const [hot, setHot] = useState<number | null>(null);
  const chart = dotChart(kind, options);
  const hover = {
    onPointerMove: (e: PointerEvent<SVGSVGElement>) =>
      setHot(
        chart.hit(
          e.currentTarget.getBoundingClientRect(),
          e.clientX,
          e.clientY,
        ),
      ),
    onPointerLeave: () => setHot(null),
  };
  return (
    <div {...panelProps(chart.base, panel)}>
      {chart.render(hot).map((node, i) => dotTree(node, i, hover))}
    </div>
  );
}

export function DotReadout({
  value,
  dot,
  color,
  ...common
}: CommonProps & DotReadoutOptions) {
  const chart = dotChart("readout", { value, dot, color });
  return (
    <span {...motionProps(chart.base, common, chart.vars)} {...chart.attrs}>
      {chart.render(null).map((node, i) => dotTree(node, i, {}))}
    </span>
  );
}

export function DotArea({
  title,
  readout,
  unit,
  data,
  rows,
  min,
  max,
  fill,
  levels,
  yLabels,
  xLabels,
  ...panel
}: PanelProps & DotAreaOptions) {
  return (
    <DotPanel
      kind="area"
      panel={panel}
      options={{
        title,
        readout,
        unit,
        data,
        rows,
        min,
        max,
        fill,
        levels,
        yLabels,
        xLabels,
      }}
    />
  );
}

export function DotBars({
  title,
  readout,
  unit,
  data,
  rows,
  min,
  max,
  barWidth,
  gap,
  target,
  targetLabel,
  yLabels,
  xLabels,
  ...panel
}: PanelProps & DotBarsOptions) {
  return (
    <DotPanel
      kind="bars"
      panel={panel}
      options={{
        title,
        readout,
        unit,
        data,
        rows,
        min,
        max,
        barWidth,
        gap,
        target,
        targetLabel,
        yLabels,
        xLabels,
      }}
    />
  );
}

export function DotGauge({
  title,
  note,
  value,
  min,
  max,
  unit,
  caption,
  dots,
  sweep,
  ...panel
}: PanelProps & DotGaugeOptions) {
  return (
    <DotPanel
      kind="gauge"
      panel={panel}
      options={{ title, note, value, min, max, unit, caption, dots, sweep }}
    />
  );
}

export function DotRadial({
  title,
  readout,
  unit,
  data,
  rings,
  start,
  sweep,
  inner,
  max,
  labels,
  ...panel
}: PanelProps & DotRadialOptions) {
  return (
    <DotPanel
      kind="radial"
      panel={panel}
      options={{
        title,
        readout,
        unit,
        data,
        rings,
        start,
        sweep,
        inner,
        max,
        labels,
      }}
    />
  );
}
