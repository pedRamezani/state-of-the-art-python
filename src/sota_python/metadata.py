"""Collect release dates from PyPI and stars from GitHub."""

from __future__ import annotations

from collections.abc import Iterable
from dataclasses import dataclass
from datetime import UTC, datetime
from pathlib import Path

import httpx
from pydantic import BaseModel, ValidationError

from sota_python.models import Metadata, PackageSpec, Snapshot

USER_AGENT = "state-of-the-art-python"


class _PyPIInfo(BaseModel):
    """The part of PyPI's ``info`` object that is used."""

    version: str
    requires_python: str | None = None


class _PyPIFile(BaseModel):
    """One uploaded file of a release."""

    upload_time_iso_8601: datetime


class _PyPIProject(BaseModel):
    """Response of PyPI's JSON API."""

    info: _PyPIInfo
    urls: list[_PyPIFile]


class _GitHubRepo(BaseModel):
    """Response of GitHub's repository API."""

    stargazers_count: int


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
        stars = _fetch_stars(client, package.github) if package.github else None
    except (httpx.HTTPError, ValidationError) as error:
        raise MetadataError(str(error)) from error
    return Metadata(
        version=release.version,
        released_at=release.released_at,
        requires_python=release.requires_python,
        stars=stars,
        fetched_at=now,
    )


def _fetch_stars(client: httpx.Client, repository: str) -> int:
    """Count a repository's stars."""
    response = client.get(f"https://api.github.com/repos/{repository}").raise_for_status()
    return _GitHubRepo.model_validate_json(response.content).stargazers_count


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
