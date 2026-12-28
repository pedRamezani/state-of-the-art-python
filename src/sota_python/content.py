"""Load the curated content from disk and check that it is consistent."""

from __future__ import annotations

import tomllib
from collections import Counter
from collections.abc import Iterator
from dataclasses import dataclass
from datetime import UTC, datetime, timedelta
from pathlib import Path
from typing import TypeVar

from pydantic import ValidationError

from sota_python.models import Category, KnownPackage, PackageSpec, Snippet, Stack, StrictModel

ModelT = TypeVar("ModelT", bound=StrictModel)

SNIPPET_SUFFIXES = {"python": ".py", "shell": ".sh"}


class ContentError(Exception):
    """Raised when content files are missing, malformed or inconsistent."""


@dataclass(frozen=True)
class Content:
    """The validated content.

    Attributes:
        categories: Categories in display order.
        packages: Packages by slug.
        snippets: Snippets by package slug.
        known: Well-known packages that are not in the catalog, sorted by slug.
        stacks: Starter stacks in display order.
        figures: Paths of the images that snippets refer to.
    """

    categories: tuple[Category, ...]
    packages: dict[str, PackageSpec]
    snippets: dict[str, Snippet]
    known: tuple[KnownPackage, ...]
    stacks: tuple[Stack, ...]
    figures: tuple[Path, ...] = ()


def load_content(root: Path) -> Content:
    """Load and validate everything below the content directory.

    Args:
        root: Directory with ``categories``, ``packages``, ``known``, ``stacks`` and ``snippets``.

    Returns:
        The validated content.

    Raises:
        ContentError: If a file is invalid or a reference does not resolve.
    """
    categories = sorted(_load_models(root / "categories", Category), key=lambda item: (item.order, item.id))
    packages = {item.id: item for item in _load_models(root / "packages", PackageSpec)}
    known = tuple(_load_models(root / "known", KnownPackage))
    stacks = sorted(_load_models(root / "stacks", Stack), key=lambda item: (item.order, item.id))
    problems = [
        *_find_job_problems(categories, packages),
        *_find_companion_problems(packages),
        *_find_known_problems(categories, packages, known),
        *_find_stack_problems(packages, stacks),
    ]
    if problems:
        raise ContentError("\n".join(problems))
    snippets = {item.id: _load_snippet(root / "snippets", item) for item in packages.values()}
    figures = tuple(root / "snippets" / item.figure.file for item in snippets.values() if item.figure)
    return Content(
        categories=tuple(categories),
        packages=packages,
        snippets=snippets,
        known=known,
        stacks=tuple(stacks),
        figures=figures,
    )


def _load_models(directory: Path, model: type[ModelT]) -> list[ModelT]:
    """Parse every TOML file in a directory, using the file name as the id."""
    loaded: list[ModelT] = []
    for path in sorted(directory.glob("*.toml")):
        try:
            loaded.append(model.model_validate({**tomllib.loads(path.read_text(encoding="utf-8")), "id": path.stem}))
        except (tomllib.TOMLDecodeError, ValidationError) as error:
            message = f"{path}: {error}"
            raise ContentError(message) from error
    if not loaded:
        message = f"{directory}: no .toml files found"
        raise ContentError(message)
    return loaded


def _load_snippet(directory: Path, package: PackageSpec) -> Snippet:
    """Read a package's snippet and its expected output."""
    code_path = directory / f"{package.id}{SNIPPET_SUFFIXES[package.snippet.language]}"
    output_path = directory / f"{package.id}.out"
    is_example = package.snippet.runtime.kind == "example"
    if is_example and output_path.exists():
        message = f"{package.id}: an example was not run, so it cannot have output"
        raise ContentError(message)
    try:
        code = code_path.read_text(encoding="utf-8")
        output = None if is_example else output_path.read_text(encoding="utf-8").rstrip("\n")
    except FileNotFoundError as error:
        message = f"{package.id}: missing snippet file {error.filename}"
        raise ContentError(message) from error
    figure = package.snippet.figure
    if figure and not (directory / figure.file).is_file():
        message = f"{package.id}: missing figure {figure.file}"
        raise ContentError(message)
    return Snippet(
        language=package.snippet.language,
        runtime=package.snippet.runtime,
        code=code.rstrip("\n"),
        output=output,
        figure=figure,
    )


def _find_job_problems(categories: list[Category], packages: dict[str, PackageSpec]) -> Iterator[str]:
    """Yield a message for every broken reference, duplicate, unused package or review in the future."""
    jobs = [job for category in categories for job in category.jobs]
    for job_id, count in Counter(job.id for job in jobs).items():
        if count > 1:
            yield f"job '{job_id}' is defined {count} times"

    used: set[str] = set()
    # One day of slack, because the author may be ahead of UTC.
    latest = datetime.now(UTC).date() + timedelta(days=1)
    for job in jobs:
        if job.reviewed > latest:
            yield f"job '{job.id}' was reviewed in the future, on {job.reviewed}"
        references = [item.package for item in (*job.picks, *job.alternatives)]
        used.update(references)
        for package_id, count in Counter(references).items():
            if package_id not in packages:
                yield f"job '{job.id}' refers to unknown package '{package_id}'"
            if count > 1:
                yield f"job '{job.id}' lists package '{package_id}' {count} times"
    for package_id in sorted(packages.keys() - used):
        yield f"package '{package_id}' is not used by any job"


def _find_companion_problems(packages: dict[str, PackageSpec]) -> Iterator[str]:
    """Yield a message for every companion that is unknown or the package itself."""
    for package in packages.values():
        for other in package.works_with:
            if other not in packages or other == package.id:
                yield f"package '{package.id}' cannot work with '{other}'"


def _find_known_problems(
    categories: list[Category], packages: dict[str, PackageSpec], known: tuple[KnownPackage, ...]
) -> Iterator[str]:
    """Yield a message for every known package that has its own page or is compared with something else than a pick."""
    picks = {job.id: {pick.package for pick in job.picks} for category in categories for job in category.jobs}
    for item in known:
        if item.id in packages:
            yield f"known package '{item.id}' is already in the catalog"
        if item.job not in picks:
            yield f"known package '{item.id}' refers to unknown job '{item.job}'"
        elif item.pick not in picks[item.job]:
            yield f"known package '{item.id}' names '{item.pick}', which is not a pick of job '{item.job}'"


def _find_stack_problems(packages: dict[str, PackageSpec], stacks: list[Stack]) -> Iterator[str]:
    """Yield a message for every stack package that is unknown, repeated or cannot be installed with uv."""
    for stack in stacks:
        for package_id, count in Counter(item.package for item in stack.packages).items():
            if count > 1:
                yield f"stack '{stack.id}' lists package '{package_id}' {count} times"
            package = packages.get(package_id)
            if package is None:
                yield f"stack '{stack.id}' refers to unknown package '{package_id}'"
            elif not package.pypi or package.install.script:
                yield f"stack '{stack.id}' lists '{package_id}', which uv does not install"
