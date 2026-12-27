import { expect, it } from 'vitest';
import { formatSize, viewOf } from './files';

it.each([
	['chart.svg', 'image'],
	['out/PLOT.PNG', 'image'],
	['chart.html', 'page'],
	['readings.xlsx', 'download'],
	['README', 'download']
])('shows %s as %s', (name, view) => {
	expect(viewOf(name)).toBe(view);
});

it.each([
	[12, '12 bytes'],
	[6_400, '6 KB'],
	[2_500_000, '2.5 MB']
])('formats %d bytes', (bytes, text) => {
	expect(formatSize(bytes)).toBe(text);
});
