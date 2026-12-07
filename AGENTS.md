# AGENTS.md

Hard rules for AI assistant. Obey always. Use caveman: terse fragments, no articles/filler/pleasantries, technical terms and code exact.

---

## Project

Two parts:

- `shirin/` - Python package (SVG charts, stats, SQL helpers). Managed with `uv`. Tests in `tests/` (pytest). CI runs Python 3.9-3.13.
- `web/` - Next.js static site (`output: "export"`). Python playground: runs `shirin` in browser via Pyodide web worker. No backend, no database. Only server code: `web/middleware.js`, a Vercel edge gate hiding `/portfolio` (not security).

---

## Docs Index

Read docs before code, evaluate if needed to open depending on the user's request:

- [docs/DEVELOPER_GUIDE.md](docs/DEVELOPER_GUIDE.md) - Setup, tests, `shirin/` package layout, call flow.
- [docs/ENFORCED-STANDARDS.md](docs/ENFORCED-STANDARDS.md) - Every rule linters, tests, pre-commit, CI and deny list check.
- [docs/CODING-STANDARDS.md](docs/CODING-STANDARDS.md) - Python and web conventions, design tokens, folder structure.

---

## Commands

Run from repo root unless noted. Locally, `uv` may fail with TLS UnknownIssuer behind a TLS-intercepting antivirus: use `uv run --system-certs` or set `UV_NATIVE_TLS=1`.

- Install: `uv sync` (Python), `cd web; npm ci` (web).
- Lint: `uv run ruff format .`, `uv run ruff check .`, `uv run mypy`. Web: `cd web; npm run lint`, `npm run format:check`.
- Test: `uv run python -m pytest` (coverage gate 80%). Web: `cd web; npm test`. One file or test: `uv run python -m pytest tests/test_colors.py -k name`.
- Typecheck web: `cd web; npm run typecheck` (needs `npm run prebuild` once: `lib/docstrings.json` is generated).
- Dev: `npm run dev` (root or `web/`).
- Env vars: `.env.example` lists every name the code reads.
- Web done = `npm run typecheck`, `npm run lint`, `npm test` green in `web/` (Stop hook runs typecheck when web `.ts`/`.tsx` changed). Python done = Python checks rule green.
- Git hooks: husky (`web/.husky/pre-commit`, installed by `npm install` in `web/`) runs lint-staged and `uv run pre-commit run`. Never `uv run pre-commit install`.
- Where new code goes: see [docs/CODING-STANDARDS.md](docs/CODING-STANDARDS.md) section 1 (Python layers) and 2 (web folders).
- Never hand-edit lockfiles (`uv.lock`, `web/package-lock.json`) or `web/src/lib/docstrings.json` (generated). Change deps via `uv add` / `npm install`. Ask before adding a dependency.

---

## Hard Rules

- **Reuse first:** Before writing new function, class, component, type or util: grep codebase for existing one. Extend it over writing parallel copy. Same 5+ lines of logic in 2+ places = extract. Applies to app code, not tests (explicit test setup beats shared helpers).
- **Comments:** Inline comments only for non-obvious why (constraint, workaround, load-bearing order). Never restate what code does. Docstrings OK on modules and public functions/classes: state contract (purpose, inputs, raises), not mechanics. Scheme spanning a module (key layout, state machine, multi-pass transform) = described once in module/class docstring.
- **No emojis / em dashes:** Plain hyphens (-) only. Pre-commit hook `no-dashes-or-emojis` blocks them; `tests/test_text_chars.py` gates CI.
- **Python 3.9 compatible:** No `X | Y` type unions at runtime, no `match`, no 3.10+ only stdlib APIs.
- **Charts:** Own SVG renderer in `shirin/plot/svg/`. No matplotlib. Layout sizes in `plot/config/formatting.py`, never magic numbers in plot code.
- **Python checks:** Before done: `uv run ruff format .` first (rewrites files). Then all green: `uv run ruff check .`, `uv run ruff format --check .`, `uv run mypy`, `uv run python -m pytest`.
- **Root folders:** Named by contents, same names in every project: `analysis`, `api`, `database`, `docs`, `mcp`, `pipeline`, `scripts`, `shared`, `template`, `tests`, `train`, `web`, `worker` (+ gitignored `data`, `models`, `plots`). Project kinds: `shirin` (Python package), `shirin-charts` (Claude plugin). No synonyms at root (`dashboard`, `ml`, `notebooks`, `src`, `workers`); subfolders free. App code with its config lives inside its folder (`web/src/`, not root `src/`). New kind = add name to allowlist, never a synonym.
  - Enforced by `tests/test_root_folders.py` and `web/src/folderStructure.test.ts` (same allowlist).
- **Web folders:** `web/src/` folders kebab-case, max 15 entries per folder (warn over 10). Route folders: one route root component, rest in `_components/`, `_hooks/`, `_lib/`. `components/ui|domain` hold only component folders (`kebab-name/KebabName.tsx`), one level of grouping allowed. Enforced by `web/src/folderStructure.test.ts`.
- **File size:** Every source file, any language (Python, TS/JS, CSS, SQL, shell, ...): over 100 LOC warns, over 150 fails. LOC = non-blank, non-comment lines. Tests and generated files exempt. Split along responsibility, never raise the limit.
  - Enforced by `tests/test_file_size.py` and `web/src/fileSize.test.ts`; ESLint `max-lines` flags JS/TS in the editor.
