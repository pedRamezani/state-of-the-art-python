import { describe, expect, it } from 'vitest';
import { resolveCategories } from './catalog';
import catalogData from './data/catalog.json';
import type { Catalog } from './data/types';
import { searchJobs, type SearchResult } from './search';
import { testCatalog } from './testing';

const realCatalog = catalogData as unknown as Catalog;

/**
 * Search a catalog.
 *
 * @param query Search text.
 * @param category Category slug.
 * @param catalog The catalog to search in.
 * @returns What was found.
 */
function run(query: string, category = '', catalog = testCatalog): SearchResult {
	return searchJobs(resolveCategories(catalog), catalog.known, query, category);
}

/**
 * Search the test catalog and keep only job slugs.
 *
 * @param query Search text.
 * @param category Category slug.
 * @returns Job slugs, best match first.
 */
function search(query: string, category = ''): string[] {
	return run(query, category).jobs.map(({ id }) => id);
}

/**
 * Search the real catalog and keep only job slugs.
 *
 * @param query Search text.
 * @returns Job slugs, best match first.
 */
function searchReal(query: string): string[] {
	return run(query, '', realCatalog).jobs.map(({ id }) => id);
}

describe('searchJobs', () => {
	it('keeps everything in catalog order without a query', () => {
		expect(search('')).toEqual(['transform', 'query', 'fetch']);
	});

	it('counts the matches in every category, whichever one is searched', () => {
		for (const query of ['', 'charts', 'nothing matches this']) {
			const { counts } = run(query, 'testing', realCatalog);
			for (const { id } of realCatalog.categories)
				expect(counts[id]).toBe(run(query, id, realCatalog).jobs.length);
		}
	});

	it('limits results to a category', () => {
		expect(search('', 'web')).toEqual(['fetch']);
		expect(search('beta', 'web')).toEqual([]);
	});

	it('matches every word, in any order and case', () => {
		expect(search('FILES query')).toEqual(['query']);
		expect(search('files gamma')).toEqual([]);
	});

	it('finds the start of a word, but not its middle', () => {
		expect(search('transf')).toEqual(['transform']);
		expect(search('form')).toEqual([]);
	});

	it('ranks picks above alternatives, and both above descriptions', () => {
		expect(search('beta')).toEqual(['query', 'transform']);
		expect(search('table')).toEqual(['transform', 'query']);
	});

	it('finds jobs through keywords, languages and filler words', () => {
		expect(search('spreadsheets')).toEqual(['transform']);
		expect(search('rust')).toEqual(['fetch']);
		expect(search('how to query a file')).toEqual(['query']);
		expect(search('the')).toEqual([]);
	});

	it('allows small typos in names, but not in descriptions', () => {
		for (const typo of ['qurey', 'trnsform', 'queery', 'trensform']) {
			expect(run(typo)).toMatchObject({ isApproximate: true });
		}
		expect(search('simpel')).toEqual([]);
		expect(search('uqery')).toEqual([]);
		expect(run('query').isApproximate).toBe(false);
	});

	it('compares a well-known package with the pick', () => {
		for (const query of ['delta', 'Delta4', 'detla']) {
			const { jobs, comparisons } = run(query);
			expect(jobs.map(({ id }) => id)).toEqual(['fetch']);
			expect(comparisons.map(({ known, pick }) => [known.id, pick.id])).toEqual([
				['delta', 'gamma']
			]);
		}
		expect(run('fetch').comparisons).toEqual([]);
		expect(run('d').comparisons).toEqual([]);
	});

	it('suggests jobs that match some of the words', () => {
		expect(run('query unicorns').suggestions.map(({ id }) => id)).toEqual(['query']);
		expect(run('unicorns').suggestions).toEqual([]);
	});
});

describe('the real catalog', () => {
	it('does not match inside words', () => {
		expect(searchReal('orm')).not.toContain('lint-and-format');
		expect(searchReal('pip')).not.toContain('schedule-pipelines');
	});

	it('lists the chart jobs first', () => {
		expect(searchReal('chart').slice(0, 3)).toEqual([
			'draw-static-charts',
			'make-interactive-charts',
			'plot-millions-of-points'
		]);
	});

	it.each([
		['orm', 'talk-to-a-database'],
		['venv', 'manage-a-project'],
		['gui', 'build-a-desktop-app'],
		['postgres', 'talk-to-a-database'],
		['graph', 'draw-static-charts'],
		['make a website', 'build-a-website'],
		['panads', 'transform-tables-in-python'],
		['rag', 'scrape-pages-for-llms'],
		['web app', 'build-a-website'],
		['schema', 'validate-data'],
		['timezone', 'work-with-dates'],
		['time zones', 'work-with-dates'],
		['image processing', 'process-images'],
		['thumbnail', 'process-images'],
		['caching', 'cache-results'],
		['dashboard', 'build-a-dashboard'],
		['streamlit', 'build-a-dashboard'],
		['gradient boosting', 'train-gradient-boosted-trees'],
		['xgboost', 'train-gradient-boosted-trees'],
		['embeddings', 'search-by-meaning'],
		['vector database', 'search-by-meaning'],
		['retrieval', 'search-by-meaning'],
		['retries', 'retry-failed-calls'],
		['backoff', 'retry-failed-calls'],
		['database migrations', 'migrate-a-database'],
		['alembic', 'migrate-a-database'],
		['database', 'talk-to-a-database'],
		['lazy', 'transform-tables-in-python'],
		['expressions', 'transform-tables-in-python'],
		['query optimizer', 'transform-tables-in-python'],
		['query', 'query-files-with-sql'],
		['reactive', 'explore-in-a-notebook'],
		['grammar of graphics', 'make-interactive-charts'],
		['linter', 'lint-and-format'],
		['environment variables', 'read-settings'],
		['docx', 'extract-pdfs-accurately'],
		['word document', 'extract-pdfs-accurately'],
		['parse json', 'validate-data'],
		['json', 'validate-data']
	])('answers "%s" with %s', (query, job) => {
		expect(searchReal(query)[0]).toBe(job);
	});

	it('finds the jobs that work with a model provider', () => {
		expect(searchReal('openai').sort()).toEqual([
			'build-an-agent',
			'get-structured-data-from-an-llm'
		]);
	});

	it('finds both jobs about retrieval for language models', () => {
		expect(searchReal('rag')).toContain('search-by-meaning');
	});

	it.each([
		['requests', 'httpx2'],
		['flask', 'fastapi'],
		['poetry', 'uv'],
		['click', 'typer'],
		['seaborn', 'altair'],
		['tensorflow', 'pytorch'],
		['langchain', 'pydantic-ai'],
		['beautifulsoup', 'scrapy'],
		['pylint', 'ruff']
	])('compares %s with %s', (query, pick) => {
		const { comparisons } = run(query, '', realCatalog);
		expect(comparisons.map((item) => item.pick.id)).toEqual([pick]);
	});
});
