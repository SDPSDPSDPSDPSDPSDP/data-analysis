"""Root folders named by what they hold, same names in every project.

Twin of the root-folder test in `web/src/folderStructure.test.ts` (web module): same allowlist,
so a repo with only one of Python or Node still checks it.
New kind of component = add its name here and to AGENTS.md, never a synonym (`dashboard`, `ml`, `src`).
"""

from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
ROOT_FOLDERS = {
    "analysis",
    "api",
    "database",
    "docs",
    "mcp",
    "pipeline",
    "scripts",
    "shared",
    # Project kinds: the shirin package and its Claude plugin.
    "shirin",
    "shirin-charts",
    "template",
    "tests",
    "train",
    "web",
    "worker",
    # Gitignored run outputs.
    "data",
    "models",
    "plots",
}
# Tool and build output, never committed.
IGNORED = {"node_modules", "__pycache__", "build", "dist", "portfolio-stills"}


def test_root_folders_from_allowlist():
    unknown = sorted(
        d.name
        for d in ROOT.iterdir()
        if d.is_dir()
        and not d.name.startswith(".")
        and not d.name.endswith(".egg-info")
        and d.name not in IGNORED | ROOT_FOLDERS
    )
    assert not unknown, f"Root folders not in allowlist, rename to a known name: {unknown}"
