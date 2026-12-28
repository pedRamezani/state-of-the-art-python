import type { Catalog, CatalogPackage } from './data/types';

/**
 * Create a package for tests.
 *
 * @param id Package slug.
 * @returns A package with made-up numbers.
 */
function createPackage(id: string): CatalogPackage {
	return {
		id,
		name: id.toUpperCase(),
		summary: `Summary of ${id}.`,
		pypi_url: `https://pypi.org/project/${id}/`,
		github_url: `https://github.com/example/${id}`,
		docs_url: `https://example.com/${id}`,
		stdlib: false,
		built_with: id === 'gamma' ? ['Rust'] : [],
		install: [
			{ label: 'uv', command: `uv add ${id}` },
			{ label: 'pip', command: `pip install ${id}` }
		],
		install_note: null,
		license: { name: 'MIT', note: null, url: null },
		works_with: [],
		snippet: {
			language: 'python',
			runtime: { kind: 'browser', requirements: [id] },
			code: "print('hello')",
			output: 'hello',
			figure: null
		},
		metadata: {
			version: '1.0',
			released_at: '2026-12-01T00:00:00Z',
			requires_python: '>=3.11',
			stars: 44_481,
			license: 'MIT',
			status: null,
			fetched_at: '2026-12-27T00:00:00Z'
		}
	};
}

/** A small catalog in which `beta` is both a pick and an alternative. */
export const testCatalog: Catalog = {
	categories: [
		{
			id: 'tables',
			title: 'Tables',
			description: 'Work with tables.',
			order: 1,
			jobs: [
				{
					id: 'transform',
					title: 'Transform tables',
					picks: [{ package: 'alpha', when: null }],
					reason: 'It is fast.',
					reviewed: '2026-12-27',
					alternatives: [{ package: 'beta', when: 'You prefer SQL.' }],
					keywords: ['spreadsheet']
				},
				{
					id: 'query',
					title: 'Query files',
					picks: [{ package: 'beta', when: null }],
					reason: 'SQL.',
					reviewed: '2026-12-27',
					alternatives: [],
					keywords: []
				}
			]
		},
		{
			id: 'web',
			title: 'Web',
			description: 'Talk to servers.',
			order: 2,
			jobs: [
				{
					id: 'fetch',
					title: 'Fetch a page',
					picks: [{ package: 'gamma', when: null }],
					reason: 'Simple.',
					reviewed: '2026-12-27',
					alternatives: [],
					keywords: []
				}
			]
		}
	],
	packages: ['alpha', 'beta', 'gamma'].map(createPackage),
	known: [
		{
			id: 'delta',
			name: 'Delta',
			aliases: ['delta4'],
			job: 'fetch',
			pick: 'gamma',
			switch: 'If you want speed.',
			stay: 'If it works.',
			note: 'Not a perfect fit.'
		}
	],
	stacks: [
		{
			id: 'table-app',
			title: 'Table app',
			description: 'An app for tables.',
			groups: [
				{
					kind: 'dependency',
					packages: [{ package: 'alpha', purpose: 'Reads the tables.' }],
					command: 'uv add alpha'
				}
			]
		}
	]
};
