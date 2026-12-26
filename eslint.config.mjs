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
  js.configs.recommended,
  ...ts.configs.recommended,
  ...svelte.configs.recommended,
  {
    files: ["lib/**/*.{ts,tsx,js,svelte}"],
    languageOptions: { globals: globals.browser },
    plugins: { "react-hooks": hooks },
    rules: {
      "react-hooks/rules-of-hooks": "error",
      "react-hooks/exhaustive-deps": "warn",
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
    rules: {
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
