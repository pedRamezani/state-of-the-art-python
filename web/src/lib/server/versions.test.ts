import manifest from 'pyodide/package.json';
import lock from 'pyodide/pyodide-lock.json';
import { expect, it } from 'vitest';
import type { CatalogPackage } from '../data/types';
import { testCatalog } from '../testing';
import { findRunVersion } from './versions';

/**
 * Create a package whose snippet installs something.
 *
 * @param project Project name on PyPI.
 * @param requirements What the snippet installs.
 * @returns The package.
 */
function createItem(project: string, requirements: string[]): CatalogPackage {
	const [item] = testCatalog.packages;
	if (!item) throw new Error('missing test data');
	const runtime = { kind: 'browser' as const, requirements };
	return {
		...item,
		pypi_url: `https://pypi.org/project/${project}/`,
		snippet: { ...item.snippet, runtime }
	};
}

it('reads the version that ships with Pyodide', () => {
	expect(findRunVersion(createItem('Polars', ['numpy', 'polars']))).toEqual({
		requirement: 'polars',
		listed: '1.0',
		bundled: lock.packages.polars.version,
		pyodide: manifest.version,
		project: 'https://pypi.org/project/Polars/'
	});
});

it('claims no version for packages from PyPI', () => {
	expect(findRunVersion(createItem('not-in-pyodide', ['not_in.pyodide[extra]']))).toEqual({
		requirement: 'not_in.pyodide',
		listed: '1.0',
		bundled: undefined,
		pyodide: manifest.version,
		project: 'https://pypi.org/project/not-in-pyodide/'
	});
});

it('says nothing about a package that the snippet does not install, or that has no numbers', () => {
	expect(findRunVersion(createItem('polars', ['numpy']))).toBeUndefined();
	expect(findRunVersion(createItem('polars', ['polars<1']))).toBeUndefined();
	expect(findRunVersion({ ...createItem('polars', ['polars']), metadata: null })).toBeUndefined();
});
