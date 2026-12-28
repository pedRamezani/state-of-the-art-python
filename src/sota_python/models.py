"""Typed models for the curated content, the fetched metadata and the exported catalog."""

from __future__ import annotations

from datetime import date, datetime
from typing import Annotated, Literal, Self

from pydantic import BaseModel, ConfigDict, Field, HttpUrl, field_validator, model_validator

Slug = Annotated[str, Field(pattern=r"^[a-z0-9]+(?:-[a-z0-9]+)*$")]
"""Lower-case identifier that is safe in file names and URLs."""

Repo = Annotated[str, Field(pattern=r"^[\w.-]+/[\w.-]+$")]
"""GitHub repository written as ``owner/name``."""


class StrictModel(BaseModel):
    """Immutable base model that rejects unknown keys, so typos in content files fail loudly."""

    model_config = ConfigDict(extra="forbid", frozen=True, json_schema_serialization_defaults_required=True)


class Pick(StrictModel):
    """A package that does a job best.

    Attributes:
        package: Slug of the package.
        when: The situation in which it beats the other pick, or ``None`` if it is the only one.
    """

    package: Slug
    when: str | None = Field(default=None, min_length=1)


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
        picks: One pick, written as its slug, or two with a condition each when there is no clear winner.
        reason: Why the pick wins, or how two picks differ.
        reviewed: When somebody last checked that the picks, the reason and the alternatives still hold.
        alternatives: Other packages and when to prefer them.
        keywords: Words readers may search for that the other texts do not contain. They are not shown.
    """

    id: Slug
    title: str = Field(min_length=1)
    picks: tuple[Pick, ...] = Field(min_length=1, max_length=2)
    reason: str = Field(min_length=1)
    reviewed: date
    alternatives: tuple[Alternative, ...] = ()
    keywords: tuple[Annotated[str, Field(min_length=1)], ...] = ()

    @field_validator("picks", mode="before")
    @classmethod
    def _expand_picks(cls, picks: object) -> object:
        """Accept a bare slug for a pick without a condition."""
        if not isinstance(picks, list):
            return picks
        return [{"package": pick} if isinstance(pick, str) else pick for pick in picks]

    @model_validator(mode="after")
    def _check_conditions(self) -> Self:
        """Require a condition for each of two picks, and none for a single one."""
        if any((pick.when is None) == (len(self.picks) > 1) for pick in self.picks):
            message = "each of two picks needs a 'when', and a single pick has none"
            raise ValueError(message)
        return self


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


class Figure(StrictModel):
    """An image that a snippet produced, stored next to the snippet.

    Attributes:
        file: File name in ``content/snippets``.
        alt: What the image shows, for readers who cannot see it.
    """

    file: str = Field(pattern=r"^[a-z0-9-]+\.(?:png|svg)$")
    alt: str = Field(min_length=1)


class SnippetSpec(StrictModel):
    """How a package's snippet is written and run.

    Attributes:
        language: Syntax used for highlighting.
        runtime: Where the snippet runs.
        figure: Image to show with the output.
    """

    language: Literal["python", "shell"] = "python"
    runtime: Runtime
    figure: Figure | None = None

    @model_validator(mode="after")
    def _check_figure(self) -> Self:
        """Reject images for examples, because an example was not run."""
        if self.figure and self.runtime.kind == "example":
            message = "an example was not run, so it cannot have a figure"
            raise ValueError(message)
        return self


InstallKind = Literal["dependency", "dev", "tool"]
"""Whether a project needs a package to run, only while developing, or not at all."""


class InstallSpec(StrictModel):
    """How a package is installed, when it differs from a plain dependency.

    Attributes:
        kind: ``dev`` for packages only needed while developing, ``tool`` for programs used across projects.
        requirement: What to install, the PyPI name by default. May list extras and several packages.
        script: Installer command for packages with their own installer. For macOS and Linux if there is a Windows one.
        script_windows: Installer command for Windows, if it differs.
        then: Command to run after installing, such as downloading a browser.
        note: What else one system needs, such as a system library on macOS.
    """

    kind: InstallKind = "dependency"
    requirement: str | None = Field(default=None, min_length=1)
    script: str | None = Field(default=None, min_length=1)
    script_windows: str | None = Field(default=None, min_length=1)
    then: str | None = Field(default=None, min_length=1)
    note: str | None = Field(default=None, min_length=1)


class LicenseSpec(StrictModel):
    """What a reviewer found out about a license that PyPI does not say.

    Attributes:
        name: SPDX identifier, or a short name if there is none. Omitted if PyPI states it clearly.
        note: Terms that the name does not cover, such as those of model weights.
        url: Where the reviewer read it.
    """

    name: str | None = Field(default=None, min_length=1)
    note: str | None = Field(default=None, min_length=1)
    url: HttpUrl

    @model_validator(mode="after")
    def _check_content(self) -> Self:
        """Require something besides the source."""
        if not (self.name or self.note):
            message = "a license needs a name or a note"
            raise ValueError(message)
        return self


class License(StrictModel):
    """The license of a package as shown on the website.

    Attributes:
        name: SPDX expression or short name, or ``None`` if no source states it clearly.
        note: Terms that the name does not cover.
        url: Source of the reviewed name or note.
    """

    name: str | None
    note: str | None
    url: str | None


class InstallCommand(StrictModel):
    """One way to install a package.

    Attributes:
        label: Name of the installer.
        command: Command to paste into a terminal, possibly several lines.
    """

    label: str
    command: str


Language = Literal["C", "C++", "Cython", "JavaScript", "Rust", "Scala", "TypeScript"]
"""Languages that packages are built with, besides Python."""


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
        built_with: Languages besides Python that do the heavy lifting.
        install: How to install it.
        license: Reviewed license details, needed if PyPI is unclear or there are further terms.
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
    built_with: tuple[Language, ...] = ()
    install: InstallSpec = InstallSpec()
    license: LicenseSpec | None = None
    works_with: tuple[Slug, ...] = ()
    snippet: SnippetSpec

    @model_validator(mode="after")
    def _check_sources(self) -> Self:
        """Require a place to find releases, except for the standard library, which has none of its own."""
        if self.stdlib and (self.pypi or self.github or self.license):
            message = "a standard library package has no pypi, github or license entry"
            raise ValueError(message)
        if not self.stdlib and not (self.pypi or self.github):
            message = "pypi or github is required unless stdlib is true"
            raise ValueError(message)
        return self


class KnownPackage(StrictModel):
    """A well-known package without its own page, and how it compares with a pick.

    Attributes:
        id: Slug taken from the file name.
        name: Display name.
        aliases: Other names to find it by, such as the one on PyPI.
        job: Slug of the closest job.
        pick: Slug of the job's pick to compare it with.
        switch: When to switch to the pick.
        stay: When to keep using the package.
        note: Anything else the reader should know, such as that no job fits exactly.
    """

    id: Slug
    name: str = Field(min_length=1)
    aliases: tuple[Annotated[str, Field(min_length=1)], ...] = ()
    job: Slug
    pick: Slug
    switch: str = Field(min_length=1)
    stay: str = Field(min_length=1)
    note: str | None = Field(default=None, min_length=1)


class StackItem(StrictModel):
    """A package in a stack.

    Attributes:
        package: Slug of the package.
        purpose: What it is for in this kind of project.
    """

    package: Slug
    purpose: str = Field(min_length=1)


class Stack(StrictModel):
    """The packages that nearly every project of one kind needs, as written in ``content/stacks``.

    Attributes:
        id: Slug taken from the file name.
        title: The kind of project.
        description: One sentence about what the reader ends up with.
        order: Position in lists, lowest first.
        packages: The packages, the most important first.
    """

    id: Slug
    title: str = Field(min_length=1)
    description: str = Field(min_length=1)
    order: int = Field(ge=0)
    packages: tuple[StackItem, ...] = Field(min_length=1)


class Metadata(StrictModel):
    """Public numbers for one package.

    Attributes:
        version: Latest version on PyPI, or on GitHub if the package is not on PyPI.
        released_at: When that version was published.
        requires_python: Supported Python versions, if declared.
        stars: GitHub stars, if the package is developed there.
        license: License as declared by the project, or ``None`` if it is not clear.
        status: Set if the project has ended: its repository is archived, or it calls itself inactive on PyPI.
        fetched_at: When these numbers were collected.
    """

    version: str
    released_at: datetime
    requires_python: str | None
    stars: int | None = Field(ge=0)
    license: str | None = None
    status: Literal["archived", "inactive"] | None = None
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
        figure: Image the snippet produced.
    """

    language: Literal["python", "shell"]
    runtime: Runtime
    code: str
    output: str | None
    figure: Figure | None = None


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
        built_with: Languages besides Python that do the heavy lifting.
        install: Ways to install it, the recommended one first. Empty for the standard library.
        install_note: What else one system needs to install it.
        license: Its license, or ``None`` for the standard library.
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
    built_with: tuple[Language, ...]
    install: tuple[InstallCommand, ...]
    install_note: str | None
    license: License | None
    works_with: tuple[Slug, ...]
    snippet: Snippet
    metadata: Metadata | None


class StackGroup(StrictModel):
    """The packages of a stack that one command installs.

    Attributes:
        kind: How they are installed.
        packages: The packages and what they are for.
        command: Command to paste into a terminal, possibly several lines.
    """

    kind: InstallKind
    packages: tuple[StackItem, ...]
    command: str


class CatalogStack(StrictModel):
    """A stack with its commands, ready for the website.

    Attributes:
        id: Stack slug.
        title: The kind of project.
        description: One sentence about what the reader ends up with.
        groups: Its packages by the way they are installed.
    """

    id: Slug
    title: str
    description: str
    groups: tuple[StackGroup, ...]


class Catalog(StrictModel):
    """Everything the website needs, in one document."""

    categories: tuple[Category, ...]
    packages: tuple[CatalogPackage, ...]
    known: tuple[KnownPackage, ...]
    stacks: tuple[CatalogStack, ...]
