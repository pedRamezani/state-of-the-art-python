import type { PageServerLoad } from './$types';
import { stacks } from '#lib/server/catalog.ts';

/**
 * Collect the starter stacks.
 *
 * @returns Data for the page.
 */
export const load: PageServerLoad = () => ({ stacks });
