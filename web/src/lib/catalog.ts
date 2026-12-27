import type { Catalog, CatalogPackage, Category, Job } from './data/types';

/** A package without its snippet, small enough to send with every list. */
export type PackageSummary = Omit<CatalogPackage, 'snippet'>;

/** An alternative with its package resolved. */
export interface ResolvedAlternative {
	/** The alternative package. */
	package: PackageSummary;
	/** When to prefer it. */
	when: string;
}

/** A job with all its packages resolved. */
export interface ResolvedJob {
	/** Job slug. */
	id: string;
	/** What the reader wants to do. */
	title: string;
	/** Why the pick wins, or how to choose between two. */
	reason: string;
	/** One pick, or two when there is no clear winner. */
	picks: PackageSummary[];
	/** Other packages and when to prefer them. */
	alternatives: ResolvedAlternative[];
}

/** A category with its jobs resolved. */
export interface ResolvedCategory {
	/** Category slug. */
	id: string;
	/** Display name. */
	title: string;
	/** One sentence that introduces it. */
	description: string;
	/** The jobs in display order. */
	jobs: ResolvedJob[];
}

/** Where a package appears, for its own page. */
export interface PackageUse {
	/** The job. */
	job: ResolvedJob;
	/** The category the job belongs to. */
	categoryId: string;
	/** Why to use the package for this job. */
	reason: string;
	/** Whether the package is a pick rather than an alternative. */
	isPick: boolean;
}

/**
 * Find a package's summary.
 *
 * @param catalog The catalog.
 * @param id Package slug.
 * @returns The package without its snippet.
 * @throws {Error} If the package does not exist.
 */
function summarize(catalog: Catalog, id: string): PackageSummary {
	const found = catalog.packages.find((item) => item.id === id);
	if (!found) throw new Error(`Unknown package: ${id}`);
	const { snippet, ...summary } = found;
	return summary;
}

/**
 * Replace a job's package slugs with packages.
 *
 * @param catalog The catalog.
 * @param job The job as exported.
 * @returns The resolved job.
 */
function resolveJob(catalog: Catalog, job: Job): ResolvedJob {
	return {
		id: job.id,
		title: job.title,
		reason: job.reason,
		picks: job.picks.map((id) => summarize(catalog, id)),
		alternatives: job.alternatives.map((alternative) => ({
			package: summarize(catalog, alternative.package),
			when: alternative.when
		}))
	};
}

/**
 * Resolve every category of the catalog.
 *
 * @param catalog The catalog.
 * @returns Categories in display order.
 */
export function resolveCategories(catalog: Catalog): ResolvedCategory[] {
	return catalog.categories.map((category: Category) => ({
		id: category.id,
		title: category.title,
		description: category.description,
		jobs: category.jobs.map((job) => resolveJob(catalog, job))
	}));
}

/**
 * List the jobs a package is good for, picks first.
 *
 * @param categories Resolved categories.
 * @param id Package slug.
 * @returns Where the package appears.
 */
export function findUses(categories: readonly ResolvedCategory[], id: string): PackageUse[] {
	const uses = categories.flatMap((category) =>
		category.jobs.flatMap((job): PackageUse[] => {
			if (job.picks.some((pick) => pick.id === id)) {
				return [{ job, categoryId: category.id, reason: job.reason, isPick: true }];
			}
			const alternative = job.alternatives.find((item) => item.package.id === id);
			return alternative
				? [{ job, categoryId: category.id, reason: alternative.when, isPick: false }]
				: [];
		})
	);
	return uses.sort((a, b) => Number(b.isPick) - Number(a.isPick));
}

/**
 * Keep the jobs that match every word of a query.
 *
 * @param categories Resolved categories.
 * @param query Text typed by the reader.
 * @param categoryId Category to search in, or an empty string for all of them.
 * @returns Categories that still have jobs.
 */
export function filterCategories(
	categories: readonly ResolvedCategory[],
	query: string,
	categoryId: string
): ResolvedCategory[] {
	const describe = (item: PackageSummary): string[] => [
		item.name,
		item.summary,
		item.rust ? 'Rust' : '',
		item.stdlib ? 'standard library' : ''
	];
	const words = query.toLowerCase().split(/\s+/).filter(Boolean);
	return categories
		.filter((category) => !categoryId || category.id === categoryId)
		.map((category) => ({
			...category,
			jobs: category.jobs.filter((job) => {
				const packages = [...job.picks, ...job.alternatives.map((item) => item.package)];
				const text = [category.title, job.title, job.reason, ...packages.flatMap(describe)]
					.join(' ')
					.toLowerCase();
				return words.every((word) => text.includes(word));
			})
		}))
		.filter((category) => category.jobs.length > 0);
}
