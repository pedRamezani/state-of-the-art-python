"""Shared fixtures."""

from __future__ import annotations

from pathlib import Path

import pytest

CATEGORY = """
title = "Tables"
description = "Work with tables."
order = 1

[[jobs]]
id = "transform"
title = "Transform tables"
picks = ["alpha"]
reason = "It is fast."
reviewed = 2026-12-27

[[jobs.alternatives]]
package = "beta"
when = "You need a shell."

[[jobs.alternatives]]
package = "gamma"
when = "You want no dependencies."
"""

ALPHA = """
name = "Alpha"
summary = "Does tables."
pypi = "alpha"
github = "example/alpha"
docs = "https://example.com/alpha"
built_with = ["Rust"]
works_with = ["beta"]

[snippet.runtime]
kind = "browser"
requirements = ["alpha"]

[snippet.figure]
file = "alpha.svg"
alt = "A line."
"""

BETA = """
name = "Beta"
summary = "Does shells."
pypi = "beta"
github = "example/beta"
docs = "https://example.com/beta"

[install]
kind = "dev"
requirement = "'beta[all]'"
then = "beta setup"
note = "On macOS, also run: brew install shell"

[snippet]
language = "shell"

[snippet.runtime]
kind = "recorded"
reason = "It is a native program."
"""

GAMMA = """
name = "gamma"
summary = "Ships with Python."
stdlib = true
docs = "https://example.com/gamma"

[snippet.runtime]
kind = "example"
reason = "It opens a window."
"""

DELTA = """
name = "Delta"
job = "transform"
pick = "alpha"
switch = "If you want speed."
stay = "If it works."
"""

STACK = """
title = "Table app"
description = "An app for tables."
order = 1

[[packages]]
package = "beta"
purpose = "Tests the app."

[[packages]]
package = "alpha"
purpose = "Reads the tables."
"""


@pytest.fixture
def content_root(tmp_path: Path) -> Path:
    """Create a small, valid content directory."""
    root = tmp_path / "content"
    files = {
        "categories/tables.toml": CATEGORY,
        "packages/alpha.toml": ALPHA,
        "packages/beta.toml": BETA,
        "packages/gamma.toml": GAMMA,
        "known/delta.toml": DELTA,
        "stacks/table-app.toml": STACK,
        "snippets/alpha.py": "print('hello')\n",
        "snippets/alpha.out": "hello\n",
        "snippets/alpha.svg": "<svg/>\n",
        "snippets/beta.sh": "beta --version\n",
        "snippets/beta.out": "beta 1.0\n",
        "snippets/gamma.py": "import gamma\n",
    }
    for name, text in files.items():
        path = root / name
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_text(text, encoding="utf-8")
    return root
