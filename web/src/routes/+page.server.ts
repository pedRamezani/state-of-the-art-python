import type { PageServerLoad } from './$types';
import { catalog, categories } from '#lib/server/catalog.ts';
import { highlight } from '#lib/server/highlight.ts';
import { findRunVersion } from '#lib/server/versions.ts';

/** The package whose snippet runs on the first screen. */
const FEATURED = 'polars';

/**
 * Collect the catalog, the release dates and the featured snippet.
 *
 * @returns Data for the home page.
 */
export const load: PageServerLoad = async () => {
	const featured = catalog.packages.find((item) => item.id === FEATURED);
	if (!featured) throw new Error(`The featured package ${FEATURED} is not in the catalog.`);
	return {
		categories,
		known: catalog.known,
		releases: catalog.packages.flatMap((item) =>
			item.metadata ? [item.metadata.released_at] : []
		),
		featured: {
			id: featured.id,
			name: featured.name,
			snippet: featured.snippet,
			version: findRunVersion(featured),
			html: await highlight(featured.snippet.code, featured.snippet.language)
		}
	};
};
