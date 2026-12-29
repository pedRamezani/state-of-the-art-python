import { describe, expect, it } from 'vitest';
import { findUses, resolveCategories, resolveStacks } from './catalog';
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

describe('resolveStacks', () => {
	it('replaces slugs with packages', () => {
		const group = resolveStacks(testCatalog)[0]?.groups[0];
		expect(group?.command).toBe('uv add alpha');
		expect(group?.items.map((item) => [item.package.name, item.purpose])).toEqual([
			['ALPHA', 'Reads the tables.']
		]);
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

	it('starts with the condition of one of two picks', () => {
		const [category] = categories;
		const [job] = category?.jobs ?? [];
		const [pick] = job?.picks ?? [];
		if (!category || !job || !pick) throw new Error('missing test data');
		const picks = [{ ...pick, when: 'If it is big.' }];
		const uses = findUses([{ ...category, jobs: [{ ...job, picks }] }], 'alpha');
		expect(uses[0]?.reason).toBe('If it is big. It is fast.');
	});
});
