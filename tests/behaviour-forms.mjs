// What people do with the form parts, dialogs, popovers and toasts. Runs in
// every browser as part of browser-check.mjs, in a tab of its own.
import assert from "node:assert/strict";
import { helpers } from "./behaviour.mjs";

export async function checkForms(page, engine) {
  await page.evaluate(helpers);
  const run = (code, arg) => page.evaluate(code, arg);
  const log = () => run(() => window.log);
  const logged = (...want) =>
    page.waitForFunction(
      (want) => JSON.stringify(window.log) === want,
      JSON.stringify(want),
    );
  const box = page.locator("#part");
  const button = (name) => box.getByRole("button", { name, exact: true });
  const check = async (what, body) => {
    try {
      await body();
    } catch (error) {
      error.message = `${what} (${engine}): ${error.message}\nlog: ${JSON.stringify(await log())}`;
      throw error;
    }
    await run(() => {
      for (const view of Object.values(window.shown)) view.remove();
      window.shown = {};
      window.log = [];
    });
  };
  // Shows a component. The names of its calls are logged with what they say.
  const show = async (name, props = {}, calls = []) => {
    await run(
      ([name, props, calls]) => {
        const all = { ...props };
        for (const call of calls)
          all[call] = (value) =>
            window.log.push(value === undefined ? call : value);
        window.put("part", name, all);
      },
      [name, props, calls],
    );
    await page.waitForSelector("#part > *", { state: "attached" });
  };
  const modal = (is) =>
    page.waitForFunction(
      (is) => document.querySelector("#part dialog").matches(":modal") === is,
      is,
    );

  await check("a dialog opens, closes and says so", async () => {
    await show(
      "Dialog",
      { trigger: "Open it", title: "Invite", dialogId: "ask" },
      ["onOpen", "onClose"],
    );
    await button("Open it").click();
    await modal(true);
    await logged("onOpen");
    await page.keyboard.press("Escape");
    await modal(false);
    await logged("onOpen", "onClose");
    // From a button somewhere else on the page, with no script of its own.
    await run(() => {
      const far = document.createElement("button");
      far.id = "far";
      far.type = "button";
      far.textContent = "Far away";
      far.setAttribute("commandfor", "ask");
      far.setAttribute("command", "show-modal");
      document.body.append(far);
    });
    await page.locator("#far").click();
    await modal(true);
    await button("Close").click();
    await modal(false);
    await page.locator("#far").click();
    await modal(true);
    await page.mouse.click(3, 3);
    await modal(false);
    await run(() => document.getElementById("far").remove());
  });
  await check("a dialog follows open", async () => {
    await show("Dialog", { open: true, title: "Invite" });
    await modal(true);
    await show("Dialog", { open: false, title: "Invite" });
    await modal(false);
  });

  await check("a popover opens and closes at its button", async () => {
    await show("Popover", { label: "Filters" }, ["onToggle"]);
    const card = box.locator(".cu-pop-card");
    await button("Filters").click();
    await card.waitFor();
    await button("Filters").click();
    await card.waitFor({ state: "hidden" });
    await logged(true, false);
    await button("Filters").click();
    await card.waitFor();
    await page.keyboard.press("Escape");
    await card.waitFor({ state: "hidden" });
  });

  await check("toasts come from a script and an event", async () => {
    await show("Toaster", { position: "top-end" });
    const row = (text) => box.locator(".cu-toastie", { hasText: text });
    const send = (detail) =>
      run(
        (detail) =>
          document.dispatchEvent(new CustomEvent("cap-toast", { detail })),
        detail,
      );
    await page.mouse.move(3, 700);
    await send({ title: "Kept", life: 0 });
    await send({ title: "Gone", life: 0.2 });
    await row("Gone").waitFor({ state: "attached" });
    await row("Gone").waitFor({ state: "detached" });
    await row("Kept").getByRole("button", { name: "Dismiss Kept" }).click();
    await row("Kept").waitFor({ state: "detached" });
    // Closing one with the mouse does not keep the next one there.
    await send({ title: "First", life: 0 });
    await send({ title: "Second", life: 0.6 });
    await row("First").getByRole("button").click();
    await page.mouse.move(3, 700);
    await row("Second").waitFor({ state: "detached" });
  });

  await check("a switch is a checkbox in a form", async () => {
    await show("MorphSwitch", { label: "Sound", name: "sound" }, ["onChange"]);
    await box.getByText("Sound").click();
    await logged(true);
    const field = box.getByRole("switch", { name: "Sound" });
    assert.equal(await field.isChecked(), true);
    assert.equal(
      await field.evaluate((el) => el.type + el.name),
      "checkboxsound",
    );
    await field.focus();
    await page.keyboard.press("Space");
    await logged(true, false);
    // Controlled: it stays until the prop changes.
    await show("MorphSwitch", { label: "Sound", checked: true });
    await box.getByText("Sound").click();
    assert.equal(await field.isChecked(), true);
  });

  await check("a checkbox says what is wrong", async () => {
    await show("Checkbox", {
      label: "Terms",
      hint: "Read them first",
      error: "You must accept them",
    });
    const field = box.getByRole("checkbox", { name: "Terms" });
    assert.equal(await field.getAttribute("aria-invalid"), "true");
    assert.equal(
      await field.evaluate(
        (el) =>
          document.getElementById(el.getAttribute("aria-describedby"))
            .textContent,
      ),
      "You must accept them",
    );
    // The error is red, and the hint above it is not.
    const [hint, error] = await box
      .locator("small")
      .evaluateAll((lines) =>
        lines.map((line) => getComputedStyle(line).color),
      );
    assert.notEqual(error, hint);
  });

  await check("radios under headings are one group", async () => {
    await show(
      "RadioGroup",
      {
        label: "Background",
        name: "bg",
        look: "pictures",
        defaultValue: "a",
        options: [
          { value: "a", label: "A", group: "Scenes" },
          { value: "b", label: "B", group: "Scenes" },
          { value: "c", label: "C", group: "Colors" },
        ],
        children: "More",
      },
      ["onChange"],
    );
    for (const name of ["Background", "Scenes", "Colors"])
      assert.equal(await box.getByRole("group", { name }).count(), 1, name);
    // The arrow keys go on from one set into the next.
    await box.locator('input[value="b"]').focus();
    await page.keyboard.press("ArrowRight");
    await logged("c");
    // A heading stands above its options, and the item after the last
    // option is as large as a picture would be.
    const [head, first, last, more] = await box
      .locator("fieldset fieldset")
      .last()
      .evaluate((set) =>
        [
          set.querySelector("legend"),
          set.querySelector("label"),
          set.querySelector("label i"),
          set.querySelector(".cu-radio-more"),
        ].map((part) => {
          const box = part.getBoundingClientRect();
          return [box.left, box.top, box.width, box.height].map(Math.round);
        }),
      );
    assert.ok(head[1] + head[3] <= first[1], "the heading is above");
    assert.ok(
      more[1] > first[1] || more[0] >= first[0] + first[2],
      "one more item, after the last option",
    );
    assert.equal(more[2], first[2], "as wide as an option");
    assert.ok(Math.abs(more[3] - more[2] * 0.75) <= 1, "four to three");
    assert.ok(last[2] > 0);
  });

  await check("toggles are pressed one at a time, or several", async () => {
    await show("ToggleGroup", {}, ["onChange"]);
    await button("Bold").click();
    await button("Italic").click();
    await logged(["bold"], ["italic"]);
    assert.equal(await button("Bold").getAttribute("aria-pressed"), "false");
    await show("ToggleGroup", { multiple: true }, ["onChange"]);
    await button("Bold").click();
    assert.deepEqual((await log()).at(-1).toSorted(), ["bold", "italic"]);
  });

  await check("chips can be chosen and removed", async () => {
    await show("Chips", { pick: "many", name: "topic" }, ["onChange"]);
    const chip = (name) => box.getByRole("checkbox", { name });
    await chip("Biology").check();
    await chip("Physics").check();
    await logged(["biology"], ["biology", "physics"]);
    await chip("Biology").uncheck();
    assert.deepEqual((await log()).at(-1), ["physics"]);
    await run(() =>
      window.put("part", "Chips", {
        pick: "none",
        removable: true,
        onRemove: (option) => window.log.push(option.value),
      }),
    );
    await box.locator(".cu-close").first().click();
    assert.equal((await log()).at(-1), "biology");
  });

  await check("segments and swatches move with the arrow keys", async () => {
    for (const [name, first, next] of [
      ["SegmentedControl", "day", "week"],
      ["Swatches", "sea", "moss"],
    ]) {
      await run(() => (window.log = []));
      await show(name, { defaultValue: first, name: "pick" }, ["onChange"]);
      await box.locator(`input[value="${first}"]`).focus();
      await page.keyboard.press("ArrowRight");
      await logged(next);
      await run(() => {
        window.shown.part.remove();
        window.shown = {};
      });
    }
  });

  await check("a number stays between its ends", async () => {
    await show("NumberField", { defaultValue: 2, min: 1, max: 3 }, [
      "onChange",
    ]);
    const field = box.getByRole("spinbutton");
    const step = (way) => box.locator(`[data-step="${way}"]`);
    await step("up").click();
    await step("up").click({ force: true });
    assert.equal(await field.inputValue(), "3");
    await step("down").click();
    await step("down").click();
    await step("down").click({ force: true });
    assert.equal(await field.inputValue(), "1");
    await logged(3, 2, 1);
  });

  await check(
    "a code keeps to its signs and says when it is whole",
    async () => {
      await show("CodeField", { length: 4 }, ["onComplete"]);
      const field = box.locator("input");
      await field.focus();
      await page.keyboard.type("1a2 34");
      assert.equal(await field.inputValue(), "1234");
      await logged("1234");
    },
  );

  await check("a range says its value", async () => {
    await show("RangeField", { defaultValue: 40, unit: "%" }, ["onChange"]);
    await box.locator("input").focus();
    await page.keyboard.press("ArrowRight");
    await logged(41);
    assert.equal(await box.locator("output").textContent(), "41%");
  });

  await check("a search can be cleared", async () => {
    await show("SearchBox", { placeholder: "Search" }, ["onChange"]);
    const field = box.getByRole("searchbox");
    await field.fill("cells");
    await box.locator(".cu-close").click();
    assert.equal(await field.inputValue(), "");
    assert.deepEqual((await log()).at(-1), "");
    assert.equal(
      await field.evaluate((el) => el === document.activeElement),
      true,
    );
  });

  await check("a file that is too large is refused", async () => {
    await show("FileDrop", { maxBytes: 2048, name: "cover" });
    const field = box.locator('input[type="file"]');
    const file = (name, size) => ({
      name,
      mimeType: "text/plain",
      buffer: Buffer.alloc(size, 65),
    });
    await field.setInputFiles(file("big.txt", 5000));
    await box.getByText(/big\.txt is 5 KB/).waitFor();
    assert.equal(await field.evaluate((el) => el.checkValidity()), false);
    await field.setInputFiles(file("small.txt", 1000));
    await box.getByText("small.txt").waitFor();
    assert.equal(await field.evaluate((el) => el.checkValidity()), true);
  });

  await check("a form that is reset forgets a file", async () => {
    for (const name of ["FileDrop", "FileButton"]) {
      await show(name, { maxBytes: 2048, name: "cover" });
      await run(() => {
        const form = document.createElement("form");
        form.id = "around";
        const part = document.getElementById("part");
        part.before(form);
        form.append(part);
      });
      const field = box.locator('input[type="file"]');
      const valid = () =>
        run(() => document.getElementById("around").checkValidity());
      await field.setInputFiles({
        name: "big.txt",
        mimeType: "text/plain",
        buffer: Buffer.alloc(5000, 65),
      });
      assert.equal(await valid(), false, name + " refuses it");
      // A reset that the page stops changes nothing.
      await run(() => {
        const form = document.getElementById("around");
        form.addEventListener("reset", (e) => e.preventDefault(), {
          once: true,
        });
        form.reset();
        return new Promise((done) => setTimeout(done, 50));
      });
      assert.equal(await valid(), false, name + " keeps it");
      await run(() => document.getElementById("around").reset());
      await page.waitForFunction(() =>
        document.getElementById("around").checkValidity(),
      );
      assert.equal(await box.getByText("big.txt").count(), 0, name);
      assert.equal(await box.locator("[data-invalid]").count(), 0, name);
      await run(() => {
        for (const view of Object.values(window.shown)) view.remove();
        window.shown = {};
        document.getElementById("around").remove();
      });
    }
  });

  await check("a form's errors lead to its fields", async () => {
    await run(() => {
      const field = document.createElement("input");
      field.name = "city";
      field.id = "city-field";
      field.setAttribute("aria-label", "City");
      document.body.append(field);
    });
    await show("FormErrors", {
      problems: [{ field: "city", message: "Say which city" }],
    });
    await page.waitForFunction(() =>
      document.activeElement.closest(".cu-errors"),
    );
    await box.getByText("Say which city").click();
    await page.waitForFunction(
      () => document.activeElement.id === "city-field",
    );
    await run(() => document.getElementById("city-field").remove());
  });

  await check("a command menu asks a server", async () => {
    const commands = [{ label: "Osmosis" }, { label: "Cells" }];
    await show("CommandMenu", { remote: true, commands }, ["onQuery"]);
    await box.getByRole("combobox").fill("xyz");
    await logged("xyz");
    // What the server found is shown as it is, and not filtered again.
    assert.equal(await box.getByRole("option").count(), 2);
  });

  await check("tabs can be links", async () => {
    await show("SlidingTabs", {
      label: "Views",
      items: [
        { label: "Notes", href: "#notes", count: 3 },
        { label: "Bad", href: "javascript:alert(1)" },
      ],
    });
    const nav = box.getByRole("navigation", { name: "Views" });
    const link = nav.getByRole("link", { name: /Notes/ });
    assert.equal(await link.getAttribute("aria-current"), "page");
    assert.equal(await box.locator('[href^="javascript"]').count(), 0);
    // A click that opens another tab of the browser leaves this page alone.
    await run(() => {
      window.shown.part.remove();
      window.shown = {};
    });
    await show(
      "SlidingTabs",
      {
        items: [
          { label: "Notes", href: "#notes" },
          { label: "Tasks", href: "#tasks" },
        ],
      },
      ["onChange"],
    );
    const click = (keys) =>
      box.getByRole("link", { name: "Tasks" }).evaluate((link, keys) => {
        link.addEventListener("click", (e) => e.preventDefault(), {
          once: true,
        });
        link.dispatchEvent(
          new MouseEvent("click", { bubbles: true, cancelable: true, ...keys }),
        );
      }, keys);
    const current = () => box.locator('[aria-current="page"]').textContent();
    for (const key of ["metaKey", "ctrlKey", "shiftKey", "altKey"])
      await click({ [key]: true });
    await page.waitForTimeout(100);
    assert.deepEqual(await log(), []);
    assert.equal(await current(), "Notes");
    await click({});
    await logged(1);
    assert.equal(await current(), "Tasks");
  });
}
