// File size limit for source files in every language, repo-wide. Twin of
// tests/test_file_size.py: same languages, limits and exemptions, so a repo
// with only one of Node or Python still checks every file. ESLint `max-lines` only sees JS/TS.
import { mkdtempSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, relative, resolve } from "node:path";
import { expect, test } from "vitest";

const ROOT = resolve(__dirname, "../..");
const WARN_LOC = 100;
const MAX_LOC = 150;
// "/*" turns on block comment tracking. CSS has no line comment: `#id`, `--token`, `* {` are code.
const HASH = ["#"];
const C_STYLE = ["//", "/*"];
const CSS = ["/*"];
const SQL = ["--", "/*"];
const COMMENT_PREFIXES: Record<string, string[]> = {
  ...Object.fromEntries("py pyi sh bash ps1 r rb".split(" ").map((ext) => [ext, HASH])),
  ...Object.fromEntries(
    "ts tsx mts cts js jsx mjs cjs scss go rs java kt cs swift c h cpp hpp php".split(" ").map((ext) => [ext, C_STYLE]),
  ),
  ...Object.fromEntries("sql ddl".split(" ").map((ext) => [ext, SQL])),
  css: CSS,
};
const SKIP_DIRS = new Set([
  ".git",
  ".venv",
  "node_modules",
  ".next",
  ".mypy_cache",
  ".ruff_cache",
  ".pytest_cache",
  "__pycache__",
  "tests",
  "test",
  // Build outputs: setuptools copy of shirin/, Next static export.
  "build",
  "out",
]);
// Gitignored outputs at the repo root only: nested `data/` dirs are source.
const ROOT_SKIP_DIRS = new Set(["data", "models", "plots"]);
const GENERATED = new Set(["database.types.ts", "next-env.d.ts", "schema.sql"]);
// Reviewed files with no clean split: warning stays silent until the file grows past the LOC recorded here.
// The MAX_LOC fail still applies. Project-specific entries, e.g. "web/src/app/page.module.css": 112.
const ACCEPTED_WARN: Record<string, number> = {};
const TEST_FILE = /(^test_.*|.*_test|.*\.(test|spec))\.[^.]+$|^conftest\.py$/;

function countLoc(path: string, prefixes: string[]): number {
  let loc = 0;
  let inBlock = false;
  const lines = readFileSync(path, "utf-8").split(/\r?\n/);
  for (const raw of lines) {
    const line = raw.trim();
    const opens: boolean = !inBlock && prefixes.includes("/*") && line.startsWith("/*");
    if (inBlock || opens) {
      // ponytail: code after a closing */ on the same line is not counted.
      inBlock = !(opens ? line.slice(2) : line).includes("*/");
    } else if (line && !prefixes.some((p) => line.startsWith(p))) {
      loc++;
    }
  }
  return loc;
}

function sourceFiles(dir: string): [string, string[]][] {
  const files: [string, string[]][] = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) {
      const skip = SKIP_DIRS.has(entry.name) || (dir === ROOT && ROOT_SKIP_DIRS.has(entry.name));
      if (!skip) files.push(...sourceFiles(path));
      continue;
    }
    const prefixes = COMMENT_PREFIXES[entry.name.split(".").pop()!.toLowerCase()];
    if (prefixes && !GENERATED.has(entry.name) && !TEST_FILE.test(entry.name)) {
      files.push([path, prefixes]);
    }
  }
  return files;
}

test("source files within size limit", () => {
  const tooLong: string[] = [];
  for (const [path, prefixes] of sourceFiles(ROOT)) {
    const loc = countLoc(path, prefixes);
    const name = relative(ROOT, path).replaceAll("\\", "/");
    if (loc > MAX_LOC) tooLong.push(`${name}: ${loc} LOC`);
    else if (loc > (ACCEPTED_WARN[name] ?? WARN_LOC))
      console.warn(`${name}: ${loc} LOC > ${WARN_LOC}. Consider splitting.`);
  }
  expect(tooLong, `Files over ${MAX_LOC} LOC, split them`).toEqual([]);
});

test("countLoc skips comments, not code", () => {
  const dir = mkdtempSync(join(tmpdir(), "loc-"));
  const css = join(dir, "a.css");
  writeFileSync(
    css,
    `/* one
 * two
 */
* { margin: 0; }

/* x */
.a {}
`,
  );
  const ts = join(dir, "a.ts");
  writeFileSync(
    ts,
    `// line
/**
 * doc
 */
const a = 1;
`,
  );
  expect(countLoc(css, CSS)).toBe(2);
  expect(countLoc(ts, C_STYLE)).toBe(1);
});
