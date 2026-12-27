import { error } from '@sveltejs/kit';
import type { EntryGenerator, PageServerLoad } from './$types';
import { findUses } from '#lib/catalog.ts';
import { catalog, categories } from '#lib/server/catalog.ts';
import { findFigure } from '#lib/server/figures.ts';
import { highlight } from '#lib/server/highlight.ts';
import { findRunVersion } from '#lib/server/versions.ts';

/**
 * List every package page, so that all of them are built.
 *
 * @returns Route parameters.
 */
export const entries: EntryGenerator = () => catalog.packages.map(({ id }) => ({ id }));

/**
 * Find the package in the address and highlight its snippet.
 *
 * @param event The load event.
 * @param event.params Route parameters.
 * @returns The package, its snippet as HTML, the jobs it is good for and the packages it works well with.
 */
export const load: PageServerLoad = async ({ params }) => {
	const item = catalog.packages.find((candidate) => candidate.id === params.id);
	if (!item) error(404, 'This package is not listed.');
	return {
		item,
		html: await highlight(item.snippet.code, item.snippet.language),
		figureUrl: findFigure(item.snippet),
		version: findRunVersion(item),
		uses: findUses(categories, item.id),
		companions: catalog.packages
			.filter(({ id }) => item.works_with.includes(id))
			.map(({ id, name }) => ({ id, name }))
	};
};
