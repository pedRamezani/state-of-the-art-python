import { describe, expect, it } from 'vitest';
import { findUses, resolveCategories } from './catalog';
import { testCatalog } from './testing';

const categories = resolveCategories(testCatalog);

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
