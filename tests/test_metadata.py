"""Tests for collecting metadata, without network access."""

from __future__ import annotations

from collections.abc import Callable
from datetime import UTC, datetime
from pathlib import Path

import httpx
import pytest

from sota_python.content import load_content
from sota_python.metadata import create_client, read_snapshot, refresh, write_snapshot
from sota_python.models import Metadata, Snapshot

NOW = datetime(2026, 12, 27, tzinfo=UTC)
OLD = Metadata(
    version="0.1", released_at=datetime(2020, 1, 1, tzinfo=UTC), requires_python=None, stars=1, fetched_at=NOW
)


def respond(request: httpx.Request) -> httpx.Response:
    """Answer like PyPI and GitHub would."""
    if request.url.host == "api.github.com":
        return httpx.Response(200, json={"stargazers_count": 42})
    files = [{"upload_time_iso_8601": f"2026-11-0{day}T00:00:00Z"} for day in (2, 1)]
    return httpx.Response(200, json={"info": {"version": "1.2.3", "requires_python": ">=3.11"}, "urls": files})


def client_for(handler: Callable[[httpx.Request], httpx.Response]) -> httpx.Client:
    """Create a client that never touches the network."""
    return httpx.Client(transport=httpx.MockTransport(handler))


def test_refresh_collects_numbers(content_root: Path) -> None:
    """The first upload of the latest version is the release date."""
    packages = load_content(content_root).packages.values()
    result = refresh(client_for(respond), packages, Snapshot(), NOW)
    assert not result.failures
    assert result.snapshot.packages["alpha"] == Metadata(
        version="1.2.3",
        released_at=datetime(2026, 11, 1, tzinfo=UTC),
        requires_python=">=3.11",
        stars=42,
        fetched_at=NOW,
    )


def test_refresh_uses_github_releases_without_pypi(content_root: Path) -> None:
    """A package that is not on PyPI gets its version from GitHub, and the standard library is skipped."""
    path = content_root / "packages/beta.toml"
    path.write_text(path.read_text(encoding="utf-8").replace('pypi = "beta"\n', ""), encoding="utf-8")

    def handler(request: httpx.Request) -> httpx.Response:
        assert "beta" not in request.url.path or request.url.host == "api.github.com"
        if request.url.path.endswith("/releases/latest"):
            return httpx.Response(200, json={"tag_name": "v2.0", "published_at": "2026-10-01T00:00:00Z"})
        return respond(request)

    result = refresh(client_for(handler), load_content(content_root).packages.values(), Snapshot(), NOW)
    assert set(result.snapshot.packages) == {"alpha", "beta"}
    assert result.snapshot.packages["beta"].version == "2.0"
    assert result.snapshot.packages["beta"].stars == 42


def test_refresh_leaves_stars_out_without_github(content_root: Path) -> None:
    """A package that is developed elsewhere still has a release date."""
    path = content_root / "packages/beta.toml"
    path.write_text(path.read_text(encoding="utf-8").replace('github = "example/beta"\n', ""), encoding="utf-8")
    result = refresh(client_for(respond), load_content(content_root).packages.values(), Snapshot(), NOW)
    assert result.snapshot.packages["beta"].version == "1.2.3"
    assert result.snapshot.packages["beta"].stars is None


def test_refresh_keeps_last_good_numbers(content_root: Path) -> None:
    """A failing package keeps its old numbers and does not affect the others."""

    def fail_alpha(request: httpx.Request) -> httpx.Response:
        return httpx.Response(503) if "alpha" in request.url.path else respond(request)

    packages = load_content(content_root).packages.values()
    result = refresh(client_for(fail_alpha), packages, Snapshot(packages={"alpha": OLD}), NOW)
    assert set(result.failures) == {"alpha"}
    assert result.snapshot.packages["alpha"] == OLD
    assert result.snapshot.packages["beta"].stars == 42


@pytest.mark.parametrize(
    "payload", [{"unexpected": True}, {"info": {"version": "1.0"}, "urls": []}], ids=["wrong shape", "no files"]
)
def test_refresh_reports_unusable_responses(content_root: Path, payload: dict[str, object]) -> None:
    """Unusable answers are failures, and unknown packages stay absent."""

    def handler(request: httpx.Request) -> httpx.Response:
        return httpx.Response(200, json=payload) if request.url.host == "pypi.org" else respond(request)

    result = refresh(client_for(handler), load_content(content_root).packages.values(), Snapshot())
    assert set(result.failures) == {"alpha", "beta"}
    assert not result.snapshot.packages


@pytest.mark.parametrize(
    ("url", "expected"), [("https://api.github.com/x", "Bearer secret"), ("https://pypi.org/x", None)]
)
def test_token_is_only_sent_to_github(url: str, expected: str | None) -> None:
    """The token never reaches another host."""
    with create_client("secret") as client:
        request = client.build_request("GET", url)
        for hook in client.event_hooks["request"]:
            hook(request)
    assert request.headers.get("Authorization") == expected


def test_snapshot_round_trip(tmp_path: Path) -> None:
    """A written snapshot reads back unchanged, and a missing one is empty."""
    path = tmp_path / "data/metadata.json"
    assert read_snapshot(path) == Snapshot()
    write_snapshot(path, Snapshot(packages={"alpha": OLD}))
    assert read_snapshot(path).packages == {"alpha": OLD}
