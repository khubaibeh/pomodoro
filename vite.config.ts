import { defineConfig } from "vite-plus";

const databaseMessage =
  "Only packages/db and the desktop database driver may talk to SQLite or Drizzle. Use the Db service.";

const databasePaths = ["drizzle-orm", "drizzle-kit", "node:sqlite"].map((name) => ({
  name,
  message: databaseMessage,
}));

const databasePatterns = [{ group: ["drizzle-orm/*"], message: databaseMessage }];

const stylexPath = {
  name: "@stylexjs/stylex",
  message:
    "StyleX compiles only .ts files. Define styles in src/renderer/styles.ts and import attrs and styles from there.",
};

const uiPatterns = [
  ...databasePatterns,
  {
    group: ["**/state/runtime", "**/state/runtime.ts", "**/preload/*"],
    message:
      "Screens and components talk to the app only through the store in state/app.svelte.ts.",
  },
];

const uiFiles = [
  "apps/desktop/src/renderer/App.svelte",
  "apps/desktop/src/renderer/components/**",
  "apps/desktop/src/renderer/screens/**",
];

const timerMessage =
  "Use Effect.sleep, Schedule or a Stream so the work belongs to a fiber and stops with its scope.";

const restrictedGlobals = [
  "setTimeout",
  "setInterval",
  "clearTimeout",
  "clearInterval",
  "setImmediate",
  "queueMicrotask",
  "requestAnimationFrame",
  "cancelAnimationFrame",
  "addEventListener",
  "removeEventListener",
].map((name) => ({ name, message: timerMessage }));

const restrictedProperties = [
  ...["setTimeout", "setInterval", "requestAnimationFrame", "addEventListener"].flatMap(
    (property) =>
      ["window", "globalThis", "document"].map((object) => ({
        object,
        property,
        message: timerMessage,
      })),
  ),
  { object: "process", property: "stdout", message: "Log with Effect.log* or Console." },
  { object: "process", property: "stderr", message: "Log with Effect.log* or Console." },
  {
    object: "Effect",
    property: "promise",
    message: "Use Effect.tryPromise with a tagged error, so a rejection is not a defect.",
  },
];

const companionProperty = {
  object: "window",
  property: "companion",
  message: "Only src/renderer/main.ts reads the preload API. Use the store.",
};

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
      "no-restricted-globals": ["error", ...restrictedGlobals],
      "no-restricted-properties": ["error", ...restrictedProperties],
      "typescript/no-floating-promises": "error",
      "typescript/no-explicit-any": "error",
      "typescript/no-non-null-assertion": "error",
      "typescript/ban-ts-comment": "error",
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
            { patterns: databasePatterns, paths: [...databasePaths, stylexPath] },
          ],
        },
      },
      {
        files: ["apps/desktop/src/renderer/**"],
        rules: {
          "no-restricted-properties": ["error", ...restrictedProperties, companionProperty],
        },
      },
      {
        files: ["apps/desktop/src/renderer/main.ts"],
        rules: {
          "no-restricted-properties": ["error", ...restrictedProperties],
        },
      },
      {
        files: uiFiles,
        rules: {
          "no-restricted-imports": ["error", { patterns: uiPatterns, paths: databasePaths }],
        },
      },
      {
        files: uiFiles.map((path) => (path.endsWith("/**") ? `${path}/*.svelte` : path)),
        rules: {
          "no-restricted-imports": [
            "error",
            { patterns: uiPatterns, paths: [...databasePaths, stylexPath] },
          ],
        },
      },
      {
        files: [
          "apps/desktop/src/renderer/components/shared/fiber.ts",
          "apps/desktop/scripts/e2e/harness/cdp.ts",
        ],
        rules: {
          "no-restricted-globals": "off",
        },
      },
    ],
    jsPlugins: [{ name: "vite-plus", specifier: "vite-plus/oxlint-plugin" }],
    options: { typeAware: true, typeCheck: true },
  },
});
