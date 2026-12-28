"""Tests for loading and validating content."""

from __future__ import annotations

import tomllib
from pathlib import Path

import pytest

from sota_python.content import ContentError, load_content
from sota_python.models import Category


def replace(path: Path, old: str, new: str) -> None:
    """Replace text in a file."""
    text = path.read_text(encoding="utf-8")
    assert old in text
    path.write_text(text.replace(old, new), encoding="utf-8")


def test_loads_valid_content(content_root: Path) -> None:
    """Ids come from file names and snippets are attached."""
    content = load_content(content_root)
    assert [category.id for category in content.categories] == ["tables"]
    assert set(content.packages) == {"alpha", "beta", "gamma"}
    assert content.snippets["alpha"].output == "hello"


def test_categories_are_sorted_by_order(content_root: Path) -> None:
    """The order field wins over the file name."""
    text = (content_root / "categories/tables.toml").read_text(encoding="utf-8")
    first = text.replace("order = 1", "order = 0").replace('id = "transform"', 'id = "first"')
    (content_root / "categories/zebra.toml").write_text(first, encoding="utf-8")
    assert [category.id for category in load_content(content_root).categories] == ["zebra", "tables"]


@pytest.mark.parametrize(
    ("file", "old", "new", "message"),
    [
        ("categories/tables.toml", '"beta"', '"delta"', "unknown package 'delta'"),
        ("categories/tables.toml", '"beta"', '"alpha"', "lists package 'alpha' 2 times"),
        ("categories/tables.toml", 'picks = ["alpha"]', 'picks = ["beta"]', "package 'alpha' is not used"),
        ("categories/tables.toml", "reviewed = 2026-12-27\n", "", r"jobs\.0\.reviewed\s+Field required"),
        ("categories/tables.toml", "2026-12-27", "2999-01-01", "'transform' was reviewed in the future, on 2999-01-01"),
        (
            "packages/alpha.toml",
            "[snippet.runtime]",
            '[license]\nurl = "https://a.b"\n[snippet.runtime]',
            "name or a note",
        ),
        ("packages/alpha.toml", "[snippet.runtime]", '[license]\nname = "MIT"\n[snippet.runtime]', r"license\.url"),
        ("categories/tables.toml", "order = 1", "ordr = 1", "ordr"),
        ("packages/alpha.toml", 'github = "example/alpha"', 'github = "alpha"', "github"),
        ("packages/alpha.toml", 'name = "Alpha"', "name = ", "alpha.toml"),
        ("packages/alpha.toml", 'pypi = "alpha"\ngithub = "example/alpha"', "", "pypi or github is required"),
        ("packages/alpha.toml", 'built_with = ["Rust"]', "stdlib = true", "has no pypi, github or license"),
        ("packages/alpha.toml", '["beta"]', '["alpha"]', "'alpha' cannot work with 'alpha'"),
        ("packages/alpha.toml", '["beta"]', '["delta"]', "'alpha' cannot work with 'delta'"),
        ("known/delta.toml", 'job = "transform"', 'job = "fly"', "'delta' refers to unknown job 'fly'"),
        ("known/delta.toml", 'pick = "alpha"', 'pick = "beta"', "'beta', which is not a pick of job 'transform'"),
        ("stacks/table-app.toml", '"alpha"', '"delta"', "stack 'table-app' refers to unknown package 'delta'"),
        ("stacks/table-app.toml", '"alpha"', '"beta"', "stack 'table-app' lists package 'beta' 2 times"),
        ("stacks/table-app.toml", '"alpha"', '"gamma"', "lists 'gamma', which uv does not install"),
        (
            "packages/alpha.toml",
            "[snippet.runtime]",
            '[install]\nscript = "a"\n[snippet.runtime]',
            "uv does not install",
        ),
    ],
)
def test_reports_invalid_content(content_root: Path, file: str, old: str, new: str, message: str) -> None:
    """Mistakes are reported with enough detail to find them."""
    replace(content_root / file, old, new)
    with pytest.raises(ContentError, match=message):
        load_content(content_root)


