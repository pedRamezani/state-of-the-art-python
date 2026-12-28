import { version as pyodide } from 'pyodide/package.json';
import lock from 'pyodide/pyodide-lock.json';
import type { CatalogPackage } from '#lib/data/types.ts';
import type { RunVersion } from '#lib/runner/protocol.ts';

/** Packages that ship with the installed Pyodide. The worker loads the same Pyodide version. */
const bundled: Partial<Record<string, { version: string }>> = lock.packages;

/**
 * Write a project name the way PyPI compares names.
 *
 * @param name Project name.
 * @returns The normalized name.
 */
function normalize(name: string): string {
	return name.toLowerCase().replace(/[-_.]+/g, '-');
}

/**
 * Compare the listed version of a package with the one its snippet runs on.
 *
 * The installer prefers packages that ship with Pyodide. It takes all others from PyPI during the run, so their
 * version is not known here.
 *
 * @param item The package.
 * @returns The versions, or `undefined` if the package has no listed version or its snippet does not install it.
 */
export function findRunVersion(item: CatalogPackage): RunVersion | undefined {
	const { runtime } = item.snippet;
	if (runtime.kind !== 'browser' || !item.metadata || !item.pypi_url) return undefined;
	const project = item.pypi_url.split('/').at(-2) ?? '';
	const requirement = runtime.requirements
		.map((text) => /^([\w.-]+)(?:\[[^\]]*\])?$/.exec(text)?.[1])
		.find((name) => name && normalize(name) === normalize(project));
	if (!requirement) return undefined;
	return {
		requirement,
		listed: item.metadata.version,
		bundled: bundled[normalize(requirement)]?.version,
		pyodide,
		project: item.pypi_url
	};
}
