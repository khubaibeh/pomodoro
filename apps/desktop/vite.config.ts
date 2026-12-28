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
    dir: "..",
  },
  plugins: lazyPlugins(() => [stylex(), svelte({ configFile: false })]),
});
