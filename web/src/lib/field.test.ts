import { expect, it } from 'vitest';
import { drawField } from './field';

const NOW = '2026-12-27T00:00:00Z';

/**
 * Add up the tints in part of the field.
 *
 * @param releases Release timestamps.
 * @param from First column.
 * @param to Column after the last.
 * @returns The total tint.
 */
function weigh(releases: string[], from: number, to: number): number {
	return drawField(releases, NOW, 100, 6)
		.map((runs) => runs.flatMap(({ level, text }) => Array.from(text, () => level)))
		.flatMap((levels) => levels.slice(from, to))
		.reduce((sum, level) => sum + level, 0);
}

it('has the requested size', () => {
	const rows = drawField([], NOW, 100, 6).map((runs) => runs.map(({ text }) => text).join(''));
	expect(rows).toHaveLength(6);
	expect(rows.every((row) => row.length === 100)).toBe(true);
});

it('is denser where a package was released', () => {
	const releases = ['2026-12-20T00:00:00Z'];
	expect(weigh(releases, 90, 100)).toBeGreaterThan(weigh(releases, 0, 10) * 2);
});

it('draws the same field every time', () => {
	expect(drawField([NOW], NOW, 50, 4)).toEqual(drawField([NOW], NOW, 50, 4));
});
