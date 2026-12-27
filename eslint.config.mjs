// Lint rules for the library source. Prettier owns formatting, so nothing
// here is about style: these rules look for mistakes.
import js from "@eslint/js";
import globals from "globals";
import hooks from "eslint-plugin-react-hooks";
import svelte from "eslint-plugin-svelte";
import ts from "typescript-eslint";

export default ts.config(
  {
    ignores: ["package/**", "tests/consumers/**", "node_modules/**", "**/._*"],
  },
  { linterOptions: { reportUnusedDisableDirectives: "error" } },
  js.configs.recommended,
  ...ts.configs.recommended,
  ...svelte.configs.recommended,
  {
    files: ["lib/**/*.{ts,tsx,js,svelte}"],
    languageOptions: { globals: globals.browser },
    plugins: { "react-hooks": hooks },
    rules: {
      "react-hooks/rules-of-hooks": "error",
      "react-hooks/exhaustive-deps": "error",
      // Code that turns a string into running code or raw HTML is never
      // wanted in a component library.
      "no-eval": "error",
      "no-implied-eval": "error",
      "no-new-func": "error",
      "no-restricted-syntax": [
        "error",
        {
          selector: "JSXAttribute[name.name='dangerouslySetInnerHTML']",
          message: "Render text as text. Raw HTML is an injection risk.",
        },
        {
          selector:
            "AssignmentExpression[left.property.name=/^(innerHTML|outerHTML)$/]",
          message: "Build elements instead of assigning HTML strings.",
        },
      ],
    },
  },
  {
    // These rules read the types, so they also see a promise that nobody
    // waits for and a value that is any.
    files: ["lib/*.{ts,tsx}"],
    ignores: ["lib/*.d.ts"],
    extends: ts.configs.recommendedTypeCheckedOnly,
    languageOptions: {
      parserOptions: {
        project: "./tsconfig.json",
        tsconfigRootDir: import.meta.dirname,
      },
    },
    rules: {
      // An async click handler is fine: each one catches its own errors.
      "@typescript-eslint/no-misused-promises": [
        "error",
        { checksVoidReturn: { attributes: false } },
      ],
      "@typescript-eslint/switch-exhaustiveness-check": "error",
    },
  },
  {
    rules: {
      eqeqeq: ["error", "smart"],
      // A leading underscore marks a value that is taken out on purpose.
      "@typescript-eslint/no-unused-vars": [
        "error",
        {
          argsIgnorePattern: "^_",
          varsIgnorePattern: "^_",
          ignoreRestSiblings: true,
        },
      ],
      "no-empty": ["error", { allowEmptyCatch: true }],
    },
  },
  {
    files: ["*.mjs", "docs/*.mjs", "package/cli.mjs", "tests/**/*.mjs"],
    // The checks run in Node and pass functions into the browser page.
    languageOptions: { globals: { ...globals.node, ...globals.browser } },
  },
  {
    files: ["tests/harness/*.js", "docs/showcase/*.js"],
    languageOptions: { globals: globals.browser },
  },
);
