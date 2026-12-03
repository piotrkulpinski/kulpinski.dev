import baseConfig from "@underpin/config/oxlint"
import { defineConfig } from "oxlint"

export default defineConfig({
  extends: [baseConfig],
  // `ignorePatterns` is not inherited through `extends`, so it is repeated here.
  ignorePatterns: ["**/*.gen.ts", "**/.generated/**", "dist/**", ".astro/**"],
  rules: {
    // Astro routes and Pages Functions are typed through the const (`APIRoute`, `PagesFunction`).
    "func-style": ["error", "declaration", { allowTypeAnnotation: true }],
  },
  overrides: [
    {
      // Astro wires its generated types in through triple-slash references.
      files: ["src/env.d.ts"],
      rules: { "typescript/triple-slash-reference": "off" },
    },
    {
      // MDX posts import example components through their default export.
      files: ["src/components/examples/**"],
      rules: { "import/no-default-export": "off" },
    },
  ],
})
