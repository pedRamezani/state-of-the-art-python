import { expect, it } from 'vitest';
import { daysBetween, formatDate, formatStars } from './format';

it('formats dates in UTC', () => {
	expect(formatDate('2026-11-24T23:59:00Z')).toBe('24 Nov 2026');
});

it('formats stars compactly', () => {
	expect(formatStars(44_481)).toBe('44.5K');
	expect(formatStars(950)).toBe('950');
});

it('counts whole days and never goes below zero', () => {
	expect(daysBetween('2026-12-01T00:00:00Z', '2026-12-03T23:00:00Z')).toBe(2);
	expect(daysBetween('2026-12-03T00:00:00Z', '2026-12-01T00:00:00Z')).toBe(0);
});
