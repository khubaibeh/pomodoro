import * as NodeFs from "node:fs";
import * as NodePath from "node:path";
import { describe, expect, it } from "vite-plus/test";
import { channels } from "../../src/preload/api.ts";
import {
  filesIn,
  generatedDirs,
  read,
  relative,
  repoDir,
  scriptComments,
  sourceFiles,
  sourceRoots,
  svelteComments,
  walkDirs,
} from "./source.ts";

const maxFiles = 8;

const crowdedFolders: ReadonlyMap<string, string> = new Map<string, string>();

const effectAllowance: ReadonlyMap<string, number> = new Map([
  ["apps/desktop/src/renderer/components/companion/Companion.svelte", 2],
  ["apps/desktop/src/renderer/components/overlay/Dialog.svelte", 1],
  ["apps/desktop/src/renderer/components/timer/frame-clock.svelte.ts", 1],
  ["apps/desktop/src/renderer/screens/setup/BlockedScreen.svelte", 1],
  ["apps/desktop/src/renderer/screens/shell/AppShell.svelte", 2],
]);

const runtimeCommands = new Set(["node", "pnpm", "cd"]);

const scriptFile = /\.(ts|svelte|js|mjs|cjs)$/;

describe("comment scan", () => {
  it("finds line, block and markup comments", () => {
    expect(scriptComments("const a = 1; // note\nconst b = 2;")).toHaveLength(1);
    expect(scriptComments("const a = /* note */ 1;")).toHaveLength(1);
    expect(svelteComments("<script>\n// note\n</script>\n<!-- note -->\n<p>x</p>")).toHaveLength(2);
  });

  it("ignores slashes inside strings, templates and patterns", () => {
    expect(scriptComments('const url = "http://example.com";')).toEqual([]);
    expect(scriptComments("const url = `http://${host}//path`;")).toEqual([]);
    expect(scriptComments("const slashes = /\\/\\//g; const half = a / b / c;")).toEqual([]);
    expect(scriptComments("return /[/]*/.test(text);")).toEqual([]);
    expect(svelteComments('<a href="http://example.com">x</a>')).toEqual([]);
  });
});

