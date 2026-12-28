"""Command line interface: ``sota check``, ``sota refresh`` and ``sota export``."""

from __future__ import annotations

import argparse
import os
import sys
from collections.abc import Sequence
from concurrent.futures import ThreadPoolExecutor
from datetime import UTC, datetime, timedelta
from pathlib import Path

from sota_python.content import Content, ContentError, load_content
from sota_python.export import build_catalog, write_catalog
from sota_python.metadata import create_client, read_snapshot, refresh, write_snapshot
from sota_python.models import Snippet
from sota_python.snippets import SnippetError, check_snippet

REVIEW_INTERVAL = timedelta(days=365)
"""How long a review counts as current."""


def main(argv: Sequence[str] | None = None) -> int:
    """Run the command line interface.

    Args:
        argv: Arguments without the program name, taken from the command line by default.

    Returns:
        The exit code: 0 on success, 1 if something failed.
    """
    arguments = _build_parser().parse_args(argv)
    try:
        content = load_content(arguments.content)
    except ContentError as error:
        print(error, file=sys.stderr)
        return 1
    if arguments.command == "check":
        return _check(content)
    if arguments.command == "refresh":
        return _refresh(content, arguments.snapshot)
    write_catalog(arguments.output, build_catalog(content, read_snapshot(arguments.snapshot)), content.figures)
    return 0


def _build_parser() -> argparse.ArgumentParser:
    """Create the argument parser."""
    parser = argparse.ArgumentParser(prog="sota", description="Manage the State of the Art Python catalog.")
    parser.add_argument("--content", type=Path, default=Path("content"), help="content directory")
    parser.add_argument("--snapshot", type=Path, default=Path("data/metadata.json"), help="metadata snapshot")
    commands = parser.add_subparsers(dest="command", required=True)
    commands.add_parser("check", help="validate the content and run the snippets")
    commands.add_parser("refresh", help="fetch the latest numbers from PyPI and GitHub")
    export = commands.add_parser("export", help="write the catalog for the website")
    export.add_argument("--output", type=Path, default=Path("web/src/lib/data"), help="output directory")
    return parser


def _check(content: Content) -> int:
    """Run every snippet and report the ones that fail. Old reviews are only listed, so time alone breaks no build."""

    def find_problem(snippet: Snippet) -> str | None:
        try:
            check_snippet(snippet)
        except SnippetError as error:
            return str(error)
        return None

    oldest = datetime.now(UTC).date() - REVIEW_INTERVAL
    for job in (job for category in content.categories for job in category.jobs):
        if job.reviewed < oldest:
            print(f"{job.id}: last reviewed on {job.reviewed}, please check it again", file=sys.stderr)

    package_ids = sorted(content.snippets)
    with ThreadPoolExecutor(max_workers=4) as executor:
        problems = list(executor.map(find_problem, (content.snippets[item] for item in package_ids)))
    for package_id, problem in zip(package_ids, problems, strict=True):
        if problem is not None:
            print(f"{package_id}: {problem}", file=sys.stderr)
    return int(any(problem is not None for problem in problems))


def _refresh(content: Content, snapshot_path: Path) -> int:
    """Update the snapshot, failing only if no package could be refreshed."""
    with create_client(os.environ.get("GITHUB_TOKEN")) as client:
        result = refresh(client, content.packages.values(), read_snapshot(snapshot_path))
    for package_id, message in result.failures.items():
        print(f"{package_id}: kept the last known numbers: {message}", file=sys.stderr)
    for package_id, metadata in result.snapshot.packages.items():
        reviewed = content.packages[package_id].license
        if not metadata.license and not (reviewed and reviewed.name):
            print(f"{package_id}: PyPI does not state a clear license, add one to its content file", file=sys.stderr)
    write_snapshot(snapshot_path, result.snapshot)
    refreshed = sum(not package.stdlib for package in content.packages.values())
    return int(len(result.failures) == refreshed)
