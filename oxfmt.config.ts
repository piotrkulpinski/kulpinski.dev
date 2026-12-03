import baseConfig from "@underpin/config/oxfmt"
import { defineConfig } from "oxfmt"

export default defineConfig({
  ...baseConfig,
  ignorePatterns: ["*.{md,mdx}", "*.gen.ts", "*.svg"],
})
