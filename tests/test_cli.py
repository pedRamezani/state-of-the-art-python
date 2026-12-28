"""Tests for the command line interface."""

from __future__ import annotations

import json
from datetime import UTC, datetime
from pathlib import Path

import httpx
import pytest

from sota_python import cli
from sota_python.content import load_content
from sota_python.export import build_catalog
from sota_python.models import Metadata, Snapshot


def test_check_succeeds(content_root: Path) -> None:
    """Valid content passes."""
    assert cli.main(["--content", str(content_root), "check"]) == 0


def test_check_reports_failing_snippet(content_root: Path, capsys: pytest.CaptureFixture[str]) -> None:
    """The failing package is named."""
    (content_root / "snippets/alpha.out").write_text("bye\n", encoding="utf-8")
    assert cli.main(["--content", str(content_root), "check"]) == 1
    assert "alpha: unexpected output" in capsys.readouterr().err


def test_check_lists_old_reviews(content_root: Path, capsys: pytest.CaptureFixture[str]) -> None:
    """An old review is a reminder, not a failure."""
    path = content_root / "categories/tables.toml"
    path.write_text(path.read_text(encoding="utf-8").replace("2026-12-27", "2020-01-01"), encoding="utf-8")
    assert cli.main(["--content", str(content_root), "check"]) == 0
    assert "transform: last reviewed on 2020-01-01" in capsys.readouterr().err


def test_invalid_content_fails(tmp_path: Path, capsys: pytest.CaptureFixture[str]) -> None:
    """Content errors are printed without a traceback."""
    assert cli.main(["--content", str(tmp_path), "check"]) == 1
    assert "no .toml files found" in capsys.readouterr().err


def test_export_writes_catalog_and_schema(content_root: Path, tmp_path: Path) -> None:
    """The website gets its data and the matching schema."""
    output = tmp_path / "out"
    snapshot = tmp_path / "none.json"
    arguments = ["--content", str(content_root), "--snapshot", str(snapshot), "export", "--output", str(output)]
    assert cli.main(arguments) == 0
    catalog = json.loads((output / "catalog.json").read_text(encoding="utf-8"))
    assert [package["id"] for package in catalog["packages"]] == ["alpha", "beta", "gamma"]
    alpha, beta, gamma = catalog["packages"]
    assert alpha["metadata"] is None
    assert alpha["built_with"] == ["Rust"]
    assert alpha["snippet"]["figure"] == {"file": "alpha.svg", "alt": "A line."}
    assert (output / "figures/alpha.svg").exists()
    assert [item["command"] for item in alpha["install"]] == ["uv add alpha", "pip install alpha"]
    assert beta["install"][0]["command"] == "uv add --dev 'beta[all]'\nuv run beta setup"
    assert (alpha["install_note"], beta["install_note"]) == (None, "On macOS, also run: brew install shell")
    assert gamma["install"] == []
    assert (alpha["works_with"], beta["works_with"]) == (["beta"], ["alpha"])
    assert (gamma["pypi_url"], gamma["github_url"], gamma["snippet"]["output"]) == (None, None, None)
    (stack,) = catalog["stacks"]
    assert [(group["kind"], group["command"]) for group in stack["groups"]] == [
        ("dependency", "uv add alpha"),
        ("dev", "uv add --dev 'beta[all]'\nuv run beta setup"),
    ]
    assert stack["groups"][0]["packages"] == [{"package": "alpha", "purpose": "Reads the tables."}]
    assert json.loads((output / "catalog.schema.json").read_text(encoding="utf-8"))["title"] == "Catalog"


