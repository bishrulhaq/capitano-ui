"use client";
// Lists, tables, messages and the surfaces a page is built from. Almost all of
// them are plain HTML with styles, so a server can write the same markup.
import {
  useEffect,
  useId,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
} from "react";
import { cleanHref } from "./motion.js";
import {
  basicColor,
  basicCount,
  basicList,
  basicNum,
  basicOne,
  basicProps,
  type BasicProps,
} from "./basic.js";
import { dotShape, dotSigns } from "./dots-svg.js";
import { leavePart } from "./form-core.js";
import { mountMosaic, type MosaicHandle } from "./mosaic.js";

type Level = 1 | 2 | 3 | 4;
const headingOf = (level: Level | undefined, fallback: Level) =>
  `h${[1, 2, 3, 4].includes(level!) ? level! : fallback}` as const;

/* ---------------------------------------------------------------- Notice */

/** A message that belongs to the page. For passing news use a toast. */
export function Notice({
  title,
  children = "Your changes are saved.",
  kind,
  icon,
  hideIcon = false,
  actions,
  closable = false,
  onClose,
  ...rest
}: BasicProps & {
  title?: string;
  children?: ReactNode;
  kind?: "info" | "success" | "warning" | "error" | "neutral";
  /** A sign of your own in place of the one of its kind. */
  icon?: ReactNode;
  hideIcon?: boolean;
  /** Buttons or links under the message. */
  actions?: ReactNode;
  /** Adds a button that takes the notice away. */
  closable?: boolean;
  onClose?: () => void;
}) {
  const box = useRef<HTMLDivElement>(null);
  const [gone, setGone] = useState(false);
  if (gone) return null;
  const look = basicOne(
    kind,
    ["info", "success", "warning", "error", "neutral"],
    "info",
  );
  const sign = !hideIcon && icon;
  return (
    <div
      {...basicProps("cu-notice", rest)}
      ref={box}
      data-kind={look}
      data-sign={hideIcon ? "none" : undefined}
      data-cu-live=""
      role={look === "error" ? "alert" : "status"}
    >
      {sign && (
        <span className="cu-notice-sign" aria-hidden="true">
          {sign}
        </span>
      )}
      <div>
        {title && <strong>{title}</strong>}
        <div>{children}</div>
        {actions && <div className="cu-acts">{actions}</div>}
      </div>
      {closable && (
        <button
          type="button"
          className="cu-close"
          aria-label="Dismiss"
          onClick={() => {
            const el = box.current!;
            // It is already on its way out.
            if (el.hasAttribute("data-cu-leaving")) return;
            leavePart(el, () => setGone(true));
            onClose?.();
          }}
        />
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ List */

export type ListItem = {
  title: string;
  /** A second line under the title. */
  note?: string;
  /** Makes the whole row lead there. What is in end stays separate. */
  href?: string;
  /** An icon, a picture or an Avatar at the start. */
  lead?: ReactNode;
  /** Badges, a time or buttons at the end. */
  end?: ReactNode;
};

/** Rows of things. */
export function List({
  label,
  items = [
    { title: "Cell structure", note: "Edited an hour ago" },
    { title: "Photosynthesis", note: "Edited yesterday" },
    { title: "Genetics", note: "Edited last week" },
  ],
  look,
  ...rest
}: BasicProps & {
  /** Names the list for screen readers. */
  label?: string;
  /** Up to 500 rows. */
  items?: ListItem[];
  /** plain rows with lines between them, or each row a card. */
  look?: "plain" | "cards";
}) {
  return (
    <ul
      {...basicProps("cu-list", rest)}
      role="list"
      aria-label={label}
      data-look={look === "cards" ? "cards" : undefined}
    >
      {basicList<ListItem>(items, 500).map((item, i) => {
        const link = cleanHref(item.href);
        return (
          <li key={i}>
            {item.lead !== undefined && (
              <span className="cu-list-lead">{item.lead}</span>
            )}
            <div>
              {link ? (
                <a href={link}>{item.title}</a>
              ) : (
                <strong>{item.title}</strong>
              )}
              {item.note && <small>{item.note}</small>}
            </div>
            {item.end !== undefined && (
              <span className="cu-acts">{item.end}</span>
            )}
          </li>
        );
      })}
    </ul>
  );
}

/* ----------------------------------------------------------------- Table */

export type TableColumn = {
  /** The name of the value in each row. */
  key: string;
  label: string;
  /** Lines numbers up on the right. */
  numeric?: boolean;
  /** This column names its row. */
  head?: boolean;
  /** The heading is only read out, for a column of buttons. */
  hidden?: boolean;
  /** Makes the heading a link that sorts by it. */
  href?: string;
  /** How the table is sorted by this column now. */
  sort?: "up" | "down";
};
export type TableRow = { [column: string]: ReactNode };

/** A table. In a narrow place each row becomes a card with its labels. */
export function Table({
  caption = "Study time by subject",
  columns = [
    { key: "subject", label: "Subject", head: true },
    { key: "sessions", label: "Sessions", numeric: true },
    { key: "hours", label: "Hours", numeric: true },
  ],
  rows = [
    { subject: "Biology", sessions: 12, hours: 9.5 },
    { subject: "Physics", sessions: 8, hours: 6 },
    { subject: "History", sessions: 5, hours: 3.5 },
  ],
  showCaption = false,
  plain = false,
  wrap = false,
  stripes = false,
  sticky = false,
  height,
  ...rest
}: BasicProps & {
  /** Names the table for screen readers. */
  caption?: string;
  /** Up to 40 columns. */
  columns?: TableColumn[];
  /** Up to 2,000 rows, each with a value for every column key. */
  rows?: TableRow[];
  showCaption?: boolean;
  /** Stays a table in a narrow place too, and scrolls. */
  plain?: boolean;
  /** With plain: long texts wrap, for a table of sentences. */
  wrap?: boolean;
  /** A fill on every second row. */
  stripes?: boolean;
  /** The headings stay in sight while the rows scroll. */
  sticky?: boolean;
  /** Greatest height in pixels, 80 to 4000. The rows scroll in it. */
  height?: number;
}) {
  const most =
    typeof height === "number" && height > 0
      ? basicNum(height, 80, 4000, 420)
      : undefined;
  const heads = basicList<TableColumn>(columns, 40);
  return (
    <div
      {...basicProps("cu-table", rest, {
        ...(most ? { "--cu-table-height": most + "px" } : {}),
      } as CSSProperties)}
      data-plain={plain ? "" : undefined}
      data-wrap={wrap ? "" : undefined}
      data-stripes={stripes ? "" : undefined}
      data-sticky={sticky ? "" : undefined}
      data-scroll={most ? "" : undefined}
      {...(plain || most
        ? { tabIndex: 0, role: "region", "aria-label": caption }
        : undefined)}
    >
      {/* The roles are spelled out, as cards would lose them in some browsers. */}
      <table role="table">
        <caption className={showCaption ? undefined : "cu-said"}>
          {caption}
        </caption>
        <thead role="rowgroup">
          <tr role="row">
            {heads.map((column, i) => {
              const link = cleanHref(column.href);
              return (
                <th
                  key={i}
                  role="columnheader"
                  scope="col"
                  data-numeric={column.numeric ? "" : undefined}
                  aria-sort={
                    column.sort === "up"
                      ? "ascending"
                      : column.sort === "down"
                        ? "descending"
                        : undefined
                  }
                >
                  {column.hidden ? (
                    <span className="cu-said">{column.label}</span>
                  ) : link ? (
                    <a href={link}>{column.label}</a>
                  ) : (
                    column.label
                  )}
                </th>
              );
            })}
          </tr>
        </thead>
        <tbody role="rowgroup">
          {basicList<TableRow>(rows, 2000).map((row, i) => (
            <tr key={i} role="row">
              {heads.map((column, n) => {
                const shared = {
                  "data-label":
                    column.hidden || column.head ? undefined : column.label,
                  "data-numeric": column.numeric ? "" : undefined,
                };
                const cell = {}.hasOwnProperty.call(row, column.key)
                  ? row[column.key]
                  : null;
                return column.head ? (
                  <th key={n} role="rowheader" scope="row" {...shared}>
                    {cell}
                  </th>
                ) : (
                  <td key={n} role="cell" {...shared}>
                    {cell}
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/* ------------------------------------------------------ Card and Section */

type RegionProps = BasicProps & {
  title?: string;
  /** A quieter line under the title. */
  note?: string;
  /** Buttons or links beside the title. */
  actions?: ReactNode;
  children?: ReactNode;
  /** Heading level of the title, 1 to 4. */
  level?: 1 | 2 | 3 | 4;
};

function Region({
  base,
  title,
  note,
  actions,
  children,
  level,
  marks,
  ...rest
}: RegionProps & {
  base: string;
  marks?: Record<`data-${string}`, string | undefined>;
}) {
  const id = useId();
  const Title = headingOf(level, 2);
  return (
    <section
      {...basicProps(base, rest)}
      {...marks}
      aria-labelledby={title ? id : undefined}
    >
      {(title || actions) && (
        <div className="cu-head">
          <div>
            {title && <Title id={id}>{title}</Title>}
            {note && <p>{note}</p>}
          </div>
          {actions && <div className="cu-acts">{actions}</div>}
        </div>
      )}
      {children}
    </section>
  );
}

/** A solid surface for one subject. */
export function Card({
  title = "This week",
  note,
  actions,
  children,
  level,
  size,
  look,
  ...rest
}: RegionProps & {
  /** l is for the top of a page: a large title and more room. */
  size?: "m" | "l";
  /** bare is only the fill, the corners and the shadow, with no layout. */
  look?: "plate" | "bare";
}) {
  return (
    <Region
      base="cu-plate"
      marks={{
        "data-size": size === "l" ? "l" : undefined,
        "data-look": look === "bare" ? "bare" : undefined,
      }}
      {...{ title, note, actions, children, level }}
      {...rest}
    />
  );
}

/** Content under a heading, straight on the page. */
export function Section({
  title = "Recent notes",
  note,
  actions,
  children,
  level,
  ...rest
}: RegionProps) {
  return (
    <Region
      base="cu-section"
      {...{ title, note, actions, children, level }}
      {...rest}
    />
  );
}

/* ---------------------------------------------------------------- Mosaic */

/**
 * A dotted ground with squares of color that drift over it, for a hero or an
 * empty page. Put a Card on it: words are hard to read on the squares.
 */
export function Mosaic({
  children,
  pattern,
  values,
  blend,
  cell,
  strength,
  clear,
  look,
  paused = false,
  ...rest
}: BasicProps & {
  children?: ReactNode;
  /** none leaves only the dots. */
  pattern?:
    | "rings"
    | "scatter"
    | "stream"
    | "skyline"
    | "burst"
    | "terrain"
    | "stairs"
    | "dusk"
    | "none";
  /** Draws one column for each number in place of a pattern. */
  values?: number[];
  /** The second color. The squares run from color to this one. */
  blend?: string;
  /** Size of a square in pixels, 6 to 24. */
  cell?: number;
  /** How strong the squares are, 0.1 to 1. */
  strength?: number;
  /**
   * hero is a box with its words in the middle. ground lays nothing out, for a
   * layout of your own. flat has no fill, corners or shadow either.
   */
  look?: "hero" | "ground" | "flat";
  /** Keeps the squares away from one side, or from the middle. */
  clear?: "left" | "right" | "top" | "bottom" | "middle";
  paused?: boolean;
}) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const handle = useRef<MosaicHandle | null>(null);
  const second = basicColor(blend);
  const options = { pattern, values, cell, strength, paused };
  const latest = useRef(options);
  // A list written in place is a new one each time, so it is compared as text.
  const key = JSON.stringify(options);
  useEffect(() => {
    latest.current = options;
  });
  useEffect(() => {
    handle.current?.update(latest.current);
  }, [key]);
  useEffect(() => {
    if (!canvas.current) return;
    const mosaic = mountMosaic(canvas.current, latest.current);
    handle.current = mosaic;
    return () => {
      mosaic.destroy();
      handle.current = null;
    };
  }, []);
  return (
    <div
      {...basicProps(
        "cu-mosaic",
        rest,
        (second ? { "--cu-blend": second } : {}) as CSSProperties,
      )}
      data-look={look === "ground" || look === "flat" ? look : undefined}
      data-clear={
        ["left", "right", "top", "bottom", "middle"].includes(clear!)
          ? clear
          : undefined
      }
      data-cu-live=""
    >
      <canvas ref={canvas} data-cu-squares="" aria-hidden="true" />
      {children}
    </div>
  );
}

/* ------------------------------------------------------------ EmptyState */

/** What to show when there is nothing yet: a picture, words and one action. */
export function EmptyState({
  icon,
  title = "No notes yet",
  children,
  action,
  level,
  size,
  look,
  ...rest
}: BasicProps & {
  /** An icon or a picture above the title. */
  icon?: ReactNode;
  title?: string;
  children?: ReactNode;
  /** One button or link. */
  action?: ReactNode;
  /** Heading level of the title, 1 to 4. */
  level?: 1 | 2 | 3 | 4;
  /** l is for a page with nothing else on it. */
  size?: "m" | "l";
  /** bare has no tint behind the picture. */
  look?: "tint" | "bare";
}) {
  const Title = headingOf(level, 2);
  return (
    <div
      {...basicProps("cu-empty", rest)}
      data-size={size === "l" ? "l" : undefined}
      data-look={look === "bare" ? "bare" : undefined}
    >
      {icon !== undefined && <span aria-hidden="true">{icon}</span>}
      <Title>{title}</Title>
      {children !== undefined && <div>{children}</div>}
      {action !== undefined && <div className="cu-acts">{action}</div>}
    </div>
  );
}

/* ------------------------------------------------------------ Pagination */

// 1 … 4 5 6 … 20: the ends, and the pages around this one. 0 is a gap.
function pageList(page: number, pages: number) {
  const out: number[] = [];
  for (let i = 1; i <= pages; i++)
    if (i === 1 || i === pages || Math.abs(i - page) <= 1) out.push(i);
    else if (out[out.length - 1]) out.push(0);
  return out;
}

/** Links to the other pages of a list. */
export function Pagination({
  page = 1,
  pages = 0,
  href,
  prevHref,
  nextHref,
  prevLabel = "Previous",
  nextLabel = "Next",
  label = "Pages",
  look,
  onPage,
  ...rest
}: BasicProps & {
  /** The page that is shown, counted from 1. */
  page?: number;
  /** How many there are. 0 when nobody knows: only the two ends are shown. */
  pages?: number;
  /** The address of a page, with {page} where its number goes. */
  href?: string;
  /** The page before, for lists that are not numbered. */
  prevHref?: string;
  nextHref?: string;
  prevLabel?: string;
  nextLabel?: string;
  /** Names the links for screen readers. */
  label?: string;
  /** soft fills the two ends and puts them at the edges. */
  look?: "plain" | "soft";
  /** Without addresses the pages are buttons, and call this. */
  onPage?: (page: number) => void;
}) {
  const all = Math.round(basicNum(pages, 0, 1e6, 0));
  const now = Math.round(basicNum(page, 1, Math.max(1, all || 1e6), 1));
  const to = (n: number) =>
    typeof href === "string"
      ? cleanHref(href.replace(/\{page\}/g, String(n)))
      : undefined;
  const one = (
    n: number,
    words: ReactNode,
    link: string | undefined,
    extra: { rel?: "prev" | "next"; "aria-current"?: "page" } = {},
  ) => {
    const { rel, ...shared } = extra;
    return link ? (
      <a href={link} rel={rel} {...shared}>
        {words}
      </a>
    ) : (
      <button
        type="button"
        data-rel={rel}
        disabled={n < 1 || (all > 0 && n > all)}
        {...shared}
        onClick={() => onPage?.(n)}
      >
        {words}
      </button>
    );
  };
  const before = cleanHref(prevHref) ?? (now > 1 ? to(now - 1) : undefined);
  const after =
    cleanHref(nextHref) ?? (all && now < all ? to(now + 1) : undefined);
  // With addresses, an end that leads nowhere is left out. Buttons stay.
  const links = !!(href || prevHref || nextHref);
  return (
    <nav
      {...basicProps("cu-pages", rest, undefined, "tick")}
      aria-label={label}
      data-look={look === "soft" ? "soft" : undefined}
    >
      {(!links || before) && one(now - 1, prevLabel, before, { rel: "prev" })}
      {all > 0 && (
        <ol>
          {pageList(now, all).map((n, i) => (
            <li key={i}>
              {n ? (
                one(n, n, to(n), n === now ? { "aria-current": "page" } : {})
              ) : (
                <span aria-hidden="true">…</span>
              )}
            </li>
          ))}
        </ol>
      )}
      {(!links || after) && one(now + 1, nextLabel, after, { rel: "next" })}
    </nav>
  );
}

/** Asks for the next part of a list. */
export function LoadMore({
  label = "Show more",
  href,
  loading = false,
  auto = false,
  onMore,
  ...rest
}: BasicProps & {
  label?: string;
  /** A full page with the next part, for when there is no script. */
  href?: string;
  /** The next part is on its way. */
  loading?: boolean;
  /** Asks by itself when it comes into view. Not with an href. */
  auto?: boolean;
  onMore?: () => void;
}) {
  const box = useRef<HTMLDivElement>(null);
  const ask = useRef(onMore);
  useEffect(() => {
    ask.current = onMore;
  });
  const link = cleanHref(href);
  useEffect(() => {
    if (!auto || loading || link || !box.current) return;
    const watch = new IntersectionObserver((entries) => {
      // A slow page gets several reports at once. The last one is true now.
      const entry = entries[entries.length - 1];
      if (entry.isIntersecting) ask.current?.();
    });
    watch.observe(box.current);
    return () => watch.disconnect();
  }, [auto, loading, link]);
  const shared = { "aria-busy": loading || undefined };
  return (
    <div {...basicProps("cu-more", rest, undefined, "click")} ref={box}>
      {link ? (
        <a href={link} {...shared}>
          {label}
        </a>
      ) : (
        <button
          type="button"
          {...shared}
          onClick={() => {
            if (!loading) onMore?.();
          }}
        >
          {label}
        </button>
      )}
    </div>
  );
}

/* -------------------------------------------------------------- Progress */

const tones = ["accent", "success", "warning", "danger", "info"] as const;
const shareOf = (value: unknown, max: unknown) => {
  const top = basicNum(max, 1e-9, 1e12, 100);
  return Math.round((basicNum(value, 0, top, 0) / top) * 100);
};

/** How far something is, as a bar. */
export function ProgressBar({
  label = "Uploading",
  value,
  max = 100,
  text,
  tone,
  hideLabel = false,
  ...rest
}: BasicProps & {
  label?: string;
  /** Leave it out while nobody knows how long it takes. */
  value?: number;
  max?: number;
  /** Written in place of the percentage, such as "12 of 40 pages". */
  text?: string;
  tone?: "accent" | "success" | "warning" | "danger" | "info";
  /** The label is only read out. */
  hideLabel?: boolean;
}) {
  const id = useId();
  const known = typeof value === "number" && Number.isFinite(value);
  const share = shareOf(value, max);
  const words = text ?? (known ? share + "%" : "");
  return (
    <div
      {...basicProps("cu-progress", rest)}
      data-tone={basicOne(tone, tones, "accent")}
    >
      <label htmlFor={id} className={hideLabel ? "cu-said" : undefined}>
        {label}
        {words && <small> {words}</small>}
      </label>
      <progress id={id} max={100} value={known ? share : undefined}>
        {words}
      </progress>
    </div>
  );
}

/** How far something is, as a circle. What is inside replaces the number. */
export function ProgressRing({
  label = "Daily goal",
  value = 0,
  max = 100,
  text,
  tone,
  size,
  children,
  ...rest
}: BasicProps & {
  /** Names it for screen readers. */
  label?: string;
  value?: number;
  max?: number;
  /** Read out in place of the percentage. */
  text?: string;
  tone?: "accent" | "success" | "warning" | "danger" | "info";
  /** Width and height in pixels, 24 to 400. Default 64. */
  size?: number;
  children?: ReactNode;
}) {
  const share = shareOf(value, max);
  return (
    <div
      {...basicProps("cu-progressring", rest, {
        "--cu-size": basicNum(size, 24, 400, 64) + "px",
      } as CSSProperties)}
      data-tone={basicOne(tone, tones, "accent")}
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={share}
      aria-valuetext={text ?? share + "%"}
    >
      <svg viewBox="0 0 36 36" aria-hidden="true">
        <circle cx="18" cy="18" r="15.5" />
        {share > 0 && (
          <circle
            cx="18"
            cy="18"
            r="15.5"
            pathLength="100"
            strokeDasharray={share + " 100"}
          />
        )}
      </svg>
      <span>{children ?? share + "%"}</span>
    </div>
  );
}

/* -------------------------------------------------------------- Skeleton */

/** Holds the place of something that is loading. */
export function Skeleton({
  shape,
  count = shape === "block" ? 1 : 3,
  height,
  label = "Loading",
  ...rest
}: BasicProps & {
  /** Lines of text, rows with a picture, cards, or one block. */
  shape?: "lines" | "rows" | "cards" | "block";
  /** Height of a block in pixels, 16 to 2000. Default 160. */
  height?: number;
  /** How many, 1 to 30. */
  count?: number;
  /** Read out by screen readers. */
  label?: string;
}) {
  return (
    <div
      {...basicProps("cu-bones", rest, {
        ...(height
          ? { "--cu-bone-height": basicNum(height, 16, 2000, 160) + "px" }
          : {}),
      } as CSSProperties)}
      data-shape={basicOne(shape, ["lines", "rows", "cards", "block"], "lines")}
      role="status"
    >
      <span className="cu-said">{label}</span>
      {Array.from({ length: Math.round(basicNum(count, 1, 30, 3)) }, (_, i) => (
        <i key={i} aria-hidden="true" />
      ))}
    </div>
  );
}

/* -------------------------------------------------- KeyHint and the rest */

/** A shortcut, one cap for each key. */
export function KeyHint({
  keys = ["Ctrl", "K"],
  ...rest
}: BasicProps & {
  /** The keys that are pressed together. */
  keys?: string[];
}) {
  return (
    <kbd {...basicProps("cu-keys", rest)}>
      {(Array.isArray(keys) ? keys : [])
        .slice(0, 8)
        .filter((key) => typeof key === "string" || typeof key === "number")
        .map((key, i) => (
          <kbd key={i}>{key}</kbd>
        ))}
    </kbd>
  );
}

export type Crumb = {
  label: string;
  href?: string;
};

/** The way to this page. The last step is the page itself. */
export function Breadcrumbs({
  items = [
    { label: "Notes", href: "/notes" },
    { label: "Biology", href: "/notes/biology" },
    { label: "Cell structure" },
  ],
  label = "Breadcrumb",
  ...rest
}: BasicProps & {
  /** Up to 20 steps. */
  items?: Crumb[];
  /** Names the links for screen readers. */
  label?: string;
}) {
  const list = basicList<Crumb>(items, 20);
  return (
    <nav {...basicProps("cu-crumbs", rest)} aria-label={label}>
      <ol>
        {list.map((item, i) => {
          const link = cleanHref(item.href);
          return (
            <li key={i}>
              {i === list.length - 1 ? (
                <span aria-current="page">{item.label}</span>
              ) : link ? (
                <a href={link}>{item.label}</a>
              ) : (
                <span>{item.label}</span>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}

export type Fact = {
  label: string;
  value: ReactNode;
  /** Written small after the value, such as "min". */
  unit?: string;
};

/** Labels and their values. */
export function Facts({
  items = [
    { label: "Subject", value: "Biology" },
    { label: "Pages", value: 12 },
    { label: "Time", value: 45, unit: "min" },
  ],
  look,
  ...rest
}: BasicProps & {
  /** Up to 60 pairs. One with no value is left out. */
  items?: Fact[];
  /**
   * list puts them in two columns, and fit makes the first one as wide as the
   * longest label. tiles gives each a block.
   */
  look?: "list" | "fit" | "tiles";
}) {
  return (
    <dl
      {...basicProps("cu-facts", rest)}
      data-look={look === "tiles" || look === "fit" ? look : undefined}
    >
      {basicList<Fact>(items, 60)
        .filter(({ value }) => value !== undefined && value !== null)
        .map((item, i) => (
          <div key={i}>
            <dt>{item.label}</dt>
            <dd>
              {item.value}
              {item.unit && <small> {item.unit}</small>}
            </dd>
          </div>
        ))}
    </dl>
  );
}

/* ------------------------------------------------------------ Disclosure */

/**
 * A part that opens and closes on the browser's own details element, so it
 * works before any script. Give several the same name to keep one open.
 */
export function Disclosure({
  title = "Details",
  note,
  icon,
  count,
  open = false,
  look,
  name,
  children = "More about this.",
  onToggle,
  ...rest
}: BasicProps & {
  title?: string;
  /** A second line under the title. */
  note?: string;
  icon?: ReactNode;
  /** A small number at the end. */
  count?: number;
  /** Whether it starts open. */
  open?: boolean;
  /** plain is a row, filled a soft block, card a surface of its own. */
  look?: "plain" | "filled" | "card";
  /** Those with the same name close each other. */
  name?: string;
  children?: ReactNode;
  /** Called with true when it opens. */
  onToggle?: (open: boolean) => void;
}) {
  const box = useRef<HTMLDetailsElement>(null);
  const tell = useRef(onToggle);
  useEffect(() => {
    tell.current = onToggle;
  });
  // The browser tells once more when it starts open. That is no news.
  const was = useRef(open);
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const toggled = () => {
      if (el.open === was.current) return;
      was.current = el.open;
      tell.current?.(el.open);
    };
    el.addEventListener("toggle", toggled);
    return () => el.removeEventListener("toggle", toggled);
  }, []);
  const tally = basicCount(count);
  return (
    <details
      {...basicProps("cu-details", rest, undefined, "tick")}
      ref={box}
      open={open}
      // React 18 does not know name on details and passes it on as it is.
      {...{ name }}
      data-look={basicOne(look, ["plain", "filled", "card"], "plain")}
    >
      <summary>
        {icon}
        <span>
          {title}
          {note && <small>{note}</small>}
        </span>
        {tally > 0 && <b>{tally}</b>}
      </summary>
      <div>{children}</div>
    </details>
  );
}

/* ------------------------------------------------------------- DotFigure */

/**
 * A number or a small chart made of dots, drawn once as SVG. It needs no
 * script. For charts with a title, axes and values to point at, use DotBars,
 * DotArea and DotGauge.
 */
export function DotFigure({
  kind,
  text = "24",
  values = [3, 5, 2, 8, 6, 9, 4],
  rows = 8,
  share = 0.7,
  label,
  ...rest
}: BasicProps & {
  /** number writes text, bars and line draw values, gauge draws share. */
  kind?: "number" | "bars" | "line" | "gauge";
  /** Digits and : . , - / % */
  text?: string;
  /** Up to 200 numbers. */
  values?: number[];
  /** How many dots high bars and line are, 4 to 40. */
  rows?: number;
  /** From 0 to 1. */
  share?: number;
  /** What it shows, in words. Left out, screen readers pass over a chart. */
  label?: string;
}) {
  const look = basicOne(kind, ["number", "bars", "line", "gauge"], "number");
  const shape = dotShape(look, { text, values, rows, share });
  const name = label ?? (look === "number" ? String(text) : "");
  return (
    <svg
      {...basicProps("cu-dotfig", rest)}
      data-kind={look}
      viewBox={`0 0 ${shape.width} ${shape.height}`}
      role={name ? "img" : undefined}
      aria-label={name || undefined}
      aria-hidden={name ? undefined : true}
    >
      {(["off", "on", "top"] as const).map(
        (layer) =>
          shape[layer] && (
            <path key={layer} data-dots={layer} d={shape[layer]} />
          ),
      )}
    </svg>
  );
}

/* ------------------------------------------------------------------ Stat */

const trendWords = { up: "Up ", down: "Down ", flat: "Unchanged, " } as const;

/** One large figure, how it changed, and a note. */
export function Stat({
  label = "Study time",
  value = 24,
  unit,
  change,
  trend,
  tone,
  note,
  look,
  ...rest
}: BasicProps & {
  label?: string;
  value?: number | string;
  /** Written small after the figure, such as "h". */
  unit?: string;
  /** How much it changed, such as "12%". */
  change?: string;
  /** Draws an arrow before the change. */
  trend?: "up" | "down" | "flat";
  /** Colors the change. Less can be good as well. */
  tone?: "good" | "bad";
  /** Written after the change, such as "than last week". */
  note?: string;
  /** dots writes the figure in dots, as far as they have its signs. */
  look?: "dots" | "text";
}) {
  const text = String(value);
  const dots =
    look !== "text" &&
    text.length <= 40 &&
    text !== "" &&
    [...text].every((sign) => ({}).hasOwnProperty.call(dotSigns, sign));
  const way = basicOne(trend, ["up", "down", "flat", ""], "");
  return (
    <div {...basicProps("cu-stat", rest)}>
      <span>{label}</span>
      <div>
        {dots ? <DotFigure text={text} /> : <strong>{text}</strong>}
        {unit && <small>{unit}</small>}
      </div>
      {(change || note) && (
        <p
          data-trend={(change && way) || undefined}
          data-tone={tone === "good" || tone === "bad" ? tone : undefined}
        >
          {change && (
            <b>
              {way && <span className="cu-said">{trendWords[way]}</span>}
              {change}
            </b>
          )}
          {change && note && " "}
          {note}
        </p>
      )}
    </div>
  );
}

/* ------------------------------------------------ PageHeader and Toolbar */

const barLooks = ["plain", "filled", "glass"] as const;
type BarProps = BasicProps & {
  /** filled is a soft fill, glass shows what scrolls under it. */
  look?: "plain" | "filled" | "glass";
  /** Stays at the top while the page scrolls. */
  sticky?: boolean;
};
const barMarks = ({ look, sticky }: BarProps) => {
  const kind = basicOne(look, barLooks, "plain");
  return {
    "data-look": kind === "plain" ? undefined : kind,
    "data-sticky": sticky ? "" : undefined,
  };
};

/** The title of a page, with what can be done on it. */
export function PageHeader({
  title = "Notes",
  note,
  before,
  actions,
  children,
  level,
  look,
  sticky = false,
  ...rest
}: BarProps & {
  title?: string;
  /** A quieter line under the title. */
  note?: string;
  /** Above the title, such as Breadcrumbs. */
  before?: ReactNode;
  /** Buttons or links beside the title. */
  actions?: ReactNode;
  /** Under the title, such as a Toolbar. */
  children?: ReactNode;
  /** Heading level of the title, 1 to 4. */
  level?: 1 | 2 | 3 | 4;
}) {
  const Title = headingOf(level, 1);
  return (
    <header
      {...basicProps("cu-pagehead", rest)}
      {...barMarks({ look, sticky })}
    >
      {before}
      <div className="cu-head">
        <div>
          <Title>{title}</Title>
          {note && <p>{note}</p>}
        </div>
        {actions && <div className="cu-acts">{actions}</div>}
      </div>
      {children}
    </header>
  );
}

/**
 * A row of controls, such as the filters above a list. With look="glass" and
 * sticky it is a navigation bar: put SlidingTabs in it.
 */
export function Toolbar({
  title,
  href,
  children,
  end,
  label,
  look,
  sticky = false,
  ...rest
}: BarProps & {
  /** Words at the start, such as the name of a site. */
  title?: string;
  /** Makes those words a link. */
  href?: string;
  children?: ReactNode;
  /** What stands at the far side. */
  end?: ReactNode;
  /** Names the row for screen readers. */
  label?: string;
}) {
  const link = cleanHref(href);
  return (
    <div
      {...basicProps("cu-toolbar", rest)}
      {...barMarks({ look, sticky })}
      role={label ? "group" : undefined}
      aria-label={label}
    >
      {title && <strong>{link ? <a href={link}>{title}</a> : title}</strong>}
      {children}
      {end && (
        <div className="cu-acts" data-end="">
          {end}
        </div>
      )}
    </div>
  );
}

/* ----------------------------------------------------------------- Steps */

export type StepItem = {
  label: string;
  /** A second line under the label. */
  note?: string;
  /** Leads back to that step. */
  href?: string;
};

/** Where someone is in a few steps, such as signing up. */
export function Steps({
  label = "Progress",
  items = [{ label: "Account" }, { label: "Profile" }, { label: "Review" }],
  current = 1,
  direction,
  ...rest
}: BasicProps & {
  /** Names the steps for screen readers. */
  label?: string;
  /** Up to 20 steps. */
  items?: StepItem[];
  /** The step someone is at, counted from 0. The ones before it are done. */
  current?: number;
  direction?: "across" | "down";
}) {
  const list = basicList<StepItem>(items, 20);
  const now = Math.round(basicNum(current, 0, list.length, 0));
  return (
    <ol
      {...basicProps("cu-stepper", rest)}
      aria-label={label}
      data-flow={direction === "down" ? "down" : undefined}
    >
      {list.map((item, i) => {
        const link = cleanHref(item.href);
        return (
          <li
            key={i}
            data-done={i < now ? "" : undefined}
            aria-current={i === now ? "step" : undefined}
          >
            <span>
              {link ? <a href={link}>{item.label}</a> : item.label}
              {i < now && <span className="cu-said"> (done)</span>}
              {item.note && <small>{item.note}</small>}
            </span>
          </li>
        );
      })}
    </ol>
  );
}
