"use client";
// What an agent is doing: phases, steps and thinking signals.
import { type ReactNode } from "react";
import { motionProps, cleanStyle, pick, type CommonProps } from "./motion.js";

export type AgentPhase =
  | "thinking"
  | "pondering"
  | "searching"
  | "researching"
  | "writing"
  | "waiting"
  | "complete"
  | "error";

type ActivityProps = CommonProps & {
  phase?: AgentPhase;
  label?: string;
  color?: string;
  size?: number;
};

function Activity({
  phase: given = "thinking",
  label,
  children,
  color,
  size,
  ...common
}: ActivityProps & { children: ReactNode }) {
  const labels = {
    thinking: "Thinking",
    pondering: "Pondering",
    researching: "Researching",
    searching: "Searching",
    writing: "Writing",
    waiting: "Waiting for input",
    complete: "Complete",
    error: "Unable to continue",
  };
  // The phase can come from data. An unknown one is a busy agent.
  const phase = pick(labels, given) ? given : "thinking";
  const settled =
    phase === "complete" || phase === "waiting" || phase === "error";
  return (
    <span
      {...motionProps(
        "cu-activity",
        common,
        {
          fontSize: size,
          ...(color ? { "--ink-accent": color } : {}),
        },
        "blip",
      )}
      role="status"
      aria-atomic="true"
      data-phase={phase}
    >
      <span aria-hidden="true" className="cu-sign">
        {settled ? (
          <span className="cu-result">
            {phase === "complete" ? "✓" : phase === "waiting" ? "Ⅱ" : "!"}
          </span>
        ) : (
          children
        )}
      </span>
      <span className="cu-verb" key={label?.trim() || phase}>
        {label?.trim() || labels[phase]}
      </span>
    </span>
  );
}

export function ThoughtHalo(props: ActivityProps) {
  return (
    <Activity {...props}>
      <svg viewBox="-24 -24 48 48" fill="none" className="cu-halo">
        {Array.from({ length: 12 }, (_, i) => (
          <g key={i} transform={"rotate(" + i * 30 + ")"}>
            <ellipse
              cx="4"
              cy="0"
              rx="16"
              ry="8"
              stroke="currentColor"
              strokeWidth="1.55"
              style={cleanStyle({
                animationDelay:
                  "calc(" + -i * 0.135 + "s / var(--cu-speed, 1))",
              })}
            />
          </g>
        ))}
      </svg>
    </Activity>
  );
}

export function PixelMind(props: ActivityProps) {
  return (
    <Activity {...props}>
      <span className="cu-pixels">
        {Array.from({ length: 35 }, (_, i) => {
          const row = Math.floor(i / 7),
            col = i % 7;
          const dist = Math.hypot(col - 3, row - 2);
          const delay =
            props.phase === "writing"
              ? i * 0.042
              : props.phase === "researching"
                ? row * 0.22
                : props.phase === "searching"
                  ? col * 0.18
                  : dist * 0.23;
          return (
            <i
              key={i}
              style={cleanStyle({
                background: "hsl(" + (180 + col * 24 + row * 7) + " 90% 65%)",
                // Rounded, so the server and the browser write the same value.
                animationDelay:
                  "calc(" +
                  +(delay - 1.8).toFixed(3) +
                  "s / var(--cu-speed, 1))",
              })}
            />
          );
        })}
      </span>
    </Activity>
  );
}

export function AgentSteps({
  phase = "thinking",
  label,
  steps = ["Plan", "Search", "Write"],
  color,
  size,
  ...common
}: ActivityProps & { steps?: [string, string, string] }) {
  const places = {
    thinking: 0,
    pondering: 0,
    researching: 1,
    searching: 1,
    writing: 2,
    complete: 3,
    waiting: -1,
    error: -1,
  };
  const progress = pick(places, phase) ?? 0;
  return (
    <div
      {...motionProps(
        "cu-steps",
        common,
        {
          fontSize: size,
          ...(color ? { "--cu-accent": color } : {}),
        },
        "chime",
      )}
    >
      <Activity phase={phase} label={label} color={color}>
        <span className="cu-beacon" />
      </Activity>
      <ol>
        {steps.map((step, i) => (
          <li
            key={i}
            data-done={i < progress}
            aria-current={i === progress ? "step" : undefined}
          >
            <span aria-hidden="true">{i < progress ? "✓" : i + 1}</span>
            {step}
          </li>
        ))}
      </ol>
    </div>
  );
}

