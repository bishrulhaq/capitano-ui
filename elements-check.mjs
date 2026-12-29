// The custom elements on a plain HTML page: no framework, no build step, and a
// content security policy that forbids inline scripts and styles.
//   node elements-check.mjs                    Chrome, WebKit (Safari) and Firefox
//   BROWSERS=chromium node elements-check.mjs  one engine
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { createServer } from "node:http";
import { dirname, extname, join, normalize } from "node:path";
import { fileURLToPath } from "node:url";
import { chromium, firefox, webkit } from "playwright";
import { fixtures } from "./tests/fixtures.mjs";

const root = dirname(fileURLToPath(import.meta.url));
const pkg = join(root, "package");
const page = readFileSync(join(root, "tests/elements.html"), "utf8");
const formPage = readFileSync(join(root, "tests/elements-forms.html"), "utf8");
const kinds = { ".js": "text/javascript", ".css": "text/css" };
const server = createServer((request, response) => {
  const path = normalize(new URL(request.url, "http://x").pathname);
  if (path === "/" || path === "/parts" || path === "/forms") {
    // /parts loads the separate files, as an app with a bundler does.
    response.setHeader("content-type", "text/html; charset=utf-8");
    response.setHeader(
      "content-security-policy",
      "default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self' data:; connect-src 'self'; form-action 'self'",
    );
    response.end(
      path === "/forms"
        ? formPage
        : path === "/"
          ? page
          : page.replace("/elements.js", "/elements/all.js"),
    );
    return;
  }
  try {
    const body = readFileSync(join(pkg, path));
    response.setHeader("content-type", kinds[extname(path)] ?? "text/plain");
    response.end(body);
  } catch {
    response.statusCode = path === "/favicon.ico" ? 204 : 404;
    response.end();
  }
});
await new Promise((done) => server.listen(0, "127.0.0.1", done));
const address = `http://127.0.0.1:${server.address().port}/`;

