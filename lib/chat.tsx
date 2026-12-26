"use client";
import {
  useEffect,
  useRef,
  useState,
  type ReactNode,
  type RefObject,
} from "react";
import {
  ArrowUp,
  Square,
  Paperclip,
  ChevronDown,
  Check,
  Copy,
  RotateCcw,
  Terminal,
  X,
} from "./glyphs.js";
import { panelProps, quiet, type PanelProps } from "./panel.js";
import { cleanStyle } from "./motion.js";

export function PromptBox({
  placeholder = "Ask anything",
  suggestions = ["Summarize this", "Draft a reply", "Find the bug"],
  models = ["Fast", "Balanced", "Deep"],
  maxLength = 500,
  replyTime = 3,
  busy,
  onSend,
  onStop,
  ...panel
}: PanelProps & {
  placeholder?: string;
  suggestions?: string[];
  models?: string[];
  maxLength?: number;
  /** Seconds the built-in busy state lasts when busy is not controlled. */
  replyTime?: number;
  busy?: boolean;
  onSend?: (text: string, model: string, files: File[]) => void;
  onStop?: () => void;
}) {
  const [text, setText] = useState("");
  const [model, setModel] = useState(0);
  const [working, setWorking] = useState(false);
  const [files, setFiles] = useState<File[]>([]);
  const area = useRef<HTMLTextAreaElement>(null);
  const picker = useRef<HTMLInputElement>(null);
  const active = busy ?? working;
  const ready = Boolean(text.trim() || files.length);
  useEffect(() => {
    const el = area.current!;
    el.style.height = "auto";
    if (el.scrollHeight) el.style.height = Math.min(el.scrollHeight, 96) + "px";
  }, [text]);
  useEffect(() => {
    if (!working) return;
    const timer = setTimeout(
      () => setWorking(false),
      (replyTime * 1000) / (panel.speed || 1),
    );
    return () => clearTimeout(timer);
  }, [working]);
  function send() {
    if (active) {
      setWorking(false);
      onStop?.();
      return;
    }
    if (!ready) return;
    onSend?.(text.trim(), models[model], files);
    setText("");
    setFiles([]);
    setWorking(true);
  }
  return (
    <div
      {...panelProps("cu-prompt", panel, undefined, "blip")}
      data-busy={active}
    >
      {!text && suggestions.length > 0 && (
        <div className="cu-prompt-ideas">
          {suggestions.map((idea, i) => (
            <button
              type="button"
              key={idea}
              style={cleanStyle({ animationDelay: i * 0.07 + "s" })}
              onClick={() => {
                setText(idea);
                area.current!.focus();
              }}
            >
              {idea}
            </button>
          ))}
        </div>
      )}
      <textarea
        ref={area}
        rows={1}
        value={text}
        maxLength={maxLength}
        placeholder={active ? "Working on it" : placeholder}
        aria-label={placeholder}
        onChange={(e) => setText(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
            e.preventDefault();
            if (!active) send();
          }
        }}
      />
      {files.length > 0 && (
        <div className="cu-prompt-files">
          {files.map((file, i) => (
            <button
              type="button"
              key={file.name + i}
              aria-label={"Remove " + file.name}
              onClick={() => setFiles(files.filter((_, n) => n !== i))}
            >
              <span>{file.name}</span>
              <X size={12} />
            </button>
          ))}
        </div>
      )}
      <div className="cu-prompt-bar">
        <button
          type="button"
          className="cu-prompt-clip"
          aria-label="Attach files"
          onClick={() => picker.current!.click()}
        >
          <Paperclip size={16} />
        </button>
        <input
          ref={picker}
          type="file"
          multiple
          hidden
          onChange={(e) => {
            setFiles([...files, ...(e.target.files ?? [])]);
            e.target.value = "";
          }}
        />
        <div className="cu-prompt-models" role="group" aria-label="Model">
          {models.map((name, i) => (
            <button
              type="button"
              key={name}
              aria-pressed={i === model}
              onClick={() => setModel(i)}
            >
              {name}
            </button>
          ))}
        </div>
        <button
          type="button"
          className="cu-prompt-send"
          aria-label={active ? "Stop" : "Send"}
          disabled={!active && !ready}
          onClick={send}
        >
          <svg viewBox="0 0 40 40" aria-hidden="true">
            <circle
              cx="20"
              cy="20"
              r="18"
              pathLength="100"
              strokeDasharray={(100 * text.length) / maxLength + " 100"}
            />
          </svg>
          {active ? (
            <Square size={13} fill="currentColor" />
          ) : (
            <ArrowUp size={17} />
          )}
        </button>
      </div>
    </div>
  );
}

