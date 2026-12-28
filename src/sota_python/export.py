"""Combine content and metadata into the files the website reads."""

from __future__ import annotations

import json
import shutil
from collections.abc import Iterable
from pathlib import Path

from sota_python.content import Content
from sota_python.models import (
    Catalog,
    CatalogPackage,
    CatalogStack,
    InstallCommand,
    InstallKind,
    License,
    Metadata,
    PackageSpec,
    Snapshot,
    Stack,
    StackGroup,
)

UV_COMMANDS: dict[InstallKind, str] = {
    "dependency": "uv add",
    "dev": "uv add --dev",
    "tool": "uv tool install",
}
"""The uv command for each kind of package, in the order a stack lists them."""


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
            built_with=package.built_with,
            install=_list_install_commands(package),
            install_note=package.install.note,
            license=_describe_license(package, snapshot.packages.get(package.id)),
            works_with=_find_companions(content, package.id),
            snippet=content.snippets[package.id],
            metadata=snapshot.packages.get(package.id),
        )
        for package in sorted(content.packages.values(), key=lambda item: item.id)
    )
    stacks = tuple(_build_stack(stack, content.packages) for stack in content.stacks)
    return Catalog(categories=content.categories, packages=packages, known=content.known, stacks=stacks)


def _build_stack(stack: Stack, packages: dict[str, PackageSpec]) -> CatalogStack:
    """Group a stack's packages by the way they are installed, and write one command for each group."""
    groups: list[StackGroup] = []
    for kind in UV_COMMANDS:
        items = tuple(item for item in stack.packages if packages[item.package].install.kind == kind)
        if items:
            command = _write_uv_command(kind, [packages[item.package] for item in items])
            groups.append(StackGroup(kind=kind, packages=items, command=command))
    return CatalogStack(id=stack.id, title=stack.title, description=stack.description, groups=tuple(groups))


def _write_uv_command(kind: InstallKind, packages: Iterable[PackageSpec]) -> str:
    """Install packages of one kind with uv, and run the commands they need afterwards."""
    command = UV_COMMANDS[kind]
    after = ""
    for package in packages:
        command += f" {package.install.requirement or package.pypi}"
        if package.install.then:
            after += f"\nuv run {package.install.then}"
    return command + after


def _find_companions(content: Content, package_id: str) -> tuple[str, ...]:
    """List the packages that combine well with one, whichever side declares it."""
    declared = set(content.packages[package_id].works_with)
    declared.update(item.id for item in content.packages.values() if package_id in item.works_with)
    return tuple(sorted(declared))


def _describe_license(package: PackageSpec, metadata: Metadata | None) -> License | None:
    """Combine the reviewed license details with the declared license. The reviewed name wins."""
    if package.stdlib:
        return None
    reviewed = package.license
    declared = metadata.license if metadata else None
    return License(
        name=reviewed.name if reviewed and reviewed.name else declared,
        note=reviewed.note if reviewed else None,
        url=str(reviewed.url) if reviewed else None,
    )


def _list_install_commands(package: PackageSpec) -> tuple[InstallCommand, ...]:
    """Write out the ways to install a package, the recommended one first."""
    install = package.install
    commands: list[InstallCommand] = []
    if install.script:
        label = "macOS and Linux" if install.script_windows else "Installer"
        commands.append(InstallCommand(label=label, command=install.script))
    if install.script_windows:
        commands.append(InstallCommand(label="Windows", command=install.script_windows))
    if package.pypi:
        requirement = install.requirement or package.pypi
        after = f"\n{install.then}" if install.then else ""
        if not install.script:
            commands.append(InstallCommand(label="uv", command=_write_uv_command(install.kind, [package])))
        commands.append(InstallCommand(label="pip", command=f"pip install {requirement}{after}"))
    return tuple(commands)


def write_catalog(directory: Path, catalog: Catalog, figures: Iterable[Path] = ()) -> None:
    """Write ``catalog.json`` and the JSON Schema the website's types are generated from.

    Args:
        directory: Output directory, created if needed.
        catalog: The catalog to write.
        figures: Images to copy into ``figures``. Images from earlier exports are removed.
    """
    directory.mkdir(parents=True, exist_ok=True)
    target = directory / "figures"
    shutil.rmtree(target, ignore_errors=True)
    target.mkdir()
    for figure in figures:
        shutil.copy(figure, target)
    schema = Catalog.model_json_schema(mode="serialization")
    (directory / "catalog.json").write_text(catalog.model_dump_json(indent=2) + "\n", encoding="utf-8")
    (directory / "catalog.schema.json").write_text(json.dumps(schema, indent=2) + "\n", encoding="utf-8")
