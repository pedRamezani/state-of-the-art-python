"""Run snippets against the installed packages and compare their output."""

from __future__ import annotations

import subprocess
import sys
import tempfile

from sota_python.models import Snippet


class SnippetError(Exception):
    """Raised when a snippet fails or prints something unexpected."""


def check_snippet(snippet: Snippet, timeout: float = 60) -> None:
    """Run a browser snippet in a temporary directory and check its output.

    Other Python snippets are only checked for valid syntax, because they need software or
    services that are not available here.

    Args:
        snippet: The snippet to check.
        timeout: Seconds before the snippet is stopped.

    Raises:
        SnippetError: If the snippet fails, times out or prints something unexpected.
    """
    if snippet.runtime.kind != "browser":
        _check_syntax(snippet)
        return
    command = [sys.executable, "-X", "utf8", "-c", snippet.code]
    try:
        with tempfile.TemporaryDirectory() as directory:
            # The code comes from this repository's own content directory.
            result = subprocess.run(  # noqa: S603
                command,
                capture_output=True,
                text=True,
                encoding="utf-8",
                timeout=timeout,
                check=False,
                cwd=directory,
            )
    except subprocess.TimeoutExpired as error:
        message = f"timed out after {timeout:g} seconds"
        raise SnippetError(message) from error
    if result.returncode != 0:
        raise SnippetError(result.stderr.strip())
    if result.stdout.rstrip() != snippet.output:
        message = f"unexpected output\n--- expected\n{snippet.output}\n--- actual\n{result.stdout.rstrip()}"
        raise SnippetError(message)


def _check_syntax(snippet: Snippet) -> None:
    """Compile a Python snippet without running it."""
    if snippet.language != "python":
        return
    try:
        compile(snippet.code, "<snippet>", "exec", dont_inherit=True)
    except SyntaxError as error:
        message = f"invalid syntax: {error}"
        raise SnippetError(message) from error
