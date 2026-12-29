// What people do with a component: click, type, tab and drag. Runs in every
// browser as part of browser-check.mjs, on the page in tests/harness.
import assert from "node:assert/strict";

// In the page: put(id, name, props) shows a component, or changes its props.
export const helpers = () => {
  window.shown = {};
  window.log = [];
  window.put = (id, name, props = {}) => {
    const view = (window.shown[id] ??= window.capMount(name));
    view.box.id = id;
    view.render(props);
  };
};

export async function checkBehaviour(page, engine) {
  await page.evaluate(helpers);
  const run = (code, arg) => page.evaluate(code, arg);
  const put = async (id, name, props) => {
    await run(
      ([id, name, props]) => window.put(id, name, props),
      [id, name, props],
    );
    await page.waitForSelector("#" + id + " > *", { state: "attached" });
  };
  const clear = () =>
    run(() => {
      for (const view of Object.values(window.shown)) view.remove();
      window.shown = {};
      window.log = [];
    });
  const log = () => run(() => window.log);
  const focused = () =>
    run(() => {
      const el = document.activeElement;
      return el === document.body ? "nothing" : el.textContent.trim();
    });
  // Waits for something in the page, and says what it was when it does not come.
  const until = async (what, code, arg) => {
    try {
      await page.waitForFunction(code, arg);
    } catch (error) {
      assert.fail(what + " in " + engine + "\n" + error.message);
    }
  };
  const check = async (what, body) => {
    try {
      await body();
    } catch (error) {
      error.message = what + " (" + engine + "): " + error.message;
      throw error;
    }
    await clear();
  };

  await check("a busy submit button does not send its form", async () => {
    await run(() => {
      const form = document.body.appendChild(document.createElement("form"));
      form.id = "form";
      form.addEventListener("submit", (e) => {
        e.preventDefault();
        window.log.push("sent");
      });
      window.put("save", "Button", { type: "submit", loading: true });
      form.append(document.getElementById("save"));
    });
    await page.locator("#save button").click({ force: true });
    assert.deepEqual(await log(), []);
    await put("save", "Button", { type: "submit" });
    await page.locator("#save button").click();
    assert.deepEqual(await log(), ["sent"]);
    await run(() => document.getElementById("form").remove());
  });

  await check("a hold ends when the focus leaves", async () => {
    await run(() =>
      window.put("hold", "HoldButton", {
        duration: 0.2,
        onConfirm: () => window.log.push("confirmed"),
      }),
    );
    const button = page.locator("#hold button");
    await button.focus();
    // The page itself takes the focus away, so a slow machine is not too late.
    await button.evaluate((el) =>
      el.addEventListener("keydown", () => setTimeout(() => el.blur(), 40), {
        once: true,
      }),
    );
    await page.keyboard.down("Space");
    await until(
      "the focus leaves",
      () => !document.activeElement.closest("#hold"),
    );
    await page.waitForTimeout(500);
    await page.keyboard.up("Space");
    assert.deepEqual(await log(), []);
    // The newest handler counts, also when it is set during the hold.
    await button.focus();
    await page.keyboard.down("Space");
    await run(() =>
      window.put("hold", "HoldButton", {
        duration: 0.2,
        onConfirm: () => window.log.push("newest"),
      }),
    );
    await until("the hold confirms", () => window.log.length > 0);
    await page.keyboard.up("Space");
    assert.deepEqual(await log(), ["newest"]);
  });

  await check("a second click closes a list", async () => {
    for (const name of ["SelectMenu", "DropMenu"]) {
      await put("list", name);
      const open = () =>
        run(() => !!document.querySelector("#list :popover-open"));
      const button = page.locator("#list button").first();
      await button.click();
      await until(name + " opens", () =>
        document.querySelector("#list :popover-open"),
      );
      const tells = (value) =>
        until(
          name + " tells that it is " + (value === "true" ? "open" : "closed"),
          (value) =>
            document
              .querySelector("#list button")
              .getAttribute("aria-expanded") === value,
          value,
        );
      await tells("true");
      await button.click();
      await tells("false");
      // Long enough for a list that would open again by mistake.
      await page.waitForTimeout(150);
      assert.equal(await open(), false, name + " closes");
      await button.click();
      await tells("true");
      assert.equal(await open(), true, name + " opens again");
      // The list grows into its place, so its position counts after that.
      await run(() =>
        Promise.all(
          document
            .querySelector("#list :popover-open")
            .getAnimations()
            .map((motion) => motion.finished),
        ),
      );
      const at = await button.boundingBox();
      const list = await page.locator("#list :popover-open").boundingBox();
      const below = Math.abs(list.y - at.y - at.height) < 10;
      const above = Math.abs(at.y - list.y - list.height) < 10;
      assert.ok(
        Math.abs(list.x - at.x) < 2 && (below || above),
        name + " sits at its button",
      );
      await page.keyboard.press("Escape");
      await clear();
    }
    // Up from the search box goes to the last option.
    await put("list", "SelectMenu", {
      options: ["a", "b", "c"].map((value) => ({ value, label: value })),
    });
    await page.locator("#list button").first().click();
    await until("the search box is focused", () =>
      document.activeElement.matches("#list input"),
    );
    await page.keyboard.press("ArrowUp");
    assert.equal(await focused(), "c");
  });

  await check("the theme switcher leaves the page alone", async () => {
    await run(() => {
      Object.assign(document.documentElement.dataset, {
        capTheme: "paper",
        capMode: "light",
      });
      window.put("themes", "ThemeSwitcher", {
        onChange: (now) => window.log.push(now),
      });
    });
    await until("it shows the theme of the page", () =>
      [...document.querySelectorAll("#themes [aria-pressed=true]")]
        .map((el) => el.textContent)
        .join()
        .startsWith("paper,light"),
    );
    assert.deepEqual(await log(), []);
    await page.getByRole("button", { name: "mint" }).click();
    const settings = () =>
      run(() => {
        const { capTheme, capMode, capMaterial } =
          document.documentElement.dataset;
        return [capTheme, capMode, capMaterial].join();
      });
    assert.equal(await settings(), "mint,light,plain");
    assert.deepEqual(await log(), [
      { theme: "mint", mode: "light", material: "plain" },
    ]);
    await clear();
    await until(
      "the page gets its theme back",
      () => document.documentElement.dataset.capTheme === "paper",
    );
    assert.equal(await settings(), "paper,light,");
    await run(() => {
      delete document.documentElement.dataset.capTheme;
      document.documentElement.dataset.capMode = "dark";
    });
  });

  await check("toasts stay within their number", async () => {
    await put("toasts", "ToastStack", { visible: 1, life: 0 });
    const button = page.locator("#toasts > * > button");
    for (let i = 0; i < 4; i++) await button.click();
    assert.equal(await page.locator("#toasts li").count(), 1);
    await clear();
    await put("toasts", "ToastStack", { messages: [] });
    await button.click();
    assert.equal(await page.locator("#toasts li").count(), 0);
  });

  await check("a dialog closes from outside only", async () => {
    await put("dialog", "Modal", { trigger: "Open" });
    await page.locator("#dialog button").first().click();
    const dialog = page.locator("#dialog dialog");
    await dialog.waitFor();
    await page.evaluate(() =>
      Promise.all(
        document
          .querySelector("#dialog dialog")
          .getAnimations()
          .map((a) => a.finished),
      ),
    );
    const box = await dialog.boundingBox();
    const isOpen = () => dialog.evaluate((el) => el.open);
    // On its own padding.
    await page.mouse.click(box.x + 4, box.y + box.height / 2);
    await page.waitForTimeout(500);
    assert.equal(await isOpen(), true, "a click on the padding");
    // A selection that is dragged out of it.
    await page.mouse.move(box.x + 40, box.y + 30);
    await page.mouse.down();
    await page.mouse.move(box.x - 60, box.y + 30);
    await page.mouse.up();
    await page.waitForTimeout(500);
    assert.equal(await isOpen(), true, "a drag that ends outside");
    await page.mouse.click(box.x - 60, box.y + 30);
    await until(
      "a click outside closes it",
      () => !document.querySelector("#dialog dialog").open,
    );
  });

  await check("a tooltip describes its button", async () => {
    await put("tip", "Tooltip", { content: "Copies it" });
    await until("the description is there", () => {
      const button = document.querySelector("#tip button");
      const id = button.getAttribute("aria-describedby");
      return id && document.getElementById(id)?.textContent === "Copies it";
    });
  });

  await check("a mixed checkbox stays mixed", async () => {
    await put("mixed", "Checkbox", { mixed: true });
    const box = page.locator("#mixed input");
    const mixed = () => box.evaluate((el) => el.indeterminate);
    await until(
      "it starts mixed",
      () => document.querySelector("#mixed input").indeterminate,
    );
    await box.click({ force: true });
    await page.waitForTimeout(60);
    assert.equal(await mixed(), true);
    await put("mixed", "Checkbox", { mixed: false });
    await until(
      "it is no longer mixed",
      () => !document.querySelector("#mixed input").indeterminate,
    );
  });

  await check("a dial moves in small steps", async () => {
    await put("dial", "DialKnob", { max: 1, step: 0.1, value: 0.2 });
    const dial = page.locator("#dial [role=slider]");
    await dial.focus();
    await page.keyboard.press("ArrowUp");
    assert.equal(await dial.getAttribute("aria-valuenow"), "0.3");
    assert.equal(await page.locator("#dial small").innerText(), "0.3");
  });

  await check("a shortcut may be written in capitals", async () => {
    await put("commands", "CommandMenu", { hotkey: "K" });
    await page.waitForTimeout(60);
    await page.keyboard.press("Control+k");
    assert.equal(
      await run(() => document.activeElement.matches("#commands input")),
      true,
    );
  });

  await check("a closed card cannot be reached", async () => {
    await put("card", "MorphPill", { label: "Pick", options: ["Monday"] });
    const closed = () =>
      run(() => document.querySelector("#card .cu-morph-body").inert);
    assert.equal(await closed(), true);
    await page.locator("#card button").first().click();
    assert.equal(await closed(), false);
  });

  await check("the focus is not lost with a button", async () => {
    await put("pill", "MorphPill", { label: "Pick", options: ["Monday"] });
    const head = page.locator("#pill button").first();
    await head.focus();
    await page.keyboard.press("Enter");
    const option = page.getByRole("button", {
      name: "Monday",
      exact: true,
    });
    await option.focus();
    await page.keyboard.press("Enter");
    assert.equal(await focused(), "Booked Monday");
    await page.keyboard.press("Enter");
    await option.focus();
    await page.keyboard.press("Escape");
    assert.equal(await focused(), "Booked Monday");
    await clear();

    await put("tool", "ToolCall", {
      name: "search",
      confirm: "click",
      runTime: 0.1,
    });
    for (const [name, status] of [
      ["Approve", "Done"],
      ["Reset", "Needs approval"],
      ["Deny", "Denied"],
    ]) {
      const button = page.getByRole("button", { name });
      await button.waitFor();
      await button.focus();
      await page.keyboard.press("Enter");
      await until(
        "it says " + status,
        (status) =>
          document.querySelector("#tool [role=status]").textContent === status,
        status,
      );
      assert.equal(await focused(), "search" + status, "after " + name);
    }

    await put("tide", "TideMeter", { goal: 2, initial: 1 });
    const more = page.locator("#tide button").last();
    await more.focus();
    await page.keyboard.press("Enter");
    await page.keyboard.press("Enter");
    assert.equal(await focused(), "+");
    assert.match(await page.locator("#tide strong").innerText(), /^2/);
  });

  await check("changes are read out", async () => {
    // A screen reader follows an element that stays, not one that is replaced.
    const stays = async (selector, change) => {
      await page.waitForSelector(selector, { state: "attached" });
      await run((s) => (window.kept = document.querySelector(s)), selector);
      await change();
      await page.waitForTimeout(80);
      return run(
        (s) =>
          window.kept === document.querySelector(s) &&
          window.kept.textContent.trim(),
        selector,
      );
    };
    await put("name", "TextField", { hint: "" });
    assert.equal(
      await stays("#name [aria-live]", () =>
        put("name", "TextField", { hint: "", error: "Too short" }),
      ),
      "Too short",
    );
    await put("cups", "TideMeter", { goal: 5, initial: 1 });
    assert.match(
      await stays("#cups [aria-live]", () =>
        page.locator("#cups button").last().click(),
      ),
      /^2/,
    );
    await put("sent", "LiquidToast", { title: "Sent", detail: "now" });
    assert.equal(
      await stays("#sent > [role=status]", () =>
        page.locator("#sent button").click(),
      ),
      "Sent now",
    );
    for (const name of ["WaveSlider", "TickSlider"]) {
      await put(name, name, { label: "Gain" });
      assert.equal(
        await page.locator("#" + name + " input").getAttribute("aria-label"),
        "Gain",
      );
    }
  });

  await check("props that change later count", async () => {
    await put("voice", "VoiceDots", { listening: true });
    await put("voice", "VoiceDots", { listening: false });
    await page.getByRole("button", { name: "Start listening" }).waitFor();

    await put("tabs", "SlidingTabs", { items: ["a", "b", "c"], initial: 2 });
    await put("tabs", "SlidingTabs", { items: ["a", "b"], initial: 2 });
    await until(
      "the last tab is chosen",
      () =>
        document.querySelector("#tabs [aria-pressed=true]")?.textContent ===
        "b",
    );

    // Moves to a new starting value, and keeps the focus while it does.
    await put("wave", "WaveSlider", { initial: 20 });
    const wave = page.locator("#wave input");
    await wave.focus();
    await put("wave", "WaveSlider", { initial: 60 });
    await until(
      "the slider follows",
      () => document.querySelector("#wave input").value === "60",
    );
    assert.equal(
      await wave.evaluate((el) => el === document.activeElement),
      true,
    );

    // Shows nothing without steps.
    await run(() => window.put("meadow", "MeadowCard", { steps: [] }));
    await page.waitForTimeout(60);
    await run(() =>
      window.put("meadow", "MeadowCard", {
        steps: [{ title: "One", body: "b", action: "Go" }],
      }),
    );
    await until("the meadow is drawn", () => {
      const canvas = document.querySelector("#meadow canvas");
      canvas?.scrollIntoView();
      return canvas
        ?.getContext("2d")
        .getImageData(0, 0, canvas.width, canvas.height)
        .data.some((value) => value);
    });
  });

  await check("a player goes on with new tracks", async () => {
    // No sound card is needed: only what the player asks for matters.
    await run(() => {
      const own = HTMLMediaElement.prototype.play;
      window.restorePlay = () => (HTMLMediaElement.prototype.play = own);
      HTMLMediaElement.prototype.play = function () {
        window.log.push(this.getAttribute("src"));
        this.dispatchEvent(new Event("play"));
        return Promise.resolve();
      };
    });
    const tracks = (src) => ({
      tracks: [{ title: src, artist: "a", cover: "", src }],
    });
    await put("player", "GlassPlayer", tracks("/a.mp3"));
    await page.getByRole("button", { name: "Play" }).click();
    await page.getByRole("button", { name: "Pause" }).waitFor();
    await put("player", "GlassPlayer", tracks("/b.mp3"));
    await until("the next one plays", () => window.log.includes("/b.mp3"));
    await run(() => window.restorePlay());
  });

  await check("a mouse click keeps a hovered folder open", async () => {
    await put("folder", "GlassFolder", {
      title: "T",
      files: ["a"],
      trigger: "hover",
    });
    const folder = page.locator("#folder button");
    const open = () => folder.getAttribute("aria-expanded");
    await page.mouse.move(0, 0);
    await folder.hover();
    await until(
      "it opens",
      () =>
        document
          .querySelector("#folder button")
          .getAttribute("aria-expanded") === "true",
    );
    await folder.click();
    assert.equal(await open(), "true");
    await folder.focus();
    await page.keyboard.press("Enter");
    assert.equal(await open(), "false", "the keyboard still closes it");
  });

  await check("a tall block in a list appears", async () => {
    await put("reveal", "ScrollReveal", {
      items: ["long text ".repeat(500), "short"],
    });
    await until(
      "it is shown",
      () => document.querySelector("#reveal li").dataset.in === "true",
    );
    assert.equal(
      await page.locator("#reveal li").last().getAttribute("data-in"),
      "false",
    );
  });

  await check("nothing is drawn off the screen", async () => {
    await run(() => {
      const space = document.body.appendChild(document.createElement("div"));
      space.id = "space";
      space.style.height = "6000px";
      const own = CanvasRenderingContext2D.prototype.clearRect;
      window.frames = {};
      CanvasRenderingContext2D.prototype.clearRect = function (...box) {
        const id = this.canvas.closest("[id]")?.id;
        window.frames[id] = (window.frames[id] ?? 0) + 1;
        return own.apply(this, box);
      };
      window.put("shape", "DitherShape", { dot: 0 });
      window.put("mic", "VoiceDots");
    });
    await page.waitForTimeout(400);
    const frames = async () => {
      await run(() => (window.frames = {}));
      await page.waitForTimeout(400);
      return run(() => window.frames);
    };
    assert.deepEqual(await frames(), {});
    await page.locator("#mic").scrollIntoViewIfNeeded();
    await until("they move in view", () => window.frames.mic > 2);
    await page.locator("#shape").scrollIntoViewIfNeeded();
    await until("they move in view", () => window.frames.shape > 2);
    await run(() => {
      document.getElementById("space").remove();
      scrollTo(0, 0);
    });
  });

  await check("a slow machine still draws", async () => {
    // There the browser reports "not in view" and "in view" in one go.
    await run(() => {
      const Own = window.IntersectionObserver;
      window.restoreObserver = () => (window.IntersectionObserver = Own);
      window.IntersectionObserver = class extends Own {
        constructor(call, options) {
          super(
            (entries, self) =>
              call(
                entries.flatMap((entry) => [
                  {
                    target: entry.target,
                    isIntersecting: false,
                    intersectionRatio: 0,
                  },
                  entry,
                ]),
                self,
              ),
            options,
          );
        }
      };
    });
    const drawn = () =>
      [...document.querySelectorAll("#slow canvas")].some((canvas) =>
        canvas
          .getContext("2d")
          .getImageData(0, 0, canvas.width, canvas.height)
          .data.some((value) => value),
      );
    for (const name of [
      "MeadowCard",
      "DitherShape",
      "VoiceDots",
      "AsciiKnot",
      "DotOrb",
      "Mosaic",
    ]) {
      await put("slow", name, name === "Mosaic" ? { children: "Words" } : {});
      await page.locator("#slow").scrollIntoViewIfNeeded();
      await until(name + " is drawn", drawn);
      await clear();
    }
    await put("slow", "NeedleField");
    await until(
      "the needles turn",
      () =>
        document.querySelector("#slow .cu-needles-grid").firstElementChild.style
          .rotate,
    );
    await clear();
    await run(() => {
      window.asked = 0;
      window.put("slow", "LoadMore", {
        auto: true,
        onMore: () => window.asked++,
      });
    });
    await until("more is asked for", () => window.asked === 1);
    await clear();
    await put("slow", "NumberTicker", { value: 42 });
    await until("the number counts up", () =>
      document
        .querySelector("#slow .cu-digit > span")
        .style.transform.includes("-4em"),
    );
    await run(() => window.restoreObserver());
  });

  await check("needles follow with less motion too", async () => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await put("field", "NeedleField");
    const grid = page.locator("#field .cu-needles-grid");
    const angle = () =>
      grid.evaluate((el) => el.firstElementChild.style.rotate);
    await grid.scrollIntoViewIfNeeded();
    const box = await grid.boundingBox();
    const still = await angle();
    await page.mouse.move(box.x + box.width - 5, box.y + 5);
    const turned = (from) =>
      until(
        "the needles turn",
        (from) =>
          document.querySelector("#field .cu-needles-grid").firstElementChild
            .style.rotate !== from,
        from,
      );
    await turned(still);
    const first = await angle();
    await page.mouse.move(box.x + 5, box.y + box.height - 5);
    await turned(first);
    await page.emulateMedia({ reducedMotion: null });
  });

  await check("an icon in characters has its gradient", async () => {
    await put("icon", "CapIcon", {
      name: "star",
      variant: "ascii-3d",
      size: 96,
    });
    await until("it is painted with it", () =>
      [...document.querySelectorAll("#icon text")].some((el) =>
        getComputedStyle(el).fill.includes("url("),
      ),
    );
  });

  // The theme functions, on elements of the page.
  const themes = await run(async () => {
    const [
      { applyTheme, createTheme },
      { defineCapitanoElements },
      { capLayout, capTheme },
    ] = await window.capThemes();
    const el = document.createElement("div");
    el.dataset.capMode = "light";
    const now = () =>
      [el.dataset.capTheme, el.dataset.capMode, el.dataset.capMaterial].join();
    const brand = createTheme({
      accent: "#ff6a2b",
      name: "brand",
      material: "glass",
    });
    const result = [];
    applyTheme(brand, { target: el });
    result.push(
      now(),
      el.style.getPropertyValue("--cap-bg") === brand.colors.light.bg,
    );
    applyTheme("mint", { target: el, mode: "dark", material: "soft" });
    result.push(now(), el.style.length);
    applyTheme(null, { target: el });
    result.push(now());

    const early = document.createElement("cap-early");
    early.theme = brand;
    document.body.append(early);
    defineCapitanoElements("cap-early");
    result.push(early.dataset.capTheme);
    early.remove();

    const box = document.createElement("div");
    capLayout(box, { piece: "box", material: "glass", label: "Filters" });
    result.push(box.dataset.capMaterial, box.getAttribute("aria-label"));
    capTheme(box, null).update(null);
    return result;
  });
  assert.deepEqual(
    themes,
    [
      "brand,light,glass",
      true,
      "mint,dark,soft",
      0,
      ",light,",
      "brand",
      "glass",
      "Filters",
    ],
    "themes in " + engine,
  );
}
