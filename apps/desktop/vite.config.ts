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
  test: {
    dir: "../..",
    exclude: ["**/node_modules/**", "**/.git/**", "**/packages/**"],
  },
  plugins: lazyPlugins(() => [stylex(), svelte({ configFile: false })]),
});
