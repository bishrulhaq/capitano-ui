// Keeps the package small. Measures the files as shipped and what an app
// really downloads when it uses one component, and fails when a number goes
// over its budget in size-budget.json.
//   node size-check.mjs            check
//   node size-check.mjs --update   write the current sizes plus 10% headroom
import { readFileSync, writeFileSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { gzipSync } from "node:zlib";
import { build } from "vite";

const root = dirname(fileURLToPath(import.meta.url));
const pkg = join(root, "package");
const gz = (text) => gzipSync(text).length;
const file = (name) => gz(readFileSync(join(pkg, name)));

// What a bundler keeps when an app imports these names and nothing else, or
// everything when no names are given.
async function bundle(names, from = "index.js") {
  const work = mkdtempSync(join(tmpdir(), "cap-size-"));
  try {
    const entry = join(work, "entry.js");
    writeFileSync(
      entry,
      `export ${names ? `{ ${names.join(", ")} }` : "*"} from ${JSON.stringify(join(pkg, from))};\n`,
    );
    const result = await build({
      configFile: false,
      logLevel: "silent",
      root: work,
      build: {
        write: false,
        minify: true,
        lib: { entry, formats: ["es"], fileName: "out" },
        rollupOptions: {
          external: ["react", "react/jsx-runtime", "react-dom", "vue"],
        },
      },
    });
    const output = (Array.isArray(result) ? result[0] : result).output;
    return gz(output.map((chunk) => chunk.code ?? "").join(""));
  } finally {
    rmSync(work, { recursive: true, force: true });
  }
}

const sizes = {
  "elements.js (everything)": file("elements.js"),
  "HTML page using Button": await bundle(null, "elements/button.js"),
  "html.js (plain HTML)": file("html.js"),
  "styles.css (everything)": file("styles.css"),
  "styles.min.css (everything)": file("styles.min.css"),
  "theme.css": file("theme.css"),
  "css/base.css": file("css/base.css"),
  "css/button.css": file("css/button.css"),
  "app using everything": await bundle(),
  "app using Button": await bundle(["Button"]),
  "app using Button, TextField, Badge": await bundle([
    "Button",
    "TextField",
    "Badge",
  ]),
  "app using GlassPlayer": await bundle(["GlassPlayer"]),
  "Vue app using Shipmate": await bundle(["Shipmate"], "vue.js"),
  "Vue app using Button": await bundle(["Button"], "vue.js"),
  "Vue app using Button, TextField, Badge": await bundle(
    ["Button", "TextField", "Badge"],
    "vue.js",
  ),
};

const budgetFile = join(root, "size-budget.json");
if (process.argv.includes("--update")) {
  const next = Object.fromEntries(
    Object.entries(sizes).map(([k, v]) => [k, Math.ceil((v * 1.1) / 50) * 50]),
  );
  writeFileSync(budgetFile, JSON.stringify(next, null, 2) + "\n");
}
const budget = JSON.parse(readFileSync(budgetFile, "utf8"));
let ok = true;
for (const [name, size] of Object.entries(sizes)) {
  const limit = budget[name];
  const over = limit === undefined || size > limit;
  if (over) ok = false;
  console.log(
    (over ? "OVER " : "ok   ") +
      name.padEnd(38) +
      String(size).padStart(7) +
      " B gzip   budget " +
      (limit ?? "none"),
  );
}
if (!ok) {
  console.error(
    "A size went over its budget. Make it smaller, or run `node size-check.mjs --update` if the growth is intended.",
  );
  process.exit(1);
}