// Counts up to total, one at a time: the words of a message or the steps of a
// plan. When more content is added to the end, the count carries on from where
// it is, so a reply can be passed in while it is still arriving. Other content,
// another pace or a new run starts over.
function useReveal(
  root: RefObject<HTMLElement | null>,
  content: string,
  total: number,
  wait: number,
  run: number,
  onDone?: () => void,
) {
  const [count, setCount] = useState(0);
  const last = useRef("");
  // The timer always calls the newest onDone, not the one it started with.
  const live = useRef({ total, onDone });
  useEffect(() => {
    live.current = { total, onDone };
  });
  useEffect(() => {
    const grew = content !== last.current && content.startsWith(last.current);
    last.current = content;
    // Thumbnails and reduced motion show everything at once.
    const thumbnail = !!root.current?.closest("[inert]");
    if (thumbnail || quiet()) {
      setCount(live.current.total);
      if (!thumbnail && live.current.total) live.current.onDone?.();
    } else if (!grew) setCount(0);
  }, [root, content, wait, run]);
  const running = count < total;
  useEffect(() => {
    if (!running) return;
    const timer = setTimeout(() => {
      setCount(count + 1);
      if (count + 1 >= live.current.total) live.current.onDone?.();
    }, wait);
    return () => clearTimeout(timer);
  }, [count, running, wait]);
  return count;
}

export function StreamMessage({
  text = "Here is the short version. Your build passed, two tests are still slow, and the release notes are ready for review.",
  name = "Assistant",
  effect = "blur",
  rate = 12,
  onDone,
  ...panel
}: PanelProps & {
  /** The reply. Text added to the end while it streams in carries on. */
  text?: string;
  name?: string;
  effect?: "blur" | "rise" | "glow" | "type";
  /** Words per second. */
  rate?: number;
  /** Called after the last word, and again if more text is added later. */
  onDone?: () => void;
}) {
  const words = text.split(/\s+/).filter(Boolean);
  const [run, setRun] = useState(0);
  const [copied, setCopied] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const count = useReveal(
    root,
    text,
    words.length,
    1000 / Math.max(1, rate * (panel.speed || 1)),
    run,
    onDone,
  );
  const streaming = count < words.length;
  return (
    <div
      {...panelProps("cu-stream", panel)}
      ref={root}
      data-effect={effect}
      data-streaming={streaming}
    >
      <div className="cu-stream-head">
        <i aria-hidden="true" />
        <strong>{name}</strong>
        <small>{streaming ? "writing" : words.length + " words"}</small>
      </div>
      <div className="cu-stream-text" aria-label={text} role="text">
        {words.map((word, i) => (
          <span key={run + "-" + i} aria-hidden="true" data-on={i < count}>
            {word}{" "}
          </span>
        ))}
      </div>
      <div className="cu-stream-actions">
        <button
          type="button"
          onClick={async () => {
            try {
              await navigator.clipboard.writeText(text);
              setCopied(true);
              setTimeout(() => setCopied(false), 1500);
            } catch {
              setCopied(false);
            }
          }}
        >
          {copied ? <Check size={14} /> : <Copy size={14} />}
          {copied ? "Copied" : "Copy"}
        </button>
        <button type="button" onClick={() => setRun(run + 1)}>
          <RotateCcw size={14} />
          Replay
        </button>
      </div>
    </div>
  );
}

