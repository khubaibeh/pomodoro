import { defineConfig } from "vite-plus";

const databaseMessage =
  "Only packages/db and the desktop database driver may talk to SQLite or Drizzle. Use the Db service.";

const databasePaths = ["drizzle-orm", "drizzle-kit", "node:sqlite"].map((name) => ({
  name,
  message: databaseMessage,
}));

const databasePatterns = [{ group: ["drizzle-orm/*"], message: databaseMessage }];

export default defineConfig({
  staged: {
    "*": "effect-tsgo vp check --fix",
  },
  fmt: {
    ignorePatterns: ["**/dist/**", "**/release/**", "designs/**", "packages/db/drizzle/meta/**"],
  },
  lint: {
    ignorePatterns: ["**/dist/**", "**/release/**", "designs/**"],
    categories: {
      correctness: "error",
      suspicious: "error",
      perf: "error",
    },
    rules: {
      "vite-plus/prefer-vite-plus-imports": "error",
      "no-console": "error",
      "no-restricted-imports": ["error", { paths: databasePaths, patterns: databasePatterns }],
    },
    overrides: [
      {
        files: [
          "packages/db/**",
          "apps/desktop/src/main/db/driver.ts",
          "apps/desktop/scripts/e2e/harness/data.ts",
        ],
        rules: {
          "no-restricted-imports": "off",
        },
      },
      {
        files: ["**/*.svelte"],
        rules: {
          "no-restricted-imports": [
            "error",
            {
              patterns: databasePatterns,
              paths: [
                ...databasePaths,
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
});