describe("source rules", () => {
  it("has no comments in code", () => {
    const found = sourceFiles(scriptFile).flatMap((path) =>
      (path.endsWith(".svelte") ? svelteComments(read(path)) : scriptComments(read(path))).map(
        (hit) => `${relative(path)}:${hit.line} ${hit.text.split("\n")[0]}`,
      ),
    );
    expect(found).toEqual([]);
  });

  it("keeps $effect to the allowed places", () => {
    const over = sourceFiles(/\.svelte(\.ts)?$/).flatMap((path) => {
      const count = [...read(path).matchAll(/\$effect(\.pre)?\s*\(/g)].length;
      const allowed = effectAllowance.get(relative(path)) ?? 0;
      return count > allowed ? [`${relative(path)} has ${count}, allowed ${allowed}`] : [];
    });
    expect(over).toEqual([]);
  });

  it("names files in kebab-case and components in PascalCase", () => {
    const wrong = sourceFiles(/[\\/](src|scripts)[\\/].*\.(ts|svelte)$/)
      .map((path) => NodePath.basename(path))
      .filter(
        (name) =>
          !/^[a-z0-9]+(-[a-z0-9]+)*(\.(svelte|test|styles|stylex|d))*\.ts$/.test(name) &&
          !/^[A-Z][A-Za-z0-9]*\.svelte$/.test(name),
      );
    expect(wrong).toEqual([]);
  });

  it(`keeps folders to ${maxFiles} files`, () => {
    const crowded = sourceRoots
      .flatMap(walkDirs)
      .filter((dir) => !generatedDirs.has(NodePath.basename(dir)))
      .filter((dir) => filesIn(dir).length > maxFiles)
      .map(relative);
    expect(crowded.filter((dir) => !crowdedFolders.has(dir))).toEqual([]);
    expect([...crowdedFolders.keys()].filter((dir) => !crowded.includes(dir))).toEqual([]);
  });
});

interface Manifest {
  readonly dir: string;
  readonly scripts: Readonly<Record<string, string>>;
  readonly dependencies: Readonly<Record<string, string>>;
}

const asRecord = (value: unknown): Readonly<Record<string, string>> =>
  typeof value === "object" && value !== null
    ? Object.fromEntries(
        Object.entries(value).filter(
          (entry): entry is [string, string] => typeof entry[1] === "string",
        ),
      )
    : {};

const readJson = (path: string): Readonly<Record<string, unknown>> => {
  const parsed: unknown = JSON.parse(read(path));
  return typeof parsed === "object" && parsed !== null
    ? Object.fromEntries(Object.entries(parsed))
    : {};
};

const manifests: ReadonlyArray<Manifest> = [
  repoDir,
  ...sourceRoots.flatMap((root) =>
    NodeFs.readdirSync(root, { withFileTypes: true })
      .filter((entry) => entry.isDirectory())
      .map((entry) => NodePath.join(root, entry.name)),
  ),
]
  .filter((dir) => NodeFs.existsSync(NodePath.join(dir, "package.json")))
  .map((dir) => {
    const json = readJson(NodePath.join(dir, "package.json"));
    return {
      dir,
      scripts: asRecord(json["scripts"]),
      dependencies: { ...asRecord(json["dependencies"]), ...asRecord(json["devDependencies"]) },
    };
  });

const exactVersion = /^\d+\.\d+\.\d+(-[\w.]+)?$/;

const pinned = (version: string) =>
  version === "workspace:*" ||
  version === "catalog:" ||
  exactVersion.test(version) ||
  /^npm:(@[\w-]+\/)?[\w.-]+@\d+\.\d+\.\d+(-[\w.]+)?$/.test(version);

const binsOf = (dir: string, name: string): ReadonlyArray<string> => {
  const candidates = [dir, repoDir].map((base) =>
    NodePath.join(base, "node_modules", name, "package.json"),
  );
  const found = candidates.find((path) => NodeFs.existsSync(path));
  if (found === undefined) return [];
  const bin = readJson(found)["bin"];
  if (typeof bin === "string") return [name.split("/").at(-1) ?? name];
  return Object.keys(asRecord(bin));
};

const commandsOf = (script: string) =>
  script
    .split(/&&|\|\||;|\|/)
    .map((part) => part.trim().split(/\s+/)[0] ?? "")
    .filter((command) => command !== "");

describe("dependencies", () => {
  it("pins every version exactly", () => {
    const loose = manifests.flatMap((manifest) =>
      Object.entries(manifest.dependencies)
        .filter(([, version]) => !pinned(version))
        .map(([name, version]) => `${relative(manifest.dir) || "."}: ${name}@${version}`),
    );
    const workspace = read(NodePath.join(repoDir, "pnpm-workspace.yaml"));
    const section = /^catalog:\r?\n((?:  .*\r?\n?)*)/m.exec(workspace)?.[1] ?? "";
    const catalog = [...section.matchAll(/^  ([\w@/.-]+): (\S+)/gm)]
      .filter((match) => !pinned(match[2] ?? ""))
      .map((match) => `catalog: ${match[1]}@${match[2]}`);
    expect(section).not.toBe("");
    expect([...loose, ...catalog]).toEqual([]);
  });

  it("runs only build tools the package declares", () => {
    const rootBins = Object.keys(manifests[0]?.dependencies ?? {}).flatMap((name) =>
      binsOf(repoDir, name),
    );
    const undeclared = manifests.flatMap((manifest) => {
      const bins = new Set([
        ...rootBins,
        ...Object.keys(manifest.dependencies).flatMap((name) => binsOf(manifest.dir, name)),
      ]);
      return Object.entries(manifest.scripts).flatMap(([script, body]) =>
        commandsOf(body)
          .filter((command) => !runtimeCommands.has(command) && !bins.has(command))
          .map((command) => `${relative(manifest.dir) || "."} ${script}: ${command}`),
      );
    });
    expect(undeclared).toEqual([]);
  });
});

describe("preload channels", () => {
  const main = sourceFiles(/[\\/]src[\\/]main[\\/].*\.ts$/)
    .map(read)
    .join("\n");
  const preload = read(NodePath.join(repoDir, "apps/desktop/src/preload/preload.ts"));

  it("uses every channel on both sides", () => {
    const unused = Object.keys(channels).filter(
      (key) => !preload.includes(`channels.${key}`) || !main.includes(`channels.${key}`),
    );
    expect(unused).toEqual([]);
  });
});
