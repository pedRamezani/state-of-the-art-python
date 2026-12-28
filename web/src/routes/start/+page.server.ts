import type { PageServerLoad } from './$types';
import { catalog } from '#lib/server/catalog.ts';

/**
 * Find uv's own installers. A newcomer has no pip to install it with.
 *
 * @returns Data for the page.
 */
export const load: PageServerLoad = () => {
	const uv = catalog.packages.find((item) => item.id === 'uv');
	if (!uv) throw new Error('uv is not in the catalog.');
	return { installers: uv.install.filter(({ label }) => label !== 'pip') };
};
