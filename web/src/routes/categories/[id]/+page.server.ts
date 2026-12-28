import { error } from '@sveltejs/kit';
import type { EntryGenerator, PageServerLoad } from './$types';
import { categories } from '#lib/server/catalog.ts';

/**
 * List every category page, so that all of them are built.
 *
 * @returns Route parameters.
 */
export const entries: EntryGenerator = () => categories.map(({ id }) => ({ id }));

/**
 * Find the category in the address.
 *
 * @param event The load event.
 * @param event.params Route parameters.
 * @returns The category, and the names of the others.
 */
export const load: PageServerLoad = ({ params }) => {
	const category = categories.find((item) => item.id === params.id);
	if (!category) error(404, 'This category does not exist.');
	return {
		category,
		others: categories.filter((item) => item !== category).map(({ id, title }) => ({ id, title }))
	};
};
