import { error } from '@sveltejs/kit';
import type { EntryGenerator, PageServerLoad } from './$types';
import { catalog, categories } from '#lib/server/catalog.ts';
import { highlight } from '#lib/server/highlight.ts';

/**
 * List every job page, so that all of them are built.
 *
 * @returns Route parameters.
 */
export const entries: EntryGenerator = () =>
	categories.flatMap(({ jobs }) => jobs.map(({ id }) => ({ id })));

/**
 * Find the job in the address and highlight the code of its packages.
 *
 * @param event The load event.
 * @param event.params Route parameters.
 * @returns The job, its category, and the code of the picks and alternatives in that order.
 */
export const load: PageServerLoad = async ({ params }) => {
	const category = categories.find(({ jobs }) => jobs.some(({ id }) => id === params.id));
	const job = category?.jobs.find(({ id }) => id === params.id);
	if (!category || !job) error(404, 'This job is not listed.');
	const ids = [...job.picks, ...job.alternatives.map((item) => item.package)].map(({ id }) => id);
	const packages = ids.flatMap((id) => catalog.packages.find((item) => item.id === id) ?? []);
	return {
		job,
		category: { id: category.id, title: category.title },
		examples: await Promise.all(
			packages.map(async ({ id, name, snippet }) => ({
				id,
				name,
				code: snippet.code,
				kind: snippet.runtime.kind,
				html: await highlight(snippet.code, snippet.language)
			}))
		)
	};
};
