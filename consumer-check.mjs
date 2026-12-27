// Installs the packed library into real projects and checks it works there.
//   node consumer-check.mjs              vue, svelte, the oldest react, vue and
//                                        svelte that work, react-ssr, tailwind3, tailwind4
//   node consumer-check.mjs vue svelte   only these
//   ANGULAR=1 node consumer-check.mjs    also creates an Angular project (slow)
// Needs network access for npm and the Playwright browsers (chrome, webkit, firefox).
import { execFileSync, spawn } from "node:child_process";
import {
  cpSync,
  mkdtempSync,
  readFileSync,
  writeFileSync,
  readdirSync,
  rmSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join, dirname } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import assert from "node:assert/strict";
import { chromium, firefox, webkit } from "playwright";

const root = dirname(fileURLToPath(import.meta.url));
const work = mkdtempSync(join(tmpdir(), "cap-consumers-"));
const sh = (cmd, cwd, env = {}) =>
  execFileSync("sh", ["-c", cmd], {
    cwd,
    stdio: ["ignore", "pipe", "pipe"],
    env: { ...process.env, ...env },
    encoding: "utf8",
  });

// 1. Pack exactly what would be published.
sh(
  "npm pack --pack-destination " + JSON.stringify(work),
  join(root, "package"),
);
const tarball = join(
  work,
  readdirSync(work).find((f) => f.endsWith(".tgz")),
);

const engines = [
  ["chromium", chromium, { channel: "chrome" }],
  ["webkit", webkit, {}],
  ["firefox", firefox, {}],
];
const vite = (port) => ({
  build: "npx vite build",
  serve: `npx vite preview --port ${port} --strictPort`,
  port,
});
// Vue and Svelte also build a server version of the page, for ssr.mjs.
const served = (port, theme) => {
  const spec = vite(port);
  return {
    ...spec,
    build: spec.build + " && npx vite build --ssr src/ssr.js --outDir server",
    shared: "ssr.mjs",
    node: "ssr.mjs " + theme,
  };
};
const css = (file) => readFileSync(file, "utf8");
const consumers = {
  vue: {
    deps: "vue@3 vite@6 @vitejs/plugin-vue@5 typescript@5 vue-tsc@3",
    types: "npx vue-tsc --noEmit -p types",
    ...served(4701, "CapTheme"),
    prepare: "npx capitano-ui add ascii-knot dot-orb --vue",
    browser: true,
  },
  svelte: {
    deps: "svelte@5 vite@6 @sveltejs/vite-plugin-svelte@5 typescript@5 svelte-check@4",
    types:
      "npx svelte-check --tsconfig types/tsconfig.json --threshold error --output machine",
    ...served(4702, "Theme"),
    prepare: "npx capitano-ui add grid-pulse particle-wave --svelte",
    browser: true,
  },
  // The lowest versions in the peer dependencies, in one browser.
  "vue-oldest": {
    from: "vue",
    deps: "vue@3.3.0 vite@5 @vitejs/plugin-vue@5",
    ...served(4704, "CapTheme"),
    prepare: "npx capitano-ui add ascii-knot dot-orb --vue",
    browser: ["chromium"],
  },
  "svelte-oldest": {
    from: "svelte",
    deps: "svelte@5.16.0 vite@6 @sveltejs/vite-plugin-svelte@5",
    ...served(4705, "Theme"),
    prepare: "npx capitano-ui add grid-pulse particle-wave --svelte",
    // This Svelte cannot draw any component with a bind: on a server.
    edit(dir) {
      const file = join(dir, "src/Served.svelte");
      const code = readFileSync(file, "utf8");
      writeFileSync(file, code.replace("bind:checked", "checked"));
    },
    browser: ["chromium"],
  },
  "react-oldest": {
    deps: "react@18.0.0 react-dom@18.0.0 vite@6",
    ...vite(4706),
    browser: ["chromium"],
  },
  "react-ssr": { deps: "react@19 react-dom@19", node: "ssr.mjs" },
  tailwind3: {
    deps: "tailwindcss@3",
    build: "npx tailwindcss -i in.css -o out.css",
    verify(dir) {
      const out = css(join(dir, "out.css"));
      for (const c of [
        ".bg-cap-surface",
        ".rounded-cap",
        ".shadow-cap",
        "cap-light\\:bg-white",
        "cap-glass\\:backdrop-blur-xl",
      ])
        assert.ok(out.includes(c), c);
      assert.ok(!out.includes("NaN"), "no NaN in tailwind output");
    },
  },
  tailwind4: {
    deps: "tailwindcss@4 @tailwindcss/cli@4",
    build: "npx @tailwindcss/cli -i in.css -o out.css",
    verify(dir) {
      const out = css(join(dir, "out.css"));
      for (const c of [
        ".bg-cap-surface",
        ".rounded-cap",
        ".shadow-cap",
        "cap-light\\:bg-white",
        "cap-glass\\:backdrop-blur-xl",
      ])
        assert.ok(out.includes(c), c);
      assert.ok(!out.includes("NaN"), "no NaN in tailwind output");
    },
  },
};
if (process.env.ANGULAR)
  consumers.angular = { ...vite(0), angular: true, browser: true };

