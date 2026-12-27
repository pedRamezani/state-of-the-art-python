import type { LayoutServerLoad } from './$types';
import { catalog } from '#lib/server/catalog.ts';

/**
 * Find when the numbers were last collected.
 *
 * @returns The newest timestamp, or `null` if nothing was fetched yet.
 */
export const load: LayoutServerLoad = () => {
	const dates = catalog.packages.flatMap((item) =>
		item.metadata ? [item.metadata.fetched_at] : []
	);
	return { updatedAt: dates.sort().at(-1) ?? null };
};