export function ReasoningTrace({
  steps = [
    "Read the question",
    "Compare both options",
    "Check the edge cases",
    "Write the answer",
  ],
  title = "Thinking it through",
  stepTime = 1.1,
  defaultOpen = true,
  onDone,
  ...panel
}: PanelProps & {
  steps?: string[];
  title?: string;
  /** Seconds spent on each step. */
  stepTime?: number;
  defaultOpen?: boolean;
  onDone?: () => void;
}) {
  const [open, setOpen] = useState(defaultOpen);
  const [run, setRun] = useState(0);
  const root = useRef<HTMLDivElement>(null);
  const each = stepTime / (panel.speed || 1);
  const done = useReveal(
    root,
    steps.join("\n"),
    steps.length,
    each * 1000,
    run,
    onDone,
  );
  const running = done < steps.length;
  return (
    <div
      {...panelProps("cu-trace-box", panel, undefined, "tick")}
      ref={root}
      data-running={running}
    >
      <div className="cu-trace-head">
        <button
          type="button"
          aria-expanded={open}
          onClick={() => setOpen(!open)}
        >
          <i aria-hidden="true" />
          <span>
            {running
              ? title
              : "Thought for " + (steps.length * stepTime).toFixed(1) + "s"}
          </span>
          <ChevronDown size={15} />
        </button>
        {!running && (
          <button
            type="button"
            aria-label="Run again"
            onClick={() => setRun(run + 1)}
          >
            <RotateCcw size={14} />
          </button>
        )}
      </div>
      <div className="cu-fold" data-open={open}>
        <div>
          <ol>
            {steps.map((step, i) => (
              <li
                key={step + i}
                data-state={
                  i < done ? "done" : i === done ? "active" : "waiting"
                }
              >
                {step}
              </li>
            ))}
          </ol>
        </div>
      </div>
    </div>
  );
}

export function ToolCall({
  name = "search_docs",
  args = { query: "refund policy", limit: 3 },
  result = "Found 3 matching pages",
  confirm = "hold",
  holdTime = 0.9,
  runTime = 1.6,
  onApprove,
  onDeny,
  ...panel
}: PanelProps & {
  name?: string;
  args?: Record<string, string | number | boolean>;
  result?: ReactNode;
  /** hold asks for a press and hold before the tool runs. */
  confirm?: "hold" | "click";
  holdTime?: number;
  runTime?: number;
  onApprove?: () => void;
  onDeny?: () => void;
}) {
  const [state, setState] = useState<"waiting" | "running" | "done" | "denied">(
    "waiting",
  );
  const [holding, setHolding] = useState(false);
  const speed = panel.speed || 1;
  const head = useRef<HTMLDivElement>(null);
  // The button that was pressed goes away, so the focus moves to the line that
  // says what happened. Only when it was in here to begin with.
  function go(next: typeof state) {
    if (head.current?.parentElement?.contains(document.activeElement))
      head.current.focus();
    setHolding(false);
    setState(next);
  }
  function approve() {
    go("running");
    onApprove?.();
  }
  // The newest one, also when onApprove changes during the hold.
  const approved = useRef(approve);
  useEffect(() => {
    approved.current = approve;
  });
  useEffect(() => {
    if (!holding) return;
    const timer = setTimeout(
      () => approved.current(),
      (holdTime * 1000) / speed,
    );
    return () => clearTimeout(timer);
  }, [holding]);
  useEffect(() => {
    if (state !== "running") return;
    const timer = setTimeout(() => setState("done"), (runTime * 1000) / speed);
    return () => clearTimeout(timer);
  }, [state]);
  const labels = {
    waiting: "Needs approval",
    running: "Running",
    done: "Done",
    denied: "Denied",
  };
  const hold = confirm === "hold";
  return (
    <div {...panelProps("cu-tool", panel, undefined, "pop")} data-state={state}>
      <div className="cu-tool-head" ref={head} tabIndex={-1}>
        <Terminal size={15} />
        <code>{name}</code>
        <span role="status">{labels[state]}</span>
      </div>
      <dl>
        {Object.entries(args).map(([key, value]) => (
          <div key={key}>
            <dt>{key}</dt>
            <dd>{JSON.stringify(value)}</dd>
          </div>
        ))}
      </dl>
      {state === "waiting" ? (
        <div className="cu-tool-actions">
          <button
            type="button"
            onClick={() => {
              go("denied");
              onDeny?.();
            }}
          >
            Deny
          </button>
          <button
            type="button"
            className="cu-tool-allow"
            data-holding={holding}
            style={cleanStyle({
              "--cu-hold": holdTime / speed + "s",
            } as React.CSSProperties)}
            onClick={hold ? undefined : approve}
            onPointerDown={() => hold && setHolding(true)}
            onPointerUp={() => setHolding(false)}
            onPointerLeave={() => setHolding(false)}
            onKeyDown={(e) => {
              if (hold && !e.repeat && (e.key === "Enter" || e.key === " "))
                setHolding(true);
            }}
            onKeyUp={() => setHolding(false)}
            onBlur={() => setHolding(false)}
          >
            <span>{hold ? "Hold to approve" : "Approve"}</span>
          </button>
        </div>
      ) : (
        <div className="cu-tool-result">
          {state === "running" ? (
            <i aria-label="Running" />
          ) : (
            <>
              {state === "done" ? <Check size={15} /> : <X size={15} />}
              <span>{state === "done" ? result : "The tool did not run"}</span>
              <button type="button" onClick={() => go("waiting")}>
                Reset
              </button>
            </>
          )}
        </div>
      )}
    </div>
  );
}

