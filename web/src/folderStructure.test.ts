// Folder layout rules for web/src. Companion of fileSize.test.ts: a file limit alone lets a
// folder grow into a flat pile of components, hooks and route files.
// Reads the git index (tracked + staged files), not the disk: the pre-commit hook then judges exactly
// what gets committed, so untracked or unstaged work in progress cannot block a commit.
import { execFileSync } from "node:child_process";
import { readdirSync } from "node:fs";
import { join } from "node:path";
import { expect, test } from "vitest";

const SRC = __dirname;
const WARN_ENTRIES = 10;
const MAX_ENTRIES = 15;
const KEBAB = "[a-z0-9]+(?:-[a-z0-9]+)*";
// Next.js segment syntax around a kebab name: _private, (group), @slot, [param], [...param], [[...param]].
const FOLDER_NAME = new RegExp(`^(?:_?${KEBAB}|\\(${KEBAB}\\)|@${KEBAB}|\\[{1,2}(?:\\.{3})?[a-zA-Z0-9]+\\]{1,2})$`);
// Next.js file conventions: routing files and metadata files.
const NEXT_FILE =
  /^(page|layout|loading|error|global-error|not-found|global-not-found|forbidden|unauthorized|route|template|default|icon\d*|apple-icon\d*|opengraph-image\d*|twitter-image\d*|sitemap|robots|manifest|favicon)\.[^.]+$/;
const ROUTE_MARKER = /^(page|route|layout)\.[jt]sx?$/;
const ROUTE_PRIVATE_DIRS = new Set(["_components", "_hooks", "_lib"]);
const TEST_FILE = /\.(test|spec)\.[^.]+$/;

// Folder name -> subtree, file name -> null. Paths are relative to SRC, "." is SRC itself.
type Tree = Map<string, Tree | null>;

function indexTree(): Tree {
  const out = execFileSync("git", ["ls-files", "-z", "--cached"], { cwd: SRC, encoding: "utf8" });
  const root: Tree = new Map();
  for (const path of out.split("\0").filter(Boolean)) {
    const parts = path.split("/");
    const file = parts.pop() as string;
    let node = root;
    for (const part of parts) {
      if (!node.has(part)) node.set(part, new Map());
      node = node.get(part) as Tree;
    }
    node.set(file, null);
  }
  return root;
}

const at = (dir: string, name: string) => (dir === "." ? name : `${dir}/${name}`);
const pascal = (kebab: string) => kebab.replace(/(^|-)([a-z0-9])/g, (_, __, c: string) => c.toUpperCase());
const files = (tree: Tree) => [...tree.keys()].filter((name) => tree.get(name) === null);
const folders = (tree: Tree) => [...tree].filter((entry): entry is [string, Tree] => entry[1] !== null);

function walk(tree: Tree, dir: string, visit: (dir: string, tree: Tree) => void) {
  visit(dir, tree);
  for (const [name, child] of folders(tree)) walk(child, at(dir, name), visit);
}

function routeViolations(dir: string, tree: Tree): string[] {
  const out: string[] = [];
  const extra = files(tree).filter((f) => !TEST_FILE.test(f) && !NEXT_FILE.test(f) && !f.endsWith(".module.css"));
  const components = extra.filter((f) => f.endsWith(".tsx"));
  if (components.length > 1)
    out.push(`${dir}: ${components.length} loose components, keep one route root, move rest to _components/`);
  for (const f of extra.filter((f) => !f.endsWith(".tsx")))
    out.push(`${at(dir, f)}: move to _components/, _hooks/ or _lib/`);
  for (const [name] of folders(tree))
    if (name.startsWith("_") && !ROUTE_PRIVATE_DIRS.has(name))
      out.push(`${at(dir, name)}: private folders only _components, _hooks, _lib`);
  return out;
}

const isComponent = (tree: Tree, name: string) =>
  tree.has(`${pascal(name)}.tsx`) || tree.has(`${pascal(name)}.module.css`);

// One level of grouping lets a component root grow past the entry limit without loose files.
function groupViolations(dir: string, tree: Tree): string[] {
  return [...tree]
    .filter(([name, child]) => child === null || !isComponent(child, name))
    .map(([name]) => `${at(dir, name)}: group folders hold only component folders`);
}

function componentViolations(dir: string, tree: Tree): string[] {
  return folders(tree)
    .filter(([name, child]) => !isComponent(child, name))
    .flatMap(([name, child]) => groupViolations(at(dir, name), child));
}

const isComponentRoot = (dir: string) => /(^|\/)(components\/(ui|domain)|_components)$/.test(dir);
const isRoute = (dir: string, tree: Tree) =>
  (dir === "app" || dir.startsWith("app/")) && files(tree).some((f) => ROUTE_MARKER.test(f));

test("folder layout follows conventions", () => {
  const errors: string[] = [];
  walk(indexTree(), ".", (dir, tree) => {
    // Next convention files must live where Next expects them, so they don't count.
    const count = [...tree.keys()].filter((name) => !NEXT_FILE.test(name)).length;
    if (count > MAX_ENTRIES) errors.push(`${dir}: ${count} entries > ${MAX_ENTRIES}, group them`);
    else if (count > WARN_ENTRIES) console.warn(`${dir}: ${count} entries > ${WARN_ENTRIES}. Consider grouping.`);
    for (const [name] of folders(tree))
      if (!FOLDER_NAME.test(name)) errors.push(`${at(dir, name)}: folder name not kebab-case`);
    if (isRoute(dir, tree)) errors.push(...routeViolations(dir, tree));
    if (isComponentRoot(dir)) errors.push(...componentViolations(dir, tree));
  });
  expect(errors, "Folder layout violations").toEqual([]);
});

// Twin of tests/test_root_folders.py (api module): same allowlist, so a repo with only one of Node
// or Python still checks it. New kind of component = add its name in both and in AGENTS.md.
const ROOT = join(SRC, "../..");
const ROOT_FOLDERS = new Set(
  "analysis api database docs mcp pipeline scripts shared shirin shirin-charts template tests train web worker data models plots".split(
    " ",
  ),
);
const ROOT_IGNORED = new Set(["node_modules", "__pycache__", "build", "dist", "portfolio-stills"]);

test("root folders from allowlist", () => {
  const unknown = readdirSync(ROOT, { withFileTypes: true })
    .filter((e) => e.isDirectory() && !e.name.startsWith(".") && !e.name.endsWith(".egg-info"))
    .map((e) => e.name)
    .filter((name) => !ROOT_FOLDERS.has(name) && !ROOT_IGNORED.has(name));
  expect(unknown, "Root folders not in allowlist, rename to a known name").toEqual([]);
});
