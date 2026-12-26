"use client";
import {
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
} from "react";
import { motionProps, type CommonProps } from "./motion.js";
import { panelProps, type PanelProps } from "./panel.js";
import { mountVoice, type CanvasHandle } from "./canvas.js";

const fxCheck = (
  <svg viewBox="0 0 24 24" aria-hidden="true">
    <path
      d="M5 12.5l4.5 4.5L19 7.5"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.6"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

/* ---------------------------------------------------------------- Button */

export function PrismButton({
  label = "Think with AI",
  icon,
  onClick,
  ...common
}: CommonProps & {
  label?: string;
  /** Replaces the sparkle. */
  icon?: ReactNode;
  onClick?: () => void;
}) {
  return (
    <button
      type="button"
      {...motionProps("cu-prism", common, undefined, "pop")}
      onClick={() => onClick?.()}
    >
      <span className="cu-prism-face" aria-hidden="true" />
      <span className="cu-prism-icon" aria-hidden="true">
        {icon ?? (
          <svg viewBox="0 0 24 24">
            <path
              fill="currentColor"
              d="M10 2l2.2 6.3L18.5 10.5l-6.3 2.2L10 19l-2.2-6.3L1.5 10.5l6.3-2.2zM19 14l1 2.6 2.6 1-2.6 1-1 2.6-1-2.6-2.6-1 2.6-1z"
            />
          </svg>
        )}
      </span>
      {label}
    </button>
  );
}

/* ----------------------------------------------------------------- Toast */

export function LiquidToast({
  title = "Sent 11.054 USDC",
  detail = "To HTjz…sU4",
  tint = "#3a8dff",
  ...panel
}: PanelProps & {
  title?: string;
  detail?: string;
  /** Color of the glow around the edge. */
  tint?: string;
}) {
  const [run, setRun] = useState(0);
  return (
    <>
      <button
        type="button"
        title="Replay"
        {...panelProps(
          "cu-toast",
          panel,
          { "--toast": tint } as CSSProperties,
          "pop",
        )}
        onClick={() => setRun(run + 1)}
      >
        <span className="cu-toast-in" key={run}>
          <span className="cu-toast-badge" aria-hidden="true">
            {fxCheck}
          </span>
          <span className="cu-toast-text">
            <strong>{title}</strong>
            <small>{detail}</small>
          </span>
          <i className="cu-toast-melt" aria-hidden="true" />
        </span>
      </button>
      {/* A status inside a button is not read out, so it sits next to it. */}
      <span className="cu-said" role="status">
        <span key={run}>
          {title} {detail}
        </span>
      </span>
    </>
  );
}

/* ----------------------------------------------------------------- Voice */

export function VoiceDots({
  placeholder = "Listening...",
  text,
  listening = true,
  level,
  onToggle,
  onClose,
  onAdd,
  ...panel
}: PanelProps & {
  placeholder?: string;
  /** What was heard. Shown instead of the placeholder. */
  text?: string;
  listening?: boolean;
  /** Real input level from 0 to 1. Leave out for a simulated voice. */
  level?: number;
  onToggle?: (listening: boolean) => void;
  onClose?: () => void;
  onAdd?: () => void;
}) {
  const [on, setOn] = useState(listening);
  useEffect(() => setOn(listening), [listening]);
  const canvas = useRef<HTMLCanvasElement>(null);
  const meter = useRef<CanvasHandle | null>(null);
  // The drawing lives in the shared canvas core, so Vue and Svelte run the
  // same meter. It is mounted once and then only told what changed.
  useEffect(() => {
    if (!canvas.current) return;
    const handle = mountVoice(canvas.current, { listening: on, level });
    meter.current = handle;
    return () => handle.destroy();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useEffect(() => {
    meter.current?.update({ listening: on, level });
  }, [on, level]);
  return (
    <div {...panelProps("cu-voice", panel)}>
      <p data-idle={!text || undefined}>
        {text ?? (on ? placeholder : "Paused")}
      </p>
      <canvas ref={canvas} aria-hidden="true" />
      <div>
        <button type="button" aria-label="Add" onClick={() => onAdd?.()}>
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path
              d="M12 5v14M5 12h14"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              fill="none"
            />
          </svg>
        </button>
        <span />
        <button
          type="button"
          aria-label={on ? "Stop listening" : "Start listening"}
          aria-pressed={on}
          onClick={() => {
            setOn(!on);
            onToggle?.(!on);
          }}
        >
          <svg
            viewBox="0 0 24 24"
            aria-hidden="true"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
          >
            <rect x="9" y="3" width="6" height="11" rx="3" />
            <path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21" />
          </svg>
        </button>
        <button type="button" aria-label="Close" onClick={() => onClose?.()}>
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path
              d="M6 6l12 12M18 6 6 18"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              fill="none"
            />
          </svg>
        </button>
      </div>
    </div>
  );
}
