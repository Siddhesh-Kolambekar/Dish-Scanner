import js from "@eslint/js";
import globals from "globals";

export default [
  { ignores: ["node_modules"] },
  {
    files: ["**/*.js"],
    languageOptions: {
      ecmaVersion: "latest",
      sourceType: "module",
      globals: globals.node,
    },
    rules: {
      ...js.configs.recommended.rules,
      "no-console": "error",
      // `const { omitted, ...rest } = obj` is a deliberate way to drop a field.
      "no-unused-vars": ["error", { ignoreRestSiblings: true }],
    },
  },
  {
    // CLI scripts and the logger are the only places that write to the console.
    files: ["src/scripts/**/*.js", "src/utils/logger.js"],
    rules: { "no-console": "off" },
  },
];
