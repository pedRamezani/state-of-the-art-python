"""Combine content and metadata into the files the website reads."""

from __future__ import annotations

import json
from pathlib import Path

from sota_python.content import Content
from sota_python.models import Catalog, CatalogPackage, Snapshot


def build_catalog(content: Content, snapshot: Snapshot) -> Catalog:
    """Join packages with their snippets and metadata.

    Args:
        content: The validated content.
        snapshot: The last known metadata.

    Returns:
        The catalog, with packages sorted by slug.
    """
    packages = tuple(
        CatalogPackage(
            id=package.id,
            name=package.name,
            summary=package.summary,
            pypi_url=f"https://pypi.org/project/{package.pypi}/" if package.pypi else None,
            github_url=f"https://github.com/{package.github}" if package.github else None,
            docs_url=str(package.docs),
            stdlib=package.stdlib,
            rust=package.rust,
            works_with=_find_companions(content, package.id),
            snippet=content.snippets[package.id],
            metadata=snapshot.packages.get(package.id),
        )
        for package in sorted(content.packages.values(), key=lambda item: item.id)
    )
    return Catalog(categories=content.categories, packages=packages)


def _find_companions(content: Content, package_id: str) -> tuple[str, ...]:
    """List the packages that combine well with one, whichever side declares it."""
    declared = set(content.packages[package_id].works_with)
    declared.update(item.id for item in content.packages.values() if package_id in item.works_with)
    return tuple(sorted(declared))


def write_catalog(directory: Path, catalog: Catalog) -> None:
    """Write ``catalog.json`` and the JSON Schema the website's types are generated from.

    Args:
        directory: Output directory, created if needed.
        catalog: The catalog to write.
    """
    directory.mkdir(parents=True, exist_ok=True)
    schema = Catalog.model_json_schema(mode="serialization")
    (directory / "catalog.json").write_text(catalog.model_dump_json(indent=2) + "\n", encoding="utf-8")
    (directory / "catalog.schema.json").write_text(json.dumps(schema, indent=2) + "\n", encoding="utf-8")
