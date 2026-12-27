"""Typed models for the curated content, the fetched metadata and the exported catalog."""

from __future__ import annotations

from datetime import datetime
from typing import Annotated, Literal, Self

from pydantic import BaseModel, ConfigDict, Field, HttpUrl, model_validator

Slug = Annotated[str, Field(pattern=r"^[a-z0-9]+(?:-[a-z0-9]+)*$")]
"""Lower-case identifier that is safe in file names and URLs."""

Repo = Annotated[str, Field(pattern=r"^[\w.-]+/[\w.-]+$")]
"""GitHub repository written as ``owner/name``."""


class StrictModel(BaseModel):
    """Immutable base model that rejects unknown keys, so typos in content files fail loudly."""

    model_config = ConfigDict(extra="forbid", frozen=True, json_schema_serialization_defaults_required=True)


class Alternative(StrictModel):
    """A package worth using instead of the pick in a specific situation.

    Attributes:
        package: Slug of the alternative package.
        when: The situation in which it is the better choice.
    """

    package: Slug
    when: str = Field(min_length=1)


class Job(StrictModel):
    """One concrete task, and the package or packages that do it best.

    Attributes:
        id: Slug that is unique across all categories.
        title: The task, phrased as something a reader wants to do.
        picks: One pick, or two when there is no clear winner.
        reason: Why the pick wins, or the question that decides between two picks.
        alternatives: Other packages and when to prefer them.
    """

    id: Slug
    title: str = Field(min_length=1)
    picks: tuple[Slug, ...] = Field(min_length=1, max_length=2)
    reason: str = Field(min_length=1)
    alternatives: tuple[Alternative, ...] = ()


class Category(StrictModel):
    """A group of related jobs.

    Attributes:
        id: Slug taken from the file name.
        title: Display name.
        description: One sentence that introduces the category.
        order: Position on the home page, lowest first.
        jobs: The jobs in the category.
    """

    id: Slug
    title: str = Field(min_length=1)
    description: str = Field(min_length=1)
    order: int = Field(ge=0)
    jobs: tuple[Job, ...] = Field(min_length=1)


class BrowserRuntime(StrictModel):
    """A snippet that runs in the browser with Pyodide.

    Attributes:
        kind: Discriminator, always ``browser``.
        requirements: Packages to install before the snippet runs, none for the standard library.
    """

    kind: Literal["browser"]
    requirements: tuple[str, ...] = ()


class RecordedRuntime(StrictModel):
    """A snippet that cannot run in the browser and shows recorded output instead.

    Attributes:
        kind: Discriminator, always ``recorded``.
        reason: Why it cannot run in the browser.
    """

    kind: Literal["recorded"]
    reason: str = Field(min_length=1)


class ExampleRuntime(StrictModel):
    """A snippet that only shows usage. It was not run, so it has no output.

    Attributes:
        kind: Discriminator, always ``example``.
        reason: Why it was not run.
    """

    kind: Literal["example"]
    reason: str = Field(min_length=1)


Runtime = Annotated[BrowserRuntime | RecordedRuntime | ExampleRuntime, Field(discriminator="kind")]


class SnippetSpec(StrictModel):
    """How a package's snippet is written and run.

    Attributes:
        language: Syntax used for highlighting.
        runtime: Where the snippet runs.
    """

    language: Literal["python", "shell"] = "python"
    runtime: Runtime


class PackageSpec(StrictModel):
    """A curated package, as written in ``content/packages``.

    Attributes:
        id: Slug taken from the file name.
        name: Display name.
        summary: One sentence about what the package does.
        pypi: Project name on PyPI, omitted if the package is distributed elsewhere.
        github: Repository on GitHub, omitted if it is developed elsewhere.
        docs: Link to the documentation.
        stdlib: Whether the package ships with Python.
        rust: Whether its core is written in Rust.
        works_with: Slugs of packages it combines well with. One direction is enough.
        snippet: How the snippet runs.
    """

    id: Slug
    name: str = Field(min_length=1)
    summary: str = Field(min_length=1)
    pypi: str | None = Field(default=None, pattern=r"^[A-Za-z0-9](?:[A-Za-z0-9._-]*[A-Za-z0-9])?$")
    github: Repo | None = None
    docs: HttpUrl
    stdlib: bool = False
    rust: bool = False
    works_with: tuple[Slug, ...] = ()
    snippet: SnippetSpec

    @model_validator(mode="after")
    def _check_sources(self) -> Self:
        """Require a place to find releases, except for the standard library, which has none of its own."""
        if self.stdlib and (self.pypi or self.github):
            message = "a standard library package has no pypi or github entry"
            raise ValueError(message)
        if not self.stdlib and not (self.pypi or self.github):
            message = "pypi or github is required unless stdlib is true"
            raise ValueError(message)
        return self


class Metadata(StrictModel):
    """Public numbers for one package.

    Attributes:
        version: Latest version on PyPI, or on GitHub if the package is not on PyPI.
        released_at: When that version was published.
        requires_python: Supported Python versions, if declared.
        stars: GitHub stars, if the package is developed there.
        fetched_at: When these numbers were collected.
    """

    version: str
    released_at: datetime
    requires_python: str | None
    stars: int | None = Field(ge=0)
    fetched_at: datetime


class Snapshot(StrictModel):
    """The last known metadata of every package, keyed by package slug."""

    packages: dict[Slug, Metadata] = Field(default_factory=dict)


class Snippet(StrictModel):
    """A snippet as shown on the website.

    Attributes:
        language: Syntax used for highlighting.
        runtime: Where the snippet runs.
        code: Source code.
        output: Expected output, or ``None`` if the snippet was not run.
    """

    language: Literal["python", "shell"]
    runtime: Runtime
    code: str
    output: str | None


class CatalogPackage(StrictModel):
    """A package with its snippet and metadata, ready for the website.

    Attributes:
        id: Package slug.
        name: Display name.
        summary: One sentence about what the package does.
        pypi_url: Link to PyPI, if the package is there.
        github_url: Link to GitHub, if the package is developed there.
        docs_url: Link to the documentation.
        stdlib: Whether the package ships with Python.
        rust: Whether its core is written in Rust.
        works_with: Slugs of packages it combines well with, in both directions.
        snippet: The snippet and its expected output.
        metadata: Public numbers, or ``None`` if they were never fetched.
    """

    id: Slug
    name: str
    summary: str
    pypi_url: str | None
    github_url: str | None
    docs_url: str
    stdlib: bool
    rust: bool
    works_with: tuple[Slug, ...]
    snippet: Snippet
    metadata: Metadata | None


class Catalog(StrictModel):
    """Everything the website needs, in one document."""

    categories: tuple[Category, ...]
    packages: tuple[CatalogPackage, ...]