// Compact indicators share the same phase and accessibility contract.
export function OrbitTrace(props: ActivityProps) {
  return (
    <Activity {...props}>
      <span className="cu-orbits">
        {[0, 60, 120].map((a) => (
          <i
            key={a}
            style={cleanStyle({ transform: "rotate(" + a + "deg)" })}
          />
        ))}
      </span>
    </Activity>
  );
}

export function SpectrumVoice(props: ActivityProps) {
  return (
    <Activity {...props}>
      <span className="cu-spectrum">
        {Array.from({ length: 9 }, (_, i) => (
          <i
            key={i}
            style={cleanStyle({
              height: 100 - 16 * Math.abs(i - 4) + "%",
              animationDelay: "calc(" + -i * 0.17 + "s / var(--cu-speed, 1))",
              background: "hsl(" + (160 + i * 19) + " 82% 65%)",
            })}
          />
        ))}
      </span>
    </Activity>
  );
}

export function RadarSweep(props: ActivityProps) {
  return (
    <Activity {...props}>
      <span className="cu-radar">
        <i />
      </span>
    </Activity>
  );
}

export function NeuralMesh(props: ActivityProps) {
  return (
    <Activity {...props}>
      <svg className="cu-neural" viewBox="0 0 40 40">
        <path
          d="M5 10L20 5 35 19 20 35 5 29 20 5M5 10L20 35M5 29L35 19 5 10"
          stroke="currentColor"
          fill="none"
          opacity=".55"
        />
        {[
          [5, 10],
          [20, 5],
          [35, 19],
          [20, 35],
          [5, 29],
        ].map(([cx, cy], i) => (
          <circle
            key={i}
            cx={cx}
            cy={cy}
            r="4"
            fill="currentColor"
            style={cleanStyle({
              animationDelay: "calc(" + -0.32 * i + "s / var(--cu-speed, 1))",
            })}
          />
        ))}
      </svg>
    </Activity>
  );
}

export function TokenCascade(props: ActivityProps) {
  return (
    <Activity {...props}>
      <span className="cu-cascade">
        {["01+/", "&<>#", "/10*"].map((v, i) => (
          <i
            key={i}
            style={cleanStyle({
              animationDelay: "calc(" + i * -0.7 + "s / var(--cu-speed, 1))",
            })}
          >
            {v + v}
          </i>
        ))}
      </span>
    </Activity>
  );
}

export function PrismLoop(props: ActivityProps) {
  return (
    <Activity {...props}>
      <svg className="cu-loop" viewBox="0 0 44 32" fill="none">
        <path
          pathLength="100"
          d="M22 16C-3 -15 -3 47 22 16S47 47 22 16"
          stroke="currentColor"
          strokeWidth="4"
        />
        <path
          pathLength="100"
          d="M22 16C-3 -15 -3 47 22 16S47 47 22 16"
          stroke="#a786ff"
          strokeWidth="5"
          strokeLinecap="round"
          strokeDasharray="17 83"
        />
      </svg>
    </Activity>
  );
}

export function InkPulse(props: ActivityProps) {
  return (
    <Activity {...props}>
      <span className="cu-inkpulse">
        <i />
        <i />
        <i />
      </span>
    </Activity>
  );
}

export function PhaseShift(props: ActivityProps) {
  return (
    <Activity {...props}>
      <span className="cu-shift">
        {[0, 1, 2, 3].map((i) => (
          <i
            key={i}
            style={cleanStyle({
              animationDelay: "calc(" + i * -0.26 + "s / var(--cu-speed, 1))",
            })}
          />
        ))}
      </span>
    </Activity>
  );
}
