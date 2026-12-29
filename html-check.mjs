// Every piece of HTML in HTML.md, in real browsers, under a content security
// policy that forbids inline scripts and styles.
//   node html-check.mjs                    Chrome, WebKit (Safari) and Firefox
//   BROWSERS=chromium node html-check.mjs  one engine
// In Chrome each piece is audited with axe-core in dark and light mode, must
// fit a phone, and must look the same with the small css files as with styles.min.css. In all three
// the parts are used with html.js, and as a form with no script at all.
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { createServer } from "node:http";
import { createRequire } from "node:module";
import { dirname, extname, join, normalize } from "node:path";
import { fileURLToPath } from "node:url";
import { chromium, firefox, webkit } from "playwright";

const root = dirname(fileURLToPath(import.meta.url));
const pkg = join(root, "package");
const axe = readFileSync(
  createRequire(import.meta.url).resolve("axe-core/axe.min.js"),
  "utf8",
);

// A part is a heading, the names of its css files and its HTML.
const parts = new Map();
for (const section of readFileSync(join(root, "HTML.md"), "utf8")
  .split(/^## /m)
  .slice(1)) {
  const name = section.slice(0, section.indexOf("\n")).trim();
  const html = [...section.matchAll(/```html\n([\s\S]*?)```/g)]
    .map((m) => m[1])
    .join("\n");
  const css = [...section.matchAll(/`(css\/[\w-]+\.css)`/g)].map((m) => m[1]);
  if (html) parts.set(name, { css, html });
}
assert.ok(parts.size > 30, "found " + parts.size + " parts in HTML.md");
const styles = readFileSync(join(pkg, "styles.css"), "utf8");
for (const [name, { css, html }] of parts) {
  assert.ok(css.length, name + " names its css file");
  for (const file of css)
    assert.ok(existsSync(join(pkg, file)), name + ": no file " + file);
  for (const [, list] of html.matchAll(/class="([^"]+)"/g))
    for (const word of list.split(/\s+/))
      assert.ok(styles.includes("." + word), name + ": no style for ." + word);
}

// A part with others in it needs their files too, as HTML.md says.
const inside = {
  "cu-btn": "css/button.css",
  "cu-input": "css/text-field.css",
  "cu-plate": "css/card.css",
};
const filesOf = ({ css, html }) => [
  ...Object.keys(inside)
    .filter((word) => html.includes(`class="${word}`))
    .map((word) => inside[word]),
  ...css,
];

const escape = (text) => text.replace(/&/g, "&amp;").replace(/</g, "&lt;");
const page = (query) => {
  const wanted = query.get("part");
  const chosen = wanted
    ? wanted.split(",").map((name) => parts.get(name))
    : [...parts.values()];
  const css = query.has("split")
    ? ["css/base.css", ...new Set(chosen.flatMap(filesOf))]
    : ["styles.min.css"];
  const body = chosen.map((part) => part.html).join("\n");
  return `<!DOCTYPE html>
<html lang="en" data-cap-mode="${escape(query.get("mode") ?? "light")}">
<head><meta charset="utf-8"><title>Parts</title>
<meta name="viewport" content="width=device-width">
<link rel="stylesheet" href="/page.css">
${css.map((file) => `<link rel="stylesheet" href="/${file}">`).join("\n")}
${query.has("script") ? '<script type="module" src="/html.js"></script>' : ""}
</head><body><main>${
    query.has("form")
      ? `<form method="post" action="/echo">${body}<button id="send">Send</button></form>`
      : body
  }</main></body></html>`;
};
const kinds = { ".js": "text/javascript", ".css": "text/css" };
const server = createServer((request, response) => {
  const url = new URL(request.url, "http://x");
  const path = normalize(url.pathname);
  const html = (text) => {
    response.setHeader("content-type", "text/html; charset=utf-8");
    response.setHeader(
      "content-security-policy",
      "default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self' blob:; form-action 'self'",
    );
    response.end(text);
  };
  if (request.method === "POST") {
    let body = "";
    request.on("data", (piece) => (body += piece));
    request.on("end", () =>
      html(`<!DOCTYPE html><title>Sent</title><pre>${escape(path)}
${escape(body)}</pre>`),
    );
  } else if (path === "/") html(page(url.searchParams));
  else if (path === "/page.css") {
    response.setHeader("content-type", "text/css");
    response.end(
      "body { margin: 0; padding: 16px; background: var(--cap-bg); color: var(--cap-fg); font: 16px/1.5 system-ui, sans-serif } main > * + * { margin-top: 16px }",
    );
  } else if (path.startsWith("/covers/")) {
    response.setHeader("content-type", "image/svg+xml");
    response.end(
      '<svg xmlns="http://www.w3.org/2000/svg" width="80" height="60"><rect width="80" height="60" fill="#4a7fb5"/></svg>',
    );
  } else if (extname(path) in kinds && existsSync(join(pkg, path))) {
    response.setHeader("content-type", kinds[extname(path)]);
    response.end(readFileSync(join(pkg, path)));
  } else if (extname(path)) {
    response.statusCode = path === "/favicon.ico" ? 204 : 404;
    response.end();
  } else html(`<!DOCTYPE html><title>Page</title><pre>${escape(path)}</pre>`);
});
await new Promise((done) => server.listen(0, "127.0.0.1", done));
const base = `http://127.0.0.1:${server.address().port}`;
const address = (options) => base + "/?" + new URLSearchParams(options);

// Runs in the page: entrance motion ends before anything is measured.
const settle = () => {
  for (const motion of document.getAnimations())
    if (
      motion.effect.getComputedTiming().iterations !== Infinity &&
      motion.animationName !== "cu-toastie-out"
    )
      motion.finish();
};
const look = () =>
  [...document.querySelectorAll("main *")].map((el) => {
    const css = getComputedStyle(el);
    return [
      el.tagName,
      el.className.baseVal ?? el.className,
      el.offsetWidth ?? 0,
      el.offsetHeight ?? 0,
      css.color,
      css.backgroundColor,
      css.fontSize,
      css.display,
      css.position,
    ].join(" ");
  });
const show = () => {
  for (const el of document.querySelectorAll("[popover]")) el.showPopover();
  for (const el of document.querySelectorAll("dialog")) el.showModal();
};

const found = [];
async function audit(p, name, mode) {
  await p.evaluate(settle);
  await p.evaluate(axe);
  const { violations } = await p.evaluate(() =>
    window.axe.run(document, {
      runOnly: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"],
    }),
  );
  for (const v of violations)
    found.push(
      `${name} (${mode}): ${v.id} ${v.help}\n    ` +
        v.nodes
          .slice(0, 3)
          .map((n) => {
            const d = n.any[0]?.data;
            return (
              n.html.replace(/\s+/g, " ").slice(0, 140) +
              (d?.contrastRatio
                ? ` [${d.fgColor} on ${d.bgColor}, ${d.contrastRatio}:1]`
                : "")
            );
          })
          .join("\n    "),
    );
}

async function looks(p, name) {
  for (const mode of ["dark", "light"]) {
    await p.goto(address({ part: name, mode }));
    await audit(p, name, mode);
    if (/<dialog|popover/.test(parts.get(name).html)) {
      await p.evaluate(show);
      await audit(p, name + ", open", mode);
    }
  }
  await p.goto(address({ part: name }));
  await p.evaluate(settle);
  const whole = await p.evaluate(look);
  await p.goto(address({ part: name, split: "" }));
  await p.evaluate(settle);
  const split = await p.evaluate(look);
  const at = split.findIndex((line, n) => line !== whole[n]);
  if (at >= 0)
    found.push(
      `${name}: looks different with its own css\n    styles.min.css: ${whole[at]}\n    split:      ${split[at]}`,
    );
  await p.setViewportSize({ width: 340, height: 700 });
  await p.goto(address({ part: name, script: "" }));
  const width = await p.evaluate(() => document.documentElement.scrollWidth);
  if (width > 340) found.push(`${name}: ${width}px wide on a phone of 340px`);
  await p.setViewportSize({ width: 1000, height: 800 });
}

// What people do with the parts when html.js is on the page.
const uses = {
  async Dialog(p) {
    const modal = (is) =>
      p.waitForFunction(
        (is) => document.querySelector("#invite").matches(":modal") === is,
        is,
      );
    const open = async () => {
      await p.getByRole("button", { name: "Invite people" }).click();
      await modal(true);
    };
    await open();
    await p.getByRole("button", { name: "Cancel" }).click();
    await modal(false);
    await open();
    await p.getByRole("button", { name: "Close" }).click();
    await modal(false);
    await open();
    await p.keyboard.press("Escape");
    await modal(false);
    await open();
    await p.mouse.click(4, 4);
    await modal(false);
    // One that a server sends open, as htmx puts it on the page.
    await p.evaluate(() => {
      const late = document.querySelector("#invite").cloneNode(true);
      late.id = "late";
      late.setAttribute("open", "");
      document.querySelector("main").append(late);
    });
    await p.waitForFunction(() =>
      document.querySelector("#late").matches(":modal"),
    );
    await p.locator("#late input").fill("ann@example.test");
    await p.locator("#late").getByRole("button", { name: "Send" }).click();
    await p.getByText("email=ann%40example.test").waitFor();
  },
  async Menu(p) {
    const button = p.getByRole("button", { name: "Account" });
    const focused = (text) =>
      p.waitForFunction(
        (text) => document.activeElement.textContent.trim() === text,
        text,
      );
    await button.click();
    await focused("Profile");
    await beside(p, button, p.locator("#account"));
    await p.keyboard.press("ArrowDown");
    await focused("Settings");
    await p.keyboard.press("End");
    await focused("Delete account");
    await p.keyboard.press("Escape");
    await focused("Account");
    assert.equal(await p.locator("#account").isVisible(), false);
    // It lines up with the start of the button, with its end when asked, and
    // the other way round where the text reads from the right.
    const side = async (align, dir) => {
      await p.evaluate(
        ([align, dir]) => {
          const list = document.getElementById("account");
          list.toggleAttribute("data-align", !!align);
          if (align) list.dataset.align = align;
          const menu = list.closest(".cu-menu");
          menu.dir = dir;
          // Room on both sides, or the list turns to the side that has some.
          menu.style.marginLeft = "320px";
        },
        [align, dir],
      );
      await button.click();
      await focused("Profile");
      await p.evaluate(settle);
      const edges = await p.evaluate(() => {
        const list = document.getElementById("account").getBoundingClientRect();
        const at = document
          .querySelector('[popovertarget="account"]')
          .getBoundingClientRect();
        return [
          Math.abs(list.left - at.left) < 2 ? "left" : "",
          Math.abs(list.right - at.right) < 2 ? "right" : "",
        ].join("");
      });
      await p.keyboard.press("Escape");
      await focused("Account");
      return edges;
    };
    assert.deepEqual(
      [
        await side("", "ltr"),
        await side("end", "ltr"),
        await side("", "rtl"),
        await side("end", "rtl"),
      ],
      ["left", "right", "right", "left"],
    );
    await side("", "ltr");
    await button.click();
    await p.getByRole("menuitem", { name: "Sign out" }).click();
    await p.getByText("/sign-out").waitFor();
    assert.match(await p.locator("pre").textContent(), /token=abc/);
  },
  async Popover(p) {
    const button = p.getByRole("button", { name: "Filters" });
    await button.click();
    await beside(p, button, p.locator("#filters"));
    await p.mouse.click(700, 600);
    await p.locator("#filters").waitFor({ state: "hidden" });
  },
  async Toast(p) {
    const send = (detail) =>
      p.evaluate(
        (detail) =>
          document.dispatchEvent(new CustomEvent("cap-toast", { detail })),
        detail,
      );
    const row = (text) => p.locator(".cu-toastie", { hasText: text });
    await row("The upload failed").getByLabel("Dismiss").click();
    await row("The upload failed").waitFor({ state: "detached" });
    // It waits while the pointer is over it.
    await p.mouse.move(0, 0);
    await send({ value: "Plain words" });
    await row("Plain words").waitFor();
    await send({ title: "Short", life: 0.2 });
    await row("Short").waitFor({ state: "attached" });
    await row("Short").waitFor({ state: "detached" });
    await send({ title: "Elsewhere", undo: "https://example.test/x" });
    await row("Elsewhere").waitFor();
    assert.equal(await row("Elsewhere").locator("form").count(), 0);
    await send({ title: "<b>Bold</b>", life: 0 });
    assert.equal(await row("<b>Bold</b>").locator("b").count(), 0);
    // Fields that are no list of names send nothing.
    await send({ title: "Odd", life: 0, undo: "/x", fields: "abc" });
    await row("Odd").waitFor();
    assert.equal(await row("Odd").locator("form input").count(), 0);
    await send({
      title: "Moved",
      life: 0,
      undo: "/notes/9/back",
      fields: { token: "abc" },
    });
    await row("Moved").getByRole("button", { name: "Undo" }).click();
    await p.getByText("/notes/9/back").waitFor();
    assert.match(await p.locator("pre").textContent(), /token=abc/);
  },
  async "Command list"(p) {
    const chosen = (text) =>
      p.waitForFunction((text) => {
        const input = document.querySelector('[role="combobox"]');
        const row = document.querySelector('[aria-selected="true"]');
        return (
          row?.textContent.includes(text) &&
          row.id === input.getAttribute("aria-activedescendant")
        );
      }, text);
    await p.getByRole("combobox").focus();
    await chosen("Cell structure");
    await p.keyboard.press("ArrowDown");
    await chosen("Photosynthesis");
    // New rows from a server.
    await p.evaluate(() => {
      const list = document.querySelector("#results");
      const row = list.lastElementChild.cloneNode(true);
      row.removeAttribute("id");
      row.setAttribute("aria-selected", "false");
      row.setAttribute("href", "/notes/3");
      row.textContent = "Osmosis";
      list.replaceChildren(row);
    });
    await chosen("Osmosis");
    await p.keyboard.press("Enter");
    await p.getByText("/notes/3").waitFor();
  },
  async "Text field"(p) {
    await p.locator("#title").fill("Cells");
    assert.equal(await p.locator("[data-count]").textContent(), "5/80");
    const show = p.getByRole("button", { name: "Show password" });
    await show.click();
    assert.equal(await p.locator("#pass").getAttribute("type"), "text");
    assert.equal(await show.getAttribute("aria-pressed"), "true");
    await show.click();
    assert.equal(await p.locator("#pass").getAttribute("type"), "password");
  },
  async Range(p) {
    await p.locator("#volume").focus();
    await p.keyboard.press("ArrowRight");
    assert.equal(await p.locator("output").textContent(), "41%");
  },
  async Number(p) {
    await p.evaluate(() => {
      window.heard = [];
      for (const type of ["input", "change"])
        document.addEventListener(type, () => window.heard.push(type));
    });
    const field = p.locator("#guests");
    const up = p.getByRole("button", { name: "Increase guests" });
    await up.click();
    assert.equal(await field.inputValue(), "5");
    assert.deepEqual(await p.evaluate(() => window.heard), ["input", "change"]);
    for (let i = 0; i < 6; i++) await up.click();
    assert.equal(await field.inputValue(), "9", "stops at max");
    await p.getByRole("button", { name: "Decrease guests" }).click();
    assert.equal(await field.inputValue(), "8");
  },
  // A full code stays in its boxes. The space after the last sign made the
  // field scroll, and Firefox kept it there.
  async Code(p) {
    const field = p.locator("#code");
    await field.click();
    await p.keyboard.type("123456");
    await p.keyboard.press("End");
    const full = () =>
      field.evaluate((input) => {
        const box = input.closest(".cu-input-box").getBoundingClientRect();
        const page = document.documentElement;
        return [
          input.scrollLeft,
          input.scrollWidth <= input.clientWidth,
          box.width,
          page.scrollWidth <= page.clientWidth,
        ];
      });
    assert.deepEqual(await full(), [0, true, 264, true]);
    await field.blur();
    assert.deepEqual(await full(), [0, true, 264, true]);
    // And it is written from the left, in a page of any direction.
    assert.equal(
      await field.evaluate((input) => {
        document.documentElement.dir = "rtl";
        return getComputedStyle(input).direction;
      }),
      "ltr",
    );
  },
  async "Search box"(p) {
    const clear = p.getByRole("button", { name: "Clear search" });
    await clear.click();
    assert.equal(await p.locator("#q").inputValue(), "");
    assert.equal(await p.evaluate(() => document.activeElement.id), "q");
    assert.equal(await clear.isVisible(), false, "nothing left to clear");
  },
  async "File drop"(p) {
    const file = (name, size) => ({
      name,
      mimeType: "image/png",
      buffer: Buffer.alloc(size, 1),
    });
    const input = p.locator("#cover");
    await input.evaluate((el) => (el.dataset.maxBytes = "2048"));
    await input.setInputFiles(file("big.png", 5000));
    assert.match(
      await p.locator('[role="alert"]').textContent(),
      /big\.png is 5 KB/,
    );
    assert.equal(await input.evaluate((el) => el.checkValidity()), false);
    await input.setInputFiles(file("small.png", 1000));
    assert.equal(await p.locator('[role="alert"]').textContent(), "");
    assert.equal(await input.evaluate((el) => el.checkValidity()), true);
    await p.evaluate(() => {
      const data = new DataTransfer();
      data.items.add(new File(["hello"], "note.png", { type: "image/png" }));
      document.querySelector(".cu-drop-area").dispatchEvent(
        new DragEvent("drop", {
          dataTransfer: data,
          bubbles: true,
          cancelable: true,
        }),
      );
    });
    assert.match(await p.locator(".cu-drop ul").textContent(), /note\.png/);
    assert.equal(await input.evaluate((el) => el.files[0].name), "note.png");
  },
  async "File drop,Range,Text field"(p) {
    // A form that is reset sends no event for its fields, but what stands
    // next to them follows, and a file that was refused is forgotten.
    await p.evaluate(() => {
      const form = document.createElement("form");
      const main = document.querySelector("main");
      form.append(...main.childNodes);
      main.append(form);
    });
    const read = () =>
      p.evaluate(() => [
        document.querySelector(".cu-range output").textContent,
        document.querySelector("small[data-count]").textContent,
        document.querySelectorAll(".cu-drop li").length,
        document.querySelector(".cu-drop [role=alert]").textContent,
        document.querySelector("#cover").checkValidity(),
      ]);
    const before = await read();
    assert.deepEqual(before.slice(2), [0, "", true]);
    await p.locator(".cu-range input").fill("70");
    await p.locator(".cu-input:has(small[data-count]) input").fill("Longer");
    await p.locator("#cover").evaluate((el) => (el.dataset.maxBytes = "10"));
    await p.locator("#cover").setInputFiles({
      name: "big.png",
      mimeType: "image/png",
      buffer: Buffer.alloc(5000, 1),
    });
    const after = await read();
    after.forEach((part, i) => assert.notEqual(part, before[i], "part " + i));
    // A reset that the page stops changes nothing, also not its own words.
    after[0] = "seventy";
    await p.evaluate(() => {
      const form = document.querySelector("form");
      document.querySelector(".cu-range output").textContent = "seventy";
      form.addEventListener("reset", (e) => e.preventDefault(), { once: true });
      form.reset();
      return new Promise((done) => setTimeout(done, 50));
    });
    assert.deepEqual(await read(), after);
    await p.evaluate(() => document.querySelector("form").reset());
    await p.waitForFunction(() =>
      document.querySelector("#cover").checkValidity(),
    );
    assert.deepEqual(await read(), before);
  },
  // In a narrow place the rows are cards. A heading that sorts stays in
  // sight, so that a key or a finger still reaches it.
  async Table(p) {
    const link = p.locator(".cu-table thead a");
    const size = async () => {
      const box = await link.boundingBox();
      return box.width > 20 && box.height > 10;
    };
    assert.equal(await size(), true, "in a wide place");
    await p.setViewportSize({ width: 380, height: 700 });
    await p.evaluate(settle);
    assert.equal(
      await p.evaluate(
        () => getComputedStyle(document.querySelector(".cu-table td")).display,
      ),
      "flex",
      "the rows are cards",
    );
    assert.equal(await size(), true, "in a narrow place");
    // The heading that does not sort is only read out there.
    const plain = await p
      .locator(".cu-table thead th", { hasText: "Subject" })
      .boundingBox();
    assert.ok(plain.width <= 1 && plain.height <= 1);
    await link.focus();
    assert.equal(await size(), true);
  },
  async Notice(p) {
    await p.getByRole("button", { name: "Dismiss" }).click();
    assert.equal(await p.locator(".cu-notice").count(), 0);
  },
  async Tabs(p) {
    await p.evaluate(() => {
      const row = document.querySelector(".cu-tabs").cloneNode(false);
      row.id = "long";
      for (let i = 0; i < 40; i++) {
        const tab = document.createElement("a");
        tab.href = "/" + i;
        tab.textContent = "Tab number " + i;
        if (i === 39) tab.setAttribute("aria-current", "page");
        row.append(tab);
      }
      document.querySelector("main").append(row);
    });
    await p.waitForFunction(() => {
      const row = document.querySelector("#long");
      const box = row.getBoundingClientRect();
      const tab = row.lastElementChild.getBoundingClientRect();
      return row.scrollLeft > 0 && tab.right <= box.right + 1;
    });
  },
  async Mosaic(p) {
    await p.waitForFunction(() => {
      const canvas = document.querySelector(".cu-mosaic > canvas");
      if (!canvas?.width) return false;
      const { data } = canvas
        .getContext("2d")
        .getImageData(0, 0, canvas.width, canvas.height);
      return data.some((value) => value > 0);
    });
  },
  async "Checkbox,Radios"(p) {
    // The error of a checkbox is read out with it.
    const terms = p.getByRole("checkbox", { name: "I accept the terms" });
    assert.equal(await terms.getAttribute("aria-invalid"), "true");
    assert.equal(
      await terms.evaluate(
        (box) =>
          document.getElementById(box.getAttribute("aria-describedby"))
            .textContent,
      ),
      "You must accept them",
    );
    // Options under headings are still one group for the arrow keys.
    for (const name of ["Scenes", "Colors"])
      assert.equal(await p.getByRole("group", { name }).count(), 1, name);
    await p.locator('input[value="forest"]').focus();
    await p.keyboard.press("ArrowRight");
    assert.equal(await p.locator('input[value="sky"]').isChecked(), true);
    // The item after the last option is as large as the picture beside it,
    // and keeps its own look: all of it is the button to choose a file.
    const [picture, more, button, field, face] = await p.evaluate(() => {
      const set = document.querySelector(".cu-radio-more").parentElement;
      return [
        set.querySelector("label > svg"),
        set.querySelector(".cu-radio-more"),
        set.querySelector(".cu-file"),
        set.querySelector(".cu-file input"),
        set.querySelector(".cu-btn-face"),
      ].map((part) => {
        const box = part.getBoundingClientRect();
        return [
          ...[box.left, box.top, box.width, box.height].map(Math.round),
          getComputedStyle(part).display,
        ];
      });
    });
    assert.deepEqual(more.slice(1, 4), picture.slice(1, 4));
    assert.ok(more[0] >= picture[0] + picture[2], "after the last option");
    assert.deepEqual(button.slice(0, 4), more.slice(0, 4));
    for (const side of [0, 1, 2, 3])
      assert.ok(Math.abs(field[side] - button[side]) <= 2, "all of it");
    assert.equal(face[4], "flex");
    for (const [at, size] of [
      [0, 2],
      [1, 3],
    ])
      assert.ok(
        Math.abs(face[at] + face[size] / 2 - (button[at] + button[size] / 2)) <=
          2,
        "its words are in the middle",
      );
    await p.locator(".cu-radio-more input").setInputFiles({
      name: "desk.png",
      mimeType: "image/png",
      buffer: Buffer.from("no real picture"),
    });
    assert.equal(
      await p.locator(".cu-radio-more input").evaluate((el) => el.files.length),
      1,
    );
  },
  async "Radios,Chips,Color swatches"(p) {
    // The words above a group are equally far from its options in every
    // browser, whether or not it counts the legend as a row of its own.
    const spaces = await p.evaluate(() =>
      [...document.querySelectorAll("main > fieldset")].map((set) => {
        const legend = set.querySelector(":scope > legend");
        const first = [...set.children].find((part) => part !== legend);
        return Math.round(
          first.getBoundingClientRect().top -
            legend.getBoundingClientRect().bottom,
        );
      }),
    );
    assert.deepEqual(spaces, [12, 12, 12, 18, 10, 6]);
  },
  async "Text field,Form errors"(p) {
    await p.waitForFunction(() => document.activeElement.matches(".cu-errors"));
    await p.getByRole("link", { name: "Write something" }).click();
    assert.equal(await p.evaluate(() => document.activeElement.id), "body");
  },
};
async function beside(p, button, panel) {
  await panel.waitFor();
  await p.evaluate(settle);
  const a = await button.boundingBox();
  const b = await panel.boundingBox();
  const gap = b.y - (a.y + a.height);
  assert.ok(
    gap >= -1 && gap < 24 && Math.abs(a.x - b.x) < 24,
    `opens at its button: ${JSON.stringify([a, b])}`,
  );
}

// A form of these parts sends the same with no script as any other form.
async function plainForm(browser, engine) {
  const context = await browser.newContext({ javaScriptEnabled: false });
  const p = await context.newPage();
  p.setDefaultTimeout(5000);
  const names =
    "Select,Checkbox,Switch,Radios,Segmented control,Chips,Color swatches,Range,Number,Code";
  await p.goto(address({ part: names, form: "" }));
  await p.getByText("Unlimited projects").click();
  await p.getByText("Week").click();
  await p.locator('input[value="physics"]').check();
  await p.locator('label[title="Moss"]').click();
  await p.getByText("Plays when a timer ends").click();
  await p.locator("#code").fill("123456");
  await p.locator("#send").click();
  const text = await p.locator("pre").textContent();
  assert.deepEqual(
    [...new URLSearchParams(text.split("\n")[1])].map((pair) => pair.join("=")),
    [
      "subject=bio",
      "news=1",
      "plan=pro",
      "room=quiet",
      "cover=sea",
      "background=dusk",
      "picture=",
      "period=week",
      "topic=biology",
      "topic=physics",
      "color=moss",
      "volume=40",
      "guests=4",
      "code=123456",
    ],
    "a plain form in " + engine,
  );
  // With no theme, a part follows the color-scheme of the page.
  for (const scheme of ["light", "dark"]) {
    await p.goto(address({ part: "Card and section", mode: "" }));
    const ground = await p.evaluate((scheme) => {
      const page = document.documentElement;
      page.removeAttribute("data-cap-mode");
      page.style.colorScheme = scheme;
      return getComputedStyle(document.querySelector(".cu-plate"))
        .backgroundColor;
    }, scheme);
    assert.equal(
      ground,
      scheme === "light" ? "rgb(255, 255, 255)" : "rgb(20, 20, 24)",
      "no theme, color-scheme " + scheme,
    );
  }
  // A cu- class counts wherever it stands among the classes of an element.
  const [first, later] = await p.evaluate(() =>
    ["cu-plate", "mine cu-plate"].map((classes) => {
      const box = document.createElement("div");
      box.className = classes;
      box.innerHTML =
        '<button class="mine cu-btn">Go</button><button>Go</button><input>';
      document.body.append(box);
      return [box, ...box.children]
        .map((part) => {
          const style = getComputedStyle(part);
          return [
            style.boxSizing,
            style.cursor,
            style.borderTopWidth,
            style.paddingLeft,
            style.backgroundColor,
            style.colorScheme,
          ].join(" ");
        })
        .join(", ");
    }),
  );
  assert.match(
    first,
    /^border-box .*, border-box pointer .*, border-box pointer 0px 0px /,
  );
  assert.equal(later, first, "a class of the page can come first");
  // A button that does nothing without a script is not shown.
  await p.goto(address({ part: "Notice,Number,Search box" }));
  assert.equal(await p.getByRole("button").count(), 0);
  await p.goto(address({ part: "Menu" }));
  await p.getByRole("button", { name: "Account" }).click();
  await p.getByRole("menuitem", { name: "Profile" }).click();
  await p.getByText("/profile").waitFor();
  await context.close();
}

const engines = [
  ["chromium", chromium, { channel: "chrome" }],
  ["webkit", webkit, {}],
  ["firefox", firefox, {}],
].filter(
  ([name]) =>
    !process.env.BROWSERS || process.env.BROWSERS.split(",").includes(name),
);
const failures = [];
// The engines share nothing, and neither do the parts, so they run side by
// side. Each engine has a few tabs that take the next job.
await Promise.all(
  engines.map(async ([engine, kind, options]) => {
    const browser = await kind.launch(options);
    const jobs = [
      ["plain form", () => plainForm(browser, engine)],
      ...Object.entries(uses).map(([name, use]) => [
        name + ", used",
        async (p) => {
          await p.goto(address({ part: name, script: "" }));
          await use(p);
        },
      ]),
      ...(engine === "chromium"
        ? [...parts.keys()].map((name) => [name, (p) => looks(p, name)])
        : []),
    ];
    const tab = async () => {
      while (jobs.length) {
        const [name, job] = jobs.shift();
        const p = await browser.newPage({
          viewport: { width: 1000, height: 800 },
        });
        p.setDefaultTimeout(5000);
        const errors = [];
        p.on("pageerror", (error) => errors.push(error.message));
        p.on(
          "console",
          (m) => m.type() === "error" && errors.push(m.text().slice(0, 200)),
        );
        try {
          await job(p);
          // The file in the test is no real picture.
          assert.deepEqual(errors, [], "logs no error");
        } catch (error) {
          failures.push(`${name} in ${engine}: ${error.message}`);
        }
        await p.close();
      }
    };
    await Promise.all([tab(), tab(), tab()]);
    await browser.close();
    console.log("done ", engine);
  }),
);
server.close();
for (const line of [...failures, ...found]) console.log("FAIL ", line);
if (failures.length + found.length) process.exit(1);
console.log("HTML checks passed for", parts.size, "parts");
