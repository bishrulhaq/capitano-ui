// Every piece of HTML in HTML.md, in real browsers, under a content security
// policy that forbids inline scripts and styles.
//   node html-check.mjs                    Chrome, WebKit (Safari) and Firefox
//   BROWSERS=chromium node html-check.mjs  one engine
//   ONLY=Menu node html-check.mjs          only what has this in its name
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
  "cu-badge": "css/badge.css",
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
    if (path === "/nothing") {
      response.statusCode = 204;
      return response.end();
    }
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

// Styles of a page, which the policy allows in no <style>.
const css = (p, text) =>
  p.evaluate((text) => {
    const sheet = new CSSStyleSheet();
    sheet.replaceSync(text);
    document.adoptedStyleSheets = [...document.adoptedStyleSheets, sheet];
  }, text);
const add = (p, html) =>
  p.evaluate((html) => {
    const box = document.createElement("div");
    box.innerHTML = html;
    document.querySelector("main").append(...box.childNodes);
  }, html);
/** One or more computed values of the first element that matches. */
const styleOf = (p, selector, names, pseudo) =>
  p.evaluate(
    ([selector, names, pseudo]) => {
      const style = getComputedStyle(document.querySelector(selector), pseudo);
      return names.map((name) => style.getPropertyValue(name));
    },
    [selector, names, pseudo],
  );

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
    await p.locator("#late").evaluate((late) => late.close());
    await modal(false);
    // A link opens one, and a button in it closes it. The page behind it does
    // not scroll, and the focus comes back.
    const link = p.getByRole("link", { name: "Leave the project" });
    const leave = p.locator("#leave");
    const still = () =>
      p.evaluate(() => getComputedStyle(document.documentElement).overflowY);
    assert.equal(await still(), "visible");
    await link.click();
    await leave.waitFor();
    assert.equal(await still(), "hidden");
    await leave.getByRole("button", { name: "Cancel" }).click();
    await leave.waitFor({ state: "hidden" });
    assert.equal(await still(), "visible");
    const focused = (text) =>
      p.waitForFunction(
        (text) => document.activeElement.textContent.trim() === text,
        text,
      );
    await focused("Leave the project");
    // From a row of a menu, which has closed by then.
    await p.evaluate(() => {
      const box = document.createElement("div");
      box.innerHTML =
        '<button popovertarget="more">More</button><div class="cu-menu-list" id="more" popover role="menu"><button role="menuitem" commandfor="leave" command="show-modal">Leave</button></div>';
      document.querySelector("main").append(box);
    });
    await p.getByRole("button", { name: "More" }).click();
    await p.getByRole("menuitem", { name: "Leave" }).click();
    await p.waitForFunction(() =>
      document.querySelector("#leave").matches(":modal"),
    );
    await leave.getByRole("button", { name: "Cancel" }).click();
    await focused("More");
    // A sheet is pulled shut by its handle, and a short pull lets it back.
    await link.click();
    await leave.waitFor();
    await p.evaluate(settle);
    const pull = async (far) => {
      const grip = await p.locator("#leave .cu-grip").boundingBox();
      const [x, y] = [grip.x + grip.width / 2, grip.y + 8];
      await p.mouse.move(x, y);
      await p.mouse.down();
      await p.mouse.move(x, y + far / 2);
      await new Promise((done) => setTimeout(done, 150));
      await p.mouse.move(x, y + far);
      await p.mouse.up();
    };
    await pull(20);
    assert.equal(await leave.evaluate((el) => el.open), true, "a short pull");
    await p.evaluate(settle);
    await pull(200);
    await leave.waitFor({ state: "hidden" });
    // The handle takes no more room than its line, and has more to hold.
    await link.click();
    await leave.waitFor();
    await p.evaluate(settle);
    assert.equal((await p.locator("#leave .cu-grip").boundingBox()).height, 17);
    assert.equal(
      await p.evaluate(() => {
        const grip = document.querySelector("#leave .cu-grip");
        const box = grip.getBoundingClientRect();
        return (
          document.elementFromPoint(box.left + 60, box.bottom + 12) === grip
        );
      }),
      true,
    );
    await p.keyboard.press("Escape");
    await leave.waitFor({ state: "hidden" });
    // Any dialog can be a sheet on a phone, and its header can pull too.
    await p.evaluate(() => {
      const dialog = document.querySelector("#invite");
      dialog.dataset.placement = "top";
      dialog.dataset.phone = "sheet";
      const grip = document.createElement("div");
      grip.className = "cu-grip";
      dialog.prepend(grip);
      dialog.querySelector(".cu-head").setAttribute("data-cu-pull", "");
      for (const field of dialog.querySelectorAll("input")) field.blur();
    });
    const invite = p.locator("#invite");
    const pullHead = async () => {
      const title = await invite.locator("h2").boundingBox();
      const [x, y] = [title.x + 4, title.y + title.height / 2];
      await p.mouse.move(x, y);
      await p.mouse.down();
      await p.mouse.move(x, y + 90);
      await new Promise((done) => setTimeout(done, 60));
      await p.mouse.move(x, y + 160);
      await p.mouse.up();
    };
    await open();
    await p.evaluate(settle);
    assert.equal(await p.locator("#invite .cu-grip").isVisible(), false);
    assert.ok((await invite.boundingBox()).y < 100, "near the top");
    await pullHead();
    assert.equal(await invite.evaluate((el) => el.open), true, "no sheet");
    // It selected the title, as on any page.
    await p.evaluate(() => getSelection().removeAllRanges());
    await p.setViewportSize({ width: 390, height: 700 });
    await p.evaluate(settle);
    const sheet = await invite.boundingBox();
    assert.deepEqual(
      [sheet.x, sheet.width, Math.round(sheet.y + sheet.height)],
      [0, await p.evaluate(() => document.body.offsetWidth), 700],
    );
    // The close button in the header is still a button.
    await invite.getByRole("button", { name: "Close" }).click();
    await modal(false);
    await open();
    await p.evaluate(settle);
    await pullHead();
    await modal(false);
    await p.setViewportSize({ width: 1000, height: 800 });
    // A side can float.
    await p.evaluate(() => {
      const dialog = document.querySelector("#invite");
      dialog.dataset.placement = "side";
      dialog.style.setProperty("--cu-side-inset", "12px");
      dialog.style.setProperty("--cu-side-radius", "20px");
    });
    await open();
    await p.evaluate(settle);
    const side = await invite.boundingBox();
    const wide = await p.evaluate(() => document.body.offsetWidth);
    assert.deepEqual(
      [side.x, side.y, side.width, side.height],
      [wide - 420 - 12, 12, 420, 776],
    );
    await p.keyboard.press("Escape");
    await modal(false);
    // A script that opens one late says where the focus goes back to.
    await add(
      p,
      '<button id="far">Far</button><button id="near">Near</button>',
    );
    await p.evaluate(async () => {
      const { openDialog } = await import("/html.js");
      document.activeElement.blur();
      openDialog(
        document.querySelector("#invite"),
        document.querySelector("#far"),
      );
    });
    await modal(true);
    await p.keyboard.press("Escape");
    await focused("Far");
    await p.locator("#late").evaluate((late) => late.showModal());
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
    await focused("ProfileName and picture");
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
          list.toggleAttribute("data-cu-align", !!align);
          if (align) list.dataset.cuAlign = align;
          const menu = list.closest(".cu-menu");
          menu.dir = dir;
          // Room on both sides, or the list turns to the side that has some.
          menu.style.marginLeft = "320px";
        },
        [align, dir],
      );
      await button.click();
      await focused("ProfileName and picture");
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
    // The down arrow opens it too, and Escape does not reach the page.
    await p.evaluate(() => {
      window.escapes = 0;
      document.addEventListener("keydown", (event) => {
        if (event.key === "Escape") window.escapes++;
      });
    });
    await button.focus();
    await p.keyboard.press("ArrowDown");
    await focused("ProfileName and picture");
    await p.keyboard.press("Escape");
    await focused("Account");
    // A key pressed right after it is not lost, and the reached row stays.
    const reached = await p.evaluate(async () => {
      const press = (key) =>
        document.activeElement.dispatchEvent(
          new KeyboardEvent("keydown", { key, bubbles: true }),
        );
      press("ArrowDown");
      press("End");
      const now = document.activeElement.textContent.trim();
      await new Promise((done) => setTimeout(done, 200));
      return [now, document.activeElement.textContent.trim()];
    });
    assert.deepEqual(reached, ["Delete account", "Delete account"]);
    await p.evaluate(() => (window.escapes = 0));
    await p.keyboard.press("Escape");
    await focused("Account");
    assert.equal(await p.locator("#account").isVisible(), false);
    assert.equal(await p.evaluate(() => window.escapes), 0, "a menu was open");
    await p.keyboard.press("Escape");
    assert.equal(await p.evaluate(() => window.escapes), 1, "none was open");
    // One that the page places itself stays where the page puts it.
    const spot = await p.evaluate(() => {
      const list = document.getElementById("note-4");
      list.setAttribute("data-cu-placed", "");
      list.style.inset = "auto auto 11px 13px";
      list.showPopover();
      for (const motion of list.getAnimations()) motion.finish();
      const box = list.getBoundingClientRect();
      list.hidePopover();
      return [box.left, innerHeight - box.bottom].map(Math.round);
    });
    assert.deepEqual(spot, [13, 11]);
    // Or only on a phone, as the styles of the page say. It follows them while
    // it is open, too.
    await css(
      p,
      `@media (max-width: 640px) { .mine { --cu-placed: page; position-area:
      none; position-try-fallbacks: none; inset: auto 8px 9px; margin: 0 } }`,
    );
    await p.evaluate(() => {
      document.querySelector("#account").classList.add("mine");
    });
    const under = () =>
      p.evaluate(() => {
        for (const motion of document.getAnimations()) motion.finish();
        const box = document.querySelector("#account").getBoundingClientRect();
        return [box.left, innerHeight - box.bottom].map(Math.round);
      });
    await button.click();
    await focused("ProfileName and picture");
    await beside(p, button, p.locator("#account"));
    await p.setViewportSize({ width: 500, height: 700 });
    await p.waitForFunction(
      () =>
        Math.round(
          document.querySelector("#account").getBoundingClientRect().left,
        ) === 8,
    );
    assert.deepEqual(await under(), [8, 9]);
    await p.keyboard.press("Escape");
    await focused("Account");
    // Also when it opens there.
    await button.click();
    await focused("ProfileName and picture");
    assert.deepEqual(await under(), [8, 9]);
    await p.keyboard.press("Escape");
    await focused("Account");
    await p.evaluate(() =>
      document.querySelector("#account").classList.remove("mine"),
    );
    // A button in a panel closes it without knowing its id.
    await add(
      p,
      `<button popovertarget="card">Card</button><div class="cu-pop-card"
      id="card" popover><button data-cu-close>Done</button></div>`,
    );
    await p.getByRole("button", { name: "Card" }).click();
    await p.getByRole("button", { name: "Done" }).click();
    assert.equal(await p.locator("#card").isVisible(), false);
    await focused("Card");
    // On a short screen it stays on it, whatever side it lines up with.
    for (const align of ["", "end"])
      for (const height of [270, 220, 150]) {
        await p.setViewportSize({ width: 500, height });
        await p.evaluate(
          ([align, height]) => {
            const list = document.getElementById("account");
            list.toggleAttribute("data-cu-align", !!align);
            if (align) list.dataset.cuAlign = align;
            const menu = list.closest(".cu-menu");
            // Room on both sides for it.
            menu.style.marginLeft = "200px";
            menu.style.marginTop = "0";
            const at = menu.getBoundingClientRect().top;
            menu.style.marginTop = height / 2 - 20 - at + "px";
          },
          [align, height],
        );
        await button.click();
        await focused("ProfileName and picture");
        await p.evaluate(settle);
        const box = await p.locator("#account").boundingBox();
        assert.ok(
          box.y >= 0 && box.y + box.height <= height && box.height > 60,
          `${align} at ${height}: ${JSON.stringify(box)}`,
        );
        const at = await button.boundingBox();
        const off = align ? box.x + box.width - at.x - at.width : box.x - at.x;
        assert.ok(Math.abs(off) < 2, `${align} at ${height}: ${off} beside it`);
        await p.keyboard.press("Escape");
        await focused("Account");
      }
    await p.evaluate(() => {
      const list = document.getElementById("account");
      list.removeAttribute("data-cu-align");
      list.closest(".cu-menu").style.marginTop = "0";
      list.closest(".cu-menu").style.marginLeft = "320px";
    });
    // Where neither side has room for all of it, it stays on the screen.
    await p.setViewportSize({ width: 500, height: 260 });
    await p.evaluate(() => {
      const list = document.getElementById("account");
      for (let i = 0; i < 30; i++)
        list.append(list.firstElementChild.cloneNode(true));
      list.closest(".cu-menu").style.marginTop = "80px";
    });
    await button.click();
    await p.evaluate(settle);
    const tall = await p.locator("#account").boundingBox();
    assert.ok(
      tall.y >= 0 && tall.y + tall.height <= 260 && tall.height > 60,
      "stays on the screen: " + JSON.stringify(tall),
    );
    await p.keyboard.press("Escape");
    await p.setViewportSize({ width: 1000, height: 800 });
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
    // It closes when the focus goes somewhere else on the page.
    await p.evaluate(() => {
      const card = document.querySelector("#filters");
      card.append(document.createElement("input"));
      const after = document.createElement("input");
      after.id = "after";
      document.querySelector("main").append(after);
    });
    await button.click();
    await p.locator("#filters input").focus();
    assert.equal(await p.locator("#filters").isVisible(), true);
    await p.locator("#after").focus();
    await p.locator("#filters").waitFor({ state: "hidden" });
  },
  async Tooltip(p) {
    const tip = p.getByRole("tooltip", { includeHidden: true });
    assert.equal(await tip.isVisible(), false);
    await p.getByRole("button").hover();
    await tip.waitFor();
    await p.keyboard.press("Escape");
    assert.equal(await tip.isVisible(), false, "Escape hides it");
    await p.mouse.move(900, 700);
    await p.getByRole("button").hover();
    await tip.waitFor();
    // From the button to the words, and it stays.
    await tip.hover();
    assert.equal(await tip.isVisible(), true);
    // The words stay on the screen, at every edge and on every side.
    const button = p.locator(".cu-tip button").first();
    const words = p.locator('.cu-tip [role="tooltip"]').first();
    await p.setViewportSize({ width: 390, height: 500 });
    await p.evaluate(() => {
      const tip = document.querySelector(".cu-tip");
      const words = tip.querySelector('[role="tooltip"]');
      words.textContent = "Copies the link to this page for you";
      tip.style.position = "fixed";
    });
    for (const side of ["", "top", "bottom", "left", "right"])
      for (const at of [
        "2px auto auto 2px",
        "2px 2px auto auto",
        "auto 2px 2px auto",
        "auto auto 2px 2px",
        "240px auto auto 180px",
      ]) {
        await p.mouse.move(195, 120);
        await p.evaluate(
          ([side, at]) => {
            const tip = document.querySelector(".cu-tip");
            tip.style.inset = at;
            if (side) tip.dataset.side = side;
            else delete tip.dataset.side;
          },
          [side, at],
        );
        await button.hover();
        await words.waitFor();
        await p.evaluate(settle);
        const [a, b] = [await button.boundingBox(), await words.boundingBox()];
        const where = `${side} ${at}: ${JSON.stringify([a, b])}`;
        assert.ok(
          b.x >= 0 && b.x + b.width <= 390 && b.y >= 0 && b.y + b.height <= 500,
          where,
        );
        const apart =
          b.y + b.height <= a.y ||
          b.y >= a.y + a.height ||
          b.x + b.width <= a.x ||
          b.x >= a.x + a.width;
        assert.ok(apart, "not over its button, " + where);
        if (at.startsWith("240") && ["", "top"].includes(side)) {
          // Where there is room, it is where it always was.
          assert.ok(
            Math.abs(a.y - b.y - b.height - (side ? 10 : 8)) < 1,
            where,
          );
          const middle = a.x + a.width / 2 - b.x - b.width / 2;
          assert.ok(Math.abs(middle) < 1, where);
        }
      }
  },
  // The button of a form waits once the form is on its way.
  async "Button,Text field,Select"(p) {
    // One token for the least height, on the page or on the part itself.
    const tall = () =>
      p.evaluate(() =>
        [
          '.cu-btn[data-variant="link"]',
          'a.cu-btn[data-variant="link"]',
          "[data-cu-show]",
          "main > [data-cu-show]",
          ".cu-input-box:has(> [data-cu-show])",
          ".cu-input select",
        ].map((name) =>
          Math.round(
            document.querySelector(name).getBoundingClientRect().height,
          ),
        ),
      );
    await p.evaluate(() => {
      const main = document.querySelector("main");
      main.insertAdjacentHTML(
        "beforeend",
        `<p>Or <a class="cu-btn" data-variant="link" href="#x">read</a> it</p>`,
      );
      // Beside the box it has the same look, and a height of its own.
      const show = document.querySelector("[data-cu-show]");
      main.append(show.cloneNode(true));
      // In the box it may have a class, and it has none of its attributes in
      // the component.
      show.className = "mine";
    });
    const calm = await tall();
    for (const height of [calm[0], calm[1], calm[2], calm[3]])
      assert.ok(height < 32, `as tall as its words: ${calm}`);
    const all = ".cu-btn, [data-cu-show], .cu-input :is(input, select)";
    await p.evaluate((all) => {
      for (const part of document.querySelectorAll(all))
        part.style.setProperty("--cu-control-height", "52px");
    }, all);
    // The box has a line around the field.
    assert.deepEqual(await tall(), [52, 52, 52, 52, 54, 52]);
    await p.evaluate((all) => {
      for (const part of document.querySelectorAll(all))
        part.style.removeProperty("--cu-control-height");
      document.body.style.setProperty("--cu-control-height", "52px");
    }, all);
    assert.deepEqual(await tall(), [52, 52, 52, 52, 54, 52]);
  },
  async Button(p) {
    await p.evaluate(() => {
      window.sends = 0;
      const form = document.querySelector("form");
      // The server has nothing to say, so the page stays.
      form.action = "/nothing";
      form.addEventListener("submit", (event) => {
        if (window.stop) event.preventDefault();
      });
      document.addEventListener("submit", (event) => {
        if (!event.defaultPrevented) window.sends++;
        if (window.late) event.preventDefault();
      });
    });
    const send = p.getByRole("button", { name: "Send" });
    const state = () =>
      send.evaluate((button) => [
        button.getAttribute("aria-busy"),
        getComputedStyle(button.querySelector(".cu-btn-wait")).display,
      ]);
    assert.deepEqual(await state(), [null, "none"]);
    // A page that sends it itself says so itself.
    await p.evaluate(() => (window.stop = true));
    await send.click();
    assert.deepEqual(await state(), [null, "none"]);
    // Also when it stops it after the script has seen it.
    await p.evaluate(() => {
      window.stop = false;
      window.late = true;
    });
    await send.click();
    await p.waitForFunction(() => !document.querySelector("[aria-busy]"));
    await p.evaluate(() => {
      window.late = false;
      window.sends = 0;
    });
    const width = (await send.boundingBox()).width;
    await send.click();
    assert.deepEqual(await state(), ["true", "flex"]);
    assert.equal((await send.boundingBox()).width, width);
    await send.click();
    assert.equal(await p.evaluate(() => window.sends), 1, "sent once");
    // Back from the next page.
    await p.evaluate(() => window.dispatchEvent(new Event("pageshow")));
    assert.deepEqual(await state(), [null, "none"]);
    // No other button of the form sends it again, and one that gets no answer
    // is free after a while.
    await p.evaluate(() => {
      const form = document.querySelector("form");
      const other = document.createElement("button");
      other.textContent = "Other";
      form.append(other);
      form.dataset.cuWait = "0.6";
      window.sends = 0;
    });
    const other = p.getByRole("button", { name: "Other" });
    const began = Date.now();
    await send.click();
    await other.click();
    if (Date.now() - began < 500)
      assert.equal(await p.evaluate(() => window.sends), 1, "one way only");
    await p.waitForFunction(() => !document.querySelector("[aria-busy]"));
    await p.evaluate(() => (window.sends = 0));
    await other.click();
    assert.equal(await p.evaluate(() => window.sends), 1, "free again");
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
    // A page can take it back in place.
    await p.evaluate(() =>
      document.addEventListener(
        "cap-undo",
        (event) => {
          event.preventDefault();
          window.undone = event.detail;
        },
        { once: true },
      ),
    );
    await p.evaluate(() =>
      window.addEventListener(
        "submit",
        (event) => (window.held = event.defaultPrevented),
        { once: true },
      ),
    );
    await send({ title: "Stays", life: 0, undo: "/a", fields: { id: "4" } });
    await row("Stays").getByRole("button", { name: "Undo" }).click();
    await row("Stays").waitFor({ state: "detached" });
    assert.deepEqual(await p.evaluate(() => window.undone), {
      undo: "/a",
      fields: { id: "4" },
    });
    assert.equal(await p.evaluate(() => window.held), true, "stays here");
    // A form that says it is the page's own sends no event.
    await add(
      p,
      `<div class="cu-toastie" data-cu-life="stay"><div>Own</div><form
      action="/nothing" method="post" data-cu-own><button>Go</button></form></div>`,
    );
    await p.evaluate(() => {
      window.asked = 0;
      document.addEventListener("cap-undo", () => window.asked++);
    });
    await row("Own").getByRole("button", { name: "Go" }).click();
    assert.equal(await p.evaluate(() => window.asked), 0);
    assert.equal(await row("Own").count(), 1);
    // One waits as long as the pointer is over it, and then leaves.
    await send({ title: "Under the pointer", life: 1.5 });
    const waits = await row("Under the pointer").boundingBox();
    await p.mouse.move(waits.x + 20, waits.y + waits.height / 2);
    await p.waitForTimeout(2200);
    assert.equal(await row("Under the pointer").count(), 1, "it waits");
    await p.mouse.move(0, 0);
    await row("Under the pointer").waitFor({ state: "detached" });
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
    await p.keyboard.press("End");
    await chosen("Settings");
    await p.keyboard.press("Home");
    await chosen("Cell structure");
    // The mouse takes a row when it moves, and not while it rests.
    await p.keyboard.press("End");
    await chosen("Settings");
    await p.getByRole("option", { name: "Cell structure" }).hover();
    await chosen("Cell structure");
    await p.keyboard.press("ArrowDown");
    // A late answer with the same rows keeps the one that was reached.
    await p.evaluate(() => {
      const list = document.querySelector("#results");
      const rows = [...list.querySelectorAll("[role=option]")].map((row) => {
        const next = row.cloneNode(true);
        next.removeAttribute("id");
        next.setAttribute("aria-selected", "false");
        return next;
      });
      list.replaceChildren(...rows.reverse());
    });
    await p.waitForTimeout(250);
    await chosen("Photosynthesis");
    await p.mouse.move(0, 0);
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
    // Enter waits for rows that are on their way.
    await p.evaluate(() => {
      const list = document.querySelector("#results");
      window.row = list.firstElementChild;
      list.setAttribute("aria-busy", "true");
      list.replaceChildren();
    });
    await p.keyboard.press("Enter");
    await p.evaluate(() => {
      const list = document.querySelector("#results");
      list.removeAttribute("aria-busy");
      list.append(window.row);
    });
    await p.getByText("/notes/3").waitFor();
  },
  async "Text field"(p) {
    await p.locator("#title").fill("Cells");
    assert.equal(await p.locator("[data-cu-count]").textContent(), "5/80");
    const type = () => p.locator("#pass").getAttribute("type");
    await p.getByRole("button", { name: "Show password" }).click();
    assert.equal(await type(), "text");
    await p.getByRole("button", { name: "Hide password" }).click();
    assert.equal(await type(), "password");
    // A shown password is hidden again when the form is sent.
    await p.evaluate(() => {
      const form = document.createElement("form");
      const main = document.querySelector("main");
      form.append(...main.childNodes);
      main.append(form);
      form.addEventListener("submit", () => {
        setTimeout(() => (window.after = form.pass.type));
      });
      document.addEventListener("click", () => {}, { once: true });
      window.addEventListener("submit", (event) => event.preventDefault());
    });
    await p.getByRole("button", { name: "Show password" }).click();
    await p.evaluate(() => {
      document.querySelector("#body").value = "Words";
      document.querySelector("form").requestSubmit();
    });
    await p.waitForFunction(() => window.after === "password");
    // Near the limit the letters that are left are read out.
    await p.locator("#title").fill("a".repeat(70));
    await p.waitForFunction(
      () =>
        document.querySelector(".cu-input [role=status]").textContent ===
        "10 letters left",
    );
    // One letter can have words of its own.
    await p.evaluate(() => {
      const count = document.querySelector("[data-cu-count]");
      count.dataset.cuLeft = "{n} characters left";
      count.dataset.cuLeftOne = "{n} character left";
    });
    await p.locator("#title").fill("a".repeat(79));
    await p.waitForFunction(
      () =>
        document.querySelector(".cu-input [role=status]").textContent ===
        "1 character left",
    );
    // Only a line, which stays there in a theme without lines, and shows the
    // focus and an error.
    await css(p, ":root { --cap-edge: transparent }");
    await p.evaluate(() => {
      const part = document.querySelector("#title").closest(".cu-input");
      part.dataset.look = "line";
    });
    const box = ".cu-input[data-look=line] .cu-input-box";
    const edges = () =>
      styleOf(p, box, [
        "border-top-width",
        "border-bottom-width",
        "border-bottom-color",
        "box-shadow",
      ]);
    await p.locator("#title").blur();
    await p.evaluate(settle);
    const calm = await edges();
    assert.deepEqual([calm[0], calm[1], calm[3]], ["0px", "1px", "none"]);
    assert.doesNotMatch(calm[2], /, 0\)|transparent/);
    await p.locator("#title").focus();
    await p.evaluate(settle);
    const held = await edges();
    assert.notEqual(held[2], calm[2]);
    assert.notEqual(held[3], "none");
    // The button that shows a password has its look outside of the box too.
    const inner = await styleOf(p, "[data-cu-show]", ["font-size", "padding"]);
    await p.evaluate(() => {
      const button = document.querySelector("[data-cu-show]");
      document.querySelector("main").append(button);
    });
    assert.deepEqual(
      [
        ...(await styleOf(p, "[data-cu-show]", ["font-size", "padding"])),
        ...(await styleOf(p, "[data-cu-show]", ["border-top-width"])),
      ],
      [...inner, "0px"],
    );
    // An error is about the old value. The hint stays.
    const body = p.locator("#body");
    const text = p.locator(".cu-input", { has: body });
    assert.equal(await p.getByText("Write something").isVisible(), true);
    const low = (await body.boundingBox()).height;
    await body.fill("One\n".repeat(9));
    await body.blur();
    assert.equal(await p.getByText("Write something").isVisible(), false);
    assert.equal(await text.getAttribute("data-invalid"), null);
    assert.equal(await body.getAttribute("aria-invalid"), null);
    assert.equal(await body.getAttribute("aria-describedby"), "body-hint");
    assert.ok((await body.boundingBox()).height > low + 60, "it grows");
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
    await input.evaluate((el) => (el.dataset.cuMaxBytes = "2048"));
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
    // What a server said about the last file goes with the next one.
    await p.evaluate(() => {
      const part = document.querySelector(".cu-drop");
      part.dataset.invalid = "";
      part.insertAdjacentHTML(
        "beforeend",
        "<small data-cu-error>This is no picture</small>",
      );
    });
    assert.equal(await p.getByText("This is no picture").isVisible(), true);
    await input.setInputFiles(file("note.png", 900));
    assert.equal(await p.getByText("This is no picture").isVisible(), false);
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
        document.querySelector("small[data-cu-count]").textContent,
        document.querySelectorAll(".cu-drop li").length,
        document.querySelector(".cu-drop [role=alert]").textContent,
        document.querySelector("#cover").checkValidity(),
      ]);
    const before = await read();
    assert.deepEqual(before.slice(2), [0, "", true]);
    await p.locator(".cu-range input").fill("70");
    await p.locator(".cu-input:has(small[data-cu-count]) input").fill("Longer");
    await p.locator("#cover").evaluate((el) => (el.dataset.cuMaxBytes = "10"));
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
    // A page can lay these headings out with one selector of its own.
    await css(p, ".x .cu-table thead tr { padding: 0 3px }");
    await p.evaluate(() => document.querySelector("main").classList.add("x"));
    assert.deepEqual(await styleOf(p, ".cu-table thead tr", ["padding-left"]), [
      "3px",
    ]);
    // Rows that scroll in a box of their own, under headings that stay.
    await p.setViewportSize({ width: 1000, height: 800 });
    const [top, head, corner, over] = await p.evaluate(() => {
      const part = document.querySelector(".cu-table");
      const body = part.querySelector("tbody");
      for (let i = 0; i < 30; i++)
        body.append(body.firstElementChild.cloneNode(true));
      part.setAttribute("data-scroll", "");
      part.setAttribute("data-sticky", "");
      part.style.setProperty("--cu-table-height", "200px");
      part.style.setProperty("--cu-table-box-radius", "12px");
      part.style.setProperty("--cu-table-overscroll", "contain");
      part.scrollTop = 300;
      const style = getComputedStyle(part);
      return [
        part.getBoundingClientRect(),
        part.querySelector("thead th").getBoundingClientRect(),
        style.borderTopLeftRadius,
        style.overscrollBehaviorY,
      ];
    });
    assert.equal(top.height, 200);
    assert.ok(Math.abs(head.top - top.top) < 1, "the headings stay");
    assert.deepEqual([corner, over], ["12px", "contain"]);
    await css(p, ".cu-table { --cu-table-hover: rgb(1, 2, 3) }");
    await p.locator(".cu-table tbody tr").nth(12).hover();
    assert.equal(
      await p
        .locator(".cu-table tbody tr")
        .nth(12)
        .evaluate((row) => getComputedStyle(row).backgroundColor),
      "rgb(1, 2, 3)",
    );
  },
  async Facts(p) {
    await add(
      p,
      `<dl class="cu-facts" id="fit" data-look="fit"><div><dt>Room messages, 24
      hours</dt><dd>4</dd></div><div><dt>Rooms</dt><dd>120</dd></div></dl>`,
    );
    const lines = await p.evaluate(() => {
      const list = document.querySelector("#fit");
      list.style.width = "268px";
      const [long, short] = list.querySelectorAll("dt");
      return long.offsetHeight / short.offsetHeight;
    });
    assert.equal(lines, 1, "the longest label stands on one line");
  },
  async "Card and section"(p) {
    // A bare plate is only a surface: its words, its fill and its shadow are
    // the page's to change, and what is inside does not inherit them.
    await add(
      p,
      `<div class="muted"><div class="cu-plate one" data-look="bare"><i>x</i>
      <div class="cu-plate two" data-look="bare"></div>
      <details class="cu-details" data-look="card"><summary>x</summary></details>
      </div></div>`,
    );
    await css(
      p,
      `.muted { color: rgb(9, 8, 7) } .one { --cu-plate-bg: rgb(1, 2, 3);
      box-shadow: 0 0 1px red; --cu-plate-radius: 3px; --cu-plate-shadow: 0 0 9px lime }`,
    );
    const look = ["color", "background-color", "box-shadow"];
    const one = await styleOf(p, ".one", look);
    assert.deepEqual(one.slice(0, 2), ["rgb(9, 8, 7)", "rgb(1, 2, 3)"]);
    assert.match(one[2], /rgb\(255, 0, 0\) 0px 0px 1px/);
    const [, two] = await styleOf(p, ".two", look);
    assert.equal(two, "rgb(255, 255, 255)");
    const [radius, shadow] = await styleOf(p, ".one .cu-details", [
      "border-top-left-radius",
      "box-shadow",
    ]);
    assert.equal(radius, "14px");
    assert.doesNotMatch(shadow, /^none|rgb\(0, 255, 0\)/);
    // What a page puts in it keeps its look and its motion.
    await p.emulateMedia({ reducedMotion: "reduce" });
    await css(
      p,
      `@keyframes turn { to { rotate: 1turn } } .spin { animation: turn 1s
      linear infinite }`,
    );
    const boxes = [
      '<div class="cu-plate">',
      '<section class="cu-section">',
      '<div class="cu-notice"><div>',
      '<div class="cu-mosaic">',
      '<div class="cu-empty"><div>',
      '<details class="cu-details" open><summary>x</summary><div>',
      '<ul class="cu-list"><li><div>',
      '<div class="cu-toolbar">',
      '<div class="cu-table"><table><tbody><tr><td>',
      '<div class="cu-head"><div>',
      '<div class="cu-acts">',
    ];
    for (const box of boxes) {
      const [spin, dots, own, ours, off] = await p.evaluate((box) => {
        const place = document.createElement("div");
        place.innerHTML =
          box +
          '<i class="spin"></i><button class="cu-btn"><b class="spin"></b></button><button class="own">Own</button>';
        document.querySelector("main").append(place);
        const own = place.querySelector(".own");
        const [style, inner] = [".spin", ".cu-btn .spin"].map(
          (name) => getComputedStyle(place.querySelector(name)).animationName,
        );
        const cursor = getComputedStyle(own).cursor;
        const button = place.querySelector(".cu-btn");
        const hand = getComputedStyle(button).cursor;
        own.disabled = true;
        const gone = getComputedStyle(own).cursor;
        place.remove();
        return [style, inner, cursor, hand, gone];
      }, box);
      assert.deepEqual(
        [spin, dots, own, ours, off],
        ["turn", "none", "default", "pointer", "default"],
        box,
      );
    }
    await p.emulateMedia({ reducedMotion: "no-preference" });
  },
  // Fills and shadows are not drawn in forced colors, so what they say needs a
  // line there. Not every engine can be asked for it.
  async "Dialog,Menu,Command list,Card and section,Toolbar,Pagination,Text field"(
    p,
  ) {
    await p.emulateMedia({ forcedColors: "active" });
    if (
      !(await p.evaluate(() => matchMedia("(forced-colors: active)").matches))
    )
      return;
    await add(p, '<div class="cu-plate" id="bare" data-look="bare">x</div>');
    const line = async (selector) => {
      const [style, width] = await styleOf(p, selector, [
        "outline-style",
        "outline-width",
      ]);
      return style + " " + width;
    };
    assert.equal(await line("#bare"), "solid 1px");
    assert.equal(await line(".cu-toolbar[data-look=glass]"), "solid 1px");
    assert.equal(await line(".cu-pages [aria-current=page]"), "solid 2px");
    assert.equal(
      await line('[role="option"][aria-selected=true]'),
      "solid 2px",
    );
    await p.locator("#title").focus();
    assert.equal(await line(".cu-input-box:focus-within"), "solid 2px");
    await p.locator('[popovertarget="account"]').focus();
    await p.keyboard.press("ArrowDown");
    await p.waitForFunction(() =>
      document.activeElement.matches('[role="menuitem"]'),
    );
    assert.equal(await line('[role="menuitem"]:focus'), "solid 2px");
    // The cross and the handle are drawn in a color that is not the ground.
    await p.evaluate(() => (document.body.style.color = "CanvasText"));
    const ink = (await styleOf(p, "body", ["color"]))[0];
    for (const [selector, pseudo] of [
      [".cu-dialog .cu-close", "::before"],
      [".cu-dialog .cu-close", "::after"],
      [".cu-grip", "::before"],
    ])
      assert.deepEqual(
        await styleOf(p, selector, ["background-color"], pseudo),
        [ink],
        selector,
      );
  },
  async Notice(p) {
    await p.evaluate(() => {
      const next = document.createElement("button");
      next.textContent = "After it";
      document.querySelector("main").append(next);
    });
    await p.getByRole("button", { name: "Dismiss" }).press("Enter");
    // It leaves with a motion, and the focus is on what follows.
    assert.equal(
      await p.evaluate(() => document.activeElement.textContent),
      "After it",
    );
    await p.locator(".cu-notice").waitFor({ state: "detached" });
  },
  async Tabs(p) {
    // The look of the open tab: an underline has the color of the text around
    // it, and a marker of 2 pixels.
    const line = await p.evaluate(() =>
      ["", "vertical"].map((way) => {
        const row = document.querySelector(".cu-tabs").cloneNode(true);
        row.dataset.variant = "line";
        if (way) row.dataset.orient = way;
        document.querySelector("main").append(row);
        const open = row.querySelector("[aria-current]");
        const mark = getComputedStyle(open, "::before");
        const same =
          getComputedStyle(open).color ===
          getComputedStyle(row.lastElementChild).color;
        const size = way ? mark.width : mark.height;
        row.remove();
        return [same, size];
      }),
    );
    assert.deepEqual(line, [
      [true, "2px"],
      [true, "2px"],
    ]);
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
    // A column only on a wide screen, and exactly as a column is there.
    await p.evaluate(() => {
      const row = document.querySelector(".cu-tabs").cloneNode(true);
      row.id = "wide";
      row.dataset.orient = "vertical-wide";
      const twin = row.cloneNode(true);
      twin.id = "twin";
      document.querySelector("main").append(row, twin);
    });
    const twins = async (width, orient) => {
      await p.setViewportSize({ width, height: 800 });
      return p.evaluate((orient) => {
        const twin = document.querySelector("#twin");
        if (orient) twin.dataset.orient = orient;
        else delete twin.dataset.orient;
        return ["#wide", "#twin"].map((id) => {
          const row = document.querySelector(id);
          return [row, ...row.children].map((el) => {
            const box = el.getBoundingClientRect();
            const [style, mark] = [
              getComputedStyle(el),
              getComputedStyle(el, "::before"),
            ];
            return [
              Math.round(box.width),
              Math.round(box.height),
              style.gridAutoFlow,
              style.borderRadius,
              style.justifyContent,
              mark.animationName,
            ].join(" ");
          });
        });
      }, orient);
    };
    for (const variant of ["", "line"]) {
      await p.evaluate((variant) => {
        for (const id of ["#wide", "#twin"])
          document.querySelector(id).dataset.variant = variant;
      }, variant);
      const [wide, column] = await twins(1100, "vertical");
      assert.deepEqual(wide, column);
      const [small, row] = await twins(900, "");
      assert.deepEqual(small, row);
      assert.notDeepEqual(wide, small);
    }
  },
  async Mosaic(p) {
    const drawn = (wanted) =>
      p.waitForFunction((wanted) => {
        const canvas = document.querySelector(
          ".cu-mosaic > canvas[data-cu-squares]",
        );
        if (!canvas?.width) return false;
        const { data } = canvas
          .getContext("2d")
          .getImageData(0, 0, canvas.width, canvas.height);
        return data.some((value) => value > 0) === wanted;
      }, wanted);
    await drawn(true);
    // Another pattern is drawn in place, on the same canvas.
    await p.evaluate(() => {
      const box = document.querySelector(".cu-mosaic");
      window.first = box.querySelector("canvas");
      box.dataset.cuPattern = "none";
    });
    await drawn(false);
    await p.evaluate(() => {
      document.querySelector(".cu-mosaic").dataset.cuPattern = "stairs";
    });
    await drawn(true);
    // The styles of a state can take the squares back.
    await p.evaluate(() =>
      document
        .querySelector(".cu-mosaic")
        .style.setProperty("--cu-mosaic-strength", "0"),
    );
    await drawn(false);
    assert.equal(
      await p.evaluate(
        () => window.first === document.querySelector(".cu-mosaic > canvas"),
      ),
      true,
    );
    // A canvas of the page is left alone.
    await p.evaluate(() => {
      const box = document.createElement("div");
      box.className = "cu-mosaic";
      box.id = "own";
      const canvas = document.createElement("canvas");
      canvas.width = 7;
      box.append(canvas);
      document.querySelector("main").append(box);
    });
    await p.locator("#own > canvas[data-cu-squares]").waitFor();
    assert.equal(
      await p.locator("#own > canvas:not([data-cu-squares])").count(),
      1,
    );
    assert.equal(
      await p
        .locator("#own > canvas:not([data-cu-squares])")
        .evaluate((el) => el.width),
      7,
    );
    // With less motion a state on something around it is drawn too.
    await p.evaluate(() => {
      document.querySelector("#own").remove();
      const box = document.querySelector(".cu-mosaic");
      box.style.removeProperty("--cu-mosaic-strength");
    });
    await css(p, ".busy .cu-mosaic { --cu-mosaic-strength: 0 }");
    await p.emulateMedia({ reducedMotion: "reduce" });
    await drawn(true);
    await p.waitForTimeout(1600);
    await p.evaluate(() =>
      document.querySelector("main").classList.add("busy"),
    );
    await drawn(false);
    await p.evaluate(() =>
      document.querySelector("main").classList.remove("busy"),
    );
    await drawn(true);
    // One that is swapped for another, as htmx does it, is drawn as well.
    await p.evaluate(() => {
      const old = document.querySelector(".cu-mosaic");
      const next = document.createElement("div");
      next.className = "cu-mosaic";
      next.dataset.cuPattern = "stairs";
      next.innerHTML = '<div class="cu-plate">New</div>';
      old.replaceWith(next);
    });
    await drawn(true);
    assert.equal(await p.locator(".cu-mosaic > canvas").count(), 1);
    // On a phone the squares stay in the last rows, however tall the words are.
    await p.setViewportSize({ width: 390, height: 800 });
    await p.evaluate(() => {
      document.querySelector(".cu-mosaic").dataset.clear = "middle";
    });
    assert.match(
      (
        await styleOf(p, ".cu-mosaic > canvas", [
          "mask-image",
          "-webkit-mask-image",
        ])
      ).join(),
      /100% - 64px/,
    );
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
    await terms.press("Space");
    assert.equal(await p.getByText("You must accept them").isVisible(), false);
    assert.equal(await terms.getAttribute("aria-invalid"), null);
    assert.equal(await terms.getAttribute("aria-describedby"), null);
    // The words alone name it, and the note is read after them.
    const news = p.getByRole("checkbox", {
      name: "Email me news",
      exact: true,
    });
    assert.equal(await news.count(), 1);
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
    ["cu-chips", "mine cu-chips"].map((classes) => {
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
    ].filter(([name]) => !process.env.ONLY || name.includes(process.env.ONLY));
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
