import * as NodeFs from "node:fs";
import * as NodePath from "node:path";

export const repoDir = NodePath.resolve(import.meta.dirname, "..", "..", "..", "..");

const skipped = new Set([
  ".git",
  ".vite",
  ".vite-hooks",
  "node_modules",
  "dist",
  "release",
  "designs",
  "research",
  "e2e-output",
  "visual-output",
  "perf-output",
]);

export const generatedDirs = new Set(["drizzle", "meta"]);

export const sourceRoots = ["apps", "packages"].map((name) => NodePath.join(repoDir, name));

export const relative = (path: string) => NodePath.relative(repoDir, path).replaceAll("\\", "/");

export const walkDirs = (root: string): ReadonlyArray<string> => {
  const children = NodeFs.readdirSync(root, { withFileTypes: true })
    .filter((entry) => entry.isDirectory() && !skipped.has(entry.name))
    .flatMap((entry) => walkDirs(NodePath.join(root, entry.name)));
  return [root, ...children];
};

export const filesIn = (dir: string): ReadonlyArray<string> =>
  NodeFs.readdirSync(dir, { withFileTypes: true })
    .filter((entry) => entry.isFile())
    .map((entry) => NodePath.join(dir, entry.name));

export const sourceFiles = (pattern: RegExp): ReadonlyArray<string> =>
  sourceRoots
    .flatMap(walkDirs)
    .flatMap(filesIn)
    .filter((path) => pattern.test(path));

export const read = (path: string) => NodeFs.readFileSync(path, "utf8");

const regexAfter = new Set("(,=:[!&|?{};+-*%<>~^".split(""));

const regexKeywords = new Set([
  "return",
  "typeof",
  "case",
  "do",
  "else",
  "in",
  "of",
  "void",
  "yield",
  "await",
]);

const wordChar = /[\w$]/;

export interface Found {
  readonly line: number;
  readonly text: string;
}

const lineAt = (text: string, index: number) => text.slice(0, index).split("\n").length;

export const scriptComments = (text: string, offset = 0, whole = text): ReadonlyArray<Found> => {
  const found: Array<Found> = [];
  const braces: Array<number> = [];
  let index = 0;
  let last = "";
  let lastWord = "";
  const record = (start: number) =>
    found.push({ line: lineAt(whole, offset + start), text: text.slice(start, start + 40) });
  const skipString = (quote: string) => {
    index += 1;
    while (index < text.length && text[index] !== quote) {
      if (text[index] === "\\") index += 1;
      index += 1;
    }
    index += 1;
  };
  const skipTemplate = () => {
    index += 1;
    while (index < text.length) {
      const char = text[index];
      if (char === "\\") index += 2;
      else if (char === "`") {
        index += 1;
        return;
      } else if (char === "$" && text[index + 1] === "{") {
        braces.push(0);
        index += 2;
        return;
      } else index += 1;
    }
  };
  while (index < text.length) {
    const char = text[index] ?? "";
    const next = text[index + 1] ?? "";
    if (char === "/" && next === "/") {
      record(index);
      while (index < text.length && text[index] !== "\n") index += 1;
    } else if (char === "/" && next === "*") {
      record(index);
      const end = text.indexOf("*/", index + 2);
      index = end === -1 ? text.length : end + 2;
    } else if (char === '"' || char === "'") {
      skipString(char);
      last = char;
    } else if (char === "`") {
      skipTemplate();
      last = "`";
    } else if (
      char === "/" &&
      (last === "" || regexAfter.has(last) || (wordChar.test(last) && regexKeywords.has(lastWord)))
    ) {
      index += 1;
      let inClass = false;
      while (index < text.length && text[index] !== "\n") {
        const inner = text[index];
        if (inner === "\\") index += 1;
        else if (inner === "[") inClass = true;
        else if (inner === "]") inClass = false;
        else if (inner === "/" && !inClass) break;
        index += 1;
      }
      index += 1;
      last = "/";
    } else if (char === "{" && braces.length > 0) {
      braces[braces.length - 1] = (braces.at(-1) ?? 0) + 1;
      index += 1;
      last = char;
    } else if (char === "}" && braces.length > 0 && braces.at(-1) === 0) {
      braces.pop();
      index -= 1;
      skipTemplate();
      last = "`";
    } else {
      if (char === "}" && braces.length > 0) braces[braces.length - 1] = (braces.at(-1) ?? 1) - 1;
      if (wordChar.test(char)) {
        lastWord = wordChar.test(text[index - 1] ?? "") ? `${lastWord}${char}` : char;
        last = char;
      } else if (!/\s/.test(char)) {
        last = char;
        lastWord = "";
      }
      index += 1;
    }
  }
  return found;
};

const blocks = (text: string, tag: string) =>
  [...text.matchAll(new RegExp(`<${tag}\\b[^>]*>([\\s\\S]*?)</${tag}>`, "g"))].map((match) => ({
    body: match[1] ?? "",
    offset: (match.index ?? 0) + match[0].indexOf(">") + 1,
  }));

export const svelteComments = (text: string): ReadonlyArray<Found> => {
  const scripts = blocks(text, "script").flatMap(({ body, offset }) =>
    scriptComments(body, offset, text),
  );
  const styles = blocks(text, "style").flatMap(({ body, offset }) =>
    [...body.matchAll(/\/\*/g)].map((match) => ({
      line: lineAt(text, offset + (match.index ?? 0)),
      text: body.slice(match.index ?? 0, (match.index ?? 0) + 40),
    })),
  );
  const markup = [...text.matchAll(/<!--/g)].map((match) => ({
    line: lineAt(text, match.index ?? 0),
    text: text.slice(match.index ?? 0, (match.index ?? 0) + 40),
  }));
  return [...scripts, ...styles, ...markup];
};
