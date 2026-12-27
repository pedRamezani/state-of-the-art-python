import type { Snippet } from '#lib/data/types.ts';

const files = import.meta.glob<string>('../data/figures/*', {
	eager: true,
	query: '?url',
	import: 'default'
});

/**
 * Find the address of the image a snippet produced.
 *
 * @param snippet The snippet.
 * @returns The address, or `undefined` if the snippet has no image.
 */
export function findFigure(snippet: Snippet): string | undefined {
	return snippet.figure ? files[`../data/figures/${snippet.figure.file}`] : undefined;
}