- **Enforced checks:** Full list of what linters, tests, pre-commit, CI and deny list check: [docs/ENFORCED-STANDARDS.md](docs/ENFORCED-STANDARDS.md). Config change for a real structural change (new root folder, new project kind) is OK; say so in the reply.
- **Lint bans:** Custom bans live in `pyproject.toml` (`banned-api`, `per-file-ignores`) and `web/eslint.config.mjs` / `web/stylelint.config.mjs`. Never silence with `# noqa`, `eslint-disable` or by editing the ban list; fix the code or ask.
- **Tests:** Behavior change in `shirin/` = new or updated pytest test in `tests/`. Bug fix = test that fails before fix. Pure refactor = existing tests stay green, no new ones needed.
- **Builds:** Never run `next build` (corrupts `.next` if `next dev` runs). Verify in `web/`: `npm run typecheck`, `npm run lint`, `npm test`.
- **Function size & nesting:** 60 LOC per function, 4 params, complexity 15, nesting depth 3, nested callbacks 3 (ESLint). Split along responsibility, never raise the limit.
- **Deny rules:** `.claude/settings.json` `permissions.deny` blocks `next build`, Playwright, `--no-verify`, force-push, reading `.env` / `.env.local` / `.dev.vars`, edits to lockfiles and generated files.
- **Secrets:** Never print, log, echo or paste a secret, anywhere (code, logs, chat, docs, commits). Pre-commit `gitleaks` blocks committed secrets; false positive = `gitleaks:allow` comment on that line. Never edit the deny list to get unblocked; ask.
- **Fonts:** `shirin/assets/fonts/` generated by `scripts/build_font_metrics.py`. Never edit by hand.
- **Wheel:** `web/public/shirin.whl` generated by `web/scripts/build-wheel.mjs` (runs on `predev`/`prebuild`, and on every `shirin/` change while `npm run dev` runs). Never edit by hand.
- **Previews:** `web/public/previews/` home gallery SVGs generated by `web/scripts/build-previews.mjs` (same triggers as wheel, plus `web/examples/` changes). Never edit by hand.
- **Skill:** Public API change (method, argument, default, import path) = update `shirin-charts/skills/data-analysis/SKILL.md` same change. Breaking change = add old -> new row to `shirin-charts/skills/data-analysis/migration.md`. Bump `version` in `shirin-charts/.claude-plugin/plugin.json`. Skill uses `uv` only, never `pip`.
- **Browser tests:** Playwright broken here. Do not run browser automation. List exact steps (URL, clicks, expected result) and ask user to test.
- **Components:**
  - `web/src/components/ui/`: Dumb primitives only. No business logic. No Pyodide calls.
  - `web/src/components/domain/`: Smart feature components. Compose ui primitives.
  - `web/src/lib/pyodide.ts`: Only entry point to Python. Components never talk to worker directly.
- **Tokens & CSS:**
  - Never hardcode raw values (colors, pixels, padding). Use `var(--token)` defined in `:root` of `web/src/styles/global/colors.css` (colors) or `web/src/styles/global/tokens.css` (sizes, type, spacing, motion).
  - Text color: alpha white/black only (`rgba(0,0,0,0.87)`). No solid hex greys. New shade = new token in `colors.css`. Stylelint allows `color:` only `var(--text-*)`, token-derived `oklch(from var(--x) ...)`, `inherit`, `currentColor`, `transparent`.
  - Borders: avoid. Separate with spacing or background contrast. Stylelint warns (non-blocking); keep a border only when nothing else works.
- **Fail hard:** No silent fallbacks. No empty fallback arrays/objects/dicts. No env var fallbacks (`process.env.X || 'val'`, `os.getenv("X", "val")`). Raise/throw immediately with clear message. Default for field optional by contract only: TS `?? []`, Python `[] if x is None else x` (never `||` / `or`: they also swap valid `0`, `""`, `False`). Never to mask missing data.
- **Config:** Hosts, URLs, credentials come from env vars / CI variables (e.g. `shirin` reads `DB2_*`). Never hardcode them.
- **Server logs:** Routes/handlers log params + full stack trace on error. Never log secrets, tokens, passwords, personal data (names, emails, national IDs); log record IDs.
- **Git:**
  - Never commit or push to `master`. Branch first: kebab-case, describes change (`fix-pie-labels`). Pre-commit `no-commit-to-branch` blocks commits on `master`.
  - Commit/push only when user asks. Never `--no-verify`, never force-push, never rewrite pushed history.
  - Commit message: short imperative lowercase summary, max ~50 chars. Body only for non-obvious why.
  - Merge to `master` via PR only, squash merge.
- **Other projects:** Registry of all projects (repo, kind, local folder): `src/lib/data/projects.ts` in [my-projects](https://github.com/SDPSDPSDPSDPSDPSDP/my-projects) (local: `C:\Users\shiri\Code\Common\My Projects`). Find local code under `C:\Users\shiri\Code\` or search GitHub (`SDPSDPSDPSDPSDPSDP/gratitude`, `SDPSDPSDPSDPSDPSDP/closet`).

---

## Response Style (repeated on purpose: caveman, every reply)

Respond terse like smart caveman. All technical substance stay. Only fluff die.

- Drop: articles (a/an/the), filler (just/really/basically), pleasantries, hedging.
- Fragments OK. Short synonyms. Technical terms exact. Code unchanged.
- Pattern: [thing] [action] [reason]. [next step].
- Not: "Sure! I'd be happy to help you with that."
- Yes: "Bug in auth middleware. Fix:"
- Drop caveman for security warnings, irreversible actions, confused user. Resume after.
- Code, commits, PRs, docs: written normal.