@pytest.mark.parametrize(
    ("windows", "labels"),
    [("", ["Installer", "pip"]), ('script_windows = "fetch alpha"\n', ["macOS and Linux", "Windows", "pip"])],
)
def test_export_prefers_a_packages_own_installer(
    windows: str, labels: list[str], content_root: Path, tmp_path: Path
) -> None:
    """An installer script replaces uv as the recommended way."""
    path = content_root / "packages/alpha.toml"
    text = path.read_text(encoding="utf-8")
    install = f'[install]\nscript = "get alpha"\n{windows}\n[snippet.runtime]'
    path.write_text(text.replace("[snippet.runtime]", install), "utf-8")
    stack = content_root / "stacks/table-app.toml"
    stack.write_text(stack.read_text(encoding="utf-8").rpartition("[[packages]]")[0], encoding="utf-8")
    assert cli.main(["--content", str(content_root), "export", "--output", str(tmp_path / "out")]) == 0
    catalog = json.loads((tmp_path / "out/catalog.json").read_text(encoding="utf-8"))
    assert [item["label"] for item in catalog["packages"][0]["install"]] == labels


@pytest.mark.parametrize(
    ("reviewed", "declared", "expected"),
    [
        ("", None, {"name": None, "note": None, "url": None}),
        ("", "MIT", {"name": "MIT", "note": None, "url": None}),
        ('note = "Except weights."', "MIT", {"name": "MIT", "note": "Except weights.", "url": "https://example.com/l"}),
        ('name = "BSD-2-Clause"', "MIT", {"name": "BSD-2-Clause", "note": None, "url": "https://example.com/l"}),
    ],
)
def test_export_combines_declared_and_reviewed_license(
    reviewed: str, declared: str | None, expected: dict[str, str | None], content_root: Path, tmp_path: Path
) -> None:
    """A reviewed name wins, and a note adds to the declared name."""
    if reviewed:
        path = content_root / "packages/alpha.toml"
        table = f'[license]\n{reviewed}\nurl = "https://example.com/l"\n\n[snippet.runtime]'
        path.write_text(path.read_text(encoding="utf-8").replace("[snippet.runtime]", table), encoding="utf-8")
    now = datetime(2026, 12, 27, tzinfo=UTC)
    metadata = Metadata(
        version="1", released_at=now, requires_python=None, stars=None, license=declared, fetched_at=now
    )
    catalog = build_catalog(load_content(content_root), Snapshot(packages={"alpha": metadata}))
    alpha, _, gamma = catalog.packages
    assert alpha.license
    assert alpha.license.model_dump() == expected
    assert gamma.license is None


def test_refresh_asks_for_unclear_licenses(
    content_root: Path, tmp_path: Path, monkeypatch: pytest.MonkeyPatch, capsys: pytest.CaptureFixture[str]
) -> None:
    """A missing license is reported unless somebody looked it up."""
    path = content_root / "packages/beta.toml"
    table = '[license]\nname = "MIT"\nurl = "https://example.com/l"\n\n[install]'
    path.write_text(path.read_text(encoding="utf-8").replace("[install]", table), encoding="utf-8")
    answer = {
        "stargazers_count": 1,
        "info": {"version": "1.0"},
        "urls": [{"upload_time_iso_8601": "2026-11-01T00:00:00Z"}],
    }

    def online_client(_token: str | None) -> httpx.Client:
        return httpx.Client(transport=httpx.MockTransport(lambda _request: httpx.Response(200, json=answer)))

    monkeypatch.setattr(cli, "create_client", online_client)
    assert cli.main(["--content", str(content_root), "--snapshot", str(tmp_path / "m.json"), "refresh"]) == 0
    message = capsys.readouterr().err
    assert "alpha: PyPI does not state a clear license" in message
    assert "beta" not in message


def test_refresh_fails_when_everything_fails(
    content_root: Path, tmp_path: Path, monkeypatch: pytest.MonkeyPatch, capsys: pytest.CaptureFixture[str]
) -> None:
    """A total outage is an error, so the scheduled job turns red."""

    def offline_client(_token: str | None) -> httpx.Client:
        return httpx.Client(transport=httpx.MockTransport(lambda _request: httpx.Response(500)))

    monkeypatch.setattr(cli, "create_client", offline_client)
    snapshot = tmp_path / "metadata.json"
    assert cli.main(["--content", str(content_root), "--snapshot", str(snapshot), "refresh"]) == 1
    assert "kept the last known numbers" in capsys.readouterr().err
    assert snapshot.exists()