// A small highlighter for comments, strings, keywords and numbers.
function paintLine(line: string) {
  const pattern =
    /(\/\/.*|^\s*#.*)|("(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|`(?:\\.|[^`\\])*`)|\b(const|let|var|function|return|import|from|export|default|if|else|for|while|await|async|new|class|type|def|in|of)\b|\b(\d+(?:\.\d+)?)\b/g;
  const parts: ReactNode[] = [];
  let last = 0;
  for (const match of line.matchAll(pattern)) {
    parts.push(line.slice(last, match.index));
    const kind = match[1]
      ? "comment"
      : match[2]
        ? "string"
        : match[3]
          ? "keyword"
          : "number";
    parts.push(
      <span key={match.index} data-token={kind}>
        {match[0]}
      </span>,
    );
    last = match.index + match[0].length;
  }
  parts.push(line.slice(last));
  return parts;
}

export function CodeBlock({
  code = 'import { PromptBox } from "capitano-ui"\n\nexport default function Chat() {\n  // Send the prompt to your model\n  return <PromptBox maxLength={400} />\n}',
  filename = "chat.tsx",
  highlight = [5],
  numbers = true,
  focus = true,
  typing = false,
  ...panel
}: PanelProps & {
  code?: string;
  filename?: string;
  /** Line numbers to mark, starting at 1. */
  highlight?: number[];
  numbers?: boolean;
  /** Dim the other lines while pointing at one. */
  focus?: boolean;
  /** Reveal the lines one after another. */
  typing?: boolean;
}) {
  const [copied, setCopied] = useState(false);
  return (
    <figure
      {...panelProps("cu-code", panel)}
      data-focus={focus}
      data-typing={typing}
    >
      <figcaption>
        <i aria-hidden="true" />
        <span>{filename}</span>
        <button
          type="button"
          aria-label={copied ? "Copied" : "Copy code"}
          data-copied={copied}
          onClick={async () => {
            try {
              await navigator.clipboard.writeText(code);
              setCopied(true);
              setTimeout(() => setCopied(false), 1500);
            } catch {
              setCopied(false);
            }
          }}
        >
          {copied ? <Check size={14} /> : <Copy size={14} />}
        </button>
      </figcaption>
      <pre tabIndex={0}>
        {code.split("\n").map((line, i) => (
          <code
            key={i + line}
            data-mark={highlight.includes(i + 1)}
            style={cleanStyle({
              animationDelay: "calc(" + i * 0.22 + "s / var(--cu-speed, 1))",
            })}
          >
            {numbers && <b aria-hidden="true">{i + 1}</b>}
            <span>{paintLine(line)}</span>
          </code>
        ))}
      </pre>
    </figure>
  );
}