def test_stacks_are_sorted_by_order(content_root: Path) -> None:
    """The order field wins over the file name."""
    text = (content_root / "stacks/table-app.toml").read_text(encoding="utf-8")
    (content_root / "stacks/zebra.toml").write_text(text.replace("order = 1", "order = 0"), encoding="utf-8")
    assert [stack.id for stack in load_content(content_root).stacks] == ["zebra", "table-app"]


def test_loads_two_picks_with_their_conditions(content_root: Path) -> None:
    """Two picks say when to choose each, and a single pick is just a slug."""
    path = content_root / "categories/tables.toml"
    text = path.read_text(encoding="utf-8")
    assert load_content(content_root).categories[0].jobs[0].picks[0].when is None
    picks = '[{ package = "alpha", when = "If A." }, { package = "beta", when = "If B." }]'
    text = text.replace('["alpha"]', picks).replace('package = "beta"\nwhen', 'package = "delta"\nwhen')
    category = Category.model_validate({**tomllib.loads(text), "id": "tables"})
    assert [(pick.package, pick.when) for pick in category.jobs[0].picks] == [("alpha", "If A."), ("beta", "If B.")]


@pytest.mark.parametrize("picks", ['["alpha", "beta"]', '[{ package = "alpha", when = "If A." }]', '"alpha"'])
def test_rejects_picks_without_matching_conditions(content_root: Path, picks: str) -> None:
    """Conditions are required for two picks and make no sense for one."""
    path = content_root / "categories/tables.toml"
    path.write_text(path.read_text(encoding="utf-8").replace('["alpha"]', picks), encoding="utf-8")
    with pytest.raises(ContentError, match=r"picks|single pick"):
        load_content(content_root)


def test_reports_duplicate_jobs(content_root: Path) -> None:
    """Job ids are unique across categories."""
    text = (content_root / "categories/tables.toml").read_text(encoding="utf-8")
    (content_root / "categories/copy.toml").write_text(text, encoding="utf-8")
    with pytest.raises(ContentError, match="job 'transform' is defined 2 times"):
        load_content(content_root)


def test_reports_known_package_with_its_own_page(content_root: Path) -> None:
    """A package in the catalog is not also described as one that is missing from it."""
    (content_root / "known/delta.toml").rename(content_root / "known/beta.toml")
    with pytest.raises(ContentError, match="known package 'beta' is already in the catalog"):
        load_content(content_root)


def test_reports_missing_snippet(content_root: Path) -> None:
    """Every package needs a snippet."""
    (content_root / "snippets/alpha.py").unlink()
    with pytest.raises(ContentError, match="alpha: missing snippet file"):
        load_content(content_root)


def test_rejects_output_for_examples(content_root: Path) -> None:
    """Output that nobody produced is not presented as real."""
    (content_root / "snippets/gamma.out").write_text("invented\n", encoding="utf-8")
    with pytest.raises(ContentError, match="gamma: an example was not run"):
        load_content(content_root)


def test_reports_figure_problems(content_root: Path) -> None:
    """A figure has to exist, and an example cannot have one."""
    (content_root / "snippets/alpha.svg").unlink()
    with pytest.raises(ContentError, match=r"alpha: missing figure alpha\.svg"):
        load_content(content_root)
    replace(
        content_root / "packages/gamma.toml",
        "[snippet.runtime]",
        '[snippet.figure]\nfile = "a.svg"\nalt = "A"\n\n[snippet.runtime]',
    )
    with pytest.raises(ContentError, match="cannot have a figure"):
        load_content(content_root)


def test_reports_empty_directory(tmp_path: Path) -> None:
    """A wrong path is not mistaken for an empty catalog."""
    with pytest.raises(ContentError, match=r"no \.toml files found"):
        load_content(tmp_path)


def test_repository_content_is_valid() -> None:
    """The content in this repository loads."""
    assert load_content(Path(__file__).parents[1] / "content").packages
