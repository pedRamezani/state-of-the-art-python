import type { Catalog } from '#lib/data/types.ts';
import data from '#lib/data/catalog.json';
import { resolveCategories, resolveStacks } from '#lib/catalog.ts';

/** The exported catalog. Its shape is guaranteed by the Python models that write it. */
export const catalog = data as unknown as Catalog;

/** All categories with their packages resolved. */
export const categories = resolveCategories(catalog);

/** All starter stacks with their packages resolved. */
export const stacks = resolveStacks(catalog);
