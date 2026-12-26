import assert from "node:assert/strict";
import { checkBehaviour } from "../../behaviour.mjs";

export default async function (page, name) {
  const errors = [];
  page.on("pageerror", (error) => errors.push(String(error)));
  await page.setViewportSize({ width: 1100, height: 800 });
  page.setDefaultTimeout(10000);
  await page.waitForFunction(() => window.capMount);
  await checkBehaviour(page, name + ", React 18");
  assert.deepEqual(errors, []);
}