// Every element has its own file, and the file says its tag and component.
const made = readdirSync(join(pkg, "elements"))
  .filter((name) => name.endsWith(".js") && name !== "all.js")
  .map((name) =>
    readFileSync(join(pkg, "elements", name), "utf8")
      .match(/capElement\("([\w-]+)", (\w+)/)
      .slice(1),
  );
assert.ok(made.length > 90, "found " + made.length);
// Content goes between the tags here, and is no property.
const values = JSON.parse(
  JSON.stringify(fixtures, (key, value) =>
    key === "icon" ? "i" : key === "children" ? undefined : value,
  ),
);

async function check(p, path) {
  const errors = [];
  p.on("pageerror", (error) => errors.push(String(error)));
  p.on("console", (message) => {
    if (message.type() === "error") errors.push(message.text());
  });
  await p.goto(new URL(path, address).href);
  // The page's own error says more than a wait that ran out.
  await p
    .waitForFunction(() => !!customElements.get("cap-drop-menu"), null, {
      timeout: 4000,
    })
    .catch(() => assert.fail("not registered: " + errors.join("\n")));
  const run = (read, arg) => p.evaluate(read, arg);
  const soon = (read, arg) =>
    p.waitForFunction(read, arg, { timeout: 4000 }).then(() => {});
  // Notes every event of the library in the order it happens.
  await run(() => {
    window.heard = [];
    for (const name of ["change", "select", "confirm", "click"])
      document.addEventListener("cap-" + name, (event) =>
        window.heard.push([event.target.id, name, event.detail]),
      );
  });
  const last = () => run(() => window.heard.at(-1));

  // Attributes and content.
  const save = await run(() => {
    const tag = document.getElementById("save");
    const button = tag.querySelector("button");
    const icon = tag.querySelector(".icon");
    return {
      text: button.textContent.trim(),
      variant: button.dataset.variant,
      wide: button.classList.contains("wide"),
      label: button.getAttribute("aria-label"),
      full: getComputedStyle(button).display,
      ids: document.querySelectorAll("#save, [id=save]").length,
      box: getComputedStyle(tag).display,
      icon: !!icon && icon.closest("button") === button,
      first: icon.compareDocumentPosition(tag.querySelector(".word")),
    };
  });
  assert.deepEqual(save, {
    text: "Save",
    variant: "soft",
    wide: true,
    label: "Save it",
    full: "inline-flex",
    ids: 1,
    box: "contents",
    icon: true,
    first: 4,
  });
  await p.locator("#save button").click();
  assert.deepEqual((await last()).slice(0, 2), ["save", "click"]);
  await run(() => {
    const tag = document.getElementById("save");
    tag.setAttribute("variant", "ghost");
    tag.setAttribute("aria-label", "Keep it");
    tag.loading = true;
  });
  await soon(() => {
    const button = document.querySelector("#save button");
    return (
      button.dataset.variant === "ghost" &&
      button.getAttribute("aria-label") === "Keep it" &&
      button.getAttribute("aria-busy") === "true"
    );
  });
  assert.equal(
    await run(() => {
      const tag = document.getElementById("save");
      tag.setAttribute("size", "l");
      return tag.size;
    }),
    "l",
    "a property knows an attribute at once",
  );
  assert.equal(
    await run(() => getComputedStyle(document.getElementById("gone")).display),
    "none",
    "hidden works",
  );
  assert.equal(
    await run(() => typeof document.querySelector("cap-icon").animate),
    "function",
    "methods of the browser are left alone",
  );

  // A form is sent with every value, and put back.
  const sent = () =>
    run(() =>
      Object.fromEntries(new FormData(document.getElementById("form"))),
    );
  const start = {
    email: "ann@example.test",
    note: "",
    news: "yes",
    plan: "pro",
    fruit: "pear",
    sound: "on",
    level: "40",
  };
  assert.deepEqual(await sent(), start);
  assert.equal(
    await run(() => document.getElementById("form").elements.email.value),
    "ann@example.test",
    "one field for each name",
  );
  await p.locator("#email input").fill("bob@example.test");
  assert.deepEqual(await last(), ["email", "change", "bob@example.test"]);
  assert.equal(
    await run(() => document.getElementById("email").value),
    "bob@example.test",
  );
  await p.locator("#news input").click({ force: true });
  assert.deepEqual(await last(), ["news", "change", false]);
  await p.locator("#plan").getByText("Free").click();
  await p.locator("#fruit .cu-select-trigger").click();
  await p.getByRole("option", { name: "Fig" }).click();
  assert.deepEqual(await last(), ["fruit", "change", "fig"]);
  await p.locator("#sound input").click();
  await p.locator("#level input").focus();
  await p.keyboard.press("ArrowRight");
  assert.deepEqual(await sent(), {
    email: "bob@example.test",
    note: "",
    plan: "free",
    fruit: "fig",
    level: "41",
  });
  await run(() => document.getElementById("form").reset());
  await soon(
    () => document.querySelector("#email input").value === "ann@example.test",
  );
  await soon(() => document.querySelector("#news input").checked);
  assert.deepEqual(await sent(), start, "reset puts everything back");
  await run(() =>
    document.getElementById("fruit").setAttribute("value", "fig"),
  );
  await soon(() =>
    /Fig/.test(document.querySelector("#fruit .cu-select-trigger").textContent),
  );
  assert.equal((await sent()).fruit, "fig", "a new value in the markup counts");
  // A required field stops the form, and Enter sends it.
  assert.equal(
    await run(() => document.getElementById("form").checkValidity()),
    true,
  );
  await p.locator("#email input").fill("");
  assert.equal(
    await run(() => document.getElementById("form").checkValidity()),
    false,
  );
  await p.locator("#email input").fill("x@example.test");
  await run(() =>
    document.getElementById("form").addEventListener("submit", (event) => {
      event.preventDefault();
      window.submitted = true;
    }),
  );
  await p.keyboard.press("Enter");
  await soon(() => window.submitted);

  // Lists: from JSON, from text, from content and from a property.
  await p.locator("#menu .cu-menu-trigger").click();
  await p.getByRole("menuitem", { name: "Copy" }).click();
  assert.deepEqual(await last(), [
    "menu",
    "select",
    [{ label: "Copy", hint: "C" }, 0],
  ]);
  // Rows and buttons can be links, but not to a script.
  await p.locator("#links .cu-menu-trigger").click();
  assert.deepEqual(
    await run(() =>
      [...document.querySelectorAll("#links [role=menuitem]")].map((row) => [
        row.localName,
        row.getAttribute("href"),
      ]),
    ),
    [
      ["a", "#notes"],
      ["button", null],
      ["button", null],
    ],
  );
  // The list takes the focus once it is open.
  await soon(() => document.activeElement.getAttribute("href") === "#notes");
  await p.keyboard.press("Enter");
  await soon(() => location.hash === "#notes");
  await p.locator("#go a").click();
  await soon(() => location.hash === "#went");
  assert.equal(await p.locator("#stay a").getAttribute("href"), null);
  // The tag is the button: quiet while busy or disabled, pressed by click().
  assert.deepEqual(
    await run(async () => {
      const form = document.createElement("form");
      const tag = document.createElement("cap-button");
      const pressed = [];
      const turn = () => new Promise((done) => setTimeout(done, 30));
      form.addEventListener("submit", (event) => {
        event.preventDefault();
        pressed.push("submit");
      });
      tag.addEventListener("click", () => pressed.push("click"));
      tag.type = "submit";
      form.append(tag);
      document.body.append(form);
      await turn();
      tag.click();
      for (const off of [
        { loading: true },
        { disabled: true },
        { href: "#x" },
      ]) {
        Object.assign(tag, { loading: false, disabled: false }, off);
        if (off.href) tag.disabled = true;
        await turn();
        tag.click();
        tag.querySelector(".cu-btn-face").click();
      }
      form.remove();
      return pressed;
    }),
    ["click", "submit"],
  );
  await p.locator("#find input").fill("home");
  await p.keyboard.press("Enter");
  await soon(() => location.hash === "#home");
  assert.deepEqual(await p.locator("#tabs button").allTextContents(), [
    "Day",
    "Week",
    "Month",
  ]);
  await p.locator("#tabs button").nth(1).click();
  assert.deepEqual(await last(), ["tabs", "change", 1]);
  await p.locator("#faq button", { hasText: "Second" }).click();
  await p.locator("#faq .answer").waitFor();
  assert.equal(await p.locator("#faq .cu-card").count(), 2);
  const laps = p.locator("#ribbon .lap");
  assert.ok((await laps.count()) > 1, "content that is drawn twice is copied");
  assert.equal(
    await run(() => document.querySelectorAll("#lap-one").length),
    1,
    "without its id",
  );
  assert.equal(await p.locator("#reveal li").count(), 2);
  await run(() => {
    const menu = document.createElement("cap-drop-menu");
    menu.id = "own";
    const icon = document.createElement("em");
    icon.className = "own-icon";
    menu.items = [
      { label: "Mine", icon, onSelect: () => (window.picked = true) },
    ];
    document.body.append(menu);
  });
  await p.locator("#own .cu-menu-trigger").click();
  assert.equal(await p.locator("#own .own-icon").count(), 1);
  await p.getByRole("menuitem", { name: "Mine" }).click();
  assert.equal(await run(() => window.picked), true);

  // A dialog holds content of the page, with its listeners and its fields.
  await run(() =>
    document
      .getElementById("inside")
      .addEventListener("click", () => (window.inside = true)),
  );
  assert.equal(await p.locator("#inside").isVisible(), false);
  await p.getByRole("button", { name: "Delete", exact: true }).click();
  await p.locator("#inside").click();
  assert.equal(await run(() => window.inside), true);
  assert.equal(
    await run(() =>
      document.querySelector("#ask cap-view").getAttribute("title"),
    ),
    "",
    "the title is no tip over the dialog",
  );
  await p.getByRole("button", { name: "Yes, delete" }).click();
  assert.equal((await last())[1], "confirm");
  await p.locator("#inside").waitFor({ state: "hidden" });

  // What other scripts do to a page.
  const settled = () => run(() => new Promise((done) => setTimeout(done, 30)));
  const words = (id) =>
    run((id) => document.getElementById(id).textContent.trim(), id);
  await run(() => {
    const tag = document.getElementById("swap");
    window.kept = tag.querySelector("b");
    tag.textContent = "Newer";
  });
  await settled();
  assert.equal(await words("swap"), "Newer", "new markup replaces the old");
  assert.equal(await p.locator("#swap button").count(), 1);
  await run(() =>
    document.getElementById("swap").append(document.createTextNode(" still")),
  );
  await settled();
  assert.equal(await words("swap"), "Newer still", "and more is added to it");
  await run(() => {
    const tag = document.getElementById("swap");
    tag.querySelector("button").dataset.mark = "same";
    document.body.append(tag);
  });
  await settled();
  assert.equal(
    await p.locator("#swap button[data-mark=same]").count(),
    1,
    "a move keeps the drawing",
  );
  await run(() => {
    const twin = document.getElementById("swap").cloneNode(true);
    twin.id = "twin";
    document.body.append(twin);
  });
  await settled();
  assert.equal(await words("twin"), "Newer still", "a clone is drawn once");
  assert.equal(await p.locator("#twin button").count(), 1);
  assert.equal(
    await run(async () => {
      const tag = document.getElementById("twin");
      tag.remove();
      await new Promise((done) => setTimeout(done, 30));
      return tag.outerHTML;
    }),
    '<cap-button id="twin">Newer still</cap-button>',
    "a tag that is taken out is as it was written",
  );

  // A tag waits for a list it needs, and data that is no list is no data.
  assert.deepEqual(
    await run(async () => {
      const turn = () => new Promise((done) => setTimeout(done, 30));
      const tag = document.createElement("cap-sliding-tabs");
      const drawn = [];
      const look = () => drawn.push(tag.querySelectorAll("button").length);
      document.body.append(tag);
      await turn();
      look();
      for (const items of [null, ["A", "B"], null, {}, ["A", "B", "C"]]) {
        tag.items = items;
        await turn();
        look();
      }
      tag.remove();
      return drawn;
    }),
    [0, 0, 2, 2, 2, 3],
  );
  // A name that is not in a table is not looked up in what every object has.
  // Preact once wrote on that, and no tag on the page worked any more.
  assert.deepEqual(
    await run(async () => {
      const turn = () => new Promise((done) => setTimeout(done, 30));
      const before = Object.getOwnPropertyNames(Object.prototype).length;
      const drawn = [];
      for (const name of ["__proto__", "constructor", "typo"]) {
        const tags = ["ink-pulse", "agent-steps", "status-capsule", "icon"].map(
          (tag) => document.createElement("cap-" + tag),
        );
        for (const tag of tags) {
          for (const key of ["phase", "state", "enter", "charm"])
            tag.setAttribute(key, name);
          if (tag.localName === "cap-icon") tag.name = "network";
          document.body.append(tag);
        }
        await turn();
        drawn.push(
          tags.filter((tag) => tag.querySelector("cap-view > *")).length,
        );
        for (const tag of tags) tag.remove();
      }
      const after = Object.getOwnPropertyNames(Object.prototype).length;
      return [drawn, after - before];
    }),
    [[4, 4, 4], 0],
  );

  // Nothing from an attribute runs, loads or leaves its own value.
  assert.deepEqual(
    await run(() => {
      const html = document.getElementById("hostile").innerHTML;
      return [/evil\.example/.test(html), "ran" in window];
    }),
    [false, false],
  );
  assert.deepEqual(errors, [], "no errors on the page");

  // Every element draws, with what its component needs.
  const empty = await run(
    async ([made, values]) => {
      const bad = [];
      for (const [tag, name] of made) {
        const el = document.createElement(tag);
        Object.assign(el, values[name]);
        if (name === "CapIcon" || name === "AsciiIcon") el.name = "network";
        if (name === "RippleButton") el.textContent = "Go";
        document.body.append(el);
        await new Promise((done) => setTimeout(done));
        if (!el.querySelector("cap-view > *")) bad.push(tag);
        el.remove();
      }
      return bad;
    },
    [made, values],
  );
  assert.deepEqual(empty, [], "every element draws something");
  assert.deepEqual(errors, [], "and none of them breaks");

  // An entry that is not there counts as one with nothing in it, in a list
  // whose entries hold content. The tag draws, and the others with it.
  const holed = await run(
    async ([made, values]) => {
      const bad = [];
      for (const [tag, prop] of [
        ["cap-accordion", "items"],
        ["cap-bento-grid", "items"],
        ["cap-command-menu", "commands"],
        ["cap-glass-dock", "items"],
        ["cap-sliding-tabs", "items"],
        ["cap-chips", "options"],
        ["cap-table", "rows"],
      ]) {
        const name = made.find(([own]) => own === tag)?.[1];
        const good = values[name]?.[prop] ?? [{ label: "One", title: "One" }];
        for (const entry of [null, undefined, false, 0, ""]) {
          const el = document.createElement(tag);
          Object.assign(el, values[name]);
          el[prop] = [entry, ...good];
          document.body.append(el);
          await new Promise((done) => setTimeout(done));
          if (!el.querySelector("cap-view > *")) bad.push(tag + " " + entry);
          el.remove();
        }
      }
      return bad;
    },
    [made, values],
  );
  assert.deepEqual(holed, [], "a list with an empty entry still draws");
  assert.deepEqual(errors, [], "and breaks nothing");
}

// The form tags on a page that also loads html.js, which runs the same parts
// when a server writes them. Each press counts once, each name is sent once.
async function forms(p) {
  const errors = [];
  p.on("pageerror", (error) => errors.push(String(error)));
  p.on("console", (message) => {
    if (message.type() === "error") errors.push(message.text());
  });
  await p.goto(new URL("/forms", address).href);
  await p.waitForFunction(
    () =>
      !!document.querySelector("#guests input") &&
      !!document.querySelector("#plan input"),
  );
  const run = (read, arg) => p.evaluate(read, arg);
  const active = () =>
    run(() => document.activeElement.name ?? document.activeElement.id);
  const value = (field) => p.locator(field).inputValue();

  // html.js gives the focus to problems that a server wrote. The ones of the
  // tag come later on the page, asked for no focus, and get none.
  assert.equal(await active(), "written");
  await p.locator("#problems a").click();
  assert.equal(await active(), "name");
  // An address that cannot be read is no error, and the next one works.
  await p.locator("#written a").first().click();
  await p.locator("#written a").last().click();
  assert.equal(await active(), "seats");

  await p.locator("#guests button").last().click();
  assert.equal(await value("#guests input"), "5");
  await p.locator("#seats button").last().click();
  assert.equal(await value("#seats input"), "3");
  // A field with step="any" has no step to take.
  await p.locator("#any button").click();

  await p.locator("#code input").first().click();
  await p.keyboard.type("12ab34-56");
  await p.locator("#volume input").focus();
  await p.keyboard.press("ArrowRight");
  assert.equal(await p.locator("#volume output").textContent(), "41%");
  await p.locator("#period").getByText("Week").click();
  await p.locator('#topic input[value="b"]').check();
  await p.locator('#color label[title="Moss"]').click();
  await p.locator("#sound").getByText("Sound").click();
  await p.locator("#plan").getByText("Free").click();
  // A checkbox says what is wrong. Options sit under their headings, and a
  // tag inside the group is one more item after the last option.
  assert.equal(
    await p.locator("#terms small").textContent(),
    "You must accept them",
  );
  const colors = p.locator("#scene").getByRole("group", { name: "Colors" });
  await colors.locator(".cu-radio-more input[type=file]").waitFor({
    state: "attached",
  });
  assert.equal(await p.locator("#scene .cu-radio-more").count(), 1);
  // The tag in it fills the place of a picture, as plain HTML does.
  const [place, button] = await run(() =>
    [".cu-radio-more", ".cu-radio-more .cu-file"].map((part) => {
      const box = document
        .querySelector("#scene " + part)
        .getBoundingClientRect();
      return [box.left, box.top, box.width, box.height].map(Math.round);
    }),
  );
  assert.deepEqual(button, place);
  assert.ok(Math.abs(place[3] - place[2] * 0.75) <= 1, "four to three");
  await colors.getByText("Sky").click();
  assert.deepEqual(
    await run(() =>
      [...new FormData(document.getElementById("form"))].map((pair) =>
        // A file field with no file sends an empty name.
        pair.map((part) => part.name ?? part).join("="),
      ),
    ),
    [
      "name=Ada",
      "guests=5",
      "code=123456",
      "volume=41",
      "subject=bio",
      "period=week",
      "topic=a",
      "topic=b",
      "color=moss",
      "news=1",
      "plan=free",
      "scene=sky",
      "picture=",
      "seats=3",
      "any=",
    ],
  );

  // A file that was refused is forgotten when the form is reset, and the form
  // can be sent again.
  const upload = p.locator("#scene input[type=file]");
  await p
    .locator("#scene cap-file-button")
    .evaluate((tag) => tag.setAttribute("max-bytes", "10"));
  const valid = () =>
    run(() => document.getElementById("form").checkValidity());
  assert.equal(await valid(), true);
  await p.waitForFunction(async () => {
    const field = document.querySelector("#scene input[type=file]");
    const data = new DataTransfer();
    data.items.add(new File(["x".repeat(50)], "big.txt"));
    field.files = data.files;
    field.dispatchEvent(new Event("change", { bubbles: true }));
    return !field.checkValidity();
  });
  assert.equal(await valid(), false);
  await run(() => document.getElementById("form").reset());
  await p.waitForFunction(() =>
    document.getElementById("form").checkValidity(),
  );
  assert.equal(await upload.evaluate((el) => el.files.length), 0);

  // One event, one toast, in the place the tag made for them.
  await run(() =>
    document.dispatchEvent(new CustomEvent("cap-toast", { detail: "Saved" })),
  );
  await p.locator(".cu-toastie").waitFor();
  assert.deepEqual(
    await run(() => [
      document.querySelectorAll(".cu-toaster").length,
      document.querySelectorAll(".cu-toastie").length,
    ]),
    [1, 1],
  );
  assert.deepEqual(errors, [], "no errors on the page");
}

const engines = [
  ["chromium", chromium, { channel: "chrome" }],
  ["webkit", webkit, {}],
  ["firefox", firefox, {}],
].filter(
  ([name]) =>
    !process.env.BROWSERS || process.env.BROWSERS.split(",").includes(name),
);
let failed = 0;
// The engines do not share anything, so they run side by side.
await Promise.all(
  engines.map(async ([name, engine, options]) => {
    const browser = await engine.launch(options);
    try {
      for (const path of ["/", "/parts"]) {
        const p = await browser.newPage();
        p.setDefaultTimeout(4000);
        await check(p, path);
        await p.close();
      }
      const p = await browser.newPage();
      p.setDefaultTimeout(4000);
      await forms(p);
      await p.close();
      console.log("ok   ", name);
    } catch (error) {
      failed++;
      console.log(
        "FAIL ",
        name,
        "\n",
        error.message,
        "\n",
        error.stack
          .split("\n")
          .filter((l) => /elements-check/.test(l))
          .join("\n"),
      );
    } finally {
      await browser.close();
    }
  }),
);
server.close();
if (failed) process.exit(1);
console.log(`Element checks passed for ${made.length} elements`);
