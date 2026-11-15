import eslint from "@eslint/js"

import globals from "globals"

import tseslint from "typescript-eslint"

export default tseslint.config(
  {
    ignores: [
      "dist/**",
      "node_modules/**",
      "server/src/generated/**",
      "ProgramSwitcher.js",
    ],
  },

  {
    ...eslint.configs.recommended,

    files: ["**/*.{js,jsx}"],

    languageOptions: {
      ...eslint.configs.recommended.languageOptions,

      globals: { ...globals.browser, ...globals.node },
    },
  },

  ...tseslint.configs.recommended,

  {
    files: ["**/*.{ts,tsx}"],

    languageOptions: {
      globals: { ...globals.browser, ...globals.node },
    },
  },
)
