"""Collect releases and licenses from PyPI, and stars from GitHub."""

from __future__ import annotations

from collections.abc import Iterable
from dataclasses import dataclass
from datetime import UTC, datetime
from pathlib import Path

import httpx
from pydantic import BaseModel, ValidationError

from sota_python.models import Metadata, PackageSpec, Snapshot

USER_AGENT = "state-of-the-art-python"

CLEAR_LICENSES = frozenset({"0BSD", "Apache-2.0", "BSD-2-Clause", "BSD-3-Clause", "ISC", "MIT", "MPL-2.0"})
"""SPDX identifiers accepted from PyPI's free-text field, which may also hold vague names or whole license texts."""


class _PyPIInfo(BaseModel):
    """The part of PyPI's ``info`` object that is used."""

    version: str
    requires_python: str | None = None
    license_expression: str | None = None
    license: str | None = None
    classifiers: tuple[str, ...] = ()


class _PyPIFile(BaseModel):
    """One uploaded file of a release."""

    upload_time_iso_8601: datetime


class _PyPIProject(BaseModel):
    """Response of PyPI's JSON API."""

    info: _PyPIInfo
    urls: list[_PyPIFile]


class _GitHubLicense(BaseModel):
    """The license GitHub recognized in the repository."""

    spdx_id: str | None = None


class _GitHubRepo(BaseModel):
    """Response of GitHub's repository API."""

    stargazers_count: int
    archived: bool = False
    license: _GitHubLicense | None = None


class _GitHubRelease(BaseModel):
    """Response of GitHub's latest release API."""

    tag_name: str
    published_at: datetime


@dataclass(frozen=True)
class _Release:
    """The latest version, wherever it was published."""

    version: str
    released_at: datetime
    requires_python: str | None = None
    license: str | None = None
    is_inactive: bool = False


class MetadataError(Exception):
    """Raised when a package's metadata cannot be collected."""


@dataclass(frozen=True)
class RefreshResult:
    """Outcome of a refresh.

    Attributes:
        snapshot: New numbers, with old ones kept where fetching failed.
        failures: Error messages by package slug.
    """

    snapshot: Snapshot
    failures: dict[str, str]


def create_client(github_token: str | None = None) -> httpx.Client:
    """Create the HTTP client used for all requests.

    Args:
        github_token: Optional token that raises GitHub's rate limit. It is only sent to GitHub.

    Returns:
        A client that retries failed connections and only sends the token to GitHub.
    """

    def authorize(request: httpx.Request) -> None:
        if github_token and request.url.host == "api.github.com":
            request.headers["Authorization"] = f"Bearer {github_token}"

    return httpx.Client(
        headers={"User-Agent": USER_AGENT},
        timeout=20,
        follow_redirects=True,
        transport=httpx.HTTPTransport(retries=3),
        event_hooks={"request": [authorize]},
    )


def fetch_metadata(client: httpx.Client, package: PackageSpec, now: datetime) -> Metadata:
    """Fetch the current numbers for one package.

    Args:
        client: HTTP client.
        package: Package to look up.
        now: Timestamp to record.

    Returns:
        The package's metadata.

    Raises:
        MetadataError: If a request fails or a response has an unexpected shape.
    """
    try:
        release = _fetch_pypi(client, package.pypi) if package.pypi else _fetch_github(client, package)
        repository = _fetch_repository(client, package.github) if package.github else None
    except (httpx.HTTPError, ValidationError) as error:
        raise MetadataError(str(error)) from error
    status = "archived" if repository and repository.archived else "inactive" if release.is_inactive else None
    return Metadata(
        version=release.version,
        released_at=release.released_at,
        requires_python=release.requires_python,
        stars=repository.stargazers_count if repository else None,
        # GitHub describes the whole repository, which may differ from the published package.
        license=release.license if package.pypi else _read_github_license(repository),
        status=status,
        fetched_at=now,
    )


def _fetch_repository(client: httpx.Client, repository: str) -> _GitHubRepo:
    """Look up a repository on GitHub."""
    response = client.get(f"https://api.github.com/repos/{repository}").raise_for_status()
    return _GitHubRepo.model_validate_json(response.content)


def _read_github_license(repository: _GitHubRepo | None) -> str | None:
    """Return the license GitHub recognized. It answers ``NOASSERTION`` if it did not recognize the text."""
    found = repository.license.spdx_id if repository and repository.license else None
    return None if found == "NOASSERTION" else found


def _read_pypi_license(info: _PyPIInfo) -> str | None:
    """Return the license a project declares on PyPI, or ``None`` rather than a guess.

    Other classifiers than MIT's do not name one exact license: "BSD License" covers several.
    """
    if info.license_expression:
        return info.license_expression
    if info.license in CLEAR_LICENSES:
        return info.license
    classifiers = [item for item in info.classifiers if item.startswith("License ::")]
    return "MIT" if classifiers == ["License :: OSI Approved :: MIT License"] else None


def _fetch_pypi(client: httpx.Client, name: str) -> _Release:
    """Find the latest release on PyPI."""
    response = client.get(f"https://pypi.org/pypi/{name}/json").raise_for_status()
    project = _PyPIProject.model_validate_json(response.content)
    if not project.urls:
        message = f"{name} {project.info.version} has no uploaded files"
        raise MetadataError(message)
    return _Release(
        version=project.info.version,
        released_at=min(file.upload_time_iso_8601 for file in project.urls),
        requires_python=project.info.requires_python or None,
        license=_read_pypi_license(project.info),
        is_inactive="Development Status :: 7 - Inactive" in project.info.classifiers,
    )


def _fetch_github(client: httpx.Client, package: PackageSpec) -> _Release:
    """Find the latest release on GitHub, for packages that are not on PyPI."""
    response = client.get(f"https://api.github.com/repos/{package.github}/releases/latest").raise_for_status()
    release = _GitHubRelease.model_validate_json(response.content)
    return _Release(version=release.tag_name.removeprefix("v"), released_at=release.published_at)


def refresh(
    client: httpx.Client, packages: Iterable[PackageSpec], previous: Snapshot, now: datetime | None = None
) -> RefreshResult:
    """Refresh every package and keep the last good numbers for those that fail.

    The standard library is skipped, because it has no releases or stars of its own.

    Args:
        client: HTTP client.
        packages: Packages to refresh.
        previous: The last known metadata.
        now: Timestamp to record, the current time by default.

    Returns:
        The new snapshot and any failures.
    """
    timestamp = now or datetime.now(UTC).replace(microsecond=0)
    current: dict[str, Metadata] = {}
    failures: dict[str, str] = {}
    for package in sorted(packages, key=lambda item: item.id):
        if package.stdlib:
            continue
        try:
            current[package.id] = fetch_metadata(client, package, timestamp)
        except MetadataError as error:
            failures[package.id] = str(error)
            if package.id in previous.packages:
                current[package.id] = previous.packages[package.id]
    return RefreshResult(snapshot=Snapshot(packages=current), failures=failures)


def read_snapshot(path: Path) -> Snapshot:
    """Read the stored snapshot, or return an empty one if there is none yet."""
    if not path.exists():
        return Snapshot()
    return Snapshot.model_validate_json(path.read_text(encoding="utf-8"))


def write_snapshot(path: Path, snapshot: Snapshot) -> None:
    """Write the snapshot as stable, readable JSON."""
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(snapshot.model_dump_json(indent=2) + "\n", encoding="utf-8")
