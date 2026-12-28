"""Tests for the command line interface."""

from __future__ import annotations

import json
from pathlib import Path

import httpx
import pytest

from sota_python import cli


def test_check_succeeds(content_root: Path) -> None:
    """Valid content passes."""
    assert cli.main(["--content", str(content_root), "check"]) == 0


def test_check_reports_failing_snippet(content_root: Path, capsys: pytest.CaptureFixture[str]) -> None:
    """The failing package is named."""
    (content_root / "snippets/alpha.out").write_text("bye\n", encoding="utf-8")
    assert cli.main(["--content", str(content_root), "check"]) == 1
    assert "alpha: unexpected output" in capsys.readouterr().err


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
    assert gamma["install"] == []
    assert (alpha["works_with"], beta["works_with"]) == (["beta"], ["alpha"])
    assert (gamma["pypi_url"], gamma["github_url"], gamma["snippet"]["output"]) == (None, None, None)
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
    assert cli.main(["--content", str(content_root), "export", "--output", str(tmp_path / "out")]) == 0
    catalog = json.loads((tmp_path / "out/catalog.json").read_text(encoding="utf-8"))
    assert [item["label"] for item in catalog["packages"][0]["install"]] == labels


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
