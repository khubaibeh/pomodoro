import stylex from "@stylexjs/unplugin/vite";
import { svelte } from "@sveltejs/vite-plugin-svelte";
import { defineConfig, lazyPlugins } from "vite-plus";

export default defineConfig({
  root: "src/renderer",
  base: "./",
  build: {
    outDir: "../../dist/renderer",
    emptyOutDir: true,
  },
  staged: {
    "*": "effect-tsgo vp check --fix",
  },
  fmt: {
    ignorePatterns: ["dist/**", "release/**", "designs/**"],
  },
  lint: {
    ignorePatterns: ["dist/**", "release/**", "designs/**"],
    categories: {
      correctness: "error",
      suspicious: "error",
      perf: "error",
    },
    rules: {
      "vite-plus/prefer-vite-plus-imports": "error",
    },
    overrides: [
      {
        files: ["**/*.svelte"],
        rules: {
          "no-restricted-imports": [
            "error",
            {
              paths: [
                {
                  name: "@stylexjs/stylex",
                  message:
                    "StyleX compiles only .ts files. Define styles in src/renderer/styles.ts and import attrs and styles from there.",
                },
              ],
            },
          ],
        },
      },
    ],
    jsPlugins: [{ name: "vite-plus", specifier: "vite-plus/oxlint-plugin" }],
    options: { typeAware: true, typeCheck: true },
  },
  plugins: lazyPlugins(() => [stylex(), svelte({ configFile: false })]),
});