const wanted = process.argv.slice(2);
const names = Object.keys(consumers).filter(
  (n) => !wanted.length || wanted.includes(n),
);
let failed = 0;

async function waitFor(url) {
  for (let i = 0; i < 40; i++) {
    try {
      if ((await fetch(url)).ok) return;
    } catch {}
    await new Promise((r) => setTimeout(r, 250));
  }
  throw new Error("server did not start: " + url);
}

for (const name of names) {
  const spec = consumers[name];
  const dir = join(work, name);
  const from = join(root, "tests/consumers", spec.from ?? name);
  let server;
  try {
    if (spec.angular) {
      sh(
        "npx --yes @angular/cli@19 new app --defaults --skip-git --style=css --routing=false --ssr=false --skip-tests",
        work,
        { NG_CLI_ANALYTICS: "false" },
      );
      cpSync(join(work, "app"), dir, { recursive: true });
      rmSync(join(work, "app"), { recursive: true, force: true });
      cpSync(
        join(root, "tests/consumers/angular/app.component.ts"),
        join(dir, "src/app/app.component.ts"),
      );
      sh("npm install --silent " + JSON.stringify(tarball), dir);
      const ng = JSON.parse(readFileSync(join(dir, "angular.json"), "utf8"));
      const project = Object.values(ng.projects)[0];
      project.architect.build.options.styles = [
        "node_modules/capitano-ui/theme.css",
        "src/styles.css",
      ];
      writeFileSync(join(dir, "angular.json"), JSON.stringify(ng, null, 2));
      sh("npx ng build", dir);
      spec.port = 4703;
      spec.serve = "npx --yes http-server dist/app/browser -p 4703 -s";
    } else {
      cpSync(from, dir, { recursive: true });
      if (spec.shared)
        cpSync(
          join(root, "tests/consumers", spec.shared),
          join(dir, spec.shared),
        );
      writeFileSync(
        join(dir, "package.json"),
        JSON.stringify({
          name: "consumer-" + name,
          private: true,
          type: "module",
        }),
      );
      spec.edit?.(dir);
      sh(`npm install --silent ${spec.deps} ${JSON.stringify(tarball)}`, dir);
      // The CLI writes copy-in files the project then builds like its own.
      if (spec.prepare) sh(spec.prepare, dir);
      // Wrong props have to be errors for the people who use the package.
      if (spec.types) sh(spec.types, dir);
      if (spec.build) sh(spec.build, dir);
    }
    if (spec.node) sh("node " + spec.node, dir);
    spec.verify?.(dir);
    if (spec.browser) {
      server = spawn("sh", ["-c", spec.serve], {
        cwd: dir,
        stdio: "ignore",
        detached: true,
      });
      await waitFor(`http://localhost:${spec.port}/`);
      const test = (await import(pathToFileURL(join(from, "test.mjs"))))
        .default;
      for (const [engineName, engine, opts] of engines) {
        if (spec.browser !== true && !spec.browser.includes(engineName))
          continue;
        const browser = await engine.launch(opts);
        const page = await browser.newPage();
        await page.goto(`http://localhost:${spec.port}/`);
        try {
          await test(page, engineName);
        } finally {
          await browser.close();
        }
      }
    }
    console.log("ok   ", name);
  } catch (e) {
    failed++;
    console.log(
      "FAIL ",
      name,
      "\n",
      String(e.stderr || e.stdout || e.message)
        .split("\n")
        .slice(0, 8)
        .join("\n"),
    );
  } finally {
    if (server)
      try {
        process.kill(-server.pid);
      } catch {}
  }
}
rmSync(work, { recursive: true, force: true });
if (failed) process.exit(1);
console.log("Consumer checks passed");
