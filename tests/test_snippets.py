"""Tests for checking snippets."""

from __future__ import annotations

import pytest

from sota_python.models import BrowserRuntime, ExampleRuntime, RecordedRuntime, Runtime, Snippet
from sota_python.snippets import SnippetError, check_snippet

BROWSER = BrowserRuntime(kind="browser", requirements=("alpha",))


def snippet(code: str, output: str = "", runtime: Runtime = BROWSER) -> Snippet:
    """Create a Python snippet."""
    return Snippet(language="python", runtime=runtime, code=code, output=output)


def test_accepts_matching_output() -> None:
    """Non-ASCII output is compared correctly."""
    check_snippet(snippet("print('21 °C')", "21 °C"))


def test_skips_recorded_snippets() -> None:
    """Recorded snippets are not run."""
    check_snippet(snippet("raise SystemExit(1)", runtime=RecordedRuntime(kind="recorded", reason="Native.")))


def test_checks_syntax_of_examples() -> None:
    """Snippets that are not run still have to be valid Python."""
    with pytest.raises(SnippetError, match="invalid syntax"):
        check_snippet(snippet("import", runtime=ExampleRuntime(kind="example", reason="Large.")))


def test_ignores_shell_syntax() -> None:
    """Shell snippets are not compiled as Python."""
    runtime = RecordedRuntime(kind="recorded", reason="Native.")
    check_snippet(Snippet(language="shell", runtime=runtime, code="uv sync --locked", output=""))


@pytest.mark.parametrize(
    ("code", "message"),
    [("print('no')", "unexpected output"), ("1 / 0", "ZeroDivisionError"), ("while True: pass", "timed out")],
)
def test_rejects_broken_snippets(code: str, message: str) -> None:
    """Wrong output, errors and endless loops are reported."""
    with pytest.raises(SnippetError, match=message):
        check_snippet(snippet(code, "yes"), timeout=2)
