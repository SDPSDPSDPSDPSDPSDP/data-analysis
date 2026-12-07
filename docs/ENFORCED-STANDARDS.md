# Enforced Standards

Every rule a tool checks, grouped by the tool that checks it. Rules here need no policing by hand; design rules and reasoning live in [AGENTS.md](../AGENTS.md) and [CODING-STANDARDS.md](CODING-STANDARDS.md).

Never silence a check (`# noqa`, `eslint-disable`, `stylelint-disable`, editing a config, ban list or deny list to make failing code pass) and never loosen a limit. Fix the code or ask. Only escape: `gitleaks:allow` on a verified false positive. A config change that follows a real structural change (new root folder, new project kind) is fine; say so.

---

## 1. Pre-commit (on `git commit`)

Husky owns the git hook (`web/.husky/pre-commit`) and runs, in order:

1. **lint-staged** on staged `web/` files: `eslint --fix` + `prettier --write` (JS/TS), `stylelint --fix` + `prettier --write` (CSS).
2. **Folder layout:** `web/src/folderStructure.test.ts` (see [Tests](#3-tests)).
3. **Repo hooks:** `uv run pre-commit run` (list below). Husky owns `core.hooksPath`, so `pre-commit install` is never run.

Hooks in `.pre-commit-config.yaml`:

| Hook | What it enforces |
|---|---|
| `ruff`, `ruff-format` | lint (with autofix) and format staged Python files (see [Linters](#2-linters)) |
| `end-of-file-fixer`, `trailing-whitespace` | one newline at end of file, no trailing spaces |
| `check-yaml`, `check-toml` | valid YAML / TOML syntax |
| `check-merge-conflict` | no leftover conflict markers |
| `no-commit-to-branch` | no commits on `main` / `master`; branch first |
| `check-added-large-files` | no files over 500 KB (Git LFS files, lockfiles exempt) |
| `gitleaks` | no API keys, tokens or private keys committed. False positive = `gitleaks:allow` comment on that line |
| `no-dashes-or-emojis` | no em/en dashes or emojis in any text file; plain hyphens only |
| `no-data-or-models` | no files under `data/`, `models/`, `plots/` and no data/weight extensions (`.csv`, `.parquet`, `.pkl`, `.pt`, `.onnx`, ...) |
| `no-manual-migrations` | no `supabase/` or `migrations/*.sql` files |
| `root-folders` | runs `tests/test_root_folders.py` (see [Tests](#3-tests)) |

---

## 2. Linters

### ESLint (`web/eslint.config.mjs`, `npm run lint`)

| Rule | What it enforces |
|---|---|
| `next/core-web-vitals` | React, hooks and Next.js rules |
| `max-lines` | JS/TS file over 100 LOC warns, over 150 fails (editor feedback for the file size test) |
| `max-lines-per-function`, `max-params` | max 60 LOC per function, max 4 params (test files exempt from both) |
| `complexity`, `max-depth`, `max-nested-callbacks` | max complexity 15, max block nesting 3, max nested callbacks 3 |
| `no-nested-ternary` | no `a ? b : c ? d : e`; use `if`/`else` |
| `no-console`, `no-debugger` | no `console.log` / `console.debug` / `debugger`; `console.error` / `warn` / `info` allowed; `web/scripts/**` exempt |
| `jsx-a11y` | no clickable `div` without keyboard support, valid `href` on links, `lang` on `<html>`, no empty headings |
| `no-restricted-syntax` (fail hard) | no `process.env.X \|\| 'literal'`, no `\|\| []` / `\|\| {}` fallbacks (`?? []` allowed only on a field that is optional by contract) |
| `no-restricted-syntax` (raw values) | no hex colors or `px` in strings and template literals (`rootMargin` / `sizes` exempt) |
| `no-restricted-properties` | no inline `process.env`; use `src/lib/env.ts` (env.ts and `middleware.js` exempt) |
| `no-restricted-imports` (layers) | `components/ui/` never imports domain components, `lib/data` or `lib/pyodide` |

### Stylelint (`web/stylelint.config.mjs`, `npm run lint`)

| Rule | What it enforces |
|---|---|
| Raw values | no hex, named colors, `rgb()` / `hsl()` / etc., or `px`; no `rem` / `em` on spacing, font size, line height, radius; no `ms` / `s` on `transition*` / `animation*` (use a duration token). Token files exempt |
| Text color (`declaration-property-value-allowed-list`) | `color:` only `var(--text-*)`, `oklch(from var(--x) ...)`, `inherit`, `currentColor`, `transparent` |
| Borders | visible borders warn (non-blocking): separate with spacing or background contrast |

### TypeScript and Prettier

| Check | What it enforces |
|---|---|
| `tsc --noEmit` (`npm run typecheck`) | TypeScript compiles without errors |
| Prettier (`npm run format:check`) | one code style |

### Ruff (`pyproject.toml`, `uv run ruff check .`, `uv run ruff format --check .`)

| Rule | What it enforces |
|---|---|
| `E`, `W`, `F`, `B`, `SIM`, `RUF`, `UP` | pycodestyle, pyflakes, bugbear, simplifications, modern syntax |
| `I`, `N` | sorted imports, PEP 8 names |
| `ASYNC` | no blocking calls in `async def` |
| `LOG`, `G` | `getLogger(__name__)`, `%s` args instead of f-strings |
| `C901` | max complexity 15 per function |
| `PLR0915`, `PLR1702` | max 50 statements (approximates 60 LOC), max nesting 3 per function (tests exempt from statements) |
| `INP001` | every package has `__init__.py` (`tests/`, `scripts/` exempt) |
| `T20` | no `print()` in app code (`scripts/` and `describe()` exempt) |
| `TID251` | no `abc.ABC` / `ABCMeta` / `abstractmethod`; use `typing.Protocol` (tests exempt) |
| `ruff format` | one code style |

Custom bans live in `pyproject.toml` (`banned-api`, `per-file-ignores`). Not yet enforced: max 4 params (`PLR0913`); public `PlotGraphs` methods and internal renderers exceed it.

### mypy (`uv run mypy`)

Every function fully annotated (`disallow_untyped_defs`) over `shirin/`; tests exempt.

---

## 3. Tests

### Vitest (`npm test` in `web/`)

| Test | What it enforces |
|---|---|
| `web/src/fileSize.test.ts` | every source file in the repo, any language: over 100 LOC warns, over 150 fails (blank lines and comments not counted; tests and generated files exempt) |
| `web/src/folderStructure.test.ts` | root folders from allowlist; folders under `src/` kebab-case (Next `_x` / `(x)` / `@x` / `[x]` allowed); over 10 entries warns, over 15 fails; route folders hold only Next files and one root `.tsx`, rest in `_components/` / `_hooks/` / `_lib/`; folders in `components/ui`, `components/domain`, `_components` contain `<PascalName>.tsx`, or are one-level groups of such folders |

### pytest (`uv run python -m pytest`)

| Test | What it enforces |
|---|---|
| `tests/test_file_size.py` | same file size limits as above, for every source file in any language |
| `tests/test_root_folders.py` | root folders from allowlist (`analysis`, `api`, `database`, `docs`, ...); no synonyms |
| `tests/test_text_chars.py` | no em/en dashes or emojis in any text file (CI gate for the pre-commit hook) |
| Coverage (`--cov-fail-under=80`) | at least 80% coverage over `shirin/` |

---

## 4. CI

Runs every check above, so a skipped hook still fails the pipeline.

* **GitHub Actions** (`.github/workflows/ci.yml`, every PR and push to `master`): `test` job per Python 3.9-3.13: `ruff check`, `ruff format --check`, `mypy`, `pytest`, `pre-commit run --all-files`; `web` job: `npm run build`, `lint`, `typecheck`, `format:check`, `npm test`.

---

## 5. Claude Code deny list

`.claude/settings.json` `permissions.deny` blocks reading `.env*` / `.dev.vars` (keeps secrets out of the transcript), editing lockfiles and generated files, `next build`, Playwright, `--no-verify`, force-push and `git reset --hard`.
