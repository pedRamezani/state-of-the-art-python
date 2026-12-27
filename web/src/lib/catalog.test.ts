import { describe, expect, it } from 'vitest';
import { filterCategories, findUses, resolveCategories } from './catalog';
import { testCatalog } from './testing';

const categories = resolveCategories(testCatalog);

/**
 * Filter and keep only job slugs.
 *
 * @param query Search text.
 * @param category Category slug.
 * @returns Job slugs.
 */
function search(query: string, category = ''): string[] {
	return filterCategories(categories, query, category).flatMap(({ jobs }) =>
		jobs.map(({ id }) => id)
	);
}

describe('resolveCategories', () => {
	it('replaces slugs with packages and leaves snippets out', () => {
		const pick = categories[0]?.jobs[0]?.picks[0];
		expect(pick?.name).toBe('ALPHA');
		expect(pick).not.toHaveProperty('snippet');
	});

	it('rejects unknown packages', () => {
		expect(() => resolveCategories({ ...testCatalog, packages: [] })).toThrow(
			'Unknown package: alpha'
		);
	});
});

describe('findUses', () => {
	it('lists picks before alternatives', () => {
		const uses = findUses(categories, 'beta');
		expect(uses.map(({ job, isPick }) => [job.id, isPick])).toEqual([
			['query', true],
			['transform', false]
		]);
		expect(uses[1]?.reason).toBe('You prefer SQL.');
	});
});

describe('filterCategories', () => {
	it('keeps everything without filters', () => {
		expect(search('')).toEqual(['transform', 'query', 'fetch']);
	});

	it('matches every word, in any order and case', () => {
		expect(search('FILES query')).toEqual(['query']);
		expect(search('files gamma')).toEqual([]);
	});

	it('finds jobs through their alternatives', () => {
		expect(search('beta')).toEqual(['transform', 'query']);
	});

	it('finds packages built with Rust', () => {
		expect(search('rust')).toEqual(['fetch']);
	});

	it('limits results to a category', () => {
		expect(search('', 'web')).toEqual(['fetch']);
	});
});
