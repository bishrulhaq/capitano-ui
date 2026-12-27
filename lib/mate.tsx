"use client";
import { createElement, useEffect, useId, useRef, type ReactNode } from "react";
import { motionProps, cleanStyle, type CommonProps } from "./motion.js";
import {
  mateParts,
  mateFollow,
  type MateNode,
  type MateOptions,
} from "./mate-core.js";

// The drawing is worked out in mate-core, which has no framework in it. This
// only turns its tree of plain objects into React elements. SVG attributes
// with a dash are spelled in camelCase for React; data- and aria- stay.
function mateTree(node: MateNode | string, key: number): ReactNode {
  if (typeof node === "string") return node;
  const props: Record<string, unknown> = { key };
  for (const [name, value] of Object.entries(node.attrs ?? {}))
    props[
      name === "class"
        ? "className"
        : /^(data|aria)-/.test(name)
          ? name
          : name.replace(/-([a-z])/g, (_, letter: string) =>
              letter.toUpperCase(),
            )
    ] = value;
  if (node.style) props.style = cleanStyle(node.style);
  return createElement(
    node.tag,
    props,
    ...(node.children ?? []).map((child, i) => mateTree(child, i)),
  );
}

/**
 * A small animated companion for an assistant or an agent. It comes in three
 * looks and shows what the agent is doing: listening, thinking, talking,
 * done, failed or asleep.
 */
export function Shipmate({
  look,
  shape,
  state,
  mood,
  size,
  color,
  badge,
  paused,
  label,
  follow = false,
  ...common
}: CommonProps &
  MateOptions & {
    /** Eyes follow the mouse or pen. */
    follow?: boolean;
  }) {
  const id = useId();
  const root = useRef<HTMLSpanElement>(null);
  const mate = mateParts(
    { look, shape, state, mood, size, color, badge, paused, label },
    id,
  );
  useEffect(() => {
    if (!follow || paused || !root.current) return;
    return mateFollow(root.current);
  }, [follow, paused]);
  return (
    <span
      ref={root}
      {...motionProps(mate.base, common, mate.vars)}
      {...mate.attrs}
    >
      {mate.render().map((node, i) => mateTree(node, i))}
    </span>
  );
}
