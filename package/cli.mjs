#!/usr/bin/env node
import { readFileSync, writeFileSync, existsSync, mkdirSync } from "node:fs";
import { join } from "node:path";
const registry = JSON.parse(
  readFileSync(new URL("./registry.json", import.meta.url), "utf8"),
);
const [command, ...args] = process.argv.slice(2);
const dry = args.includes("--dry-run");
// React is the default. --vue and --svelte write that framework's version.
const flags = ["--dry-run", "--vue", "--svelte"];
const framework = args.includes("--vue")
  ? "vue"
  : args.includes("--svelte")
    ? "svelte"
    : "react";
const ids = [...new Set(args.filter((arg) => !flags.includes(arg)))];
const has = (id) =>
  !id.startsWith("$") && (framework === "react" || !!registry[id][framework]);
const dir = "components/capitano";
function run() {
  if (command === "list")
    return console.log(Object.keys(registry).filter(has).join("\n"));
  if (!command || command === "--help")
    return console.log(
      "capitano-ui list [--vue | --svelte]\ncapitano-ui add <component> ... [--vue | --svelte] [--dry-run]",
    );
  if (args.includes("--vue") && args.includes("--svelte"))
    throw Error("Use --vue or --svelte, not both.");
  if (command !== "add" || !ids.length)
    throw Error("Use capitano-ui add <component> or capitano-ui list");
  const files = new Map();
  for (const id of ids) {
    // Names come from the command line. Only plain registry names get through,
    // so nothing can reach outside the components folder.
    if (!/^[a-z0-9-]+$/.test(id) || !Object.hasOwn(registry, id))
      throw Error("Unknown component " + id + ". Run capitano-ui list.");
    if (!has(id))
      throw Error(
        id +
          " has no " +
          framework +
          " source to copy. Import it from capitano-ui/" +
          framework +
          " instead, or run capitano-ui list --" +
          framework +
          " to see what can be copied.",
      );
    const { source, style } = registry[id];
    if (framework === "react") files.set(join(dir, id + ".tsx"), source);
    else {
      files.set(join(dir, id + "." + framework), registry[id][framework]);
      files.set(join(dir, "capitano-canvas.js"), registry.$canvas.source);
    }
    if (style) files.set(join(dir, id + ".css"), style);
    if (style?.startsWith('@import "./capitano-theme.css"'))
      files.set(join(dir, "capitano-theme.css"), registry.$theme.style);
  }
  for (const [path, content] of files) {
    if (!existsSync(path)) continue;
    if (readFileSync(path, "utf8") !== content)
      throw Error("Local changes in " + path + ". No files were written.");
    files.delete(path);
  }
  if (!files.size) return console.log("Already installed.");
  if (!dry) mkdirSync(dir, { recursive: true });
  for (const [path, content] of files) {
    if (!dry) writeFileSync(path, content, { flag: "wx" });
    console.log(dry ? "Would create" : "Created", path);
  }
}
try {
  run();
} catch (e) {
  console.error(e.message);
  process.exitCode = 1;
}
